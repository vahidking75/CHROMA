import { analyze } from "../src/analysis";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const raw = execFileSync(
  "ffmpeg",
  [
    "-v",
    "error",
    "-i",
    "public/solar-drift.mp3",
    "-ar",
    "22050",
    "-ac",
    "1",
    "-f",
    "f32le",
    "-",
  ],
  { maxBuffer: 10_000_000 },
);
const data = JSON.stringify(
  analyze(new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), 22050),
  (_, v) => (typeof v === "number" ? Math.round(v * 1000000) / 1000000 : v),
);
for (const path of ["public/demo.json", "public/release-0.4/demo.json"])
  writeFileSync(path, data);
