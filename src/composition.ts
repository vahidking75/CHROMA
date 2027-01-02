import { clamp, type Config, type Signals } from "./model";
import type { Report } from "./analysis";
import { derived } from "./genome";

// Lateral camera travel, eye line, subject share, secondary activity, tint.
const lenses = [
  [0.33, 0.47, 0.94, 0.85, 7],
  [0.81, 0.42, 0.8, 0.55, 9],
  [0.62, 0.49, 0.79, 0.78, 4],
  [0.7, 0.45, 0.83, 0.62, 2],
  [0.86, 0.51, 0.86, 0.75, 6],
  [0.26, 0.52, 0.9, 0.82, 3],
  [0.38, 0.47, 0.81, 0.62, 5],
  [0.71, 0.48, 0.73, 0.85, 1],
  [0.21, 0.52, 0.9, 0.58, 6],
  [0.62, 0.48, 0.91, 0.89, 2],
  [0.48, 0.46, 0.95, 0.77, 5],
  [0.32, 0.52, 0.8, 0.39, 9],
  [0.88, 0.43, 0.83, 0.86, 1],
  [0.43, 0.47, 0.86, 0.57, 4],
  [0.59, 0.48, 0.88, 0.72, 6],
  [0.9, 0.51, 0.94, 0.9, 8],
];
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const movement = [
  "Breathe",
  "Flow",
  "Fold",
  "Emerge",
  "Tremble",
  "Spiral",
  "Dissolve",
  "Collide",
  "Metamorphose",
];
export function scoreMotion(r: Report, c: Config) {
  let travel = 0,
    state = 0,
    since = -1;
  const hop = r.hop / r.fps;
  return r.cues.map((q, i) => {
    const next = r.cues[i + 1] ?? q;
    const rate = (v: typeof q) =>
      v.quiet
        ? 0
        : (0.18 + v.flow * 0.52 + v.power * 0.24 + v.rhythmDensity * 0.21) *
          (1 + clamp(v.tempoConfidence) * ((v.tempo || 100) / 100 - 1) * 0.52);
    const v = rate(q),
      end = rate(next);
    const choice = derived(c.seed ^ r.signature, i + c.scene * 173) % 3;
    const want = q.quiet
      ? 0
      : q.resolution > 0.42 || q.delta < -0.34
        ? 6
        : q.delta > 0.26
          ? 3
          : q.vocal > 0.22 || q.sustained
            ? 1
            : q.tension > 0.65 && q.power > 0.52
              ? 7
              : q.rhythmDensity > 0.56
                ? [4, 7, 5][choice]
                : q.rise > 0.32
                  ? 2
                  : q.shift > 0.35
                    ? 8
                    : [0, 1, 5][choice];
    if (want !== state && (q.quiet || i - since >= 3 || q.delta > 0.36)) {
      state = want;
      since = i;
    }
    const key = { travel, v, end, state, since };
    travel += hop * (v + end) * 0.5;
    return key;
  });
}
export function compose(
  keys: ReturnType<typeof scoreMotion>,
  r: Report | undefined,
  c: Config,
  a: Signals,
  i: number,
  time: number,
  journey: number,
  x: number,
  y: number,
  voice: number,
  release: number,
  anticipate: number,
  contour: number,
  part: number,
  arrival: number,
) {
  const [travel, eye, share, detail, hue] = lenses[c.scene];
  const k = keys[i],
    span = r ? r.hop / r.fps : 1;
  const local = clamp((time - (r?.cues[i]?.start ?? 0)) / span);
  const phase = k
    ? k.travel + span * local * (k.v + (k.end - k.v) * local * 0.5)
    : journey;
  const velocity = k ? mix(k.v, k.end, ease(local)) : 1;
  const alive = ease(velocity * 3.4);
  const soft = c.reduced ? 0.14 : c.safe ? 0.42 : 1;
  const t = (c.auto ? phase * soft : journey) * c.evolution;
  const prev = k ? (keys[k.since - 1]?.state ?? 0) : 0;
  const u = k
    ? ease(((i + local - k.since) * span) / (0.42 + 0.45 * c.fluidity))
    : 1;
  const state = k?.state ?? 0;
  const weight = (n: number) =>
    ((state === n ? u : 0) + (prev === n ? 1 - u : 0)) * alive;
  const chaos = (c.chaos ?? 1) * soft;
  const breathe =
    (0.018 + 0.046 * weight(0)) * Math.sin(t * 1.65) + 0.052 * voice;
  const flow = weight(1) * 0.52 + voice * 0.62 + contour * 0.28;
  const fold = (weight(2) * 0.7 + anticipate * 0.48) * (0.65 + 0.35 * chaos);
  const emerge = weight(3) + release * 0.32;
  const tremble = chaos * (weight(4) * 0.68 + 0.26 * a.snap) * Math.sin(t * 26);
  const spiral = weight(5) * chaos;
  const dissolve = weight(6) * 0.52 + (1 - alive) * 0.87;
  const collide = (weight(7) * 0.4 + a.kick * 0.65 + a.down * 0.23) * soft;
  const morph = weight(8) * 0.56 + release * 0.23 + a.arc * 0.34;
  const chapter = Math.max(0, part - 1 + arrival);
  const drift = c.mood ? Math.sin(chapter * 1.13 + t * 0.071) * soft : 0;
  const headroom = clamp(
    0.19 + 0.58 * dissolve + 0.19 * voice - 0.19 * a.energy,
  );
  return {
    t,
    alive,
    verb: movement[state],
    breathe,
    flow,
    fold,
    emerge,
    tremble,
    spiral,
    dissolve,
    collide,
    morph,
    x:
      0.5 +
      ((x - 0.5) * travel +
        0.052 * drift +
        0.014 * tremble +
        0.032 * (chaos - soft) * Math.sin(t * 1.52) * alive) *
        c.camera *
        soft,
    y: eye + ((y - 0.44) * 0.4 - 0.042 * flow + 0.03 * drift) * c.camera * soft,
    scale:
      share *
      (1 + soft * (breathe + 0.078 * emerge + 0.055 * drift) + 0.1 * collide),
    depth: clamp(0.44 + 0.26 * anticipate + 0.17 * voice + 0.23 * drift),
    secondary: detail * (1 - headroom) * alive,
    light: clamp(
      0.54 +
        0.24 * release +
        0.21 * voice +
        0.11 * a.treble +
        0.09 * drift -
        0.25 * dissolve,
    ),
    hue,
    mix: c.mood
      ? clamp(0.36 + 0.24 * drift + 0.19 * a.arc + 0.23 * release)
      : 0,
  };
}
