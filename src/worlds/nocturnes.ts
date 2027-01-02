import { random, clamp, type Frame, type World } from "../model";
import {
  cos,
  sin,
  tau,
  glow,
  oval,
  wash,
  scatter,
  focus,
  type Pen,
} from "./etch";

// A ternary branching grammar with terminal leaves. Buds open in groups
// along the branch, advancing one generation at each musical return.
export function orchard(f: Frame) {
  const { w, h, ctx: g, p, a, t, d, c, budget } = f,
    s = Math.min(w, h),
    hand = focus(f);
  const horizon = h * 0.74,
    moonX = w * (0.62 + 0.23 * (d.focusX - 0.5)),
    moonY = h * (0.36 - 0.09 * a.lift);
  const base = w * 0.43;
  wash(g, w, h, "#130e2b", "#653059", "#f37962", "#ffbf75", "#401938");
  glow(g, moonX, moonY, s * 0.56, "#ffb25fcc");
  oval(
    g,
    moonX,
    moonY,
    s * (0.157 + 0.014 * a.beat),
    s * (0.157 + 0.014 * a.beat),
    "#fff3bf",
  );
  scatter(f, "#ffe18a", 136);
  for (let j = 0; j < 4; j++) {
    g.fillStyle = ["#cf566577", "#9542619a", "#65274da8", "#331532"][j];
    g.beginPath();
    for (let k = 0; k <= 116; k++) {
      const u = k / 116,
        z = u * 7 + j * 5 + 0.02 * d.motion;
      g.lineTo(
        w * u,
        h * (0.47 + j * 0.065) +
          s *
            (0.064 * cos(z) +
              0.03 * sin(2.57 * z) +
              0.008 * cos(11 * z) -
              0.034 * a.lift),
      );
    }
    g.lineTo(w, horizon);
    g.lineTo(0, horizon);
    g.fill();
  }
  g.lineCap = "round";
  const open = clamp(
    0.2 +
      0.36 * d.canopy +
      0.29 * d.closeness +
      0.2 * a.progress +
      0.09 * d.response.echo +
      0.13 * d.act[3] +
      0.12 * d.shot.emerge -
      0.12 * d.shot.dissolve,
  );
  function tree(
    x: number,
    y: number,
    len: number,
    key: number,
    depth: number,
    tilt: number,
    force: number,
  ) {
    const rn = random(key);
    function shoot(x: number, y: number, l: number, angle: number, k: number) {
      const z = rn(),
        v = rn(),
        n = depth - k;
      const distance = ((hand.x - x) ** 2 + (hand.y - y) ** 2) / (s * s);
      angle +=
        0.03 * sin(0.81 * t + z * 5 + n) +
        (0.19 * hand.strength * (hand.x - x)) / s / (0.1 + distance) +
        0.055 * d.response.windX +
        0.09 * d.response.swirl +
        0.024 * d.shot.flow * sin(n + t);
      const dx = l * sin(angle),
        dy = -l * cos(angle),
        X = x + dx,
        Y = y + dy;
      const width = (0.003 + 0.004 * k * k) * len;
      g.strokeStyle = k > 1 ? "#230f23" : "#391732";
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + dx * 0.45 - l * 0.16, y + dy * 0.55, X, Y);
      g.stroke();
      if (k > 2) {
        g.lineWidth = width * 0.1;
        g.strokeStyle = "#ce554f";
        g.stroke();
      }
      if (k <= 1) {
        const leaf = len * (0.042 + v * 0.065);
        oval(
          g,
          X,
          Y,
          leaf * 1.7,
          leaf * 0.43,
          z > 0.53 ? "#451438" : "#831d42",
          angle - 0.84,
        );
        const size =
          leaf *
          clamp((open + force * 0.32 - z) * 3.8) *
          (0.74 + 0.26 * a.kick);
        if (size > 0.2) {
          if (v > 0.88) glow(g, X, Y, size * 3.5, "#ff923f99");
          oval(g, X, Y, size, size * 1.1, z > 0.38 ? p[2] : "#ed3846");
          oval(
            g,
            X + size * 0.26,
            Y - size * 0.43,
            size * 0.46,
            size * 0.25,
            "#ffdb84",
            0.48,
          );
          if (k === 0 && v > 0.7)
            oval(g, X, Y - size, size * 0.18, size * 0.3, "#fff4bf");
        }
      }
      if (k === 0) return;
      shoot(X, Y, l * (0.66 + v * 0.14), angle - 0.33 - z * 0.6, k - 1);
      shoot(X, Y, l * (0.66 + z * 0.13), angle + 0.3 + v * 0.53, k - 1);
      if (k > 1 && v > 0.34) shoot(X, Y, l * 0.68, angle * 0.67, k - 1);
    }
    shoot(x, y, len, tilt, depth);
  }
  tree(base, horizon, s * 0.193, c.seed * 459 + 81, 6, -0.19, 0);
  for (const m of d.keepsakes) {
    const age = d.time - m.time;
    const height = s * (0.042 + 0.073 * m.force) * clamp(age * 0.65);
    if (height > 1)
      tree(m.x * w, horizon, height, m.seed, 4, cos(m.seed) * 0.39, 1);
  }
  oval(g, base, horizon, s * 0.35, s * 0.044, "#230f23");
  // Mirror the completed canopy and refract it in narrow horizontal slices.
  g.save();
  g.globalAlpha *= 0.6;
  for (let y = 0; y < h - horizon; y += 3) {
    const shift =
      (2 + y * 0.09) *
      sin(y * 0.67 - 3 * t + sin(y * 0.26 - t)) *
      (0.63 + a.bass);
    g.drawImage(
      g.canvas,
      0,
      horizon - y * 1.28 - 4,
      w,
      4,
      shift,
      horizon + y,
      w,
      3.1,
    );
  }
  g.restore();
  const rn = random(c.seed * 129);
  for (let j = 0; j < 120 * budget; j++) {
    const u = rn(),
      phase = (rn() + t * 0.06) % 1;
    const x = w * u + sin(phase * 6 + j) * s * 0.05,
      y = h * (0.12 + phase * 0.65);
    const r = s * (0.001 + rn() ** 3 * 0.006) * (1 + a.treble);
    if (j % 6 === 0) glow(g, x, y, r * 5, "#ffcc59b2");
    oval(g, x, y, r, r * 0.55, "#ffda80", j + t);
  }
}

