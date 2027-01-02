import { families, personalities } from "./genome";
import { defaults, palettes, type Config } from "./model";
export const tags = [
  "Dreamy • Ink • Flowing • Layered • Stir",
  "Serene • Landscape • Drifting • Sparse • Steer",
  "Playful • Botanical • Growing • Layered • Plant",
  "Cosmic • Sculpture • Flowing • Intricate • Pull",
  "Serene • Ink • Flowing • Sparse • Paint",
  "Playful • Theatre • Rhythmic • Layered • Conduct",
  "Cosmic • Sculpture • Folding • Intricate • Rotate",
  "Dreamy • Botanical • Growing • Intricate • Plant",
  "Joyful • Theatre • Rhythmic • Layered • Conduct",
  "Playful • Botanical • Growing • Intricate • Plant",
  "Cosmic • Light • Spiraling • Intricate • Steer",
  "Serene • Landscape • Drifting • Sparse • Release",
  "Dreamy • Light • Flowing • Layered • Steer",
  "Joyful • Botanical • Growing • Intricate • Plant",
  "Cosmic • Sculpture • Folding • Layered • Rotate",
  "Dreamy • Ink • Flowing • Layered • Paint",
].map((x) => x.split(" • "));
export const axes = ["Mood", "Medium", "Movement", "Complexity", "Interaction"];
export type Preset = { name: string; c: Config };
export type Page = {
  c: Config;
  at: number;
  track: string;
  image: string;
  date: number;
};
export function archive(
  canvas: HTMLCanvasElement,
  c: Config,
  at: number,
  track: string,
): Page {
  const copy = document.createElement("canvas"),
    scale = Math.min(1, 768 / Math.max(canvas.width, canvas.height));
  copy.width = canvas.width * scale;
  copy.height = canvas.height * scale;
  copy.getContext("2d")!.drawImage(canvas, 0, 0, copy.width, copy.height);
  return {
    c,
    at,
    track,
    image: copy.toDataURL("image/jpeg", 0.89),
    date: Date.now(),
  };
}
export function share(s: Preset) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ chroma: 1, name: s.name, c: s.c })], {
      type: "application/json",
    }),
  );
  link.download = "CHROMA-" + s.c.seed + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
export function readPreset(text: string): Preset {
  const { chroma, name, c } = JSON.parse(text);
  const invalid = () => {
    throw Error("Choose a CHROMA preset file.");
  };
  if (
    chroma !== 1 ||
    typeof name !== "string" ||
    !Number.isInteger(c?.scene) ||
    !Number.isInteger(c?.style) ||
    !families[c.scene]?.styles[c.style]
  )
    invalid();
  const next = { ...defaults };
  const ranges: Record<string, number[]> = {
    seed: [0, 99999],
    rotation: [-100, 100],
    zoom: [1, 2.5],
    x: [-0.5, 0.5],
    y: [-0.5, 0.5],
    speed: [0.2, 2],
    fluidity: [0.2, 2],
    evolution: [0.25, 2],
    intensity: [0.2, 2],
    complexity: [0.2, 2],
    density: [0.2, 2],
  };
  for (const [key, v] of Object.entries(defaults)) {
    const a = c[key] ?? v;
    if (typeof a !== typeof v) invalid();
    if (typeof v === "number") {
      if (!Number.isFinite(a)) invalid();
      if (
        ["scene", "style", "nature", "palette", "seed"].includes(key) &&
        !Number.isInteger(a)
      )
        invalid();
      if (!["scene", "style", "palette", "nature"].includes(key)) {
        const [lo, hi] = ranges[key] ?? [0, 2];
        if (a < lo || a > hi) invalid();
      }
    }
    Object.assign(next, { [key]: a });
  }
  if (
    !palettes[next.palette] ||
    !personalities[next.nature] ||
    ![0.5, 1, 1.5, 2].includes(next.pulseRate) ||
    !["Low", "Medium", "Adaptive", "High", "Ultra"].includes(next.quality) ||
    !["Auto", "Navigate", "Draw"].includes(next.fingers) ||
    !["Fit", "9:16", "4:5", "16:9", "1:1"].includes(next.ratio)
  )
    invalid();
  return {
    name: name.trim().slice(0, 48) || families[next.scene].name,
    c: next,
  };
}
export function mutate(c: Config) {
  const seed = Math.floor(Math.random() * 100000);
  return {
    ...c,
    seed,
    chaos: 0.55 + Math.random() * 0.95,
    evolution: 0.6 + Math.random() * 0.84,
    surprise: 0.7 + Math.random() * 0.79,
  };
}
