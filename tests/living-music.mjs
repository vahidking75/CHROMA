import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
const root = ".test-results/living";
mkdirSync(root, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 980, height: 680 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = process.env.DEV_URL || "http://localhost:3000";
  page.on("request", (req) => {
    if (
      /^https?:/.test(req.url()) &&
      new URL(req.url()).origin !== new URL(url).origin
    )
      errors.push("external request");
  });
  await page.goto(url);
  await page.waitForSelector("canvas[data-ready]");
  await page.evaluate(async () => {
    const moduleURL = (name) =>
      performance
        .getEntriesByType("resource")
        .find((e) => e.name.includes("/src/" + name + ".ts")).name;
    const { Music } = await import(moduleURL("audio"));
    const { Director } = await import(moduleURL("director"));
    const read = Music.prototype.read,
      at = Director.prototype.at;
    Music.prototype.read = function (...a) {
      window.music = this;
      window.raw = this.el.currentTime;
      return read.apply(this, a);
    };
    window.rows = [];
    Director.prototype.at = function (...args) {
      const d = at.apply(this, args),
        m = window.music;
      if (m?.report && !m.el.seeking)
        window.rows.push({
          time: d.time,
          raw: window.raw,
          kick: m.a.kick,
          phase: m.a.phase,
          progress: m.a.progress,
          style: d.g.name,
          verb: d.shot.verb,
        });
      return d;
    };
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const files = process.argv.slice(2);
  const cases = process.env.CASES?.split(",").map(Number);
  for (const [index, file] of files.entries()) {
    await click("Import audio");
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByText(/I have permission/).click();
    await page.waitForFunction(
      () =>
        window.music?.sourceFile &&
        window.music.report &&
        window.music.el.currentTime > 0.25,
      null,
      { timeout: 65000 },
    );
    const data = await page.evaluate(() => {
      const r = music.report;
      return {
        duration: music.el.duration,
        bpm: r.bpm,
        sections: r.blocks.length,
        hits: r.hits.length,
        phrases: r.phrases.length,
        positions: [0.055, 0.45, 0.79].map(
          (frac) =>
            r.hits.find(
              (v) => v.time > music.el.duration * frac && v.level > 0.64,
            )?.time ?? music.el.duration * frac,
        ),
      };
    });
    const results = [];
    for (const [j, pos] of data.positions.entries()) {
      const scene = 9 + (((cases?.[index] ?? index) * 3 + j) % 7);
      await page.locator('[data-world="' + scene + '"]').click();
      await page.evaluate(async (pos) => {
        music.el.currentTime = pos - 0.48;
        await new Promise((resolve) =>
          music.el.addEventListener("seeked", resolve, { once: true }),
        );
        window.rows = [];
      }, pos);
      await page.waitForFunction(
        (pos) => music.el.currentTime > pos + 0.65,
        pos,
      );
      const result = await page.evaluate((pos) => {
        const measured = rows.filter(
          (v) => v.raw >= pos - 0.32 && v.raw <= pos + 0.62,
        );
        const gaps = measured
          .map((v) => Math.abs(v.time - v.raw) * 1000)
          .sort((a, b) => a - b);
        const strike = measured.find((v) => v.time >= pos && v.kick > 0.05);
        return {
          style: measured[0]?.style,
          verb: measured[0]?.verb,
          frames: gaps.length,
          p95: +gaps[Math.floor(0.95 * gaps.length)]?.toFixed(2),
          firstKickMs: strike ? Math.round((strike.raw - pos) * 1000) : null,
        };
      }, pos);
      assert.ok(result.frames > 2 && result.p95 < 25);
      results.push(result);
      await page
        .locator(".stage canvas")
        .screenshot({ path: root + "/" + index + "-" + j + ".jpg" });
    }
    await click("Pause");
    const stale = await page.evaluate(async () => {
      const el = music.el;
      el.currentTime = el.duration * 0.33;
      await new Promise((resolve) =>
        el.addEventListener("seeked", resolve, { once: true }),
      );
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      const row = rows.at(-1);
      return Math.abs(row.progress * el.duration - el.currentTime);
    });
    assert.ok(stale < 0.01);
    console.log(index, JSON.stringify({ ...data, stale, results }));
    writeFileSync(
      root + "/metrics-" + index + ".json",
      JSON.stringify({ ...data, stale, results }),
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
