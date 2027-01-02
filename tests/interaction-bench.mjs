import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const folder = ".test-results/" + (process.env.RUN || "interaction");
mkdirSync(folder, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const old = CanvasRenderingContext2D.prototype.fillRect;
    window.stats = [];
    CanvasRenderingContext2D.prototype.fillRect = function (...a) {
      if (
        this.canvas.parentElement?.classList.contains("stage") &&
        this.fillStyle === "#040409" &&
        a[2] === this.canvas.width
      )
        window.stats.push([performance.now(), this.canvas.width]);
      return old.apply(this, a);
    };
    const create = AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource = function (el) {
      window.track = el;
      return create.apply(this, arguments);
    };
  });
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await page.waitForSelector(".wave");
  const click = (n) =>
    page.getByRole("button", { name: n, exact: true }).first().click();
  await click("Play");
  const scenes = process.argv.slice(2).length
    ? process.argv.slice(2)
    : Array.from({ length: 16 }, (_, i) => i);
  for (const index of scenes) {
    for (
      let style = Number(process.env.FROM || 0);
      style < (+index === 8 ? 4 : Number(process.env.STYLES || 2));
      style++
    ) {
      if (!style || style === +process.env.FROM)
        await page.locator('.strip [data-world="' + index + '"]').click();
      if (style) {
        await click("Visualizers");
        await page.locator(".variations button").nth(style).click();
      }
      await page.evaluate(() => {
        window.track.currentTime = 19;
      });
      await page.waitForTimeout(1120);
      await page.mouse.move(800, 340);
      await page.mouse.down();
      const frames = await page.evaluate(
        async (duration) => {
          const el = document.querySelector(".stage canvas");
          window.stats = [];
          const start = performance.now();
          await new Promise((resolve) => {
            function move() {
              const t = performance.now() - start,
                theta = t * 0.007;
              if (t > duration) return resolve();
              el.dispatchEvent(
                new PointerEvent("pointermove", {
                  bubbles: true,
                  pointerId: 1,
                  pointerType: "mouse",
                  buttons: 1,
                  clientX: 640 + 160 * Math.cos(theta),
                  clientY: 340 + 150 * Math.sin(theta),
                }),
              );
              requestAnimationFrame(move);
            }
            move();
          });
          return window.stats;
        },
        +(process.env.DURATION || 3300),
      );
      await page.mouse.up();
      assert.ok(frames.length > 4);
      const gaps = frames
        .slice(1)
        .map(([v], i) => v - frames[i][0])
        .sort((a, b) => a - b);
      console.log(
        index,
        style,
        Math.round((1000 * gaps.length) / (frames.at(-1)[0] - frames[0][0])),
        Math.round(gaps[Math.floor(0.95 * gaps.length)]),
        gaps.filter((v) => v > 60).length,
        frames.at(-1)[1],
      );
      await page.screenshot({
        path: folder + "/" + index + "-" + style + ".jpg",
      });
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
