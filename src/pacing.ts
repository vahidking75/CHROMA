import { clamp, type Config } from "./model";
// Count missed refreshes as well as mean throughput. Keep a margin for
// compositing. Recover slowly and reuse the last good scale per style.
export class Pacing {
  private memory = new Map<string, number>();
  private key = "";
  private frames = 0;
  private sum = 0;
  private late = 0;
  private steady = 0;
  private worst = 0;
  fps = 0;
  gap = 0;
  scale = 1;
  private clear() {
    this.frames = this.sum = this.late = this.worst = 0;
  }
  reset(c: Config, software: boolean) {
    this.clear();
    this.steady = this.fps = this.gap = 0;
    this.key = c.scene + "/" + c.style;
    this.scale =
      c.quality !== "Adaptive"
        ? 1
        : (this.memory.get(this.key) ??
          (software && c.style < 2
            ? ([0.83, 0.93, 0.73, 0.74, 0.94, 0.86, 0.9, 0.74, 0.92][c.scene] ??
              0.84)
            : 0.92));
  }
  sample(ms: number, c: Config, locked: boolean) {
    if (ms <= 0 || ms > 450) {
      this.clear();
      return;
    }
    this.frames++;
    this.sum += ms;
    if (ms > 25) this.late++;
    this.worst = Math.max(ms, this.worst);
    if (this.sum < 850 && !(this.late >= 6 && this.sum >= 390)) return;
    const fps = (1000 * this.frames) / this.sum;
    this.fps = Math.round(fps);
    this.gap = Math.round(this.worst);
    if (!locked && c.quality === "Adaptive") {
      const min =
        c.scene === 8 ? 0.66 : c.scene === 4 || c.scene >= 9 ? 0.57 : 0.46;
      if (fps < 43 || (fps < 52 && this.late / this.frames > 0.27)) {
        this.scale = Math.max(
          min,
          this.scale * clamp(Math.sqrt(fps / 56), 0.71, 0.91),
        );
        this.steady = 0;
      } else if (fps > 57 && this.late <= 1) {
        if (++this.steady >= 9) {
          this.scale = Math.min(1, this.scale + 0.045);
          this.steady = 0;
        }
      } else this.steady = 0;
      this.memory.set(this.key, this.scale);
    }
    this.clear();
  }
}
