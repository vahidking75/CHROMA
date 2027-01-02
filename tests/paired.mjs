import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://localhost:3000/");
  await page.waitForSelector(".wave");
  await click("Visualizers");
  await page.locator(".grid button").nth(4).click();
  await click("Mineral Wash");
  await click("Creative controls");
  await page.getByLabel(/Quality/).selectOption("Medium");
  await click("Close");
  await click("Forward 10 seconds");
  await click("Forward 10 seconds");
  await click("Export");
  await click("10s");
  await click("Start recording");
  await page.waitForSelector(".recording");
  await page.mouse.move(690, 295);
  await page.mouse.down();
  await page.evaluate(async () => {
    const canvas = document.querySelector(".stage canvas");
    const start = performance.now();
    for (let i = 0; i <= 300; i++) {
      const at = 900 + i * 25;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(0, at - performance.now() + start)),
      );
      const angle = i * 0.046;
      canvas.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          pointerType: "mouse",
          buttons: i === 300 ? 0 : 1,
          pressure: 0.5,
          clientX: 480 + (210 + 74 * Math.sin(3 * angle)) * Math.cos(angle),
          clientY: 295 + 159 * Math.sin(angle * 1.5),
        }),
      );
    }
  });
  await page.mouse.up();
  await page.waitForSelector("video");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("a[download]").click(),
  ]);
  await download.saveAs(
    ".test-results/" + (process.env.TAKE || "after") + ".webm",
  );
  assert.deepEqual(errors, []);
  console.log("Captured 10 second interactive performance");
} finally {
  await browser.close();
}
