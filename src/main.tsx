import { assetURL } from "./assets";
import { persian } from "./worlds/choreography";
import { Gallery, Journeys, thumb } from "./Discovery";
import { families, personalities } from "./genome";
import type { Tape } from "./journey";
import { Orbit, Square, Layers2 } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  Upload,
  Download,
  Heart,
  SlidersHorizontal,
  AudioLines,
  Maximize,
  Minimize,
  Bookmark,
  Check,
  X,
  ChevronDown,
  Shuffle,
  Sparkles,
  Trash2,
  Plus,
  Music2,
  Ratio,
  RotateCcw,
  Activity,
  FolderOpen,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
import "./style.css";
import { Player } from "./Player";
import { Studio, scenePalettes } from "./engine";
import { Music } from "./audio";
import { mime, record } from "./record";
import {
  clamp,
  defaults,
  worlds,
  hints,
  palettes,
  random,
  time,
  type Config,
} from "./model";

const music = new Music();
const panels = [
  "Creative controls",
  "Color palette",
  "Music analysis",
  "Composition",
  "Presets",
  "Visualizers",
  "Import audio",
  "Export video",
  "Journeys",
] as const;
const tools = [SlidersHorizontal, null, AudioLines, Ratio];
const controls = {
  sensitivity: "Musical sensitivity",
  intensity: "Intensity",
  complexity: "Complexity",
  speed: "Motion speed",
  fluidity: "Fluidity",
  vocal: "Vocal influence",
  rhythm: "Rhythm influence",
  density: "Density",
  camera: "Camera motion",
  touch: "Touch strength",
};
const mobileMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const initial = { ...defaults, reduced: mobileMotion };
const ratios: Record<string, number> = {
  "9:16": 9 / 16,
  "1:1": 1,
  "16:9": 16 / 9,
  "4:5": 0.8,
};
type Preset = { name: string; c: Config };
const presetKey = (c: Config) => JSON.stringify(c);
function slider(
  label: string,
  value: number,
  update: (v: number) => void,
  min = 0,
  max = 2,
) {
  return (
    <label className="slider">
      <span>
        {label}
        <small>{Math.round(value * 100)}%</small>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step=".01"
        style={{
          backgroundSize: (100 * (value - min)) / (max - min) + "% 100%",
        }}
        value={value}
        onChange={(e) => update(+e.target.value)}
      />
    </label>
  );
}
function switcher(title: string, active: boolean, go: () => void) {
  return (
    <button
      className="switcher"
      role="switch"
      aria-checked={active}
      onClick={go}
    >
      {title}
      <i className={active ? "switch checked" : "switch"} />
    </button>
  );
}
function Inspector({ studio }: { studio?: Studio }) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const id = setInterval(() => refresh((n) => n + 1), 140);
    return () => clearInterval(id);
  }, []);
  const { report: r, a } = music;
  return (
    <>
      <div className="metrics">
        <div>
          Tempo<b>{r?.bpm ? r.bpm + " BPM" : "—"}</b>
        </div>
        <div>
          Dynamic range<b>{r ? r.range + " dB" : "—"}</b>
        </div>
      </div>
      <p>
        {r
          ? "Tempo, section, vocal and mood readings are estimates. Other instruments may resemble voices."
          : "Offline analysis unavailable or in progress. Live levels respond during playback."}
      </p>
      {studio?.direction && r && (
        <div className="direction">
          <h3>Artistic direction</h3>
          <b>{studio.direction.stage}</b>
          <p>
            {studio.direction.event?.name || "Following the score"} · Motif{" "}
            {studio.direction.motif + 1}
            {studio.direction.returning ? " revisited" : ""}
          </p>
          {(() => {
            const q = studio.direction!.phrase,
              pct = (n: number) => Math.round(n * 100) + "%";
            return (
              q && (
                <>
                  <div>
                    Local pulse{" "}
                    <span>
                      {q.tempo
                        ? q.tempo + " BPM · " + pct(q.tempoConfidence)
                        : "Uncertain"}
                    </span>
                  </div>
                  <div>
                    Chord{" "}
                    <span>
                      {q.chord
                        ? q.chord + " · " + pct(q.chordConfidence)
                        : "Uncertain"}
                    </span>
                  </div>
                  <div>
                    Offbeat energy <span>{pct(q.syncopation)}</span>
                  </div>
                  <div>
                    Vocal-like phrases <span>{r.phrases.length}</span>
                  </div>
                  <div>
                    Section estimate{" "}
                    <span>
                      {r.blocks[studio.direction!.part]?.kind} ·{" "}
                      {pct(r.blocks[studio.direction!.part]?.confidence ?? 0)}
                    </span>
                  </div>
                  <p>
                    Percentages beside estimates indicate signal strength or
                    confidence. No stems are separated.
                  </p>
                </>
              )
            );
          })()}
        </div>
      )}
      <h3>Live response</h3>
      {(
        [
          "sub",
          "bass",
          "kick",
          "lowMid",
          "mid",
          "upperMid",
          "treble",
          "energy",
          "voice",
          "tension",
          "calm",
          "movement",
          "mystery",
          "playful",
          "intimacy",
          "space",
        ] as const
      ).map((k) => (
        <div className="meter" key={k}>
          {k === "sub"
            ? "Sub-bass"
            : k === "lowMid"
              ? "Low mid"
              : k === "upperMid"
                ? "Upper mid"
                : k}
          <span>
            <i style={{ width: 100 * clamp(a[k]) + "%" }} />
          </span>
        </div>
      ))}
      <p>
        Strongest tone {a.pitch ? Math.round(a.pitch) + " Hz" : "—"} ·{" "}
        {music.el.paused
          ? "Paused"
          : a.aggression > 0.62
            ? "Driving"
            : a.euphoria > 0.53
              ? "Uplifting"
              : a.calm > 0.56
                ? "Calm"
                : "Flowing"}
      </p>
      {r && (
        <>
          <h3>Sections</h3>
          <div className="segments">
            {r.blocks.map((b, i) => (
              <button
                key={i}
                className={a.section === i ? "selected" : ""}
                onClick={() => (music.el.currentTime = b.start)}
              >
                {time(b.start)} {b.kind}
              </button>
            ))}
          </div>
        </>
      )}
      <h3>Performance</h3>
      <p>
        {studio?.fps || "—"} FPS · {studio?.canvas.width} ×{" "}
        {studio?.canvas.height} ·{" "}
        {studio?.gl &&
        !studio.softwarePath &&
        (studio.scene < 2 || studio.scene === 6)
          ? "WebGL2"
          : "Canvas 2D"}
        <br />
        {studio?.config.quality} quality ·{" "}
        {music.meter
          ? "AudioWorklet"
          : music.context
            ? "Web Audio"
            : "Audio idle"}
      </p>
    </>
  );
}
function App() {
  const [c, config] = useState(initial),
    [panel, show] = useState(-1),
    [immersive, focus] = useState(false);
  const [tapes, storeTapes] = useState<Tape[]>([]);
  const [mode, modeSet] = useState<"free" | "replay" | "record">("free");
  const recent = useRef<number[]>([]);
  const [playing, play] = useState(false),
    [title, name] = useState(""),
    [status, notify] = useState(""),
    [busy, loading] = useState(false);
  const [presets, save] = useState<Preset[]>([]),
    [favorites, fav] = useState<number[]>([]),
    [preset, label] = useState("");
  const [length, duration] = useState(10),
    [recording, progress] = useState(-1),
    [clip, video] = useState<{ url: string; ext: string }>(),
    [rights, allow] = useState(false);
  const [pending, choose] = useState<File>(),
    [drag, hover] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Studio | null>(null),
    abort = useRef<AbortController | null>(null),
    timer = useRef(0);
  const input = useRef<HTMLInputElement>(null),
    pinch = useRef(0),
    fileURL = useRef(""),
    sheet = useRef<HTMLDivElement>(null);
  const [, refresh] = useState(0);
  const recordingNow = recording >= 0;
  const update = (patch: Partial<Config>) => {
    if (engine.current?.journey.mode === "replay")
      engine.current.journey.stop();
    config((prev) => ({ ...prev, ...patch }));
  };
  function message(s: string) {
    notify(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 3400);
  }
  function open(i: number) {
    show(i === panel ? -1 : i);
    hover(false);
  }
  function change(i: number, style = 0) {
    if (mode === "replay") engine.current?.journey.stop();
    update({ scene: i, style, palette: scenePalettes[i] });
    show(-1);
    message(hints[i]);
  }
  function discover() {
    const seed = Math.floor(Math.random() * 99999),
      r = random(seed);
    if (mode === "replay") engine.current?.journey.stop();
    const pool = worlds
      .map((_, i) => i)
      .filter((i) => i !== c.scene && !recent.current.includes(i));
    const scene = pool[Math.floor(r() * pool.length)];
    recent.current = [scene, ...recent.current.slice(0, 3)];
    update({
      scene,
      seed,
      style: Math.floor(r() * families[scene].styles.length),
      nature:
        r() < 0.5
          ? families[scene].nature
          : Math.floor(r() * personalities.length),
      palette:
        r() < 0.55 ? scenePalettes[scene] : Math.floor(r() * palettes.length),
      complexity: 0.74 + r() * 0.58,
      intensity: 0.86 + r() * 0.3,
      density: 0.8 + r() * 0.46,
      speed: 0.7 + r() * 0.47,
    });
    show(-1);
    message(hints[scene]);
  }
  function run(tape?: Tape) {
    const en = engine.current!;
    if (!music.report || (tape && tape.track !== music.trackId)) return;
    music.el.pause();
    music.el.currentTime = 0;
    if (tape)
      tape = {
        ...tape,
        settings: tape.settings.map(({ c: look, at }) => ({
          at,
          c: {
            ...look,
            safe: c.safe || look.safe,
            reduced: c.reduced || look.reduced,
          },
        })),
      };
    const start = tape?.settings[0].c ?? c;
    music.resetMeters();
    en.config = start;
    config(start);
    en.reset();
    en.clock = 0;
    en.sampled = 0;
    en.journey.begin(
      music.trackId,
      start,
      (title || "Solar Drift") + " · " + (tapes.length + 1),
      tape,
    );
    modeSet(en.journey.mode);
    show(-1);
    toggle();
  }
  function persist(key: string, v: unknown) {
    return set(key, v).catch(() =>
      message("Storage is unavailable. Changes are temporary."),
    );
  }
  function like(i: number) {
    const next = favorites.includes(i)
      ? favorites.filter((f) => f !== i)
      : [...favorites, i];
    fav(next);
    persist("favorites-v2", next);
  }
  function library(next: Preset[]) {
    save(next);
    return set("presets", next);
  }
  async function toggle() {
    if (!music.el.paused) {
      music.el.pause();
      return;
    }
    try {
      const ready = music.connect();
      const play = music.el.play();
      await Promise.all([ready, play]);
    } catch {
      music.el.pause();
      message("Playback unavailable. Try another file or enable audio.");
    }
  }
  function analyze(file?: File) {
    loading(true);
    music
      .analyze(file)
      .then((r) => {
        if (r) loading(false);
      })
      .catch(() => {
        loading(false);
        message("Offline analysis failed. Live levels are still available.");
      });
  }
  async function load(file?: File) {
    if (file && file.size > 150 * 1024 * 1024) {
      message("Select a track smaller than 150 MB.");
      return;
    }
    engine.current?.journey.stop();
    music.el.pause();
    if (fileURL.current) URL.revokeObjectURL(fileURL.current);
    fileURL.current = file ? URL.createObjectURL(file) : "";
    music.el.src = fileURL.current || assetURL("solar-drift.mp3");
    name(file?.name.replace(/\.[^/.]+$/, "") || "");
    show(-1);
    choose(undefined);
    analyze(file);
    toggle();
  }
  function full() {
    if (!immersive) {
      focus(true);
      show(-1);
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      focus(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }
  useEffect(() => {
    engine.current = new Studio(canvas.current!, music, c);
    engine.current.cycle = () =>
      config((old) => ({
        ...old,
        seed: (old.seed * 1664521 + 1013904223) % 100000,
      }));
    document.onvisibilitychange = () => {
      if (
        !document.hidden &&
        !music.el.paused &&
        music.context?.state !== "running"
      )
        music.connect().catch(() => {
          music.el.pause();
          message("Press play to resume audio.");
        });
    };
    const journey = engine.current.journey;
    journey.change = (next) => config(next);
    journey.finish = (t, save) => {
      modeSet("free");
      if (save && t.length > 0.05) {
        storeTapes((old) => {
          const next = [t, ...old];
          set("journeys", next)
            .then(() => message("Journey saved on this device"))
            .catch(() => message("Journey available only in this session"));
          return next;
        });
      } else if (!save) {
        engine.current?.active.clear();
        engine.current?.gestures.held.clear();
        message("Replay ended");
      }
    };
    get<number>("sync-offset-ms")
      .then((v) => { if (typeof v === "number" && Number.isFinite(v)) config(old => ({ ...old, syncOffset: clamp(v, -500, 500) })); })
      .catch(() => {});
    get<Tape[]>("journeys")
      .then((list) => storeTapes(list || []))
      .catch(() => {});
    get("presets")
      .then((v) => save(v || []))
      .catch(() => {});
    get("favorites-v2")
      .then(async (v) =>
        fav(
          v ||
            ((await get<number[]>("favorites")) || []).map(
              (i) => (i % 8) + Math.floor(i / 8) * worlds.length,
            ),
        ),
      )
      .catch(() => {});
    music.el.onplay = () => play(true);
    music.el.onpause = () => {
      play(false);
      if (music.el.paused && journey.mode === "record") journey.stop();
    };
    music.el.onended = () => {
      play(false);
      journey.stop();
    };
    music.el.onseeking = () => {
      if (
        journey.mode !== "free" &&
        Math.abs(music.el.currentTime - journey.last) > 0.28
      )
        journey.stop();
    };
    music.el.onerror = () =>
      message("Cannot play this file. Try a supported MP3, AAC or WAV.");
    music.el.ondurationchange = () => refresh((n) => n + 1);
    document.onfullscreenchange = () => focus(!!document.fullscreenElement);
    analyze();
    return () => engine.current?.stop();
  }, []);
  useEffect(() => {
    if (engine.current) {
      engine.current.config = c;
      engine.current.force = true;
    }
  }, [c]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (recordingNow) {
        if (e.key === "Escape") abort.current?.abort();
        return;
      }
      if (e.key === "Escape") {
        show(-1);
        focus(false);
        if (document.fullscreenElement)
          document.exitFullscreen().catch(() => {});
        return;
      }
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName))
        return;
      if (
        e.code === "Space" &&
        (!(e.target instanceof HTMLButtonElement) ||
          !e.target.matches(":focus-visible"))
      ) {
        e.preventDefault();
        toggle();
      }
      if (e.key === "f") full();
      if (panel === -1 && e.key === "ArrowRight")
        change((c.scene + 1) % worlds.length);
      if (panel === -1 && e.key === "ArrowLeft")
        change((c.scene + worlds.length - 1) % worlds.length);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );
  useEffect(() => {
    sheet.current?.scrollTo(0, 0);
    if (panel !== 7) {
      video(undefined);
      allow(false);
    }
  }, [panel]);
  function interact(e: PointerEvent<HTMLCanvasElement>) {
    const en = engine.current!;
    if (en.journey.mode === "replay") return;
    if (e.type === "pointerdown") {
      if (panel !== -1 && !recordingNow) {
        show(-1);
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (
      !e.currentTarget.hasPointerCapture(e.pointerId) &&
      e.type === "pointermove"
    )
      return;
    const box = e.currentTarget.getBoundingClientRect();
    en.pointer(
      e.pointerId,
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height,
      e.type === "pointerdown" || e.type === "pointermove",
    );
    if (en.active.size === 2) {
      const [a, b] = [...en.active.values()],
        d =
          Math.hypot((a.x - b.x) * box.width, (a.y - b.y) * box.height) *
          c.zoom;
      if (pinch.current)
        update({ zoom: clamp((c.zoom * d) / pinch.current, 1, 2.5) });
      pinch.current = d;
    } else pinch.current = 0;
  }
  async function capture() {
    engine.current?.journey.stop();
    abort.current = new AbortController();
    progress(0);
    video(undefined);
    try {
      if (music.el.duration - music.el.currentTime < length)
        music.el.currentTime = Math.max(0, music.el.duration - length);
      const result = await record(
        engine.current!,
        Math.min(length, music.el.duration),
        progress,
        abort.current.signal,
      );
      if (result) {
        video(result);
        music.el.pause();
      }
    } catch (e) {
      message((e as Error).message);
    } finally {
      progress(-1);
    }
  }
  function receive(file?: File) {
    hover(false);
    if (!file || recordingNow) return;
    choose(file);
    show(6);
  }
  const ratio = ratios[c.ratio],
    favoriteId = c.scene + c.style * worlds.length,
    favorite = favorites.includes(favoriteId);
  const auto = () => update({ auto: !c.auto });
  const presetName =
    preset.trim() || worlds[c.scene] + " " + (presets.length + 1);
  const normal = !immersive && !recordingNow;
  return (
    <main
      className={
        (c.scene === 4 || (c.scene === 0 && c.style) ? "lightArt " : "") +
        (immersive ? "performance" : "")
      }
      onDragOver={(e) => {
        e.preventDefault();
        if (!recordingNow) hover(true);
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) hover(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        receive(e.dataTransfer.files[0]);
      }}
    >
      <div
        className="stage"
        style={
          ratio
            ? {
                width: "min(100vw, " + ratio * 100 + "dvh)",
                height: "min(100dvh, " + 100 / ratio + "vw)",
              }
            : {}
        }
      >
        <canvas
          ref={canvas}
          aria-label={worlds[c.scene] + " interactive visualization"}
          onPointerDown={interact}
          onPointerMove={interact}
          onPointerUp={interact}
          onPointerCancel={interact}
        />
        {c.guides && normal && <div className="guides" />}
      </div>
      {normal && (
        <>
          <div className="shade" />
          <header>
            <div className="logo">
              <img src={assetURL("chroma.svg")} alt="" />
              CHROMA
            </div>
            <nav>
              <button
                className={"pill library " + (mode !== "free" ? "on" : "")}
                aria-label="Journeys"
                onClick={() => open(8)}
              >
                <Orbit />
                <span>Journeys</span>
              </button>
              <button
                className={"pill library " + (panel === 4 ? "active" : "")}
                onClick={() => open(4)}
                aria-label="Presets"
              >
                <Bookmark />
                <span>Presets</span>
              </button>
              <div className="rule" />
              <button
                className="pill glass"
                onClick={() => open(6)}
                aria-label="Import audio"
              >
                <Upload />
                <span>Import audio</span>
              </button>
              <button
                className="pill white"
                onClick={() => open(7)}
                aria-label="Export"
              >
                <Download />
                <span>Export</span>
              </button>
            </nav>
          </header>
          <aside className="dock glass">
            {tools.map((Icon, i) => (
              <button
                className={"icon " + (panel === i ? "active" : "")}
                key={i}
                aria-label={panels[i]}
                data-tip={panels[i]}
                onClick={() => open(i)}
              >
                {Icon ? <Icon /> : <i className="wheel" />}
              </button>
            ))}
            <div className="separator" />
            <button
              className="icon"
              aria-label="Fullscreen"
              data-tip="Fullscreen · F"
              onClick={full}
            >
              <Maximize />
            </button>
          </aside>
          {c.scene === 8 && (
            <div className="danceBar" role="group" aria-label="Dance style">
              {families[8].styles.map((style, i) => (
                <button
                  key={style}
                  aria-label={style}
                  aria-pressed={c.style === i}
                  onClick={() => update({ style: i })}
                >
                  <span>{style}</span>
                  <span lang="fa" dir="rtl">
                    {persian[i]}
                  </span>
                </button>
              ))}
            </div>
          )}
          <footer>
            <div className="selection">
              <div className="collection">
                <div className="title">
                  <button onClick={() => open(5)} aria-label="Visualizers">
                    {worlds[c.scene]}
                    <ChevronDown />
                  </button>
                  <button
                    className={"icon " + (favorite ? "on" : "")}
                    onClick={() => like(favoriteId)}
                    aria-label={favorite ? "Remove favorite" : "Add favorite"}
                    title="Favorite"
                  >
                    <Heart fill={favorite ? "currentColor" : "none"} />
                  </button>
                  <button
                    className="styleLabel"
                    onClick={() => open(5)}
                    aria-label="Choose style"
                  >
                    <Layers2 />
                    {families[c.scene].styles[c.style]}
                  </button>
                </div>
                <div className="strip">
                  {worlds.map((name, i) => (
                    <button
                      key={i}
                      title={name}
                      aria-label={name}
                      aria-pressed={c.scene === i}
                      onClick={() => change(i)}
                    >
                      <img src={thumb(i, i === c.scene ? c.style : 0)} alt="" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="modes">
                <button
                  className="pill glass"
                  title="Adapt the visuals to the music"
                  role="switch"
                  aria-checked={c.auto}
                  onClick={auto}
                >
                  <Sparkles className={c.auto ? "on" : ""} />
                  Auto
                  <i className={c.auto ? "switch checked" : "switch"} />
                </button>
                <button
                  className="pill glass"
                  title="Discover a new combination"
                  onClick={discover}
                  aria-label="Discover"
                >
                  <Shuffle />
                  <span>Discover</span>
                </button>
              </div>
            </div>
            <Player
              music={music}
              title={title}
              playing={playing}
              toggle={toggle}
              disabled={false}
              open={() => open(6)}
            />
          </footer>
          {panel >= 0 && (
            <>
              <div
                className={"scrim " + (panel >= 4 ? "shadeModal" : "")}
                onClick={() => show(-1)}
              />
              <section
                role="dialog"
                aria-label={panels[panel]}
                className={
                  "sheet glass " +
                  (panel >= 4 ? "center " : "") +
                  (panel === 5 ? "gallery" : "")
                }
                ref={sheet}
              >
                <div className="head">
                  <h2>{panels[panel]}</h2>
                  <button
                    aria-label="Close"
                    className="icon"
                    onClick={() => show(-1)}
                  >
                    <X />
                  </button>
                </div>
                {panel === 0 && (
                  <>
                    {switcher("Auto mode", c.auto, auto)}
                    <label className="line">
                      Style
                      <select
                        value={c.style}
                        onChange={(e) => update({ style: +e.target.value })}
                      >
                        {families[c.scene].styles.map((s, i) => (
                          <option key={s} value={i}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="line">
                      Personality
                      <select
                        value={c.nature}
                        onChange={(e) => update({ nature: +e.target.value })}
                      >
                        {personalities.map((s, i) => (
                          <option key={s} value={i}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    {slider("Surprise frequency", c.surprise, (surprise) =>
                      update({ surprise }),
                    )}
                    {slider(
                      "Evolution speed",
                      c.evolution,
                      (evolution) => update({ evolution }),
                      0.25,
                      2,
                    )}
                    <p>
                      Auto adapts intensity, detail, motion and density to the
                      music. Moving these sliders switches to manual.
                    </p>
                    {Object.entries(controls).map(([key, text]) => (
                      <div key={key}>
                        {slider(
                          text,
                          c[key as keyof typeof controls],
                          (v) =>
                            update({
                              [key]: v,
                              ...([
                                "speed",
                                "intensity",
                                "complexity",
                                "density",
                              ].includes(key)
                                ? { auto: false }
                                : {}),
                            }),
                          [
                            "complexity",
                            "fluidity",
                            "speed",
                            "density",
                            "intensity",
                          ].includes(key)
                            ? 0.2
                            : 0,
                        )}
                      </div>
                    ))}
                    <label className="slider">
                      <span>Visual timing <small>{(c.syncOffset ?? 0) > 0 ? "+" : ""}{c.syncOffset ?? 0} ms</small></span>
                      <input type="range" aria-label="Visual timing adjustment in milliseconds" min={-500} max={500} step={5} value={c.syncOffset ?? 0}
                        onChange={e => { const syncOffset = +e.target.value; update({syncOffset}); persist("sync-offset-ms", syncOffset); }} />
                    </label>
                    <p>Positive timing makes visuals earlier relative to audio; negative makes them later. Calibrate for headphones or Bluetooth.</p>
                    <button className="pill glass wide" onClick={() => { update({syncOffset: 0}); persist("sync-offset-ms", 0); }}>Reset visual timing</button>
                    <label className="line">
                      Seed
                      <input
                        type="number"
                        min={0}
                        max={99999}
                        value={c.seed}
                        onChange={(e) =>
                          update({
                            seed: clamp(Math.floor(+e.target.value), 0, 99999),
                          })
                        }
                      />
                    </label>
                    <label className="line">
                      Quality
                      <select
                        value={c.quality}
                        onChange={(e) => update({ quality: e.target.value })}
                      >
                        {["Adaptive", "Low", "Medium", "High", "Ultra"].map(
                          (q) => (
                            <option key={q}>{q}</option>
                          ),
                        )}
                      </select>
                    </label>
                    {switcher("Reduced motion", c.reduced, () =>
                      update({ reduced: !c.reduced }),
                    )}
                    {switcher("Soften flashes", c.safe, () =>
                      update({ safe: !c.safe }),
                    )}
                    <button
                      className="pill glass wide"
                      onClick={() =>
                        config({
                          ...initial,
                          scene: c.scene,
                          palette: scenePalettes[c.scene],
                        })
                      }
                    >
                      <RotateCcw />
                      Reset settings
                    </button>
                  </>
                )}
                {panel === 1 &&
                  palettes.map(([name, ...colors], i) => (
                    <button
                      key={name}
                      className={
                        "palette " + (c.palette === i ? "selected" : "")
                      }
                      onClick={() => update({ palette: i })}
                    >
                      <span>
                        {colors.map((color) => (
                          <i key={color} style={{ background: color }} />
                        ))}
                      </span>
                      {name}
                      {c.palette === i && <Check />}
                    </button>
                  ))}
                {panel === 2 && (
                  <>
                    {busy && <p>Analyzing track…</p>}
                    <Inspector studio={engine.current!} />
                  </>
                )}
                {panel === 3 && (
                  <>
                    <h3>Aspect ratio</h3>
                    <div className="ratios">
                      {["Fit", ...Object.keys(ratios)].map((r) => (
                        <button
                          className={r === c.ratio ? "selected" : ""}
                          key={r}
                          onClick={() => update({ ratio: r })}
                        >
                          <i style={{ aspectRatio: ratios[r] || 1.35 }} />
                          {r}
                        </button>
                      ))}
                    </div>
                    {switcher("Safe-area guides", c.guides, () =>
                      update({ guides: !c.guides }),
                    )}
                    {slider("Zoom", c.zoom, (zoom) => update({ zoom }), 1, 2.5)}
                    {slider(
                      "Horizontal offset",
                      c.x,
                      (x) => update({ x }),
                      -0.5,
                      0.5,
                    )}
                    {slider(
                      "Vertical offset",
                      c.y,
                      (y) => update({ y }),
                      -0.5,
                      0.5,
                    )}
                    <button
                      className="pill glass wide"
                      onClick={() =>
                        update({
                          zoom: 1,
                          x: 0,
                          y: 0,
                          ratio: "Fit",
                          guides: false,
                        })
                      }
                    >
                      <RotateCcw />
                      Reset composition
                    </button>
                  </>
                )}
                {panel === 4 && (
                  <>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        library([{ name: presetName, c }, ...presets])
                          .then(() => message("Preset saved on this device"))
                          .catch(() =>
                            message(
                              "Storage unavailable. This preset is temporary.",
                            ),
                          );
                        label("");
                      }}
                    >
                      <input
                        value={preset}
                        aria-label="Preset name"
                        placeholder={presetName}
                        maxLength={48}
                        onChange={(e) => label(e.target.value)}
                      />
                      <button className="pill white">
                        <Plus />
                        Save
                      </button>
                    </form>
                    <p>
                      Save this visualizer, its seed and your settings on this
                      device.
                    </p>
                    {presets.map((s, i) => (
                      <div className="saved" key={i}>
                        <button
                          onClick={() => {
                            if (mode === "replay")
                              engine.current?.journey.stop();
                            config({
                              ...initial,
                              ...s.c,
                              safe: c.safe || s.c.safe || false,
                              reduced: c.reduced || s.c.reduced || false,
                            });
                            show(-1);
                          }}
                        >
                          <img src={thumb(s.c.scene, s.c.style)} />
                          {s.name}
                          {presetKey(c) === presetKey(s.c) && <Check />}
                        </button>
                        <button
                          aria-label="Delete preset"
                          className="icon"
                          onClick={() =>
                            library(presets.filter((_, j) => i !== j)).catch(
                              () => message("Could not update storage."),
                            )
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ))}
                    <h3>Favorites</h3>
                    {favorites.length ? (
                      favorites.map((i) => (
                        <div className="saved" key={i}>
                          <button
                            onClick={() =>
                              change(
                                i % worlds.length,
                                Math.floor(i / worlds.length),
                              )
                            }
                          >
                            <img
                              alt=""
                              src={thumb(
                                i % worlds.length,
                                Math.floor(i / worlds.length),
                              )}
                            />
                            {
                              families[i % worlds.length].styles[
                                Math.floor(i / worlds.length)
                              ]
                            }
                          </button>
                          <button
                            className="icon on"
                            aria-label="Remove favorite"
                            onClick={() => like(i)}
                          >
                            <Heart fill="currentColor" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <p>Use the heart beside a visualizer to keep it here.</p>
                    )}
                  </>
                )}
                {panel === 5 && <Gallery c={c} select={change} />}
                {panel === 8 && (
                  <Journeys
                    c={c}
                    ready={!!music.report}
                    status={mode}
                    tapes={tapes}
                    run={run}
                    track={music.trackId}
                    stop={() => engine.current?.journey.stop()}
                    toggle={() => update({ discovery: !c.discovery })}
                    discover={discover}
                    erase={(idx) => {
                      const next = tapes.filter((_, i) => i !== idx);
                      storeTapes(next);
                      persist("journeys", next);
                    }}
                  />
                )}
                {panel === 6 && (
                  <>
                    <input
                      type="file"
                      ref={input}
                      accept="audio/*,.m4a,.flac,.ogg,.wav,.mp3"
                      hidden
                      onChange={(e) => {
                        receive(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <button
                      className="drop"
                      onClick={() => input.current?.click()}
                    >
                      <FolderOpen />
                      {pending ? pending.name : "Choose an audio file"}
                      <small>
                        {pending
                          ? "Choose another file"
                          : "or drop it here · MP3, WAV, AAC and more"}
                      </small>
                    </button>
                    <p>
                      Audio stays in your browser. Only import music you have
                      the right to use.
                    </p>
                    {pending && (
                      <button
                        className="pill white wide"
                        onClick={() => load(pending)}
                      >
                        <Music2 />I have permission · Play track
                      </button>
                    )}
                    {title && (
                      <button
                        className="pill glass wide"
                        onClick={() => load()}
                      >
                        Restore Solar Drift
                      </button>
                    )}
                  </>
                )}
                {panel === 7 && (
                  <>
                    {clip ? (
                      <>
                        <video controls playsInline src={clip.url} />
                        <a
                          className="pill white wide"
                          href={clip.url}
                          download={"Chroma-" + c.seed + "." + clip.ext}
                        >
                          <Download />
                          Download {clip.ext.toUpperCase()}
                        </a>
                        <button
                          className="pill glass wide"
                          onClick={() => video(undefined)}
                        >
                          Record again
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="line wide" onClick={() => show(3)}>
                          Composition{" "}
                          <b>
                            {c.ratio} · {canvas.current?.width} ×{" "}
                            {canvas.current?.height}
                          </b>
                        </button>
                        <h3>Clip length</h3>
                        <div className="segments">
                          {[5, 10, 15, 30].map((s) => (
                            <button
                              key={s}
                              className={s === length ? "selected" : ""}
                              onClick={() => duration(s)}
                            >
                              {s}s
                            </button>
                          ))}
                        </div>
                        <p>
                          Records the visual and audio in real time from the
                          playhead, moving back if needed. Keep this tab
                          visible. Guides and controls are excluded.
                        </p>
                        {title && (
                          <label className="agree">
                            <input
                              type="checkbox"
                              checked={rights}
                              onChange={(e) => allow(e.target.checked)}
                            />
                            I have rights to export this music.
                          </label>
                        )}
                        {mime() ? (
                          <button
                            className="pill white wide"
                            onClick={capture}
                            disabled={
                              (!!title && !rights) || !music.el.duration
                            }
                          >
                            Start recording
                          </button>
                        ) : (
                          <p>
                            Video recording isn’t supported here. Try a browser
                            with MediaRecorder.
                          </p>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            </>
          )}
        </>
      )}
      {mode !== "free" && normal && (
        <button
          className="tapeStop pill glass"
          onClick={() => engine.current?.journey.stop()}
        >
          <Square />
          {mode === "record" ? "Stop and save" : "Stop replay"}
        </button>
      )}
      {immersive && !recordingNow && (
        <button
          className="exit glass icon"
          title="Exit fullscreen"
          aria-label="Exit fullscreen"
          onClick={full}
        >
          <Minimize />
        </button>
      )}
      {recordingNow && (
        <button
          className="recording pill glass"
          onClick={() => abort.current?.abort()}
        >
          <Activity />
          Recording {Math.round(recording * 100)}% · Cancel
        </button>
      )}
      {drag && (
        <div className="drag">
          <Upload />
          Drop audio to import
        </div>
      )}
      {status && !immersive && (
        <div className="toast glass" role="status">
          {status}
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(assetURL("sw.js")).catch(() => { /* Online playback remains available. */ });
  });
}
