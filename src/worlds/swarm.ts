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
// The two sizes of phyllotaxis disk and the distant petal silhouette are
// invariant under local motion. Cache their surfaces and rotate independently.
const rosettes = new Map<string, HTMLCanvasElement>();
function rosette(kind: "large" | "small" | "petals") {
  const cached = rosettes.get(kind);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  const size = (canvas.width = canvas.height = kind === "small" ? 72 : 236);
  const pen = canvas.getContext("2d")!;
  pen.translate(size / 2, size / 2);
  pen.scale(size / 2, size / 2);
  if (kind === "petals") {
    const dye = pen.createLinearGradient(0, 0, 0, -1);
    dye.addColorStop(0, "#25243a");
    dye.addColorStop(0.53, "#f99d3c");
    dye.addColorStop(1, "#ffe38e");
    for (let i = 0; i < 14; i++) {
      pen.rotate(tau / 14);
      const end = -0.94 + 0.052 * sin(i * 4);
      pen.beginPath();
      pen.moveTo(0, -0.16);
      pen.bezierCurveTo(-0.15, -0.34, -0.16, end * 0.83, 0, end);
      pen.bezierCurveTo(0.093, end * 0.84, 0.19, -0.24, 0, -0.16);
      pen.fillStyle = dye;
      pen.fill();
    }
  } else {
    const seeds = kind === "large" ? 228 : 40;
    oval(pen, 0, 0, 0.993, 0.993, "#44182d");
    for (let j = 0; j < seeds; j++) {
      const r = 0.936 * Math.sqrt(j / seeds),
        angle = j * 2.39996,
        grain = 0.038 + r * 0.02;
      oval(
        pen,
        r * cos(angle),
        r * sin(angle),
        grain,
        grain,
        j % 3 ? "#ffa54b" : "#fff4b4",
      );
    }
  }
  rosettes.set(kind, canvas);
  return canvas;
}
export function choir(f: Frame) {
  const { w, h, a, d, p, c, t, ctx: g, budget } = f,
    s = Math.min(w, h),
    rn = random(c.seed);
  const { swirl, windX, echo } = d.response;
  const target = focus(f);
  wash(g, w, h, "#03111c", "#07403a", "#101a26", "#030918");
  glow(g, w * d.focusX, h * 0.36, s * 0.7, p[3] + "79");
  scatter(f, p[1], 600);
  function flower(
    x: number,
    y: number,
    r: number,
    index: number,
    detail: boolean,
  ) {
    if (r < 1) return;
    const hue = index % 2 ? p[0] : p[2];
    const wind =
      s *
      0.06 *
      (sin(t * 0.61 + index * 1.37) +
        windX +
        d.shot.flow * 0.52 +
        d.shot.tremble * 0.16);
    const pull =
      target.strength *
      Math.exp(-Math.hypot(x - target.x, y - target.y) / (s * 0.29));
    const tx = x + wind + (target.x - x) * pull * 0.66,
      ty = y + (target.y - y) * pull * 0.68 + s * 0.023 * cos(t + index);
    g.lineWidth = r * 0.061;
    g.strokeStyle = "#367a65";
    g.beginPath();
    g.moveTo(x, h);
    g.bezierCurveTo(x - r * 0.62, h * 0.76, tx + r * 0.2, ty + r, tx, ty);
    g.stroke();
    for (let j = 0; j < (detail ? 3 : 2); j++) {
      g.save();
      g.translate(tx, ty + r * (1.43 + j * 0.6));
      g.scale(j % 2 ? -r : r, r);
      g.rotate(-0.4 + 0.06 * sin(index + t));
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(0.32, -0.31, 0.8, -0.28, 1.39, 0);
      g.bezierCurveTo(0.91, 0.07, 0.61, 0.38, 0, 0);
      g.fillStyle = j % 2 ? "#145750" : "#2a7554";
      g.fill();
      g.lineWidth = 0.009;
      g.strokeStyle = "#cde69792";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(1.31, 0);
      for (let k = 1; k <= 6; k++) {
        g.moveTo(0.16 * k, 0);
        g.lineTo(0.16 * k + 0.16, 0.138);
        g.moveTo(0.16 * k, 0);
        g.lineTo(0.16 * k + 0.15, -0.14);
      }
      g.stroke();
      g.restore();
    }
    glow(g, tx, ty, r * 1.6, hue + "65");
    g.save();
    g.translate(tx, ty);
    g.rotate(0.117 * t + index + 0.82 * swirl);
    const base = r * (0.93 + 0.19 * a.kick + 0.15 * echo + 0.17 * d.closeness);
    g.scale(base, base * (0.77 + 0.19 * d.bloom));
    if (!detail) {
      const span = 1 + 0.18 * a.voice + 0.17 * pull;
      g.drawImage(rosette("petals"), -span, -span, 2 * span, 2 * span);
    }
    const layers = detail ? 3 : 0;
    for (let k = 0; k < layers; k++) {
      const count = 23 - 3 * k;
      const color = g.createLinearGradient(0, 0, 0, -1);
      color.addColorStop(0, "#25243a");
      color.addColorStop(0.53, k === 1 ? hue : "#f99d3c");
      color.addColorStop(0.95, k === 1 ? p[1] : "#ffe38e");
      g.save();
      g.rotate(0.28 * k * sin(t * 0.43) + 0.44 * k * swirl);
      for (let i = 0; i < count; i++) {
        g.rotate(tau / count);
        const L =
          0.97 -
          0.145 * k +
          0.076 * sin(i * 4 + t * 1.7) +
          0.18 * a.voice +
          0.17 * pull;
        g.beginPath();
        g.moveTo(0, -0.16);
        g.bezierCurveTo(-0.15, -0.34, -0.16, -L * 0.83, 0, -L);
        g.bezierCurveTo(0.093, -L * 0.84, 0.19, -0.24, 0, -0.16);
        g.fillStyle = color;
        g.fill();
        g.lineWidth = 0.005;
        g.strokeStyle = "#552639a1";
        g.stroke();
        if (detail) oval(g, 0, -L * 0.68, 0.013, 0.14, "#fffab56c");
      }
      g.restore();
    }
    g.rotate(0.24 * sin(t * 0.8) + 0.34 * swirl);
    g.drawImage(rosette(detail ? "large" : "small"), -0.36, -0.36, 0.72, 0.72);
    g.restore();
  }
  for (let i = 0; i < 28 * budget * c.density; i++)
    flower(
      rn() * w,
      h * (0.38 + rn() * 0.39),
      s * (0.026 + 0.086 * rn()),
      i,
      false,
    );
  flower(0.26 * w, 0.51 * h, 0.158 * s, 3, true);
  flower(0.77 * w, 0.54 * h, 0.19 * s, 7, true);
  flower(
    w * (0.41 + d.focusX * 0.18),
    h * 0.38,
    (0.24 + 0.08 * d.shot.emerge + 0.04 * d.shot.collide) * s,
    2,
    true,
  );
  for (const m of d.encounters.slice(-3))
    if (m.kind !== "swipe")
      flower(
        m.x * w,
        m.y * h,
        0.13 * s * clamp(3 * m.age) * clamp(1 - m.age / 8),
        m.seed,
        false,
      );
  for (let j = 0; j < 92 * budget; j++) {
    const u = (j * 0.618 + t * 0.023) % 1,
      v = (j * 0.379 + t * 0.054) % 1;
    oval(
      g,
      w * u,
      h * (1 - v),
      0.008 * s,
      0.003 * s,
      p[1] + "d6",
      t * 1.72 + j,
    );
  }
}

