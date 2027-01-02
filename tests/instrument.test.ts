import test from "node:test";
import assert from "node:assert/strict";
import { analyze, interpret } from "../src/analysis";
import { presentationTime, outputQueue, accentScale } from "../src/pulse";
import { defaults, empty } from "../src/model";
import { Director } from "../src/director";
import { transform } from "../src/surface";
import { singing } from "../src/listen";

const rate = 22050;
function drum(shift: number) {
  return analyze(
    Float32Array.from({ length: rate * 16 }, (_, i) => {
      const t = i / rate - 0.18 - shift;
      if (t < 0) return 0;
      return (
        (0.48 + 0.34 * Number(Math.floor(t / 0.5) % 4 === 0)) *
        Math.exp(-33 * (t % 0.5)) *
        Math.sin(2 * Math.PI * 97 * (t % 0.5))
      );
    }),
    rate,
  );
}
test("a 137ms time shift moves the actual beat grid and visual peak at fixed tempo", () => {
  const a = drum(0),
    b = drum(0.137);
  assert.equal(a.bpm, b.bpm);
  const errors = (r: typeof a, shift: number) =>
    r.grid
      .filter((q) => q.time > 1 && q.time < 15)
      .map((q) => Math.abs(((q.time - 0.18 - shift + 0.25) % 0.5) - 0.25));
  for (const [r, shift] of [
    [a, 0],
    [b, 0.137],
  ] as const) {
    const e = errors(r, shift);
    console.log(
      r.bpm,
      shift,
      e.length,
      "max beat error (ms)",
      1000 * Math.max(...e),
    );
    assert.ok(e.length >= 26 && Math.max(...e) < 0.014);
  }
  function peak(r: typeof a) {
    let level = 0,
      ms = 0;
    for (let i = 2090; i < 2430; i++) {
      const x = interpret(r, i / 1000, 16, [0, 0, 0, 0], 0, 0);
      const scale = accentScale(x.beat, x.kick, 0, false, false);
      if (scale > level) {
        ms = i;
        level = scale;
      }
    }
    return ms;
  }
  console.log("camera peaks", peak(a), peak(b));
  assert.ok(Math.abs(peak(b) - peak(a) - 137) <= 6);
});
test("presentation offset is isolated from export, including limits and invalid values", () => {
  for (const ms of [-500, -150, 0, 190, 500, NaN])
    assert.equal(presentationTime(2, ms, 12, true), 2);
  assert.equal(presentationTime(2, 190, 12, false), 2.19);
  assert.ok(
    Math.abs(
      outputQueue(
        {
          state: "running",
          currentTime: 7,
          getOutputTimestamp: () => ({
            contextTime: 6.91,
            performanceTime: 994,
          }),
        } as AudioContext,
        1000,
      )! - 84,
    ) <= 1,
  );
});
test("rotation and pinch keep the midpoint attached to the content", () => {
  const c = transform(
    defaults,
    { x: 640, y: 400, d: 200, angle: 0 },
    { x: 680, y: 380, d: 300, angle: Math.PI / 2 },
    1280,
    800,
  );
  assert.deepEqual(c, {
    x: 0.03125,
    y: -0.025000000000000022,
    zoom: 1.5,
    rotation: Math.PI / 2,
  });
});
test("neural scores are centred, quiet sections stay empty, and scans leave the acoustic report intact", () => {
  const r = drum(0),
    scores = Array(34).fill(0);
  scores[7] = scores[8] = scores[9] = 0.8;
  const v = singing(r, scores);
  assert.equal(v.voice[0], 0);
  assert.ok(v.voice[Math.round(4.19 * r.fps)] > 0.2);
  assert.equal(v.voice.at(-1), 0);
  assert.ok(!r.phrases.length);
  const d = new Director();
  assert.ok(
    d.at(r, defaults, 4, { ...empty, voice: 0.7 }, []).closeness >
      d.at(r, defaults, 4, empty, []).closeness,
  );
});
import { pulseFeel } from "../src/listen";
test("rephrase the same local clock without shifting bass events", () => {
  const r = drum(0);
  for (const rate of [0.5, 1.5, 2]) {
    const other = pulseFeel(r, rate);
    assert.equal(other.bpm, rate * r.bpm);
    assert.equal(other.hits, r.hits);
    assert.ok(Math.abs(other.grid.length - rate * r.grid.length) < 2);
    assert.ok(Math.abs(other.grid[0].time - r.grid[0].time) < 1e-7);
  }
});
