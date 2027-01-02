import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = ".test-results/compare";
mkdirSync(dir, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 480, height: 320 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 400));
  });
  await page.goto(process.env.DEV_URL || "http://localhost:3000");
  await page.waitForSelector("canvas[data-ready]");
  await page.evaluate(async () => {
    const { graphics, creators, scenePalettes } =
      await import("/src/engine.ts");
    const { defaults, palettes } = await import("/src/model.ts");
    const { Director } = await import("/src/director.ts");
    const { interpret } = await import("/src/analysis.ts");
    const r = await (await fetch("/demo.json")).json();
    const gl = graphics(),
      can = document.createElement("canvas"),
      ctx = can.getContext("2d"),
      director = new Director();
    const w = (can.width = 420),
      h = (can.height = 280);
    gl.setSize(w, h);
    window.draw = ([scene, style, seed, time]) => {
      const c = {
        ...defaults,
        scene,
        style,
        seed,
        palette: scenePalettes[scene],
      };
      const q = r.cues[Math.floor((time * r.fps) / r.hop)],
        v = q.bands;
      const a = interpret(
        r,
        time,
        84,
        [v[0], v[1], v[3], v[5], v[2], v[4]],
        q.power * r.rms,
        0,
      );
      const d = director.at(r, c, time, a, []);
      const world = creators[scene](gl);
      ctx.save();
      ctx.fillStyle = "#040409";
      ctx.fillRect(0, 0, w, h);
      world.draw({
        w,
        h,
        a,
        d,
        c,
        t: d.journey,
        touches: [],
        ctx,
        dt: 1 / 30,
        p: palettes[c.palette].slice(1),
        budget: 1,
      });
      ctx.restore();
      world.dispose?.();
      return can.toDataURL("image/jpeg", 0.94).split(",")[1];
    };
  });
  const counts = await page.evaluate(async () =>
    (await import("/src/genome.ts")).families.map((f) => f.styles.length),
  );
  for (const [i, count] of counts.entries())
    for (let j = 0; j < count; j++) {
      const values = [];
      for (const [seed, time] of [
        [42, 1.65],
        [42, 70.55],
        [3978, 70.55],
        [42, 70.55],
      ]) {
        const img = await page.evaluate(
          (args) => window.draw(args),
          [i, j, seed, time],
        );
        values.push(img);
        writeFileSync(
          dir + "/" + i + "-" + j + "-" + values.length + ".jpg",
          Buffer.from(img, "base64"),
        );
      }
      assert.notEqual(values[0], values[1]);
      assert.notEqual(values[1], values[2]);
      assert.equal(values[1] === values[3], true);
      console.log("Verified", i, j);
    }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
