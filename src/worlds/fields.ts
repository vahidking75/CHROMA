import { random, clamp, type Frame } from "../model";
import {
  PI,
  tau,
  sin,
  cos,
  oval,
  glow,
  poly,
  wash,
  scatter,
  focus,
} from "./etch";

// A swept membrane, with one strand per depth sample. Warping happens in
// material space so a finger bends the whole weave without breaking it.
export function tidal(f: Frame) {
  const { ctx: g, w, h, c, p, a, d, t, budget } = f,
    s = Math.min(w, h),
    hand = focus(f);
  const { swirl, echo, windY } = d.response;
  wash(g, w, h, "#03020c", "#100921", "#040217");
  glow(g, d.focusX * w, d.focusY * h, s * 0.72, p[3] + "51");
  scatter(f, "#ffe1d4", 590);
  const n = Math.round(96 * budget * c.density),
    steps = Math.ceil(110 * budget + 44);
  const time = 0.35 * d.motion + d.g.root;
  const amplitude =
    (0.105 + 0.092 * d.bloom + 0.039 * a.kick + 0.045 * echo) * s;
  const depth =
    s * (0.27 + 0.13 * a.voice + 0.13 * d.anticipate + 0.085 * d.shot.fold);
  g.globalCompositeOperation = "lighter";
  const dye = g.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i <= 8; i++)
    dye.addColorStop(i / 8, p[(i + (c.seed % 5)) % 5]);
  g.strokeStyle = dye;
  const alpha = g.globalAlpha;
  for (let j = 0; j <= n; j++) {
    const v = j / n - 0.5,
      wave = sin(v * 6.8 + time * 0.34);
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        x = u * w;
      const r = (x - hand.x) / s,
        attract = hand.strength * Math.exp(-r * r * 17);
      const fold =
        sin(u * 8 + time * 0.69 + v * 2.8) +
        0.59 * cos(13 * u - time - v * 3 + 0.65 * wave) +
        (0.13 + 0.09 * d.shot.spiral + 0.045 * d.shot.tremble) *
          sin(26 * u + time + v * 6);
      let y =
        h * 0.43 +
        amplitude * fold +
        v *
          depth *
          (0.87 + 0.47 * sin(u * 10 + time) + 0.58 * d.transformation);
      y += attract * ((hand.y - y) * 0.79 + windY * s * 0.1);
      const twist =
        swirl * 2.4 * Math.exp(-r * r * 9 - ((y - hand.y) / s) ** 2 * 7);
      if (Math.abs(twist) < 0.001) g.lineTo(x, y);
      else
        g.lineTo(
          hand.x + r * s * cos(twist) - (y - hand.y) * sin(twist),
          hand.y + r * s * sin(twist) + (y - hand.y) * cos(twist),
        );
    }
    const shine = cos(v * 19 + time + 2 * d.pigment) ** 8;
    g.globalAlpha = alpha * (0.17 + 0.45 * shine);
    g.lineWidth = 0.6 + shine * 1.24;
    g.stroke();
    if (j % 11 === 0) {
      g.globalAlpha = alpha * 0.038;
      g.lineWidth = s * 0.024;
      g.stroke();
    }
  }
}

