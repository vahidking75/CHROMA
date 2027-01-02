import { clamp, random, type Frame } from "../model";
const { sin, cos, PI, pow } = Math;
// Perspective layers for machines that emulate WebGL on the CPU.
export function vista({ ctx: g, w, h, p, t, d, a, c, touches, budget }: Frame) {
  const garden = c.style === 1;
  const aspect = w / h;
  const hand = touches.at(-1);
  const force = hand
    ? Math.exp(-Math.max(0, t - hand.t) * 1.2) * hand.force
    : 0;
  const x =
    0.038 * c.camera * sin(t * 0.29 + d.g.root) +
    0.061 * d.transformation +
    0.27 * ((hand?.x ?? 0.5) - 0.5) * force;
  const y =
    0.49 +
    0.021 * c.camera * cos(t * 0.26) +
    0.15 * ((hand?.y ?? 0.5) - 0.5) * force;
  const rnd = random(c.seed);
  g.save();
  g.translate(w * 0.5, 0);
  g.scale(h, h);
  g.translate(0, 0.45);
  g.rotate((0.13 * d.response.swirl + 0.037 * d.response.windX) * c.camera);
  const zoom =
    1 + 0.21 * d.response.sustain + 0.18 * Math.abs(d.response.swirl);
  g.scale(zoom, zoom);
  g.translate(0, -0.45);
  const sky = g.createLinearGradient(0, 0, 0, 1);
  sky.addColorStop(0, "#050421");
  sky.addColorStop(0.23, garden ? p[4] : "#51285d");
  sky.addColorStop(y, garden ? p[1] : "#ff8669");
  sky.addColorStop(y + 0.08, p[3]);
  sky.addColorStop(0.81, "#0b081f");
  sky.addColorStop(1, "#060513");
  g.fillStyle = sky;
  g.fillRect(-aspect, -0.5, 2 * aspect, 2);
  const glow = g.createRadialGradient(x, y - 0.12, 0.08, x, y - 0.12, 0.46);
  glow.addColorStop(0, "#fff48da8");
  glow.addColorStop(1, "#ff708000");
  g.fillStyle = glow;
  g.fillRect(-aspect, 0, 2 * aspect, 0.64);
  for (let i = 0; i < 550; i++) {
    const u = (rnd() - 0.5) * aspect,
      v = rnd() * 0.51;
    const r = 0.0005 + 0.0029 * rnd() ** 5;
    g.fillStyle = i % 2 ? "#ffe0aabc" : "#fffa";
    g.fillRect(
      u + 0.027 * sin(t * 0.18 + i),
      v + 0.007 * cos(t * 0.29 + i),
      r,
      r,
    );
  }
  const sun = 0.133 + 0.019 * a.bass + 0.011 * a.kick + 0.024 * d.response.echo;
  const heat = g.createLinearGradient(0, y - 0.24, 0, y + 0.02);
  heat.addColorStop(0, "#fffece");
  heat.addColorStop(1, garden ? "#f085d9" : "#ff7f43");
  g.fillStyle = heat;
  g.save();
  g.beginPath();
  g.arc(x, y - 0.125, sun, 0, 2 * PI);
  g.clip();
  g.fillRect(x - sun, y - 0.34, 2 * sun, 0.214);
  for (let i = 0; i < 15; i++)
    g.fillRect(x - sun, y - 0.127 + i * 0.011, 2 * sun, 0.011 - i * 0.00061);
  g.restore();
  for (let j = 0; j < 5; j++) {
    g.beginPath();
    g.moveTo(-aspect, y + 0.05);
    for (let i = 0; i <= 126; i++) {
      const u = (i / 63 - 1) * aspect;
      const side = Math.min(0.49, Math.abs(u - x * (1 + j * 0.26)));
      g.lineTo(
        u,
        y -
          0.025 +
          0.017 * j -
          side * (0.57 + 0.138 * sin(u * 12 + t * 0.19 + j) + rnd() * 0.157) +
          0.025 * sin(u * 7 + 0.21 * t + j),
      );
    }
    g.lineTo(aspect, y + 0.05);
    g.fillStyle = [
      "#983d7491",
      "#652c68ab",
      "#401f58bf",
      "#21163de6",
      "#17102b",
    ][j];
    g.fill();
  }
  const horizon = y + 0.048;
  // Receding light on the sea
  for (let i = 0; i < 310; i++) {
    const depth = rnd() ** 2,
      u = (rnd() - 0.5) * aspect;
    const pos = horizon + 0.52 * depth + 0.002 * sin(t * 1.4 + i);
    g.fillStyle =
      Math.abs(x - u) < 0.09 + rnd() * 0.08 ? "#ffcd8669" : "#faf2ff40";
    g.fillRect(u, pos, 0.001 + rnd() * 0.058, 0.0007 + 0.0014 * depth);
  }
  for (let i = 0; i < 6; i++) {
    const r = (0.159 + 0.051 * i) * (1 + 0.09 * a.kick + 0.085 * d.surprise);
    g.beginPath();
    g.ellipse(
      x,
      y - 0.075,
      r,
      r * (1 + 0.14 * sin(t * 0.22 + i)),
      0.46 * sin(t * 0.23 + i),
      0,
      2 * PI,
    );
    g.lineWidth = 0.0009 + 0.00068 * a.treble;
    g.strokeStyle = i % 2 ? p[1] + "9f" : "#ffe7b669";
    g.stroke();
  }
  const time = t * 0.34;
  for (let k = 14; k >= 0; k--) {
    const dist = k + 1 - (time % 1),
      z = 2.45 / (dist + 2);
    const id = k + 1 + Math.floor(time);
    const randomIsland = random(c.seed + id * 71);
    const dir = id % 2 === 0 ? 1 : -1;
    const u =
      x +
      (dir * (0.66 + randomIsland() * 0.44) + 0.18 * sin(t * 0.31 + id)) * z;
    const v =
      horizon +
      z *
        ((garden ? -0.44 : -0.035) +
          0.21 * sin(0.49 * t + id) +
          0.1 * d.gravity);
    if (Math.abs(u) - 0.4 * z > aspect * 0.5) continue;
    g.save();
    g.globalAlpha = clamp((15 - dist) * 0.45) * clamp(dist * 1.7);
    g.translate(u, v);
    g.scale(z, z);
    const col = dir < 0 ? p[0] : p[3];
    const shard = g.createLinearGradient(-0.35, 0, 0.35, 0);
    shard.addColorStop(0, "#150e31");
    shard.addColorStop(0.55, col);
    shard.addColorStop(1, "#201132");
    for (let i = 0; i < 9; i++) {
      const left = randomIsland() * 0.49 - 0.25,
        high = 0.08 + randomIsland() * 0.48 * (0.56 + d.bloom);
      const r = 0.014 + randomIsland() * 0.03;
      g.fillStyle = shard;
      g.fillRect(left, -high, r * 2, high + 0.01);
      g.fillStyle = "#ffd99aac";
      g.fillRect(left, -high, r * 0.24, high);
      g.beginPath();
      g.moveTo(left, -high);
      g.lineTo(left + r, -high - 0.09);
      g.lineTo(left + 2 * r, -high);
      g.fill();
    }
    g.beginPath();
    g.moveTo(-0.34, 0);
    for (let j = 0; j <= 12; j++) {
      const u = j / 6 - 1;
      g.lineTo(0.34 * u, (1 - u * u) * (0.126 + randomIsland() * 0.22));
    }
    g.fillStyle = shard;
    g.fill();
    g.fillStyle = "#28152c";
    g.beginPath();
    g.ellipse(0, 0, 0.34, 0.044, 0, 0, 2 * PI);
    g.fill();
    g.strokeStyle = p[1];
    g.lineWidth = 0.008;
    g.stroke();
    const arc = g.createLinearGradient(-0.24, 0, 0.24, 0);
    arc.addColorStop(0, col);
    arc.addColorStop(0.5, "#ffeab5");
    arc.addColorStop(1, p[2]);
    g.strokeStyle = arc;
    g.lineWidth = 0.039;
    g.beginPath();
    g.arc(0, 0, 0.23 + 0.035 * a.kick, PI, 2 * PI);
    g.stroke();
    g.restore();
  }
  if (!garden)
    for (let i = 42; i >= 0; i--) {
      const v = (i + 1 - (time % 1)) / 43,
        scale = pow(v, 2.15),
        u =
          x +
          scale * (0.18 * sin(v * 7 + time * 0.54) + 0.14 * d.transformation);
      g.fillStyle = (i + Math.floor(time)) % 2 ? p[1] : p[2];
      g.fillRect(
        u - scale * 0.18,
        horizon + scale * 0.52,
        scale * 0.36,
        0.001 + 0.009 * scale,
      );
    }
  for (let i = 0; i < 55 * budget; i++) {
    const z = 1 / (((((i / 55 - t * 0.066) % 1) + 1) % 1) + 0.079);
    g.fillStyle = "#fff8d287";
    g.fillRect(
      x + z * (rnd() - 0.5) * 0.53,
      y + z * (rnd() - 0.5) * 0.59,
      0.0017 * z,
      0.0017 * z,
    );
  }
  g.restore();
}
