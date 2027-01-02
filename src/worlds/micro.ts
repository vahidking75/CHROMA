import { clamp, random, type World } from "../model";
import { derived } from "../genome";
const { sin, cos, PI, hypot } = Math,
  TAU = PI * 2;
type Body = {
  x: number;
  y: number;
  u: number;
  v: number;
  r: number;
  phase: number;
  age: number;
  species: number;
};
export function micro(): World {
  let cells: Body[] = [],
    seed = -1,
    tick = 0,
    past = 0,
    carry = 0;
  const births = new Set<number>();
  function reset(n: number) {
    seed = n;
    tick = 0;
    carry = 0;
    births.clear();
    const r = random(derived(n, 739));
    cells = Array.from({ length: 23 }, (_, i) => ({
      x: i === 0 ? 0.45 : r(),
      y: i === 0 ? 0.39 : r(),
      u: (r() - 0.5) * 0.03,
      v: (r() - 0.5) * 0.03,
      r: i === 0 ? 0.147 : 0.017 + 0.058 * r() ** 2,
      phase: r() * TAU,
      age: 10,
      species: i % 4,
    }));
  }
  return {
    draw({ ctx: g, w, h, d, c, p, a, t, budget, dt }) {
      if (seed !== c.seed || d.time < past - 0.25) reset(c.seed);
      past = d.time;
      const size = Math.min(w, h),
        crystal = c.style === 1;
      const root = random(derived(seed, 13));
      const dark = crystal ? "#100c1d" : "#021318";
      const water = g.createRadialGradient(
        w * d.focusX,
        h * d.focusY,
        0,
        w * 0.5,
        h * 0.45,
        Math.max(w, h) * 0.7,
      );
      water.addColorStop(0, p[3] + "97");
      water.addColorStop(0.69, dark);
      water.addColorStop(1, "#01040a");
      g.fillStyle = water;
      g.fillRect(0, 0, w, h);
      const draw = (
        x: number,
        y: number,
        r: number,
        fill: string | CanvasGradient,
      ) => {
        g.fillStyle = fill;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      };
      for (const v of d.encounters)
        if (v.kind !== "swipe" && !births.has(v.seed)) {
          births.add(v.seed);
          if (births.size > 256) births.delete(births.values().next().value!);
          const nearest = cells.reduce((b, f) =>
            hypot(f.x - v.x, f.y - v.y) < hypot(b.x - v.x, b.y - v.y) ? f : b,
          );
          const count = v.special ? 5 : 1;
          for (let i = 0; i < count; i++) {
            const theta = v.seed + (i * TAU) / count;
            cells.push({
              ...nearest,
              x: v.x,
              y: v.y,
              r: clamp(nearest.r * 0.81, 0.023, 0.069),
              u: 0.07 * cos(theta),
              v: 0.07 * sin(theta),
              species: (nearest.species + i + 1) % 4,
              age: 0,
              phase: theta % TAU,
            });
          }
          if (cells.length > 34) cells.splice(1, cells.length - 34);
        }
      carry += Math.min(0.12, dt);
      const fields = d.encounters.slice(-3);
      if (d.response.ring && !fields.includes(d.response.ring))
        fields.push(d.response.ring);
      while (carry >= 1 / 30) {
        carry -= 1 / 30;
        tick++;
        for (const [i, b] of cells.entries()) {
          b.age += 1 / 30;
          let ax = 0.00019 * sin(tick * 0.013 + b.phase),
            ay = 0.0002 * cos(tick * 0.017 - b.phase);
          for (const o of cells) {
            if (o === b) continue;
            const x = o.x - b.x,
              y = o.y - b.y,
              L = hypot(x, y) + 0.0001,
              reach = b.r + o.r;
            if (L > 0.38) continue;
            const impulse =
              L < reach
                ? -0.0019 * (1 - L / reach)
                : o.species === b.species
                  ? 0.00008 + 0.00016 * d.act[0]
                  : -0.000022 + 0.00023 * d.act[3];
            ax += (x / L) * impulse;
            ay += (y / L) * impulse;
          }
          for (const m of fields) {
            const x = m.x - b.x,
              y = m.y - b.y,
              l = hypot(x, y) + 0.01;
            const f = Math.exp(-m.age * 0.43 - l * 4) * m.strength * 0.002;
            const attraction =
              m.kind === "circle"
                ? (l - m.radius) * 9
                : m.kind === "swipe"
                  ? -0.8
                  : m.accent === "pulse"
                    ? 1 - 2 * m.echo
                    : 1;
            ax += ((x * attraction - y * m.direction) * f) / l;
            ay += ((y * attraction + x * m.direction) * f) / l;
          }
          b.u = clamp((b.u + ax) * 0.982, -0.048, 0.048);
          b.v = clamp((b.v + ay) * 0.982, -0.048, 0.048);
          const rate = i === 0 ? 0.28 : crystal ? 0.52 : 1;
          b.x += (b.u * rate) / 30;
          b.y += (b.v * rate) / 30;
          if (b.x < 0.03 || b.x > 0.97) b.u = (b.x < 0.5 ? 1 : -1) * 0.015;
          if (b.y < 0.06 || b.y > 0.92) b.v = (b.y < 0.5 ? 1 : -1) * 0.015;
        }
      }
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 370 * budget * c.density; i++) {
        const z = root(),
          x = (root() + 0.033 * sin(t * 0.28 + i)) * w,
          y = (root() + 0.042 * cos(i + t * 0.22)) * h;
        draw(
          x,
          y,
          0.5 + z * z * size * 0.004,
          p[i % 5] + (z > 0.96 ? "86" : "3a"),
        );
      }
      for (let i = 0; i < cells.length; i++) {
        const b = cells[i],
          x = w * b.x,
          y = h * b.y;
        const col = p[b.species],
          R =
            size *
            b.r *
            clamp(0.1 + b.age * 1.6) *
            (1 + 0.05 * sin(t * 1.4 + b.phase) + 0.1 * a.bass + 0.16 * a.kick);
        for (let j = 0; j < i; j++) {
          const other = cells[j],
            l = hypot(x - w * other.x, y - h * other.y) / size;
          if (l < 0.28 && (crystal || other.species === b.species)) {
            g.strokeStyle = col + "30";
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(
              (x + other.x * w) * 0.5,
              y + (crystal ? 0 : sin(t) * R),
              other.x * w,
              other.y * h,
            );
            g.stroke();
            const u = (t * 0.28 + b.phase) % 1;
            draw(
              x + u * (other.x * w - x),
              y + u * (other.y * h - y),
              1.6,
              p[1],
            );
          }
        }
        g.save();
        g.translate(x, y);
        g.rotate(b.phase + t * (0.048 + 0.012 * (i % 4)));
        const rad = g.createRadialGradient(
          -0.22 * R,
          -0.23 * R,
          0.04 * R,
          0,
          0,
          R * 1.08,
        );
        rad.addColorStop(0, col + "7b");
        rad.addColorStop(0.56, col + "19");
        rad.addColorStop(0.81, col + "35");
        rad.addColorStop(0.93, p[1] + "98");
        rad.addColorStop(1, col + "18");
        const faceted = crystal || (d.act[2] > 0.45 && i % 3 === 0);
        const count = faceted ? 6 + b.species : 56;
        const edge = (ang: number) =>
          R *
          (1 +
            0.067 * cos(ang * (3 + b.species) + t) +
            0.034 * sin(ang * 7 - t * 1.3) +
            d.surprise * 0.19 * cos(2 * ang));
        g.beginPath();
        for (let k = 0; k < count; k++) {
          const u = (k * TAU) / count,
            rr = edge(u);
          g.lineTo(rr * cos(u), rr * sin(u));
        }
        g.closePath();
        g.fillStyle = rad;
        g.fill();
        g.strokeStyle = col + "c8";
        g.lineWidth = Math.max(0.7, R * 0.011);
        g.stroke();
        const n = faceted
          ? count * (R < 23 ? 1 : 3)
          : Math.ceil(6 + 5 * budget + R * 0.35);
        for (let k = 0; k < n; k++) {
          const u = (k * TAU) / n,
            rr = edge(u);
          g.save();
          g.rotate(u);
          g.beginPath();
          if (faceted) {
            const grow = 0.54 + d.bloom * 0.35 + 0.1 * sin(k + t * 0.44);
            g.moveTo(0, 0);
            g.lineTo(R * grow, -R * 0.11);
            g.lineTo(rr * (k % 3 ? 1 : 1.38), 0);
            g.lineTo(R * grow, R * 0.11);
            g.closePath();
            g.fillStyle = col + (k % 2 ? "17" : "31");
            g.fill();
          } else {
            g.moveTo(rr, 0);
            g.quadraticCurveTo(
              rr * 1.11,
              rr * 0.09,
              rr * (1.14 + 0.14 * a.voice),
              R * 0.2 * sin(u * 6 + t * 3),
            );
          }
          g.strokeStyle = p[1] + (k % 3 ? "57" : "a0");
          g.lineWidth = 0.72;
          g.stroke();
          g.restore();
        }

        for (let j = 0; j < Math.min(60, R * 0.64 + 4); j++) {
          const u = j * 2.4 + t * 0.16,
            l = R * (0.11 + 0.73 * ((j * 0.347) % 1)),
            r = R * (0.014 + 0.066 * ((j * 0.451) % 1) ** 3);
          draw(l * cos(u), l * sin(u), r, p[j % 5] + "76");
        }
        for (let j = 0; j < (d.act[1] + d.act[3] > 0.33 ? 2 : 1); j++) {
          const u = t * 0.47 + b.phase + j * PI,
            l = R * (0.18 + 0.21 * d.surprise);
          draw(l * cos(u), l * sin(u), R * 0.28, p[2] + "7a");
          draw(
            l * cos(u) - R * 0.07,
            l * sin(u),
            R * (0.12 + 0.045 * a.mid),
            p[1] + "b9",
          );
        }
        g.restore();
      }
    },
  };
}
