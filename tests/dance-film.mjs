// Fixed-step reference render. Run against Vite dev with ffmpeg installed.
// Drive the same studio, score and Web Audio analyser as interactive playback.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { once } from "node:events";
import { spawn } from "node:child_process";
mkdirSync(".test-results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const fps = 60,
  start = 12.33,
  beat = 60 / 116,
  frames = Math.round(32 * beat * fps);
try {
  const page = await browser.newPage();
  await page.goto(process.env.DEV_URL || "http://localhost:3000");
  await page.waitForSelector("canvas[data-ready]");
  await page.evaluate(
    async ({ start, frames, fps, beat }) => {
      const { Studio } = await import("/src/engine.ts");
      const { Music } = await import("/src/audio.ts");
      const { defaults } = await import("/src/model.ts");
      const music = new Music();
      const report = (music.report = await (await fetch("/demo.json")).json());
      const ac = (music.context = new OfflineAudioContext(
        2,
        44100 * 31,
        44100,
      ));
      const source = ac.createBufferSource();
      source.buffer = await ac.decodeAudioData(
        await (await fetch("/solar-drift.mp3")).arrayBuffer(),
      );
      const analyser = (music.analyser = ac.createAnalyser());
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.68;
      source.connect(analyser).connect(ac.destination);
      source.start();
      music.el = {
        currentTime: start,
        duration: source.buffer.duration,
        paused: false,
        seeking: false,
        readyState: 4,
      };
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 800;
      const c = { ...defaults, scene: 8, quality: "High", palette: 9 };
      const studio = new Studio(canvas, music, c);
      cancelAnimationFrame(studio.frame);
      studio.locked = true;
      const times = Array.from({ length: frames }, (_, i) =>
        ac.suspend(start + i / fps),
      );
      ac.startRendering();
      window.frameAt = async (i) => {
        await times[i];
        const t = start + i / fps;
        music.el.currentTime = t;
        c.style = Math.min(3, Math.floor((i / fps + 0.12) / (beat * 8)));
        const local = i / fps / beat - c.style * 8;
        if (local >= 3 && local < 3 + 1 / (fps * beat)) {
          const x = [0.5, 0.24, 0.76, 0.5][c.style];
          studio.pointer(1, x, 0.38, true);
          studio.pointer(1, x, 0.38, false);
        }
        studio.render(1000 * t);
        cancelAnimationFrame(studio.frame);
        ac.resume();
        return canvas.toDataURL("image/jpeg", 0.956).split(",")[1];
      };
    },
    { start, frames, fps, beat },
  );
  const length = frames / fps;
  const encoder = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-vcodec",
      "mjpeg",
      "-i",
      "pipe:0",
      "-ss",
      String(start),
      "-t",
      String(length),
      "-i",
      "public/solar-drift.mp3",
      "-af",
      "afade=t=in:d=0.12,afade=t=out:st=" + (length - 0.65) + ":d=0.65",
      "-pix_fmt",
      "yuv420p",
      "-threads",
      "2",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "17",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      ".test-results/dance-film.mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const exit = once(encoder, "exit");
  try {
    for (let i = 0; i < frames; i++) {
      const data = await page.evaluate((i) => window.frameAt(i), i);
      if (!encoder.stdin.write(Buffer.from(data, "base64")))
        await once(encoder.stdin, "drain");
      if (i % 120 === 0) console.log(i, "/", frames);
    }
  } finally {
    encoder.stdin.end();
  }
  if ((await exit)[0] !== 0) throw new Error("ffmpeg failed");
  console.log("Rendered", frames, "frames");
} finally {
  await browser.close();
}
