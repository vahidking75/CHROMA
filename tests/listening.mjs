import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = ".test-results/listening";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 600, height: 410 } });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...a) {
        super(...a);
        window.track = this;
      }
    };
  });
  await page.goto(process.env.BASE_URL || "http://localhost:3000/");
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("The Singing Biosphere");
  for (const [i, file] of process.argv.slice(2).entries()) {
    await click("Import audio");
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByText(/I have permission/).click();
    await page.waitForFunction(
      () => !window.track.paused && window.track.currentTime > 0.3,
    );
    const duration = await page.evaluate(() => window.track.duration);
    for (let at = 5; at < duration; at += 10) {
      await page.waitForFunction((at) => window.track.currentTime >= at, at);
      await page.mouse.click(260, 141);
      await page.waitForTimeout(520);
      const img = await page
        .locator(".stage canvas")
        .evaluate((el) => el.toDataURL("image/jpeg", 0.9));
      writeFileSync(
        dir + "/" + i + "-" + at + ".jpg",
        Buffer.from(img.split(",")[1], "base64"),
      );
    }
    await page.waitForFunction(() => window.track.ended);
    console.log("Completed", file, duration);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
