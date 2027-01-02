import * as ort from "onnxruntime-web/wasm";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import FFT from "fft.js";

// AudioSet YAMNet front end. A ring holds 96 frames, with half-patch overlap.
const fft = new FFT(512);
const window = Float32Array.from(
  { length: 400 },
  (_, i) => 0.5 - 0.5 * Math.cos((i * Math.PI) / 200),
);
const mel = (hz: number) => Math.log1p(hz / 700);
const weights = Array.from({ length: 257 }, (_, i) => {
  const x = (65 * (mel((i * 16000) / 512) - mel(125))) / (mel(7500) - mel(125));
  return { k: Math.floor(x), u: x - Math.floor(x) };
});
async function run(samples: Float32Array, url: string) {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href };
  const session = await ort.InferenceSession.create(url, {
    executionProviders: ["wasm"],
  });
  try {
    const input = new Float32Array(512),
      out = fft.createComplexArray(),
      patch = new Float32Array(96 * 64);
    const n = 1 + Math.max(0, Math.ceil((samples.length - 15600) / 7680));
    const result: number[] = [];
    for (let p = 0; p < n; p++) {
      if (p) patch.copyWithin(0, 48 * 64);
      for (let j = p ? 48 : 0; j < 96; j++) {
        const start = p * 7680 + j * 160;
        for (let i = 0; i < 400; i++)
          input[i] = (samples[start + i] || 0) * window[i];
        fft.realTransform(out, input);
        const row = patch.subarray(j * 64, (j + 1) * 64);
        row.fill(0);
        for (let i = 4; i <= 240; i++) {
          const { k, u } = weights[i],
            mag = Math.sqrt(out[i * 2] ** 2 + out[i * 2 + 1] ** 2);
          if (k > 0 && k <= 64) row[k - 1] += (1 - u) * mag;
          if (k >= 0 && k < 64) row[k] += u * mag;
        }
        for (let k = 0; k < 64; k++) row[k] = Math.log(0.001 + row[k]);
      }
      const features = new ort.Tensor("float32", patch, [1, 96, 64]);
      const { scores } = await session.run({ patches: features });
      const a = scores.data as Float32Array;
      result.push(
        Math.max(a[24], a[25], a[26], a[27], a[29], a[30], a[31], a[32]),
      );
      scores.dispose();
      features.dispose();
      if (!(p % 5)) postMessage({ progress: (p + 1) / n });
    }
    return result;
  } finally {
    await session.release();
  }
}
onmessage = ({ data }) =>
  run(data.samples, data.url)
    .then((scores) => postMessage({ scores }))
    .catch((e) => postMessage({ error: String(e) }));
