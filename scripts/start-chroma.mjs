// Optional prebuilt distribution launcher. No install or third-party packages.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { join, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(
  fileURLToPath(new URL("../dist/", import.meta.url)),
);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".png": "image/png",
};
const port = Number(process.env.PORT ?? 4173);
const server = createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = await realpath(join(root, path === "/" ? "index.html" : path));
    if (!file.startsWith(root + sep)) return res.writeHead(403).end();
    const info = await stat(file);
    if (!info.isFile()) return res.writeHead(404).end();
    const size = info.size;
    const headers = {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff",
    };
    let start = 0,
      end = size - 1,
      status = 200;
    if (req.headers.range) {
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!range || !(range[1] || range[2]))
        return res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      start = range[1]
        ? Number(range[1])
        : Math.max(0, size - Number(range[2]));
      if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
      if (start > end)
        return res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      headers["Content-Range"] = "bytes " + start + "-" + end + "/" + size;
      status = 206;
    }
    res.writeHead(status, { ...headers, "Content-Length": end - start + 1 });
    if (req.method === "HEAD" || !size) return res.end();
    const stream = createReadStream(file, { start, end });
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("CHROMA is listening at http://127.0.0.1:" + port + "/"),
);
