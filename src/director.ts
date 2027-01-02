import { compose, scoreMotion } from "./composition";
import { lastBeatIndex } from "./pulse";
import { clamp, random, type Config, type Signals } from "./model";
import { derived, genome } from "./genome";
import type { Report } from "./analysis";
import { schedule, type EventCue } from "./novelty";
import type { Encounter } from "./gestures";
const smooth = (n: number) => {
  const f = clamp(n);
  return f * f * (3 - 2 * f);
};
export function region(c: Config, motif: number, index: number) {
  const architecture = derived(c.seed * 19 + c.scene, motif),
    rng = random(architecture),
    detail = random(derived(architecture, index));
  return {
    root: architecture,
    angle: (rng() - 0.5) * 1.85,
    x: 0.27 + rng() * 0.46,
    y: 0.26 + rng() * 0.36,
    size: 0.71 + 0.49 * rng(),
    species: 3 + Math.floor(rng() * 6),
    gravity: rng() < 0.4 ? -1 : 1,
    variation: detail(),
    pigment: rng(),
  };
}
export class Director {
  // Each planted point has a home in the current motif. Revisiting the
  // motif revives its influence without replaying its original impact.
  private seen = new WeakSet<Encounter>();
  private keepsakes: {
    x: number;
    y: number;
    time: number;
    seed: number;
    force: number;
    motif: number;
  }[] = [];
  forget() {
    this.keepsakes = [];
    this.seen = new WeakSet();
  }
  private traits?: ReturnType<typeof genome>;
  plan: EventCue[] = [];
  id = "";
  report?: Report;
  motionKeys: ReturnType<typeof scoreMotion> = [];
  steps: number[] = [];
  // Sample the score once at each eight-count boundary. The graph can
  // then favour big gestures on a rise without changing its mind mid-step.
  accents = new Map<number, number>();
  // Interpolate a continuous count across uncertain tempo regions. Rejoining
  // the grid at an integer beat lets characters land without a pose jump.
  private count(r: Report, time: number) {
    const index = lastBeatIndex(r.grid, time);
    if (index < 0)
      return ((time - (r.grid[0]?.time ?? 0)) * (r.bpm || 90)) / 60;
    const beat = r.grid[index],
      next = r.grid[index + 1];
    const slope = next
      ? (this.steps[index + 1] - this.steps[index]) / (next.time - beat.time)
      : (r.bpm || 90) / 60;
    return this.steps[index] + (time - beat.time) * slope;
  }
  at(
    r: Report | undefined,
    c: Config,
    time: number,
    a: Signals,
    encounters: Encounter[],
  ) {
    const id = [
      c.seed,
      c.scene,
      c.style,
      c.nature,
      c.surprise,
      c.evolution,
    ].join("-");
    if (id !== this.id || r !== this.report) {
      if (r !== this.report) {
        let step = 0;
        this.steps =
          r?.grid.map(({ time }, i) => {
            if (i) {
              const gap = time - r.grid[i - 1].time;
              step +=
                gap < 1.16
                  ? 1
                  : Math.max(1, Math.round((gap * (r.bpm || 90)) / 60));
            }
            return step;
          }) ?? [];
        this.accents.clear();
        if (r?.grid.length) {
          let last = -Infinity;
          for (const cue of r.cues) {
            const phrase = Math.floor(this.count(r, cue.start) / 8);
            if (phrase === last) continue;
            last = phrase;
            const hint =
              cue.quiet || cue.power < 0.2
                ? 5
                : cue.power > 0.73
                  ? 3
                  : cue.vocal > 0.3
                    ? 4
                    : cue.bright > 0.42
                      ? 1
                      : 2;
            this.accents.set(phrase, hint);
          }
        }
      }
      this.traits = genome(c);
      this.id = id;
      this.report = r;
      this.motionKeys = r ? scoreMotion(r, c) : [];
      this.plan = r ? schedule(c, r) : [];
    }
    const g = this.traits!;
    const i = r
      ? Math.min(r.cues.length - 1, Math.floor((time * r.fps) / r.hop))
      : 0;
    const q = r?.cues[i],
      next = r?.cues[i + 1] || q;
    const part = r
      ? Math.max(
          0,
          r.blocks.findLastIndex((b) => b.start <= time),
        )
      : 0;
    const b = r?.blocks[part],
      prev = r?.blocks[part - 1] ?? b,
      up = r?.blocks[part + 1];
    const span = r ? r.hop / r.fps : 0.51,
      local = time - (q?.start ?? 0);
    const f = smooth(local / span);
    const blend = (v = 0, w = v) => v + (w - v) * f;
    const distance = q
      ? q.distance +
        local * (q.flow + (0.5 * (q.endFlow - q.flow) * local) / span)
      : time * 0.73;
    const journey =
      (c.auto ? 0.28 * time + 0.72 * distance : time * c.speed) *
      g.pace *
      (c.safe ? 0.67 : 1) *
      (c.reduced ? 0.18 : 1);
    const envelope = b
      ? clamp((time - b.start) / Math.max(0.1, b.end - b.start))
      : 0;
    const prepare = up
      ? smooth(1 - (up.start - time) / 2.6) *
        clamp(0.25 + Math.abs(up.power - b!.power) * 2)
      : 0;
    const arrival = b
      ? smooth((time - b.start) / Math.min(2.8, (b.end - b.start) * 0.4))
      : 1;
    const carry =
      prev && b && part
        ? (1 - arrival) * clamp(0.25 + Math.abs(b.power - prev.power) * 2)
        : 0;
    const anticipate = prepare + carry;
    const theme =
      r && c.auto ? { ...c, seed: (c.seed ^ r.signature) >>> 0 } : c;
    const current = region(theme, b?.motif ?? 0, part),
      before = region(theme, prev?.motif ?? 0, Math.max(0, part - 1));
    const mix = (key: keyof typeof current) =>
      before[key] + (current[key] - before[key]) * arrival;
    const phraseVoice =
      q && next ? (q.vocal * (1 - f) + next.vocal * f) * c.vocal : 0;
    const voice = Math.max(a.voice, phraseVoice);
    const closeness = clamp(voice * g.vocal * 1.7 + a.intimacy * 0.29);
    const drive = clamp(
      blend(q?.power ?? a.energy, next?.power) * 0.48 +
        a.movement * g.rhythm * 0.58 +
        a.down * 0.3,
    );
    const still = q?.quiet ?? false;
    const stage = still
      ? "Stillness"
      : b?.kind === "Ending"
        ? "Resolution"
        : b?.kind === "Intro"
          ? "Arrival"
          : anticipate > 0.48 || b?.kind === "Build"
            ? "Gathering"
            : closeness > 0.45
              ? "Intimacy"
              : b?.returning
                ? "Return"
                : b?.kind === "Drop" || drive > 0.72
                  ? "Transformation"
                  : "Exploration";
    const e = this.plan.findLast(
      (x) => x.time <= time && time < x.time + x.duration,
    );
    const ring = encounters.findLast((v) => v.kind === "circle" && v.age < 5.5);
    const sustained = encounters.findLast(
      (v) => v.kind === "hold" || v.kind === "pair" || v.kind === "hybrid",
    );
    const stroke = encounters.findLast((v) => v.kind === "swipe");
    const swirl = ring
      ? ring.direction *
        smooth(ring.age * 4) *
        smooth(1 - ring.age / 5.5) *
        Math.min(1, ring.strength) *
        (0.8 + 0.2 * ring.echo)
      : 0;
    const sustain = sustained
      ? smooth(sustained.age * 4) *
        smooth(1 - sustained.age / 6) *
        Math.min(1, sustained.strength)
      : 0;
    const impulse = stroke
      ? stroke.velocity *
        Math.exp(-stroke.age * 2.6) *
        Math.min(1, stroke.strength)
      : 0;
    const last = encounters.findLast((v) => v.kind !== "swipe");
    const echo = last ? last.echo * clamp(last.strength) : 0;
    const response = {
      ring,
      swirl,
      sustained,
      sustain,
      echo,
      last,
      windX: (stroke?.dx ?? 0) * impulse,
      windY: (stroke?.dy ?? 0) * impulse,
    };
    const chain = encounters.findLast((v) => v.special && v.age < 8);
    const event =
      chain && c.surprise
        ? {
            time: time - chain.age,
            duration: 8,
            type: 3,
            name: g.events[3],
            weight: 1,
            source: "Gesture",
            point: chain.x,
          }
        : e;
    const moment = event ? clamp((time - event.time) / event.duration) : 0;
    const surprise = event
      ? Math.sin(Math.PI * moment) ** 2 * event.weight * (c.safe ? 0.38 : 1)
      : 0;
    const act = [0, 1, 2, 3].map((n) => (event?.type === n ? surprise : 0));
    const contour =
      (q?.contour ?? 0) * (q?.pitchConfidence ?? 0) * (1 - f) +
      (next?.contour ?? 0) * (next?.pitchConfidence ?? 0) * f;
    const climate = clamp(
      0.4 * a.character +
        0.32 * blend(q?.rhythmDensity, next?.rhythmDensity) +
        0.28 * blend(q?.bright, next?.bright),
    );
    const season = (mix("variation") - 0.5) * 1.35 + climate - 0.43;
    const canopy = clamp(
      0.46 + season * 0.69 + 0.19 * closeness + 0.18 * anticipate,
    );
    const release = clamp(
      blend(q?.resolution, next?.resolution) * 1.65 +
        (0.24 + a.calm * 0.2) * a.resolution,
    );
    const intro = smooth(time / 4),
      finish = b && stage === "Resolution" ? smooth(envelope) : 0;
    const bloom = clamp(
      0.16 +
        0.47 * drive +
        0.49 * closeness +
        0.26 * anticipate +
        0.45 * surprise +
        0.19 * release +
        0.15 * a.snap +
        0.18 * sustain +
        0.085 * echo -
        0.26 * finish,
    );
    for (const e of encounters) {
      if (this.seen.has(e) || e.kind === "swipe") continue;
      this.seen.add(e);
      const near = this.keepsakes.find(
        (v) => Math.hypot(e.x - v.x, e.y - v.y) < 0.066,
      );
      if (near) {
        near.force = clamp(near.force + 0.23 * e.strength, 0, 1.6);
        continue;
      }
      this.keepsakes.push({
        x: e.x,
        y: e.y,
        time: time - e.age,
        seed: e.seed,
        force: clamp(e.strength, 0.18, 1.38),
        motif: b?.motif ?? 0,
      });
      if (this.keepsakes.length > 8) this.keepsakes.shift();
    }
    let memory = 0;
    for (const v of this.keepsakes)
      memory +=
        v.force *
        smooth((time - v.time) / 2) *
        (v.motif === b?.motif ? 1 : 0.32);
    memory = clamp(memory * 0.22) * (c.safe ? 0.24 : 1);
    const motion = journey * c.evolution * g.change;
    const bend =
      (0.2 + 0.8 * intro) * (c.reduced ? 0.14 : 1) * (c.safe ? 0.5 : 1);
    const focusX =
      0.5 + (mix("x") - 0.5) * bend + Math.sin(motion * 0.095) * 0.06 * bend;
    const focusY =
      0.44 +
      (mix("y") - 0.44 - (contour * 0.052 + a.lift * 0.058) * g.vocal) * bend;
    const transformation =
      (mix("angle") * 0.46 +
        Math.sin(motion * 0.123 + g.root) * 0.38 +
        anticipate * 0.35 +
        surprise * 0.5) *
      bend;
    const light =
      g.light *
      (1 + 0.1 * release) *
      blend(
        q?.quiet
          ? 0.61 + 0.07 * Math.cos(motion * 0.48)
          : 0.86 + 0.18 * bloom + 0.11 * surprise,
        next?.quiet
          ? 0.61 + 0.07 * Math.cos(motion * 0.48)
          : 0.86 + 0.18 * bloom + 0.11 * surprise,
      );
    const steps =
      r?.grid.length && c.auto
        ? this.count(r, time) * (c.safe ? 0.5 : 1) * (c.reduced ? 0.16 : 1)
        : journey * 1.27;
    const shot = compose(
      this.motionKeys,
      r,
      c,
      a,
      i,
      time,
      journey,
      focusX,
      focusY,
      closeness,
      release,
      anticipate,
      contour,
      part,
      arrival,
    );
    return {
      shot,
      g,
      response,
      steps,
      accents: c.auto && !c.safe && !c.reduced ? this.accents : undefined,
      act,
      keepsakes: this.keepsakes,
      canopy: clamp(canopy + 0.22 * memory),
      journey,
      motion,
      part,
      stage,
      time,
      still,
      closeness,
      drive,
      arrival,
      anticipate,
      envelope,
      focusX: focusX * 0.55 + shot.x * 0.45,
      focusY: focusY * 0.55 + shot.y * 0.45,
      transformation:
        transformation +
        bend * (shot.fold * 0.21 + shot.spiral * 0.34 + shot.tremble * 0.06),
      light,
      bloom: clamp(bloom + 0.12 * memory),
      event,
      surprise,
      moment,
      current,
      encounters,
      gravity: mix("gravity"),
      scale: mix("size"),
      pigment: clamp(mix("pigment") + 0.21 * memory),
      motif: b?.motif ?? 0,
      returning: !!b?.returning,
      phrase: q,
      regionSeed: derived(current.root, Math.floor(motion / 12)),
    };
  }
}
export type Direction = ReturnType<Director["at"]>;
