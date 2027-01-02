import { clamp, random, type Frame } from "../model";
export const { cos, sin, PI } = Math,
  tau = 2 * PI;
export type Pen = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;
export function wash(g: Pen, w: number, h: number, ...colors: string[]) {
  const gradient = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  g.fillStyle = gradient;
  g.fillRect(0, 0, w, h);
}
export function oval(
  g: Pen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: Ink,
  angle = 0,
) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, tau);
  g.fill();
}
export function glow(g: Pen, x: number, y: number, r: number, color: string) {
  const v = g.createRadialGradient(x, y, 0, x, y, r);
  v.addColorStop(0, color);
  v.addColorStop(1, color.slice(0, 7) + "00");
  g.fillStyle = v;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function poly(g: Pen, color: Ink, ...coords: number[]) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
  g.closePath();
  g.fill();
}
export function scatter(
  { w, h, c, t, ctx: g, budget, a }: Frame,
  color: string,
  n: number,
) {
  const rand = random(c.seed + 93);
  g.save();
  g.fillStyle = color;
  const opacity = g.globalAlpha;
  for (let i = 0; i < n * budget * c.density; i++) {
    const x = (rand() + 0.022 * sin(t * 0.31 + i)) * w,
      y = (rand() + 0.037 * sin(t * 0.23 - i)) * h;
    const size = 0.6 + rand() ** 5 * h * 0.004 * (1 + a.treble);
    g.globalAlpha = opacity * (0.22 + 0.61 * cos(i * 0.62 + t) ** 2);
    g.fillRect(x, y, size, size);
    if (size > 2.8) {
      g.fillRect(x - size, y, size * 3, 0.65);
      g.fillRect(x, y - size, 0.65, size * 3);
    }
  }
  g.restore();
}
// Position and envelope of the most recent live or replayed contact.
export function focus({ touches, t, w, h, d }: Frame) {
  const m = touches.at(-1);
  const v = d.response.ring;
  const k = Math.abs(d.response.swirl);
  const strength = m
    ? clamp(m.force) * Math.exp(-Math.max(t - m.t, 0) * 1.36)
    : 0;
  return {
    x: w * ((m?.x ?? 0.5) * (1 - k) + (v?.x ?? 0.5) * k),
    y: h * ((m?.y ?? 0.4) * (1 - k) + (v?.y ?? 0.4) * k),
    strength: Math.max(k, strength),
  };
}
