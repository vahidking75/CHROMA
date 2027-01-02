import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
mkdirSync(".test-results", { recursive: true });
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await p.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      window.track = this;
      return play.call(this);
    };
  });
  await p.goto(process.env.BASE_URL || "http://localhost:3000");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const shot = (name) =>
    p.screenshot({ path: ".test-results/" + name + ".jpg", quality: 89 });
  await p.waitForSelector(".wave");
  await click("Liquid Alchemy");
  await click("Play");
  await click("Creative controls");
  await p.getByRole("switch", { name: "Follow sections" }).click();
  await click("Close");
  await p.evaluate(() => {
    window.track.currentTime = 13.45;
  });
  await p.waitForTimeout(340);
  await p.mouse.move(700, 350);
  await p.mouse.down();
  await p.waitForFunction(() => window.track.currentTime > 15.0);
  assert.equal(await p.locator(".styleLabel").innerText(), "Solar Silk");
  await p.mouse.up();
  await p.waitForFunction(
    () => document.querySelector(".styleLabel").innerText !== "Solar Silk",
  );
  console.log(
    "Section changed on release",
    await p.locator(".styleLabel").innerText(),
  );
  await click("Creative controls");
  await p.getByRole("switch", { name: "Follow sections" }).click();
  await click("Close");
  await click("The Infinite Painter");
  await p.waitForTimeout(450);
  await p.mouse.move(805, 330);
  await p.mouse.down();
  for (let i = 1; i <= 40; i++)
    await p.mouse.move(
      645 + 160 * Math.cos((i * Math.PI) / 20),
      330 + 160 * Math.sin((i * Math.PI) / 20),
    );
  await p.mouse.up();
  await click("Music analysis");
  await p
    .getByText(/circle ·/)
    .first()
    .waitFor({ timeout: 3500 });
  console.log("Detected loop during live playback");
  await click("Close");
  await click("Visualizers");
  await click("Woodblock");
  await p.waitForTimeout(450);
  await click("Gesture guide");
  await p
    .getByRole("dialog")
    .getByText("Guide the flock across the print.")
    .waitFor();
  await shot("guideDesktop");
  await click("Close");
  await click("Pause");
  for (const width of [390, 320]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 640 });
    await click("The Singing Biosphere");
    await p.waitForTimeout(340);
    await shot("adaptive" + width);
    await click("Visualizers");
    await p.waitForTimeout(340);
    await shot("styles" + width);
    await click("Sun Choir");
    await click("Gesture guide");
    await p.waitForTimeout(340);
    await shot("guide" + width);
    await click("Close");
    assert.equal(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
      true,
    );
  }
  assert.deepEqual(errors, []);
  console.log("Guide, 3-style gallery, desktop and mobile playback passed");
} finally {
  await browser.close();
}
