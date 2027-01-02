import { clamp, random, type Frame } from "../model";
import { cos, sin, focus, oval, glow, type Ink, type Pen } from "./etch";
export { clamp, random, cos, sin, oval, glow, type Frame, type Pen };
export function ramp(
  g: Pen,
  x: number,
  y: number,
  u: number,
  v: number,
  ...colors: string[]
) {
  const m = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => m.addColorStop(i / (colors.length - 1), c));
  return m;
}
export function line(g: Pen, ink: Ink, width: number) {
  g.strokeStyle = ink;
  g.lineWidth = width;
  g.stroke();
}
export function fill(g: Pen, ink: Ink) {
  g.fillStyle = ink;
  g.fill();
}
export function art(f: Frame) {
  const { ctx: g, w, h, d, p, c } = f,
    s = d.shot,
    t = s.t,
    U = Math.min(w, h),
    point = focus(f),
    k = point.strength;
  const x = s.x * w + (point.x - s.x * w) * k * 0.48,
    y = s.y * h + (point.y - s.y * h) * k * 0.53;
  const turn = d.response.swirl * (c.safe || c.reduced ? 0.12 : 1);
  const seed = c.seed ^ d.current.root;
  const rng = random(c.seed + (c.auto ? d.g.branches : 0));
  g.lineJoin = g.lineCap = "round";
  return { g, w, h, d, c, p, U, s, t, x, y, turn, seed, rng, k, point };
}
export function sprouts(
  f: Frame,
  draw: (x: number, y: number, r: number, i: number) => void,
) {
  const { d, w, h } = f;
  let remaining = 2 + Math.floor(f.budget * 4);
  for (let i = d.encounters.length - 1; i >= 0 && remaining > 0; i--) {
    const e = d.encounters[i];
    if (e.kind === "swipe" || e.age > 5) continue;
    const r =
      clamp(0.24 + e.age * 2) *
      clamp((5 - e.age) * 0.6) *
      Math.min(w, h) *
      (0.064 + 0.035 * e.echo + 0.045 * e.strength);
    if (r > 1) {
      remaining--;
      draw(e.x * w, e.y * h, r, e.seed);
    }
  }
}
export function hills(
  g: Pen,
  w: number,
  h: number,
  t: number,
  y: number,
  ink: Ink,
  i: number,
) {
  g.beginPath();
  g.moveTo(0, h);
  for (let j = 0; j <= 96; j++) {
    const u = j / 96;
    g.lineTo(
      u * w,
      y +
        h *
          (0.081 * sin(i + 6 * u + t * 0.09) +
            0.031 * sin(18 * u + i * 7 - t * 0.16) +
            0.014 * cos(36 * u + t * 0.18)),
    );
  }
  g.lineTo(w, h);
  fill(g, ink);
}
