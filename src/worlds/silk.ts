import { clamp, random, type World } from "../model";
import { pearls } from "./pigment";
const { sin, cos, exp, PI } = Math;
// On software WebGL a full-screen noise shader can take over 100 ms.
// Evaluate the flow on a lattice and sample a high-frequency fibre profile
// inside each patch. Work per pixel is independent of the number of fingers.
export function silk(): World {
  const layer = document.createElement("canvas"),
    ink = layer.getContext("2d", { alpha: false })!;
  const lut = new Float32Array(4096),
    marble = new Float32Array(4096),
    glitter = new Uint8Array(8192);
  const ramp = new Float32Array(1536);
  const rng = random(1927);
  for (let i = 0; i < glitter.length; i++) glitter[i] = rng() * 8;
  for (let i = 0; i < 4096; i++) {
    const a = (i - 2048) / 600;
    const phase = (i * 2 * PI) / 4096;
    marble[i] =
      clamp(0.45 + 1.7 * cos(phase) + 0.32 * cos(4 * phase)) * 0.83 +
      0.16 * (0.5 + 0.5 * sin(16 * phase)) ** 8;
    const fold = sin(a * 3.3 + sin(a * 6) * 0.69);
    const filaments =
      (0.5 + 0.5 * cos(105 * a + sin(32 * a) * 1.8 + 2.2 * fold)) ** 7;
    const threads = (0.5 + 0.5 * sin(249 * a + 3.4 * fold)) ** 5;
    const sheen = 0.42 + 0.8 * (0.5 + 0.5 * cos(13 * a + 2 * fold)) ** 4;
    lut[i] =
      exp(-a * a * 0.71) *
      (0.045 +
        sheen * (0.12 + 0.36 * filaments + 0.31 * threads + 0.24 * rng() ** 4) +
        1.06 / (1 + Math.abs(sin(5.7 * a + 1.9 * fold)) * 21) +
        1.1 * exp(-230 * (a - 0.11) ** 2));
  }
  const stride = 8;
  let row = new Float32Array(0),
    field = new Float32Array(0),
    pixels: ImageData;
  const motes = Array.from({ length: 900 }, () => [rng(), rng(), rng() ** 5]);
  return {
    draw(frame) {
      const { ctx: g, w, h, p, t, c, a, d, touches } = frame;
      const scale = Math.min(1, Math.sqrt(460000 / (w * h)));
      const W = Math.ceil(w * scale),
        H = Math.ceil(h * scale),
        cols = Math.ceil(W / stride) + 1,
        rows = Math.ceil(H / stride) + 1;
      if (!pixels || W !== layer.width || H !== layer.height) {
        layer.width = W;
        layer.height = H;
        pixels = ink.createImageData(W, H);
        field = new Float32Array(cols * rows * 4);
        row = new Float32Array(cols * 4);
      }
      const rgb = p.map((v) =>
        [1, 3, 5].map((k) => parseInt(v.slice(k, k + 2), 16)),
      );
      for (let i = 0; i < 512; i++) {
        const u = (i * 3.995) / 512,
          j = u | 0,
          f = u - j;
        for (let k = 0; k < 3; k++)
          ramp[i * 3 + k] =
            255 * ((rgb[j][k] * (1 - f) + rgb[j + 1][k] * f) / 255) ** 1.55;
      }
      const s = (c.seed - 42) * 0.192,
        phase = t * 0.31 + s,
        aspect = clamp(w / h, 0.66, 1.86);
      const cx = 0.09 + 0.18 * cos(0.63 * phase),
        cy = 0.08 * sin(0.92 * phase);
      const thickness =
        1 /
        (1 +
          0.21 * a.kick +
          0.12 * a.energy +
          0.19 * d.response.echo +
          0.24 * d.response.sustain);
      const recent = touches
        .slice(-5)
        .map((m) => ({
          x: m.x,
          y: m.y,
          force: m.force * Math.exp(-(t - m.t) * 1.35) * 0.54,
        }));
      const { ring, swirl, windX, windY } = d.response;
      const angle = 0.16 + 0.26 * d.transformation + 0.13 * sin(phase * 0.51),
        sx = sin(angle),
        sy = cos(angle);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const u = (i * stride) / W,
            v = (j * stride) / H;
          let x = (u - 0.5) * aspect,
            y = v - 0.436 + (d.focusY - 0.44) * 0.14;
          for (const m of recent) {
            const dx = (u - m.x) * aspect,
              dy = v - m.y,
              L = dx * dx + dy * dy;
            const force = m.force / (1 + L * 38 + L * L * 2400);
            x -= dy * force;
            y += dx * force;
          }
          if (ring) {
            const vx = (u - ring.x) * aspect,
              vy = v - ring.y;
            const phase = swirl * 3.5 * exp(-(vx * vx + vy * vy) * 8);
            const sn = sin(phase),
              cs = cos(phase) - 1;
            x += vx * cs - vy * sn;
            y += vy * cs + vx * sn;
          }
          x -= 0.055 * windX;
          y -= 0.035 * windY;
          const dx = x - cx,
            dy = y - cy;
          const twist =
            (1.13 + 0.7 * d.surprise) * exp(-10 * (dx * dx + dy * dy));
          x = cx + dx * cos(twist) - dy * sin(twist);
          y = cy + dy * cos(twist) + dx * sin(twist);
          const xx = x * sy - y * sx,
            yy = x * sx + y * sy;
          x =
            xx +
            0.08 * cos(yy * 8 + phase) +
            0.035 * sin(yy * 17 - phase * 0.53);
          y =
            yy +
            0.106 * sin(4.9 * x + phase * 0.6) +
            0.076 * cos(9.7 * x - phase) +
            0.029 * sin(16 * x + yy * 6 + phase * 1.2);
          x += 0.033 * sin(y * 19 - 0.76 * phase);
          const k = 4 * (j * cols + i);
          const valley = 0.5 + 0.5 * sin(x * 6.7 - 1.21 * phase + sin(y * 7.8));
          const first =
            (y +
              0.052 * sin(x * 7 - phase * 0.62) +
              0.049 * cos(x * 11.4 + 2 * y + phase)) *
            (7.2 + valley * 5.7) *
            thickness;
          const second =
            (y +
              0.087 * cos(x * 5.7 + phase * 0.83) -
              0.055 * sin(y * 8.1 + x * 3.1 + phase)) *
            (9 + 4.4 * cos(x * 7 + phase * 0.49)) *
            thickness;
          if (c.style) {
            const layer = Math.hypot(x * 0.79, y * 1.46) * thickness;
            field[k] =
              (layer * 21 +
                sin(y * 9 + phase) * 1.81 +
                0.45 * sin(x * 11 - phase) +
                0.27 * phase) *
              4096;
            field[k + 1] = y * 519 + x * 438;
            field[k + 2] = 256 + 180 * cos(layer * 12 + phase);
            field[k + 3] = 1;
            continue;
          }
          field[k] = first * 600 + 2048;
          field[k + 1] = second * 600 + 2048;
          field[k + 2] =
            256 +
            164 * sin(4.65 * x + 1.42 * first - 0.44 * phase) +
            74 * cos(12.6 * x + phase + second);
          field[k + 3] =
            (0.7 + 0.75 * valley + 0.36 * cos(y * 24 + phase + 4 * x)) *
            (1 - clamp((Math.abs(v - 0.44) - 0.19) * 3.4));
        }
      const out = pixels.data;
      const gain = c.intensity * (0.82 + 0.17 * d.bloom);

      for (let j = 0; j < H; j++) {
        const off = (j >> 3) * cols * 4,
          f = (j & 7) / 8;
        for (let i = 0; i < row.length; i++)
          row[i] = field[off + i] * (1 - f) + field[off + row.length + i] * f;
        for (let i = 0, k = 0; i < W; i += stride, k += 4) {
          let u = row[k],
            v = row[k + 1],
            hue = row[k + 2],
            amp = row[k + 3];
          const du = (row[k + 4] - u) / 8,
            dv = (row[k + 5] - v) / 8,
            dh = (row[k + 6] - hue) / 8,
            da = (row[k + 7] - amp) / 8;
          const end = Math.min(i + 8, W);
          for (
            let x = i;
            x < end;
            x++, u += du, v += dv, hue += dh, amp += da
          ) {
            const pos = x + j * W,
              r = pos * 4;
            const n = glitter[pos & 8191];
            if (c.style) {
              const wash = marble[(u | 0) & 4095];
              const L = (hue | 0) * 3;
              const pigment = (0.9 - 0.58 * wash) * gain;
              out[r] = n + (234 * wash + ramp[L] * pigment * 0.57) * gain;
              out[r + 1] =
                n + (221 * wash + ramp[L + 1] * pigment * 0.57) * gain;
              out[r + 2] =
                n + (190 * wash + ramp[L + 2] * pigment * 0.57) * gain;
              out[r + 3] = 255;
              continue;
            }
            const U = u | 0,
              V = v | 0;
            const m =
              U >= 0 && U < 4095
                ? (lut[U] + (u - U) * (lut[U + 1] - lut[U])) * amp * gain
                : 0;
            const b =
              V >= 0 && V < 4095
                ? (lut[V] + (v - V) * (lut[V + 1] - lut[V])) * 0.66 * amp * gain
                : 0;
            const L = (hue | 0) * 3,
              B = ((510 - hue) | 0) * 3;
            const glow = Math.max(0, m + b - 1.32) * 64;
            out[r] = n + ramp[L] * m + ramp[B] * b + glow;
            out[r + 1] =
              n * 0.77 + ramp[L + 1] * m + ramp[B + 1] * b + glow * 0.78;
            out[r + 2] =
              n + 4 + ramp[L + 2] * m + ramp[B + 2] * b + glow * 0.83;
            out[r + 3] = 255;
          }
        }
      }
      ink.putImageData(pixels, 0, 0);
      g.drawImage(layer, 0, 0, w, h);
      g.fillStyle = "#fff1db99";
      for (const [u, v, l] of motes) {
        const x = u + 0.022 * sin(phase + v * 17),
          y = v + 0.045 * cos(u * 9 + t * 0.24);
        const r = (0.36 + 1.46 * l) * clamp(1 - Math.abs(v - 0.44) * 1.9);
        g.fillRect(x * w, y * h, r, r);
      }
      pearls(frame);
    },
  };
}
