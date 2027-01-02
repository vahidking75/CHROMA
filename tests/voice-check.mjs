// Diagnostic signals only, no musical content. Run against a production build.
import { chromium } from "playwright";
import { readdirSync } from "node:fs";
import assert from "node:assert/strict";
const worker = readdirSync("dist/assets").find((n) =>
  n.startsWith("singing.worker-"),
);
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto(process.env.BASE_URL || "http://localhost:3151");
  const result = await p.evaluate(async (worker) => {
    const samples = new Float32Array(16 * 16000);
    let phase = 0;
    for (let i = 0; i < samples.length; i++) {
      const u = i / 16000,
        x = u % 4,
        v = Math.min(1, x * 8, (4 - x) * 8);
      if (u < 4) continue;
      if (u < 8) {
        samples[i] = v * 0.28 * Math.sin(u * 2 * Math.PI * 440);
        continue;
      }
      if (u < 12) {
        for (let k = 1; k < 9; k++)
          samples[i] +=
            (v *
              Math.exp(-x * (1 + k * 0.6)) *
              0.4 *
              Math.sin(u * 220 * k * 2 * Math.PI)) /
            k;
        continue;
      }
      const fundamental = 195 + 5 * Math.sin(x * 32) + x * 6;
      phase += (fundamental * Math.PI * 2) / 16000;
      for (let k = 1; k <= 26; k++) {
        const f = fundamental * k;
        const g = (mu, width) => Math.exp(-(((f - mu) / width) ** 2));
        samples[i] +=
          v *
          0.16 *
          Math.sin(phase * k) *
          (0.7 / k + g(730, 105) + 0.68 * g(1090, 130) + 0.39 * g(2440, 205));
      }
    }
    const w = new Worker("./assets/" + worker, { type: "module" });
    const scores = await new Promise((resolve, reject) => {
      w.onmessage = ({ data }) => {
        if (data.error) reject(Error(data.error));
        if (data.scores) resolve(data.scores);
      };
      w.onerror = (e) => reject(Error(e.message));
      w.postMessage({
        samples,
        url: new URL("./models/yamnet.onnx", document.baseURI).href,
      });
    });
    w.terminate();
    return [0, 4, 8, 12].map((t) =>
      Math.max(
        ...scores.filter((_, i) => i * 0.48 >= t && i * 0.48 + 0.975 < t + 4),
      ),
    );
  }, worker);
  console.log(
    "Peak singing score on silence, sine, pluck, formant sweep",
    result,
  );
  assert.ok(result.slice(0, 3).every((n) => n < 0.1));
} finally {
  await b.close();
}