// Coronal currents behind and in front of an occulting disc.
export function corona(f: Frame) {
  const { ctx: g, w, h, c, a, t, p, d, budget } = f,
    s = Math.min(w, h),
    target = focus(f);
  const rn = random(c.seed),
    { swirl, sustain, echo } = d.response;
  const x =
    w * (0.5 + 0.24 * (d.focusX - 0.5)) +
    (target.x - w * 0.5) * target.strength * 0.26;
  const y = h * 0.435 + (target.y - h * 0.435) * target.strength * 0.25;
  const r = s * (0.142 + 0.044 * d.bloom + 0.027 * a.kick + 0.032 * echo);
  wash(g, w, h, "#040313", "#100820", "#01010b");
  scatter(f, p[1], 1250);
  g.translate(x, y);
  g.rotate(0.42 * d.transformation + swirl * 0.85 + 0.15 * sin(t * 0.36));
  glow(g, 0, 0, r * 3.1, p[0] + "97");
  glow(g, 0, 0, r * 1.19, "#ffffec");
  g.save();
  g.globalCompositeOperation = "lighter";
  const twist =
    d.motion * 0.32 + d.g.root + d.shot.spiral * 0.61 + d.shot.flow * 0.23;
  for (let i = 0; i < 150 * budget; i++) {
    const u = i * 2.399 + twist * 0.42,
      q = rn();
    const b = u + 0.12 + 0.36 * q + 0.2 * sin(i + twist);
    const size =
      r *
      (1.1 +
        (0.26 + 0.38 * a.voice + 1.3 * sustain + 0.35 * d.surprise) * q ** 2 +
        0.19 * sin(6 * u + twist));
    g.strokeStyle = p[i % 5] + (i % 11 ? "6c" : "da");
    g.lineWidth = 0.5 + q * 0.9;
    g.beginPath();
    g.moveTo(cos(u) * r * 0.91, sin(u) * r * 0.91);
    g.bezierCurveTo(
      cos(u) * size,
      sin(u) * size,
      cos(b + 0.23) * size,
      sin(b + 0.23) * size,
      cos(b) * r * 0.9,
      sin(b) * r * 0.9,
    );
    g.stroke();
  }
  g.restore();
  oval(g, 0, 0, r, r, "#050312");
  const alpha = g.globalAlpha;
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 100 * budget * c.density; k++) {
    const rad = r * (1.18 + rn() * 2.3),
      u = rn() * tau + twist * (0.47 + (2.26 * r) / rad);
    const height = rad * (0.13 + 0.092 * sin(t * 0.13) + 0.084 * d.scale);
    g.beginPath();
    for (let i = 0; i <= 34; i++) {
      const angle = u + i * 0.073,
        xx = cos(angle) * rad;
      const lens = Math.exp(-((xx / r) ** 2) * 1.75);
      const yy =
        sin(angle) * height * (1 + 2.1 * lens) +
        0.028 * rad * sin(angle * 4 + twist);
      if (yy < 0 && xx * xx + yy * yy < r * r) g.moveTo(xx, yy);
      else g.lineTo(xx, yy);
    }
    g.globalAlpha = alpha * (0.19 + 0.7 * rn());
    g.lineWidth = 0.51 + rn() ** 4 * 1.9;
    g.strokeStyle = p[k % 5];
    g.stroke();
    if (k % 4 === 0) {
      g.globalAlpha = alpha * 0.057;
      g.lineWidth = r * 0.077;
      g.stroke();
    }
  }
  g.globalAlpha = alpha;
  g.lineWidth = 1.4;
  g.strokeStyle = "#ffefcf";
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.stroke();
}

// Stained-glass stars fly past the camera in perspective. The number
// of points is set when a layer enters the far plane and travels with it.
export function vault(f: Frame) {
  const { ctx: g, w, h, t, a, c, d, p, budget } = f,
    s = Math.min(w, h),
    target = focus(f);
  const { swirl, echo, sustain } = d.response;
  wash(g, w, h, "#030514", "#160f24", "#090415");
  const x = w * d.focusX + (target.x - w * d.focusX) * 0.52 * target.strength;
  const y = h * d.focusY + (target.y - h * d.focusY) * 0.52 * target.strength;
  glow(g, x, y, s * 0.5, p[1] + "6f");
  g.translate(x, y);
  const depth = t * 0.44,
    alpha = g.globalAlpha;
  for (let layer = 10; layer >= 0; layer--) {
    const z = layer + 1 - (depth % 1),
      id = Math.floor(depth) + layer;
    const radius = (s * (1 + 0.11 * a.kick + 0.13 * echo)) / (0.25 + z * 0.8);
    const n = 6 + 2 * ((c.seed + id) % 4);
    const step = tau / n;
    const lean = 0.09 * sin(t * 0.5 + id * 2.3);
    const rot =
      (id % 2 ? 1 : -1) * (0.1 * t + d.transformation * 0.39) +
      swirl * z * 0.32 +
      id * 0.83;
    g.save();
    g.globalAlpha = alpha * clamp((11 - z) * 0.68) * clamp(z * 3);
    g.rotate(rot);
    g.lineWidth = Math.max(0.62, radius * 0.0045);
    const scale = radius;
    g.scale(scale, scale);
    g.lineWidth = Math.max(0.55 / radius, 0.004);
    for (let j = 0; j < n; j++) {
      const long = 1.12 + 0.11 * sin(t * 0.43 + id) + sustain * 0.21;
      const b = step * 0.62;
      const c1 = p[(id + (j % 2)) % 5],
        c2 = p[(id + 2) % 5];
      poly(g, c1 + "b0", 0.68, 0, 0.9, -b * 0.63, long, 0, 0.9, b * 0.63);
      g.strokeStyle = "#ffe3aaad";
      g.stroke();
      poly(g, c2 + "cd", 0.9, -b * 0.63, long, 0, 0.87, lean);
      poly(g, "#0b1024a2", 0.9, b * 0.63, 0.68, 0, 0.87, lean);
      if (z < 7 * budget) {
        poly(g, "#0a0925", 0.82, 0, 0.94, -b * 0.23, 1.06, 0, 0.94, b * 0.23);
        g.stroke();
        oval(g, 0.94, 0, 0.047, 0.047, p[1]);
      }
      g.rotate(step * 0.5);
      poly(
        g,
        p[(id + 4) % 5] + "90",
        0.78,
        0,
        1,
        -b * 0.41,
        1.43,
        0,
        1,
        b * 0.41,
      );
      g.stroke();
      g.rotate(step * 0.5);
    }
    g.restore();
  }
}
