import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyze, type Report } from "../src/analysis";
import { Director, region } from "../src/director";
import { schedule } from "../src/novelty";
import { Gestures, type Mark } from "../src/gestures";
import { Journey } from "../src/journey";
import { defaults, empty } from "../src/model";
const music: Report = JSON.parse(readFileSync("public/demo.json", "utf8"));
test("local pulse adapts to a tempo change", () => {
  const rate = 22050;
  const song = analyze(
    Float32Array.from({ length: rate * 32 }, (_, i) => {
      const t = i / rate;
      return (
        Math.exp(-32 * (t % (t < 16 ? 0.5 : 2 / 3))) *
        0.8 *
        Math.sin(2 * Math.PI * t * 110)
      );
    }),
    rate,
  );
  assert.ok(Math.abs(song.windows[1].bpm - 120) < 2);
  assert.ok(Math.abs(song.windows[6].bpm - 90) < 2);
  assert.ok(
    song.grid.every(({ time }, i) => !i || time > song.grid[i - 1].time),
  );
  assert.ok(song.grid.length >= 53 && song.grid.length <= 58);
});
test("events respect recent history, track time, frequency and seed", () => {
  const plan = schedule(defaults, music);
  assert.ok(plan.length > 3);
  assert.deepEqual(schedule(defaults, music), plan);
  assert.notDeepEqual(schedule({ ...defaults, seed: 307 }, music), plan);
  assert.deepEqual(schedule({ ...defaults, surprise: 0 }, music), []);
  plan.forEach((v, i) => {
    assert.ok(
      plan
        .slice(Math.max(0, i - 2), i)
        .every((p) => p.type !== v.type && v.time > p.time + p.duration),
    );
  });
  const start = region(defaults, 2, 2),
    returning = region(defaults, 2, 5);
  assert.equal(start.root, returning.root);
  assert.notEqual(start.variation, returning.variation);
  const t = music.blocks[2].start - 0.4;
  const d = new Director(),
    first = d.at(music, defaults, t, empty, []);
  assert.ok(first.anticipate > 0);
  d.at(music, { ...defaults, scene: 2 }, 60, empty, []);
  assert.deepEqual(first, d.at(music, defaults, t, empty, []));
});
const mark: Mark = {
  at: 0.3,
  x: 0.4,
  y: 0.3,
  kind: "start",
  scene: 0,
  force: 1,
  id: 4,
};
test("a held contact persists after release, respects cooldown and expires", () => {
  const g = new Gestures();
  g.apply(mark, defaults, 0, 0);
  g.update(0.8, 1.1, defaults, new Map([[mark.id, { ...mark, t: 0.3 }]]));
  g.apply({ ...mark, kind: "end", at: 1.2 }, defaults, 0, 0);
  g.apply({ ...mark, at: 1.3 }, defaults, 1, 0.6);
  assert.equal(g.encounters.filter((v) => v.special).length, 1);
  assert.equal(g.encounters[1].kind, "hold");
  assert.equal(g.encounters[2].kind, "hybrid");
  assert.ok(g.encounters[2].strength > g.encounters[0].strength);
  g.update(16, 18, defaults, new Map());
  assert.deepEqual(g.encounters, []);
});
test("tape replays timestamped interactions and settings once, backwards jump ends take", () => {
  const j = new Journey(),
    next = { ...defaults, style: 1, seed: 738 };
  let saves = 0,
    stops = 0;
  j.finish = (_, save) => {
    stops++;
    if (save) saves++;
  };
  j.begin("a", defaults, "test");
  j.capture(mark);
  j.tick(0.5, next);
  j.tick(1, next);
  j.tick(0, next);
  assert.equal(saves, 1);
  assert.equal(j.mode, "free");
  j.begin("a", defaults, "test", j.tape);
  assert.equal(j.tick(0, next).c.seed, 42);
  assert.equal(j.tick(0.24, defaults).marks.length, 0);
  assert.deepEqual(j.tick(0.31, defaults).marks, [mark]);
  assert.deepEqual(j.tick(0.52, defaults), { marks: [], c: next });
  j.tick(1, next);
  j.stop();
  assert.equal(saves, 1);
  assert.equal(stops, 2);
});
