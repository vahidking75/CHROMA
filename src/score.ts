import { clamp } from "./model";
const mean = (v: number[]) => v.reduce((s, n) => s + n, 0) / (v.length || 1);
const avg = (v: number[], i: number, j: number) =>
  mean(v.slice(Math.max(i, 0), j));
const notes = "C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
export interface BandFrame {
  bands: number[];
  chroma: number[];
  rough: number;
  centroid: number;
  harmonics: number;
  formants: number;
}
type Data = {
  energy: number[];
  pitch: number[];
  onsets: number[];
  flux: number[];
  voice: number[];
  frames: BandFrame[];
  fps: number;
  bpm: number;
  anchor: number;
};
function rhythm(d: Data) {
  const { fps, onsets, flux } = d,
    span = Math.round(4 * fps);
  const grid: { time: number; down: boolean; accent: number }[] = [];
  const windows = [];
  for (let k = 0; k < onsets.length; k += span) {
    const left = Math.max(0, k - span),
      right = Math.min(onsets.length, k + 2 * span);
    const attack = flux.slice(left, right).sort((a, b) => a - b);
    const contrast =
      attack[Math.floor(attack.length * 0.98)] /
      (0.03 + attack[Math.floor(attack.length * 0.5)]);
    const score = (l: number) => {
      let both = 0,
        a = 0,
        b = 0;
      for (let i = left + l; i < right; i++) {
        both += onsets[i] * onsets[i - l];
        a += onsets[i] ** 2;
        b += onsets[i - l] ** 2;
      }
      return both / Math.sqrt(a * b + 0.01);
    };
    let best = 0,
      lag = 0;
    for (let l = Math.round(fps / 3); l <= Math.round(fps * 0.94); l++) {
      const val =
        score(l) +
        0.32 * score(2 * l) +
        0.11 * (score(l - 1) + score(l + 1)) +
        0.09 * Math.exp(-Math.abs(l - (60 * fps) / (d.bpm || 110)));
      if (val > best) {
        lag = l;
        best = val;
      }
    }
    const prior = (60 * fps) / (d.bpm || 110);
    const nearby = (n: number) =>
      Math.max(
        score(Math.round(n)),
        score(Math.round(n) - 1),
        score(Math.round(n) + 1),
      );
    const cycle = d.bpm
      ? Math.max(nearby(2 * prior), nearby(3 * prior), nearby(4 * prior))
      : 0;
    const consistent =
      !!d.bpm &&
      cycle > 0.4 &&
      contrast > 2.1 &&
      (nearby(prior) > 0.32 || cycle > nearby(lag) * 1.17);
    const confidence = Math.max(
      consistent ? clamp((cycle - 0.22) * 1.3) : 0,
      clamp((best - 0.34) * 1.25) * clamp((contrast - 1.8) / 1.4),
    );
    const offset = clamp(
      (0.5 * (score(lag - 1) - score(lag + 1))) /
        (score(lag - 1) + score(lag + 1) - 2 * score(lag) || 1),
      -0.5,
      0.5,
    );
    const local = Math.round((fps * 60) / (lag + offset));
    const bpm =
      confidence > 0.3 &&
      right - left > fps * 3 &&
      avg(d.energy, k, k + span) > 0.035
        ? (consistent && best < 0.84 && cycle > nearby(lag) * 1.12) ||
          Math.abs(local - d.bpm) <= 2
          ? d.bpm
          : local
        : 0;
    const period = (60 * fps) / (bpm || 1);
    let anchor = 0,
      max = 0;
    if (bpm) {
      for (let j = 0; j < period; j++) {
        let sum = 0;
        for (let t = left + j; t < right; t += period)
          sum += onsets[Math.floor(t)];
        if (sum > max) {
          max = sum;
          anchor = left + j + 1.5;
        }
      }
      const last = grid.at(-1);
      if (
        last &&
        Math.abs(
          (last.time * fps - anchor) / period -
            Math.round((last.time * fps - anchor) / period),
        ) < 0.16
      )
        anchor = last.time * fps;
    }
    let weak = 0,
      strong = 0;
    const accents = [0, 0, 0, 0];
    if (bpm)
      for (let i = left; i < right; i++) {
        const pos = (i + 1.5 - anchor) / period,
          nearest = Math.round(pos);
        if (Math.abs(pos - nearest) < 0.17) {
          strong += onsets[i];
          accents[((nearest % 4) + 4) % 4] +=
            onsets[i] * (1 + d.frames[i].bands[1] * 3);
        } else weak += onsets[i];
      }
    const down = accents.indexOf(Math.max(...accents));
    // Fold transient energy into a local four-beat template. The two lanes
    // describe spectral weight, without assigning drum names.
    const lowHits = Array(16).fill(0) as number[],
      highHits = lowHits.slice();
    if (bpm)
      for (let i = left; i < right; i++) {
        const place =
          ((Math.round(4 * ((i + 1.5 - anchor) / period - down)) % 16) + 16) %
          16;
        const [sub, low, , , upper, high] = d.frames[i].bands;
        lowHits[place] += onsets[i] * (sub + low);
        highHits[place] += onsets[i] * (upper + high);
      }
    const norm = Math.max(0.01, ...lowHits, ...highHits);
    const pattern = lowHits.map((v, j) => [v / norm, highHits[j] / norm]);
    const density =
      pattern.filter(([a, b]) => Math.max(a, b) > 0.24).length / 16;
    if (bpm)
      for (
        let n = Math.ceil((k - anchor) / period);
        anchor + n * period < Math.min(k + span, right);
        n++
      ) {
        const t = anchor + n * period;
        if (t / fps - (grid.at(-1)?.time ?? -2) < (period * 0.66) / fps)
          continue;
        grid.push({
          time: t / fps,
          down: (n - down) % 4 === 0,
          accent: Math.max(
            0,
            ...onsets.slice(Math.max(0, Math.floor(t) - 3), Math.floor(t) + 2),
          ),
        });
      }
    windows.push({
      start: k / fps,
      bpm,
      pattern,
      density,
      confidence: bpm ? confidence : 0,
      downConfidence:
        confidence * clamp(Math.max(...accents) / (mean(accents) + 0.01) - 1),
      syncopation: weak / (strong + weak + 0.001),
    });
  }
  return { grid, windows, span };
}
function harmony(pc: number[]) {
  const total = pc.reduce((s, n) => s + n, 0);
  let first = 0,
    second = 0,
    name = "";
  for (let root = 0; root < 12; root++)
    for (const third of [3, 4]) {
      const triad = [pc[root], pc[(root + third) % 12], pc[(root + 7) % 12]];
      const score =
        (triad[0] * 1.12 + triad[1] + triad[2] + Math.min(...triad) * 2) /
        (total + 0.00001);
      if (score > first) {
        second = first;
        first = score;
        name = notes[root] + (third === 3 ? "m" : "");
      } else second = Math.max(second, score);
    }
  const confidence = clamp((first - 0.47) * 1.8) * clamp((first - second) * 12);
  return { chord: confidence > 0.16 ? name : "", chordConfidence: confidence };
}
export function arrange(d: Data) {
  const { energy, pitch, frames, onsets, fps } = d;
  const { grid, windows, span } = rhythm(d);
  const beats = Array.from({ length: energy.length }, () => -1);
  let cursor = -1;
  for (let i = 0; i < beats.length; i++) {
    while (grid[cursor + 1]?.time <= i / fps) cursor++;
    beats[i] = cursor;
  }
  const hop = Math.round(0.5 * fps);
  const phrases = [] as {
    start: number;
    end: number;
    confidence: number;
    peak: number;
  }[];
  let first = -1,
    last = 0;
  // Require a pitched, spectrally structured midrange with a changing envelope.
  // A single pure sustained tone should not pass the voice gate.
  const voice = d.voice.map((v, i) => {
    const f = frames[i],
      lo = Math.max(0, i - 10),
      near = pitch.slice(lo, i + 9).filter((x) => x > 90);
    const continuity =
      near.filter((h) => Math.abs(h - pitch[i]) < pitch[i] * 0.16).length / 19;
    const variation = Math.abs(energy[i] - avg(energy, lo, i + 8));
    return (
      clamp(v * 0.38 + f.formants * 0.42 + 0.2 * continuity) *
      clamp(f.formants * 2) *
      clamp((1 - f.bands[5]) * 1.25) *
      clamp(energy[i] * 5) *
      (0.74 + clamp(variation * 4) * 0.26)
    );
  });
  for (let i = 0; i <= voice.length; i++) {
    if (voice[i] > 0.32) {
      if (first < 0) first = i;
      last = i;
    }
    if (first >= 0 && (i - last > 0.24 * fps || i === voice.length)) {
      if (last - first > 0.2 * fps) {
        // A nearly continuous ridge without breath gaps is more likely to be
        // a pad or string section. Be conservative with high noisy attacks too.
        const duration = (last - first + 1) / fps;
        const duty =
          voice.slice(first, last + 1).filter((v) => v > 0.32).length /
          (last - first + 1);
        const certainty =
          1 - 0.82 * clamp((duration - 3) / 3) * clamp((duty - 0.66) / 0.23);
        for (let j = first; j <= last; j++)
          voice[j] *=
            certainty * (1 - 0.65 * clamp((frames[j].centroid - 0.47) * 3));
        const part = voice.slice(first, last + 1);
        if (mean(part) > 0.23)
          phrases.push({
            start: first / fps,
            end: (last + 1) / fps,
            confidence: Math.min(0.78, mean(part)),
            peak: part.reduce((a, b) => Math.max(a, b), 0),
          });
      }
      first = -1;
    }
  }
  let prev: { tonal: number[]; tension: number } | undefined;
  const cues = [];
  let previousSpeed = 0,
    distance = 0,
    pi = 0;
  for (let i = 0; i < energy.length; i += hop) {
    const end = i + hop,
      segment = frames.slice(i, end);
    const power = avg(energy, i, end),
      pulse = avg(onsets, i, end);
    const pc = Array.from({ length: 12 }, (_, k) =>
      mean(segment.map((f) => f.chroma[k])),
    );
    const { chord, chordConfidence } = harmony(pc);
    const notesHere = pitch.slice(i, end).filter((x) => x > 85);
    const rough = mean(segment.map((f) => f.rough)),
      bright = mean(segment.map((f) => f.centroid));
    const richness = mean(segment.map((f) => f.harmonics));
    const contour =
      notesHere.length > 4
        ? clamp(Math.log2(notesHere.at(-1)! / notesHere[0]), -1, 1)
        : 0;
    const sustained =
      notesHere.length > hop * 0.72 &&
      notesHere.filter((v) => Math.abs(v - mean(notesHere)) < v * 0.08).length >
        hop * 0.65;
    const bands = Array.from({ length: 6 }, (_, j) =>
      mean(segment.map((f) => f.bands[j])),
    );
    const pitchConfidence =
      clamp(notesHere.length / hop) *
      clamp(Math.max(...pc) / (mean(pc) * 5 + 0.00001));
    const tonal = pc.map((x) => x / (mean(pc) * 12 + 0.0001));

    const shift = prev
      ? tonal.reduce((s, n, j) => s + Math.abs(n - prev!.tonal[j]), 0) * 0.5
      : 0;
    const tension = clamp(
      0.42 * rough + 0.55 * shift + 0.25 * (1 - chordConfidence) * power,
    );
    const ahead = avg(energy, i + hop, i + hop * 5);
    const delta = power - avg(energy, Math.max(0, i - 3 * hop), i);
    const style = windows[Math.floor(i / span)];
    while (phrases[pi]?.end < i / fps) pi++;
    const vocal =
      phrases[pi]?.start < end / fps ? Math.min(0.78, avg(voice, i, end)) : 0;
    const quiet = power < 0.045;
    // Integrate tempo rather than multiplying absolute time by a new
    // BPM at each boundary. Linear speed ramps give continuous velocity.
    const tempoRate = clamp((style.bpm || d.bpm || 96) / 112, 0.56, 1.78);
    const goal = quiet
      ? 0.12
      : tempoRate * (0.46 + 0.58 * power + 0.37 * pulse + 0.22 * bright);
    const flow = previousSpeed || goal;
    const endFlow = flow + (goal - flow) * 0.77;
    previousSpeed = endFlow;
    cues.push({
      start: i / fps,
      pitchConfidence,
      rhythmDensity: style.density,
      distance,
      flow,
      endFlow,
      tonal,
      bands,
      contour,
      rough,
      bright,
      richness,
      power,
      pulse,
      vocal,
      quiet,
      sustained,
      delta,
      chord,
      chordConfidence,
      tension,
      resolution: Math.max(0, (prev?.tension ?? 0) - tension),
      rise: clamp((ahead - power) * 2.6),
      shift,
      syncopation: style.syncopation,
      tempo: style.bpm,
      tempoConfidence: style.confidence,
      downConfidence: style.downConfidence,
    });
    prev = { tonal, tension };
    distance += (0.5 * (flow + endFlow) * hop) / fps;
  }
  type Block = {
    start: number;
    power: number;
    kind: string;
    confidence: number;
    motif: number;
    returning: boolean;
    end: number;
    voice: number;
    texture: number;
    sync: number;
  };
  const blocks: Block[] = [],
    signatures: number[][] = [];
  let start = 0;
  for (let j = 1; j <= cues.length; j++) {
    const c = cues[j],
      count = j - start;
    const length = c?.tempo ? Math.round(((960 / c.tempo) * fps) / hop) : 17;
    const jump = c
      ? Math.abs(c.delta) +
        0.3 * c.shift +
        Math.abs(c.bright - cues[j - 1].bright)
      : 1;
    if (c && (count < 7 || (jump < 0.4 && count < length))) continue;
    const region = cues.slice(start, j),
      power = mean(region.map((v) => v.power)),
      voice = mean(region.map((v) => v.vocal)),
      texture = mean(region.map((v) => v.bright));
    const delta = power - (blocks.at(-1)?.power ?? power);
    const signature = [
      ...Array.from(
        { length: 12 },
        (_, n) => mean(region.map((v) => v.tonal[n])) * 2,
      ),
      ...Array.from(
        { length: 6 },
        (_, n) => region[Math.floor((n * count) / 6)].contour * 0.32,
      ),
      texture,
      power * 0.4,
    ];
    let nearest = -1,
      dist = 0.21;
    for (
      let k = Math.max(0, signatures.length - 128);
      k < signatures.length - 1;
      k++
    ) {
      const dif = signatures[k].reduce(
        (s, v, i) => s + (v - signature[i]) ** 2,
        0,
      );
      if (dif < dist) {
        dist = dif;
        nearest = k;
      }
    }
    signatures.push(signature);
    const returning = nearest >= 0 && power > 0.12;
    const motif = returning ? blocks[nearest].motif : blocks.length;
    const slope =
      mean(region.slice(-3).map((v) => v.power)) -
      mean(region.slice(0, 3).map((v) => v.power));
    const kind = !start
      ? "Intro"
      : !c && slope < -0.08
        ? "Ending"
        : power < 0.05
          ? "Silence"
          : delta > 0.22 && power > 0.54
            ? "Drop"
            : slope > 0.16
              ? "Build"
              : delta < -0.22
                ? "Break"
                : returning && power > 0.6
                  ? "Chorus-like"
                  : returning
                    ? "Reprise"
                    : voice > 0.25
                      ? "Verse-like"
                      : region.filter((v) => v.sustained).length > count * 0.58
                        ? "Solo-like"
                        : blocks.length > 2 && jump > 0.42
                          ? "Bridge-like"
                          : "Flow";
    const confidence = kind.endsWith("like")
      ? 0.34
      : kind === "Silence"
        ? 0.95
        : returning
          ? clamp(0.79 - dist)
          : clamp(0.3 + Math.abs(delta) + Math.abs(slope), 0.23, 0.82);
    blocks.push({
      start: cues[start].start,
      end: (j * hop) / fps,
      power,
      kind,
      confidence,
      returning,
      motif,
      voice,
      texture,
      sync: mean(region.map((v) => v.syncopation)),
    });
    start = j;
  }
  return { grid, windows, hop, cues, phrases, blocks, voice, beats };
}
