import {
  art,
  cos,
  sin,
  ramp,
  oval,
  random,
  fill,
  line,
  type Pen,
} from "./studio";
import { wash, tau } from "./etch";
import type { World, Touch } from "../model";
export function pigments(): World {
  const layer = document.createElement("canvas"),
    paint = layer.getContext("2d")!;
  const surface = new Float32Array(67 * 4);
  const drawn = new WeakSet<Touch>();
  return {
    dispose() {
      layer.width = layer.height = 1;
    },
    draw(f) {
      const { g, w, h, d, p, s, t, x, y, U, c, turn, rng } = art(f);
      const water = c.style;
      wash(
        g,
        w,
        h,
        ...(water
          ? ["#ecdebd", "#fff6e2", "#f6dfc7"]
          : ["#0b0925", "#200d39", "#0a1028"]),
      );
      function blot(ctx: Pen, X: number, Y: number, r: number, i: number) {
        const rand = random(c.seed + i * 3323);
        ctx.save();
        ctx.translate(X, Y);
        const color = p[i % 5];
        for (let j = 0; j < Math.ceil(6 * f.budget); j++) {
          ctx.beginPath();
          for (let l = 0; l <= 44; l++) {
            const u = (l * tau) / 44,
              R =
                r *
                (0.59 +
                  0.049 * j +
                  0.161 * cos(u * 3 + j * 0.09) +
                  0.055 * rand() +
                  0.06 * sin(u * 13 + i));
            ctx.lineTo(cos(u) * R, sin(u) * R);
          }
          fill(ctx, color + "1b");
          line(ctx, color + "2f", r * 0.009);
        }
        for (let j = 0; j < 21; j++) {
          const u = rand() * tau,
            l = r * (1 + rand() * 0.63);
          oval(
            ctx,
            l * cos(u),
            l * sin(u),
            r * 0.048 * rand(),
            r * 0.05 * rand(),
            color + "a1",
          );
        }
        ctx.restore();
      }
      if (water) {
        g.save();
        g.globalCompositeOperation = "multiply";
        for (let j = 0; j < 14; j++) {
          const a = 2.4 * j + t * 0.14 + turn,
            l = U * (0.12 + 0.48 * rng());
          blot(
            g,
            x + (l * cos(a) * w) / h,
            y + l * sin(a),
            U *
              (0.132 + 0.112 * rng()) *
              (0.87 + 0.22 * sin(t + j) + s.breathe),
            j,
          );
        }
        g.restore();
      } else {
        // Sample a swept ribbon in depth. Its normal controls the streak spacing
        // and a changing grazing highlight across the bristles.
        for (let j = 0; j < 6; j++) {
          const a = d.g.root + t * 0.49 + j * 2.08 + turn;
          const strands = Math.ceil(19 * f.budget),
            height = U * (0.142 + s.emerge * 0.02);
          const ink = ramp(
            g,
            0,
            0,
            w,
            h,
            p[j % 5],
            p[(j + 3) % 5],
            p[(j + 1) % 5],
            p[0],
          );
          for (let n = 0; n <= 66; n++) {
            const u = n / 66,
              theta = a + u * (5.6 + s.fold) + s.flow * 0.52;
            const z = cos(u * 8 + a * 0.67 + j);
            const thick = height * (0.84 + 0.23 * z) * sin(u * 3.14) ** 0.54;
            const X = x + w * (u - 0.5) * 1.44 + U * 0.17 * cos(theta * 1.72);
            const Y =
              y +
              U *
                (0.24 * sin(theta) +
                  0.19 * cos(j * 2.6 - t * 0.18) +
                  0.058 * sin(theta * 2.29));
            const pos = n * 4;
            surface[pos] = X;
            surface[pos + 1] = Y;
            surface[pos + 2] = thick * sin(theta * 2);
            surface[pos + 3] = thick * cos(theta * 2);
          }
          for (let i = 0; i < strands; i++) {
            const side = i / strands - 0.5;
            g.beginPath();
            for (let pos = 0; pos < surface.length; pos += 4) {
              g.lineTo(
                surface[pos] + side * surface[pos + 2],
                surface[pos + 1] + side * surface[pos + 3] + rng() * U * 0.002,
              );
            }
            line(g, ink, (height * 1.26) / strands);
            line(
              g,
              i % 6 === 0 ? "#fff5cd9f" : side > 0 ? "#fffde432" : "#0a032951",
              (height * (0.12 + rng() * 0.51)) / strands,
            );
          }
        }
      }
      if (!layer.width || layer.dataset.ready !== "yes") {
        layer.width = Math.round((1152 * w) / Math.max(w, h));
        layer.height = Math.round((1152 * h) / Math.max(w, h));
        layer.dataset.ready = "yes";
      }
      paint.setTransform(layer.width / w, 0, 0, layer.height / h, 0, 0);
      paint.lineCap = "round";
      for (const m of f.touches) {
        if (drawn.has(m)) continue;
        drawn.add(m);
        const X = m.x * w,
          Y = m.y * h,
          R = U * 0.048 * (0.38 + m.force + s.collide + s.flow * 0.2);
        const i = Math.abs(m.id + Math.floor(m.t * 0.7)) % 5;
        if (water) blot(paint, X, Y, R * 1.36, i);
        if (!water || m.fromX !== undefined) {
          const u = (m.fromX ?? m.x) * w,
            v = (m.fromY ?? m.y) * h;
          const angle = Math.atan2(Y - v, X - u);
          const nx = Math.sin(angle) * R,
            ny = -Math.cos(angle) * R;
          paint.beginPath();
          paint.moveTo(u, v);
          paint.lineTo(X, Y);
          line(
            paint,
            ramp(
              paint,
              X - nx,
              Y - ny,
              X + nx,
              Y + ny,
              p[i],
              p[(i + 2) % 5],
              p[1],
            ),
            R * (water ? 0.64 : 1.55),
          );
          for (let j = -5; j <= 5; j++) {
            paint.beginPath();
            paint.moveTo(u + nx * j * 0.125, v + ny * j * 0.125);
            paint.lineTo(X + nx * j * 0.125, Y + ny * j * 0.125);
            line(paint, "#ffffff52", R * 0.034);
          }
        }
      }
      const ring = d.response.ring;
      if (ring && turn) {
        paint.beginPath();
        for (let i = 1; i < 76; i++) {
          const a = i * 0.21 + t;
          paint.lineTo(
            ring.x * w + cos(a) * i * U * 0.0016,
            ring.y * h + sin(a) * i * U * 0.0016,
          );
        }
        line(paint, p[2] + "cc", U * 0.011);
      }
      g.save();
      if (water) g.globalCompositeOperation = "multiply";
      g.drawImage(layer, 0, 0, w, h);
      g.restore();
    },
  };
}
