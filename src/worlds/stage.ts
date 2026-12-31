import { random, clamp, type World } from "../model";
const { sin, cos, PI } = Math;
type Pt = [number, number];
export function paint(): World {
  const paper = document.createElement("canvas"),
    g = paper.getContext("2d")!;
  const painted = new WeakSet<object>();
  let last = -1,
    key = "",
    mark = -1;
  return {
    draw({ ctx, w, h, p, c, a, t, touches, budget }) {
      const k = [w, h, c.palette, c.seed, c.complexity, c.density].join();
      const size = Math.min(w, h);
      function stroke(i: number, amount: number, here?: Pt) {
        const r = random(c.seed + i * 17913);
        const start = here || [
          w * (0.03 + 0.88 * r()),
          h * (0.19 + 0.53 * r()),
        ];
        const width =
          (0.02 + r() ** 2 * 0.19) *
          size *
          (here ? 0.4 : 1) *
          (0.78 + a.energy * 0.64);
        const length = size * (here ? 0.34 : 0.41 + r() * 0.68);
        const color =
          i % 8 === 0
            ? "#111126"
            : i % 9 === 0
              ? "#fff7cf"
              : p[Math.floor(r() * 5)];
        g.save();
        g.translate(start[0], start[1]);
        g.rotate((r() - 0.48) * PI + a.tone * 0.44);
        const bend = (r() - 0.52) * size * 0.65;
        g.globalAlpha = amount;
        for (let j = 0; j < Math.floor(110 * budget * c.complexity); j++) {
          const v = (r() - 0.5) * width;
          g.lineWidth = r() ** 3 * 0.13 * width + 0.42;
          g.strokeStyle = color + (j % 4 ? "42" : "91");
          g.beginPath();
          g.moveTo((r() - 0.5) * width, v);
          g.bezierCurveTo(
            length * 0.22,
            v + bend * 0.49,
            length * 0.31,
            v * 1.36 + bend,
            length * (0.69 + 0.31 * r()),
            v * 0.4 + sin(i) * width,
          );
          g.stroke();
        }
        for (let j = 0; j < (90 + 150 * a.onset) * c.density; j++) {
          const x = (r() - 0.24) * length,
            y = (r() - 0.5) * width * 3;
          g.fillStyle = color + (j % 3 ? "a9" : "63");
          g.beginPath();
          g.arc(x, y, 0.4 + r() ** 7 * width * 0.052, 0, 2 * PI);
          g.fill();
        }
        g.restore();
      }
      if (k !== key) {
        paper.width = w;
        paper.height = h;
        key = k;
        g.fillStyle = "#e8d8bf";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) stroke(i, 1);
        last = t;
        mark = 41;
      }
      if (t - last > 0.84 - a.movement * 0.39) {
        g.fillStyle = "#e3d4bb0e";
        g.fillRect(0, 0, w, h);
        stroke(mark++, 1);
        last = t;
      }
      for (const m of touches)
        if (!painted.has(m)) {
          stroke(mark++, 0.8, [w * m.x, h * m.y]);
          painted.add(m);
        }
      const scale = 1 + c.camera * (0.035 + 0.03 * sin(t * 0.31));
      ctx.drawImage(
        paper,
        (w * (1 - scale)) / 2,
        (h * (1 - scale)) / 2,
        w * scale,
        h * scale,
      );

      if (a.onset > 0.7 && t - last > 0.24) {
        stroke(mark++, 0.48);
        last = t;
      }
    },
  };
}
function toPoint(base: Pt, len: number, angle: number): Pt {
  return [base[0] + len * sin(angle), base[1] + len * cos(angle)];
}
function blend(a: Pt, b: Pt, f: number): Pt {
  return [a[0] * (1 - f) + b[0] * f, a[1] * (1 - f) + b[1] * f];
}
export function dance(): World {
  let phase = 0;
  return {
    draw({ ctx: g, w, h, p, t, a, c, touches, dt }) {
      const size = Math.min(w, h);
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#070419");
      bg.addColorStop(0.62, p[3] + "95");
      bg.addColorStop(0.82, "#1d1035");
      bg.addColorStop(1, "#09071f");
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const rate = a.tempo ? (a.tempo * PI) / 60 : 2.4 + a.movement * 2.1;
      phase += dt * rate;
      // Ease the weight transfer toward each estimated beat without snapping a pose.
      if (a.tempo && !c.reduced)
        phase += sin(2 * (a.phase * PI - phase)) * dt * 0.9;
      for (let j = 0; j < 6 * c.density; j++) {
        g.save();
        g.translate(w * (0.5 + 0.46 * sin(j * 3.73)), 0);
        g.rotate(sin(j * 4 + t * 0.32) * 0.77);
        const beam = g.createLinearGradient(0, 0, 0, h);
        beam.addColorStop(0, p[j % 5] + "88");
        beam.addColorStop(0.8, p[j % 5] + "00");
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(size * 0.23, h);
        g.lineTo(-size * 0.23, h);
        g.fill();
        g.restore();
      }
      g.save();
      g.translate(0.5 * w, h * 0.45);
      for (let i = 1; i <= 12; i++) {
        g.strokeStyle = p[i % 5] + (i % 3 ? "58" : "af");
        g.lineWidth = 1 + a.energy * 1.8;
        g.beginPath();
        g.ellipse(
          0,
          0,
          size * (0.27 + i * 0.017),
          size * (0.19 + i * 0.021),
          sin(t * 0.46 + i * 0.24) * 0.58,
          0,
          2 * PI,
        );
        g.stroke();
      }
      g.restore();
      for (const i of [-1, 1, 0]) {
        const x = 0.5 * w + i * Math.min(w * 0.31, size * 0.38);
        const m = touches.findLast((v) => Math.abs(x - w * v.x) < w * 0.18);
        const spin = m ? clamp(1 - (t - m.t) * 0.64) * m.force : 0;
        const z = (i ? 0.72 : 1) * Math.min(h / 760, w / 890);
        const u = phase + i * 1.89 + (c.seed % 13) * 0.17,
          step = u * 0.52 + i * 2 + 0.5 * sin(t * 0.31 + a.progress * 3);
        const beat = a.beat * 13;
        const jump = Math.max(0, sin(step * 2.18)) ** 4 * 24 + spin * 61;
        const hip: Pt = [
          30 * sin(u * 0.72) + 19 * sin(u * 0.36),
          -159 + 16 * cos(u * 2) + beat - jump,
        ];
        const chest = toPoint(
          hip,
          103 + sin(u) * 6,
          PI + 0.31 * sin(step * 1.53) + spin * 2.6,
        );
        const head = toPoint(
          chest,
          56,
          PI + 0.2 * sin(step * 1.53) + 0.1 * cos(u),
        );
        g.save();
        g.translate(x, h * (i ? 0.705 : 0.782));
        g.scale(z, z);
        g.fillStyle = p[i + 1] + "43";
        g.beginPath();
        g.ellipse(0, 0, 133, 14, 0, 0, 2 * PI);
        g.fill();
        const main = p[1 + i],
          edge = p[3 + i],
          skin = "#100921";
        const shine = g.createLinearGradient(-55, 0, 55, 0);
        shine.addColorStop(0, main);
        shine.addColorStop(0.44, skin);
        shine.addColorStop(0.81, skin);
        shine.addColorStop(1, edge);
        function limb(
          from: Pt,
          mid: Pt,
          to: Pt,
          width: number,
          ink: string | CanvasGradient,
        ) {
          g.lineCap = "round";
          g.lineJoin = "round";
          g.beginPath();
          g.moveTo(...from);
          g.lineTo(...mid);
          g.lineTo(...to);
          g.lineWidth = width + 3;
          g.strokeStyle = main;
          g.stroke();
          g.lineWidth = width;
          g.strokeStyle = ink;
          g.stroke();
        }
        for (const dir of [-1, 1]) {
          const side: Pt = [hip[0] + dir * 17, hip[1]];
          const foot: Pt = [
            dir * (63 + sin(step) * 28),
            -8 -
              Math.max(0, dir * sin(u)) ** 3 * (37 + 19 * a.bass) -
              jump * 0.8,
          ];
          const knee: Pt = [
            (side[0] + foot[0]) * 0.5 + dir * 27 + sin(step) * 28,
            (side[1] + foot[1]) * 0.5,
          ];
          limb(side, knee, foot, 28, shine);
          limb(
            foot,
            [foot[0] + dir * 9, foot[1] + 3],
            [foot[0] + dir * 28, foot[1] + 3],
            10,
            main,
          );
          const shoulder: Pt = [
            chest[0] + dir * 24,
            chest[1] + dir * 12 * sin(u),
          ];
          const angle = dir * (1.3 + 1.07 * sin(step + dir * 0.75) + spin * 2);
          const elbow = toPoint(shoulder, 69, angle);
          const wrist = toPoint(
            elbow,
            66,
            angle + dir * (0.98 + 0.72 * sin(u + dir)),
          );
          limb(shoulder, elbow, wrist, 15, skin);
          for (let j = 0; j < 4; j++) {
            const finger = toPoint(
              wrist,
              21 + j * 2,
              angle + dir * (0.57 + 0.18 * j),
            );
            limb(wrist, blend(wrist, finger, 0.6), finger, 1, main);
          }
          for (let j = 0; j < 9 * c.complexity; j++) {
            g.beginPath();
            g.moveTo(...wrist);
            g.bezierCurveTo(
              wrist[0] + dir * 126,
              wrist[1] + j * 6,
              wrist[0] - dir * 40,
              hip[1],
              hip[0] + dir * (103 + 42 * sin(u + j * 0.1)),
              hip[1] + j * 7,
            );
            g.lineWidth = 1.4;
            g.strokeStyle = edge + "91";
            g.stroke();
          }
        }
        limb(chest, blend(chest, head, 0.7), head, 20, skin);
        g.beginPath();
        g.moveTo(chest[0] - 36, chest[1] - 8);
        g.quadraticCurveTo(hip[0] - 9, hip[1] - 25, hip[0] - 42, hip[1] + 12);
        g.quadraticCurveTo(hip[0], hip[1] + 39, hip[0] + 42, hip[1] + 12);
        g.quadraticCurveTo(
          hip[0] + 12,
          hip[1] - 39,
          chest[0] + 36,
          chest[1] - 8,
        );
        g.closePath();
        g.fillStyle = shine;
        g.fill();
        g.strokeStyle = main;
        g.lineWidth = 3;
        g.stroke();
        g.translate(...head);
        g.rotate(0.34 * sin(u * 0.5));
        for (let j = 0; j < 18; j++) {
          g.beginPath();
          g.moveTo(0, -14);
          g.bezierCurveTo(
            65,
            -72 - j * 2,
            48 + 48 * sin(step),
            38 - j * 4,
            104 + 27 * cos(step),
            5 + j * 3 + sin(u) * 23,
          );
          g.strokeStyle = (j % 2 ? edge : main) + "bb";
          g.lineWidth = 3;
          g.stroke();
        }
        g.beginPath();
        g.ellipse(0, 0, 24, 32, 0, 0, 2 * PI);
        g.fillStyle = skin;
        g.fill();
        g.strokeStyle = main;
        g.stroke();
        g.fillStyle = p[1];
        g.fillRect(-25, -4, 41, 6);
        g.restore();
      }
    },
  };
}
