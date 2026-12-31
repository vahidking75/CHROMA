export const worlds = [
  "Liquid Consciousness",
  "Infinite Dreamscape",
  "The Living Forest",
  "Cosmic Organism",
  "Synesthetic Canvas",
  "The Dancing Dimension",
];
export const hints = [
  "Drag to swirl the pigment",
  "Drag to steer • Tap to release a glider",
  "Touch to plant a luminous bloom",
  "Drag to pull the tendrils",
  "Paint with your fingertips",
  "Touch a dancer to lead the next phrase",
];
export const palettes = [
  ["Solar Flare", "#ff431a", "#ffae48", "#ff3477", "#8242ff", "#478aff"],
  ["Lagoon", "#00fdcc", "#beffdc", "#24baee", "#1868ff", "#683eff"],
  ["Orchid", "#ff36ad", "#ffbca7", "#ba16e7", "#6d43fc", "#5bfafa"],
  ["Ember", "#ff3010", "#ffe687", "#ff7e20", "#e92742", "#8c2780"],
  ["Verdant", "#c2ff03", "#fcffe2", "#32db68", "#009886", "#33f6f8"],
  ["Moonstone", "#d4e4f9", "#ffffff", "#92afd9", "#5a6e98", "#e7f2ff"],
];
export const defaults = {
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
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
export const clamp = (x: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, x));
export const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
