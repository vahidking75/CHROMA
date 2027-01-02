import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 1250, height: 840 } });
  const errors = [];
  page.setDefaultTimeout(15500);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...a) {
        super(...a);
        window.track = this;
      }
    };
  });
  await page.goto(process.env.BASE_URL || "http://localhost:3224");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.waitForSelector("canvas[data-ready]");
  await click("Add favorite");
  await click("Visualizers");
  await page.screenshot({ path: ".test-results/discovery.jpg" });
  await click("Favorites");
  await page.locator(".grid button").first().click();
  await click("Visualizers");
  await page.getByLabel("Search worlds").fill("glasswing");
  assert.equal(await page.locator(".grid button").count(), 1);
  await click("Glasswing");
  await click("Mood Journey");
  await click("Creative mutation");
  await click("Presets");
  await page.getByLabel("Preset name").fill("New wings");
  await click("Save");
  const down = page.waitForEvent("download");
  await click("Share preset");
  const file = await (await down).path();
  const saved = JSON.parse(readFileSync(file, "utf-8"));
  assert.equal(saved.c.scene, 13);
  assert.deepEqual(Object.keys(saved).sort(), ["c", "chroma", "name"]);
  await click("Delete preset");
  await page.locator("input[type=file]").setInputFiles(file);
  await click("Remix preset");
  await click("Forward 10 seconds");
  await page.waitForTimeout(500);
  await click("Visual journal");
  await click("Save this moment");
  await page.getByText("Return to moment").waitFor();
  await page.reload();
  await click("Visual journal");
  await click("Return to moment");
  await page.waitForFunction(() => window.track.currentTime > 9);
  assert.equal(
    await page
      .locator("[aria-pressed=true][data-world]")
      .getAttribute("data-world"),
    "13",
  );
  await click("Fullscreen");
  await click("Record performance");
  await click("Close");
  await click("Import audio");
  await page
    .locator("input[type=file]")
    .setInputFiles([
      "public/solar-drift.mp3",
      process.argv[2] || "public/solar-drift.mp3",
    ]);
  await page.getByText(/I have permission/).click();
  await click("Next track");
  await click("Previous track");
  await page.waitForFunction(
    () => window.track.currentTime > 0.14 && !window.track.paused,
  );
  await click("Repeat");
  const counter = await page.evaluate(async () => {
    let switches = 0;
    for (let i = 0; i < 64; i++) {
      document.querySelector('[data-world="' + ((i * 7) % 16) + '"]').click();
      await new Promise((resolve) => setTimeout(resolve, 145));
      if (window.track.paused) throw Error("playback stopped");
      const el = document.querySelector("[data-world][aria-pressed=true]");
      if (+el.dataset.world === (i * 7) % 16) switches++;
    }
    return switches;
  });
  console.log("Confirmed switches", counter);
  assert.equal(counter, 64);
  await click("Pause");
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [360, 680],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    const bounds = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "header,.dock,.player,.title,.modes,.strip",
        ),
      ].map((e) => {
        const box = e.getBoundingClientRect();
        return [e.className, box.left, box.top, box.right, box.bottom];
      }),
    );
    for (const [name, l, t, r, z] of bounds)
      assert.ok(
        l >= -1 && t >= -1 && r <= width + 1 && z <= height + 1,
        JSON.stringify(bounds),
      );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Search, favorites, share, import, remix, journal reload, fullscreen, queue, switching and five viewport sizes passed.",
  );
} finally {
  await b.close();
}
