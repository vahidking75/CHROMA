import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const ctx = await b.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const p = await ctx.newPage();
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 400));
  });
  p.on("response", (r) => {
    if (r.status() >= 400 || /wasm|onnx/.test(r.url()))
      console.log(r.status(), r.url());
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(process.env.BASE_URL || "http://localhost:3151");
  await p.waitForSelector(".wave");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.reload();
  await p.waitForSelector(".wave");
  assert.ok(
    await p.evaluate(() => navigator.serviceWorker.controller !== null),
  );
  await click("Music analysis");
  await click("Scan for singing");
  const start = Date.now();
  await p.getByText(/YAMNet ·|Scan unavailable/).waitFor({ timeout: 100000 });
  const result = await p.getByText(/YAMNet ·|Scan unavailable/).innerText();
  console.log(result, Date.now() - start);
  assert.match(result, /YAMNet · No clear singing/);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector(".wave");
  const range = await p.evaluate(async () => {
    const r = await fetch("./solar-drift.mp3", {
      headers: { Range: "bytes=100-199" },
    });
    return [r.status, (await r.arrayBuffer()).byteLength];
  });
  assert.deepEqual(range, [206, 100]);
  await click("Play");
  await p.waitForTimeout(1550);
  await click("Pause");
  await p.setViewportSize({ width: 844, height: 390 });
  await click("Visualizers");
  await p.waitForSelector(".variations button");
  assert.equal(
    await p
      .locator(".grid img")
      .evaluateAll((imgs) =>
        imgs.every((im) => im.complete && im.naturalWidth > 0),
      ),
    true,
  );
  console.log(
    "Offline reload, byte range, player, rotation and gallery passed",
  );
} finally {
  await b.close();
}
