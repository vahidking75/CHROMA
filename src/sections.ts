import { lastBeatIndex } from "./pulse";
import { derived, families } from "./genome";
import type { Config } from "./model";
import type { Report } from "./analysis";

// Styles best suited to sparse, rhythmic, sustained, and rising passages.
// IDs remain local to each family. A return can recall the same style,
// while consecutive sections always choose different scenes.
const choices = [
  [1, 0, 2, 2],
  [2, 0, 1, 0],
  [1, 0, 2, 2],
  [1, 2, 0, 2],
  [2, 1, 0, 1],
  [2, 1, 0, 2],
  [1, 0, 2, 2],
  [2, 1, 0, 1],
  [2, 0, 1, 3],
  [0, 1, 0, 1],
  [1, 0, 1, 0],
  [1, 0, 0, 1],
  [0, 1, 0, 1],
  [1, 0, 0, 1],
  [0, 1, 0, 1],
  [1, 0, 1, 0],
];
export function sectionPlan(r: Report, c: Config) {
  const result = [{ at: 0, style: c.style }];
  const memory = new Map<number, number>();
  const n = families[c.scene].styles.length;
  for (let i = 1; i < r.blocks.length; i++) {
    const b = r.blocks[i],
      prev = r.blocks[i - 1],
      last = result.at(-1)!;
    if (b.start - last.at < 7 || b.kind === "Silence" || b.kind === "Ending")
      continue;
    const beat = r.grid[lastBeatIndex(r.grid, b.start) + 1];
    const at = beat && beat.time - b.start < 0.46 ? beat.time : b.start;
    const mood =
      b.power < 0.28
        ? 0
        : b.power > prev.power + 0.12 || b.kind === "Build"
          ? 3
          : b.voice > 0.19
            ? 2
            : 1;
    const alternate =
      n === 4 && c.scene !== 8 && (b.returning || mood === 2 || mood === 3);
    let style = memory.get(b.motif) ?? (alternate ? 3 : choices[c.scene][mood]);
    if (style === last.style)
      style = (style + 1 + (derived(c.seed, b.motif + i) % (n - 1))) % n;
    memory.set(b.motif, style);
    result.push({ at, style });
  }
  return result;
}
export class Sections {
  private report?: Report;
  private id = "";
  private plan: { at: number; style: number }[] = [];
  private current = -1;
  next(r: Report | undefined, c: Config, time: number, busy: boolean) {
    if (!r || !c.follow) {
      this.report = undefined;
      return;
    }
    const id = c.seed + "/" + c.scene;
    if (this.report !== r || this.id !== id) {
      this.report = r;
      this.id = id;
      this.plan = sectionPlan(r, c);
      this.current = this.plan.findLastIndex((v) => v.at <= time);
      return;
    }
    const index = this.plan.findLastIndex((v) => v.at <= time);
    if (index < 0 || index === this.current || busy) return;
    this.current = index;
    const style = this.plan[index].style;
    if (style !== c.style) return style;
  }
}
