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
  type Pen,
} from "./etch";
function bird(g: Pen, x: number, y: number, size: number, phase: number) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.beginPath();
  for (const side of [-1, 1]) {
    g.moveTo(0, 0);
    g.quadraticCurveTo(side * 0.34, -0.51, side, -0.24 + 0.46 * cos(phase));
  }
  g.strokeStyle = "#221631";
  g.lineWidth = 0.103;
  g.stroke();
  g.restore();
}
function fir(g: Pen, x: number, y: number, l: number, u: number, col: string) {
  g.save();
  g.translate(x, y);
  g.rotate(0.23 * sin(u * 7.23));
  g.scale(l, l);
  poly(g, col, -0.021, 0.02, 0, -1.17, 0.021, 0.02);
  g.beginPath();
  for (let j = 0; j < 8; j++) {
    const r = 0.052 + 0.024 * j,
      y = -1.16 + j * 0.105;
    g.moveTo(0, y);
    g.lineTo(r, y + 0.26);
    g.lineTo(0.04, y + 0.22);
    g.lineTo(-r * 0.86, y + 0.25);
    g.closePath();
  }
  g.fillStyle = col;
  g.fill();
  g.restore();
}
export function landscape(f: Frame) {
  const { ctx: g, w, h, c, t, p, d, a, budget } = f,
    s = Math.min(w, h);
  const print = c.scene === 4,
    hand = focus(f),
    rnd = random(c.seed + 181);
  const { swirl, sustain, windX, echo } = d.response;
  const horizon = h * ((print ? 0.64 : 0.54) - 0.072 * a.lift * c.camera);
  const x =
    w * (0.52 + 0.061 * cos(t * 0.26 + d.g.root) + 0.36 * (d.focusX - 0.5)) +
    0.1 * hand.strength * (hand.x - w * 0.5);
  const y =
    h * (0.316 + 0.04 * sin(d.motion * 0.19)) +
    0.064 * hand.strength * (hand.y - h * 0.5);
  const r =
    s *
    ((print ? 0.136 : 0.096) + 0.021 * a.kick + 0.026 * echo + 0.013 * d.bloom);
  if (print) wash(g, w, h, "#edcfb1", "#fff2cc", "#e7c7a3", "#9aa69e");
  else wash(g, w, h, "#040823", "#332659", "#e38178", "#152441", "#060b22");
  if (!print) scatter(f, "#ffe9ac", 690);
  glow(g, x, y, r * 3, print ? "#fff3bee3" : "#ffbc89c7");
  oval(g, x, y, r, r, print ? p[0] : "#ffefcd");
  if (print) {
    g.save();
    g.strokeStyle = "#c9754159";
    g.lineWidth = 0.73;
    for (let j = 0; j < 27; j++) {
      g.beginPath();
      g.arc(x, y, r * (1.05 + j * 0.074), 0.12 * j, 0.12 * j + PI * 1.7);
      g.stroke();
    }
    g.restore();
  } else oval(g, x + r * 0.39, y - r * 0.22, r * 0.93, r * 0.93, "#61426b");
  for (let j = 0; j < 5; j++) {
    const rn = random(c.seed + j * 371);
    const hue = print
      ? ["#cf926d", "#9e7969", p[4], "#445367", "#23314a"][j]
      : ["#ae5470", "#774571", "#372350", "#271c3a", "#17142c"][j];
    const heights = [];
    const shift =
      d.g.root + j * 0.91 + 0.023 * d.motion * (j + 1) + windX * 0.032;
    const n = 152;
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      const v =
        0.06 +
        0.1 * (1 + sin(u * 6.3 + shift)) +
        0.06 * cos(u * 12 + shift * 2) +
        0.019 * sin(u * 39 + shift) +
        0.015 * rn();
      heights.push(
        horizon - h * (0.1 - 0.036 * j) - s * v * (0.75 + 0.21 * d.bloom),
      );
    }
    g.fillStyle = hue;
    g.beginPath();
    g.moveTo(0, horizon + 2);
    heights.forEach((v, i) => g.lineTo((i * w) / n, v));
    g.lineTo(w, horizon + 2);
    g.fill();
    if (print) {
      const alpha = g.globalAlpha;
      g.globalAlpha *= 0.23;
      g.strokeStyle = "#fbdca6";
      g.lineWidth = 0.7;
      for (let k = 1; k < 21 * budget; k++) {
        g.beginPath();
        for (let i = 0; i <= n; i += 2)
          g.lineTo(
            (i * w) / n,
            heights[i] +
              s * (k * 0.007 + 0.012 * sin(i * 0.11 + k * 0.1 + shift)),
          );
        g.stroke();
      }
      g.globalAlpha = alpha;
    }
    if (j === 4 && print)
      for (let k = 0; k < 62; k++) {
        const i = Math.floor(rn() * n);
        fir(
          g,
          (i * w) / n,
          heights[i] + s * 0.014,
          s * (0.016 + 0.078 * rn() ** 4),
          k,
          hue,
        );
      }
  }
  // Lake with rippling broken reflections, revealed by the bass.
  const water = g.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, print ? "#edd5b4" : "#985062");
  water.addColorStop(0.48, print ? p[4] : "#2e2848");
  water.addColorStop(1, print ? "#354460" : "#060c1f");
  g.fillStyle = water;
  g.fillRect(0, horizon, w, h);
  for (let i = 0; i < 600 * budget; i++) {
    const v = rnd() ** 2,
      px = rnd() * w;
    const light = Math.abs(px - x) < r * (rnd() + 0.18 + v + 0.28 * d.drive);
    g.fillStyle = light
      ? print
        ? "#fff4c5ab"
        : "#ffb676b7"
      : print
        ? "#2e41613f"
        : "#efb4e458";
    g.fillRect(
      px + sin(i + t * 1.12) * s * 0.012,
      horizon + (h - horizon) * v,
      s * (0.006 + 0.048 * rnd()),
      s * (0.0008 + 0.002 * v),
    );
  }
  if (print) {
    // A layered headland grounds the pines and a pagoda catches the sun.
    for (const dir of [1, -1]) {
      g.save();
      g.translate(dir === 1 ? 0 : w, 0);
      g.scale(dir, 1);
      const ground = dir === 1 ? 0.83 : 0.75;
      g.fillStyle = dir === 1 ? "#16283b" : "#2a4050";
      g.beginPath();
      g.moveTo(0, h * (ground - 0.137));
      g.bezierCurveTo(
        0.17 * w,
        h * (ground - 0.105),
        0.19 * w,
        h * ground,
        0.38 * w,
        h * (ground + 0.025),
      );
      g.lineTo(0, h * (ground + 0.029));
      g.fill();
      for (let j = 0; j < 8; j++)
        g.fillRect(
          w * 0.036 * j,
          h * (ground + 0.045) + s * 0.014 * sin(j * 4 + t),
          s * 0.12,
          0.0023 * s,
        );
      if (dir === 1)
        for (let i = 0; i < 4; i++)
          fir(
            g,
            w * (0.043 + i * 0.041),
            h * (ground - 0.042),
            s * (0.49 - i * 0.087),
            i + 0.33,
            "#16283b",
          );
      else {
        const ink = "#263342";
        g.translate(0.136 * w, (ground - 0.05) * h);
        g.scale(s, s);
        g.fillStyle = ink;
        g.fillRect(-0.004, -0.39, 0.008, 0.34);
        for (let j = 0; j < 4; j++) {
          const r = 0.103 - j * 0.013;
          g.fillStyle = ink;
          g.fillRect(-r * 0.55, -0.084, 1.1 * r, 0.096);
          for (let k = -2; k <= 2; k++) {
            g.fillStyle = "#efaa74";
            g.fillRect(k * r * 0.18, -0.04, 0.005, 0.014);
          }
          g.fillStyle = ink;
          g.beginPath();
          g.moveTo(-r, -0.075);
          g.quadraticCurveTo(-0.064, -0.051, 0, -0.121);
          g.quadraticCurveTo(0.064, -0.051, r, -0.075);
          g.lineTo(r * 0.69, -0.05);
          g.lineTo(-r * 0.69, -0.05);
          g.fill();
          g.translate(0, -0.061);
        }
      }
      g.restore();
    }
    for (let j = 0; j < 14 * c.density; j++) {
      const u = (j + 1) / 17;
      const tx = x + (u - 0.47) * s * 0.73,
        ty = y + s * (0.09 * sin(u * 5 + t * 0.53) + 0.19 * u - 0.087);
      const orbit = j * 2.41 + t;
      bird(
        g,
        tx +
          (hand.x - tx) * hand.strength * 0.73 +
          s * 0.21 * swirl * sin(orbit),
        ty +
          (hand.y - ty) * hand.strength * 0.76 +
          s * 0.15 * swirl * cos(orbit),
        s * (0.009 + 0.018 * rnd()),
        t * 4 + j + 0.54 * a.kick,
      );
    }
    for (const e of d.encounters.slice(-7))
      if (e.kind !== "swipe")
        fir(
          g,
          e.x * w,
          e.y * h,
          s * 0.21 * clamp(e.age * 2) * clamp(1 - e.age / 11) * e.strength,
          e.seed,
          "#253042",
        );
    // Fibres are fixed to the paper.
    for (let i = 0; i < 2300 * budget; i++) {
      g.fillStyle = i % 2 ? "#11030219" : "#fffada42";
      g.fillRect(rnd() * w, rnd() * h, rnd() * 3, 1);
    }
    return;
  }
  function lantern(x: number, y: number, l: number, j: number) {
    const tint = j % 3 ? p[0] : "#ff8144";
    glow(g, x, y, l * 3.9, tint + "80");
    g.save();
    g.translate(x, y);
    g.rotate(0.12 * sin(j + t) + windX * 0.31);
    g.scale(l, l);
    const heat = g.createLinearGradient(0, -1, 0, 0.86);
    heat.addColorStop(0, tint);
    heat.addColorStop(0.55, "#ffb956");
    heat.addColorStop(1, "#fffbc2");
    g.beginPath();
    g.moveTo(-0.49, 0.8);
    g.lineTo(-0.72, -0.49);
    g.bezierCurveTo(-0.76, -1.13, 0.76, -1.13, 0.72, -0.49);
    g.lineTo(0.49, 0.8);
    g.fillStyle = heat;
    g.fill();
    g.fillStyle = "#fff9b583";
    g.fillRect(-0.28, -0.74, 0.09, 1.5);
    g.fillRect(0.23, -0.74, 0.058, 1.5);
    oval(g, 0, 0.8, 0.48, 0.1, "#982a30");
    oval(g, 0, 0.63, 0.16, 0.24, "#fffced");
    g.restore();
  }
  for (let i = 0; i < 48 * c.density * budget; i++) {
    const depth = rnd() ** 2;
    const phase = (rnd() + t * (0.018 + 0.02 * depth)) % 1;
    const px = (rnd() + 0.054 * sin(i + t * 0.34)) * w,
      py = horizon - phase * h * 0.7;
    const lift = clamp(phase * 11);
    lantern(
      px + s * 0.1 * swirl * sin(i + t),
      py - s * 0.07 * sustain,
      s * (0.003 + 0.026 * depth) * lift * (1 + 0.24 * a.kick),
      i,
    );
  }
  for (const v of d.encounters.slice(-6)) {
    const u = v.direction * v.age * 1.4;
    lantern(
      v.x * w + s * (0.09 * sin(u) * swirl + 0.035 * v.age * v.dx),
      v.y * h - s * (0.079 * v.age + 0.088 * cos(u) * swirl),
      s * 0.043 * v.strength * clamp(1 - v.age / 7) * (1 + 0.34 * v.echo),
      v.seed,
    );
  }
  const boatX = w * (0.41 + 0.19 * sin(t * 0.15 + d.g.root)),
    boatY = horizon + 0.108 * h + s * 0.007 * sin(t * 2.4);
  g.save();
  g.translate(boatX, boatY);
  g.rotate(0.06 * sin(t * 1.56));
  g.scale(s, s);
  poly(
    g,
    "#130f27",
    -0.137,
    -0.041,
    -0.1,
    0.003,
    0.096,
    0.003,
    0.132,
    -0.035,
    0.04,
    -0.023,
    -0.086,
    -0.024,
  );
  poly(g, "#110b25", -0.003, -0.02, 0, -0.221, 0.004, -0.022);
  poly(g, "#f59b78", -0.009, -0.195, -0.096, -0.058, -0.009, -0.044);
  poly(g, p[2], 0.005, -0.18, 0.083, -0.055, 0.005, -0.052);
  g.restore();
  lantern(boatX, boatY - s * 0.22, s * 0.009, 1);
}
