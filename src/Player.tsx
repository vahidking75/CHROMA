import { assetURL } from "./assets";
import { useEffect, useRef, useState } from "react";
import {
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Play,
  Pause,
  Repeat,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Music } from "./audio";
import { time, clamp } from "./model";
export function Player({
  music,
  title,
  playing,
  toggle,
  open,
  disabled,
  skip,
}: {
  music: Music;
  title: string;
  playing: boolean;
  toggle: () => void;
  open: () => void;
  disabled: boolean;
  skip?: (step: number) => void;
}) {
  const { el, report } = music;
  const [vol, volume] = useState(music.volume),
    [loop, repeat] = useState(el.loop),
    [now, update] = useState(0);
  const wave = useRef<HTMLCanvasElement>(null);
  const duration = isFinite(el.duration) ? el.duration : 0;
  useEffect(() => {
    const id = setInterval(() => update(el.currentTime), 80);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    music.volume = vol;
    if (music.monitor) music.monitor.gain.value = vol;
  }, [playing, vol]);
  // Construct the waveform once per track or resize. Progress is a clip,
  // so drawing the playhead never allocates per-bar slices or observers.
  const path = useRef<Path2D>(null!);
  function colorWave(at: number) {
    const canvas = wave.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#a2acc4";
    ctx.fill(path.current);
    if (duration > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, (canvas.width * at) / duration, canvas.height);
      ctx.clip();
      ctx.fillStyle = "#ccb5ff";
      ctx.fill(path.current);
      ctx.restore();
    }
  }
  useEffect(() => {
    const canvas = wave.current!;
    function draw() {
      const w = (canvas.width = canvas.clientWidth * 2),
        h = (canvas.height = canvas.clientHeight * 2);
      const count = Math.floor(w / 7);
      const bars = (path.current = new Path2D());
      for (let i = 0; i < count; i++) {
        let amp = 0;
        if (report) {
          const from = Math.floor((i * report.wave.length) / count);
          const to = Math.ceil(((i + 1) * report.wave.length) / count);
          for (let j = from; j < to; j++) amp += report.wave[j];
          amp = Math.pow(amp / (to - from), 1.48) * 0.93;
        }
        const bar = Math.max(4, amp * h);
        bars.roundRect(i * 7, (h - bar) * 0.5, 4.4, bar, 3);
      }
      colorWave(el.currentTime);
    }
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, [report, duration]);
  useEffect(() => colorWave(now), [now]);
  function seek(n: number) {
    if (duration) el.currentTime = clamp(n, 0, duration);
    update(el.currentTime);
  }
  return (
    <div className="player glass">
      <button className="track" onClick={open} title="Choose audio">
        <img
          src={title ? assetURL("chroma.svg") : assetURL("cover.svg")}
          alt=""
        />
        <span>
          <b>{title || "Solar Drift"}</b>
          <small>{title ? "Local audio" : "Chroma Originals"}</small>
        </span>
      </button>
      <div className="transport">
        {skip && (
          <button
            className="icon"
            aria-label="Previous track"
            onClick={() => skip(-1)}
          >
            <SkipBack />
          </button>
        )}
        <button
          className="icon jump"
          aria-label="Back 10 seconds"
          title="Back 10 seconds"
          onClick={() => seek(now - 10)}
        >
          <RotateCcw />
          <small>10</small>
        </button>
        <button
          className="play"
          aria-label={playing ? "Pause" : "Play"}
          onClick={toggle}
          disabled={disabled}
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play strokeWidth={1} fill="currentColor" />
          )}
        </button>
        <button
          className="icon jump"
          aria-label="Forward 10 seconds"
          title="Forward 10 seconds"
          onClick={() => seek(now + 10)}
        >
          <RotateCw />
          <small>10</small>
        </button>
        {skip && (
          <button
            className="icon"
            aria-label="Next track"
            onClick={() => skip(1)}
          >
            <SkipForward />
          </button>
        )}
      </div>
      <div className="timeline">
        <span>{time(now)}</span>
        <div className="wave">
          <canvas ref={wave} />
          <input
            type="range"
            aria-label="Seek"
            min={0}
            max={duration || 1}
            step=".01"
            value={now}
            onChange={(e) => seek(+e.target.value)}
          />
        </div>
        <span>{time(duration)}</span>
      </div>
      <div className="sound">
        <button
          className={"icon " + (loop ? "on" : "")}
          aria-label="Repeat"
          aria-pressed={loop}
          title="Repeat"
          onClick={() => {
            el.loop = !loop;
            repeat(!loop);
          }}
        >
          <Repeat />
        </button>
        <button
          className="icon"
          aria-label={vol ? "Mute" : "Unmute"}
          title={vol ? "Mute" : "Unmute"}
          onClick={() => volume(vol ? 0 : 0.78)}
        >
          {vol ? <Volume2 /> : <VolumeX />}
        </button>
        <input
          aria-label="Volume"
          type="range"
          min="0"
          max="1"
          step=".01"
          value={vol}
          style={{ backgroundSize: 100 * vol + "% 100%" }}
          onChange={(e) => volume(+e.target.value)}
        />
      </div>
    </div>
  );
}
