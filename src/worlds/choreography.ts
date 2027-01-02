import { clamp, type Frame } from "../model";
import { derived } from "../genome";
const { PI, sin, cos } = Math;
const ease = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const persian = ["بندری", "بابا کرم", "عربی خلیجی", "آذری"];
// Each state specifies arm aperture, height, weight transfer, travel,
// turn amplitude and delay of the response from the other performers.
const nodes = [
  [1, 0.22, 0.72, 0.38, 0, 0.06], // invitation
  [0.85, 1, 0.84, 0.38, 0, 0.17], // flourish
  [0.82, 0.02, 1, 1, 0, 0.09], // travelling steps
  [0.55, 0.7, 0.64, 0.27, 1, 0.18], // pivot
  [1, 0.34, 1, 0.53, 0, 0.47], // answer
  [0.6, 0.16, 0.52, 0.16, 0, 0.15], // settle
];
const edges = [
  [1, 2, 4],
  [2, 3, 4, 5],
  [0, 1, 3, 4],
  [4, 5, 2],
  [1, 2, 5, 3],
  [0, 2, 1],
];
// Deterministic phrase graph with a two-state exclusion. Rebuild from the
// nearest 64-beat boundary so seeking never needs the rendered history.
function state(index: number, seed: number, accents?: Map<number, number>) {
  let prev = -1,
    n = 0;
  const base = Math.floor(index / 8) * 8;
  for (let j = base + 1; j <= index; j++) {
    const valid = edges[n].filter((k) => k !== prev);
    const accent = accents?.get(j);
    if (accent !== undefined && valid.includes(accent))
      valid.push(accent, accent);
    prev = n;
    n = valid[derived(seed, j) % valid.length];
  }
  return n;
}
export function choreograph(f: Frame, lane: number) {
  const { c, d, a } = f,
    s = c.style;
  const clock = d.steps;
  const phrase = Math.floor(clock / 8),
    local = clock - 8 * phrase;
  const id = c.seed + 131 * s;
  const now = state(phrase, id, d.accents),
    old = state(phrase - 1, id, d.accents);
  const blend = ease(local / 1.3);
  const val = (k: number) =>
    nodes[old][k] * (1 - blend) + nodes[now][k] * blend;
  const { windY, windX, sustain } = d.response;
  const gesture = d.encounters.findLast(
    (e) =>
      e.kind !== "swipe" &&
      Math.round(clamp((e.x - 0.5) / 0.3, -1, 1)) === lane,
  );
  const solo = d.response.last;
  const answer =
    solo && solo.kind !== "circle"
      ? ease((solo.age - solo.delay) * 4) *
        Math.exp(-solo.age * 0.8) *
        solo.echo
      : 0;
  // Complete a turn in four musical counts, with the outside dancers
  // following the lead. A full revolution ends on the regular pose.
  let spin = 0;
  if (!c.reduced && !c.safe)
    for (const ring of d.encounters) {
      if (ring.kind !== "circle" || ring.age >= ring.period * 4) continue;
      spin +=
        ring.direction *
        2 *
        PI *
        ease((ring.age / ring.period - Math.abs(lane) * 0.48) / 3.4);
    }
  const response = gesture
    ? Math.min(1, gesture.strength) *
      (0.26 * ease(gesture.age * 14) * Math.exp(-gesture.age * 4) +
        ease((gesture.age - gesture.delay) * 9) *
          Math.exp(-Math.max(0, gesture.age - gesture.delay) * 0.97) *
          (0.9 + 0.3 * gesture.echo))
    : 0;
  const energy = clamp(
    0.34 + 0.6 * d.drive + 0.24 * d.anticipate + 0.16 * a.beat,
  );
  const stage = clamp(
    0.22 + 0.78 * d.bloom + 0.18 * d.anticipate + 0.22 * response,
  );
  const offset = lane * val(5);
  const beat = clock - offset;
  const b = beat * PI,
    sub = 2 * b,
    slow = d.motion * 0.32 + d.g.root;
  const lift = clamp(
    val(1) * 0.72 + stage * 0.32 + response * 0.6 + 0.36 * d.act[1],
  );
  const span = val(0),
    weight = val(2) * energy;
  const pivot = ease((local - 2) / 3.8);
  const turn =
    spin +
    nodes[now][4] *
      (s === 1 ? 0.75 * sin(PI * pivot) : 2 * PI * pivot) *
      (lane < 0 ? -1 : 1);
  // Complete revolutions have the same end pose even when the graph advances.
  const swing = sin(b + 0.14 * sin(slow));
  const travel = 0.225 * val(3) + 0.06 * d.act[0];
  const side = (v: number) =>
    travel * sin(v * PI * 0.25) + 0.048 * sin(v * PI * 0.125 + d.g.root);
  const x = side(beat) + swing * (s === 3 ? 0.038 : 0.067) * weight;
  const lean =
    (s === 1 ? 0.2 : 0.055) + 0.075 * sin(b + 0.64) * weight + 0.064 * response;
  const bounce = (1 - cos(sub)) * 0.5;
  const dip =
    (s === 0 ? 0.084 : s === 1 ? 0.112 : s === 2 ? 0.047 : 0.04) * weight;
  const pelvis =
    0.867 -
    dip * (1 - bounce) -
    a.kick * 0.036 +
    (s === 3 ? 0.054 * bounce : 0);
  const shimmy =
    sin(sub * 2 + 0.33 * sin(slow)) *
    (s === 0 ? 0.112 : s === 1 ? 0.047 : 0.012) *
    weight;
  const rock =
    s === 2
      ? 0.214 * sin(b * 0.5)
      : s === 1
        ? 0.146 * swing
        : 0.096 * sin(b - 0.4);
  const yaw =
    turn +
    windX * 0.52 +
    0.21 * sin(b * 0.5 + slow * 0.26) +
    0.09 * sin(slow) -
    lane * 0.2 +
    response * ((gesture?.x ?? 0.5) - 0.5) * 1.28;
  const head =
    s === 2
      ? 0.42 * sin(b * 0.5 - 0.46)
      : s === 1
        ? 0.23 * cos(b)
        : 0.12 * sin(b * 0.5);
  function foot(sign: number) {
    // For one count the foot stays on its landing point. On the next it
    // swings to the next plant. Alternating supports carry the pelvis.
    const u = beat + (sign === 1 ? 1 : 0),
      q = ((u % 2) + 2) % 2;
    const last = beat - q,
      step = clamp(q - 1),
      arc = sin(step * PI) ** 2;
    const plant = (v: number) =>
      side(v + 0.42) + sign * (s === 3 ? 0.078 : 0.128) + 0.025 * sin(v * 0.71);
    const fx = plant(last) + (plant(last + 2) - plant(last)) * ease(step);
    return {
      x: fx - x + sign * arc * (s === 3 ? 0.03 : 0.049),
      y:
        0.079 +
        arc *
          (s === 1 ? 0.13 : s === 3 ? 0.176 : 0.082) *
          (0.59 + energy * 0.61),
      z: sign * 0.042 + arc * (s === 3 ? 0.22 : 0.092),
      arc,
    };
  }
  function arm(sign: number) {
    const wave = sin(b + sign * 1.57),
      flourish = sin(0.5 * b + sign * 0.82 + slow * 0.29);
    let upper = 0,
      fore = 0,
      front = 0,
      wrist = 0;
    switch (s) {
      case 0: // Bandari • buoyant alternating shoulders, rolling wrists
        upper = 0.85 + 0.54 * lift + 0.34 * wave + 0.19 * flourish;
        fore = 1.92 + 0.74 * lift + 0.56 * wave + 0.18 * sin(sub + sign);
        front = 0.39 + 0.27 * cos(b + sign);
        wrist = 0.59 * sin(sub * 1.5 + sign) + 0.25 * sin(slow);
        break;
      case 1: {
        // Baba Karam • hat salute, neck and shoulder accents
        const salute = ease((sin(b * 0.25 + sign * 1.57) - 0.18) * 1.55);
        upper = 0.6 + 0.38 * span + 0.38 * wave + 0.31 * salute;
        fore = 1.56 + 0.44 * wave + 0.8 * lift + 1.72 * salute;
        front = 0.64 + 0.22 * flourish;
        wrist = 0.38 * sin(sub + sign);
        break;
      }
      case 2: // Khaleeji • carry the robe, broad lateral sways
        upper = 0.65 + 0.34 * span + 0.27 * flourish + 0.2 * lift;
        fore = 1.33 + 0.46 * flourish + 0.86 * lift + 0.26 * wave;
        front = 0.35 + 0.22 * cos(b * 0.5);
        wrist = 0.47 * sin(b + sign);
        break;
      default: // Azeri • long horizontal lines, bent arm on the turn
        upper = 1.49 + 0.12 * wave + 0.21 * flourish;
        fore = 1.58 + 0.23 * flourish + 0.29 * wave + 0.3 * lift;
        front = 0.081 + 0.58 * ease(0.4 + 0.68 * flourish) * (1 - span + 0.18);
        wrist = 0.18 * cos(sub);
    }
    upper += 0.45 * answer + 0.29 * sustain - 0.44 * windY;
    upper += response * (sign > 0 ? 0.42 : 0.29) + d.act[1] * 0.3;
    return { upper, fore, front, wrist };
  }
  return {
    x,
    pelvis,
    yaw,
    rock,
    lean,
    shimmy,
    head,
    foot,
    arm,
    beat,
    weight,
    lift,
    stage,
    b,
    slow,
    turn,
    side,
    now,
    blend,
    response,
  };
}
export type Pose = ReturnType<typeof choreograph>;
