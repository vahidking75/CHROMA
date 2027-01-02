import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage();
p.on("pageerror", console.log);
await p.goto(process.env.BASE_URL || "http://localhost:3000");
await p.waitForSelector("canvas[data-ready]");
for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [844, 390],
  [850, 650],
  [360, 680],
]) {
  await p.setViewportSize({ width, height });
  await p.waitForTimeout(500);
  await p.screenshot({
    path: ".test-results/view" + width + ".jpg",
    quality: 90,
  });
}
await b.close();
