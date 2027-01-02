import {
  art,
  random,
  cos,
  sin,
  ramp,
  glow,
  line,
  fill,
  oval,
  hills,
  sprouts,
  type Frame,
} from "./studio";
import { wash, scatter, tau, poly } from "./etch";
export function odyssey(f: Frame) {
  const { g, w, h, d, p, s, t, x, y, U, turn, rng } = art(f);
  const mandala = f.c.style;
  wash(g, w, h, "#120831", p[3], mandala ? "#240d42" : p[2], "#091440");
  glow(g, x, y, U * 0.63, p[1] + "ad");
  scatter(f, p[1], 116);
  const R = U * s.scale;
  function cap(X: number, Y: number, r: number, i: number) {
    g.save();
    g.translate(X, Y);
    g.scale(r, r);
    const lean = 0.25 * sin(i + t * 0.57) + turn * 0.6;
    g.beginPath();
    g.moveTo(-0.25, 1.58);
    g.bezierCurveTo(0.12, 1, 0.25 * lean, 0.62, -0.13, 0);
    g.lineTo(0.18, 0);
    g.bezierCurveTo(0.08, 0.81, 0.19, 1.03, 0.31, 1.58);
    fill(g, ramp(g, -0.18, 0, 0.24, 0, p[3], p[0], p[1], p[3]));
    g.rotate(lean);
    g.scale(1 + s.breathe, 1 + s.fold * 0.4);
    g.beginPath();
    g.moveTo(-1, 0);
    g.bezierCurveTo(-0.63, -0.69, -0.38, -0.88, 0, -0.87);
    g.bezierCurveTo(0.53, -0.89, 0.57, -0.39, 1, 0);
    fill(g, ramp(g, 0, -0.88, 0, 0, p[1], p[2], p[0], p[3]));
    line(g, p[2], 0.013);
    g.save();
    g.clip();
    for (let n = 0; n < 36; n++) {
      const u = n * 2.4,
        v = 0.04 + n * 0.021;
      oval(
        g,
        cos(u) * v * 1.1,
        -0.85 + v,
        0.039 + 0.027 * sin(n + t),
        0.022,
        p[1] + "eb",
        cos(u) * 0.55,
      );
    }
    g.restore();
    oval(g, 0, 0, 1, 0.22, ramp(g, -1, 0, 1, 0, p[4], p[3], p[0], p[3], p[4]));
    for (let n = 0; n < 39; n++) {
      const u = (n * tau) / 39 + t * 0.19 + turn;
      g.beginPath();
      g.moveTo(0, -0.06);
      g.quadraticCurveTo(
        0.4 * cos(u + lean),
        0.06 * sin(u) - 0.12,
        cos(u),
        0.216 * sin(u),
      );
      line(g, n % 2 ? p[1] + "a9" : p[4] + "ba", 0.008);
    }
    glow(g, 0, 0.06, 0.49, p[1] + "bc");
    g.restore();
  }
  // Recursing concentric whorls. Each leaf in the inner tier has its own hinge.
  g.save();
  g.translate(x, y);
  g.rotate(t * 0.094 + turn * 1.1);
  for (let j = mandala ? 5 : 3; j >= 0; j--) {
    g.rotate(0.052 * sin(t + j) + 0.21);
    const n = 10 + d.g.branches,
      r = R * (mandala ? 0.14 : 0.064) * 1.48 ** j * (1 + s.breathe);
    for (let i = 0; i < n; i++) {
      g.rotate(tau / n);
      const z = 0.31 + 0.23 * sin(t * 0.85 + j * 0.81 + s.spiral);
      g.beginPath();
      g.moveTo(0, r * 0.21);
      g.bezierCurveTo(-0.35 * r, 0.7 * r, -0.09 * r, r, z * r, 1.04 * r);
      g.quadraticCurveTo(r * 0.29, r * 0.82, 0, r * 0.21);
      fill(
        g,
        ramp(g, 0, 0, 0, r, p[3], p[(j + 3) % 5] + "bb", p[j % 5] + "b5"),
      );
      line(g, p[1] + "85", U * 0.0016);
      oval(g, r * 0.071, r * 0.72, r * 0.036, r * 0.086, p[3]);
      oval(g, r * 0.071, r * 0.71, r * 0.019, r * 0.039, p[1]);
    }
  }
  glow(g, 0, 0, R * 0.15, p[1]);
  g.restore();
  if (mandala) {
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9 + t * 0.19 + turn;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      cap(0, -R * 0.31, R * 0.085, i);
      g.restore();
    }
  } else {
    for (let j = 0; j < 4; j++) {
      const H = h * (0.59 + j * 0.105);
      hills(
        g,
        w,
        h,
        t,
        H,
        ramp(g, 0, H - h * 0.09, 0, h, p[j] + "cb", "#170934", "#090820"),
        j,
      );
      for (let i = 0; i < 4; i++) {
        const v = rng(),
          k = U * (0.036 + j * 0.021) * (0.66 + rng() * 0.52);
        cap(v * w, H - k * 0.36, k, i + j * 4);
      }
    }
    cap(x, y + 0.092 * U, 0.233 * R, 0);
    cap(x - R * 0.19, y + 0.236 * U, 0.127 * R, 2);
    hills(g, w, h, t, h * 0.905, "#100925", 2);
  }
  sprouts(f, cap);
}

