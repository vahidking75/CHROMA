import { type Frame, type World, random, clamp } from "../model";
import { cos, sin, tau, glow, oval, wash, scatter, focus } from "./etch";
import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  PointLight,
  HemisphereLight,
  Object3D,
  Color,
  FogExp2,
  type WebGLRenderer,
} from "three";

// A moving film of refracted iridescent contours. The neighbouring isolines
// bunch together at folds to create the bright caustic edges.
export function nacre(f: Frame) {
  const { ctx: g, w, h, a, c, t, d, budget, p } = f,
    s = Math.min(w, h);
  const hand = focus(f);
  wash(g, w, h, "#040615", "#100824", "#040319");
  glow(g, w * 0.55, h * 0.47, s * 0.63, p[3] + "47");
  scatter(f, "#ffd6ea", 310);
  const x = w * (0.5 + (d.focusX - 0.5) * 0.17),
    y = h * (0.46 - 0.055 * a.lift);
  const n = Math.round(62 * budget) + 34,
    m = Math.round(82 * budget) + 54;
  const phase = t * 0.39 + c.seed * 0.311,
    spin = d.response.swirl * 0.83;
  const rad = s * (0.296 + 0.047 * a.kick + 0.023 * d.closeness);
  const spectrum = g.createLinearGradient(
    x - rad,
    y + rad * 0.85,
    x + rad,
    y - rad,
  );
  for (let i = 0; i < 9; i++)
    spectrum.addColorStop(
      i / 8,
      [p[3], p[4], "#fff7ca", p[0], p[2], "#a39bff", p[4], "#ffedfc", p[0]][i],
    );
  g.save();
  g.globalCompositeOperation = "lighter";
  const alpha = g.globalAlpha;
  for (let i = 0; i <= n; i++) {
    const v = i / n,
      z = cos(v * Math.PI),
      r = sin(v * Math.PI);
    const spec = cos(v * 16 + phase) * 0.5 + 0.5;
    g.lineWidth = s * (0.0012 + 0.0032 * spec ** 7);
    g.strokeStyle = i % 17 === 0 ? "#fff0ef" : spectrum;
    g.globalAlpha = alpha * (0.045 + 0.36 * spec ** 13 + 0.06 * a.snap);
    g.beginPath();
    for (let j = 0; j <= m; j++) {
      const u = (j / m) * tau;
      const b = u + phase * 0.45 + z * 0.78 + spin;
      const k =
        1 +
        0.157 * sin(3 * u + phase - z * 3) +
        0.074 * cos(u * 5 - 2 * phase + z * 4) +
        0.03 * sin(u * 7 + v * 12 + t);
      let X = rad * (cos(b) * k * (0.46 + 0.68 * r) + 0.27 * z * sin(phase)),
        Y =
          rad * (sin(b) * k * (0.4 + 0.64 * r) + 0.28 * z * cos(phase + u * 2));
      const q =
        hand.strength *
        Math.exp(
          -((x + X - hand.x) ** 2 + (y + Y - hand.y) ** 2) / (rad * rad * 0.51),
        );
      X += (hand.x - x - X) * q * 0.61;
      Y += (hand.y - y - Y) * q * 0.61;
      g.lineTo(x + X, y + Y);
    }
    g.closePath();
    g.stroke();
  }
  g.restore();
  const rnd = random(c.seed * 33);
  function pearl(X: number, Y: number, R: number, k: number) {
    if (R < 0.3) return;
    const fill = g.createRadialGradient(X + R * 0.34, Y + R * 0.29, 0, X, Y, R);
    fill.addColorStop(0, p[k % 5] + "a0");
    fill.addColorStop(0.56, "#09091d5c");
    fill.addColorStop(0.89, p[(k + 2) % 5] + "8a");
    fill.addColorStop(0.94, "#fffaecdf");
    fill.addColorStop(1, p[k % 5] + "3d");
    oval(g, X, Y, R, R, fill);
    oval(g, X - R * 0.44, Y - R * 0.55, R * 0.3, R * 0.115, "#fffeecdc", -0.5);
  }
  for (let i = 0; i < 27; i++) {
    const b = rnd() * tau + t * (0.056 + 0.133 * rnd()),
      r = rad * (1.3 + 0.86 * rnd());
    pearl(
      x + cos(b) * r,
      y + sin(b) * r * 0.79,
      s * (0.003 + 0.043 * rnd() ** 4) * (1 + 0.32 * a.beat),
      i,
    );
  }
  for (const v of d.keepsakes) {
    const age = d.time - v.time;
    const drift = clamp(age * 0.39),
      theta = drift * age * 0.22;
    const dx = v.x * w - x,
      dy = v.y * h - y;
    pearl(
      x + dx * cos(theta) - dy * sin(theta),
      y + dx * sin(theta) + dy * cos(theta),
      s * 0.056 * v.force * (1 + 0.33 * a.beat),
      v.seed,
    );
  }
}

