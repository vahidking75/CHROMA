import { strikes, track } from "./listen";
import { bassEvents, bassPulse, rhythmPhase } from "./pulse";
import { arrange, type BandFrame } from "./score";
import FFT from "fft.js";
import { clamp, empty } from "./model";
const mean = (xs: number[]) =>
  xs.reduce((v, x) => v + x, 0) / Math.max(xs.length, 1);
function distribution(xs: number[]) {
  const sorted = xs.slice().sort((a, b) => a - b);
  return (q: number) => sorted[Math.floor((xs.length - 1) * q)] || 0;
}
export type Report = ReturnType<typeof analyze>;
// Deployment can encounter analysis cached by the earlier PWA at the same origin.
// Never feed a legacy report into the new director or renderer.
export function isCurrentReport(value: unknown): value is Report {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.signature === "number" &&
    typeof r.fps === "number" &&
    Number.isFinite(r.fps) &&
    r.fps > 0 &&
    typeof r.hop === "number" &&
    Number.isFinite(r.hop) &&
    r.hop > 0 &&
    [
      "wave",
      "grid",
      "windows",
      "cues",
      "phrases",
      "blocks",
      "voice",
      "beats",
      "hits",
      "strikes",
      "meters",
      "energy",
      "onsets",
      "pitch",
      "tone",
      "texture",
      "bass",
    ].every((k) => Array.isArray(r[k]))
  );
}

