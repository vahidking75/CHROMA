import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-webgpu",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 660, height: 530 } });
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 300));
  });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(process.env.BASE_URL || "http://localhost:3000");
  await p.waitForSelector(".wave");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const adapter = await p.evaluate(async () => {
    const a = await navigator.gpu?.requestAdapter();
    return {
      software:
        !a ||
        a.info?.isFallbackAdapter ||
        /swiftshader|llvmpipe|software/i.test(a.info?.architecture || ""),
      name: a?.info?.architecture,
    };
  });
  console.log("Adapter", adapter);
  const lost = [];
  p.on("console", (m) => {
    if (/CONTEXT_LOST_WEBGL|Device Lost/.test(m.text())) lost.push(m.text());
  });
  await click("Impossible Geometry");
  await click("Visualizers");
  await click("Brass Cathedral");
  await click("Creative controls");
  await p.getByRole("switch", { name: "WebGPU lighting" }).click();
  await click("Close");
  await click("Play");
  await p.waitForTimeout(6300);
  await p.screenshot({ path: ".test-results/webgpu.jpg" });
  await click("Music analysis");
  console.log((await p.locator(".sheet").innerText()).slice(-240));
  await p
    .getByText(adapter.software ? /Hardware lighting unavailable/ : /WebGPU/)
    .waitFor({ timeout: 12000 });
  assert.ok(
    await p
      .locator(".stage canvas")
      .evaluate((c) => c.toDataURL().length > 4000),
  );
  assert.deepEqual(lost, []);
  console.log(
    adapter.software
      ? "Software adapter safely bypassed"
      : "Brass Cathedral on WebGPU",
  );
} finally {
  await b.close();
}
