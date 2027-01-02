import type { WebGLRenderer } from "three";
import type { World } from "../model";
import { odyssey, descent } from "./odyssey";
import { within } from "./within";
import { ocean } from "./ocean";
import { metamorph } from "./metamorph";
import { city } from "./city";
import { pigments } from "./pigments";
export const living: ((gl?: WebGLRenderer) => World)[] = [
  () => ({ draw: odyssey }),
  () => ({ draw: descent }),
  () => {
    const mirror = document.createElement("canvas");
    return {
      draw(f) {
        within(f, mirror);
      },
      dispose() {
        mirror.width = mirror.height = 1;
      },
    };
  },
  () => ({ draw: ocean }),
  () => ({ draw: metamorph }),
  city,
  pigments,
];
