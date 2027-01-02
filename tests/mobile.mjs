import { firefox, webkit, chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".test-results", { recursive: true });
for (const kind of [firefox, chromium, webkit]) {
  const name = kind.name();
  if (process.env.ENGINE && name !== process.env.ENGINE) continue;
  const browser = await kind.launch(
    kind === chromium
      ? {
          executablePath: process.env.CHROME || "/usr/bin/chromium",
          args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
        }
      : kind === webkit && process.env.WEBKIT
        ? { executablePath: process.env.WEBKIT }
        : {},
  );
  try {
    const page = await browser.newPage(
      kind === webkit
        ? devices["iPhone 13"]
        : kind === chromium
          ? devices["Pixel 7"]
          : { viewport: { width: 1140, height: 740 } },
    );
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "warning") console.log(m.text().slice(0, 120));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(name, m.text().slice(0, 200));
    });
    page.setDefaultTimeout(14000);
    await page.goto(process.env.BASE_URL || "http://localhost:3000");
    const click = async (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.waitForSelector(".wave");
    await page.waitForTimeout(2200);
    console.log(
      "image length",
      await page
        .locator(".stage canvas")
        .evaluate((el) => [el.width, el.height, el.toDataURL().length]),
    );
    await page.screenshot({ path: ".test-results/" + name + ".jpg" });
    await click("Cosmic Anatomy");
    if (kind !== firefox) await page.touchscreen.tap(100, 208);
    await click("Play");
    await page.waitForTimeout(1400);
    console.log(
      await page.locator(".player").innerText(),
      await page.locator(".toast").allTextContents(),
    );
    await page.waitForFunction(
      () => +document.querySelector("[aria-label=Seek]").value > 0.4,
    );
    await click("Pause");
    await click("Color palette");
    await click("Lagoon");
    await click("Close");
    await click("Visualizers");
    assert.equal(await page.locator(".grid img").count(), 16);
    await click("Close");
    await click("Discover");
    await click("Fullscreen");
    await click("Exit fullscreen");
    assert.deepEqual(errors, []);
    console.log(name, "passed");
  } finally {
    await browser.close();
  }
}
