import type { Studio } from "./engine";
export function mime() {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function" &&
    [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/mp4",
      "video/webm",
    ].find((t) => MediaRecorder.isTypeSupported(t))
  );
}
export async function record(
  studio: Studio,
  seconds: number,
  progress: (x: number) => void,
  signal: AbortSignal,
) {
  const { canvas, music } = studio,
    el = music.el,
    type = mime();
  if (!type) throw Error("Video capture is unavailable in this browser.");
  const wasPlaying = !el.paused,
    loop = el.loop,
    start = el.currentTime;
  const ready = music.connect();
  await ready;
  if (!music.mix)
    throw Error("This browser cannot record a synchronized audio stream.");
  const stream = canvas.captureStream(30);
  let timer = 0;
  try {
    const audioTrack = music.mix.stream.getAudioTracks()[0].clone();
    stream.addTrack(audioTrack);
    const rec = new MediaRecorder(stream, {
      mimeType: type,
      videoBitsPerSecond: 6500000,
    });
    studio.locked = true;
    el.loop = false;
    const chunks: Blob[] = [];
    const done = new Promise<Blob>((resolve, reject) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = () =>
        reject(Error("Recording failed. Try a lower quality."));
      rec.onstop = () => resolve(new Blob(chunks, { type }));
    });
    await el.play();
    if (signal.aborted) return;
    rec.start(250);
    timer = window.setInterval(() => {
      const amount = (el.currentTime - start) / seconds;
      progress(Math.min(1, amount));
      if (
        (amount >= 1 ||
          signal.aborted ||
          el.paused ||
          el.ended ||
          document.hidden) &&
        rec.state === "recording"
      )
        rec.stop();
    }, 40);
    const blob = await done;
    if (!signal.aborted) {
      if (!blob.size || el.currentTime - start < seconds - 0.35)
        throw Error("Recording interrupted. Keep this tab in the foreground.");
      return {
        url: URL.createObjectURL(blob),
        ext: type.includes("mp4") ? "mp4" : "webm",
      };
    }
  } finally {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    studio.locked = false;
    el.loop = loop;
    if (!wasPlaying) el.pause();
    el.currentTime = start;
    if (wasPlaying) el.play().catch(() => {});
  }
}
