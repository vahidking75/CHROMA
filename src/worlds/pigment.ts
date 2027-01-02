import { random, type Frame } from "../model";
import { derived } from "../genome";
export function pearls({ ctx: g, w, h, p, t, d, c, budget }: Frame) {
  const size = Math.min(w, h),
    rng = random(derived(c.seed, 900));
  // Air pockets drift along the eddies. Droplets released nearby inherit a
  // common origin, then split into daughter bubbles as the pressure subsides.
  function bubble(x: number, y: number, r: number, i: number, k: number) {
    if (r < 0.62) return;
    if (r < 2.6) {
      g.save();
      g.globalAlpha *= k;
      g.strokeStyle = p[i % 5] + "af";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#ffffffab";
      g.fillRect(x - r * 0.55, y - r * 0.67, 1, 1);
      g.restore();
      return;
    }
    g.save();
    g.translate(x, y);
    g.rotate(0.2 * Math.sin(x * 0.01 + t * 0.4));
    g.scale(1, 1 + 0.065 * Math.sin(t * 0.9 + i));
    g.globalAlpha *= k;
    const tint = p[i % 5];
    const highlight = g.createRadialGradient(
      -0.13 * r,
      -0.13 * r,
      r * 0.2,
      0,
      0,
      r,
    );
    highlight.addColorStop(0, "#0b0c1805");
    highlight.addColorStop(0.56, "#02031320");
    highlight.addColorStop(0.84, tint + "45");
    highlight.addColorStop(0.98, p[(i + 1) % 5] + "9f");
    highlight.addColorStop(1, "#ffffff67");
    g.fillStyle = highlight;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "screen";
    g.lineCap = "round";
    g.lineWidth = Math.max(0.55, 0.056 * r);
    g.strokeStyle = "#fff9dfcd";
    g.beginPath();
    g.arc(0, 0, 0.88 * r, 3.58, 4.38);
    g.stroke();
    if (r > 4) {
      g.lineWidth = 0.107 * r;
      g.strokeStyle = p[1] + "a0";
      g.beginPath();
      g.arc(0, 0, r * 0.81, 0.52, 1.42);
      g.stroke();
      g.fillStyle = "#fffeea";
      g.beginPath();
      g.ellipse(
        -0.37 * r,
        -0.57 * r,
        r * 0.16,
        r * 0.085,
        -0.5,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
    g.restore();
  }
  for (let i = 0; i < Math.floor(102 * c.density * budget); i++) {
    const phase = rng() * 6.28,
      depth = rng(),
      x = rng() + 0.034 * Math.sin(phase + t * 0.32);
    const y =
      0.43 +
      0.14 * Math.sin(x * 5.4 + 1.4 + t * 0.14) +
      0.35 * (rng() - 0.5) +
      0.085 * Math.cos(phase + t * 0.23);
    const r =
      size *
      (0.0015 + 0.018 * depth ** 9) *
      (1 + (d.event?.type === 3 ? 3.2 : 1.2) * d.surprise);
    bubble(x * w, y * h, r, i, 0.38 + 0.36 * depth);
  }
  for (const m of d.encounters.slice(-5)) {
    if (m.age >= 7) continue;
    const length = Math.min(m.age, 7);
    for (let i = 0; i < (m.special ? 14 : 5); i++) {
      const phi =
        m.seed +
        2.4 * i +
        length * (m.kind === "circle" ? 2.7 : 0.43) * m.direction;
      const radius =
        size *
        (m.kind === "circle" ? m.radius : 0.016 + 0.026 * length) *
        m.strength *
        (1 + m.echo * 0.42);
      bubble(
        m.x * w + Math.cos(phi) * radius,
        m.y * h + Math.sin(phi) * radius - size * 0.014 * m.age,
        size *
          (0.006 + 0.023 / (1 + i)) *
          m.strength *
          Math.min(1, 0.22 + length),
        i,
        Math.max(0, 1 - length / 7),
      );
    }
  }
}
