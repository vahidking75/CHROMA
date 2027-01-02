import { lastBeatIndex } from "./pulse";
import { clamp, type Config, type Touch } from "./model";
import { derived, genome } from "./genome";
import type { Report } from "./analysis";
export type Mark = {
  at: number;
  x: number;
  y: number;
  id: number;
  kind: "start" | "move" | "end";
  scene: number;
  force: number;
};
export type Gesture = "tap" | "swipe" | "pair" | "hold" | "hybrid" | "circle";
type Accent = "quiet" | "pulse" | "voice" | "rise" | "flow";
export type Encounter = {
  x: number;
  y: number;
  age: number;
  start: number;
  pulses: number[];
  strength: number;
  special: boolean;
  kind: Gesture;
  seed: number;
  radius: number;
  direction: number;
  dx: number;
  dy: number;
  accent: Accent;
  period: number;
  delay: number;
  echo: number;
  velocity: number;
};
interface Stroke {
  start: number;
  x: number;
  y: number;
  last: number;
  originX: number;
  originY: number;
  fired: boolean;
  paired: boolean;
  points: { x: number; y: number; at: number }[];
}
// Fit a closed stroke with signed area, rejecting out-and-back scrubs.
// Point times bound both memory and how long a loop may take.
function loop(s: Stroke, m: Mark) {
  const trail = s.points,
    prev = trail.at(-1)!;
  if (Math.hypot(m.x - prev.x, m.y - prev.y) < 0.009) return;
  trail.push({ x: m.x, y: m.y, at: m.at });
  while (trail.length > 144 || trail[0].at < m.at - 3.4) trail.shift();
  let area = 0,
    length = 0,
    left = m.x,
    right = m.x,
    top = m.y,
    bottom = m.y;
  for (let i = trail.length - 2; i >= 0; i--) {
    const a = trail[i],
      b = trail[i + 1];
    area += (a.x - m.x) * (b.y - m.y) - (a.y - m.y) * (b.x - m.x);
    length += Math.hypot(b.x - a.x, b.y - a.y);
    left = Math.min(left, a.x);
    right = Math.max(right, a.x);
    top = Math.min(top, a.y);
    bottom = Math.max(bottom, a.y);
    const gap = Math.hypot(a.x - m.x, a.y - m.y);
    if (
      trail.length - i >= 8 &&
      Math.min(right - left, bottom - top) > 0.078 &&
      gap < length * 0.076 &&
      2 * Math.PI * Math.abs(area) > 0.46 * (length + gap) ** 2
    ) {
      s.points = [trail.at(-1)!];
      return {
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        direction: Math.sign(area),
        radius: (right - left + bottom - top) * 0.25,
      };
    }
  }
}
export function contextAt(r: Report | undefined, time: number) {
  const i = r ? Math.floor(time * r.fps) : 0,
    index = r ? lastBeatIndex(r.grid, time) : -1;
  const last = r?.grid[index],
    next = r?.grid[index + 1],
    cue = r?.cues[Math.floor(i / r.hop)];
  const distance = Math.min(
    last ? Math.abs(time - last.time) : Infinity,
    next ? Math.abs(next.time - time) : Infinity,
  );
  const beat = Math.exp(-distance * 12),
    vocal = Math.max(r?.voice[i] ?? 0, cue?.vocal ?? 0);
  const period = clamp(60 / (cue?.tempo || r?.bpm || 110), 0.26, 1.1);
  const delay =
    next && next.time - time > 0.06 && next.time - time < period * 1.4
      ? next.time - time
      : period;
  const accent: Accent = cue?.quiet
    ? "quiet"
    : beat > 0.46
      ? "pulse"
      : (cue?.rise ?? 0) > 0.22
        ? "rise"
        : vocal > 0.22
          ? "voice"
          : "flow";
  // Store offsets on the actual grid. A tempo change after a tap should
  // affect its answering beats too. Skip the nearly coincident first beat.
  const pulses: number[] = [];
  for (let k = index + 1; k < (r?.grid.length ?? 0) && pulses.length < 6; k++) {
    const offset = r!.grid[k].time - time;
    if (offset < 0.06) continue;
    if (offset - (pulses.at(-1) ?? 0) > 1.4 * period) break;
    pulses.push(offset);
  }
  return { beat, vocal, period, delay: pulses[0] ?? delay, accent, pulses };
}
export class Gestures {
  encounters: Encounter[] = [];
  lastRare = -20;
  held = new Map<number, Stroke>();
  clear() {
    this.encounters = [];
    this.held.clear();
    this.lastRare = -20;
  }
  apply(
    m: Mark,
    c: Config,
    beat: number,
    vocal: number,
    context?: ReturnType<typeof contextAt>,
  ) {
    const old = this.held.get(m.id);
    if (m.kind === "end") {
      this.held.delete(m.id);
      return;
    }
    if (m.kind === "start") {
      const paired = this.held.size > 0;
      if (paired) this.held.forEach((v) => (v.paired = true));
      this.held.set(m.id, {
        start: m.at,
        last: m.at,
        x: m.x,
        y: m.y,
        originX: m.x,
        originY: m.y,
        fired: false,
        paired,
        points: [{ x: m.x, y: m.y, at: m.at }],
      });
      this.spawn(m, c, paired ? "pair" : "tap", beat, vocal, context);
      return;
    }
    if (!old) return;
    if (Math.hypot(m.x - old.originX, m.y - old.originY) > 0.037)
      old.fired = true;
    const circle = !old.paired && loop(old, m);
    const dx = m.x - old.x,
      dy = m.y - old.y,
      dist = Math.hypot(dx, dy);
    if (!circle && (dist < 0.1 || m.at - old.last < 0.09)) return;
    const velocity = clamp((dist / Math.max(0.025, m.at - old.last)) * 0.8);
    old.x = m.x;
    old.y = m.y;
    old.last = m.at;
    const v = this.spawn(
      circle ? { ...m, x: circle.x, y: circle.y } : m,
      c,
      circle ? "circle" : "swipe",
      beat,
      vocal,
      context,
    );
    if (!v) return;
    v.dx = dx / (dist || 1);
    v.dy = dy / (dist || 1);
    v.velocity = velocity;
    v.direction = circle
      ? circle.direction
      : Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy) || 1;
    if (circle) v.radius = circle.radius;
  }
  spawn(
    m: Mark,
    c: Config,
    kind: Gesture,
    beat: number,
    vocal: number,
    context?: ReturnType<typeof contextAt>,
  ) {
    if (!c.touch) return;
    const nearby = this.encounters.filter(
      (v) =>
        v.age < 9 &&
        v.kind !== "swipe" &&
        Math.hypot(v.x - m.x, v.y - m.y) < 0.17,
    );
    const seed = derived(
      c.seed + Math.floor(m.at * 4),
      nearby.length * 5 +
        c.scene +
        Math.floor(m.x * 33) * 53 +
        Math.floor(m.y * 33) * 829,
    );
    const special =
      !!c.surprise &&
      kind !== "swipe" &&
      m.at - this.lastRare > 7 / Math.max(0.25, c.surprise) &&
      (kind === "pair" ||
        kind === "hold" ||
        kind === "circle" ||
        nearby.length > 1 ||
        ((vocal > 0.4 || beat > 0.6) && seed % 3 === 0));
    if (special) this.lastRare = m.at;
    const accent =
      context?.accent ??
      (beat > 0.46 ? "pulse" : vocal > 0.22 ? "voice" : "flow");
    const strength = clamp(
      (0.68 + 0.3 * beat + 0.25 * vocal + 0.24 * nearby.length) *
        m.force *
        genome(c).curiosity *
        (accent === "quiet" ? 0.58 : accent === "rise" ? 1.19 : 1) *
        (c.reduced ? 0.34 : c.safe ? 0.6 : 1),
      0,
      1.9,
    );
    const event: Encounter = {
      x: m.x,
      y: m.y,
      seed,
      kind: kind === "tap" && nearby.length > 1 ? "hybrid" : kind,
      age: 0,
      start: m.at,
      pulses: context?.pulses ?? [],
      strength,
      special,
      radius: 0.075 + strength * 0.088,
      direction: seed % 2 ? 1 : -1,
      dx: 0,
      dy: 0,
      velocity: 0,
      accent,
      period: context?.period ?? 0.55,
      delay: context?.delay ?? 0.55,
      echo: 0,
    };
    this.encounters.push(event);
    if (this.encounters.length > 20)
      this.encounters.splice(
        Math.max(
          0,
          this.encounters.findIndex((e) => e.kind === "swipe"),
        ),
        1,
      );
    return event;
  }
  update(
    _dt: number,
    at: number,
    c: Config,
    active: Map<number, Touch>,
    r?: Report,
    mediaTime = at,
  ) {
    for (const v of this.encounters) {
      v.age = Math.max(v.age, at - v.start);
      const n = v.pulses.findLastIndex((offset) => offset <= v.age);
      const duration = Math.min(0.4, v.period * 0.72);
      const since = v.age - v.pulses[n];
      const progress = clamp(
        since < 0.034
          ? since / 0.034
          : 1 - (since - 0.034) / (duration - 0.034),
      );
      v.echo =
        n < 0 ||
        n >= (v.kind === "circle" ? 6 : v.accent === "rise" ? 4 : 2) ||
        v.accent === "quiet" ||
        c.reduced
          ? 0
          : progress *
            progress *
            (3 - 2 * progress) *
            Math.exp(-n * 0.34) *
            (c.safe ? 0.3 : 1);
    }
    if (this.encounters.length)
      this.encounters = this.encounters.filter(
        (v) => v.age < (v.kind === "swipe" ? 2.1 : 15),
      );
    for (const [id, p] of this.held) {
      const m = active.get(id);
      if (!m || p.fired || p.paired || at - p.start < 0.72) continue;
      const context = contextAt(r, mediaTime);
      this.spawn(
        { ...m, kind: "start", at: p.start + 0.72, scene: c.scene },
        c,
        "hold",
        context.beat,
        context.vocal,
        context,
      );
      p.fired = true;
    }
  }
}
