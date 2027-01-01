import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://localhost:3000/");
  await page.waitForSelector(".wave");
  await click("Visualizers");
  await page.locator(".grid button").nth(3).click();
  await click("Glass Medusa");
  await click("Creative controls");
  await page.getByLabel(/Quality/).selectOption("High");
  await click("Close");
  await click("Forward 10 seconds");
  await click("Forward 10 seconds");
  await click("Export");
  await click("10s");
  await click("Start recording");
  await page.waitForTimeout(1950);
  await page.mouse.move(467, 184);
  await page.mouse.down();
  await page.waitForTimeout(910);
  for (let i = 1; i <= 36; i++) {
    await page.mouse.move(467 + i * 6, 184 + Math.sin(i * 0.14) * 82);
    await page.waitForTimeout(29);
  }
  await page.mouse.up();
  await page.waitForSelector("video");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("a[download]").click(),
  ]);
  await download.saveAs(".test-results/medusa.webm");
  assert.deepEqual(errors, []);
  console.log("Captured 10 second interactive performance");
} finally {
  await browser.close();
}
