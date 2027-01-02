import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = ".test-results/soak";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("pageerror", (e) => {
    if (errors.length < 10) errors.push(e.message);
  });
  await page.addInitScript(() => {
    const prev = CanvasRenderingContext2D.prototype.fillRect;
    window.stats = { frames: 0, loops: 0, stalls: 0, clock: 0 };
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (
        this.canvas.parentElement?.classList.contains("stage") &&
        args[0] === 0 &&
        args[1] === 0 &&
        args[2] === this.canvas.width &&
        this.fillStyle === "#040409"
      ) {
        const s = window.stats,
          t = performance.now();
        s.frames++;
        if (s.clock && t - s.clock > 160) s.stalls++;
        s.clock = t;
      }
      return prev.apply(this, args);
    };
    const AudioCtor = window.Audio;
    window.Audio = class extends AudioCtor {
      constructor(...a) {
        super(...a);
        window.testAudio = this;
      }
    };
  });
  await page.goto(process.env.BASE_URL || "http://localhost:3000/");
  await page.evaluate(async () => {
    const req = indexedDB.open("keyval-store");
    await new Promise((resolve, reject) => {
      req.onsuccess = resolve;
      req.onerror = reject;
    });
    const tx = req.result.transaction("keyval", "readwrite");
    tx.objectStore("keyval").put(
      [
        {
          name: "Endurance",
          c: { scene: 12, seed: 423, palette: 10, discovery: true },
        },
      ],
      "presets",
    );
    await new Promise((resolve) => (tx.oncomplete = resolve));
    req.result.close();
  });
  await page.reload();
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Presets");
  await click("Endurance");
  await click("Repeat");
  await click("Play");
  await page.waitForFunction(() => window.testAudio.currentTime > 0.1);
  const start = Date.now(),
    rows = [];
  let prev = await page.evaluate(() => ({
    ...window.stats,
    pos: window.testAudio.currentTime,
    wall: performance.now(),
  }));
  const seconds = Math.max(90, Number(process.env.SECONDS_TEST || 900));
  for (let i = 0; i < Math.ceil(seconds / 15); i++) {
    const x = 80 + ((i * 61) % 215),
      y = 185 + ((i * 77) % 270);
    if (i % 3 === 0) await page.touchscreen.tap(x, y);
    else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      if (i % 3 === 1) await page.waitForTimeout(920);
      else await page.mouse.move(x + 60, y + 95, { steps: 14 });
      await page.mouse.up();
    }
    await page.waitForTimeout(
      Math.max(0, start + (i + 1) * 15000 - Date.now()),
    );
    const q = await page.evaluate(() => ({
      ...window.stats,
      width: document.querySelector(".stage canvas").width,
      wall: performance.now(),
      pos: window.testAudio.currentTime,
      heap: performance.memory?.usedJSHeapSize,
      paused: window.testAudio.paused,
    }));
    const image = await page
      .locator(".stage canvas")
      .evaluate((c) => c.toDataURL("image/jpeg", 0.8));
    writeFileSync(
      dir + "/" + i + ".jpg",
      Buffer.from(image.split(",")[1], "base64"),
    );
    const row = {
      second: (Date.now() - start) / 1000,
      fps: ((q.frames - prev.frames) * 1000) / (q.wall - prev.wall),
      loops: (rows.at(-1)?.loops || 0) + Number(prev.pos > q.pos),
      time: q.pos,
      width: q.width,
      stalls: q.stalls,
      heap: q.heap,
      paused: q.paused,
    };
    rows.push(row);
    prev = q;
    console.log(JSON.stringify(row));
    writeFileSync(
      dir + "/results.json",
      JSON.stringify({ errors, rows }, null, 2),
    );
  }
  assert.deepEqual(errors, []);
  assert.ok(
    rows.at(-1).loops >= Math.floor(seconds / 85) &&
      rows.every((x) => !x.paused),
  );
} finally {
  await browser.close();
}
