import {
  art,
  cos,
  sin,
  ramp,
  glow,
  line,
  fill,
  oval,
  sprouts,
  type Frame,
} from "./studio";
import { wash, scatter, tau } from "./etch";
export function metamorph(f: Frame) {
  const { g, w, h, d, p, s, t, x, y, U, turn, rng } = art(f);
  wash(g, w, h, "#030f22", "#142237", "#0a0a18");
  glow(g, x, y, U * 0.68, p[3] + "84");
  for (let i = 0; i < 34; i++) {
    const u = rng() * w,
      v = rng() * h;
    glow(g, u, v, U * (0.026 + 0.11 * rng()), p[i % 5] + "15");
  }
  scatter(f, p[1], 118);
  const growth = 0.56 + 0.44 * f.a.progress;
  function moth(X: number, Y: number, r: number, i: number) {
    g.save();
    g.translate(X, Y);
    g.rotate(0.15 * sin(t * 0.4 + i) + turn + 0.11 * s.tremble);
    g.scale(r, r);
    for (const z of [-1, 1]) {
      g.save();
      g.scale(
        z * (0.96 + 0.18 * sin(t * 2.7 + i + s.flow) + 0.1 * s.collide),
        1,
      );
      for (let j = 0; j < 2; j++) {
        g.save();
        g.rotate(j * 1.14 + s.morph * 0.32 + 0.12 * sin(t + j));
        const length = (j ? 0.72 : 1) * (0.73 + 0.43 * growth);
        g.scale(length, j ? 0.63 : 1);
        const tip = -0.43 - 0.34 * s.fold - 0.18 * sin(t * 0.41);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(0.36, -0.62, 0.65, tip - 0.08, 1.14, tip);
        g.bezierCurveTo(0.88, tip + 0.14, 1.12, 0.41, 0.13, 0.16);
        g.closePath();
        fill(
          g,
          ramp(g, 0, 0, 1, tip, p[3], p[0], p[(j + 1) % 5], p[4], "#071836"),
        );
        line(g, p[1], 0.008);
        g.clip();
        for (let k = 0; k < 19; k++) {
          const u = k / 18,
            l = tip - 0.15 + (1.15 - tip) * u;
          g.beginPath();
          g.moveTo(0, 0.1);
          g.bezierCurveTo(0.31, -0.34 + u * 0.44, 0.65, l, 1.16, l);
          line(g, "#0d113b99", 0.015);
          line(g, p[1] + "a9", 0.004);
          oval(
            g,
            0.66 + 0.15 * cos(u * 3.14),
            l,
            0.036,
            0.014,
            p[1] + "ca",
            l * 0.92,
          );
        }
        const spot = 0.093 + 0.066 * growth;
        for (let k = 0; k < 6; k++)
          oval(
            g,
            0.62,
            -0.13,
            spot * (1 - 0.15 * k),
            spot * (1 - 0.15 * k),
            [p[3], p[1], p[0], p[4], "#121335", p[1]][k],
          );
        g.restore();
      }
      g.beginPath();
      g.moveTo(0, -0.17);
      g.quadraticCurveTo(0.08, -0.41, 0.2, -0.44);
      line(g, p[1], 0.009);
      oval(g, 0.2, -0.44, 0.016, 0.026, p[1]);
      g.restore();
    }
    for (let k = 0; k < 14; k++)
      oval(
        g,
        0,
        k * 0.041 - 0.18,
        0.051 - k * 0.002,
        0.046,
        ramp(g, -0.06, 0, 0.06, 0, p[2], "#080f31", p[1]),
      );
    g.restore();
  }
  function coral(X: number, Y: number, r: number, i: number) {
    g.save();
    g.translate(X, Y);
    g.scale(r, r);
    g.rotate(t * 0.13 + turn + i);
    const n = 7 + d.g.branches;
    const depth = i ? 2 : 4;
    function branch(level: number, j: number, L: number) {
      const b = 0.43 + 0.22 * sin(t * 0.83 + j + s.flow) + 0.19 * growth;
      const len = L * (level <= 1 ? growth : 1);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(len * 0.18 * sin(t + j), -len * 0.4, 0, -len);
      line(g, p[(level + 3) % 5], 0.006 + level * 0.006);
      g.translate(0, -len);
      if (!level) {
        oval(g, 0, 0, 0.014 + 0.01 * s.emerge, 0.023, p[1]);
        return;
      }
      for (const z of [-1, 1]) {
        g.save();
        g.rotate(b * z);
        branch(level - 1, j + 1 + z * 0.5, L * 0.69);
        g.restore();
      }
    }
    for (let j = 0; j < n; j++) {
      g.rotate(tau / n);
      g.save();
      branch(depth, j, 0.296);
      g.restore();
    }
    glow(g, 0, 0, 0.47, p[0]);
    g.restore();
  }
  const draw = f.c.style ? coral : moth;
  draw(x, y + sin(t * 0.72) * U * 0.04, U * s.scale * 0.423, 0);
  sprouts(f, draw);
}
