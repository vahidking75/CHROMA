import {
  art,
  cos,
  sin,
  ramp,
  glow,
  line,
  fill,
  oval,
  hills,
  sprouts,
  type Frame,
} from "./studio";
import { wash, scatter, tau, poly } from "./etch";
const sitter = new Path2D(
  "M0 -123 C-20 -123 -22 -99 -11 -87 Q-8 -79 -28 -75 Q-37 -72 -39 -57 L-46 -34 -69 -18 Q-84 -23 -85 -16 Q-81 -9 -63 -12 L-38 -26 -26 -52 Q-16 -23 -30 -13 Q-70 -25 -67 -5 Q-66 7 -36 8 L36 8 Q66 7 67 -5 Q70 -25 30 -13 Q16 -23 26 -52 L38 -26 63 -12 Q81 -9 85 -16 Q84 -23 69 -18 L46 -34 39 -57 Q37 -72 28 -75 Q8 -79 11 -87 C22 -99 20 -123 0 -123 Z",
);
export function within(f: Frame, mirror: HTMLCanvasElement) {
  const { g, w, h, d, c, p, s, t, x, y, U, turn, rng } = art(f);
  const base = h * 0.677,
    R = U * s.scale,
    sky = !!c.style;
  wash(g, w, h, sky ? "#080926" : "#250d31", p[3], p[0], "#291633");
  glow(g, x, y, U * 0.68, p[2] + "b4");
  scatter(f, p[1], 130);
  const sunY = base - R * 0.32 + (y - h * 0.5) * 0.24,
    size = R * (0.215 + 0.05 * s.flow);
  oval(
    g,
    x,
    sunY,
    size,
    size,
    ramp(g, x, sunY - size, x, sunY + size, p[1], p[2]),
  );
  for (let j = 0; j < 4; j++)
    hills(
      g,
      w,
      h,
      t,
      h * (0.45 + 0.076 * j),
      ["#46185f77", "#362053ae", "#251a48", "#100e2f"][j],
      j + 6,
    );
  // Planar reflection with scan-line displacement
  g.save();
  g.beginPath();
  g.rect(0, base, w, h);
  g.clip();
  if (mirror.width !== w || mirror.height !== h) {
    mirror.width = w;
    mirror.height = h;
  }
  mirror.getContext("2d")!.drawImage(g.canvas, 0, 0);
  g.globalAlpha *= 0.78;
  for (let i = 0; i < h - base; i += 3) {
    const u = i / h,
      dx = U * u * 0.12 * sin(i * 0.36 - t * 1.6);
    g.drawImage(mirror, 0, base - i, w, 3, dx, base + i, w, 3);
  }
  g.fillStyle = ramp(g, 0, base, 0, h, "#1d103766", "#070621");
  g.fillRect(0, base, w, h);
  for (let i = 0; i < 100; i++) {
    const u = rng();
    oval(
      g,
      x + U * (rng() - 0.5) * (0.16 + 0.55 * u),
      base + h * 0.32 * u,
      U * 0.051 * rng(),
      0.66,
      p[1] + "71",
    );
  }
  g.restore();
  function thought(X: number, Y: number, r: number, i: number) {
    g.save();
    g.translate(X, Y);
    g.rotate(sin(t + i) * 0.3);
    if (sky) {
      glow(g, 0, 0, 1.5 * r, p[4] + "94");
      oval(
        g,
        0,
        0,
        r * 0.61,
        r * 0.61,
        ramp(
          g,
          -r * 0.4,
          -r * 0.45,
          r * 0.36,
          r * 0.47,
          p[1],
          p[i % 4],
          p[3],
          "#161333",
        ),
      );
      g.beginPath();
      g.ellipse(0, 0, r, 0.23 * r, -0.35, -0.6, 3.8);
      line(g, p[1], r * 0.049);
    } else {
      const a = sin(t * 2 + i) * 0.54;
      poly(g, p[0], -r, -r, 0.22 * r, 0, -0.25 * r, r * 0.43);
      poly(
        g,
        p[1],
        -0.25 * r,
        0.43 * r,
        0.36 * r,
        -r * (0.88 + a),
        r * 0.27,
        r * 0.12,
      );
      poly(g, p[2], -r * 0.62, 0, r * 0.68, -r * 0.08, -r * 0.25, r * 0.43);
      poly(
        g,
        p[1],
        r * 0.14,
        r * 0.24,
        r * 0.72,
        -r * 0.35,
        r,
        -0.15 * r,
        0.71 * r,
        0,
      );
    }
    g.restore();
  }
  for (let i = 0; i < 12; i++) {
    const u = (i / 12 + t * 0.067) % 1,
      a = u * 5.6 + turn * 3 + i * 2.4;
    const rad = R * u * (0.69 + 0.22 * s.spiral);
    thought(
      x + cos(a) * rad,
      sunY - U * u * 0.34 + sin(a) * rad * 0.26,
      R *
        0.082 *
        sin(u * Math.PI) *
        (0.6 + rng() * 0.55) *
        (0.48 + s.secondary),
      i,
    );
  }
  g.save();
  g.translate(x, base);
  g.scale(R / 430, R / 430);
  for (let i = -6; i <= 6; i++) {
    g.save();
    g.rotate(i * 0.23);
    oval(g, 0, -23, 10, 40, p[2] + "7a");
    g.restore();
  }
  g.scale(1, 1 + s.breathe * 0.48);
  g.fillStyle = ramp(g, 0, -123, 0, 12, "#231334", "#0b0925", "#0d0a23");
  g.fill(sitter);
  g.strokeStyle = p[1] + "b9";
  g.lineWidth = 0.92;
  g.stroke(sitter);
  oval(g, 0, -123, 9, 7, "#1c1028");
  for (let i = 0; i < 7; i++) {
    glow(g, 0, -18 - i * 14, 9 + i * 1.5, p[i % 5] + "c2");
    oval(g, 0, -18 - i * 14, 2, 2, p[1]);
  }
  g.restore();
  sprouts(f, thought);
}
