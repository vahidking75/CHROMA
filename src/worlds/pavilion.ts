import { clamp, random, type World, type Frame } from "../model";
import { MeshStage } from "./mesh";
import { performer } from "./performer";
import { choreograph } from "./choreography";
const { PI, sin, cos } = Math,
  tau = PI * 2;
type Pen = CanvasRenderingContext2D;
function oval(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string | CanvasGradient,
) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  g.fill();
}
function halo(g: Pen, x: number, y: number, r: number, col: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, col);
  light.addColorStop(1, col.slice(0, 7) + "00");
  oval(g, x, y, r, r, light);
}
function star(g: Pen, x: number, y: number, r: number, n: number, col: string) {
  g.beginPath();
  for (let j = 0; j < n * 2; j++) {
    const u = (j * PI) / n,
      l = j % 2 ? r * 0.53 : r;
    g.lineTo(x + cos(u) * l, y + sin(u) * l);
  }
  g.closePath();
  g.fillStyle = col;
  g.fill();
}
function arch(g: Pen, x: number, y: number, r: number) {
  g.beginPath();
  g.moveTo(x - r, y + 0.58);
  g.lineTo(x - r, y + r * 1.04);
  g.bezierCurveTo(x - 1.03 * r, y + 0.54 * r, x - r * 0.35, y + 0.31 * r, x, y);
  g.bezierCurveTo(
    x + r * 0.35,
    y + 0.31 * r,
    x + 1.03 * r,
    y + 0.54 * r,
    x + r,
    y + 1.04 * r,
  );
  g.lineTo(x + r, y + 0.58);
}
function palace(g: Pen, w: number, h: number, s: number, seed: number) {
  const rnd = random(seed),
    aspect = w / h;
  const tea = ["#13576a", "#7f303e", "#592254", "#154966"][s];
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0c0e28");
  sky.addColorStop(0.28, "#873759");
  sky.addColorStop(0.5, "#f5905d");
  sky.addColorStop(0.62, "#ffcc79");
  sky.addColorStop(1, "#271329");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(0.5 * w, 0);
  g.scale(h, h);
  for (let j = 0; j < 200; j++)
    oval(g, (rnd() - 0.5) * aspect, rnd() * 0.43, 0.001, 0.001, "#ffe4ba8f");
  halo(g, 0, 0.345, 0.36, "#ffc45793");
  oval(g, 0, 0.342, 0.155, 0.155, "#ffcb8690");
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-aspect, 0.61);
    for (let j = 0; j <= 260; j++) {
      const x = aspect * (j / 130 - 1);
      g.lineTo(
        x,
        0.399 +
          0.052 * i +
          0.036 * sin(x * 13 + i) +
          0.022 * cos(x * 31 + i * 4) +
          0.016 * rnd(),
      );
    }
    g.lineTo(aspect, 0.61);
    g.fillStyle = ["#ac465782", "#88355591", "#51254ab7", "#261637"][i];
    g.fill();
  }
  for (let j = 0; j < 44; j++) {
    const x = (rnd() - 0.5) * aspect,
      y = 0.416 + rnd() * 0.14,
      r = 0.008 + 0.025 * rnd();
    g.fillStyle = "#38173485";
    g.fillRect(x - r, y, r * 2, 0.61 - y);
    oval(g, x, y, r, r * 1.21, "#3e1d3d76");
    g.fillRect(x - 0.001, y - r * 1.8, 0.002, 0.064);
    for (let i = -1; i <= 1; i++)
      g.fillRect(x + i * r * 0.6, y + 0.012, 0.002, 0.005);
  }
  const R = Math.min(0.43, aspect * 0.41);
  const tile = g.createLinearGradient(0, 0, 0, 0.62);
  tile.addColorStop(0, "#090e20");
  tile.addColorStop(0.64, tea);
  tile.addColorStop(1, "#16162e");
  // Draw the spandrels around the central opening using an even-odd cutout.
  arch(g, 0, 0.024, R);
  g.closePath();
  g.rect(-aspect, 0, 2 * aspect, 0.61);
  g.fillStyle = tile;
  g.fill("evenodd");
  g.save();
  g.clip("evenodd");
  // Repeating ceramic tile. Rasterize one motif so changing costumes does
  // not rebuild thousands of individual paths in a single playback frame.
  const ceramic = document.createElement("canvas");
  const size =
    (ceramic.width =
    ceramic.height =
      Math.max(24, Math.round(0.048 * h)));
  const pattern = ceramic.getContext("2d")!;
  pattern.scale(size / 0.048, size / 0.048);
  star(pattern, 0.024, 0.024, 0.022, 8, "#dba8664c");
  star(pattern, 0.024, 0.024, 0.017, 8, "#0b132b");
  star(pattern, 0.024, 0.024, 0.009, 4, "#78cbc9a1");
  for (const x of [0, 0.048])
    for (const y of [0, 0.048]) star(pattern, x, y, 0.012, 4, "#ffc87251");
  const repeat = g.createPattern(ceramic, "repeat")!;
  repeat.setTransform(
    new DOMMatrix().translate(-0.024, -0.024).scale(0.048 / size),
  );
  g.fillStyle = repeat;
  g.fillRect(-aspect, 0, 2 * aspect, 0.61);
  for (let dir of [-1, 1]) {
    g.save();
    g.scale(dir, 1);
    for (let j = 0; j < 4; j++) {
      const x = R + 0.198 + j * 0.29;
      if (x - 0.14 > aspect * 0.5) break;
      arch(g, x, 0.152, 0.122);
      g.fillStyle = "#101025";
      g.fill();
      g.strokeStyle = "#e39b5a";
      g.lineWidth = 0.004;
      g.stroke();
      halo(g, x, 0.42, 0.127, "#da544595");
      for (let k = -5; k <= 5; k++)
        for (let n = 0; n < 10; n++)
          star(g, x + k * 0.02, 0.298 + n * 0.026, 0.008, 4, "#ffc37948");
      for (const sign of [-1, 1]) {
        const u = x + sign * 0.132;
        g.fillStyle = "#171228";
        g.fillRect(u - 0.018, 0.265, 0.036, 0.35);
        g.fillStyle = "#dc8b55";
        g.fillRect(u - 0.01, 0.265, 0.002, 0.35);
      }
    }
    g.restore();
  }
  g.restore();
  for (const [l, color] of [
    [0.047, "#0b162d"],
    [0.041, "#cd9355"],
    [0.036, tea],
    [0.021, "#0b162d"],
    [0.016, "#367987"],
    [0.008, "#ffcf80"],
    [0.004, "#6c2939"],
  ] as const) {
    arch(g, 0, 0.024, R);
    g.strokeStyle = color;
    g.lineWidth = l;
    g.stroke();
  }
  for (const dir of [-1, 1]) {
    g.save();
    g.scale(dir, 1);
    for (let j = 0; j < 3; j++) {
      const x = R * (0.72 + 0.57 * j),
        y = 0.21 + 0.094 * (j % 2) + 0.017 * s;
      g.fillStyle = "#e6b478";
      g.fillRect(x - 0.0007, 0, 0.0014, y + 0.087);
      halo(g, x, y, 0.099, "#ff8c358a");
      oval(g, x, y, 0.015, 0.031, "#ffa840");
      oval(g, x, y, 0.009, 0.024, "#fff3bc");
      for (const a of [-1, 1]) star(g, x, y + a * 0.03, 0.013, 6, "#ffc271");
    }
    g.restore();
  }
  const floor = g.createLinearGradient(0, 0.597, 0, 1);
  floor.addColorStop(0, "#682a42");
  floor.addColorStop(0.31, "#20142c");
  floor.addColorStop(1, "#050914");
  g.fillStyle = floor;
  g.fillRect(-aspect, 0.597, aspect * 2, 0.41);
  for (let i = -30; i < 31; i++) {
    g.beginPath();
    g.moveTo(i * 0.045, 0.597);
    g.lineTo(0.31 * i, 1);
    g.lineWidth = 0.001;
    g.strokeStyle = "#f7bf823c";
    g.stroke();
  }
  for (let j = 0; j < 10; j++)
    g.fillRect(-aspect, 0.597 + 0.0041 * j * j, aspect * 2, 0.001);
  g.translate(0, 0.698);
  g.scale(1, 0.204);
  for (let j = 0; j < 6; j++)
    oval(
      g,
      0,
      0,
      0.59 - j * 0.014,
      0.59 - j * 0.014,
      ["#dda465", "#2e1430", tea, "#ffcf75", "#4e2438", "#1b1227"][j],
    );
  for (let j = 0; j < 68; j++) {
    g.rotate(tau / 68);
    star(g, 0, 0.554, 0.021, 8, "#ffda88");
  }
  for (let j = 0; j < 6; j++)
    star(g, 0, 0, 0.52 - j * 0.075, 16, j % 2 ? "#40223c" : tea);
  g.restore();
}
export function pavilion(): World {
  const layer = document.createElement("canvas"),
    paint = layer.getContext("2d")!,
    mesh = new MeshStage();
  let key = "";
  type Sample = { x: number; y: number; time: number };
  const paths: Array<Sample[]> = Array.from({ length: 6 }, () => []);
  return {
    draw(frame: Frame) {
      const { ctx: g, w, h, c, d, a, p, t, budget } = frame,
        aspect = w / h;
      const style = c.style;
      const next = [w, h, style, c.seed].join("/");
      if (key !== next) {
        layer.width = w;
        layer.height = h;
        palace(paint, w, h, style, c.seed);
        key = next;
        paths.forEach((path) => (path.length = 0));
      }
      g.drawImage(layer, 0, 0);
      // Backlight and two travelling waves around the tiled medallion.
      g.save();
      g.globalCompositeOperation = "screen";
      halo(
        g,
        w * 0.5,
        h * 0.345,
        h * (0.233 + 0.12 * a.kick + 0.08 * d.bloom),
        "#fff2c366",
      );
      for (let i = 0; i < 3; i++) {
        const u = (d.steps / 2 + i / 3 + 100) % 1,
          r = h * (0.12 + 0.48 * u);
        g.globalAlpha = (0.13 + 0.47 * a.kick) * sin(u * PI);
        g.strokeStyle = p[1];
        g.lineWidth = Math.max(1, h * 0.003);
        g.beginPath();
        g.ellipse(w * 0.5, h * 0.699, r, r * 0.2, 0, 0, tau);
        g.stroke();
      }
      g.restore();
      const scale = Math.min(0.297, aspect * 0.44) * h,
        base = h * (aspect < 0.85 ? 0.649 : 0.695);
      const flank = Math.min(w * 0.333, h * 0.405);
      const center = w * 0.5 + c.camera * 0.018 * h * sin(0.17 * d.motion);
      const poses = [-1, 1, 0].map((lane) => ({
        lane,
        pose: choreograph(frame, lane),
      }));
      mesh.begin(w, h, scale, base, center, budget);
      for (const { lane, pose } of poses) {
        mesh.unit = scale * (lane ? (aspect < 0.94 ? 0.62 : 0.8) : 1);
        mesh.center = center + flank * lane;
        mesh.ground = base - h * (lane ? 0.061 : 0);
        const u = mesh.unit,
          x = mesh.center + pose.x * u;
        oval(g, x, mesh.ground, u * 0.49, u * 0.07, "#090520a6");
        oval(g, x, mesh.ground, u * 0.26, u * 0.045, "#090513c1");
        const trails = performer(
          mesh,
          pose,
          style,
          lane,
          (c.seed + 6) % 6,
          0.17 * d.transformation * c.camera,
        );
        for (const tr of trails) {
          const path = paths[2 * (lane + 1) + (tr.sign === 1 ? 1 : 0)];
          if (path.length && path.at(-1)!.time > t) path.length = 0;
          if (!path.length || t - path.at(-1)!.time > 0.008)
            path.push({ x: tr.hand[0], y: tr.hand[1], time: t });
          while (path.length && (t - path[0].time > 0.41 || path.length > 33))
            path.shift();
        }
      }
      mesh.finish(g);
      g.save();
      g.globalCompositeOperation = "screen";
      if (!c.reduced)
        for (const path of paths)
          for (let i = 1; i < path.length; i++) {
            const v = path[i],
              prev = path[i - 1];
            const fade = clamp(1 - (t - v.time) / 0.41) ** 2;
            g.globalAlpha = fade * (0.31 + 0.51 * d.bloom);
            g.strokeStyle = "#ffdb83";
            g.lineWidth = (0.0016 + 0.003 * d.surprise) * h * fade;
            g.beginPath();
            g.moveTo(prev.x, prev.y);
            g.lineTo(v.x, v.y);
            g.stroke();
            if (i % 3 === 0)
              star(g, v.x, v.y - 28 * (t - v.time), h * 0.006, 4, p[1]);
          }
      const rnd = random(c.seed);
      for (let i = 0; i < 117 * budget; i++) {
        const x = rnd() * w + sin(i + t * 0.43) * h * 0.033,
          y = h * ((rnd() + 100 - t * (0.018 + 0.021 * rnd())) % 1);
        g.globalAlpha =
          (0.2 + 0.59 * cos(t * 0.71 + i) ** 2) * clamp((0.79 - y / h) * 5);
        star(
          g,
          x,
          y,
          h * (0.001 + 0.004 * rnd() ** 3) * (1 + a.kick * 0.48),
          4,
          "#ffcf76",
        );
      }
      g.restore();
    },
  };
}
