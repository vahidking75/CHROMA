import { MeshStage } from "./mesh";
import * as T from "three";
import { clamp, random, type World } from "../model";
import { disposeScene } from "./gpu";
const { sin, cos, PI } = Math,
  tau = PI * 2;
// A ruled strip swept along a self-intersecting knot. Instances are solid
// folded leaves with independent hinges, so a local tear can travel the braid.
export function geometry(gl?: T.WebGLRenderer): World {
  const cpu = gl ? null : new MeshStage();
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.1, 45);
  scene.background = new T.Color(0x090c12);
  scene.fog = new T.FogExp2(0x0e1018, 0.038);
  const ambient = new T.HemisphereLight(0xfff9ec, 0x403354, 1.65);
  const sun = new T.DirectionalLight(0xffe9c9, 2.36);
  sun.position.set(-4, 6, 3);
  const edge = new T.DirectionalLight(0xb9e3fa, 2.65);
  edge.position.set(4, -2, -3);
  const center = new T.PointLight(0xffb054, 11, 12, 1.5);
  scene.add(ambient, sun, edge, center);
  const group = new T.Group();
  scene.add(group);
  const leaf = new T.BoxGeometry(1, 1, 1);
  const porcelain = new T.MeshStandardMaterial({
    metalness: 0.36,
    roughness: 0.38,
  });
  const sheets = new T.InstancedMesh(leaf, porcelain, 640);
  sheets.frustumCulled = false;
  const trim = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({ metalness: 0.64, roughness: 0.19 }),
    1280,
  );
  trim.frustumCulled = false;
  group.add(sheets, trim);
  const knot = new T.Mesh(
    new T.IcosahedronGeometry(0.42, 1),
    new T.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.35,
      flatShading: true,
    }),
  );
  group.add(knot);
  const dummy = new T.Object3D(),
    base = new T.Vector3(),
    tangent = new T.Vector3(),
    normal = new T.Vector3(),
    side = new T.Vector3(),
    origin = new T.Vector3();
  const m = new T.Matrix4(),
    color = new T.Color();
  const sky = new T.BufferGeometry(),
    r = random(831);
  sky.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 7800 }, () => r() * 28 - 14),
      3,
    ),
  );
  scene.add(
    new T.Points(
      sky,
      new T.PointsMaterial({
        size: 0.013,
        color: 0xffdcba,
        transparent: true,
        opacity: 0.65,
      }),
    ),
  );
  return {
    draw({ ctx, w, h, d, p, c, a, t, budget }) {
      const aspect = w / h,
        loom = c.style === 1;
      camera.aspect = aspect;
      camera.position.z = 10.4 / Math.min(1, aspect);
      camera.far = 50;
      camera.updateProjectionMatrix();
      const drag = d.encounters.at(-1),
        touch = drag ? Math.exp(-drag.age * 0.43) * drag.strength : 0;
      const twist =
        0.62 * d.response.windY +
        1.25 * d.response.swirl +
        0.36 * sin(d.motion * 0.35) +
        0.51 * d.transformation +
        0.28 * a.voice +
        d.surprise * 0.41;
      group.rotation.set(
        0.28 * sin(d.motion * 0.29) + 0.21 + touch * ((drag?.y ?? 0.5) - 0.5),
        0.47 * cos(t * 0.26) + d.transformation * 0.47 + 0.31 * touch,
        0.56 * d.response.windX +
          sin(t * 0.14) * 0.63 +
          d.g.root * 0.42 +
          touch * ((drag?.x ?? 0.5) - 0.5),
      );
      group.position.set(
        (d.focusX - 0.5) * 1.95,
        (0.44 - d.focusY) * 1.36 + 0.38,
        0,
      );
      group.scale.setScalar(
        (loom ? 0.93 : 1) *
          (0.96 + 0.06 * a.bass + 0.135 * a.kick + 0.085 * d.anticipate),
      );
      const count = Math.round(
        (loom ? 174 : 113) *
          (0.72 + 0.38 * budget) *
          (0.77 + 0.23 * c.complexity),
      );
      const turns = 2 + (c.seed % 2),
        lobes = turns + 1;
      const path = (u: number, band: number, out: T.Vector3) => {
        if (loom) {
          const v = lobes * u + 0.37 * sin(d.motion * 0.27);
          const rad = 1.82 + 0.68 * cos(v) + band * 0.09;
          out.set(rad * cos(turns * u), rad * sin(turns * u), 0.94 * sin(v));
        } else {
          const theta = u + band * 2.0944,
            L = 1.72 + 0.63 * cos(3 * u + twist) + 0.24 * sin(2 * u);
          out.set(
            cos(theta) * L,
            sin(theta) * L,
            0.74 * sin(3 * u + twist) +
              0.43 * sin(theta + band) +
              band * 0.32 -
              0.4,
          );
        }
      };
      const gold = new T.Color(p[1]),
        shadow = new T.Color(p[3]),
        ink = new T.Color(p[0]),
        stone = new T.Color(p[4]);
      let index = 0;
      for (let band = 0; band < (loom ? 2 : 3); band++) {
        const n = band === 1 && loom ? Math.round(count * 0.72) : count;
        for (let i = 0; i < n; i++) {
          const u = (tau * i) / n,
            thin = loom && band === 1;
          path(u, band, base);
          path(u + 0.002, band, tangent);
          tangent.sub(base).normalize();
          normal.copy(base).normalize();
          side.crossVectors(normal, tangent).normalize();
          normal.crossVectors(tangent, side).normalize();
          const hinge =
            (loom ? u * 1.5 : sin(u * ((d.g.branches % 3) + 2)) * 0.96) +
            0.43 * band +
            twist * 2 +
            0.15 * sin(7 * u + t) +
            (d.surprise + 2 * d.act[0]) * cos(3 * u);
          side.applyAxisAngle(tangent, hinge);
          normal.applyAxisAngle(tangent, hinge);
          const fragment =
            Math.max(0, cos(u * 3 + t * 0.7 + band)) ** 5 *
            (d.surprise +
              d.act[2] * 1.32 +
              touch * 0.6 +
              0.8 * d.response.sustain +
              0.36 * d.response.echo);
          const length = thin
            ? 0.17
            : loom
              ? 0.63 + 0.25 * sin(4 * u + d.transformation)
              : 0.82 + 0.47 * cos(3 * u + 0.6) + 0.42 * d.bloom;
          origin
            .copy(base)
            .multiplyScalar(thin ? 0.64 : 1)
            .addScaledVector(normal, fragment * 0.79);
          m.makeBasis(tangent, side, normal);
          dummy.quaternion.setFromRotationMatrix(m);
          dummy.rotateY(fragment * 0.9);
          const thick = loom ? (0.82 * 22) / n : 6.7 / n;
          dummy.scale.set(thick, length, thin ? 0.05 : 0.13);
          dummy.position.copy(origin);
          dummy.updateMatrix();
          sheets.setMatrixAt(index, dummy.matrix);
          const bandTint = band === 0 ? gold : band === 1 ? stone : ink;
          color
            .copy(shadow)
            .lerp(
              bandTint,
              0.48 + 0.46 * cos((loom ? 3 : 2) * u + band + d.motion * 0.16),
            );
          if (i % 13 === 0) color.copy(gold);
          sheets.setColorAt(index, color);
          for (let k = 0; k < 2; k++) {
            dummy.scale.set(thick * 1.03, 0.018, thin ? 0.064 : 0.143);
            dummy.position
              .copy(origin)
              .addScaledVector(side, (k - 0.5) * length);
            dummy.updateMatrix();
            trim.setMatrixAt(index * 2 + k, dummy.matrix);
            trim.setColorAt(index * 2 + k, k ? gold : ink);
          }
          index++;
        }
      }
      for (const [mesh, n] of [
        [sheets, index],
        [trim, index * 2],
      ] as const) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
      knot.material.color.copy(ink);
      knot.material.emissive.copy(ink).multiplyScalar(0.21 + 0.42 * d.bloom);
      knot.scale.setScalar(0.87 + 0.24 * a.energy + 0.45 * d.surprise);
      knot.rotation.set(t * 0.28, t * 0.45, d.motion * 0.14);
      center.color.copy(gold);
      center.intensity = 5 + d.bloom * 9 + d.act[1] * 25;
      porcelain.metalness = 0.36 + 0.56 * d.act[1];
      if (!gl && cpu) {
        // Reuse the same instanced matrices for the depth-buffered path.
        ctx.fillStyle = "#090c12";
        ctx.fillRect(0, 0, w, h);
        const points = sky.getAttribute("position");
        ctx.fillStyle = "#ffdcba67";
        for (let k = 0; k < 750; k++)
          ctx.fillRect(
            (points.getX(k) / 28 + 0.5) * w,
            (points.getY(k) / 28 + 0.5) * h,
            1,
            1,
          );
        camera.updateMatrixWorld();
        group.updateMatrixWorld();
        const view = new T.Matrix4().multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        );
        view.multiply(group.matrixWorld);
        cpu.begin(w, h, 1, 0, 0, budget);
        const proj = new T.Matrix4(),
          pt = new T.Vector3(),
          tint = new T.Color();
        for (const mesh of [sheets, trim, knot]) {
          const geo = mesh.geometry,
            pos = geo.getAttribute("position"),
            indices = geo.index?.array;
          const instanced = mesh instanceof T.InstancedMesh;
          for (let i = 0; i < (instanced ? mesh.count : 1); i++) {
            if (instanced) {
              mesh.getMatrixAt(i, m);
              mesh.getColorAt(i, tint);
            } else {
              m.copy(mesh.matrix);
              tint.copy(ink);
            }
            const col = tint.getHex();
            proj.multiplyMatrices(view, m);
            const faceCount = indices ? indices.length : pos.count;
            // BoxGeometry is indexed. The center jewel uses separate vertices.
            for (let j = 0; j < faceCount; j += 3) {
              for (let k = 0; k < 3; k++) {
                const idx = indices ? indices[j + k] : j + k;
                pt.fromBufferAttribute(pos, idx).applyMatrix4(proj);
                cpu.rings[k * 3] = (0.5 + pt.x * 0.5) * w;
                cpu.rings[k * 3 + 1] = (0.5 - pt.y * 0.5) * h;
                cpu.rings[k * 3 + 2] = (1 - pt.z) * h * 19;
              }
              cpu.triangle(0, 6, 3, col);
            }
          }
        }
        cpu.finish(ctx);
        return;
      }
      if (!gl) return;
      gl.render(scene, camera);
      ctx.drawImage(gl.domElement, 0, 0, w, h);
    },
    dispose: () => disposeScene(scene),
  };
}
