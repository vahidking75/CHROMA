import { clamp, type Config, type Touch } from "./model";
import { derived, genome } from "./genome";
export type Mark = {
  at: number;
  x: number;
  y: number;
  id: number;
  kind: "start" | "move" | "end";
  scene: number;
  force: number;
};
export type Encounter = {
  x: number;
  y: number;
  age: number;
  strength: number;
  special: boolean;
  kind: string;
  seed: number;
  radius: number;
  direction: number;
};
export class Gestures {
  encounters: Encounter[] = [];
  lastRare = -20;
  held = new Map<
    number,
    { start: number; x: number; y: number; fired: boolean }
  >();
  clear() {
    this.encounters = [];
    this.held.clear();
    this.lastRare = -20;
  }
  apply(m: Mark, c: Config, beat: number, vocal: number) {
    const old = this.held.get(m.id);
    if (m.kind === "end") {
      this.held.delete(m.id);
      return;
    }
    if (m.kind === "start")
      this.held.set(m.id, { start: m.at, x: m.x, y: m.y, fired: false });
    if (m.kind === "move" && old) {
      const dist = Math.hypot(m.x - old.x, m.y - old.y);
      if (dist < 0.13) return;
      old.x = m.x;
      old.y = m.y;
    }
    this.spawn(
      m,
      c,
      m.kind === "move" ? "swipe" : this.held.size > 1 ? "pair" : "tap",
      beat,
      vocal,
    );
  }
  spawn(m: Mark, c: Config, kind: string, beat: number, vocal: number) {
    if (!c.touch) return;
    const nearby = this.encounters.filter(
      (v) => v.age < 9 && Math.hypot(v.x - m.x, v.y - m.y) < 0.17,
    );
    const g = genome(c);
    const seed = derived(
      c.seed + Math.floor(m.at * 4),
      nearby.length * 5 +
        c.scene +
        Math.floor(m.x * 33) * 53 +
        Math.floor(m.y * 33) * 829,
    );
    const special =
      !!c.surprise &&
      m.at - this.lastRare > 7 / Math.max(0.25, c.surprise) &&
      (kind === "pair" ||
        kind === "hold" ||
        nearby.length > 1 ||
        ((vocal > 0.4 || beat > 0.6) && seed % 3 === 0));
    if (special) this.lastRare = m.at;
    const strength = clamp(
      (0.68 + 0.3 * beat + 0.25 * vocal + 0.24 * nearby.length) *
        m.force *
        g.curiosity,
      0,
      1.9,
    );
    this.encounters.push({
      x: m.x,
      y: m.y,
      seed,
      kind: nearby.length > 1 ? "hybrid" : kind,
      age: 0,
      strength,
      special,
      radius: 0.075 + strength * 0.088,
      direction: seed % 2 ? 1 : -1,
    });
    if (this.encounters.length > 24) this.encounters.shift();
  }
  update(dt: number, at: number, c: Config, active: Map<number, Touch>) {
    for (const v of this.encounters) v.age += dt;
    this.encounters = this.encounters.filter((v) => v.age < 15);
    for (const [id, p] of this.held) {
      const m = active.get(id);
      if (!m || p.fired || at - p.start < 0.72) continue;
      this.spawn({ ...m, kind: "start", at, scene: c.scene }, c, "hold", 0, 0);
      p.fired = true;
    }
  }
}
