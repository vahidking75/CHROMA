// Local files only. Use a production build served on localhost.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
mkdirSync(".test-results", { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: 680, height: 470 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "warning") console.log(m.text().slice(0, 180));
  });
  await p.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...a) {
        super(...a);
        window.track = this;
      }
    };
    const W = window.Worker;
    window.Worker = class extends W {
      constructor(...a) {
        super(...a);
        this.addEventListener("message", (e) => {
          if (e.data.grid) window.report = e.data;
          if (e.data.scores) window.scores = e.data.scores;
        });
      }
    };
  });
  await p.goto(process.env.BASE_URL || "http://localhost:3151");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.waitForSelector(".wave");
  for (const [index, file] of process.argv.slice(2).entries()) {
    const i = index + Number(process.env.OFFSET || 0);
    await p.evaluate(() => {
      window.report = null;
      window.scores = null;
    });
    const dance = file.toLowerCase().includes("karam");
    if (dance) {
      await click("Persian Dance");
      await p.locator(".stage").waitFor();
      await p
        .getByRole("button", { name: /Baba Karam/ })
        .first()
        .click();
    } else await click("The Infinite Painter");
    await click("Import audio");
    const t = Date.now();
    await p.locator("input[type=file]").setInputFiles(file);
    await p.getByText(/I have permission/).click();
    await p.waitForFunction(
      () => window.report && window.track.currentTime > 0.25,
    );
    await p.evaluate(
      () => (window.track.currentTime = window.track.duration * 0.45),
    );
    await p.waitForTimeout(900);
    await p.mouse.click(317, 184);
    await click("Pause");
    await click("Music analysis");
    const data = await p.evaluate(() => {
      const r = window.report;
      return {
        bpm: r.bpm,
        length: window.track.duration,
        seek: window.track.currentTime,
        beatCount: r.grid.length,
        low: r.hits.length,
        bright: r.strikes.length,
        sections: r.blocks.length,
        acoustic: r.phrases.length,
      };
    });
    console.log(i, JSON.stringify(data), Date.now() - t);
    const start = Date.now();
    await click("Scan for singing");
    await p.getByText(/YAMNet ·|Scan unavailable/).waitFor({ timeout: 180000 });
    const result = await p.getByText(/YAMNet ·|Scan unavailable/).innerText();
    console.log(i, result, Date.now() - start);
    assert.match(result, /YAMNet ·/);
    const scores = await p.evaluate(() => window.scores);
    writeFileSync(".test-results/voice-" + i + ".json", JSON.stringify(scores));
    await click("Close");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