export function kites(f: Frame) {
  const { ctx: g, w, h, c, d, t, p, a, budget } = f,
    s = Math.min(w, h);
  const { swirl, windX, windY, sustain, echo } = d.response;
  const target = focus(f),
    rn = random(c.seed + 74);
  wash(g, w, h, "#0d0a2b", p[3], "#e68b65", "#25172f");
  glow(g, w * d.focusX, h * 0.6, s * 0.54, "#ffbf87bc");
  oval(g, w * d.focusX, h * 0.6, s * 0.21, s * 0.21, "#ffdb99");
  scatter(f, "#fff5bc", 450);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 76; i++) {
      const x = rn() * w,
        y = h * (0.73 + 0.08 * j + 0.086 * sin((x / w) * 7 + j + t * 0.11));
      const r = s * (0.015 + 0.056 * rn());
      const col = ["#96405c", "#412249", "#1a142e"][j];
      g.fillStyle = col;
      g.fillRect(x - r, y, r * 2, h);
      oval(g, x, y, r, r * (0.61 + rn()), col);
      poly(g, col, x - r * 0.04, y, x, y - r * 2, x + r * 0.04, y);
    }
  }
  function kite(x: number, y: number, l: number, i: number) {
    const speed = 0.8 + t * 1.8 + i;
    const hue = p[i % 5],
      eye = p[(i + 2) % 5];
    g.save();
    g.translate(x, y);
    g.rotate(0.25 * sin(speed * 0.44) + windX * 0.86 + swirl * 0.92);
    g.scale(l, l);
    g.lineWidth = 0.007;
    g.strokeStyle = "#fff7d1ac";
    g.beginPath();
    g.moveTo(0, 0.86);
    g.bezierCurveTo(0.32, 1.42, -0.32, 2.1, -x / l, h / l);
    g.stroke();
    for (const dir of [-1, 1]) {
      g.save();
      g.scale(dir, 1);
      const wing = 1 + 0.24 * sin(speed * 1.32) + a.kick * 0.25;
      g.scale(wing, 1);
      for (let j = 0; j < 2; j++) {
        g.beginPath();
        for (let n = 0; n < 36; n++) {
          const z = n / 35,
            xx = 0.24 + j * 0.25 + 0.36 * z * sin(9 * z - speed) + windX * z;
          g.lineTo(xx, 0.36 + z * 2.5);
          if (n % 5 === 0) ovalPin(xx, 0.36 + z * 2.5);
        }
        function ovalPin(x: number, y: number) {
          g.fillStyle = "#ffe8aa";
          g.fillRect(x - 0.043, y - 0.043, 0.086, 0.086);
        }
        g.strokeStyle = j ? hue : "#ffdb9d";
        g.lineWidth = 0.021;
        g.stroke();
      }
      poly(g, hue, 0, -1, 0.98, -0.32, 0, 0.95);
      g.lineWidth = 0.014;
      g.strokeStyle = "#ffdf94";
      g.stroke();
      poly(g, eye, 0, -0.83, 0.92, -0.32, 0, -0.11);
      poly(g, "#251434", 0.06, -0.06, 0.88, -0.28, 0.08, 0.62);
      poly(g, "#ffba4d", 0.1, 0.04, 0.63, -0.13, 0.13, 0.39);
      for (let j = 0; j < 6; j++)
        oval(g, 0.19 + 0.091 * j, -0.29 - 0.014 * j, 0.035, 0.035, "#ffedad");
      oval(g, 0.32, -0.44, 0.16, 0.112, "#ffe5a9", 0.36);
      oval(g, 0.32, -0.44, 0.083, 0.083, "#1b142b");
      oval(g, 0.3, -0.48, 0.02, 0.02, "#fff");
      g.restore();
    }
    poly(g, "#ffce71", 0, -0.32, -0.1, -0.14, 0, 0.08, 0.1, -0.14);
    g.restore();
  }
  for (let j = 0; j < 12 * budget; j++)
    kite(
      w * rn(),
      h * (0.07 + 0.56 * rn()) + s * 0.052 * sin(j + t * 0.32),
      s * (0.019 + 0.043 * rn()),
      j,
    );
  for (const j of [-1, 1, 0]) {
    const phase = t * 0.49 + d.g.root + j * 1.6;
    const x =
      w * (0.5 + j * 0.29) +
      s * (0.057 * sin(phase) + 0.12 * swirl * cos(phase));
    const y =
      h * (j ? 0.45 : 0.326) +
      s *
        (0.068 * cos(phase) +
          0.08 * windY -
          0.09 * sustain +
          0.095 * swirl * sin(phase));
    const k = target.strength * clamp(1 - Math.abs(target.x - x) / (0.37 * w));
    kite(
      x + (target.x - x) * k,
      y + (target.y - y) * k,
      s * (j ? 0.13 : 0.213) * (1 + 0.14 * echo + 0.18 * d.bloom),
      j + 2,
    );
  }
}

