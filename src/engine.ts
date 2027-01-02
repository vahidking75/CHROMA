import { nacre, brass } from "./worlds/glass";
import { cobalt, orchard } from "./worlds/nocturnes";
import { Sections } from "./sections";
import { tidal, corona, vault } from "./worlds/fields";
import { choir, kites, shoal } from "./worlds/swarm";
import { landscape } from "./worlds/landscape";
import { vista } from "./worlds/vista";
import { MediaClock, presentationTime, accentScale } from "./pulse";
import { silk } from "./worlds/silk";
import { pavilion } from "./worlds/pavilion";
import { geometry } from "./worlds/geometry";
import { Director, type Direction } from "./director";
import { Pacing } from "./pacing";
import { contextAt, Gestures, type Mark } from "./gestures";
import { Journey } from "./journey";
import { micro } from "./worlds/micro";
import { WebGLRenderer } from "three";
import { clamp, palettes, type Config, type World, type Touch } from "./model";
import { liquid } from "./worlds/gpu";
import { dream } from "./worlds/dream";
import { forest, organism } from "./worlds/organic";
import { painting as paint } from "./worlds/painter";
import { dance } from "./worlds/stage";
import type { Music } from "./audio";
import { living } from "./worlds/living";
export const scenePalettes = [
  0, 9, 1, 2, 6, 9, 6, 7, 9, 11, 1, 12, 10, 11, 6, 2,
];
const original: ((gl?: WebGLRenderer) => World)[] = [
  (gl) => (gl ? liquid(gl) : silk()),
  (gl) => (gl ? dream(gl) : { draw: vista }),
  forest,
  organism,
  paint,
  dance,
  geometry,
  micro,
  pavilion,
];
const additional = [
  tidal,
  landscape,
  choir,
  corona,
  landscape,
  kites,
  vault,
  shoal,
];
export const creators = original
  .map((create, i) => (gl?: WebGLRenderer): World => {
    let world: World | undefined;
    return {
      get backend() {
        return world?.backend;
      },
      draw(frame) {
        if (frame.c.style === 2 && i < 8) return additional[i](frame);
        if (frame.c.style === 3 && i !== 8) {
          if (i === 0) return nacre(frame);
          if (i === 2) return orchard(frame);
          world ??= i === 4 ? cobalt() : brass(gl);
        }
        world ??= create(gl);
        world.draw(frame);
      },
      dispose() {
        world?.dispose?.();
      },
    };
  })
  .concat(living);
