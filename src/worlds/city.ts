import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  HemisphereLight,
  DirectionalLight,
  Object3D,
  Color,
  type WebGLRenderer,
} from "three";
import { art, hills, cos, sin, ramp, glow, oval, type Frame } from "./studio";
import { wash, poly } from "./etch";
import type { World } from "../model";
export function city(gl?: WebGLRenderer): World {
  const scene = new Scene(),
    cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const mesh = gl
    ? new InstancedMesh(
        new BoxGeometry(),
        new MeshStandardMaterial({ roughness: 0.48, metalness: 0.18 }),
        180,
      )
    : null;
  const key = new DirectionalLight(0xffedcb, 3.8);
  key.position.set(-5, 8, 2);
  if (mesh) {
    scene.add(mesh, key, new HemisphereLight(0xfff7ea, 0x61416b, 1.75));
    mesh.frustumCulled = false;
  }
  const pose = new Object3D(),
    color = new Color();
  return {
    get backend() {
      return mesh ? "WebGL2 · Instanced city" : "Canvas · Isometric city";
    },
    dispose() {
      if (mesh) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
    draw(f: Frame) {
      const { g, w, h, d, p, s, t, x, y, U, c, k, point, turn } = art(f);
      const R = U * 0.098 * s.scale,
        a =
          t * 0.17 +
          d.g.drift +
          turn * 1.36 +
          (point.x / w - 0.5) * k * 2 +
          s.spiral;
      const lift = (0.5 - point.y / h) * k * U * 0.25;
      wash(g, w, h, "#15224c", p[4], p[1], p[0]);
      glow(g, w - x, y * 0.86, R * 4, p[1]);
      oval(g, w - x, y * 0.86, R * 1.23, R * 1.23, p[1]);
      for (let i = 0; i < 3; i++)
        hills(
          g,
          w,
          h,
          t,
          h * (0.65 + i * 0.093),
          [p[3] + "55", p[3] + "85", p[3]][i],
          i + 2,
        );
      const blocks: {
        X: number;
        Y: number;
        Z: number;
        width: number;
        height: number;
        tint: string;
        angle: number;
      }[] = [];
      const add = (
        X: number,
        Y: number,
        Z: number,
        width: number,
        height: number,
        tint: string,
        angle = 0,
      ) => blocks.push({ X, Y, Z, width, height, tint, angle });
      if (c.style) {
        for (let j = 0; j < 7; j++) {
          const radius = 1.04 + j * 0.36,
            rot = a + j * 0.91 + s.fold * j * 0.36;
          for (let i = 0; i < 10; i++) {
            const u = i * 0.628319 + rot,
              ht = 0.38 + (0.6 + 0.31 * s.emerge) * (0.94 + sin(t + i * 4 + j));
            add(
              radius * cos(u),
              j * 0.83 - 3.1 + ht * 0.5,
              radius * sin(u),
              0.64,
              ht,
              p[(i + j) % 3],
              u,
            );
            add(
              radius * cos(u),
              j * 0.83 - 3.1,
              radius * sin(u),
              0.76,
              0.14,
              p[3],
              u,
            );
          }
        }
      } else {
        for (let i = 0; i < 62; i++) {
          const u = a + i * 0.181,
            dist = 2.66 + 0.85 * sin(i * 0.27 + t * 0.39) + s.fold * 0.45;
          const X = dist * cos(u),
            Z = dist * sin(u),
            Y = (i - 31) * 0.104 + 0.36 * sin(u * 2 + t) + s.collide * 0.27;
          add(X, Y, Z, 1.02, 0.16, i % 6 === 0 ? p[0] : p[1], u);
          if (i % 6 === 0) {
            add(X, Y - 1.42, Z, 0.47, 2.7, p[2], u);
            add(X, Y - 2.8, Z, 0.66, 0.16, p[1], u);
          }
        }
      }
      if (mesh && gl) {
        // Composite the instanced sculpture over the procedural sky.
        cam.left = -x / R;
        cam.right = (w - x) / R;
        cam.top = (y - lift) / R;
        cam.bottom = (y - lift - h) / R;
        cam.position.set(0, 10, 20);
        cam.lookAt(0, 0, 0);
        cam.updateProjectionMatrix();
        mesh.count = blocks.length;
        blocks.forEach(({ X, Y, Z, width, height, tint, angle }, j) => {
          pose.position.set(X, Y, Z);
          pose.scale.set(width, height, width * 0.76);
          pose.rotation.y = -angle;
          pose.updateMatrix();
          mesh.setMatrixAt(j, pose.matrix);
          mesh.setColorAt(j, color.set(tint));
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
        if (gl.domElement.width !== w || gl.domElement.height !== h)
          gl.setSize(w, h, false);
        const old = gl.getClearColor(new Color()),
          opacity = gl.getClearAlpha();
        gl.setClearColor(0, 0);
        gl.render(scene, cam);
        g.drawImage(gl.domElement, 0, 0, w, h);
        gl.setClearColor(old, opacity);
      } else {
        blocks.sort((l, b) => l.Z - b.Z + 0.4 * (l.Y - b.Y));
        for (const { X, Y, Z, width, height, tint, angle } of blocks) {
          const u = x + X * R,
            v = y - lift + (0.45 * Z - 0.89 * (Y + height / 2)) * R,
            l = width * R * 0.54,
            b = l * 0.5,
            H = height * R * 0.89;
          poly(g, tint, u - l, v, u, v - b, u + l, v, u, v + b);
          poly(
            g,
            ramp(g, u - l, v, u, v + H, tint, p[0]),
            u - l,
            v,
            u,
            v + b,
            u,
            v + b + H,
            u - l,
            v + H,
          );
          poly(
            g,
            ramp(g, u, v, u + l, v + H, p[3], p[4]),
            u,
            v + b,
            u + l,
            v,
            u + l,
            v + H,
            u,
            v + b + H,
          );
        }
      }
    },
  };
}
