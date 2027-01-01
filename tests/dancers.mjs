import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 220));
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await page.waitForSelector("canvas[data-ready]");
  const shot = async (name) =>
    page.screenshot({ path: ".test-results/" + name + ".jpg", quality: 93 });
  await shot("entry");
  await click("Persian Dance");
  await click("Forward 10 seconds");
  await click("Play");
  await page.waitForTimeout(2400);
  await shot("stage");
  for (const [width, height, name] of [
    [390, 844, "Bandari"],
    [320, 640, "Baba Karam"],
    [844, 390, "Arab Gulf"],
    [1024, 768, "Azeri"],
  ]) {
    await page.setViewportSize({ width, height });
    await click(name);
    await page.touchscreen.tap(width * 0.51, height * 0.36);
    await page.waitForTimeout(1260);
    await shot("dancer" + width);
    assert.equal(
      await page
        .locator(".danceBar [aria-pressed=true]")
        .getAttribute("aria-label"),
      name,
    );
  }
  await click("Pause");
  await click("Add favorite");
  await click("Liquid Alchemy");
  await click("Presets");
  await click("Azeri");
  await click("Visualizers");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(410);
  await shot("dancerGallery");
  await page.locator(".variations button").first().click();
  assert.equal(
    await page
      .locator(".danceBar [aria-pressed=true]")
      .getAttribute("aria-label"),
    "Bandari",
  );
  assert.deepEqual(errors, []);
  console.log("Dances, gallery, gestures, favorite and playback passed");
} finally {
  await browser.close();
}
