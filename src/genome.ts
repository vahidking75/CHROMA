import { random } from "./random";
import type { Config } from "./model";
export const personalities = [
  "Intrinsic",
  "Organic",
  "Dreamlike",
  "Nocturnal",
  "Playful",
  "Minimal",
  "Expressive",
  "Cosmic",
  "Tactile",
];
// The geometry and material grammar is supplied by each renderer. Axes below
// are relative weights for its choreography, light and environmental rules.
export const families = [
  {
    name: "Liquid Alchemy",
    styles: ["Solar Silk", "Suminagashi"],
    nature: 3,
    gravity: 0.55,
    vocal: 0.43,
    rhythm: 0.57,
    gesture: "infuse",
    events: ["Oil bloom", "Vortex pair", "Mercury tide", "Pearl reef"],
  },
  {
    name: "Infinite Dream Realms",
    styles: ["Sunken Steps", "Gravity Gardens"],
    nature: 2,
    gravity: 0.27,
    vocal: 0.28,
    rhythm: 0.61,
    gesture: "steer",
    events: ["Procession", "Eclipse", "Inversion", "Sky gates"],
  },
  {
    name: "The Singing Biosphere",
    styles: ["Sporewood", "Night Orchard"],
    nature: 1,
    gravity: 0.78,
    vocal: 0.86,
    rhythm: 0.22,
    gesture: "plant",
    events: ["Pollination", "Migration", "Moonflower", "Golden moth"],
  },
  {
    name: "Cosmic Anatomy",
    styles: ["Radiolaria", "Glass Medusa"],
    nature: 7,
    gravity: 0.38,
    vocal: 0.58,
    rhythm: 0.38,
    gesture: "divide",
    events: ["Nerve impulse", "Symbiosis", "Metamorphosis", "Binary star"],
  },
  {
    name: "The Infinite Painter",
    styles: ["Mineral Wash", "Drypoint"],
    nature: 8,
    gravity: 0.9,
    vocal: 0.44,
    rhythm: 0.53,
    gesture: "paint",
    events: ["Capillary bloom", "Scoring", "Gold leaf", "Monotype"],
  },
  {
    name: "Psychedelic Carnival",
    styles: ["Masquerade", "Clockwork Birds"],
    nature: 4,
    gravity: 1,
    vocal: 0.27,
    rhythm: 0.95,
    gesture: "conduct",
    events: ["Pass the moon", "Parade", "High wire", "Coronation"],
  },
  {
    name: "Impossible Geometry",
    styles: ["Folded Atlas", "Orbital Loom"],
    nature: 5,
    gravity: 0.1,
    vocal: 0.32,
    rhythm: 0.7,
    gesture: "unfold",
    events: ["Hinge", "Refraction", "Unbinding", "Tesseract"],
  },
  {
    name: "Microscopic Universe",
    styles: ["Primordial Sea", "Crystal Culture"],
    nature: 1,
    gravity: 0.16,
    vocal: 0.6,
    rhythm: 0.4,
    gesture: "splice",
    events: ["Chemotaxis", "Fission", "Crystallization", "Colony fusion"],
  },
  {
    name: "Persian Dance",
    styles: ["Bandari", "Baba Karam", "Arab Gulf", "Azeri"],
    nature: 4,
    gravity: 1,
    vocal: 0.4,
    rhythm: 1,
    gesture: "invite",
    events: ["Footwork", "Flourish", "Duet", "Festival"],
  },
];
const traits = [
  // pace, diffusion, lighting, density, curiosity, evolution
  [1, 1, 1, 1, 1, 1],
  [0.82, 1.2, 1, 1.12, 1.2, 0.81],
  [0.62, 1.36, 0.93, 0.93, 0.76, 0.77],
  [0.68, 0.83, 0.69, 0.8, 0.83, 0.8],
  [1.28, 1.05, 1.08, 1.04, 1.29, 1.12],
  [0.58, 0.58, 0.96, 0.6, 0.62, 0.72],
  [1.36, 1.42, 1.02, 1.13, 1.2, 1.44],
  [0.71, 1.2, 0.88, 1.09, 1.08, 0.89],
  [0.9, 0.7, 0.94, 1.08, 0.8, 1.1],
];
export function genome(c: Config) {
  const family = families[c.scene],
    nature = c.nature || family.nature;
  const [pace, spread, light, density, curiosity, change] = traits[c.nature];
  const rng = random(
    Math.imul(c.seed + 17, 0x45d9f3b) + c.scene * 601 + c.style * 157,
  );
  return {
    ...family,
    nature,
    pace,
    spread,
    light,
    density,
    curiosity,
    change,
    root: rng() * 6.28,
    branches: 4 + Math.floor(rng() * 7),
    drift: rng() - 0.5,
  };
}
export type Genome = ReturnType<typeof genome>;
export function derived(seed: number, branch: number) {
  let v = Math.imul(seed + 61, 0x9e3779b1) ^ Math.imul(branch + 3, 0x85ebca6b);
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  return (v ^ (v >>> 15)) >>> 0;
}
