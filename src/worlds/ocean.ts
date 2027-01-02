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
  sprouts,
  type Frame,
} from "./studio";
import { wash, scatter, tau } from "./etch";
export function ocean(f: Frame) {
  const { g, w, h, d, p, s, t, x, y, U, turn, rng } = art(f);
  wash(g, w, h, "#13577b", "#072248", "#090e2d", "#050822");
  glow(g, w * 0.41, -h * 0.19, h * 0.91, p[0] + "a8");
  // Shafts attenuate below the thermocline.
  const shafts = ramp(
    g,
    0,
    0,
    0,
    h * 0.66,
    "#bbfff92a",
    "#4be9ff09",
    "#4be9ff00",
  );
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 34; i++) {
    const u = rng() * w,
      di =
        (u - w * 0.66) * 0.46 + U * (0.065 + 0.1 * s.depth) * sin(i + t * 0.24),
      r = rng() ** 3 * U * 0.09 + 1;
    g.beginPath();
    g.moveTo(u, 0);
    g.lineTo(u + r, 0);
    g.lineTo(u + di + r * 3, h * 0.69);
    g.lineTo(u + di, h * 0.69);
    fill(g, shafts);
  }
  for (let i = 0; i < 160; i++) {
    const u = rng() * w,
      v = rng() ** 3 * h * 0.14;
    oval(
      g,
      u + sin(i + t * 0.3) * U * 0.05,
      v,
      U * (0.012 + rng() * 0.084),
      U * (0.0003 + 0.0015 * rng()),
      "#90fffa24",
      sin(t + i) * 0.049,
    );
  }
  scatter(f, "#9cebff", 225);
  g.restore();
  const clock = t * 0.93 + d.g.drift * 0.92 + s.flow * 0.56,
    body = U * s.scale * (0.309 + 0.026 * d.act[1]);
  // Undulating triangular fins with a tapering tail and reflected edge light.
  function ray(X: number, Y: number, R: number, j: number) {
    g.save();
    g.translate(X, Y);
    g.scale(R, R);
    g.rotate(0.26 * sin(t * 0.4 + j) + turn);
    const a = clock * 2 + j;
    g.beginPath();
    g.moveTo(0, 0.15);
    g.bezierCurveTo(0.12, 1, sin(a * 0.6) * 0.6, 1.3, -0.48, 1.63);
    line(g, p[4], 0.009);
    for (const z of [-1, 1]) {
      g.save();
      g.scale(z, 1);
      const tip = -0.26 + 0.54 * sin(a),
        fold = 0.34 * cos(a);
      g.beginPath();
      g.moveTo(-0.01, -0.36);
      g.bezierCurveTo(0.42, -0.45, 0.64, tip - 0.3, 1.28, tip);
      g.bezierCurveTo(0.57, tip + 0.08, 0.62, 0.34 + fold, 0, 0.49);
      fill(g, ramp(g, 0, -0.42, 0.25, 0.5, p[1], p[0], p[3], "#071836"));
      line(g, p[0], 0.011);
      g.clip();
      const r = random(j + 99);
      for (let i = 0; i < (j === 0 ? 102 : 27); i++)
        oval(
          g,
          r() * 1.08,
          r() * 0.82 - 0.55,
          0.003 + r() * 0.009,
          0.008,
          p[1] + "ad",
        );
      for (let i = 0; i < (j === 0 ? 13 : 6); i++) {
        g.beginPath();
        g.moveTo(0.05, 0.46);
        g.quadraticCurveTo(0.23 + i * 0.02, tip + 0.48, 1.4, tip - i * 0.067);
        line(g, p[1] + "46", 0.003);
      }
      g.restore();
      g.beginPath();
      g.moveTo(z * 0.08, -0.25);
      g.quadraticCurveTo(z * 0.26, -0.37, z * 0.18, -0.56);
      line(g, p[0], 0.052);
    }
    oval(
      g,
      0,
      0.01,
      0.155,
      0.48,
      ramp(g, -0.16, 0, 0.16, 0, p[0], p[3], "#0a2658", p[0]),
    );
    g.restore();
  }
  function jelly(X: number, Y: number, R: number, j: number) {
    g.save();
    g.translate(X, Y);
    g.scale(R, R);
    g.rotate(0.16 * sin(t * 0.56 + j) - 0.19 + turn * 0.7);
    const a = clock * 1.35 + j,
      pulse = sin(a) * 0.07 + s.breathe * 0.66 + f.a.kick * 0.06;
    // Reserve the highest sampling density for the focal animal. Keep
    // distant threads continuous even when their facets are sub-pixel.
    const distant = j !== 0 && R < 100;
    const n = j === 0 ? Math.ceil(24 * f.budget) : 7;
    const steps = distant ? 15 : 32;
    // Several translucent strands wrap around each of the oral arms.
    for (let i = 0; i < n; i++) {
      const k = i * 2.399,
        A = k + sin(a * 0.4) * 0.5,
        L = 0.69 + 1.3 * (0.5 + 0.5 * sin(k * 13));
      const thick = i < 5;
      const color = i % 3 === 0 ? p[2] : i % 3 === 1 ? p[0] : p[1];
      const ink = ramp(g, 0, 0, 0, L, color + "d9", color + "9a", p[3] + "00");
      g.beginPath();
      for (let m = 0; m <= steps; m++) {
        const u = m / steps,
          v = L * u,
          l =
            0.69 * cos(A) * (1 + pulse) * (1 - u * 0.68) +
            (0.04 + 0.12 * u) * sin(v * 6 - a + k) +
            v * (0.18 * cos(t * 0.45) + turn * 0.2) +
            sin(v * 4 - a * 0.7) * u * 0.2;
        g.lineTo(l, v - 0.03);
        if (!distant && thick && m < 29) {
          const size = (1 - u) * (0.055 + 0.027 * sin(v * 28 - a * 2));
          g.save();
          g.translate(l, v);
          g.rotate(v * 11 + k - a);
          g.fillStyle = color + "3a";
          g.fillRect(-size, -size * 0.3, size * 2, size * 0.6);
          g.restore();
        }
      }
      line(g, ink, thick ? 0.026 : 0.0065);
    }
    g.scale(1 + pulse, 1 - pulse);
    glow(g, 0, -0.18, 1.48, p[4] + "50");
    // Bell, radial canals and the folded scalloped rim.
    g.beginPath();
    g.moveTo(-0.93, 0.03);
    g.bezierCurveTo(-0.91, -1.12, 0.84, -1.24, 0.93, 0.03);
    g.bezierCurveTo(0.61, 0.33, -0.57, 0.32, -0.93, 0.03);
    const dome = g.createRadialGradient(-0.2, -0.22, 0.04, 0, -0.13, 0.91);
    [p[1], p[2] + "ec", p[3] + "c9", p[4] + "c2", p[0] + "ee"].forEach((v, i) =>
      dome.addColorStop(i / 4, v),
    );
    fill(g, dome);
    line(g, p[0], 0.009);
    g.save();
    g.clip();
    g.globalCompositeOperation = "lighter";
    glow(g, -0.12, -0.72, 0.45, p[1] + "8e");
    const count = j === 0 ? 50 : 14;
    const flecks = new Path2D();
    for (let i = 0; i < count; i++) {
      const th = (tau * i) / count + a * 0.15,
        b = 0.92 * cos(th),
        v = 0.19 * sin(th);
      g.beginPath();
      g.moveTo(-0.05, -0.8);
      g.bezierCurveTo(0.44 * b, -0.77, b + 0.13 * sin(th * 4 + a), -0.55, b, v);
      line(g, i % 3 ? p[0] + "41" : p[1] + "77", 0.005);
      if (j === 0)
        for (let l = 0; l < 8; l++) {
          const u = l / 8;
          const px = b * (0.42 + 0.59 * u),
            py = -0.78 + 0.78 * u * u + u * v,
            rx = 0.004 + 0.005 * (1 + sin(i * 88 + l));
          flecks.moveTo(px + rx, py);
          flecks.ellipse(px, py, rx, 0.008, 0, 0, tau);
        }
    }
    if (j === 0) {
      g.fillStyle = p[1] + "ae";
      g.fill(flecks);
    }
    g.restore();
    oval(
      g,
      0,
      0.02,
      0.91,
      0.205,
      ramp(g, 0, -0.22, 0, 0.22, p[3] + "ba", p[2] + "cb", p[1] + "b0"),
    );
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < count; i++) {
      const th = (tau * i) / count,
        b = 0.91 * cos(th),
        v = 0.19 * sin(th) + 0.025 * sin(9 * th + a * 2);
      oval(g, b, v, 0.04, 0.021, p[2] + "82", th * 2 + a);
      oval(g, b, v, 0.014, 0.013, p[1]);
    }
    glow(g, 0, -0.09, 0.49, p[2] + "9d");
    g.restore();
  }
  const animal = f.c.style ? ray : jelly;
  g.save();
  g.globalAlpha *= s.secondary * 0.98;
  for (let j = 1; j <= 6; j++) {
    const u = (j % 2 ? 0.13 : 0.85) + 0.09 * sin(t * 0.27 + j * 7 + turn),
      v = 0.56 + 0.29 * cos(j * 2.2 + t * 0.28 + turn);
    animal(u * w, v * h, body * (0.17 + 0.28 * rng()), j);
  }
  g.restore();
  glow(g, x, y, body * 2, p[3] + "4a");
  animal(x, y + 0.043 * U * sin(clock), body, 0);
  sprouts(f, animal);
}