export function graphics() {
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
    });
    if (context) return new WebGLRenderer({ canvas, context });
  } catch {
    /* Fall back to CPU rendering. */
  }
}
export class Studio {
  gl = graphics();
  software = (() => {
    const context = this.gl?.getContext();
    const debug = context?.getExtension("WEBGL_debug_renderer_info");
    return (
      !context ||
      (!!debug &&
        /swiftshader|llvmpipe|software|softpipe/i.test(
          context.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        ))
    );
  })();
  softwarePath = false;
  private lost = false;
  director = new Director();
  direction?: Direction;
  journey = new Journey();
  gestures = new Gestures();
  idle = 0;
  clock = 0;
  playhead = new MediaClock();
  sampled = 0;
  identity = "";
  epoch = 0;
  sections = new Sections();
  changeStyle?: (style: number) => void;
  cycle?: () => void;
  contactCount = 0;
  reset(remember = false) {
    this.touches = [];
    this.active.clear();
    this.gestures.clear();
    if (!remember) this.director.forget();
    this.dissolve = undefined;
    this.scene = -1;
    this.idle = 0;
    this.time = 0;
    this.force = true;
    this.sampled = this.music.el.currentTime;
  }
  seek() {
    if (
      this.music.el.loop &&
      this.clock > this.music.el.duration - 0.9 &&
      this.music.el.currentTime < 0.7 &&
      this.config.discovery &&
      this.journey.mode === "free"
    )
      this.cycle?.();
    this.playhead = new MediaClock();
    this.music.resetMeters();
    this.reset();
    this.running = false;
    this.clock = this.music.el.currentTime;
  }
  apply(m: Mark, c: Config) {
    if (m.scene !== c.scene) return;
    const r = this.music.score(c);
    const ctx = contextAt(r, m.at);
    this.gestures.apply(
      { ...m, at: m.at + this.idle },
      c,
      ctx.beat,
      ctx.vocal,
      ctx,
    );
    if (m.kind === "end") {
      this.active.delete(m.id);
      return;
    }
    const prev = m.kind === "move" ? this.active.get(m.id) : undefined;
    const point = { ...m, t: this.time, fromX: prev?.x, fromY: prev?.y };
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
  pacing = new Pacing();
  running = false;
  dissolve?: { image: HTMLCanvasElement; start: number };
  fps = 0;
  locked = false;
  touches: Touch[] = [];
  active = new Map<number, Touch>();

  force = false;
  quality = "";
  prevW = 0;
  prevH = 0;
  constructor(
    public canvas: HTMLCanvasElement,
    public music: Music,
    public config: Config,
  ) {
    canvas.dataset.software = String(this.software);
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.gl?.domElement.addEventListener("webglcontextlost", () => {
      const lost = this.gl;
      this.gl = undefined;
      lost?.dispose();
      this.canvas.dataset.software = "true";
      this.lost = true;
      this.software = true;
      this.force = true;
      this.scene = -1;
    });
    this.frame = requestAnimationFrame(this.render);
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.world?.dispose?.();
    this.gl?.dispose();
    this.gl?.forceContextLoss();
    this.gl = undefined;
  }
  offset = 0;
  swell = 1;
  pointer(id: number, x: number, y: number, down: boolean, pressure = 1) {
    if (this.journey.mode === "replay" || (!this.config.touch && down)) return;
    const c = this.config;
    const { width: w, height: h } = this.canvas;
    const u = (x - 0.5 - c.x) * w,
      v = (y - 0.5 - c.y) * h,
      cos = Math.cos(c.rotation || 0),
      sin = Math.sin(c.rotation || 0),
      scale = c.zoom * this.swell;
    const m: Mark = {
      id,
      x: (u * cos + v * sin) / w / scale + 0.5,
      y: (v * cos - u * sin) / h / scale + 0.5,
      force: c.touch * pressure,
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
    const media = this.music.el,
      paused = media.paused;
    const elTime = this.playhead.read(
      media.currentTime,
      now,
      !paused && !media.seeking && media.readyState >= 3,
    );
    // Device trim only affects presentation. Exports and journey data use source time.
    const syncTime = presentationTime(
      elTime,
      this.offset,
      media.duration,
      this.locked,
    );
    const playback = this.journey.tick(elTime, this.config);
    const c = playback.c;
    if (
      this.clock > elTime + 0.32 ||
      Math.abs(elTime - this.clock) > 2.5 ||
      this.epoch !== this.music.job
    ) {
      if (
        media.loop &&
        this.clock > this.music.el.duration - 0.9 &&
        elTime < 0.7 &&
        c.discovery &&
        this.journey.mode === "free"
      )
        this.cycle?.();
      this.epoch = this.music.job;
      this.reset();
    }
    if (this.journey.mode !== "replay") {
      const style = this.sections.next(
        this.music.score(c),
        c,
        syncTime,
        paused || this.active.size > 0 || this.contactCount > 0,
      );
      if (style !== undefined) this.changeStyle?.(style);
    }
    const advance = elTime - this.clock;
    this.clock = elTime;
    const fast =
      c.style !== 2 &&
      (c.scene === 0 || c.scene === 1 || c.scene === 6 || c.scene === 14) &&
      this.software &&
      (!this.gl || c.quality === "Adaptive" || c.quality === "Low");
    const identity = [
      c.scene,
      c.style,
      c.seed,
      fast,
      c.webgpu,
      c.pulseRate,
    ].join("/");
    if (this.identity !== identity) {
      const transition = this.scene >= 0 && !paused && !c.reduced;
      const sameStage = this.scene === 8 && c.scene === 8;
      const remember =
        this.scene === c.scene &&
        this.director.report === this.music.score(c) &&
        this.identity.split("/")[2] === String(c.seed);
      this.identity = identity;
      this.reset(remember);
      if (sameStage) this.scene = 8;
      if (transition) {
        const image = document.createElement("canvas");
        image.width = this.canvas.width;
        image.height = this.canvas.height;
        image.getContext("2d")!.drawImage(this.canvas, 0, 0);
        this.dissolve = { image, start: now };
      }
    }
    if (paused) this.running = false;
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
      now - this.last < (paused ? (c.reduced ? 500 : 39) : 0)
    )
      return;
    this.force = false;
    let dt = clamp((now - this.last) / 1000, 0.001, 0.1);
    if (!this.last) dt = 0.016;
    const elapsed = now - this.last;
    this.last = now;
    if (c.scene !== this.scene || this.quality !== c.quality) {
      if (c.scene !== this.scene) {
        this.world?.dispose?.();
        this.softwarePath = fast;
        this.world = creators[c.scene](fast ? undefined : this.gl);
        this.scene = c.scene;
        this.time = 0;
        this.touches = [];
        this.active.clear();
      }
      this.quality = c.quality;
      this.pacing.reset(c, this.software);
    } else if (!paused && this.running)
      this.pacing.sample(elapsed, c, this.locked);
    this.running = !paused;
    this.fps = this.pacing.fps;
    this.budget = this.pacing.scale;
    const budget =
      (
        { Low: 0.48, Medium: 0.74, High: 1, Ultra: 1.4 } as Record<
          string,
          number
        >
      )[c.quality] ?? this.budget;
    const el = this.canvas;
    if (!this.locked) {
      const W = this.prevW || 1,
        H = this.prevH || 1;
      const scale =
        Math.min(
          Math.max(1, devicePixelRatio),
          Math.sqrt(
            (c.quality === "Adaptive" && this.software ? 890000 : 2200000) /
              (W * H),
          ),
        ) * budget;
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
      !this.softwarePath &&
      c.style !== 2 &&
      (c.scene < 2 || c.scene === 6 || c.scene === 14) &&
      this.gl &&
      (this.gl.domElement.width !== w || this.gl.domElement.height !== h)
    )
      this.gl.setSize(w, h, false);

    const a = this.music.read(c, dt, syncTime);
    const auto = c.auto;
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
    this.gestures.update(step, at, c, this.active, this.music.score(c), elTime);
    const d = (this.direction = this.director.at(
      this.music.score(c),
      c,
      syncTime,
      a,
      this.gestures.encounters,
    ));
    const speed =
      (auto ? 0.54 + 0.65 * d.drive + 0.19 * d.closeness : c.speed) *
      d.g.pace *
      (c.safe ? 0.65 : 1);
    d.shot.t += this.idle * 0.52 * (c.reduced ? 0.18 : 1);
    d.journey += this.idle * 0.52 * (c.reduced ? 0.18 : 1);
    d.motion += this.idle * 0.52 * c.evolution * (c.reduced ? 0.18 : 1);
    const change = d.journey - this.time;
    if (Math.abs(change) > 0.75) {
      this.touches = [];
      this.active.clear();
      this.gestures.clear();
    }
    this.time = d.journey;
    for (const mark of playback.marks) this.apply(mark, c);

    d.encounters = this.gestures.encounters;
    if (this.touches.length)
      this.touches = this.touches.filter(
        (m) => this.time - m.t < 5 && this.time >= m.t,
      );
    this.active.forEach((m) => {
      m.t = this.time;
      if (!this.touches.includes(m)) this.touches.push(m);
    });
    // Keep each current finger in the last slots read by the simulation.
    if (this.active.size > 1)
      this.touches = this.touches
        .filter((m) => m !== this.active.get(m.id))
        .concat([...this.active.values()]);
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "#040409";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w * (0.5 + c.x), h * (0.5 + c.y));
    const swell =
      c.zoom * accentScale(a.beat, a.kick, c.scene, c.safe, c.reduced);
    this.swell = swell / c.zoom;
    ctx.rotate(c.rotation || 0);
    ctx.scale(swell, swell);
    ctx.translate(-w / 2, -h / 2);
    const config = {
      ...c,
      webgpu: c.webgpu && !this.lost,
      speed,
      intensity: auto
        ? 0.76 + 0.4 * a.intensity + 0.21 * a.euphoria
        : c.intensity,
      complexity: auto
        ? 0.9 + 0.45 * (this.music.score(c)?.brightness ?? 0.2)
        : c.complexity,
      density: auto
        ? 0.82 + 0.4 * (this.music.score(c)?.fullness ?? 0.5)
        : c.density,
      camera: c.reduced ? 0 : c.camera,
    };
    config.density = clamp(
      config.density * d.g.density * (0.67 + 0.62 * d.shot.secondary),
      0.18,
      2,
    );
    config.camera *= c.safe ? 0.48 : 1;
    config.intensity *= d.light * (0.89 + 0.18 * d.shot.light);
    ctx.globalAlpha = clamp(
      (c.safe ? 0.68 : 1) * (c.scene === 0 ? 1 : config.intensity),
      0.12,
      1,
    );

    const colors = palettes[c.palette].slice(1);
    // Move within the chosen palette, preserving manual color choices.
    const mixed = colors.map((hex, i) => {
      const to = c.mood
        ? palettes[d.shot.hue][i + 1]
        : c.nature
          ? palettes[[0, 7, 9, 8, 3, 5, 0, 2, 6][c.nature]][i + 1]
          : colors[(i + 2) % 5];
      const f = c.mood
        ? d.shot.mix
        : c.nature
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
    if (this.dissolve) {
      const u = clamp((now - this.dissolve.start) / (c.follow ? 480 : 260));
      if (u >= 1 || paused) this.dissolve = undefined;
      else {
        ctx.save();
        ctx.globalAlpha = 1 - u * u * (3 - 2 * u);
        ctx.drawImage(this.dissolve.image, 0, 0, w, h);
        ctx.restore();
      }
    }
    if (!el.dataset.ready) el.dataset.ready = "true";
    if (
      c.scene !== 0 &&
      c.scene !== 8 &&
      !auto &&
      config.intensity > 1 &&
      !c.safe
    ) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (config.intensity - 1) * 0.65;
      ctx.drawImage(el, 0, 0);
      ctx.restore();
    }
  };
}
