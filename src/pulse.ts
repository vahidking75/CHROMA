import { clamp } from "./model";

export type BassHit = { time: number; level: number };
// A short-hop attack detector independent of the beat grid. Filter before
// measuring power so a hi-hat or a vocal consonant can't pump the bass.
export function bassEvents(samples: Float32Array, rate: number) {
  const hop = Math.round(rate * 0.005),
    seconds = hop / rate;
  const alpha = 1 - Math.exp((-2 * Math.PI * 176) / rate),
    dc = 1 - Math.exp((-2 * Math.PI * 26) / rate);
  let base = 0,
    l1 = 0,
    l2 = 0,
    l3 = 0,
    peak = 0;
  const envelope: number[] = [];
  for (let i = 0; i < samples.length; i += hop) {
    let e = 0;
    for (let j = i; j < Math.min(samples.length, i + hop); j++) {
      const s = samples[j];
      base += dc * (s - base);
      l1 += alpha * (s - base - l1);
      l2 += alpha * (l1 - l2);
      l3 += alpha * (l2 - l3);
      e += l3 * l3;
    }
    envelope.push(e / hop);
    peak = Math.max(peak, e / hop);
  }
  const floor = Math.max(0.0007, Math.sqrt(peak) * 0.042);
  const power = (i: number) =>
    Math.sqrt(
      ((envelope[i] || 0) +
        (envelope[i - 1] || 0) +
        (envelope[i - 2] || 0) +
        (envelope[i - 3] || 0)) *
        0.25,
    );
  const values = envelope.map((_, i) => power(i));
  const accents: BassHit[] = [];
  let mean = 0;
  for (let i = 0; i < values.length; i++) {
    const now = values[i],
      before = values[i - 5] || 0;
    mean += 0.03 * (now - mean);
    if (
      now < floor * 1.8 ||
      now - before < Math.max(0.95 * floor, mean * 0.37, before * 0.56)
    )
      continue;
    let top = i;
    while (top < i + 6 && values[top + 1] > values[top]) top++;
    const level = clamp(
      (values[top] - before) / (0.24 * Math.sqrt(peak) + 0.63 * mean),
    );
    const time = Math.max(0, (i - 1) * seconds);
    if (level > 0.14 && time - (accents.at(-1)?.time ?? -1) > 0.095)
      accents.push({ time, level });
    i = top;
  }
  return accents;
}
export function bassPulse(hits: BassHit[], time: number, tempo: number) {
  let left = 0,
    right = hits.length;
  while (left < right) {
    const mid = (left + right) >>> 1;
    if (hits[mid].time <= time) left = mid + 1;
    else right = mid;
  }
  const duration = clamp(39 / (tempo || 112), 0.19, 0.45);
  let sum = 0;
  for (let i = left - 1; i >= 0; i--) {
    const t = time - hits[i].time;
    if (t > duration) break;
    const attack = 0.014;
    const f = t < attack ? t / attack : 1 - (t - attack) / (duration - attack);
    const pulse = t < attack ? f * f * (3 - 2 * f) : f * f * f * (4 - 3 * f);
    sum = Math.max(sum, hits[i].level * pulse);
  }
  return sum;
}
// Frame-index maps are useful for offline summaries but must not drive
// real-time phase: a beat often lands between two analysis frames.
export function lastBeatIndex(grid: readonly { time: number }[], time: number) {
  let left = 0,
    right = grid.length;
  while (left < right) {
    const mid = (left + right) >>> 1;
    if (grid[mid].time <= time + 1e-9) left = mid + 1;
    else right = mid;
  }
  return left - 1;
}
export function rhythmPhase(
  grid: readonly { time: number; down: boolean; accent: number }[],
  time: number,
  tempo: number,
) {
  const index = lastBeatIndex(grid, time);
  const tick = grid[index],
    next = grid[index + 1];
  const period = tempo > 0 ? 60 / tempo : 0;
  // Do not fabricate regular beats across an untracked or silent region.
  if (!tick || !period) return { index, phase: 1, pulse: 0, down: 0 };
  const gap = next ? next.time - tick.time : period;
  const span = gap >= period * 0.55 && gap <= period * 1.55 ? gap : period;
  const elapsed = Math.max(0, time - tick.time);
  const phase = Math.min(1, elapsed / span);
  if (elapsed >= span) return { index, phase, pulse: 0, down: 0 };
  const attack = Math.min(0.012, span * 0.04);
  const u = Math.max(0, Math.min(1, elapsed / attack));
  const pulse =
    (elapsed < attack
      ? u * u * (3 - 2 * u)
      : Math.exp(-(elapsed - attack) / Math.min(0.1, span * 0.22))) *
    (0.5 + 0.5 * clamp(tick.accent));
  return { index, phase, pulse, down: tick.down ? pulse : 0 };
}
// Device calibration is explicit; HTML media time is not guaranteed to have
// identical latency semantics on every browser or Bluetooth output.
export function visualSyncTime(
  mediaTime: number,
  offsetMs: number,
  duration: number,
) {
  const offset = Number.isFinite(offsetMs) ? clamp(offsetMs, -500, 500) : 0;
  return Math.max(
    0,
    Math.min(
      Number.isFinite(duration) ? Math.max(0, duration) : Infinity,
      mediaTime + offset / 1000,
    ),
  );
}
// Strong, continuous musical motion without forcing camera movement in
// reduced-motion/safety modes. World-specific bass accents remain separate.
export function accentScale(
  beat: number,
  kick: number,
  scene: number,
  safe: boolean,
  reduced: boolean,
) {
  const perScene = [
    0.082, 0.065, 0.045, 0.066, 0.032, 0.055, 0.071, 0.055, 0.025,
  ];
  const weight = perScene[scene] ?? 0.045;
  return (
    1 +
    weight *
      Math.max(clamp(kick, 0, 1.45), 0.7 * clamp(beat, 0, 1.45)) *
      (reduced ? 0 : safe ? 0.22 : 1)
  );
}
// Follow the media clock. Interpolate coarsely quantized readings for at
// most 80 ms, then hold on buffer starvation. Seeks always re-anchor.
export class MediaClock {
  private raw = -1;
  private value = 0;
  private stamp = 0;
  read(raw: number, now: number, playing: boolean) {
    const dt = (now - this.stamp) * 0.001;
    if (
      !playing ||
      this.raw < 0 ||
      raw < this.raw ||
      dt > 0.18 ||
      Math.abs(raw - this.value) > 0.14
    )
      this.value = raw;
    else {
      const target = this.value + Math.max(0, dt);
      const error = raw - target;
      const next =
        target +
        (raw === this.raw
          ? 0
          : error * (Math.abs(error) > 0.055 ? 0.58 : 0.16));
      // Retain interpolation on quantized clocks, but bound both early and
      // late visual sampling even when the previous frame was expensive.
      this.value = Math.max(
        this.value,
        raw - 0.01,
        Math.min(raw + 0.018, next),
      );
    }
    this.stamp = now;
    this.raw = raw;
    return this.value;
  }
}

export function presentationTime(
  media: number,
  offset: number,
  duration: number,
  capturing: boolean,
) {
  return visualSyncTime(media, capturing ? 0 : offset, duration);
}
// Compare two readings of the same AudioContext clock. Project the output
// position to now before subtracting. This is queue depth, not media latency.
export function outputQueue(context: AudioContext, now = performance.now()) {
  const t = context.getOutputTimestamp?.();
  if (!t?.contextTime || !t.performanceTime || context.state !== "running")
    return;
  const elapsed = now - t.performanceTime;
  if (elapsed < 0 || elapsed > 200) return;
  const ms = (context.currentTime - t.contextTime) * 1000 - elapsed;
  if (ms >= 0 && ms < 1000) return Math.round(ms);
}
