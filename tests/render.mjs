import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const root = ".test-results/worlds";
mkdirSync(root, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await b.newPage({ viewport: { width: 780, height: 510 } });
page.on("pageerror", (e) => console.log(e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 1500));
});
await page.goto("http://localhost:3000");
await page.waitForSelector("canvas[data-ready]");
await page.evaluate(async () => {
  const { graphics, creators, scenePalettes } = await import("/src/engine.ts");
  const { defaults, empty, palettes } = await import("/src/model.ts");
  const { Director } = await import("/src/director.ts");
  const { interpret } = await import("/src/analysis.ts");
  const r = await (await fetch("/demo.json")).json();
  const gl = graphics(),
    can = document.createElement("canvas"),
    ctx = can.getContext("2d"),
    director = new Director();
  let world;
  window.showFrame = (i, s, j, w, h, ts) => {
    if (!j) {
      world?.dispose?.();
      world = creators[i](gl);
      gl.setSize(w, h);
      can.width = w;
      can.height = h;
    }
    const time = ts + j * 0.17,
      c = { ...defaults, scene: i, style: s, palette: scenePalettes[i] };
    const a =
      time === 0
        ? empty
        : interpret(r, time, 84, [0.3, 0.5, 0.23, 0.1], 0.05, 0.07);
    const d = director.at(r, c, time, a, []);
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
      dt: 0.16,
      p: palettes[c.palette].slice(1),
      budget: 1,
    });
    ctx.restore();
    return can.toDataURL("image/jpeg", 0.95).split(",")[1];
  };
});
const counts = await page.evaluate(async () =>
  (await import("/src/genome.ts")).families.map((f) => f.styles.length),
);
for (const i of process.argv.slice(2).length
  ? process.argv.slice(2).map(Number)
  : counts.keys()) {
  for (let s = +(process.env.FROM || 0); s < counts[i]; s++)
    for (let j = 0; j < Number(process.env.N || 1); j++) {
      const params = [
        i,
        s,
        j,
        +(process.env.W || 600),
        +(process.env.H || 400),
        +(process.env.AT || 0),
      ];
      const img = await page.evaluate(
        (args) => window.showFrame(...args),
        params,
      );
      writeFileSync(
        root + "/" + i + "-" + s + "-" + j + ".jpg",
        Buffer.from(img, "base64"),
      );
    }
}
await b.close();
