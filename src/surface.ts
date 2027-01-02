import { clamp, type Config } from "./model";
import type { Studio } from "./engine";
type Point = { x: number; y: number };
type Camera = Pick<Config, "x" | "y" | "zoom" | "rotation">;
function pair(a: Point, b: Point) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    d: Math.hypot(a.x - b.x, a.y - b.y),
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}
export function transform(
  base: Camera,
  origin: ReturnType<typeof pair>,
  now: ReturnType<typeof pair>,
  w: number,
  h: number,
): Camera {
  const zoom = clamp((base.zoom * now.d) / Math.max(12, origin.d), 1, 2.5);
  const delta = now.angle - origin.angle,
    co = Math.cos(delta),
    si = Math.sin(delta);
  const x = origin.x - w * (0.5 + base.x),
    y = origin.y - h * (0.5 + base.y);
  const z = zoom / base.zoom;
  return {
    zoom,
    rotation: (base.rotation || 0) + Math.atan2(si, co),
    x: clamp((now.x - z * (x * co - y * si)) / w - 0.5, -0.5, 0.5),
    y: clamp((now.y - z * (x * si + y * co)) / h - 0.5, -0.5, 0.5),
  };
}
export class Surface {
  points = new Map<number, Point>();
  private anchor?: { view: Camera; origin: ReturnType<typeof pair> };
  constructor(
    private studio: Studio,
    private change: (view: Camera) => void,
  ) {}
  cancel = () => {
    for (const id of [...this.points.keys()]) this.end(id, false);
  };
  private end(id: number, resume = true) {
    if (!this.points.delete(id)) return;
    const en = this.studio;
    en.contactCount = this.points.size;
    en.pointer(id, 0, 0, false);
    this.anchor = undefined;
    if (en.canvas.hasPointerCapture(id)) en.canvas.releasePointerCapture(id);
    // A surviving finger starts a fresh stroke instead of connecting across a pan.
    if (resume && this.points.size === 1) {
      const [key, p] = [...this.points][0];
      const b = en.canvas.getBoundingClientRect();
      if (!en.active.has(key))
        en.pointer(key, p.x / b.width, p.y / b.height, true);
    }
  }
  handle(e: PointerEvent) {
    const en = this.studio,
      el = en.canvas,
      id = e.pointerId,
      down = e.type === "pointerdown";
    if (!down && !this.points.has(id)) return;
    if (e.cancelable) e.preventDefault();
    if (!down && e.type !== "pointermove") {
      this.end(id, e.type === "pointerup");
      return;
    }
    if (
      en.journey.mode === "replay" ||
      !en.config.touch ||
      (down && e.button !== 0)
    )
      return;
    if (down) {
      try {
        el.setPointerCapture(id);
      } catch {
        return;
      }
    }
    const { left, top, width: w, height: h } = el.getBoundingClientRect();
    const c = en.config;
    const samples = down ? [] : (e.getCoalescedEvents?.() ?? []);
    for (const event of samples.length ? samples.slice(-8) : [e]) {
      const p = { x: event.clientX - left, y: event.clientY - top };
      this.points.set(id, p);
      en.contactCount = this.points.size;
      const navigate =
        c.fingers === "Navigate" ||
        (c.fingers !== "Draw" && c.scene !== 4 && c.scene !== 15);
      if (navigate && this.points.size >= 2) {
        const [a, b] = this.points.values();
        const state = pair(a, b);
        if (!this.anchor) {
          for (const key of this.points.keys()) en.pointer(key, 0, 0, false);
          this.anchor = { view: c, origin: state };
        } else {
          const view = transform(
            this.anchor.view,
            this.anchor.origin,
            state,
            w,
            h,
          );
          en.config = { ...c, ...view };
          this.change(view);
        }
      } else {
        const force =
          event.pointerType === "mouse" || !event.pressure
            ? 1
            : 0.25 + 1.5 * event.pressure;
        en.pointer(id, p.x / w, p.y / h, true, force);
      }
    }
  }
}
