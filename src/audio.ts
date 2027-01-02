import { singing, pulseFeel } from "./listen";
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
  private phrasing?: { original: Report; rate: number; score: Report };
  score(c: Config) {
    if (!this.report || !c.pulseRate || c.pulseRate === 1) return this.report;
    if (
      this.phrasing?.original !== this.report ||
      this.phrasing.rate !== c.pulseRate
    ) {
      this.phrasing = {
        original: this.report,
        rate: c.pulseRate,
        score: pulseFeel(this.report, c.pulseRate),
      };
    }
    return this.phrasing.score;
  }
  a = { ...empty };
  worker?: Worker;
  private cancelJob?: () => void;
  private fresh = true;
  job = 0;
  scan?: Worker;
  status = "";
  sourceFile?: File;
  basic?: Report;
  cancelScan() {
    this.scan?.terminate();
    this.scan = undefined;
    this.status = "";
    if (this.basic) this.report = this.basic;
    this.basic = undefined;
  }
  async detect() {
    const report = this.report;
    if (!report || this.scan) return;
    this.basic = report;
    this.status = "Preparing audio…";
    const worker = (this.scan = new Worker(
      new URL("./singing.worker.ts", import.meta.url),
      { type: "module" },
    ));
    const fail = (why: string) => {
      if (worker !== this.scan) return;
      console.warn("Vocal scan", why);
      this.cancelScan();
      this.status = "Scan unavailable. Using acoustic estimates.";
    };
    worker.onerror = (e) => fail(e.message);
    worker.onmessage = ({ data }) => {
      if (worker !== this.scan) return;
      if (data.error) {
        fail(data.error);
        return;
      }
      if (data.scores) {
        const detected = singing(report, data.scores);
        this.report = detected.phrases.length ? detected : report;
        worker.terminate();
        this.scan = undefined;
        this.status = detected.phrases.length
          ? "YAMNet · " + detected.phrases.length + " likely singing passages"
          : "YAMNet · No clear singing detected. Kept acoustic estimates.";
      } else
        this.status = "Scanning · " + Math.round(data.progress * 100) + "%";
    };
    try {
      const bytes = this.sourceFile
        ? await this.sourceFile.arrayBuffer()
        : await (await fetch(assetURL("solar-drift.mp3"))).arrayBuffer();
      if (worker !== this.scan) return;
      const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(
        bytes,
      );
      if (worker !== this.scan) return;
      const samples = new Float32Array(audio.length);
      for (let j = 0; j < audio.numberOfChannels; j++) {
        const channel = audio.getChannelData(j);
        for (let i = 0; i < samples.length; i++)
          samples[i] += channel[i] / audio.numberOfChannels;
      }
      worker.postMessage(
        {
          samples,
          url: new URL(assetURL("models/yamnet.onnx"), document.baseURI).href,
        },
        [samples.buffer],
      );
    } catch (e) {
      fail(String(e));
    }
  }
  trackId = "solar-drift";
  resetMeters() {
    this.a = { ...empty };
    this.fresh = true;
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
    this.cancelScan();
    this.sourceFile = file;
    const job = ++this.job;
    this.trackId = file ? "" : "solar-drift";
    this.report = undefined;
    this.phrasing = undefined;
    this.cancelJob?.();
    this.cancelJob = undefined;
    this.worker = undefined;
    this.resetMeters();
    if (!file) {
      const response = await fetch(assetURL("release-0.4/demo.json"));
      if (!response.ok) throw new Error("Demo analysis unavailable");
      const r: unknown = await response.json();
      if (!isCurrentReport(r)) throw new Error("Incompatible demo analysis");
      if (this.job === job) return (this.report = r);
      return;
    }
    const buffer = await file.arrayBuffer();
    const id = crypto.subtle
      ? "fft-v7:" +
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
    const report = await new Promise<Report | undefined>((resolve, reject) => {
      const worker = (this.worker = new Worker(
        new URL("./analyze.worker.ts", import.meta.url),
        { type: "module" },
      ));
      this.cancelJob = () => {
        worker.terminate();
        resolve(undefined);
      };
      worker.onmessage = (e) => {
        this.worker = this.cancelJob = undefined;
        worker.terminate();
        resolve(e.data);
      };
      worker.onerror = (e) => {
        worker.terminate();
        this.worker = this.cancelJob = undefined;
        reject(e);
      };
      worker.postMessage({ rate: audio.sampleRate, samples }, [samples.buffer]);
    });
    if (!report || job !== this.job) return;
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
    const frozen = !this.analyser || this.el.paused || this.el.seeking;
    const r = this.score(c);
    if (frozen && !r) return this.a;
    if (this.fresh || frozen) dt = 100;
    this.fresh = false;
    const s = this.spectrum,
      bin = (this.context?.sampleRate || 44100) / 4096;
    if (!frozen) this.analyser!.getByteFrequencyData(s);
    const i = Math.floor(time * (r?.fps ?? 0));
    const snapshot = r?.cues[Math.floor(i / r.hop)]?.bands;
    const band = (lo: number, hi: number) => {
      let sum = 0,
        count = 0;
      for (let i = Math.ceil(lo / bin); i < hi / bin && i < s.length; i++) {
        sum += s[i] ** 2;
        count++;
      }
      return clamp(Math.sqrt(sum / (count || 1)) / 228);
    };
    const bands = frozen
      ? [0, 1, 3, 5, 2, 4].map((j) => Math.sqrt(snapshot?.[j] ?? 0))
      : [
          band(20, 65),
          band(65, 200),
          band(500, 1600),
          band(4200, 12000),
          band(200, 500),
          band(1600, 4200),
        ];
    const a = interpret(
      this.score(c),
      time,
      this.el.duration,
      bands,
      frozen
        ? (r?.energy[i] ?? 0) * (r?.rms ?? 0)
        : this.meter
          ? this.rms
          : bands[1] * 0.14,
      frozen ? 0 : this.transient,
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

    this.a.snap = a.snap * strength;
    a.voice *= c.vocal;
    a.onset *= c.rhythm;
    // Preserve the exact phase and fast musical envelope; smoothing the beat
    // a second time used to add an avoidable delay.
    this.a.beat = clamp(a.beat * strength, 0, 1.45);
    this.a.down = clamp(a.down * strength, 0, 1.45);
    a.bass = (a.bass * 0.55 + a.sub * 0.25 + this.a.beat * 0.2) * c.rhythm;
    for (const key of Object.keys(a) as (keyof typeof a)[]) {
      if (key === "snap" || key === "kick" || key === "beat" || key === "down")
        continue;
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
          : key === "voice"
            ? a.voice > this.a.voice
              ? 0.075
              : 0.24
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
