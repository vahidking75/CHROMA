import { citadel } from "./citadel";
import * as T from "three";
import { random, type World } from "../model";
import { disposeScene } from "./gpu";
export function dream(gl: T.WebGLRenderer): World {
  const rng = random(719),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.08, 130);
  scene.fog = new T.FogExp2(0x512375, 0.029);
  const sky = new T.Mesh(
    new T.SphereGeometry(92, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { hue: { value: new T.Color() }, time: { value: 0 } },
      vertexShader: `
 varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec3 v;uniform vec3 hue;uniform float time;
 void main(){
 vec3 n=normalize(v);
 float k=max(.0,n.y);
 vec3 c=mix(vec3(.012,.006,.09),hue,exp(-k*5.5));
 c+=vec3(.65,.25,.05)*exp(-k*17.);
 float d=length(n.xy-vec2(.0,.13));
 c+=vec3(1.,.42,.07)*exp(-d*7.);
 if(d<.164&&n.z<0.&& (n.y>.119||fract(n.y*76.+time*.2)>.21))c=vec3(1.,.52+1.95*n.y,.27+n.y);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  scene.add(sky);
  const stars = new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 12000 }, (_, i) =>
        i % 3 === 1 ? rng() * 50 : (rng() - 0.5) * 96,
      ),
      3,
    ),
  );
  scene.add(
    new T.Points(
      stars,
      new T.PointsMaterial({ color: 0xffeeee, size: 0.055, fog: false }),
    ),
  );
  const terrain = new T.PlaneGeometry(90, 90, 160, 160);
  terrain.rotateX(-Math.PI / 2);
  const v = terrain.getAttribute("position");
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i);
    v.setY(
      i,
      (0.14 +
        rng() * 0.21 +
        0.17 * Math.sin(x * 1.14 + z * 0.28) +
        0.23 * Math.cos(z * 0.98 - x * 0.57)) *
        Math.min(16, Math.max(0, Math.abs(x) - 3)) -
        0.35,
    );
  }
  terrain.computeVertexNormals();
  const ground = new T.Mesh(
    terrain,
    new T.MeshStandardMaterial({
      color: 0x170c35,
      flatShading: true,
      metalness: 0.5,
    }),
  );
  const mesh = new T.Mesh(
    terrain,
    new T.MeshBasicMaterial({
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    }),
  );
  ground.add(mesh);
  ground.position.z = -19;
  scene.add(ground);
  const rings = Array.from({ length: 7 }, (_, i) => {
    const ring = new T.Mesh(
      new T.TorusGeometry(5 + i * 0.37, 0.042, 8, 96),
      new T.MeshBasicMaterial(),
    );
    ring.position.set(0, 2, -10 - i * 3);
    scene.add(ring);
    return ring;
  });
  const stone = new T.MeshStandardMaterial({
    color: 0x442069,
    flatShading: true,
  });
  const islands = new T.InstancedMesh(
    new T.ConeGeometry(1, 1.6, 7, 2),
    stone,
    50,
  );
  const steps = new T.InstancedMesh(
    new T.BoxGeometry(1.8, 0.18, 0.48),
    new T.MeshStandardMaterial({ color: 0xffc5de }),
    90,
  );
  const dummy = new T.Object3D();
  scene.add(islands, steps);
  const rocks = Array.from({ length: 50 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (4 + rng() * 17),
    y: rng() * 12,
    z: -rng() * 33,
    scale: 0.16 + rng() * 2,
  }));
  const light = new T.DirectionalLight(0xffa8ed, 3);
  light.position.set(-2, 4, -2);
  const lamp = new T.PointLight(0xff4266, 160);
  lamp.position.set(1, 5, -4);
  scene.add(light, lamp, new T.HemisphereLight(0xc699ff, 0x331155, 1.4));
  const rays = Array.from({ length: 14 }, () => {
    const group = new T.Group();
    for (const sign of [-1, 1]) {
      const wing = new T.Mesh(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.Float32BufferAttribute(
            [0, 0, -0.6, sign, 0, 0.5, 0, 0, 0.24],
            3,
          ),
        ),
        new T.MeshBasicMaterial({ side: T.DoubleSide }),
      );
      group.add(wing);
    }
    scene.add(group);
    return group;
  });
  const districts = citadel(scene);
  let pan = 0,
    rise = 0;
  return {
    draw(frame) {
      const { w, h, a, p, c, ctx, t, touches, budget, dt, d } = frame;
      const garden = c.style === 1;
      districts(frame);

      const opening =
        (d.act[3] + 0.56 * d.response.sustain) * (c.reduced ? 0.12 : 1);
      steps.visible = !garden;
      mesh.visible = !garden;
      ground.scale.y = garden ? 0.13 : 1;
      ground.material.color.set(garden ? p[4] : "#170c35");
      ground.material.roughness = garden ? 0.24 : 0.68;
      scene.fog!.color.set(garden ? p[4] : p[3]);
      (scene.fog as T.FogExp2).density = garden ? 0.046 : 0.029;
      const target = touches.at(-1);
      const drift = t * 0.4 + c.seed + a.progress * 5 + d.transformation;
      pan += ((target ? (target.x - 0.5) * 4 : 0) - pan) * dt * 2;
      rise += ((target ? (0.5 - target.y) * 3 : 0) - rise) * dt * 2;
      cam.aspect = w / h;
      cam.fov = cam.aspect < 1 ? 76 : 59;
      cam.updateProjectionMatrix();
      cam.position.set(
        pan + c.camera * Math.sin(drift * 0.52) * 1.4,
        2.3 + rise + c.camera * (Math.sin(drift * 0.83) * 0.54 + a.voice),
        6.8 - opening * 3.2 + c.camera * 1.4 * Math.cos(drift * 0.64),
      );
      cam.lookAt(d.transformation * 3, garden ? 4 : 2.24, -12);
      cam.rotateZ(
        (0.38 * d.response.swirl +
          0.14 * d.response.windX +
          0.057 * Math.sin(drift) +
          0.38 * d.surprise * d.gravity +
          1.87 * d.act[2]) *
          c.camera,
      );
      sky.material.uniforms.hue.value
        .set(garden ? p[4] : p[2])
        .convertLinearToSRGB()
        .multiplyScalar(
          0.62 -
            0.32 * d.act[1] +
            0.18 * Math.sin(d.part + d.arrival - 1 + t * 0.32),
        );
      sky.material.uniforms.time.value = t;
      lamp.color.set(p[0]);
      light.color.set(p[4]);
      lamp.intensity = 150 + a.energy * 200;
      mesh.material.color.set(p[4]);
      mesh.material.opacity = 0.12 * c.complexity + 0.08 * a.treble;
      ground.position.z = -19 + Math.sin(t * 0.26) * 4;
      rings.forEach((r, i) => {
        r.visible = garden ? i < 3 : i < 5;
        if (garden) {
          r.position.set(
            (i - 1) * 5,
            4.5 + 1.6 * Math.sin(t * 0.32 + i),
            -9 - i,
          );
          r.rotation.x = 0.91 + Math.sin(t * 0.44) * 0.59;
        } else {
          r.position.set(1.8 * Math.sin(0.63 * i + t * 0.13), 2, -10 - i * 3);
        }
        r.material.color
          .set(p[i % 2 ? 0 : 4])
          .lerp(new T.Color(p[1]), 0.3 + 0.25 * Math.sin(i + t));
        r.rotation.y =
          Math.sin(i * 0.42 + t * 0.37) * (0.26 + a.movement * 0.42);
        r.scale.setScalar(
          (garden ? 0.51 : 0.94) +
            0.38 * opening +
            0.065 * Math.sin(t * 1.3 - i * 0.6) +
            0.1 * a.bass +
            0.18 * a.kick +
            0.17 * d.response.echo,
        );
      });
      islands.count = Math.min(
        50,
        Math.round((garden ? 19 : 11) * c.density * budget),
      );
      rocks.forEach(({ x, y, z, scale }, i) => {
        dummy.position.set(
          x,
          y + Math.sin(t * 0.47 + i) * (0.64 + a.voice),
          z + 4 * Math.sin(t * 0.14 + i),
        );
        dummy.scale.setScalar(scale * (0.5 + d.scale * 0.37));
        dummy.rotation.set(Math.PI * (1 + d.gravity * 0.41), t * 0.11 + i, 0);
        dummy.updateMatrix();
        islands.setMatrixAt(i, dummy.matrix);
      });
      islands.instanceMatrix.needsUpdate = true;
      dummy.scale.setScalar(1);
      for (let i = 0; i < 90; i++) {
        const j = i % 45,
          dir = i < 45 ? -1 : 1,
          angle = j * 0.052 + t * 0.08 + d.transformation * 0.73;
        dummy.rotation.set(0, -dir * angle, 0);
        dummy.position.set(
          dir * (4 - 3 * Math.cos(angle)),
          j * 0.159 -
            1.1 +
            Math.sin(j * 0.26 + d.motion * 0.51) * (0.39 + 1.17 * d.surprise),
          -1 - j * 0.42 + Math.sin(angle) * 1.2,
        );
        dummy.updateMatrix();
        steps.setMatrixAt(i, dummy.matrix);
      }
      steps.instanceMatrix.needsUpdate = true;
      rays.forEach((r, i) => {
        const m = touches.at(-1 - i);
        r.visible = !!m || i < 4 * c.density + 8 * d.act[0];
        r.position.set(
          m
            ? (m.x - 0.5) * 10 * cam.aspect
            : Math.sin(i * 0.47 + t * 0.36) * 5 + Math.cos(i * 2.3 + t) * 1.5,
          m ? (1 - m.y) * 7 + t - m.t : 5 + Math.cos(i + t * 0.6) * 1.4,
          m ? -2 - (t - m.t) * 2 : -i * 2,
        );
        r.scale.setScalar(m ? 0.7 : 0.37 + i * 0.05);
        r.rotation.y = Math.sin(i + t * 0.48);
        r.children.forEach((wing, j) => {
          wing.rotation.z = (j ? 1 : -1) * Math.sin(t * 3.2 + i) * 0.71;
          (
            wing as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
          ).material.color.set(p[1]);
        });
      });
      gl.render(scene, cam);
      ctx.drawImage(gl.domElement, 0, 0, w, h);
    },
    dispose: () => disposeScene(scene),
  };
}
