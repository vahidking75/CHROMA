// Deterministic frame checks, same song, gestures and playhead.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(".test-results", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto(process.env.DEV_URL || "http://localhost:3000");
  await p.waitForSelector(".wave");
  await p.evaluate(async () => {
    const { Studio } = await import("/src/engine.ts");
    const { Music } = await import("/src/audio.ts");
    const { defaults } = await import("/src/model.ts");
    const report = await (await fetch("/demo.json")).json();
    window.render = (offset, locked, seed) => {
      const c = { ...defaults, scene: 2, style: 3, seed, palette: 1 };
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "position:absolute;width:600px;height:400px";
      canvas.width = 600;
      canvas.height = 400;
      document.body.append(canvas);
      const music = new Music();
      music.report = report;
      music.el = {
        currentTime: 0,
        paused: false,
        readyState: 4,
        seeking: false,
        duration: 84,
      };
      music.context = { sampleRate: 44100 };
      music.analyser = { getByteFrequencyData: (buffer) => buffer.fill(78) };
      const studio = new Studio(canvas, music, c);
      studio.offset = offset;
      studio.locked = locked;
      cancelAnimationFrame(studio.frame);
      for (let j = 0; j < 48; j++) {
        const t = 26.231 + j / 30;
        music.el.currentTime = t;
        if (j === 6 || j === 24)
          studio.pointer(2, j === 6 ? 0.24 : 0.74, 0.58, true, 0.81);
        if (j === 8 || j === 26) studio.pointer(2, 0, 0, false);
        studio.render(t * 1000);
        cancelAnimationFrame(studio.frame);
      }
      const out = {
        frame: canvas.toDataURL("image/jpeg", 0.93),
        t: studio.direction.time,
        trees: studio.direction.keepsakes.length,
      };
      studio.stop();
      canvas.remove();
      return out;
    };
  });
  const draw = (...args) => p.evaluate((arr) => window.render(...arr), args);
  const zero = await draw(0, true, 42),
    early = await draw(500, true, 42),
    late = await draw(-500, true, 42),
    other = await draw(0, true, 109);
  assert.ok(zero.trees === 2);
  assert.ok(zero.frame === early.frame && zero.frame === late.frame);
  assert.ok(zero.frame !== other.frame);
  for (const [i, q] of [zero, other].entries())
    writeFileSync(
      ".test-results/seed" + i + ".jpg",
      Buffer.from(q.frame.split(",")[1], "base64"),
    );
  const live = await draw(250, false, 42);
  assert.ok(Math.abs(live.t - zero.t - 0.25) < 0.001);
  console.log(
    "Captures match at -500, 0, +500 ms. Live time advanced 250 ms. Two gestures retained with both seeds.",
  );
} finally {
  await b.close();
}
