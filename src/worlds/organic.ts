import { medusa, flight, pollinate } from "./life";
import { random, type World, clamp } from "../model";
const { sin, cos, PI } = Math;
const tau = PI * 2;
type C = CanvasRenderingContext2D;
function dot(
  g: C,
  x: number,
  y: number,
  r: number,
  color: string | CanvasGradient,
) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function glow(g: C, x: number, y: number, r: number, color: string) {
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, color);
  l.addColorStop(1, color.slice(0, 7) + "00");
  dot(g, x, y, r, l);
}
export function forest(): World {
  // Cache the distant treeline. Only the two foreground trees need
  // per-branch wind animation. Separate random streams keep plants fixed.
  const woods = document.createElement("canvas"),
    wood = woods.getContext("2d")!;
  let backdrop = "";

  return {
    draw(frame) {
      const { ctx: g, w, h, a, c, t, p, touches, budget, d } = frame;
      const visitor = flight(frame);
      const size = Math.min(w, h),
        rnd = random(c.seed),
        energy = a.energy;
      const seasonal = clamp(d.time / 6) * (c.reduced ? 0.25 : 1);
      const spring = seasonal * (d.canopy - 0.5);
      const fall = seasonal * (0.5 - d.pigment);
      const tide = seasonal * (d.focusX - 0.5);
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#030415");
      sky.addColorStop(0.54, p[3] + "88");
      sky.addColorStop(1, "#030415");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      if (seasonal) {
        g.save();
        g.globalAlpha *= 0.64 * seasonal * d.canopy;
        glow(g, w * (0.5 + tide), h * 0.39, size * 0.91, p[0]);
        g.restore();
      }
      const cx =
        w * (0.37 + 0.26 * d.focusX + tide * 0.67) +
        sin(t * 0.19) * size * 0.05 * c.camera;
      glow(g, cx, h * 0.35, size * 0.48, p[2] + "a0");
      glow(g, cx, h * 0.32, size * 0.25, p[1]);
      dot(
        g,
        cx,
        h * 0.32,
        size * (0.108 + 0.007 * energy + 0.031 * d.surprise),
        "#fffada",
      );
      if (seasonal) {
        g.save();
        g.globalAlpha *= seasonal * clamp(0.86 - d.canopy);
        dot(g, cx + size * 0.062, h * 0.3, size * 0.106, "#160d35");
        g.restore();
      }
      for (let i = 0; i < 110; i++) {
        const x = rnd() * w,
          y = rnd() * h * 0.7;
        dot(g, x, y, rnd() * 1.6, p[1] + "8a");
      }
      function branch(
        g: C,
        rnd: () => number,
        x: number,
        y: number,
        l: number,
        angle: number,
        d: number,
        tint: string,
      ) {
        const u = x + sin(angle) * l,
          v = y - cos(angle) * l;
        g.strokeStyle = tint;
        g.lineWidth = l * (0.026 + d * 0.016);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + sin(angle - 0.28) * l * 0.8,
          y - cos(angle) * l * 0.46,
          u,
          v,
        );
        g.stroke();
        if (d > 0) {
          branch(
            g,
            rnd,
            u,
            v,
            l * 0.74,
            angle + 0.19 + rnd() * 0.55,
            d - 1,
            tint,
          );
          branch(
            g,
            rnd,
            u,
            v,
            l * 0.79,
            angle - 0.23 - rnd() * 0.53,
            d - 1,
            tint,
          );
        } else {
          g.save();
          g.translate(u, v);
          g.rotate(
            angle + (g === wood ? 0 : sin(t * 0.6 + y) * (0.31 + a.mid * 0.25)),
          );
          g.fillStyle =
            (g === wood ? "#3f9c99" : p[rnd() < 0.65 ? 0 : 4]) + "70";
          g.beginPath();
          g.ellipse(0, -l * 0.25, l * 0.18, l * 0.64, 0, 0, tau);
          g.fill();
          g.restore();
        }
      }
      const key = [w, h, c.palette, c.seed, c.nature].join();
      if (key !== backdrop) {
        backdrop = key;
        woods.width = w;
        woods.height = h;
        const rnd = random(c.seed + 726);
        for (let i = 0; i < 20; i++) {
          const x = rnd() * w;
          branch(
            wood,
            rnd,
            x,
            h * 0.68,
            h * (0.062 + 0.052 * rnd() + Math.abs(x / w - 0.5) * 0.31) * 1,
            sin(i) * 0.19,
            4,
            "#060f23aa",
          );
        }
      }
      g.drawImage(
        woods,
        w * (-0.023 + 0.018 * sin(t * 0.26) + 0.005 * d.response.windX),
        h * (-0.12 * spring),
        1.046 * w,
        h * (1 + 0.17 * spring),
      );
      const branches = random(c.seed + 58);
      for (const dir of [-1, 1]) {
        branch(
          g,
          branches,
          w * (0.5 + 0.44 * dir),
          h * 0.92,
          h * (0.4 + 0.14 * spring),
          -dir * 0.09 + sin(t * 0.32) * 0.026 + 0.08 * d.response.windX,
          Math.round(4 + Math.min(2, (c.auto ? 1 : c.complexity) * budget)),
          "#07041b",
        );
      }
      for (let i = 0; i < 9; i++) {
        const x = rnd() * w;
        g.fillStyle = i < 5 ? "#0e1329" : "#060918";
        g.beginPath();
        g.ellipse(x, h * (0.84 + i * 0.024), w * 0.68, h * 0.22, 0, 0, tau);
        g.fill();
      }
      function plant(
        x: number,
        y: number,
        l: number,
        index: number,
        flower: boolean,
      ) {
        if (l < 0.6) return;
        g.save();
        g.translate(x, y);
        g.rotate(
          0.14 * d.response.windX +
            0.18 * sin(t * 0.76 + index) +
            0.1 * sin(t + index) * a.voice,
        );
        const responding = Math.exp(
          -Math.hypot(x - visitor.x, y - l - visitor.y) / (size * 0.23),
        );
        l *=
          1 +
          responding * 0.23 +
          0.09 * d.closeness +
          0.12 * sin(d.motion * 0.42 + index) * d.bloom;
        g.scale(l, l);
        const color = p[index % 5],
          bulb = 1 + a.bass * 0.06 + 0.13 * a.kick;
        g.beginPath();
        g.moveTo(-0.08, 0);
        g.bezierCurveTo(0.06, -0.36, -0.14, -0.6, -0.03, -1);
        g.lineTo(0.033, -1);
        g.bezierCurveTo(-0.05, -0.6, 0.15, -0.3, 0.08, 0);
        const stem = g.createLinearGradient(0, -1, 0, 0);
        stem.addColorStop(0, p[1]);
        stem.addColorStop(1, p[3] + "16");
        g.fillStyle = stem;
        g.fill();
        g.translate(0, -1);
        g.scale(bulb, bulb);
        glow(g, 0, 0, 1.1, color + "67");
        if (flower || c.style) {
          g.rotate(t * 0.17 + index);
          for (let j = 0; j < 12; j++) {
            g.rotate(tau / 12);
            g.beginPath();
            g.ellipse(
              0,
              -0.17,
              0.066,
              0.22 + a.voice * 0.09 + responding * 0.1 + 0.04 * d.surprise,
              0,
              0,
              tau,
            );
            g.fillStyle = color + "a9";
            g.fill();
          }
          dot(g, 0, 0, 0.11, "#ffedaa");
        } else {
          g.beginPath();
          g.ellipse(0, 0, 0.59, 0.126, 0, 0, tau);
          g.fillStyle = p[1];
          g.fill();
          g.beginPath();
          for (let j = -12; j <= 12; j++) {
            g.strokeStyle = color + "ad";
            g.lineWidth = 0.009;
            g.moveTo(0, 0.094);
            g.lineTo(j * 0.048, -0.028);
          }
          g.stroke();
          const cap = g.createLinearGradient(0, -0.55, 0, 0.06);
          cap.addColorStop(0, p[1]);
          cap.addColorStop(0.35, color);
          cap.addColorStop(0.87, p[3]);
          cap.addColorStop(1, p[1]);
          g.beginPath();
          g.moveTo(-0.61, 0);
          g.bezierCurveTo(-0.28, -0.71, 0.27, -0.71, 0.61, 0);
          g.quadraticCurveTo(0, 0.112, -0.61, 0);
          g.fillStyle = cap;
          g.fill();
          for (let j = 0; j < 18; j++)
            dot(
              g,
              0.4 * sin(j * 21) * (0.5 + j / 30),
              -0.39 + j * 0.021,
              0.023 + 0.014 * sin(j * 41),
              "#fffdde99",
            );
        }
        g.restore();
      }
      for (let j = 0; j < 32 * c.density * budget; j++) {
        const x = rnd() * w;
        plant(
          x,
          h * (0.657 + 0.14 * rnd()),
          size * (0.027 + 0.13 * rnd()) * (0.25 + Math.abs(x / w - 0.5) * 2.3),
          j,
          j % 3 === 0,
        );
      }
      plant(
        (0.24 + tide * 0.38) * w,
        h * 0.81,
        size * (0.285 + 0.21 * fall + 0.054 * spring),
        2,
        false,
      );
      plant(
        (0.8 + tide * 0.31) * w,
        h * 0.84,
        size * (0.31 - 0.23 * fall + 0.064 * spring),
        0,
        false,
      );
      // A different stand flowers on each return. The pollinator's path
      // lifts nearby blossoms, while the vocal envelope opens the petals.
      for (let k = 0; k < 6; k++) {
        const u = k / 5;
        const open =
          clamp(
            (d.canopy +
              0.22 * sin(k * 2.4 + d.motion * 0.37) +
              d.act[2] -
              0.26) *
              2,
          ) * seasonal;
        if (open > 0.01)
          plant(
            w * (0.24 + 0.48 * u + tide * 0.31),
            h * (0.75 + 0.05 * cos(k)),
            size * open * (0.16 + 0.13 * sin(k * 4.7) ** 2),
            k,
            true,
          );
      }
      pollinate(frame);
      d.encounters
        .slice(-8)
        .forEach((m) =>
          plant(
            m.x * w,
            m.y * h,
            size *
              (m.kind === "swipe" ? 0.073 : 0.19) *
              (1 + 0.36 * m.echo) *
              clamp(m.age * 3 + 0.06) *
              clamp((11 - m.age) / 3) *
              m.strength,
            7,
            true,
          ),
        );
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 130 * budget * c.density; i++) {
        const x = w * rnd() + sin(i + t * 0.55) * 20,
          y = rnd() * h * 0.8 + cos(i + t) * 14,
          r = (1 + sin(t * 1.3 + i) * 0.54) * (1 + energy);
        glow(g, x, y, r * 7, p[0] + "6a");
        dot(g, x, y, r, p[1]);
      }
    },
  };
}
export function organism(): World {
  return {
    draw(frame) {
      const { ctx: g, w, h, c, p, t, a, touches, budget, d: dir } = frame;
      if (c.style) return medusa(frame);
      const tip = dir.encounters.at(-1);
      const split = clamp(
        dir.surprise + (tip?.strength ?? 0) * Math.exp(-(tip?.age ?? 0) * 0.31),
      );
      const contacts = touches
        .slice(-2)
        .map((m) => ({
          x: m.x * w,
          y: m.y * h,
          force: 0.86 * m.force * Math.exp(-(t - m.t)),
        }));
      const R = Math.min(w, h) * (0.22 + 0.025 * dir.scale - 0.047 * split),
        rand = random(c.seed);
      const cx =
          w * (0.41 + 0.18 * dir.focusX) -
          R * 0.51 * split +
          R * 0.09 * sin(t * 0.5) * c.camera,
        cy = h * 0.45;
      glow(g, cx, cy, R * 2.5, p[3] + "65");
      g.globalCompositeOperation = "lighter";
      if (split > 0.03) {
        for (let j = 0; j < 2; j++) {
          const radius = R * split * (0.62 - j * 0.31);
          const x = cx + R * split * (1.4 + j * 0.55),
            y = cy + sin(t * 0.72 + j) * R * 0.48;
          glow(g, x, y, radius * 1.8, p[4] + "65");
          for (let k = 0; k < 24; k++) {
            g.beginPath();
            g.ellipse(
              x,
              y,
              radius,
              radius * (0.2 + 0.55 * cos(k + t) ** 2),
              k * 0.26 + t * 0.2,
              0,
              tau,
            );
            g.lineWidth = 0.86;
            g.strokeStyle = p[k % 5] + "81";
            g.stroke();
          }
          const f = (t * 0.65 + dir.moment * dir.act[0]) % 1;
          dot(g, cx + (x - cx) * f, cy + (y - cy) * f, 3, p[1]);
        }
      }
      const arms = Math.round(12 + c.complexity * 9);
      for (let i = 0; i < arms; i++) {
        const angle = (i * tau) / arms + t * 0.076 + 0.48 * dir.response.swirl;
        const length =
          R *
          (0.98 +
            0.6 * rand() +
            a.energy * 0.28 +
            a.kick * 0.19 +
            0.58 * dir.act[2] * sin(i * 2.4 + t));
        const shade = p[i % 5];
        for (let j = 0; j < 4.5 * budget; j++) {
          g.strokeStyle = shade + (j ? "39" : "ab");
          g.lineWidth = j ? 0.7 : 1.3;
          g.beginPath();
          for (let s = 0; s <= 48; s++) {
            const f = s / 48,
              u =
                angle +
                0.6 * f * sin(f * 6 + i + t * 0.7) +
                0.23 * sin(f * 4 + t * 0.64) +
                j * 0.014;
            const d = R * 0.59 + length * f;
            let x = cx + d * cos(u),
              y = cy + d * sin(u);
            for (const m of contacts) {
              const dx = m.x - x,
                dy = m.y - y;
              const k = m.force / (1 + (2 * (dx * dx + dy * dy)) / (R * R));
              x += dx * k;
              y += dy * k;
            }
            g.lineTo(x, y);
            if (!j && s % 4 === 0) {
              g.fillStyle = shade + "aa";
              g.fillRect(x, y, 2.2, 2.2);
            }
          }
          g.stroke();
        }
      }
      g.translate(cx, cy);
      g.rotate(0.1 * t + dir.transformation + dir.response.swirl * 1.25);
      for (let k = 0; k < 3; k++) {
        const lines = Math.round((22 + 19 * c.density) * budget);
        for (let j = 0; j < lines; j++) {
          const f = j / lines,
            rad =
              R *
              (1 - 0.31 * k) *
              (0.78 + f * 0.31) *
              (1 + 0.1 * a.bass + 0.18 * a.kick);
          g.strokeStyle =
            p[(k + Math.floor(2 * f)) % 5] + (j % 8 ? "42" : "94");
          g.lineWidth = 0.8;
          g.beginPath();
          for (let i = 0; i <= 160; i++) {
            const u = (i * tau) / 160,
              b = sin((5 + (c.seed % 4)) * u + t * 0.54 + k + f * 4);
            const r =
              rad *
              (1 +
                (0.13 + 0.09 * dir.bloom + 0.07 * dir.response.sustain) * b +
                0.096 * cos(17 * u - t * 0.77 + f * 4) +
                (0.029 + a.treble * 0.021) * sin(47 * u + f * 6 + t));
            g.lineTo(cos(u) * r, sin(u) * r);
          }
          g.stroke();
        }
      }
      for (let j = 0; j < 10; j++) {
        const x = R * 0.29 * cos((j * tau) / 10),
          y = R * 0.29 * sin((j * tau) / 10);
        glow(g, x, y, R * (0.12 + a.voice * 0.1), p[2]);
        dot(g, x, y, R * 0.025, p[1]);
      }
      glow(g, 0, 0, R * (0.31 + a.energy * 0.12), p[0]);
      dot(g, 0, 0, R * 0.077, "white");
      for (let i = 0; i < 670 * budget * c.density; i++) {
        const d = R * (0.4 + rand() * 2.2),
          u = rand() * tau;
        dot(g, d * cos(u), d * sin(u), rand() * 1.23, p[i % 5] + "aa");
      }
    },
  };
}
