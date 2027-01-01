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
    const f = t < 0.034 ? t / 0.034 : 1 - (t - 0.034) / (duration - 0.034);
    const pulse = t < 0.034 ? f * f * (3 - 2 * f) : f * f * f * (4 - 3 * f);
    sum = Math.max(sum, hits[i].level * pulse);
  }
  return sum;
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
      this.value = Math.max(this.value, Math.min(raw + 0.08, next));
    }
    this.stamp = now;
    this.raw = raw;
    return this.value;
  }
}
