import { clamp, random, type Config } from "./model";
import type { Report } from "./analysis";
import { derived, genome } from "./genome";
export type EventCue = {
  time: number;
  duration: number;
  type: number;
  weight: number;
  name: string;
  source: string;
  point: number;
};
export function schedule(c: Config, r: Report) {
  const g = genome(c),
    rng = random(derived(c.seed, c.scene * 12 + c.style));
  const events: EventCue[] = [],
    counts = [0, 0, 0, 0];
  let next = 2,
    lastRare = -45;
  const frequency = c.surprise * g.curiosity;
  if (!frequency) return events;
  const boundaries = new Map(r.blocks.map((b) => [b.start, b]));
  for (const [i, q] of r.cues.entries()) {
    if (q.start < next) continue;
    const edge = boundaries.get(q.start);
    const pull = clamp(
      Math.abs(q.delta) * 1.4 +
        q.rise * 0.55 +
        q.vocal * g.vocal +
        q.shift * 0.27 +
        (edge?.returning ? 0.42 : 0),
    );
    if (
      rng() >
      frequency * (0.052 + pull * 0.35 + (edge?.kind === "Drop" ? 0.58 : 0))
    )
      continue;
    const history = events.slice(-2);
    const available = counts
      .map((count, n) => ({
        n,
        score:
          rng() -
          (count / (events.length + 1)) * 0.8 +
          (n === 1 ? q.vocal : n === 2 ? q.rise : 0),
      }))
      .filter(
        ({ n }) =>
          !history.some((e) => e.type === n) &&
          (n !== 3 || (q.start - lastRare > 39 && pull > 0.45)),
      );
    const choice = available.sort((a, b) => b.score - a.score)[0]?.n ?? 0;
    if (choice === 3) lastRare = q.start;
    const beat = r.grid[r.beats[i * r.hop] + 1];
    const time = beat && beat.time - q.start < 0.36 ? beat.time : q.start;
    const duration =
      (3.6 + rng() * 3 + (choice === 3 ? 3 : 0)) / Math.sqrt(c.evolution);
    counts[choice]++;
    events.push({
      time,
      duration,
      type: choice,
      name: g.events[choice],
      source:
        edge?.kind ??
        (q.vocal > 0.32
          ? "Vocal-like phrase"
          : q.quiet
            ? "Stillness"
            : "Texture"),
      weight: choice === 3 ? 1 : 0.42 + 0.4 * pull,
      point: rng(),
    });
    next = time + duration + Math.max(1, 4 / frequency);
  }
  return events;
}