export function brass(gl?: WebGLRenderer): World {
  const scene = new Scene(),
    camera = new PerspectiveCamera(51, 1, 0.05, 55);
  scene.background = new Color("#100c19");
  scene.fog = new FogExp2("#140e25", 0.075);
  const geometry = new BoxGeometry(),
    metal = new MeshStandardMaterial({ metalness: 0.64, roughness: 0.31 });
  const blocks = new InstancedMesh(geometry, metal, 24 * 36),
    dummy = new Object3D();
  blocks.frustumCulled = false;
  const sun = new PointLight(0xffcf83, 80),
    rim = new PointLight(0x61dbff, 95);
  scene.add(blocks, sun, rim, new HemisphereLight(0xffe3ca, 0x331061, 1.4));
  const color = new Color();
  let gpu: Awaited<ReturnType<typeof import("./prism").prism>> | undefined;
  let fallback = false;
  let requested = false,
    disposed = false;
  return {
    get backend() {
      return gpu
        ? "WebGPU"
        : (gl ? "WebGL2" : "Canvas 2D") +
            (fallback ? " · Hardware lighting unavailable" : "");
    },
    dispose() {
      disposed = true;
      gpu?.dispose();
      blocks.dispose();
      geometry.dispose();
      metal.dispose();
    },
    draw(f) {
      const { ctx: g, w, h, d, t, c, a, p } = f,
        s = Math.min(w, h);
      if (!requested && c.webgpu && "gpu" in navigator) {
        requested = true;
        // Avoid queuing a compute pass on an emulated adapter. SwiftShader
        // can lose the entire graphics process when both contexts share it.
        navigator.gpu
          .requestAdapter()
          .then(async (adapter) => {
            const info = adapter?.info;
            if (
              !adapter ||
              info?.isFallbackAdapter ||
              /swiftshader|llvmpipe|software/i.test(info?.architecture || "")
            ) {
              fallback = true;
              return;
            }
            if (disposed) return;
            return (await import("./prism")).prism();
          })
          .then((value) => {
            if (!value) return;
            if (disposed) value.dispose();
            else gpu = value;
          })
          .catch((e) => {
            fallback = true;
            console.warn("WebGPU init", String(e));
          });
      }
      const accelerated = !!gl || !!gpu;
      const hand = focus(f),
        mx = (hand.x / w - 0.5) * hand.strength,
        my = (hand.y / h - 0.5) * hand.strength;
      const phase =
        c.seed * 0.639 +
        d.transformation * 0.35 +
        d.response.swirl * 1.6 +
        mx * 1.9;
      const field = clamp(d.keepsakes.length / 5);
      const X = w * (0.5 + 0.15 * mx),
        Y = h * (0.45 + 0.14 * my - 0.045 * a.lift);
      const layers = 24,
        count = 36;
      if (accelerated) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        camera.position.set(
          0.51 * cos(t * 0.32) * c.camera + mx,
          0.42 * sin(t * 0.23) * c.camera - my,
          4,
        );
        camera.lookAt(0, 0.32 + a.lift, -6);
        sun.position.set(1.2 * sin(t * 0.43), 0.5, 1);
        rim.position.set(1.1, -0.9, -5 + cos(t * 0.6) * 3);
        rim.intensity = 118 + 170 * d.closeness;
        sun.intensity = 74 + 59 * a.kick;
      } else wash(g, w, h, "#120d23", "#140a1b", "#070a21");
      let n = 0;
      for (let j = layers - 1; j >= 0; j--) {
        const frac = j / layers;
        const turn = phase * 0.39 + frac * 1.6 * sin(0.31 * t) + 0.13 * t;
        const radius = 2.21 + 0.39 * cos(frac * 14 - t * 0.27) + 0.21 * a.kick;
        const radius2 = (s * 0.76 * Math.pow(0.887, j) * radius) / 2.2;
        for (let i = 0; i < count; i++) {
          const angle = (tau * i) / count + turn;
          const r =
            radius *
            (1 +
              0.081 * cos(6 * angle + frac * 12 + t * 0.5) +
              0.093 * a.snap * (i % 3 === 0 ? 1 : 0));
          const height =
            0.5 +
            0.47 * sin(angle * 3 + frac * 10 + t * 0.27) ** 2 +
            0.48 * field;
          const hue =
            j % 5 === 0
              ? p[0]
              : j % 5 === 1
                ? p[3]
                : i % 3 === 0
                  ? "#e2b171"
                  : "#ffe6c3";
          if (accelerated) {
            dummy.position.set(cos(angle) * r, sin(angle) * r, -j * 0.84);
            dummy.rotation.set(
              0.28 * sin(t * 0.4 + frac * 11),
              0.42 * cos(angle * 3 + t * 0.33),
              angle,
            );
            dummy.scale.set(height, 0.297, 0.49);
            dummy.updateMatrix();
            blocks.setMatrixAt(n, dummy.matrix);
            blocks.setColorAt(n++, color.set(hue));
          } else {
            g.save();
            g.translate(X, Y);
            g.rotate(angle);
            const u = (radius2 * r) / radius,
              L = radius2 * height * 0.44,
              D = radius2 * 0.071;
            g.translate(u, 0);
            g.rotate(0.47 * sin(3 * angle + frac * 12 + 0.42 * t));
            g.fillStyle = j % 2 ? "#261c38" : "#101332";
            g.fillRect(-L * 0.5, -D, L, D * 2);
            g.fillStyle = hue;
            g.globalAlpha *= 0.19 + 0.74 * cos(angle * 2 + t * 0.5) ** 2;
            g.fillRect(-L * 0.5, -D, L, D * 0.27);
            g.fillRect(-L * 0.5, -D, L * 0.18, D * 2);
            g.restore();
          }
        }
      }
      if (accelerated) {
        blocks.instanceMatrix.needsUpdate = true;
        blocks.instanceColor!.needsUpdate = true;
        let image: HTMLCanvasElement | undefined;
        if (gpu) {
          try {
            image = gpu.draw(
              scene,
              camera,
              blocks,
              w,
              h,
              t,
              a.snap,
              d.closeness,
            );
          } catch (e) {
            console.warn("WebGPU render", String(e));
            gpu.dispose();
            gpu = undefined;
            fallback = true;
          }
        }
        if (!image && gl) {
          gl.render(scene, camera);
          image = gl.domElement;
        }
        if (image) g.drawImage(image, 0, 0, w, h);
      }
      g.globalCompositeOperation = "lighter";
      glow(g, X, Y, s * (0.25 + 0.16 * d.bloom), "#ef7e343d");
      glow(g, X, Y, s * 0.12, "#ffc571ca");
      oval(g, X, Y, s * 0.029, s * 0.029, "#ffefba");
    },
  };
}
