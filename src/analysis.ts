import FFT from "fft.js";
import { clamp, empty } from "./model";
const mean = (xs: number[]) =>
  xs.reduce((v, x) => v + x, 0) / Math.max(xs.length, 1);
function distribution(xs: number[]) {
  const sorted = xs.slice().sort((a, b) => a - b);
  return (q: number) => sorted[Math.floor((xs.length - 1) * q)] || 0;
}
export type Report = ReturnType<typeof analyze>;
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
  const blocks = [] as { start: number; power: number; kind: string }[];
  const span = Math.round(fps * (bpm ? 960 / bpm : 8));
  for (let i = 0; i < energy.length; i += span) {
    const current = mean(energy.slice(i, i + span)) / norm,
      delta = current - (blocks.at(-1)?.power ?? current);
    blocks.push({
      start: i / fps,
      power: current,
      kind:
        i === 0
          ? "Opening"
          : delta > 0.22
            ? "Surge"
            : delta < -0.18
              ? "Break"
              : current > 0.78
                ? "Peak"
                : current < 0.34
                  ? "Quiet"
                  : delta > 0.07
                    ? "Build"
                    : "Flow",
    });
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
    blocks,
    range: Math.round(
      20 * Math.log10((level(0.95) + 0.00001) / (level(0.1) + 0.00001)),
    ),
    rms: mean(energy),
    energy: energy.map((v) => clamp(v / norm)),
    onsets,
    pitch,
    voice,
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
  const phase = r?.bpm ? (((time - r.anchor) * r.bpm) / 60 + 2) % 1 : 0;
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
  const voice = r?.voice[i] || 0;
  const auto = r ? profile(r) : { character: 0, colorShift: 0 };
  const arc = r
    ? clamp(0.45 * (time / duration || 0) + 0.55 * r.blocks[section].power)
    : 0;
  return {
    ...a,
    ...auto,
    arc,
    tempo: r?.bpm || 0,
    progress: duration ? time / duration : 0,
    section,
    phase,
    energy,
    beat: r?.bpm ? Math.exp(-phase * 7) * energy : onset,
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