// Segmented swimming wave, with a propagating tail lag and separate fins.
export function shoal(f: Frame) {
  const { ctx: g, w, h, c, t, d, a, budget, p } = f,
    s = Math.min(w, h);
  const target = focus(f),
    { swirl, sustain, echo } = d.response;
  wash(g, w, h, "#012d38", "#06262f", "#041626", "#020917");
  glow(g, d.focusX * w, d.focusY * h, s * 0.69, p[0] + "44");
  scatter(f, "#a3f5ef", 470);
  const n = Math.round(39 * budget * c.density);
  for (let i = n; i >= 0; i--) {
    const rn = random(c.seed + i * 1781);
    const leader = i < 3,
      u = t * (0.37 + 0.035 * rn()) + i * 2.399 + d.g.root,
      orbit = leader ? 0.2 + rn() * 0.11 : 0.32 + rn() * 0.44;
    const v =
      u * 0.74 +
      0.8 * sin(d.motion * 0.16 + i) +
      swirl * 2.35 +
      d.shot.spiral * 1.25;
    const radius =
      s * orbit * (1 + 0.16 * a.kick - 0.28 * sustain - 0.21 * d.shot.fold);
    const attract = target.strength * (leader ? 0.72 : 0.45);
    const cx = w * (0.5 + 0.28 * (d.focusX - 0.5)),
      cy = h * 0.44;
    const x =
      cx + attract * (target.x - cx) + cos(v) * radius * (1 - 0.68 * attract);
    const y =
      cy +
      attract * (target.y - cy) +
      sin(v) * radius * (0.56 + 0.22 * sin(u * 0.26) + 0.13 * d.shot.flow);
    const size =
      s *
      (leader ? 0.124 + 0.033 * rn() : 0.029 + 0.041 * rn()) *
      (1 + 0.19 * echo);
    const phase = 4 * t + i + 0.32 * d.steps;
    const paint = leader ? ["#ff8147", "#ffd584", "#f08466"][i] : p[i % 5];
    glow(g, x, y, size * 1.12, paint + "29");
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(0.64 * cos(v), -sin(v)));
    g.scale(size, size);
    const wave = (k: number) => 0.29 * k * k * sin(k * 5 - phase);
    const drift = wave(1);
    for (const dir of [-1, 1]) {
      poly(
        g,
        paint + "99",
        -0.47,
        wave(0.85),
        -1.21,
        drift + dir * 0.32,
        -0.94,
        drift,
      );
      oval(
        g,
        0.04,
        dir * 0.25,
        0.27,
        0.087,
        paint + "af",
        -dir * (0.64 + 0.38 * cos(phase)),
      );
    }
    for (let j = 16; j >= 0; j--) {
      const k = j / 16,
        xx = 0.41 - k * 1.22,
        rr = (0.067 + 0.19 * sin(PI * (k + 0.17) * 0.86)) * (1 - 0.59 * k);
      oval(
        g,
        xx,
        wave(k),
        0.121,
        rr,
        j === 12 || j === 13 || j === 4 || j === 5 ? "#fef4d9" : paint,
      );
      if (leader && j % 2 === 0)
        oval(g, xx, wave(k) - rr * 0.4, 0.034, rr * 0.16, "#ffefad8f");
    }
    for (const side of [-1, 1]) {
      oval(g, 0.39, 0.124 * side, 0.042, 0.042, "#130f24");
      oval(g, 0.407, 0.118 * side, 0.012, 0.012, "white");
    }
    g.restore();
  }
}
