import { families } from "./genome";
import type { Direction } from "./director";
export const worlds = families.map((f) => f.name);
export const hints = [
  "Drag to swirl the pigment",
  "Drag to steer • Tap to release a glider",
  "Touch to plant a luminous bloom",
  "Drag to pull the tendrils",
  "Paint with your fingertips",
  "Tap a performer to pass the moon",
  "Drag to unfold • Hold to split the sculpture",
  "Hold to feed • Bring two colonies together",
  "Tap a dancer for a flourish",
];
export const palettes = [
  ["Solar Flare", "#ff481b", "#ffc776", "#ea385f", "#7354fa", "#53d7ea"],
  ["Lagoon", "#00fdcc", "#beffdc", "#24baee", "#1868ff", "#683eff"],
  ["Orchid", "#ff36ad", "#ffbca7", "#ba16e7", "#6d43fc", "#5bfafa"],
  ["Ember", "#ff3010", "#ffe687", "#ff7e20", "#e92742", "#8c2780"],
  ["Verdant", "#c2ff03", "#fcffe2", "#32db68", "#009886", "#33f6f8"],
  ["Moonstone", "#d4e4f9", "#ffffff", "#92afd9", "#5a6e98", "#e7f2ff"],
  ["Ochre & indigo", "#b95034", "#ffe3ad", "#c2965d", "#202e54", "#718e8f"],
  ["Verdigris", "#49c3ac", "#f8e7bb", "#cd7857", "#135357", "#75a1ac"],
  ["Pearl", "#ddd5c1", "#fff8ea", "#afa694", "#645f66", "#a59da4"],
  ["Wild rose", "#cd655d", "#f9dbac", "#e69378", "#713c61", "#668e89"],
];
export const defaults = {
  style: 0,
  nature: 0,
  surprise: 1,
  evolution: 1,
  discovery: false,
  scene: 0,
  palette: 0,
  seed: 42,
  auto: true,
  sensitivity: 1,
  intensity: 1,
  complexity: 1,
  speed: 1,
  fluidity: 1,
  vocal: 1,
  rhythm: 1,
  syncOffset: 0,
  density: 1,
  camera: 1,
  touch: 1,
  quality: "Adaptive",
  reduced: false,
  safe: false,
  zoom: 1,
  x: 0,
  y: 0,
  ratio: "Fit",
  guides: false,
};
export type Config = typeof defaults;
export const empty = {
  kick: 0,
  lowMid: 0,
  upperMid: 0,
  down: 0,
  anticipation: 0,
  resolution: 0,
  mystery: 0,
  playful: 0,
  space: 0,
  intimacy: 0,
  electronic: 0,
  character: 0,
  colorShift: 0,
  arc: 0,
  tempo: 0,
  energy: 0,
  bass: 0,
  sub: 0,
  mid: 0,
  treble: 0,
  beat: 0,
  onset: 0,
  voice: 0,
  pitch: 0,
  tone: 0,
  texture: 0,
  tension: 0,
  calm: 1,
  aggression: 0,
  melancholy: 0,
  euphoria: 0,
  movement: 0,
  complexity: 0,
  intensity: 0,
  section: 0,
  progress: 0,
  phase: 0,
  transition: 0,
};
export type Signals = typeof empty;
export interface Touch {
  x: number;
  y: number;
  t: number;
  force: number;
  id: number;
}
export interface Frame {
  d: Direction;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number;
  dt: number;
  a: Signals;
  c: Config;
  p: string[];
  touches: Touch[];
  budget: number;
}
export interface World {
  draw(f: Frame): void;
  dispose?(): void;
}
export { random } from "./random";
export const clamp = (x: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, x));
export const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
