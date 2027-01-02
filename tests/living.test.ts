import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { families } from "../src/genome";
import { scoreMotion } from "../src/composition";
import { Director } from "../src/director";
import { defaults, empty } from "../src/model";
import { Pacing } from "../src/pacing";
import { readPreset, mutate, tags } from "../src/library";
import { sectionPlan } from "../src/sections";
import type { Report } from "../src/analysis";
import { MediaClock } from "../src/pulse";
import { Music } from "../src/audio";
import { interpret } from "../src/analysis";
const song: Report = JSON.parse(readFileSync("public/demo.json", "utf8"));
test("every style has a valid lens, tier, gallery card, and section sequence", () => {
  assert.equal(tags.length, families.length);
  for (const [scene, world] of families.entries()) {
    for (const [style] of world.styles.entries()) {
      const c = { ...defaults, scene, style, mood: true };
      const direction = new Director();
      for (const time of [0, 6.4, 32.51, 78.31]) {
        for (const [name, value] of Object.entries(
          direction.at(song, c, time, empty, []).shot,
        ))
          if (name !== "verb")
            assert.ok(Number.isFinite(value), world.name + " " + name);
      }
      const pace = new Pacing();
      pace.reset(c, true);
      assert.ok(pace.scale > 0);
      assert.ok(sectionPlan(song, c).every((v) => world.styles[v.style]));
      for (const ext of ["jpg", "webp"])
        assert.ok(
          readFileSync(
            "public/" + scene + ["", "-b", "-c", "-d"][style] + "." + ext,
          ).length > 300,
        );
    }
  }
});
test("continuous phrase travel, quiet hold, and seek invariance", () => {
  const r = {
    ...song,
    cues: song.cues.map((v, i) => ({ ...v, quiet: i >= 8 && i < 14 })),
  };
  const d = new Director(),
    c = { ...defaults, scene: 12 };
  const at = (t: number) => d.at(r, c, t, empty, []).shot;
  const marks = scoreMotion(r, c);
  assert.equal(marks[9].travel, marks[13].travel);
  assert.equal(at(r.cues[10].start + 0.01).alive, 0);
  const point = at(21.54);
  for (const v of r.cues.slice(1))
    assert.ok(Math.abs(at(v.start - 0.001).t - at(v.start + 0.001).t) < 0.02);
  assert.deepEqual(at(21.54), point);
});
test("visual recipe exchange validates families, styles, ranges and strips unrelated fields", () => {
  const c = { ...defaults, scene: 15, style: 1, seed: 783 };
  const read = (x: object) =>
    readPreset(JSON.stringify({ chroma: 1, name: "Remix", c: { ...c, ...x } }));
  assert.deepEqual(read({ file: "private" }).c, c);
  for (const patch of [
    { scene: -1 },
    { style: 3 },
    { quality: "test" },
    { fluidity: 0 },
    { seed: 1.55 },
    { zoom: 500 },
    { palette: 16 },
    { chaos: null, rotation: "1" },
  ])
    assert.throws(() => read(patch));
  const child = mutate(c);
  assert.equal(child.scene, c.scene);
  assert.equal(child.style, c.style);
});

test("uneven render intervals cannot move playback cues outside the interpolation budget", () => {
  const clock = new MediaClock();
  let raw = 0,
    stamp = 0;
  for (let i = 0; i < 1000; i++) {
    stamp += i % 17 === 2 ? 111 : i % 7 ? 16 : 33;
    raw += i % 8 === 0 ? 0 : i % 11 === 1 ? 0.108 : 0.018;
    const cue = clock.read(raw, stamp, true);
    assert.ok(cue >= raw - 0.010001 && cue <= raw + 0.018001);
  }
});
test("a paused seek without live FFT replaces stale phase, section, progress and attacks", () => {
  const m = Object.create(Music.prototype) as Music;
  m.report = song;
  m.el = { paused: true, duration: 84 } as HTMLAudioElement;
  m.resetMeters();
  for (const time of [song.hits[12].time + 0.014, 61.2, 61.32, 1.073]) {
    const a = m.read(defaults, 1 / 60, time);
    const expected = interpret(song, time, 84, [0, 0, 0, 0], 0, 0);
    for (const key of [
      "phase",
      "section",
      "progress",
      "kick",
      "snap",
      "beat",
    ] as const)
      assert.equal(a[key], expected[key]);
  }
});
