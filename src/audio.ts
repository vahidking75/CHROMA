import { assetURL } from "./assets";
import { get, set, keys, del } from "idb-keyval";
import { empty, clamp, type Config } from "./model";
import { interpret, isCurrentReport, type Report } from "./analysis";
export class Music {
  volume = 0.78;
  el = new Audio(assetURL("solar-drift.mp3"));
  context?: AudioContext;
  meter?: AudioWorkletNode;
  analyser?: AnalyserNode;
  monitor?: GainNode;
  mix?: MediaStreamAudioDestinationNode;
  spectrum = new Uint8Array(2048);
  rms = 0;
  last = 0;
  transient = 0;
  report?: Report;
  a = { ...empty };
  worker?: Worker;
  job = 0;
  trackId = "solar-drift";
  resetMeters() {
    this.a = { ...empty };
    this.rms = this.last = this.transient = 0;
  }
  async connect() {
    if (!this.context) {
      const ac = (this.context = new AudioContext());
      const source = ac.createMediaElementSource(this.el);
      const node = (this.analyser = ac.createAnalyser());
      node.fftSize = 4096;
      node.smoothingTimeConstant = 0.68;
      this.monitor = ac.createGain();
      source.connect(node).connect(this.monitor).connect(ac.destination);
      if (ac.createMediaStreamDestination) {
        this.mix = ac.createMediaStreamDestination();
        node.connect(this.mix);
      }
      ac.audioWorklet
        ?.addModule(assetURL("meter.js"))
        .then(() => {
          this.meter = new AudioWorkletNode(ac, "level-meter", {
            numberOfOutputs: 0,
          });
          this.meter.port.onmessage = (e) => {
            this.rms = e.data;
            this.transient = Math.max(
              this.transient,
              clamp((this.rms - this.last) * 6),
            );
            this.last = this.last * 0.84 + this.rms * 0.16;
          };
          node.connect(this.meter);
        })
        .catch(() => {});
    }
    if (this.context.state !== "running") await this.context.resume();
  }
  async analyze(file?: File) {
    const job = ++this.job;
    this.trackId = file ? "" : "solar-drift";
    this.report = undefined;
    this.worker?.terminate();
    this.a = { ...empty };
    if (!file) {
      const response = await fetch(assetURL("release-0.2/demo.json"));
      if (!response.ok) throw new Error("Demo analysis unavailable");
      const r: unknown = await response.json();
      if (!isCurrentReport(r)) throw new Error("Incompatible demo analysis");
      if (this.job === job) return (this.report = r);
      return;
    }
    const buffer = await file.arrayBuffer();
    const id = crypto.subtle
      ? "fft-v6:" +
        Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
        ).join("-")
      : null;
    const cached = id
      ? await get<Report>(id).catch(() => undefined)
      : undefined;
    if (job !== this.job) return;
    this.trackId =
      id?.split(":")[1] ?? [file.name, file.size, file.lastModified].join("-");
    if (isCurrentReport(cached)) return (this.report = cached);
    const audio = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(
      buffer,
    );
    if (job !== this.job) return;
    const samples = audio.getChannelData(0).slice();
    if (audio.numberOfChannels > 1) {
      const right = audio.getChannelData(1);
      for (let j = 0; j < samples.length; j++)
        samples[j] = (samples[j] + right[j]) * 0.5;
    }
    const report = await new Promise<Report>((resolve, reject) => {
      const worker = (this.worker = new Worker(
        new URL("./analyze.worker.ts", import.meta.url),
        { type: "module" },
      ));
      worker.onmessage = (e) => {
        worker.terminate();
        resolve(e.data);
      };
      worker.onerror = reject;
      worker.postMessage({ rate: audio.sampleRate, samples }, [samples.buffer]);
    });
    if (job !== this.job) return;
    if (id)
      keys<string>()
        .then(async (list) => {
          const old = list.filter((k) => k.startsWith("fft-"));
          if (old.length >= 6) await del(old[0]);
          await set(id, report);
        })
        .catch(() => {});
    return (this.report = report);
  }
  read(c: Config, dt: number, time = this.el.currentTime) {
    if (!this.analyser || this.el.paused) return this.a;
    const s = this.spectrum,
      bin = this.context!.sampleRate / 4096;
    this.analyser.getByteFrequencyData(s);
    const band = (lo: number, hi: number) => {
      let sum = 0,
        count = 0;
      for (let i = Math.ceil(lo / bin); i < hi / bin && i < s.length; i++) {
        sum += s[i] ** 2;
        count++;
      }
      return clamp(Math.sqrt(sum / (count || 1)) / 228);
    };
    const bands = [
      band(20, 65),
      band(65, 200),
      band(500, 1600),
      band(4200, 12000),
      band(200, 500),
      band(1600, 4200),
    ];
    const a = interpret(
      this.report,
      time,
      this.el.duration,
      bands,
      this.meter ? this.rms : bands[1] * 0.14,
      this.transient,
    );
    this.transient *= Math.exp(-dt * 52);
    const strength =
      clamp(c.sensitivity * c.rhythm, 0, 1.45) *
      (c.reduced ? 0.14 : c.safe ? 0.32 : 1);
    this.a.kick = this.report
      ? a.kick * strength
      : Math.max(
          this.a.kick * Math.exp(-dt * 10),
          clamp(a.bass - this.a.bass) * strength,
        );

    a.voice *= c.vocal;
    a.onset *= c.rhythm;
    // Preserve the exact phase and fast musical envelope; smoothing the beat
    // a second time used to add an avoidable delay.
    this.a.beat = clamp(a.beat * strength, 0, 1.45);
    this.a.down = clamp(a.down * strength, 0, 1.45);
    a.bass = (a.bass * 0.55 + a.sub * 0.25 + this.a.beat * 0.2) * c.rhythm;
    for (const key of Object.keys(a) as (keyof typeof a)[]) {
      if (key === "kick" || key === "beat" || key === "down") continue;
      if (["character", "colorShift", "arc"].includes(key)) {
        this.a[key] +=
          ((c.auto ? a[key] : 0) - this.a[key]) * (1 - Math.exp(-dt / 2.4));
      } else if (
        ["phase", "tempo", "section", "pitch", "progress"].includes(key)
      )
        this.a[key] = a[key];
      else {
        const tau = ["beat", "onset"].includes(key)
          ? 0.065
          : key === "voice" ? (a.voice > this.a.voice ? 0.075 : 0.24)
          : ["tone", "calm", "tension"].includes(key)
            ? 0.48
            : 0.16;
        const value = clamp(a[key] * c.sensitivity, 0, c.safe ? 0.6 : 1.4);
        this.a[key] +=
          (value - this.a[key]) *
          (1 - Math.exp(-dt / (tau * c.fluidity * (c.safe ? 3 : 1))));
      }
    }
    return this.a;
  }
}
