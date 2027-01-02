import { clamp } from "./model";
import { type BassHit } from "./pulse";

// Short wideband transients, independent of bass and of the slower FFT.
// First differences reject steady lows. Broadband hits need not be snares.
export function strikes(samples: Float32Array, rate: number) {
  const hop = Math.round(0.005 * rate),
    levels = new Float32Array(Math.ceil(samples.length / hop));
  let max = 0;
  for (let j = 0; j < levels.length; j++) {
    let e = 0;
    for (
      let i = Math.max(j * hop, 1);
      i < Math.min((j + 1) * hop, samples.length);
      i++
    )
      e += (samples[i] - samples[i - 1]) ** 2;
    levels[j] = Math.sqrt(e / hop);
    max = Math.max(max, levels[j]);
  }
  const out: BassHit[] = [];
  let avg = 0;
  for (let i = 0; i < levels.length; i++) {
    const x = levels[i],
      floor = Math.max(0.0006, max * 0.042, avg);
    avg += 0.09 * (x - avg);
    if (x < floor * 1.9 || x < (levels[i - 4] || 0) * 1.7) continue;
    const top = Math.max(x, levels[i + 1] || 0, levels[i + 2] || 0);
    const time = (i * hop) / rate;
    if (time - (out.at(-1)?.time ?? -1) > 0.077)
      out.push({ time, level: clamp((top - floor) / (max * 0.38)) });
  }
  return out;
}

type Beat = { time: number; accent: number; down: boolean };
type Candidate = {
  time: number;
  weight: number;
  energy: number;
  best: number;
  prev: number;
};
// Viterbi path over proposed, low and broadband attack times. Prefer regular
// inter-beat intervals locally, but allow the prior tempo to change per window.
export function track(
  grid: Beat[],
  low: BassHit[],
  high: BassHit[],
  energy: number[],
  fps: number,
) {
  const attacks = [...low, ...high].sort((a, b) => a.time - b.time);
  let j = 0;
  const layers: Candidate[][] = [];
  for (const [i, b] of grid.entries()) {
    const items: Candidate[] = [];
    const gap = b.time - (grid[i - 1]?.time ?? -10);
    const add = (time: number, weight: number) => {
      const item = {
        time,
        weight,
        energy: energy[Math.max(0, Math.round(time * fps) - 1)] || 0,
        best: -Infinity,
        prev: -1,
      };
      if (!i) item.best = weight;
      else
        layers[i - 1].forEach((prev, k) => {
          const drift = (time - prev.time - gap) / 0.046;
          const total =
            prev.best + weight - (gap < 1.1 ? 0.38 * drift * drift : 0);
          if (total > item.best) {
            item.best = total;
            item.prev = k;
          }
        });
      items.push(item);
    };
    add(b.time, 0);
    while (attacks[j]?.time < b.time - 0.084) j++;
    for (let k = j; attacks[k]?.time <= b.time + 0.084; k++) {
      const hit = attacks[k];
      add(
        hit.time,
        0.45 + 0.72 * hit.level - ((hit.time - b.time) / 0.078) ** 2,
      );
    }
    layers.push(items);
  }
  let k = -1;
  const emphasis = new Float32Array(grid.length);
  for (let i = grid.length - 1; i >= 0; i--) {
    const items = layers[i];
    if (k < 0)
      k = items.reduce((a, b, n) => (b.best > items[a].best ? n : a), 0);
    const chosen = items[k];
    grid[i].time = chosen.time;
    emphasis[i] = chosen.energy + 0.35 * grid[i].accent + 0.15 * chosen.weight;
    k = chosen.prev;
  }
  // Compare accent templates in overlapping neighborhoods. Retain the prior
  // downbeat estimate in ambiguous passages.
  return grid.map((b, i) => {
    const votes = [3, 4].map((n) => {
      const row = new Float32Array(n),
        count = new Uint8Array(n);
      for (
        let l = Math.max(0, i - 12);
        l < Math.min(grid.length, i + 12);
        l++
      ) {
        row[l % n] += emphasis[l];
        count[l % n]++;
      }
      for (let h = 0; h < n; h++) row[h] /= count[h] || 1;
      const peak = Math.max(...row),
        avg = row.reduce((x, y) => x + y, 0) / n;
      return {
        meter: n,
        phase: row.indexOf(peak),
        score: (peak - avg) / (avg + 0.1),
      };
    });
    const best = votes[0].score > votes[1].score + 0.075 ? votes[0] : votes[1];
    const confident = best.score > 0.115 && grid.length >= 9;
    if (confident) b.down = i % best.meter === best.phase;
    return confident ? best.meter : 0;
  });
}

