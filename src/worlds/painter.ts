import { random, clamp, type World } from "../model";
import { derived } from "../genome";
const { sin, cos, PI } = Math;
const tau = PI * 2;
export function painting(): World {
  const sheet = document.createElement("canvas"),
    ink = sheet.getContext("2d")!;
  const grain = document.createElement("canvas"),
    fibers = grain.getContext("2d")!;
  grain.width = grain.height = 192;
  const image = fibers.createImageData(192, 192),
    prng = random(742);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = prng() * 255;
    image.data[i + 3] = 42;
  }
  fibers.putImageData(image, 0, 0);
  let last = "",
    step = -1,
    dried = -1;
  const lastDab = new Map<number, number>();
  const drawn = new WeakSet<object>();
  return {
    draw({ ctx: g, w, h, c, a, p, t, d, touches, budget }) {
      const R = Math.min(w, h),
        etch = c.style === 1;
      const id = [c.style, c.seed, c.palette, c.nature].join();
      const mark = Math.floor(d.motion * 1.5),
        rn = random(derived(c.seed, 194));
      const sky = etch ? "#e8decc" : "#f3e6cd";
      const x0 = w * (0.38 + 0.24 * rn()),
        y0 = 0.42 * h;
      function round(x: number, y: number, l: number, col: string) {
        ink.fillStyle = col;
        ink.beginPath();
        ink.arc(x, y, l, 0, tau);
        ink.fill();
      }
      function wash(index: number, at?: number[]) {
        const m = random(derived(c.seed, index)),
          theta = index * 0.037 + d.pigment * 0.84;
        const side = index % 2 ? 1 : -1;
        const X = at?.[0] ?? x0 + side * w * (0.06 + m() * 0.37),
          Y =
            at?.[1] ??
            y0 + (0.08 + 0.13 * sin(theta * 5 + side) + 0.14 * m()) * h;
        const pigment = index % 5 === 0 ? p[0] : index % 3 === 0 ? p[4] : p[3];
        const width =
          R *
          (at ? 0.058 * Math.sqrt(at[2] ?? 1) : 0.041 + m() * 0.19) *
          (1 + 0.26 * a.energy + 0.22 * a.kick);
        ink.save();
        ink.translate(X, Y);
        if (at) {
          ink.rotate(d.response.windX * 1.4 + d.response.swirl * 1.5);
          ink.scale(
            1 + 0.6 * Math.abs(d.response.windX),
            1 + 0.6 * Math.abs(d.response.windY),
          );
        }
        if (etch) {
          ink.rotate(theta * 0.23 + side * 0.2);
          const len = width * (1 + m() * 1.8);
          if (index % 3 === 0) {
            ink.lineWidth = m() * 3 + 0.35;
            ink.strokeStyle = pigment + "79";
            ink.beginPath();
            ink.arc(0, 0, width, 0, PI * (0.78 + 1.2 * m()));
            ink.stroke();
            round(0, 0, width * 0.63, pigment + "32");
          } else {
            ink.rotate((Math.floor(m() * 4) * PI) / 4);
            ink.fillStyle = pigment + (index % 4 ? "38" : "a8");
            ink.fillRect(-len * 0.65, -width * 0.33, len, width * 0.53);
            for (let j = 0; j < 22; j++) {
              const y = (m() - 0.5) * width;
              ink.strokeStyle = pigment + "80";
              ink.lineWidth = 0.18 + m() * 0.66;
              ink.beginPath();
              ink.moveTo(-len * m(), y);
              ink.lineTo(len * m(), y + m() * 2);
              ink.stroke();
            }
          }
        } else {
          // Enlarge nested rough edges to produce pools of transparent glaze.
          ink.rotate(side * 0.07 + 0.15 * (m() - 0.5));
          const knots = Array.from(
            { length: 36 },
            (_, j) => 1 + 0.13 * cos(j * 0.95) + m() * 0.2,
          );
          const aspect = 0.24 + 0.64 * m();
          for (let j = 0; j < 11; j++) {
            ink.beginPath();
            for (let k = 0; k < 36; k++) {
              const u = (k * tau) / 36,
                r = knots[k] * width * (0.35 + 0.052 * j + 0.09 * m());
              ink.lineTo(cos(u) * r, sin(u) * r * aspect);
            }
            ink.closePath();
            ink.fillStyle = pigment + (at ? "15" : "09");
            ink.fill();
            ink.strokeStyle = pigment + "16";
            ink.lineWidth = 0.65;
            ink.stroke();
          }
          for (let j = 0; j < 115 * budget; j++) {
            const x = width * (m() - 0.5) * 3,
              y = width * (m() - 0.5) * 1.5;
            round(x, y, 0.4 + 4 * m() ** 9, pigment + "70");
          }
        }
        ink.restore();
      }
      function landscape() {
        // Fractal ridgelines with broken charcoal edges and soft vertical wash.
        for (let layer = 0; layer < 7; layer++) {
          const s = rn() * 7,
            color = layer % 2 ? p[3] : p[4],
            length = 180;
          const y = (u: number) =>
            h *
            (0.33 +
              layer * 0.067 +
              0.087 * sin(u * 7 + s) +
              0.041 * sin(u * 17 + s) +
              0.023 * sin(u * 42 + s) +
              0.008 * cos(u * 123 + s) +
              rn() * 0.009);
          const ridge = Array.from({ length: length + 1 }, (_, j) =>
            y(j / length),
          );
          const paint = ink.createLinearGradient(
            0,
            h * (0.23 + 0.062 * layer),
            0,
            h * (0.56 + 0.06 * layer),
          );
          paint.addColorStop(0, color + "cb");
          paint.addColorStop(1, sky + "0c");
          ink.beginPath();
          ink.moveTo(0, h);
          ridge.forEach((v, j) => ink.lineTo((j * w) / length, v));
          ink.lineTo(w, h);
          ink.fillStyle = paint;
          ink.fill();
          for (let j = 0; j < length; j++) {
            const x = (j * w) / length;
            ink.strokeStyle = color + "27";
            ink.lineWidth = 0.3 + rn() * 2;
            ink.beginPath();
            ink.moveTo(x, ridge[j]);
            ink.lineTo(x + rn() * 5, ridge[j] + rn() * R * 0.1);
            ink.stroke();
          }
        }
      }
      if (
        last === id &&
        step <= mark &&
        (sheet.width !== w || sheet.height !== h)
      ) {
        // Preserve wet and dry marks across adaptive resizes.
        const snapshot = document.createElement("canvas");
        snapshot.width = w;
        snapshot.height = h;
        snapshot.getContext("2d")!.drawImage(sheet, 0, 0, w, h);
        sheet.width = w;
        sheet.height = h;
        ink.drawImage(snapshot, 0, 0);
      }
      if (last !== id || step > mark) {
        sheet.width = w;
        sheet.height = h;
        ink.fillStyle = sky;
        ink.fillRect(0, 0, w, h);
        round(x0, h * 0.33, R * (etch ? 0.215 : 0.126), p[0] + "d2");
        if (!etch) landscape();
        else {
          for (let i = 0; i < 18; i++) {
            ink.beginPath();
            ink.lineWidth = rn() * 2 + 0.28;
            ink.strokeStyle = "#20181795";
            ink.arc(
              x0,
              y0,
              R * (0.2 + 0.008 * i),
              i * 0.27,
              i * 0.27 + PI * rn(),
            );
            ink.stroke();
          }
        }
        for (let j = 0; j < 18; j++) wash(j);
        last = id;
        step = mark;
        dried = mark;
      }
      if (step !== mark) {
        if (mark - dried > 5) {
          ink.save();
          ink.globalAlpha = 0.045;
          ink.drawImage(sheet, -1, -1, w + 2, h + 2);
          ink.restore();
          ink.fillStyle = sky + "0d";
          ink.fillRect(0, 0, w, h);
          dried = mark;
        }
        wash(19 + mark);
        step = mark;
      }
      for (const m of touches)
        if (!drawn.has(m)) {
          drawn.add(m);
          const radius = R * (etch ? 0.005 : 0.014) * m.force;
          if (m.fromX !== undefined && m.fromY !== undefined) {
            ink.lineCap = "round";
            for (let j = 0; j < 4; j++) {
              ink.beginPath();
              ink.moveTo(m.fromX * w, m.fromY * h);
              ink.lineTo(m.x * w, m.y * h);
              ink.lineWidth = Math.max(0.4, radius * (5 - j * 1.53));
              ink.strokeStyle = p[Math.abs(m.id) % 5] + (j === 3 ? "9a" : "29");
              ink.stroke();
            }
          }
          if (
            m.fromX === undefined ||
            Math.floor(m.t * 9) !== lastDab.get(m.id)
          ) {
            wash(9000 + Math.floor(m.t * 40) + m.id, [
              m.x * w,
              m.y * h,
              m.force,
            ]);
            lastDab.set(m.id, Math.floor(m.t * 9));
            if (lastDab.size > 32) lastDab.delete(lastDab.keys().next().value!);
          }
        }
      // A wet halo spreads past each contact point and dries into a permanent edge.
      for (const v of d.encounters)
        if (v.kind !== "circle" && v.age < 3) {
          const k = Math.floor(v.age * 10);
          if (k > 0 && k % 4 === 0 && !drawn.has(v)) {
            drawn.add(v);
            wash(v.seed, [w * v.x, h * v.y]);
          }
        }
      for (const circle of d.encounters) {
        if (circle.kind !== "circle" || drawn.has(circle)) continue;
        drawn.add(circle);
        const n = 6 + (circle.seed % 7);
        for (let j = 0; j < n; j++) {
          const angle = (j * tau) / n;
          ink.save();
          ink.translate(
            w * circle.x + cos(angle) * R * circle.radius,
            h * circle.y + sin(angle) * R * circle.radius,
          );
          ink.rotate(angle + circle.direction * 0.5);
          ink.scale(0.42, 0.9);
          wash(circle.seed + j, [0, 0]);
          ink.restore();
        }
      }
      const zoom = 1 + 0.048 * c.camera * (1 + sin(t * 0.18));
      g.drawImage(
        sheet,
        (1 - zoom) * w * 0.5,
        (1 - zoom) * h * 0.5,
        zoom * w,
        zoom * h,
      );
      if (!etch) {
        g.strokeStyle = p[3] + "b8";
        for (let j = 0; j < 9; j++) {
          const u = 0.5 + 0.23 * sin(d.motion * 0.21) + 0.021 * j;
          const x = w * u,
            y = h * (0.29 + 0.037 * cos(j * 7.5 + d.motion * 0.65));
          g.lineWidth = R * 0.002;
          g.beginPath();
          g.moveTo(x - R * 0.016, y + R * 0.01 * sin(t * 3 + j));
          g.quadraticCurveTo(x - R * 0.009, y - R * 0.006, x, y + R * 0.004);
          g.quadraticCurveTo(
            x + R * 0.008,
            y - R * 0.006,
            x + R * 0.016,
            y + R * 0.01 * sin(t * 3 + j),
          );
          g.stroke();
        }
      }
      for (const v of d.encounters) {
        const rad = R * v.radius * clamp(v.age / 2);
        if (rad < 1) continue;
        const wet = g.createRadialGradient(
          w * v.x,
          h * v.y,
          0,
          w * v.x,
          h * v.y,
          rad,
        );
        wet.addColorStop(0, p[3] + "01");
        wet.addColorStop(0.95, p[0] + "50");
        wet.addColorStop(1, p[0] + "00");
        g.save();
        g.globalAlpha *= clamp(1 - v.age / 4);
        g.fillStyle = wet;
        g.fillRect(w * v.x - rad, h * v.y - rad, 2 * rad, 2 * rad);
        g.restore();
      }
      if (
        d.event &&
        d.moment > 0.23 &&
        !drawn.has(d.event) &&
        d.event.source !== "Gesture"
      ) {
        drawn.add(d.event);
        const x = w * (0.2 + 0.6 * d.event.point),
          y = h * d.focusY;
        if (d.event.type === 0)
          for (let j = 0; j < 4; j++)
            wash(212 + j, [x + sin(j) * R * 0.067, y + cos(j) * R * 0.06]);
        if (d.event.type === 1) {
          ink.save();
          ink.translate(x, y);
          ink.rotate(d.transformation);
          ink.strokeStyle = p[3] + "69";
          for (let i = 0; i < 26; i++) {
            ink.beginPath();
            ink.moveTo(R * i * 0.002, -R * 0.18);
            ink.lineTo(R * i * 0.004, R * (0.11 + 0.06 * cos(i)));
            ink.stroke();
          }
          ink.restore();
        }
      }
      if (d.act[3] > 0.01) {
        g.save();
        g.globalAlpha *= 0.59 * d.act[3];
        g.translate(w, 0);
        g.scale(-1, 1);
        g.globalCompositeOperation = "multiply";
        g.drawImage(sheet, 0, 0, w, h);
        g.restore();
      }
      if (d.act[2] > 0.01) {
        g.save();
        g.globalAlpha *= d.surprise;
        g.strokeStyle = "#ffda85";
        g.translate(x0, y0);
        g.rotate(d.moment * PI);
        for (let i = 0; i < 140; i++) {
          g.beginPath();
          g.arc(0, 0, R * (0.16 + 0.08 * rn()), rn() * 1.2, PI + rn());
          g.lineWidth = 0.45 + rn();
          g.stroke();
        }
        g.restore();
      }
      g.globalCompositeOperation = "multiply";
      g.fillStyle = g.createPattern(grain, "repeat")!;
      g.fillRect(0, 0, w, h);
    },
  };
}
