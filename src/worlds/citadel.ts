import * as T from "three";
import { derived } from "../genome";
import { random, type Frame } from "../model";
// Two neighboring districts are cross-grown around section boundaries.
// A returning motif restores its skyline, while the lanterns take new routes.
export function citadel(scene: T.Scene) {
  const tower = new T.InstancedMesh(
    new T.CylinderGeometry(0.68, 0.93, 1, 9),
    new T.MeshStandardMaterial({
      roughness: 0.7,
      metalness: 0.13,
      flatShading: true,
    }),
    224,
  );
  const crown = new T.InstancedMesh(
    new T.ConeGeometry(1, 1.55, 12),
    new T.MeshStandardMaterial({ metalness: 0.38, roughness: 0.34 }),
    224,
  );
  const lights = new T.InstancedMesh(
    new T.OctahedronGeometry(0.11),
    new T.MeshBasicMaterial({ color: 0xffdc8d }),
    224,
  );
  const arch = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.12, 8, 44, Math.PI),
    new T.MeshStandardMaterial({ color: 0xffe8bf, roughness: 0.4 }),
    22,
  );
  const isles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ flatShading: true, color: 0x433349 }),
    22,
  );
  scene.add(tower, crown, lights, arch, isles);
  const dummy = new T.Object3D();
  for (const obj of [tower, crown, lights, arch, isles])
    obj.frustumCulled = false;
  let prev = 0,
    last = -1;
  return ({ c, d, t, p, a, budget }: Frame) => {
    const garden = c.style === 1;
    const root = d.current.root;
    if (root !== last) {
      prev = last < 0 ? root : last;
      last = root;
    }
    const stone = new T.Color(p[3]),
      dusk = new T.Color(p[2]),
      pearl = new T.Color(p[1]),
      tint = new T.Color();
    let n = 0,
      m = 0;
    for (let j = 0; j < 2; j++) {
      const scale =
        prev === last ? j : Math.sqrt(j ? d.arrival : 1 - d.arrival);
      if (!scale) continue;
      for (let i = 0; i < 10; i++) {
        const rng = random(derived(j ? last : prev, i));
        const side = i % 2 ? -1 : 1;
        const x =
          (garden ? 1.6 + 0.56 * i : 4.42 + 0.78 * i) * side +
          1.6 * Math.sin(d.motion * 0.24 + i);
        const y =
          (garden ? 3.9 + rng() * 4.3 : 0.15 + rng() * 1.06) +
          0.43 * Math.sin(i + t * 0.52) +
          d.surprise * 1.4;
        const z = -2 - i * 2.33;
        const R = scale * (0.98 + rng() * 1.41);
        dummy.rotation.set(0, t * 0.1 + i, 0);
        dummy.position.set(x, y, z);
        dummy.scale.set(R, 0.44 * R, R);
        dummy.updateMatrix();
        isles.setMatrixAt(m, dummy.matrix);
        const upside = garden && i % 3 === 1;
        const flip = upside ? -1 : 1;
        dummy.position.set(x, y + 0.23 * R * flip, z);
        dummy.rotation.set(
          upside ? Math.PI : 0,
          0.4 * Math.cos(i + t * 0.28),
          0,
        );
        dummy.scale.setScalar(R * (1.15 + d.anticipate * 0.25));
        dummy.updateMatrix();
        arch.setMatrixAt(m++, dummy.matrix);
        for (let k = 0; k < 5 + Math.round(5 * budget); k++) {
          const theta = rng() * 6.28 + t * 0.08;
          const distance = R * 0.78 * rng();
          const X = x + Math.sin(theta) * distance,
            Z = z + Math.cos(theta) * distance;
          const h = R * (0.47 + rng() ** 2 * 1.69) * (0.93 + 0.18 * a.voice);
          const radius = (0.076 + 0.106 * rng()) * R;
          const Y = y + R * 0.27 * flip;
          dummy.rotation.set(upside ? Math.PI : 0, theta, 0);
          dummy.position.set(X, Y + flip * h * 0.5, Z);
          dummy.scale.set(radius, h, radius);
          dummy.updateMatrix();
          tower.setMatrixAt(n, dummy.matrix);
          tint.copy(stone).lerp(pearl, rng() * 0.63);
          tower.setColorAt(n, tint);
          dummy.position.y = Y + flip * (h + 0.65 * radius);
          dummy.scale.set(radius, radius * (1.63 + 1.14 * d.bloom), radius);
          dummy.updateMatrix();
          crown.setMatrixAt(n, dummy.matrix);
          crown.setColorAt(n, tint.copy(dusk).lerp(pearl, rng()));
          dummy.position.y +=
            flip * (radius * 1.43 + 0.15 + 0.16 * Math.sin(t * 1.5 + n));
          dummy.scale.setScalar(scale * (0.26 + 0.13 * d.closeness));
          dummy.updateMatrix();
          lights.setMatrixAt(n++, dummy.matrix);
        }
      }
    }
    for (const obj of [tower, crown, lights, arch, isles]) {
      obj.count = obj === arch || obj === isles ? m : n;
      obj.instanceMatrix.needsUpdate = true;
      if (obj.instanceColor) obj.instanceColor.needsUpdate = true;
    }
  };
}
