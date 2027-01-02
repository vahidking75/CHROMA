import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".test-results", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 960, height: 600 } });
  page.on("pageerror", (err) => console.log(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  await page.addInitScript(() => {
    window.times = [];
    const fill = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (...p) {
      if (
        this.canvas.parentElement?.classList.contains("stage") &&
        this.fillStyle === "#040409" &&
        p[2] === this.canvas.width
      )
        window.times.push([performance.now(), this.canvas.width]);
      return fill.apply(this, p);
    };
  });
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await page.waitForSelector("canvas[data-ready]");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Forward 10 seconds");
  await click("Play");
  for (const i of process.argv.slice(2)) {
    await page.locator('.strip [data-world="' + i + '"]').click();
    await page.waitForTimeout(1800);
    await page.evaluate(() => (window.times = []));
    if (i === "8" && process.env.SWITCH) {
      for (const name of ["Baba Karam", "Arab Gulf", "Azeri", "Bandari"]) {
        await page.waitForTimeout(2300);
        await click(name);
      }
      await page.waitForTimeout(800);
    } else await page.waitForTimeout(Number(process.env.PACE_MS || 10000));
    const frames = await page.evaluate(() => window.times);
    const gaps = frames
      .slice(1)
      .map(([v], i) => v - frames[i][0])
      .sort((a, b) => a - b);
    console.log(
      i,
      frames.length,
      "frames",
      Math.round((1000 * gaps.length) / (frames.at(-1)[0] - frames[0][0])),
      "fps",
      gaps[Math.floor(gaps.length * 0.95)],
      "p95 ms",
      gaps.filter((g) => g > 60).length,
      ">60ms",
      new Set(frames.map((f) => f[1])),
    );
    await page.screenshot({
      path: ".test-results/" + (process.env.RUN || "perf") + i + ".jpg",
    });
  }
} finally {
  await b.close();
}
