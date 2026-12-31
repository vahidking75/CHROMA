import { WebGLRenderer } from "three";
import {
  clamp,
  palettes,
  type Config,
  type World,
  type Touch,
  type Frame,
} from "./model";
import { liquid } from "./worlds/gpu";
import { dream } from "./worlds/dream";
import { forest, organism, silkFallback } from "./worlds/organic";
import { dance, paint } from "./worlds/stage";
import type { Music } from "./audio";
export const scenePalettes = [0, 2, 1, 2, 0, 1];
function horizon({ ctx: g, w, h, p, t, a, touches }: Frame) {
  const x = w * (0.5 + 0.16 * Math.sin(t * 0.21)),
    y = 0.46 * h;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#090323");
  sky.addColorStop(0.5, p[2]);
  sky.addColorStop(0.54, p[3]);
  sky.addColorStop(1, "#070422");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = p[1];
  g.beginPath();
  g.arc(x, y * 0.75, h * 0.12, 0, 2 * Math.PI);
  g.fill();
  for (let i = 0; i < 50; i++) {
    const z = ((i + t * 3) % 50) / 50;
    g.strokeStyle = p[4];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(w * (i / 14 - 1), h);
    g.stroke();
    g.fillStyle = p[0] + "9a";
    g.fillRect(0, y + z ** 3 * 0.54 * h, w, 1);
    if (i < 9) {
      g.beginPath();
      g.ellipse(
        x,
        y,
        h * (0.15 + 0.036 * i + 0.04 * a.bass),
        h * (0.22 + 0.036 * i),
        t * 0.31,
        0,
        2 * Math.PI,
      );
      g.stroke();
    }
  }
  for (const m of touches) {
    g.beginPath();
    g.arc(w * m.x, h * m.y, (t - m.t) * 50, 0, 2 * Math.PI);
    g.stroke();
  }
}
export const creators: ((gl?: WebGLRenderer) => World)[] = [
  (gl) => (gl ? liquid(gl) : { draw: silkFallback }),
  (gl) => (gl ? dream(gl) : { draw: horizon }),
  forest,
  organism,
  paint,
  dance,
];
export function graphics() {
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
    });
    if (context) return new WebGLRenderer({ canvas, context });
  } catch {
    /* Fall back to CPU rendering. */
  }
}
export class Studio {
  gl = graphics();
  ctx: CanvasRenderingContext2D;
  world?: World;
  scene = -1;
  time = 0;
  frame = 0;
  last = 0;
  budget = 1;
  fps = 0;
  locked = false;
  touches: Touch[] = [];
  active = new Map<number, Touch>();
  frames = 0;
  baseline = 0;
  force = false;
  quality = "";
  prevW = 0;
  prevH = 0;
  constructor(
    public canvas: HTMLCanvasElement,
    public music: Music,
    public config: Config,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.gl?.domElement.addEventListener("webglcontextlost", () => {
      this.gl = undefined;
      this.scene = -1;
    });
    this.frame = requestAnimationFrame(this.render);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.world?.dispose?.();
    this.gl?.dispose();
  }
  pointer(id: number, x: number, y: number, down: boolean) {
    if (!down) {
      this.active.delete(id);
      return;
    }
    const c = this.config;
    const m = {
      id,
      x: (x - 0.5 - c.x) / c.zoom + 0.5,
      y: (y - 0.5 - c.y) / c.zoom + 0.5,
      t: this.time,
      force: c.touch,
    };
    this.active.set(id, m);
    this.touches.push(m);
    this.touches = this.touches.slice(-28);
  }
  render = (now: number) => {
    this.frame = requestAnimationFrame(this.render);
    if (document.hidden) return;
    const c = this.config,
      paused = this.music.el.paused;
    // A static paused frame avoids background GPU load on software renderers.
    if (
      !this.force &&
      paused &&
      this.last &&
      !this.active.size &&
      !this.touches.length &&
      !this.locked &&
      this.canvas.clientWidth === this.prevW &&
      this.canvas.clientHeight === this.prevH
    )
      return;
    this.prevW = this.canvas.clientWidth;
    this.prevH = this.canvas.clientHeight;
    if (
      !this.locked &&
      !this.force &&
      !this.active.size &&
      this.last &&
      now - this.last <
        (paused ? (c.reduced ? 500 : 39) : this.budget < 0.66 ? 31 : 14)
    )
      return;
    this.force = false;
    let dt = clamp((now - this.last) / 1000, 0.001, 0.1);
    if (!this.last) dt = 0.016;
    if (now - this.last > 900) {
      this.frames = 0;
      this.baseline = now;
    }
    this.last = now;
    if (c.scene !== this.scene || this.quality !== c.quality) {
      if (c.scene !== this.scene) {
        this.world?.dispose?.();
        this.world = creators[c.scene](this.gl);
        this.scene = c.scene;
        this.time = 0;
        this.touches = [];
        this.active.clear();
      }
      this.quality = c.quality;
      this.budget = 1;
      this.baseline = now;
      this.frames = 0;
    }
    this.frames++;
    if (now - this.baseline > 1200) {
      this.fps = Math.round((this.frames * 1000) / (now - this.baseline));
      this.frames = 0;
      this.baseline = now;
      if (!this.locked && c.quality === "Adaptive" && !paused) {
        if (this.fps < 27) this.budget = Math.max(0.45, this.budget - 0.18);
        else if (this.fps > 49) this.budget = Math.min(1, this.budget + 0.08);
      }
    }
    const budget =
      (
        { Low: 0.48, Medium: 0.74, High: 1, Ultra: 1.4 } as Record<
          string,
          number
        >
      )[c.quality] ?? this.budget;
    const el = this.canvas;
    if (!this.locked) {
      const W = el.clientWidth || 1,
        H = el.clientHeight || 1;
      const scale =
        Math.min(Math.max(1, devicePixelRatio), Math.sqrt(2200000 / (W * H))) *
        budget;
      const w = Math.max(2, 2 * Math.round((W * scale) / 2)),
        h = Math.max(2, 2 * Math.round((H * scale) / 2));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
    }
    const w = el.width,
      h = el.height;
    if (
      c.scene < 2 &&
      this.gl &&
      (this.gl.domElement.width !== w || this.gl.domElement.height !== h)
    )
      this.gl.setSize(w, h, false);
    const a = this.music.read(c, dt);
    const auto = c.auto && !paused;
    const speed =
      (auto ? 0.64 + 0.67 * a.movement + 0.32 * a.euphoria : c.speed) *
      (c.safe ? 0.65 : 1);
    this.time +=
      dt *
      speed *
      (this.active.size || this.touches.length ? 1 : paused ? 0.14 : 1) *
      (c.reduced ? 0.15 : 1);
    this.touches = this.touches.filter((m) => this.time - m.t < 5);
    this.active.forEach((m) => {
      m.t = this.time;
      if (!this.touches.includes(m)) this.touches.push(m);
    });
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "#040409";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w * (0.5 + c.x), h * (0.5 + c.y));
    ctx.scale(c.zoom, c.zoom);
    ctx.translate(-w / 2, -h / 2);
    const config = {
      ...c,
      speed,
      intensity: auto
        ? 0.76 + 0.4 * a.intensity + 0.21 * a.euphoria
        : c.intensity,
      complexity: auto
        ? 0.9 + 0.45 * (this.music.report?.brightness ?? 0.2)
        : c.complexity,
      density: auto
        ? 0.82 + 0.4 * (this.music.report?.fullness ?? 0.5)
        : c.density,
      camera: c.reduced ? 0 : c.camera,
    };
    ctx.globalAlpha = clamp(
      (c.safe ? 0.68 : 1) * (c.scene === 0 ? 1 : config.intensity),
      0.12,
      1,
    );

    const colors = palettes[c.palette].slice(1);
    // Move within the chosen palette, preserving manual color choices.
    const mixed = colors.map((hex, i) => {
      const to = colors[(i + 2) % 5];
      const f = (0.36 * a.colorShift + 0.18 * a.arc) * (c.safe ? 0.5 : 1);
      const channels = [1, 3, 5].map((j) =>
        Math.round(
          parseInt(hex.slice(j, j + 2), 16) * (1 - f) +
            parseInt(to.slice(j, j + 2), 16) * f,
        ),
      );
      return (
        "#" + channels.map((v) => v.toString(16).padStart(2, "0")).join("")
      );
    });
    this.world!.draw({
      w,
      h,
      ctx,
      t: this.time,
      dt: dt * speed * (c.reduced ? 0.15 : 1) * (paused ? 0.22 : 1),
      a,
      c: config,
      p: mixed,
      touches: this.touches,
      budget: Math.min(1, budget),
    });
    ctx.restore();
    if (!el.dataset.ready) el.dataset.ready = "true";
    if (c.scene !== 0 && config.intensity > 1 && !c.safe) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (config.intensity - 1) * 0.65;
      ctx.drawImage(el, 0, 0);
      ctx.restore();
    }
  };
}
