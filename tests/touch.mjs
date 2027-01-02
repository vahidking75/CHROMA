import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  await p.goto(process.env.BASE_URL || "http://localhost:3000/");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.waitForSelector(".wave");
  await click("The Infinite Painter");
  await p.waitForTimeout(700);
  await p.evaluate(() => {
    const c = document.querySelector(".stage canvas");
    window.samples = [];
    window.captures = new Set();
    for (const type of [
      "pointerdown",
      "pointermove",
      "pointercancel",
      "pointerup",
      "gotpointercapture",
      "lostpointercapture",
    ]) {
      c.addEventListener(type, (e) => {
        if (type === "gotpointercapture") window.captures.add(e.pointerId);
        if (type === "lostpointercapture") window.captures.delete(e.pointerId);
        window.samples.push([type, e.pointerId, e.pressure]);
      });
    }
  });
  const touch = (type, ...points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: points.map(([x, y, force], id) => ({
        x,
        y,
        id: id + 1,
        force: force || 0.5,
      })),
    });
  const clean = async () => {
    await p.waitForTimeout(150);
    assert.deepEqual(
      await p.evaluate(() => [
        scrollY,
        visualViewport.scale,
        window.captures.size,
      ]),
      [0, 1, 0],
    );
  };
  await touch("Start", [70, 197, 0.3], [260, 210, 0.82]);
  for (let i = 0; i < 14; i++)
    await touch(
      "Move",
      [70 + i, 204 + i * 21, 0.3],
      [260 - i, 214 + i * 20, 0.82],
    );
  assert.equal(await p.evaluate(() => window.captures.size), 2);
  await touch("End");
  await clean();
  await p.screenshot({ path: ".test-results/independent.jpg" });
  const points = await p.evaluate(() =>
    window.samples.filter((v) => v[0] === "pointermove"),
  );
  assert.equal(new Set(points.map((v) => v[1])).size, 2);
  assert.ok(points.some((v) => v[2] < 0.4) && points.some((v) => v[2] > 0.7));
  const zoom = async () => {
    await click("Composition");
    const values = await p
      .locator(".sheet input[type=range]")
      .evaluateAll((list) => list.map((el) => +el.value));
    await click("Close");
    return values;
  };
  const initial = await zoom();
  assert.deepEqual(initial, [0, 1, 0, 0]);
  await click("Liquid Alchemy");
  await p.waitForTimeout(450);
  await touch("Start", [95, 220]);
  await touch("Start", [95, 220], [243, 310]);
  await touch("Move", [53, 333], [310, 270]);
  await touch("Move", [54, 332], [311, 271]);
  await touch("Cancel");
  await clean();
  const view = await zoom();
  console.log("Camera", view);
  assert.ok(
    view[1] > 1.3 && Math.abs(view[0]) > 0.2 && Math.abs(view[3]) > 0.005,
  );
  await p.setViewportSize({ width: 844, height: 390 });
  await touch("Start", [190, 98], [480, 110]);
  await touch("Move", [180, 107], [510, 123]);
  await touch("End", [180, 107]);
  await touch("Move", [200, 168]);
  await touch("End");
  await clean();
  await click("Creative controls");
  const scope = await p.evaluate(() => [
    getComputedStyle(document.querySelector(".stage canvas")).touchAction,
    getComputedStyle(document.querySelector(".sheet")).touchAction,
    getComputedStyle(document.querySelector(".sheet")).userSelect,
  ]);
  assert.equal(scope[0], "none");
  assert.notEqual(scope[1], "none");
  assert.notEqual(scope[2], "none");
  assert.deepEqual(errors, []);
  console.log(
    "Two pointer IDs, pressure, capture, cancellation, pinch, pan, rotation, orientation and menu scope passed.",
  );
} finally {
  await b.close();
}
