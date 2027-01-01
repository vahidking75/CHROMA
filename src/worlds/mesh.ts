import { Vector3 as V, Quaternion, Euler } from "three";
export { V };
export const rot = (x = 0, y = 0, z = 0) =>
  new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"));
export const at = (p: V, q: Quaternion, x: number, y: number, z = 0) =>
  new V(x, y, z).applyQuaternion(q).add(p);
const up = new V(0, 1, 0);
const { PI, sin, cos, sqrt, min, max, ceil, floor } = Math;
// A small depth-buffered triangle renderer for the puppet stage. The camera
// looks down -Z. Project once per ring vertex, shade each fabric facet in
// camera space and composite the silhouettes over the cached tilework.
export class MeshStage {
  canvas = document.createElement("canvas");
  ctx = this.canvas.getContext("2d")!;
  pixels!: ImageData;
  depth!: Float32Array;
  w = 0;
  h = 0;
  unit = 0;
  ground = 0;
  center = 0;
  rings = new Float32Array(80 * 3);
  detail = 1;
  begin(
    w: number,
    h: number,
    unit: number,
    ground: number,
    center: number,
    detail: number,
  ) {
    this.unit = unit;
    this.ground = ground;
    this.center = center;
    this.detail = detail;
    if (w !== this.w || h !== this.h) {
      this.canvas.width = this.w = w;
      this.canvas.height = this.h = h;
      this.pixels = this.ctx.createImageData(w, h);
      this.depth = new Float32Array(w * h);
    } else this.pixels.data.fill(0);
    this.depth.fill(-100000);
  }
  project(p: V) {
    const k = (this.unit * 6) / (6 - p.z);
    return [
      this.center + p.x * k,
      this.ground - 1.04 * this.unit + (1.04 - p.y) * k,
    ];
  }
  triangle(A: number, B: number, C: number, col: number) {
    const p = this.rings;
    const x = p[A],
      y = p[A + 1],
      z = p[A + 2],
      bx = p[B] - x,
      by = p[B + 1] - y,
      bz = p[B + 2] - z,
      cx = p[C] - x,
      cy = p[C + 1] - y,
      cz = p[C + 2] - z;
    let nz = bx * cy - by * cx;
    if (nz <= 0.00001) return;
    const nx = by * cz - bz * cy,
      ny = bz * cx - bx * cz;
    const inv = 1 / sqrt(nx * nx + ny * ny + nz * nz);
    const diffuse = max(0, (-nx * 0.45 - ny * 0.71 + nz * 0.54) * inv);
    const rim = max(0, (nx * 0.88 - ny * 0.45 - nz * 0.26) * inv);
    const gloss = max(0, (nz * 0.915 - ny * 0.34 - nx * 0.2) * inv) ** 23;
    const bright = 0.52 + 0.57 * diffuse;
    const edge = (col === 0xffcc69 ? 105 : 18) * gloss + rim * 117;
    const r = (col >> 16) * bright + edge,
      g = ((col >> 8) & 255) * bright + edge * 0.78,
      b = (col & 255) * (bright + 0.07) + edge * 0.54 + 3;
    const w = this.w,
      data = this.pixels.data,
      depth = this.depth;
    const low = max(0, ceil(y + min(0, by, cy))),
      high = min(this.h - 1, floor(y + max(0, by, cy)));
    const left = max(0, ceil(x + min(0, bx, cx))),
      right = min(w - 1, floor(x + max(0, bx, cx)));
    const dx = nx / nz,
      dy = ny / nz;
    for (let j = low; j <= high; j++) {
      let u = (left - x) * cy - (j - y) * cx,
        v = (j - y) * bx - (left - x) * by;
      let index = j * w + left,
        Z = z - (j - y) * dy - (left - x) * dx;
      for (let i = left; i <= right; i++, u += cy, v -= by, index++, Z -= dx) {
        if (u < -0.001 || v < -0.001 || u + v > nz + 0.001 || Z <= depth[index])
          continue;
        depth[index] = Z;
        const k = index * 4;
        data[k] = r;
        data[k + 1] = g;
        data[k + 2] = b;
        data[k + 3] = 255;
      }
    }
  }
  // Each cross section is [height, width, depth, pigment, fold amplitude,
  // lateral displacement, depth displacement]. Adjacent rings share vertices.
  loft(
    p: V,
    q: Quaternion,
    sections: number[][],
    n = 12,
    twist = 0,
    pleats = 0,
  ) {
    const X = new V(1, 0, 0).applyQuaternion(q),
      Y = new V(0, 1, 0).applyQuaternion(q),
      Z = new V(0, 0, 1).applyQuaternion(q);
    const buf = this.rings,
      unit = this.unit;
    let current = 0;
    for (let j = 0; j < sections.length; j++) {
      const [h, w, d, color, amp = 0, sx = 0, sz = 0] = sections[j],
        last = current;
      current = current ? 0 : n * 3;
      const rx = p.x + Y.x * h + X.x * sx + Z.x * sz,
        ry = p.y + Y.y * h + X.y * sx + Z.y * sz,
        rz = p.z + Y.z * h + X.z * sx + Z.z * sz;
      for (let i = 0; i < n; i++) {
        const u = (i * 2 * PI) / n;
        const fold = 1 + amp * sin(pleats * u + twist + 1.31 * h);
        const x = sin(u) * w * fold,
          z = cos(u) * d * fold;
        const depth = rz + x * X.z + z * Z.z,
          k = (unit * 6) / (6 - depth);
        const idx = current + i * 3;
        buf[idx] = this.center + (rx + x * X.x + z * Z.x) * k;
        buf[idx + 1] =
          this.ground - unit * 1.04 + (1.04 - ry - x * X.y - z * Z.y) * k;
        buf[idx + 2] = depth * unit;
      }
      if (j > 0)
        for (let i = 0; i < n; i++) {
          const a = i * 3,
            b = ((i + 1) % n) * 3;
          this.triangle(last + a, current + a, last + b, color);
          this.triangle(last + b, current + a, current + b, color);
        }
    }
  }
  oval(
    p: V,
    q: Quaternion,
    x: number,
    y: number,
    z: number,
    col: number,
    n = 10,
  ) {
    this.loft(
      p,
      q,
      [
        [-y, 0, 0, col],
        [-0.71 * y, 0.71 * x, 0.71 * z, col],
        [0, x, z, col],
        [0.71 * y, 0.71 * x, 0.71 * z, col],
        [y, 0, 0, col],
      ],
      n,
    );
  }
  segment(a: V, b: V, r: number, s: number, col: number, n = 9) {
    const v = b.clone().sub(a),
      length = v.length();
    const q = new Quaternion().setFromUnitVectors(up, v.normalize());
    this.loft(
      a,
      q,
      [
        [0, 0, 0, col],
        [0.003, r, r, col],
        [length - 0.003, s, s, col],
        [length, 0, 0, col],
      ],
      n,
    );
  }
  finish(g: CanvasRenderingContext2D) {
    this.ctx.putImageData(this.pixels, 0, 0);
    g.drawImage(this.canvas, 0, 0);
  }
}
