import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.goto(process.env.BASE_URL || "http://localhost:3000/");
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Visualizers");
  await page.locator(".grid button").nth(7).click();
  await click("Crystal Culture");
  await click("Add favorite");
  await click("Liquid Alchemy");
  await click("Presets");
  await click("Crystal Culture");
  await page.getByRole("button", { name: "Remove favorite" }).waitFor();
  await click("Journeys");
  await click("Record journey");
  await page.waitForFunction(
    () => Number(document.querySelector("[aria-label=Seek]").value) > 0.25,
  );
  await page.touchscreen.tap(159, 317);
  await page.mouse.move(188, 302);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.move(230, 464, { steps: 12 });
  await page.mouse.up();
  await click("The Infinite Painter");
  await page.waitForTimeout(1000);
  await click("Stop and save");
  await page.getByText("Journey saved on this device").waitFor();
  await page.reload();
  await click("Journeys");
  const replay = page.getByRole("button", { name: /Replay Solar Drift/ });
  assert.match(await replay.innerText(), /2 gestures · Crystal Culture/);
  await replay.click();
  await page.getByRole("button", { name: "Stop replay" }).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Microscopic Universe", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.getByText("Replay ended").waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "The Infinite Painter", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Pause");
  await click("Journeys");
  await click("Delete journey");
  await click("Delete journey");
  assert.equal(await replay.count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Journey recording, reload, replay transitions and deletion passed",
  );
} finally {
  await browser.close();
}
