import { analyze } from "../src/analysis";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { singing } from "../src/listen";
for (const [index, file] of process.argv.slice(2).entries()) {
  const i = index + Number(process.env.OFFSET || 0);
  const raw = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-ar", "22050", "-ac", "1", "-f", "f32le", "-"],
    { maxBuffer: 100000000 },
  );
  const r = analyze(
    new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4),
    22050,
  );
  const path = ".test-results/reference-" + i + ".json";
  const ref = existsSync(path)
    ? JSON.parse(readFileSync(path, "utf8")).beats
    : [];
  const grid = r.grid.map((b) => b.time);
  function compare(x: number[], y: number[]) {
    const diffs = x
      .map((t) =>
        y.reduce((acc: number, b: number) => Math.min(acc, Math.abs(t - b)), 1),
      )
      .sort((a, b) => a - b);
    return [
      Math.round((diffs.filter((n) => n < 0.07).length / diffs.length) * 100),
      Math.round(diffs[Math.floor(diffs.length / 2)] * 1000),
    ];
  }
  const voice = ".test-results/voice-" + i + ".json";
  const model = existsSync(voice)
    ? singing(r, JSON.parse(readFileSync(voice, "utf8")))
    : undefined;
  console.log(
    i,
    r.bpm,
    grid.length,
    "windows",
    r.windows.filter((w) => w.bpm).length + "/" + r.windows.length,
    "P and R at 70ms / lag",
    compare(grid, ref),
    compare(ref, grid),
    "meters",
    [3, 4].map((m) => r.meters.filter((n) => n === m).length),
    "voice, seconds",
    model?.phrases.length,
    Math.round(model?.phrases.reduce((v, q) => v + q.end - q.start, 0) || 0),
  );
  console.log(r.windows.map((w) => w.bpm).join(" "));
}