export function descent(f: Frame) {
  const { g, w, h, d, p, s, t, x, y, U, turn, rng } = art(f);
  wash(g, w, h, "#090623", "#120f30", "#040612");
  const galaxy = f.c.style;
  glow(g, x, y, U * 0.76, p[3] + "78");
  g.save();
  g.translate(x, y);
  // Integer depth survives a wrap. Each level fades below a pixel and again
  // beyond the eye, so entering the next universe has no reset frame.
  const z = 0.24 * t + turn * 0.35 + s.collide * 0.05;
  const base = Math.floor(z),
    alpha = g.globalAlpha;
  const portal = (X: number, Y: number, R: number, j: number) => {
    g.save();
    g.translate(X, Y);
    g.rotate(t * 0.18 + j + turn);
    const sides = 5 + ((Math.abs(j) + d.g.branches) % 5);
    g.scale(R, R);
    for (let i = 0; i < sides; i++) {
      g.rotate(tau / sides);
      const b = sin(t * 0.72 + j) * 0.28 + s.fold * 0.25,
        l = cos(tau / sides),
        m = sin(tau / sides);
      poly(g, p[3] + "6a", 1, 0, l, m, l * 0.52, m * 0.52, 0.49, 0);
      poly(
        g,
        ramp(g, 0.42, 0, 1, m, p[2] + "2f", p[0] + "c9", p[1]),
        0.5,
        0,
        0.98,
        0,
        l * 0.76 + b * 0.32,
        m * 0.56,
      );
      poly(
        g,
        ramp(g, l * 0.4, 0, l, m, p[3], p[4] + "77", p[1]),
        l,
        m,
        l * 0.5,
        m * 0.5,
        l * 0.76 + b * 0.32,
        m * 0.56,
      );
      g.beginPath();
      g.moveTo(0.5, 0);
      g.lineTo(l * 0.76 + b * 0.32, m * 0.56);
      g.lineTo(l, m);
      line(g, p[1] + "c0", 0.0036);
    }
    g.restore();
  };
  for (let j = base - 3; j <= base + 5; j++) {
    const v = z - j,
      R = U * 0.45 * 2 ** v;
    g.globalAlpha = alpha * Math.min(1, (4 - v) * 0.58, (v + 5) * 0.8);
    g.save();
    g.rotate(j * 1.48 + t * (galaxy ? 0.17 : 0.095) + s.spiral * 0.23 + turn);
    if (galaxy) {
      const rng = random(f.c.seed + j * 729);
      g.scale(1, 0.51 + 0.17 * sin(j + t * 0.34));
      g.globalCompositeOperation = "lighter";
      const ink = p[Math.abs(j) % 5];
      glow(g, 0, 0, R * 0.56, ink + "30");
      for (let i = 0; i < 340 * f.budget; i++) {
        const l = 0.03 + 0.97 * rng(),
          a = ((i % 3) * tau) / 3 + l * 5.7 + (rng() - 0.5) * 0.7;
        const u = R * l * cos(a),
          v = R * l * sin(a);
        g.fillStyle = i % 4 ? ink + "92" : p[1];
        const r = 0.34 + R * rng() ** 4 * 0.005;
        g.fillRect(u, v, r, r * 1.5);
        if (i % 27 === 0) glow(g, u, v, r * 5, ink + "96");
      }
    } else portal(0, 0, R, j);
    g.restore();
  }
  g.restore();
  glow(g, x, y, U * (0.067 + 0.04 * s.emerge), p[1]);
  sprouts(f, portal);
}
