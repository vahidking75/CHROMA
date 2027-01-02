import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaults } from "../src/model";
import { families } from "../src/genome";
import { contextAt, Gestures, type Mark } from "../src/gestures";
import { sectionPlan, Sections } from "../src/sections";
import { Pacing } from "../src/pacing";
import type { Report } from "../src/analysis";
const demo: Report = JSON.parse(readFileSync("public/demo.json", "utf8"));
const down: Mark = {
  x: 0.7,
  y: 0.4,
  id: 4,
  scene: 0,
  force: 1,
  kind: "start",
  at: 0,
};
test("recognize loops in either direction, reject retraced lines and moving holds", () => {
  for (const direction of [-1, 0, 1]) {
    const g = new Gestures();
    g.apply(down, defaults, 0, 0);
    for (let i = 1; i <= 56; i++) {
      const u = (i * 2 * Math.PI) / 56;
      const point = {
        ...down,
        at: i / 50,
        x: 0.5 + 0.2 * Math.cos(u),
        y: 0.4 + 0.18 * direction * Math.sin(u),
      };
      g.apply({ ...point, kind: "move" }, defaults, 0, 0);
      g.update(
        0.02,
        point.at,
        defaults,
        new Map([[4, { ...point, t: point.at }]]),
      );
    }
    const loops = g.encounters.filter((e) => e.kind === "circle");
    assert.equal(loops.length, direction === 0 ? 0 : 1);
    assert.ok(g.encounters.every((e) => e.kind !== "hold"));
    if (direction) {
      assert.equal(loops[0].direction, direction);
      assert.ok(Math.abs(loops[0].x - 0.5) < 0.01);
      assert.ok(Math.abs(loops[0].y - 0.4) < 0.01);
    }
  }
});
test("gesture echoes follow measured beats, drop out during quiet passages and respect reduced motion", () => {
  const time = demo.grid[3].time + 0.12;
  const ctx = contextAt(demo, time);
  assert.ok(ctx.pulses.length >= 2);
  assert.equal(contextAt(demo, demo.grid[4].time).accent, "pulse");
  for (const mode of ["normal", "quiet", "reduced"]) {
    const g = new Gestures();
    const c = { ...defaults, reduced: mode === "reduced" };
    g.apply({ ...down, at: time }, c, 0, 0, {
      ...ctx,
      accent: mode === "quiet" ? "quiet" : "flow",
    });
    const event = g.encounters[0];
    g.update(0.02, time + 0.02, c, new Map());
    assert.equal(event.echo, 0);
    for (let i = 0; i < 2; i++) {
      g.update(0.01, demo.grid[i + 4].time + 0.034, c, new Map());
      if (mode === "normal") assert.ok(event.echo > 0.65);
      else assert.equal(event.echo, 0);
    }
  }
});
test("paired input suppresses holds and gesture queues stay bounded", () => {
  const g = new Gestures();
  g.apply(down, defaults, 1, 0);
  g.apply({ ...down, id: 5 }, defaults, 1, 0);
  g.update(
    0.8,
    0.8,
    defaults,
    new Map([4, 5].map((id) => [id, { ...down, id, t: 0 }])),
  );
  assert.deepEqual(
    g.encounters.map((e) => e.kind),
    ["tap", "pair"],
  );
  for (let i = 0; i < 600; i++)
    g.apply(
      { ...down, id: 4, kind: "move", at: 1 + i * 0.11, x: i % 2 },
      defaults,
      1,
      0,
    );
  assert.ok(g.encounters.length <= 20);
});
test("section cues stay in the selected family and wait for the hand to lift", () => {
  for (const [scene, family] of families.entries()) {
    const c = { ...defaults, scene, follow: true };
    const plan = sectionPlan(demo, c);
    assert.ok(plan.length > 3);
    assert.deepEqual(plan, sectionPlan(demo, c));
    const sections = new Sections();
    assert.equal(sections.next(demo, c, 0, false), undefined);
    for (let i = 1; i < plan.length; i++) {
      const { at, style } = plan[i];
      assert.ok(style >= 0 && style < family.styles.length);
      assert.notEqual(style, plan[i - 1].style);
      assert.ok(at - plan[i - 1].at >= 7);
      assert.equal(sections.next(demo, c, at, true), undefined);
      assert.equal(sections.next(demo, c, at + 0.1, false), style);
      c.style = style;
      assert.equal(sections.next(demo, c, at + 0.2, false), undefined);
    }
    assert.equal(
      sections.next(demo, { ...c, follow: false }, 0, false),
      undefined,
    );
  }
});
test("pacing remembers a struggling style and leaves locked or manual output untouched", () => {
  const pace = new Pacing();
  pace.reset(defaults, true);
  const initial = pace.scale;
  for (let i = 0; i < 100; i++) pace.sample(39, defaults, true);
  assert.equal(pace.scale, initial);
  for (let i = 0; i < 90; i++) pace.sample(39, defaults, false);
  assert.ok(pace.scale < initial);
  const learned = pace.scale;
  pace.reset({ ...defaults, style: 1 }, true);
  assert.equal(pace.scale, initial);
  pace.reset(defaults, true);
  assert.equal(pace.scale, learned);
  const manual = { ...defaults, quality: "High" };
  pace.reset(manual, true);
  for (let i = 0; i < 100; i++) pace.sample(39, manual, false);
  assert.equal(pace.scale, 1);
});