// Seeded impasto. Bake the ridges and raking highlights once, then advect
// thin bands through the same curl field, keeping the surface relief intact.
export function cobalt(): World {
  const canvas = document.createElement("canvas"),
    b = canvas.getContext("2d")!;
  let key = "";
  return {
    draw(f) {
      const { ctx: g, w, h, c, a, t, p, d, touches } = f,
        s = Math.min(w, h);
      // Reuse the baked brush layer across adaptive scale changes.
      const id = [c.seed, c.palette, c.quality].join();
      const mx = 0.58 + 0.12 * cos(c.seed * 3),
        my = 0.32;
      if (
        key !== id ||
        Math.abs(canvas.width / canvas.height - w / h) > 0.018
      ) {
        key = id;
        canvas.width = w;
        canvas.height = h;
        const rng = random(c.seed + 164);
        wash(b, w, h, "#09133e", "#1c5094", "#f49454", "#18315d", "#07112b");
        const colors = [
          "#111d5c",
          "#162c73",
          "#2454a0",
          "#336eae",
          "#209cbd",
          "#67bfb3",
          "#b5e2cd",
          "#fcc966",
          "#fff6b8",
          "#ffe06e",
        ];
        b.lineCap = "round";
        for (let i = 0; i < 12600; i++) {
          const x = rng() * w,
            y = rng() * h,
            dx = (x - mx * w) / s,
            dy = (y - my * h) / s;
          const r = Math.hypot(dx, dy),
            water = y > h * 0.61;
          const wave = sin(
            (21 * y) / h + sin((x / w) * 7) * 1.8 + sin((4 * x) / w),
          );
          const theta = water
            ? 0.08 * wave
            : Math.atan2(dy, dx) + 1.5 + 0.54 * wave + 0.34 * sin((y / s) * 36);
          const l = s * (0.008 + 0.031 * rng()),
            thick = s * (0.003 + rng() * 0.009);
          const z = water
            ? 1.1 + 6 * Math.exp(-Math.abs(dx) * 12) * rng() + 1.6 * wave
            : 1.5 + wave + 1.27 * sin(66 * r) + 6.5 * clamp(1.54 - 4.5 * r);
          const col = colors[Math.floor(clamp(z + rng() * 2, 0, 9))];
          b.strokeStyle = col;
          b.lineWidth = thick;
          b.beginPath();
          b.moveTo(x, y);
          b.lineTo(x + l * cos(theta), y + l * sin(theta));
          b.stroke();
          b.lineWidth = thick * 0.18;
          b.strokeStyle = i % 2 ? "#fff8bf64" : "#0804397e";
          b.stroke();
        }
        for (let j = 0; j < 3; j++) {
          b.fillStyle = ["#654275", "#392b63", "#171a44"][j];
          b.beginPath();
          for (let i = 0; i <= 220; i++) {
            const u = i / 220;
            b.lineTo(
              w * u,
              h *
                (0.56 +
                  0.03 * j -
                  0.042 * sin(u * 12 + j) -
                  0.024 * cos(31 * u + j * 4) -
                  rng() * 0.012),
            );
          }
          b.lineTo(w, h * 0.632);
          b.lineTo(0, h * 0.632);
          b.fill();
        }
      }
      for (let i = 0; i < h; i += 3) {
        const water = i > 0.636 * h;
        const x =
          s *
          (water
            ? 0.009 * sin(0.19 * i + t * 1.9) * (1 + 2 * a.beat)
            : 0.013 * sin((14 * i) / h + t * 0.38) * (1 + a.voice));
        g.drawImage(
          canvas,
          0,
          (i * canvas.height) / h,
          canvas.width,
          (3 * canvas.height) / h,
          x - 0.028 * s,
          i,
          w + 0.056 * s,
          3,
        );
      }
      const rng = random(c.seed + 114);
      function star(
        x: number,
        y: number,
        r: number,
        color: string,
        index: number,
      ) {
        glow(g, x, y, r * 2.7, color + "77");
        oval(g, x, y, r * 0.46, r * 0.46, "#fff3b0");
        for (let j = 0; j < 26; j++) {
          const angle =
            t * (j % 3 === 0 ? 0.28 : -0.32) + j * 1.25 + d.response.swirl * 2;
          const len = r * (0.51 + 0.048 * j);
          g.lineWidth = r * (0.025 + 0.091 * cos(j) ** 2);
          g.strokeStyle =
            j % 4 === 0 ? "#fafbd9" : j % 3 ? color + "ac" : "#ffb230d1";
          g.beginPath();
          g.arc(
            x,
            y,
            len,
            index + angle,
            index + angle + 0.22 + 0.88 * sin(j * 4) ** 2,
          );
          g.stroke();
        }
      }
      for (let j = 0; j < 13; j++)
        star(
          rng() * w,
          h * (0.07 + rng() * 0.4),
          (0.007 + rng() * 0.021) * s * (1 + 0.36 * a.snap),
          "#ffec81",
          j,
        );
      star(
        mx * w,
        my * h,
        s * (0.105 + 0.012 * a.kick + 0.011 * d.closeness),
        "#ffd45b",
        2,
      );
      for (const m of d.keepsakes)
        star(
          m.x * w,
          m.y * h,
          s *
            0.032 *
            m.force *
            clamp((d.time - m.time) * 4) *
            (1 + 0.4 * a.beat),
          p[m.seed % 5],
          m.seed % 8,
        );
      g.lineCap = "round";
      for (const point of touches) {
        const r = s * 0.016 * point.force;
        const x = point.x * w,
          y = point.y * h;
        g.strokeStyle = p[point.id % 5] + "cb";
        g.lineWidth = r;
        g.beginPath();
        g.moveTo((point.fromX ?? point.x) * w, (point.fromY ?? point.y) * h);
        g.lineTo(x, y);
        g.stroke();
        glow(g, x, y, r * 2, "#fff8a382");
      }
    },
  };
}
