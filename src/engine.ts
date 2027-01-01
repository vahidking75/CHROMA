import { geometry } from "./worlds/geometry";
import { Director, type Direction } from "./director";
import { Gestures, type Mark } from "./gestures";
import { Journey } from "./journey";
import { micro } from "./worlds/micro";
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
import { painting as paint } from "./worlds/painter";
import { dance } from "./worlds/stage";
import type { Music } from "./audio";
export const scenePalettes = [0, 9, 1, 2, 6, 9, 6, 7];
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
  geometry,
  micro,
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
  director = new Director();
  direction?: Direction;
  journey = new Journey();
  gestures = new Gestures();
  idle = 0;
  clock = 0;
  sampled = 0;
  identity = "";
  epoch = 0;
  cycle?: () => void;
  reset() {
    this.touches = [];
    this.active.clear();
    this.gestures.clear();
    this.scene = -1;
    this.idle = 0;
    this.time = 0;
    this.force = true;
    this.sampled = this.music.el.currentTime;
  }
  apply(m: Mark, c: Config) {
    if (m.scene !== c.scene) return;
    const r = this.music.report;
    const sample = r ? Math.floor(m.at * r.fps) : 0;
    const beat = r?.grid[r.beats[sample]];
    this.gestures.apply(
      { ...m, at: m.at + this.idle },
      c,
      beat ? Math.exp(-Math.max(0, m.at - beat.time) * 9) : 0,
      r?.voice[sample] ?? 0,
    );
    if (m.kind === "end") {
      this.active.delete(m.id);
      return;
    }
    const point = { ...m, t: this.time };
    this.active.set(m.id, point);
    this.touches.push(point);
    this.touches = this.touches.slice(-28);
    this.force = true;
  }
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
    if (this.journey.mode === "replay" || (!this.config.touch && down)) return;
    const c = this.config;
    const m: Mark = {
      id,
      x: (x - 0.5 - c.x) / c.zoom + 0.5,
      y: (y - 0.5 - c.y) / c.zoom + 0.5,
      force: c.touch,
      at: this.music.el.currentTime,
      kind: !down ? "end" : this.active.has(id) ? "move" : "start",
      scene: c.scene,
    };
    if (!down && !this.active.has(id)) return;
    if (!this.journey.capture(m)) return;
    this.apply(m, c);
  }
  render = (now: number) => {
    this.frame = requestAnimationFrame(this.render);
    if (document.hidden) return;
    const elTime = this.music.el.currentTime,
      paused = this.music.el.paused;
    const playback = this.journey.tick(elTime, this.config);
    const c = playback.c;
    if (
      this.clock > elTime + 0.32 ||
      Math.abs(elTime - this.clock) > 2.5 ||
      this.epoch !== this.music.job
    ) {
      if (
        this.clock > this.music.el.duration - 0.9 &&
        elTime < 0.7 &&
        c.discovery &&
        this.journey.mode === "free"
      )
        this.cycle?.();
      this.epoch = this.music.job;
      this.reset();
    }
    const advance = elTime - this.clock;
    this.clock = elTime;
    const identity = [c.scene, c.style, c.seed].join("/");
    if (this.identity !== identity) {
      this.identity = identity;
      this.reset();
    }
    if (advance && paused) this.force = true;
    // A static paused frame avoids background GPU load on software renderers.
    if (
      !this.force &&
      paused &&
      this.last &&
      !this.active.size &&
      !this.touches.length &&
      !this.gestures.encounters.length &&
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
      !playback.marks.length &&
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
      (c.scene < 2 || c.scene === 6) &&
      this.gl &&
      (this.gl.domElement.width !== w || this.gl.domElement.height !== h)
    )
      this.gl.setSize(w, h, false);
    const a = this.music.read(c, dt);
    const auto = c.auto && !paused;
    if (
      paused &&
      (this.active.size ||
        this.touches.length ||
        this.gestures.encounters.length)
    )
      this.idle += dt;
    const at = elTime + this.idle;
    const step = paused ? dt : clamp(elTime - this.sampled, 0, 0.24);
    this.sampled = elTime;
    const d = (this.direction = this.director.at(
      this.music.report,
      c,
      elTime,
      a,
      this.gestures.encounters,
    ));
    const speed =
      (auto ? 0.54 + 0.65 * d.drive + 0.19 * d.closeness : c.speed) *
      d.g.pace *
      (c.safe ? 0.65 : 1);
    d.journey += this.idle * 0.52 * (c.reduced ? 0.18 : 1);
    d.motion += this.idle * 0.52 * c.evolution * (c.reduced ? 0.18 : 1);
    const change = d.journey - this.time;
    if (Math.abs(change) > 0.75) {
      this.touches = [];
      this.active.clear();
    }
    this.time = d.journey;
    for (const mark of playback.marks) this.apply(mark, c);
    this.gestures.update(step, at, c, this.active);
    d.encounters = this.gestures.encounters;
    this.touches = this.touches.filter(
      (m) => this.time - m.t < 5 && this.time >= m.t,
    );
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
    config.density = clamp(config.density * d.g.density, 0.18, 2);
    config.camera *= c.safe ? 0.48 : 1;
    config.intensity *= d.light;
    ctx.globalAlpha = clamp(
      (c.safe ? 0.68 : 1) * (c.scene === 0 ? 1 : config.intensity),
      0.12,
      1,
    );

    const colors = palettes[c.palette].slice(1);
    // Move within the chosen palette, preserving manual color choices.
    const mixed = colors.map((hex, i) => {
      const to = c.nature
        ? palettes[[0, 7, 9, 8, 3, 5, 0, 2, 6][c.nature]][i + 1]
        : colors[(i + 2) % 5];
      const f = c.nature
        ? clamp(0.49 + d.pigment * 0.26)
        : (0.28 * a.colorShift +
            0.16 * a.arc +
            0.14 * d.pigment * Math.min(1, d.time / 5)) *
          (c.safe ? 0.5 : 1);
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
      d,
      dt: step * speed * (c.reduced ? 0.15 : 1) * (paused ? 0.22 : 1),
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
