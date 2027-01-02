// Optional comparison process, outside the app bundle. Set ESSENTIA_JS
// to a separate installation of MTG's essentia.js (AGPL-3.0).
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { analyze } from "../src/analysis";
import { writeFileSync, mkdirSync } from "node:fs";
const { Essentia, EssentiaWASM } = createRequire(import.meta.url)(
  process.env.ESSENTIA_JS!,
);
const e = new Essentia(EssentiaWASM);
const decode = (path: string, rate: number) => {
  const raw = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      path,
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 100000000 },
  );
  return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
};
mkdirSync(".test-results", { recursive: true });
for (const [index, file] of process.argv.slice(2).entries()) {
  const i = index + Number(process.env.OFFSET || 0);
  const r = analyze(decode(file, 22050), 22050);
  const audio = decode(file, 44100);
  const beats: number[] = [];
  const estimates: number[] = [];
  const before = Date.now();
  for (let start = 0; start < audio.length; start += 44100 * 32) {
    const slice = audio.subarray(start, start + 44100 * 32);
    if (slice.length < 44100 * 8) break;
    const input = e.arrayToVector(slice);
    const result = e.RhythmExtractor2013(input, 208, "multifeature", 40);
    estimates.push(Math.round(result.bpm));
    for (let j = 0; j < result.ticks.size(); j++)
      beats.push(start / 44100 + result.ticks.get(j));
    input.delete();
    for (const v of Object.values(result))
      if (typeof v === "object") (v as any)?.delete?.();
  }
  console.log(i, r.bpm, estimates.join(","), Date.now() - before);
  writeFileSync(
    ".test-results/reference-" + i + ".json",
    JSON.stringify({
      beats,
      estimates,
      grid: r.grid,
      bpm: r.bpm,
      tempo: r.windows.map((w) => w.bpm),
      meters: r.meters,
      onsets: r.hits,
      high: r.strikes,
    }),
  );
}
