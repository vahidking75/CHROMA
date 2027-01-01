import type { Mark } from "./gestures";
import type { Config } from "./model";
export type Moment = { at: number; c: Config };
export interface Tape {
  track: string;
  name: string;
  settings: Moment[];
  marks: Mark[];
  length: number;
}
export class Journey {
  tape?: Tape;
  mode: "free" | "record" | "replay" = "free";
  cursor = 0;
  frame = 0;
  last = 0;
  change?: (c: Config) => void;
  finish?: (t: Tape, save: boolean) => void;
  begin(track: string, c: Config, name: string, tape?: Tape) {
    this.tape = tape ?? {
      track,
      name,
      settings: [{ at: 0, c }],
      marks: [],
      length: 0,
    };
    this.mode = tape ? "replay" : "record";
    this.cursor = 0;
    this.frame = 0;
    this.last = 0;
  }
  stop() {
    if (this.mode === "free") return;
    const recording = this.mode === "record";
    this.mode = "free";
    if (this.tape) this.finish?.(this.tape, recording);
  }
  capture(mark: Mark) {
    if (this.mode !== "record" || !this.tape) return true;
    const last = this.tape.marks.at(-1);
    if (
      mark.kind === "move" &&
      last?.kind === "move" &&
      mark.id === last.id &&
      mark.at - last.at < 0.025
    )
      return false;
    this.tape.marks.push(mark);
    this.tape.length = Math.max(mark.at, this.tape.length);
    return true;
  }
  tick(time: number, c: Config) {
    const t = this.tape;
    const marks: Mark[] = [];
    if (this.mode === "free" || !t) return { marks, c };
    // A take uses one forward musical timeline. Stop it before a discontinuity.
    if (time + 0.12 < this.last) {
      this.stop();
      return { marks, c };
    }
    this.last = time;
    if (this.mode === "record") {
      if (
        t.settings.at(-1)?.c !== c &&
        JSON.stringify(t.settings.at(-1)?.c) !== JSON.stringify(c)
      )
        t.settings.push({ at: time, c });
      t.length = time;
    } else {
      while (
        this.frame < t.settings.length &&
        t.settings[this.frame].at <= time
      ) {
        c = t.settings[this.frame++].c;
        this.change?.(c);
      }
      while (this.cursor < t.marks.length && t.marks[this.cursor].at <= time)
        marks.push(t.marks[this.cursor++]);
      if (time >= t.length) this.stop();
    }
    return { marks, c };
  }
}