// Classifier patches are centred at 487.5 ms, with a stride of 480 ms.
// Keep short-term amplitude detail between the much coarser model frames.
export function singing(r: import("./analysis").Report, scores: number[]) {
  const voice = r.voice.map((v, i) => {
    const p = clamp((i / r.fps - 0.4875) / 0.48, 0, scores.length - 1),
      j = Math.floor(p);
    const prob =
      scores[j] + ((scores[j + 1] ?? scores[j]) - scores[j]) * (p - j);
    return (
      clamp(Math.sqrt(prob) * 1.65) *
      clamp(0.51 + 0.46 * v + 0.22 * r.energy[i]) *
      clamp(r.energy[i] * 9)
    );
  });
  const phrases: typeof r.phrases = [];
  for (let i = 0; i < voice.length; i++) {
    if (voice[i] < 0.27) continue;
    const start = i;
    let sum = 0,
      peak = 0;
    while (i < voice.length && voice[i] > 0.2) {
      peak = Math.max(peak, voice[i]);
      sum += voice[i++];
    }
    if (i - start > 0.2 * r.fps)
      phrases.push({
        start: start / r.fps,
        end: i / r.fps,
        peak,
        confidence: sum / (i - start),
      });
  }
  function mean(t: number, duration: number) {
    const start = Math.round(t * r.fps),
      end = Math.min(voice.length, Math.round((t + duration) * r.fps));
    let sum = 0;
    for (let i = start; i < end; i++) sum += voice[i];
    return sum / Math.max(1, end - start);
  }
  return {
    ...r,
    phrases,
    voice,
    cues: r.cues.map((q) => ({ ...q, vocal: mean(q.start, r.hop / r.fps) })),
    blocks: r.blocks.map((b) => ({
      ...b,
      voice: mean(b.start, b.end - b.start),
    })),
  };
}

// Rephrase a pulse without changing audio speed. Interpolate inside local
// beat intervals and break the interpolation at gaps in the detector.
export function pulseFeel(r: import("./analysis").Report, ratio: number) {
  if (![0.5, 1.5, 2].includes(ratio) || r.grid.length < 2) return r;
  const grid: typeof r.grid = [],
    meters: number[] = [];
  let start = 0;
  while (start < r.grid.length) {
    let end = start;
    while (
      end + 1 < r.grid.length &&
      r.grid[end + 1].time - r.grid[end].time < 1.15
    )
      end++;
    for (let j = 0; j <= (end - start) * ratio; j++) {
      const index = start + j / ratio,
        i = Math.floor(index),
        mix = index - i;
      const b = r.grid[i],
        next = r.grid[i + 1] ?? b;
      const time = b.time + (next.time - b.time) * mix;
      grid.push({
        time,
        accent: mix === 0 ? b.accent : 0.38,
        down: mix === 0 && b.down,
      });
      meters.push(mix === 0 ? r.meters[i] : 0);
    }
    start = end + 1;
  }
  let cursor = -1;
  const beats = r.beats.map((_, i) => {
    while (grid[cursor + 1]?.time <= i / r.fps) cursor++;
    return cursor;
  });
  const scale = Math.sqrt(ratio);
  return {
    ...r,
    grid,
    meters,
    beats,
    bpm: r.bpm * ratio,
    cues: r.cues.map((q) => ({
      ...q,
      tempo: q.tempo * ratio,
      distance: q.distance * scale,
      flow: q.flow * scale,
      endFlow: q.endFlow * scale,
    })),
  };
}
