import { clamp, random, type Frame } from "../model";
const { sin, cos, PI } = Math;
type Pen = CanvasRenderingContext2D;
const masks = new Map<string, Path2D>();
function shape(
  g: Pen,
  data: string,
  fill: string,
  outline = "#ffdb93",
  width = 1,
) {
  let path = masks.get(data);
  if (!path) {
    path = new Path2D(data);
    if (masks.size < 90) masks.set(data, path);
  }
  g.fillStyle = fill;
  g.fill(path);
  g.strokeStyle = outline;
  g.lineWidth = width;
  g.stroke(path);
}
function oval(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  angle = 0,
) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, PI * 2);
  g.fill();
}
export function mask(g: Pen, i: number, accent: string, t: number) {
  const ink = "#251624",
    bone = "#ffe2a8";
  g.save();
  for (let j = 0; j < 13; j++) {
    g.save();
    g.rotate((j - 6) * 0.21);
    g.translate(0, -27);
    const l = 24 + 10 * cos(j * 2.7 + t * 0.54) + 9 * (i + 1);
    oval(g, 0, -l * 0.5, 6, l * 0.6, j % 3 === 0 ? bone : accent);
    oval(g, 0, -l * 0.78, 3, 7, ink);
    g.restore();
  }
  shape(g, "M-30 -9 Q-27 -37 0 -25 Q31 -36 30 -6 L13 12 L0 31 L-13 12Z", bone);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    shape(g, "M2 -2 Q9 -23 30 -14 Q26 4 9 7Z", ink);
    oval(g, 13, -5, 7, 4, accent);
    oval(g, 14, -5, 2.6, 4, ink);
    for (let j = 0; j < 3; j++)
      oval(g, 14 + j * 4, 10 + j * 3, 1.3, 1.5, accent);
    g.restore();
  }
  shape(g, "M-5 -9 L5 -9 L0 16Z", accent, ink);
  g.restore();
}
function gear(g: Pen, x: number, y: number, r: number, t: number, col: string) {
  g.save();
  g.translate(x, y);
  g.rotate(t);
  g.strokeStyle = col;
  g.lineWidth = 2.3;
  for (let j = 0; j < 2; j++) {
    g.beginPath();
    g.arc(0, 0, r * (j ? 0.28 : 0.89), 0, PI * 2);
    g.stroke();
  }
  for (let j = 0; j < 24; j++) {
    g.rotate(PI / 12);
    g.fillStyle = col;
    g.fillRect(-0.065 * r, 0.89 * r, 0.13 * r, 0.12 * r);
    if (j % 3 === 0) g.fillRect(-1, 0, 2, r * 0.86);
  }
  g.restore();
}
export function proscenium(f: Frame, u: number) {
  const { ctx: g, w, h, p, d, t, c } = f;
  const size = Math.min(w, h),
    rnd = random(c.seed);
  g.save();
  g.translate(w * 0.5, h * 0.43);
  g.scale(size / 720, size / 720);
  const glow = g.createRadialGradient(0, 5, 25, 0, 0, 350);
  glow.addColorStop(0, p[0] + "9c");
  glow.addColorStop(0.58, p[3] + "4c");
  glow.addColorStop(1, "#12101e00");
  g.fillStyle = glow;
  g.fillRect(-350, -350, 700, 700);
  for (let j = 0; j < 49; j++) {
    g.save();
    g.rotate((j * PI * 2) / 49 + t * 0.073);
    oval(g, 0, 272, 1.8, 4, p[1]);
    g.restore();
  }
  for (let side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let j = 0; j < 7; j++) {
      g.save();
      g.translate(292 + j * 29 + 12 * sin(t * 0.36 + j * 0.28), -410);
      g.rotate(0.05 * j);
      shape(
        g,
        "M-33 0H48V950Q-73 465 -33 0",
        j % 2 ? "#4c162ec9" : "#281328c9",
        "#aa735690",
        2,
      );
      g.restore();
    }
    g.restore();
  }
  for (let j = 0; j < 93; j++) {
    const x = (rnd() - 0.5) * 1260,
      y = ((rnd() * 840 + 36 * d.motion) % 840) - 470;
    g.save();
    g.translate(x, y);
    g.rotate(j + t * (0.26 + rnd()));
    g.fillStyle = p[j % 5] + "96";
    g.fillRect(-2, -3, 4, 8);
    g.restore();
  }
  const target = d.encounters.at(-1),
    k = target ? Math.exp(-target.age * 0.92) : 0;
  const x = (202 + 87 * d.act[0]) * sin(u * 0.52),
    y = -90 - 92 * Math.abs(cos(u * 0.52)) - 0.5 * d.surprise * 124;
  if (d.act[3] > 0.01) {
    g.save();
    g.translate(0, -242 + 42 * d.act[3]);
    g.scale(d.act[3], d.act[3]);
    shape(g, "M-52 18L-68 -32L-26 -6L0 -54L26 -6L68 -32L52 18Z", "#ea9c35");
    for (let i = -2; i <= 2; i++) oval(g, i * 21, 4, 4, 6, p[i + 2]);
    g.restore();
  }
  const X = x * (1 - k) + ((((target?.x ?? 0.5) - 0.5) * w) / size) * 720 * k,
    Y = y * (1 - k) + ((((target?.y ?? 0.43) - 0.43) * h) / size) * 720 * k;
  g.translate(
    X + 188 * d.response.swirl * cos(t * 2.7),
    Y + 114 * d.response.swirl * sin(t * 2.7) - 83 * d.response.echo,
  );
  g.rotate(u * 0.23);
  for (let j = 0; j < 15; j++) {
    g.rotate((PI * 2) / 15);
    oval(g, 0, -31, 2.6, 9 + 7 * d.bloom, "#e3a04c");
  }
  oval(g, 0, 0, 24, 24, "#ffdf8a");
  oval(g, 5, -5, 17, 17, "#f5a458");
  for (const j of [-1, 1]) oval(g, j * 9, -4, 2, 4, "#331628");
  shape(g, "M-7 6Q0 14 7 6Q0 10 -7 6", "#311725", "#311725");
  g.restore();
}
export function clockwork(f: Frame, u: number) {
  const { ctx: g, w, h, p, d, t, c, a } = f;
  const size = Math.min(w, h);
  g.save();
  g.translate(w * 0.5, h * 0.52);
  const scale = Math.min(w / 840, h / 725);
  g.scale(scale, scale);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 100,
      y = 94 + 36 * sin(j + t * 0.16);
    gear(
      g,
      x,
      y,
      54 + 13 * cos(j),
      (t + 4 * d.response.swirl) * (j % 2 ? 0.42 : -0.42),
      "#b98050",
    );
    g.fillStyle = "#2a1e31";
    g.fillRect(x - 4, y, 8, 330);
  }
  for (const i of [-1, 1, 0]) {
    const strain = sin(t * 0.32 + d.g.root + i * 1.83);
    const x = i * (204 + 62 * d.scale) + 49 * strain * d.canopy;
    const y =
      38 + cos(i * 4 + t * 0.6) * 32 - 82 * d.canopy * (0.5 + 0.5 * strain);
    const target = d.encounters.findLast(
      (m) => Math.abs(((m.x - 0.5) * w) / scale - x) < 110,
    );
    const act = target ? clamp(1 - target.age / 6) * target.strength : 0;
    const step =
        u * 0.72 +
        i * 2.45 +
        act +
        d.act[1] * i * 2.9 +
        d.g.root +
        strain * 0.53,
      wing = sin(step * 1.8) * 0.62 + d.bloom * 0.65;
    const col = p[(i + 1 + (c.seed % 3)) % 5];
    g.save();
    g.translate(
      x + 62 * d.response.windX,
      y - 115 * d.act[2] - 84 * d.response.sustain - 52 * d.response.echo,
    );
    g.rotate(0.7 * d.response.swirl * sin(i + u));
    const height = (i ? 0.81 : 1) * (0.86 + 0.22 * d.scale);
    g.scale((i === 1 ? -1 : 1) * height, height);
    for (const s of [-1, 1]) {
      const knee = sin(step + s * 1.5) * 20;
      shape(
        g,
        `M${s * 21} -10 L${s * 30 + knee} 22 L${s * 31} 65h23`,
        "transparent",
        "#fbd49d",
        6,
      );
      oval(g, s * 30 + knee, 22, 7, 7, "#d69047");
    }
    g.translate(0, -26 - 16 * cos(step) - 75 * act);
    g.rotate(0.15 * sin(step * 0.63) + act * 0.28);
    for (let j = 0; j < 8; j++) {
      g.save();
      g.translate(-43, -12);
      g.rotate(
        -0.38 +
          (0.096 + 0.076 * d.canopy) * j +
          0.23 * sin(step * 0.74 + j * 0.2),
      );
      oval(g, -63, 0, 72, 10, p[j % 5]);
      oval(g, -113, 0, 12, 6, "#22152b");
      oval(g, -113, 0, 6, 4, "#e7af6b");
      g.restore();
    }
    shape(
      g,
      "M-88 -47Q-35 -92 19 -75Q53 -62 61 -117L91 -98Q106 -35 58 -2Q-15 46 -88 -47",
      col,
    );
    g.save();
    g.translate(-15, -47);
    g.rotate(wing);
    for (let j = 0; j < 7; j++) {
      g.rotate(0.12);
      oval(g, -38, 2 * j, 52, 10, j % 2 ? "#5b4558" : p[(j + 1) % 5]);
    }
    g.restore();
    gear(g, 1, -36, 29, -step, "#ffda92");
    g.translate(79, -110);
    g.rotate(0.29 * cos(step * 1.32));
    shape(g, "M17 -8 L79 11 L18 13Z", "#f3b161");
    shape(g, "M19 13 L73 16 L20 23Z", "#c58d4f");
    oval(g, 0, 0, 38, 34, col);
    oval(g, 8, -5, 18, 19, "#ffe4ae");
    oval(g, 9, -5, 9, 12, "#210e22");
    oval(g, 13, -8, 3, 3, "#fffbee");
    shape(g, "M-38 -29H29V-34H15L19 -70H-26L-19 -34H-38Z", "#23142d");
    g.fillStyle = "#e69e69";
    g.fillRect(-21, -44, 37, 8);
    for (let plume = 0; plume < d.g.branches - 3; plume++) {
      const v = (plume + 1) * 0.19 + 0.12 * cos(step * 0.55);
      const length = 25 + 8 * sin(plume * 4.7);
      oval(
        g,
        -17 - length * sin(v),
        -41 - length * cos(v),
        4.3,
        length,
        p[(plume + i + 2) % 5],
        -v,
      );
      oval(
        g,
        -17 - 1.7 * length * sin(v),
        -41 - 1.7 * length * cos(v),
        2,
        3,
        "#ffe4ae",
      );
    }
    g.restore();
  }
  g.restore();
}
