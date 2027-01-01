import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 720 },
  });
  await page.addInitScript(() => {
    const make = AudioContext.prototype.createMediaStreamDestination;
    AudioContext.prototype.createMediaStreamDestination = function () {
      return (window.mix = make.call(this));
    };
    const fromElement = AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource = function (el) {
      window.demo = el;
      return fromElement.call(this, el);
    };
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await page.waitForSelector(".wave");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Persian Dance");
  await click("Creative controls");
  await page.getByLabel(/Quality/).selectOption("High");
  await click("Close");
  await click("Forward 10 seconds");
  await click("Play");
  await page.waitForFunction(() => window.demo.currentTime >= 12.32);
  await page.evaluate(() => {
    const stream = document.querySelector(".stage canvas").captureStream(30);
    stream.addTrack(window.mix.stream.getAudioTracks()[0].clone());
    const recorder = (window.recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp8,opus",
      videoBitsPerSecond: 6800000,
    }));
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      a.download = "dances.webm";
      a.click();
    };
    window.start = window.demo.currentTime;
    recorder.start();
  });
  const cue = (n) =>
    page.waitForFunction(
      (n) => window.demo.currentTime - window.start >= (60 * n) / 116,
      n,
    );
  for (const [i, name] of [
    "Bandari",
    "Baba Karam",
    "Arab Gulf",
    "Azeri",
  ].entries()) {
    if (i) {
      await cue(8 * i - 0.25);
      await click(name);
    }
    await cue(8 * i + 3);
    await page.mouse.click([576, 330, 860, 576][i], 308);
  }
  const output = page.waitForEvent("download");
  await cue(32);
  await page.evaluate(() => window.recorder.stop());
  await (await output).saveAs(".test-results/dances.webm");
  console.log(
    "Recorded four styles from demo at",
    await page.evaluate(() => window.start),
  );
} finally {
  await browser.close();
}