export function analyze(samples: Float32Array, rate: number) {
  const N = 2048,
    step = 512,
    fps = rate / step,
    fft = new FFT(N),
    input = new Float32Array(N),
    out = fft.createComplexArray();
  const window = Float32Array.from(
    input,
    (_, i) => 0.5 - 0.5 * Math.cos((i * 2 * Math.PI) / N),
  );
  const energy: number[] = [],
    flux: number[] = [],
    voice: number[] = [],
    pitch: number[] = [],
    tone: number[] = [],
    texture: number[] = [],
    bass: number[] = [];
  const frames: BandFrame[] = [];
  const prev = new Float32Array(N / 2),
    chroma = new Float32Array(12);
  for (let offset = 0; offset < samples.length; offset += step) {
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const v = samples[i + offset] || 0;
      sum += v * v;
      input[i] = v * window[i];
    }
    fft.realTransform(out, input);
    chroma.fill(0);
    const bands = [0, 0, 0, 0, 0, 0];
    let centroid = 0,
      rough = 0,
      previous = 0,
      partials = 0;
    let low = 0,
      all = 0,
      vocal = 0,
      change = 0,
      peak = 0,
      hz = 0,
      high = 0;
    for (let i = 2; i < N / 2; i++) {
      const f = (i * rate) / N,
        mag = Math.sqrt(out[2 * i] ** 2 + out[2 * i + 1] ** 2) / N;
      bands[
        f < 65 ? 0 : f < 200 ? 1 : f < 500 ? 2 : f < 1600 ? 3 : f < 4200 ? 4 : 5
      ] += mag;
      centroid += mag * f;
      rough += Math.min(previous, mag);
      previous = mag;
      if (
        i > 3 &&
        i < N / 2 - 1 &&
        mag > 0.001 &&
        mag > Math.hypot(out[2 * i - 2], out[2 * i - 1]) / N &&
        mag > Math.hypot(out[2 * i + 2], out[2 * i + 3]) / N
      )
        partials++;
      const m = Math.log1p(mag * 300);
      change += Math.max(0, m - prev[i]);
      prev[i] = m;
      all += mag;
      if (f < 160) low += mag;
      if (f > 4000) high += mag;
      if (f > 160 && f < 3600) vocal += mag;
      if (f > 85 && f < 1100) {
        chroma[Math.round(69 + 12 * Math.log2(f / 440)) % 12] += mag;
        if (mag > peak) {
          peak = mag;
          hz = f;
        }
      }
    }
    const weights = bands.map((x) => x / (all + 0.0001));
    frames.push({
      bands: weights,
      chroma: Array.from(chroma),
      rough: clamp((rough / (all + 0.0001) - 0.38) * 1.9),
      centroid: clamp(centroid / (all + 0.001) / 5000),
      harmonics: clamp(partials / 21),
      formants:
        clamp(Math.sqrt(weights[2] * weights[3]) * 4) *
        clamp(weights[4] * 6) *
        clamp((partials - 1) / 5),
    });
    energy.push(Math.sqrt(sum / N));
    flux.push(change);
    bass.push(low / (all + 0.001));
    pitch.push(hz);
    tone.push(chroma.indexOf(Math.max(...chroma)) / 11);
    texture.push(high / (all + 0.001));
    voice.push(
      clamp((vocal / (all + 0.001) - 0.32) * 1.9) *
        clamp(peak * 30) *
        clamp(1 - high / (all + 0.001)),
    );
  }
  const level = distribution(energy),
    attack = distribution(flux);
  const norm = level(0.96) + 0.0001,
    threshold = attack(0.6);
  const onsets = flux.map((f) =>
    clamp((f - threshold) / (attack(0.98) - threshold + 0.01)),
  );
  const power = onsets.reduce((s, x) => s + x * x, 0);
  const corr = (lag: number) => {
    let score = 0;
    for (let i = lag; i < onsets.length; i++)
      score += onsets[i] * onsets[i - lag];
    return score / (power + 0.0001);
  };
  let lag = 0,
    confidence = 0;
  for (
    let i = Math.round((60 * fps) / 180);
    i <= Math.round((60 * fps) / 65);
    i++
  ) {
    const score =
      corr(i) + 0.38 * corr(i * 2) + 0.14 * (corr(i - 1) + corr(i + 1));
    if (score > confidence) {
      lag = i;
      confidence = score;
    }
  }
  let bpm = 0,
    anchor = 0;
  if (
    confidence > 0.46 &&
    attack(0.98) > 2.15 * attack(0.5) + 0.08 &&
    lag &&
    energy.length > fps * 3 &&
    power > 2
  ) {
    const left = corr(lag - 1),
      right = corr(lag + 1);
    const period =
      lag + (0.5 * (left - right)) / (left + right - 2 * corr(lag) || 1);
    bpm = Math.round((60 * fps) / period);
    // A syncopated ostinato can dominate the short-lag search. If a much
    // stronger repeating pair also repeats at four beats, prefer that clock
    // unless it already agrees with a two-, three- or four-beat cycle.
    let pair = 0,
      weight = 0;
    for (let k = Math.round(0.95 * fps); k <= Math.round(1.56 * fps); k++) {
      const strength =
        corr(k) +
        0.55 * Math.max(corr(2 * k - 1), corr(2 * k), corr(2 * k + 1));
      if (strength > weight) {
        weight = strength;
        pair = k;
      }
    }
    const cycles = pair / period;
    const bias = power
      ? onsets.reduce((s, n) => s + n, 0) ** 2 / (power * onsets.length)
      : 0;
    if (
      energy.length > fps * 16 &&
      corr(pair) - bias > 0.27 &&
      corr(pair) > corr(lag) * 1.27 &&
      Math.abs(cycles - Math.round(cycles)) > 0.16 &&
      weight - 1.55 * bias > 0.4
    ) {
      bpm = Math.round((120 * fps) / pair);
      lag = Math.round(pair / 2);
    }
    let best = 0;
    for (let j = 0; j < lag; j++) {
      let total = 0;
      for (let i = j; i < onsets.length; i += (60 * fps) / bpm)
        total += onsets[Math.floor(i)];
      if (total > best) {
        best = total;
        anchor = (j + 2) / fps;
      }
    }
  }
  const normalized = energy.map((v) => clamp(v / norm));
  const score = arrange({
    frames,
    energy: normalized,
    flux,
    fps,
    voice,
    pitch,
    onsets,
    bpm,
    anchor,
  });
  const hits = bassEvents(samples, rate),
    snaps = strikes(samples, rate);
  const meters = track(score.grid, hits, snaps, normalized, fps);
  let cursor = -1;
  for (let i = 0; i < score.beats.length; i++) {
    while (score.grid[cursor + 1]?.time <= i / fps) cursor++;
    score.beats[i] = cursor;
  }
  const wave = Array.from({ length: 800 }, (_, i) => {
    const n = Math.floor((i * energy.length) / 800);
    return clamp(
      mean(energy.slice(n, n + Math.ceil(energy.length / 800))) / norm,
    );
  });
  return {
    bpm,
    anchor,
    fps,
    wave,
    ...score,
    hits,
    strikes: snaps,
    meters,
    signature: normalized.reduce(
      (n, x, i) =>
        Math.imul(n ^ Math.round(x * 127 + tone[i] * 31), 16777619) >>> 0,
      2166136261,
    ),
    range: Math.round(
      20 * Math.log10((level(0.95) + 0.00001) / (level(0.1) + 0.00001)),
    ),
    rms: mean(energy),
    energy: energy.map((v) => clamp(v / norm)),
    onsets,
    pitch,
    tone,
    texture,
    bass,
    brightness: mean(texture),
    drive: mean(onsets),
    fullness: mean(energy) / norm,
  };
}
// Global timbre and rhythmic weight establish a stable visual identity.
// A smoothed section envelope moves within that identity over the track.
export function profile(r: Report) {
  const brightness = clamp(r.brightness * 2.25);
  const range = clamp(r.range / 23);
  const pulse = r.bpm ? clamp((r.bpm - 60) / 110) : 0;
  return {
    character: clamp(brightness * 0.46 + pulse * 0.3 + (1 - range) * 0.24),
    colorShift: clamp(
      brightness * 0.63 + range * 0.25 + (1 - r.fullness) * 0.12,
    ),
  };
}
export function interpret(
  r: Report | undefined,
  time: number,
  duration: number,
  live: number[],
  rms: number,
  transient: number,
) {
  const a = { ...empty };
  const i = r ? Math.floor(time * r.fps) : 0;
  const section = r
    ? Math.max(
        0,
        r.blocks.findLastIndex((b) => b.start <= time),
      )
    : 0;
  const cue = r?.cues[Math.floor(i / r.hop)];
  const tempo = cue?.tempo ?? 0;
  const rhythmic = rhythmPhase(r?.grid ?? [], time, tempo);
  const phase = rhythmic.phase;
  const energy = clamp(
    (r?.energy[i] ?? clamp(rms * 6)) * 0.58 +
      clamp(rms / (0.02 + (r?.rms ?? 0.1) * 1.4)) * 0.42,
  );
  const onset = clamp(Math.max(transient, r?.onsets[i] ?? 0));
  const [sub, bass, mid, treble] = live;
  const texture = clamp((r?.texture[i] ?? 0) * 2 + 0.45 * treble);
  const movement = clamp(energy * 0.4 + onset * 0.36 + bass * 0.26);
  const tension = clamp(energy * 0.5 + texture * 0.3 + onset * 0.2);
  const calm = clamp(1 - movement * 0.85 - texture * 0.36);
  const aggression = clamp(onset * 0.47 + bass * 0.27 + texture * 0.35);
  const melancholy = calm * (1 - texture) * (0.5 + 0.5 * mid);
  const euphoria = clamp(energy * (0.4 + texture) + movement * 0.24);
  // Keep the conservative voice-like detector, but do not discard its
  // time-varying envelope merely because a half-second phrase was rejected.
  // These are acoustic estimates, not isolated vocals.
  const pos = Math.max(0, time * (r?.fps ?? 0));
  const v0 = r?.voice[Math.floor(pos)] ?? 0;
  const v1 = r?.voice[Math.ceil(pos)] ?? v0;
  const frameVoice = v0 + (v1 - v0) * (pos - Math.floor(pos));
  const voice = clamp(
    Math.max(cue?.vocal ?? 0, clamp((frameVoice - 0.1) / 0.9) * 0.85),
  );
  const auto = r ? profile(r) : { character: 0, colorShift: 0 };
  const arc = r
    ? clamp(0.45 * (time / duration || 0) + 0.55 * r.blocks[section].power)
    : 0;
  return {
    ...a,
    snap: r ? bassPulse(r.strikes, time, 176) : 0,
    lift: clamp((cue?.contour ?? 0) * (cue?.pitchConfidence ?? 0)),
    kick: r ? bassPulse(r.hits, time, tempo || r.bpm) : 0,
    lowMid: live[4] ?? 0,
    upperMid: live[5] ?? 0,
    down: rhythmic.down * (cue?.downConfidence ?? 0),
    anticipation: cue?.rise ?? 0,
    resolution: cue?.resolution ?? 0,
    mystery: calm * (1 - (cue?.chordConfidence ?? 0)) * 0.65 + 0.35 * tension,
    playful: movement * (0.32 + (cue?.syncopation ?? 0)),
    space: clamp(1 - energy * 0.65 + texture * 0.24),
    intimacy: clamp(voice * 0.72 + calm * 0.48),
    electronic: clamp(
      (cue?.tempoConfidence ?? 0) * 0.52 +
        (cue?.pulse ?? 0) * 0.4 +
        bass * 0.21,
    ),

    ...auto,
    arc,
    tempo,
    progress: duration ? time / duration : 0,
    section,
    phase,
    energy,
    beat: tempo ? rhythmic.pulse : onset,
    sub,
    bass,
    mid,
    treble,
    onset,
    voice,
    pitch: r?.pitch[i] || 0,
    tone: r?.tone[i] || 0,
    texture,
    movement,
    tension,
    calm,
    aggression,
    melancholy,
    euphoria,
    complexity: (texture + mid + movement) / 3,
    intensity: (tension + movement + energy) / 3,
    transition: r ? Math.exp(-(time - r.blocks[section].start) * 0.65) : 0,
  };
}
