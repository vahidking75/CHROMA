import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 850, height: 650 } });
  page.setDefaultTimeout(14000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 400));
  });
  const click = async (name) => {
    await page.getByRole("button", { name, exact: true }).first().click();
  };
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await page.waitForSelector(".wave");
  await page.waitForTimeout(1100);
  await click("Creative controls");
  await page.getByLabel(/Quality/).selectOption("Low");
  await click("Close");
  const frames = [];
  for (const scene of [
    "Liquid Alchemy",
    "Infinite Dream Realms",
    "The Singing Biosphere",
    "Cosmic Anatomy",
    "The Infinite Painter",
    "Impossible Geometry",
    "Microscopic Universe",
    "Persian Dance",
    "Psychedelic Carnival",
  ]) {
    await click(scene);
    await page.mouse.click(360, 213);
    await page.waitForTimeout(160);
    frames.push(
      await page.locator(".stage canvas").evaluate((c) => c.toDataURL().length),
    );
  }
  assert.equal(new Set(frames).size, 9);
  assert.ok(frames.every((n) => n > 5000));
  console.log("Rendered all scenes", frames);
  await click("Add favorite");
  await click("Presets");
  await page.getByLabel("Preset name").fill("Test scene");
  await click("Save");
  await page.getByText("Preset saved on this device").waitFor();
  await page.reload();
  await click("Presets");
  await click("Test scene");
  assert.equal(
    await page
      .getByLabel("Psychedelic Carnival", { exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Composition");
  await click("9:16");
  await page.getByRole("switch", { name: "Safe-area guides" }).click();
  await click("Close");
  const bounds = await page.locator(".stage").boundingBox();
  assert.ok(Math.abs(bounds.width / bounds.height - 9 / 16) < 0.01);
  await click("Play");
  await page.waitForTimeout(1100);
  await click("Music analysis");
  console.log("Inspector", await page.locator(".sheet").innerText());
  assert.match(await page.locator(".sheet").innerText(), /116 BPM/);
  await click("Close");
  await click("Pause");
  await click("Forward 10 seconds");
  assert.ok(+(await page.getByLabel("Seek").inputValue()) > 10);
  await click("Export");
  await click("5s");
  await click("Start recording");
  await page.waitForSelector("video");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("a[download]").click(),
  ]);
  await download.saveAs(".test-results/clip.webm");
  console.log("Saved clip");
  await click("Close");
  await click("Import audio");
  await page
    .locator("input[type=file]")
    .setInputFiles(process.env.AUDIO || "public/solar-drift.mp3");
  await page.getByText(/I have permission/).click();
  await page.waitForSelector("button[aria-label=Pause]");
  await click("Music analysis");
  await page.waitForSelector(".segments button");
  console.log("Imported", await page.locator(".metrics").innerText());
  await click("Close");
  await click("Pause");
  for (const [width, height] of [
    [390, 844],
    [320, 640],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(210);
    const size = await page.locator(".player").boundingBox();
    assert.ok(
      size.x > 0 &&
        size.x + size.width <= width &&
        size.y + size.height <= height,
    );
    await page.screenshot({ path: ".test-results/" + width + ".jpg" });
  }
  assert.deepEqual(errors, []);
  console.log("Browser test passed");
} finally {
  console.log(errors.slice(0, 2));
  await browser.close();
}
