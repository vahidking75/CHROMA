import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bassEvents, bassPulse, MediaClock } from "../src/pulse";
import { analyze, type Report } from "../src/analysis";
import { Director } from "../src/director";
import { defaults, empty, type Frame } from "../src/model";
import { choreograph } from "../src/worlds/choreography";

const rate = 22050;
test("detect bass independently of the tempo grid and release between accents", () => {
  const times = [0.11, 0.61, 0.797, 1.11, 1.61];
  const input = new Float32Array(rate * 2);
  for (const t of times)
    for (let j = 0; j < rate * 0.15; j++) {
      input[Math.floor(t * rate) + j] =
        0.7 *
        Math.sin((2 * Math.PI * 75 * j) / rate) *
        Math.exp((-32 * j) / rate);
    }
  const hits = bassEvents(input, rate);
  assert.equal(hits.length, times.length);
  for (const [i, hit] of hits.entries()) {
    assert.ok(Math.abs(hit.time - times[i]) < 0.015);
    assert.ok(bassPulse(hits, hit.time + 0.034, 120) > 0.5);
  }
  assert.equal(bassPulse(hits, 0.05, 120), 0);
  assert.equal(bassPulse(hits, 2.2, 120), 0);
  assert.ok(bassPulse(hits, 0.28, 150) < bassPulse(hits, 0.28, 90));
  assert.deepEqual(bassEvents(new Float32Array(rate), rate), []);
  assert.deepEqual(
    bassEvents(
      Float32Array.from(
        { length: rate },
        (_, i) => 0.3 * Math.sin((2 * Math.PI * 4200 * i) / rate),
      ),
      rate,
    ),
    [],
  );
});
test("clock interpolates quantized time, bounds stalls and reanchors on pause and seek", () => {
  const clock = new MediaClock();
  let last = 0;
  for (let frame = 0; frame <= 300; frame++) {
    const t = frame / 60,
      v = clock.read(Math.floor(t * 25) / 25, t * 1000, true);
    assert.ok(v >= last && Math.abs(v - t) < 0.045);
    last = v;
  }
  for (let i = 1; i <= 28; i++)
    assert.ok(clock.read(5, 5000 + i * 17, true) <= 5.08);
  assert.equal(clock.read(5, 5500, false), 5);
  assert.equal(clock.read(43, 5517, true), 43);
  assert.equal(clock.read(1, 5534, true), 1);
});
test("tempo changes the continuous travel speed at equal gain", () => {
  function travel(bpm: number) {
    const report = analyze(
      Float32Array.from({ length: rate * 18 }, (_, i) => {
        const phase = (((i / rate) * bpm) / 60) % 1;
        return (
          0.8 * Math.exp(-15 * phase) * Math.sin((2 * Math.PI * 90 * i) / rate)
        );
      }),
      rate,
    );
    const director = new Director();
    const at = (t: number) =>
      director.at(report, defaults, t, empty, []).journey;
    for (const cue of report.cues.slice(1))
      assert.ok(
        Math.abs(at(cue.start + 0.001) - at(cue.start - 0.001)) < 0.006,
      );
    return at(16) - at(2);
  }
  assert.ok(travel(150) > travel(90) * 1.25);
});
test("four different continuous routines reproduce the same pose after seeking", () => {
  const music: Report = JSON.parse(readFileSync("public/demo.json", "utf8"));
  const director = new Director();
  const armAngles = [];
  for (let style = 0; style < 4; style++) {
    const c = { ...defaults, scene: 8, style };
    const pose = (time: number, steps?: number) => {
      const d = director.at(music, c, time, empty, []);
      if (steps !== undefined) d.steps = steps;
      const p = choreograph({ a: empty, c, d } as Frame, 1);
      return [
        p.x,
        p.pelvis,
        Math.sin(p.yaw),
        p.arm(1).upper,
        p.arm(-1).fore,
        p.foot(1).x,
        p.foot(-1).y,
      ];
    };
    const original = pose(29.2);
    armAngles.push(original[3]);
    pose(7);
    assert.deepEqual(original, pose(29.2));
    for (let step = -56; step < 172; step += 8) {
      const before = pose(29, step - 0.00001),
        after = pose(29, step + 0.00001);
      assert.ok(before.every((v, i) => Math.abs(v - after[i]) < 0.002));
    }
  }
  assert.equal(new Set(armAngles).size, 4);
});
