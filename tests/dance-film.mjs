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
const collection = process.env.COLLECTION;
const fps = collection === "living" || collection === "nocturnes" ? 30 : 60,
  start = 12.33,
  beat = 60 / 116,
  frames = Math.round(32 * beat * fps);
try {
  const page = await browser.newPage();
  await page.goto(process.env.DEV_URL || "http://localhost:3000");
  await page.waitForSelector("canvas[data-ready]");
  await page.evaluate(
    async ({ start, frames, fps, beat, collection }) => {
      const { Studio, scenePalettes } = await import("/src/engine.ts");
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
        if (collection === "living") {
          const u = i / fps / beat;
          const j = Math.min(7, Math.floor(u / 4));
          c.scene = [12, 10, 9, 13, 14, 15, 12, 11][j];
          c.palette = scenePalettes[c.scene];
          c.style = j === 6 ? 1 : 0;
          const v = u % 4;
          if ((j === 2 || j === 5) && v > 0.45 && v < 3.6) {
            const a = (v - 0.45) * 2.1;
            studio.pointer(
              1,
              0.5 + 0.23 * Math.cos(a),
              0.44 + 0.29 * Math.sin(a),
              true,
            );
          } else if (studio.active.has(1)) studio.pointer(1, 0, 0, false);
        } else if (collection === "nocturnes") {
          const beatTime = i / fps / beat;
          const index = Math.min(3, Math.floor(beatTime / 8));
          c.scene = [0, 2, 4, 6][index];
          c.style = 3;
          c.palette = scenePalettes[c.scene];
          const u = beatTime % 8;
          if (c.scene === 2) {
            for (const [j, x] of [0.76, 0.215].entries()) {
              if (u > 1.3 + 2 * j && u < 1.43 + 2 * j)
                studio.pointer(3 + j, x, 0.56, true);
              else if (studio.active.has(3 + j))
                studio.pointer(3 + j, x, 0.56, false);
            }
          } else if (u > 1.4 && u < 6) {
            const theta = (u - 1.4) * Math.PI * 0.49;
            studio.pointer(
              1,
              0.5 + 0.17 * Math.cos(theta),
              0.43 + 0.21 * Math.sin(theta),
              true,
            );
          } else if (studio.active.has(1)) studio.pointer(1, 0.5, 0.4, false);
        } else if (collection === "yes") {
          const count = i / fps / beat;
          const passage = Math.floor(count / 4);
          c.scene = [0, 1, 2, 6, 7, 5, 4, 3][passage];
          c.style = 2;
          c.palette = scenePalettes[c.scene];
          const local = count % 4;
          if (local > 0.8 && local < 2.75) {
            const angle = ((local - 0.8) * Math.PI * 2) / 1.9;
            const r =
              c.scene === 0 || c.scene === 4 || c.scene === 6 ? 0.15 : 0.064;
            studio.pointer(
              1,
              0.49 + r * Math.cos(angle),
              0.41 + 1.3 * r * Math.sin(angle),
              true,
            );
          } else if (studio.active.has(1)) studio.pointer(1, 0.5, 0.4, false);
        } else {
          c.style = Math.min(3, Math.floor((i / fps + 0.12) / (beat * 8)));
          const local = i / fps / beat - c.style * 8;
          if (local >= 3 && local < 3 + 1 / (fps * beat)) {
            const x = [0.5, 0.24, 0.76, 0.5][c.style];
            studio.pointer(1, x, 0.38, true);
            studio.pointer(1, x, 0.38, false);
          }
        }
        studio.render(1000 * t);
        cancelAnimationFrame(studio.frame);
        ac.resume();
        return canvas.toDataURL("image/jpeg", 0.956).split(",")[1];
      };
    },
    { start, frames, fps, beat, collection },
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
      collection === "living"
        ? ".test-results/living.mp4"
        : collection === "nocturnes"
          ? ".test-results/nocturnes.mp4"
          : collection === "yes"
            ? ".test-results/collection.mp4"
            : ".test-results/dance-film.mp4",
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
