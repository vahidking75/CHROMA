import { clamp, random, type Frame } from "../model";
import { derived } from "../genome";
const { sin, cos, PI, hypot } = Math,
  tau = 2 * PI;
type Brush = CanvasRenderingContext2D;
function oval(
  g: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
  angle = 0,
) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, tau);
  g.fill();
}
function moth(
  g: Brush,
  x: number,
  y: number,
  r: number,
  phase: number,
  p: string[],
  rare: boolean,
) {
  if (r < 0.36) return;
  g.save();
  g.translate(x, y);
  g.rotate(sin(phase * 0.36) * 0.4);
  g.scale(r, r);
  if (r < 14 && !rare) {
    const reach = 0.7 + 0.29 * sin(phase * 2.2);
    for (const dir of [-1, 1]) {
      oval(g, dir * 0.76 * reach, -0.36, reach * 0.95, 0.44, p[1], -0.62 * dir);
      oval(g, dir * 0.51 * reach, 0.41, 0.41 * reach, 0.57, p[0], -0.52 * dir);
    }
    g.restore();
    return;
  }
  for (const dir of [-1, 1]) {
    g.save();
    g.scale(dir * (0.62 + 0.35 * sin(phase * 2.2)), 1);
    const gradient = g.createLinearGradient(0, 0, 1.44, -1.1);
    gradient.addColorStop(0, p[4]);
    gradient.addColorStop(0.42, rare ? "#fabc56" : p[0]);
    gradient.addColorStop(1, "#fffbe4");
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(0.24, -0.74, 1.12, -1.17, 1.69, -1.12);
    g.quadraticCurveTo(1.62, -0.15, 0.97, 0.06);
    g.bezierCurveTo(1.32, 0.67, 0.73, 0.68, 0.76, 1.27);
    g.quadraticCurveTo(0.42, 0.32, 0, 0.29);
    g.fillStyle = gradient;
    g.fill();
    g.strokeStyle = "#ffeaae";
    g.lineWidth = 0.026;
    g.stroke();
    for (let j = 0; j < 7; j++) {
      g.beginPath();
      g.moveTo(0.02, 0);
      g.quadraticCurveTo(
        0.75,
        -0.13 - j * 0.09,
        1.24 + j * 0.061,
        -0.16 - j * 0.15,
      );
      g.stroke();
    }
    oval(g, 0.98, -0.53, 0.23, 0.17, p[3], -0.51);
    oval(g, 1, -0.53, 0.135, 0.107, p[1], -0.51);
    g.beginPath();
    g.moveTo(0, -0.23);
    g.quadraticCurveTo(0.08, -0.98, 0.46, -1.23);
    g.stroke();
    g.restore();
  }
  oval(g, 0, 0, 0.09, 0.48, "#fffadc");
  g.restore();
}
export function flight({ d, a, w, h, c }: Frame) {
  const target = d.encounters.at(-1);
  const k = target
    ? Math.min(1, target.age * 1.5) * Math.exp(-target.age * 0.27)
    : 0;
  const x =
    0.5 + 0.34 * sin(d.motion * 0.36 + d.g.root) + 0.09 * d.transformation;
  const y = 0.4 + 0.15 * cos(d.motion * 0.71) + 0.05 * d.closeness;
  return {
    x:
      w *
      (x +
        ((target?.x ?? x) - x) * k +
        0.16 * d.response.swirl * cos((tau * d.steps) / 4)),
    y: h * (y + ((target?.y ?? y) - y) * k) - a.voice * Math.min(w, h) * 0.09,
  };
}
export function pollinate(f: Frame) {
  const { ctx: g, d, c, t, p, w, h, a, budget } = f;
  const size = Math.min(w, h),
    bird = flight(f);
  const tint = c.style ? p[2] : p[0];
  if (d.act[1] > 0.001) {
    for (let i = 0; i < 17; i++) {
      const u = d.moment * 1.6 - 0.28 + 0.09 * sin(i * 2.87);
      moth(
        g,
        w * u,
        h * (0.13 + 0.62 * ((i * 0.61) % 1)) + 0.04 * size * sin(i + 4 * t),
        size * 0.024 * d.act[1],
        t * 3 + i,
        p,
        false,
      );
    }
  }
  if (c.style) {
    // Hanging flowers emerge from a bent canopy and open in successive waves.
    const r = random(derived(c.seed, 91));
    for (let i = 0; i < 18; i++) {
      const x = w * r(),
        y = h * (0.12 + 0.26 * r()),
        u = 0.057 * w * sin(t * 0.42 + i),
        l = size * (0.015 + 0.044 * r());
      g.strokeStyle = p[4] + "8f";
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(x, -3);
      g.bezierCurveTo(x - 0.05 * w, y * 0.53, x + u, y * 0.9, x + u, y);
      g.stroke();
      g.save();
      g.translate(x + u, y);
      g.rotate(0.31 * sin(t * 0.36 + i));
      const k =
        0.48 + 0.39 * d.bloom + 0.13 * cos(i + d.motion) + 0.36 * d.act[2];
      for (let j = -3; j <= 3; j++)
        oval(
          g,
          l * j * 0.26 * k,
          l * 0.39,
          l * 0.24,
          l * (0.58 + 0.06 * cos(j)),
          p[(i + j + 5) % 5] + "b2",
          -j * k * 0.33,
        );
      oval(g, 0, l * 0.66, l * 0.16, l * 0.29, "#fff4cd");
      g.restore();
    }
  }
  for (let j = 0; j < (c.style ? 9 : 4); j++) {
    const x =
        bird.x + size * 0.16 * sin(t * 0.56 + j * 0.76) + j * 0.026 * size,
      y = bird.y + size * 0.066 * cos(j + t * 0.95);
    moth(
      g,
      x,
      y,
      size * (0.009 + 0.009 * cos(j) ** 2) * (0.5 + d.bloom),
      t * 3.9 + j,
      p,
      false,
    );
  }
  // A motif returns with the same pattern, and the wingspan grows on reprises.
  moth(
    g,
    bird.x,
    bird.y,
    size *
      (0.034 +
        0.019 * d.bloom +
        0.032 * d.surprise +
        0.011 * Number(d.returning)),
    t * 2.45 + d.current.species,
    p,
    d.act[3] > 0.3,
  );
  for (const v of d.encounters.slice(-6)) {
    const s =
      v.strength * size * 0.026 * clamp(v.age) * clamp((12 - v.age) / 4);
    if (!s) continue;
    for (let i = 0; i < (v.special ? 4 : 1); i++) {
      const u = i * 2.39 + v.age * 0.58 + v.seed;
      const x = w * v.x + cos(u) * v.age * s * 0.7,
        y = h * v.y - v.age * s * 1.7 + sin(u) * s * 2;
      moth(g, x, y, s * 0.72, v.age * 3 + i, p, v.special);
    }
  }
  // Root networks carry a travelling response under the passing swarm.
  g.save();
  g.globalCompositeOperation = "screen";
  for (let j = 0; j < 28 * budget; j++) {
    const x = ((j * 1.618) % 1) * w,
      u = j * 1.92,
      z = h * (0.68 + 0.13 * sin(j * 7.7));
    g.beginPath();
    g.moveTo(x, z);
    for (let k = 0; k < 45; k++) {
      const next =
        x + size * 0.043 * sin(k * 0.27 + u) + k * 0.01 * size * cos(u);
      const y = z + size * k * 0.007;
      g.lineTo(next, y);
    }
    g.lineWidth = 0.55 + 0.7 * cos(j) ** 2;
    g.strokeStyle =
      tint + (hypot(x - bird.x, z - bird.y) < size * 0.38 ? "91" : "32");
    g.stroke();
  }
  g.restore();
}
export function medusa(f: Frame) {
  const { ctx: g, w, h, p, c, t, d, budget, a } = f;
  const size = Math.min(w, h);
  const veil = g.createRadialGradient(
    w * 0.55,
    0,
    4,
    w * 0.5,
    h * 0.28,
    h * 0.93,
  );
  veil.addColorStop(0, p[3] + "87");
  veil.addColorStop(0.53, "#0b0925");
  veil.addColorStop(1, "#020509");
  g.fillStyle = veil;
  g.fillRect(0, 0, w, h);
  const rnd = random(c.seed);
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 410 * budget; i++) {
    const y = ((rnd() - t * 0.014 + 10) % 1) * h;
    oval(g, rnd() * w, y, 0.3 + rnd() ** 3 * 2, 0.7 + rnd() * 1.5, p[4] + "82");
  }
  const last = d.encounters.at(-1);
  const touch = last ? Math.exp(-last.age * 0.27) * last.strength : 0;
  function bell(
    x: number,
    y: number,
    r: number,
    offset: number,
    small: boolean,
  ) {
    const phase = offset + t * 0.93 + d.g.root;
    const pulse =
      sin(phase) + 0.38 * a.bass + 1.34 * a.kick + d.act[0] * cos(4 * phase);
    g.save();
    g.translate(x, y);
    g.rotate(0.13 * sin(phase * 0.43) + d.transformation * 0.24);
    const count = small ? 9 : Math.round(21 + 16 * budget * c.density);
    for (let j = 0; j < count; j++) {
      const u = (tau * j) / count,
        X = cos(u) * r * 0.83;
      const l =
        r *
        (1.24 +
          0.68 * d.canopy +
          0.86 * sin(u * (d.g.branches + 0.31)) ** 2 +
          0.6 * d.closeness +
          0.63 * d.act[2]);
      g.beginPath();
      const segments = small ? 22 : 40;
      for (let k = 0; k <= segments; k++) {
        const z = k / segments;
        const drift =
          z ** 1.5 *
          (0.48 * sin(phase + u + z * 6) + 0.38 * sin(phase * 0.61 + z * 4));
        const px =
          X * (1 - z * 0.53) +
          r *
            (drift +
              z *
                (d.response.windX + 0.56 * d.response.swirl * sin(z * 6 + t))) +
          0.036 * r * sin(k * 0.8 + u + t);
        const py = l * z + 0.12 * r * sin(u) - 0.04 * r * pulse;
        g.lineTo(px, py);
        if (k % 8 === 0) {
          g.fillStyle = p[(j + 1) % 5] + "ad";
          g.fillRect(px, py, 0.013 * r, 0.013 * r);
        }
      }
      const yarn = g.createLinearGradient(0, 0, 0, l);
      yarn.addColorStop(0, p[j % 5] + "ed");
      yarn.addColorStop(0.55, p[(j + 2) % 5] + "8a");
      yarn.addColorStop(1, p[4] + "11");
      g.lineWidth = (j % 6 === 0 ? 0.021 : 0.006) * r;
      g.strokeStyle = yarn;
      g.stroke();
    }
    g.scale(
      0.74 + 0.45 * d.pigment + 0.086 * pulse,
      1.29 - 0.54 * d.pigment - 0.074 * pulse,
    );
    const glass = g.createRadialGradient(
      -0.31 * r,
      -0.55 * r,
      0,
      0,
      0,
      r * 1.03,
    );
    glass.addColorStop(0, "#fff3d99e");
    glass.addColorStop(0.52, p[2] + "47");
    glass.addColorStop(0.82, p[0] + "81");
    glass.addColorStop(0.98, p[4] + "aa");
    glass.addColorStop(1, p[1]);
    g.beginPath();
    g.moveTo(-r, 0);
    g.bezierCurveTo(-r, -1.18 * r, r, -1.18 * r, r, 0);
    g.quadraticCurveTo(0, r * 0.31, -r, 0);
    g.fillStyle = glass;
    g.fill();
    const ribs = small ? 14 : 58;
    for (let j = 0; j <= ribs; j++) {
      const u = (Math.PI * j) / ribs;
      const X = r * cos(u),
        Y = 0.16 * r * sin(u);
      g.beginPath();
      g.moveTo(0, -0.86 * r);
      g.bezierCurveTo(0.69 * X, -0.89 * r, X * 1.04, -0.43 * r, X, Y);
      g.lineWidth = (j % 7 === 0 ? 0.011 : 0.0045) * r;
      g.strokeStyle = p[(j % 4) + 1] + "94";
      g.stroke();
      oval(g, X, Y, r * 0.013, r * 0.023, p[1]);
    }
    for (let j = 0; j < d.g.branches; j++) {
      const u = (tau * j) / d.g.branches + phase * 0.42;
      oval(
        g,
        0.49 * r * cos(u),
        -0.18 * r + 0.09 * r * sin(u),
        r * 0.058,
        r * (0.093 + 0.042 * a.voice),
        p[0] + "a4",
        0.53 * cos(u),
      );
    }
    g.restore();
  }
  for (let j = 0; j < 3; j++)
    bell(
      w * (0.17 + 0.34 * j + 0.058 * sin(t * 0.25 + j)),
      h * (0.21 + 0.21 * sin(2.1 * j + t * 0.28)),
      size * 0.051,
      j * 3,
      true,
    );
  const X =
      w * (0.2 + d.focusX * 0.6 + ((last?.x ?? 0.5) - 0.5) * touch * 0.25),
    Y = h * (0.28 + 0.16 * d.canopy + 0.042 * sin(t * 0.84));
  const divide = clamp(touch * 0.58 + d.surprise * 0.78);
  if (divide > 0.02)
    bell(
      X + 0.23 * size * divide,
      Y + 0.13 * size * divide,
      size * 0.17 * divide,
      2.3,
      true,
    );
  bell(
    X - 0.13 * size * divide,
    Y,
    size * (0.176 + 0.061 * d.scale - 0.054 * divide),
    0,
    false,
  );
}
