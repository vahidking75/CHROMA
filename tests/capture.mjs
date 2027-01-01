import { mkdirSync } from "node:fs";
mkdirSync(".test-results", { recursive: true });
import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => console.log(e));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 500));
});
await page.goto(process.env.BASE_URL || "http://localhost:3000");
await page.waitForSelector("canvas[data-ready]");
await page.waitForTimeout(700);
const snap = async (name) =>
  page.screenshot({ path: ".test-results/" + name + ".jpg", quality: 92 });
const click = async (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
await snap("new");
await click("Visualizers");
await page.waitForTimeout(700);
await snap("gallery01");
await click("Close");
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(1100);
await snap("newmobile");
await click("Journeys");
await page.waitForTimeout(500);
await snap("jmobile");
await b.close();
