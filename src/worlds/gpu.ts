import { pearls } from "./pigment";
import * as T from "three";
import pressure from "./pressure.frag?raw";
import current from "./current.frag?raw";
import { random, type Frame, type World } from "../model";
export function disposeScene(scene: T.Scene) {
  scene.traverse((obj) => {
    if ("geometry" in obj) {
      const m = obj as T.Mesh;
      m.geometry.dispose();
      [m.material].flat().forEach((a) => a.dispose());
      if (m instanceof T.InstancedMesh) m.dispose();
    }
  });
}
export function liquid(gl: T.WebGLRenderer): World {
  const scene = new T.Scene(),
    camera = new T.Camera();
  const waves = gl.extensions.has("EXT_color_buffer_float");
  let front = new T.WebGLRenderTarget(224, 144, {
      type: T.HalfFloatType,
      depthBuffer: false,
    }),
    back = front.clone();
  const uniforms = {
    spin: { value: new T.Vector4() },
    direction: { value: new T.Vector4() },
    mode: { value: new T.Vector4() },
    profile: { value: new T.Vector4() },
    field: { value: front.texture },
    stepSize: { value: 0 },
    res: { value: new T.Vector2() },
    motion: { value: new T.Vector4() },
    music: { value: new T.Vector4() },
    shape: { value: new T.Vector4() },
    colors: { value: Array.from({ length: 5 }, () => new T.Color()) },
    touch: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
  };
  scene.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        fragmentShader: current,
        vertexShader:
          "varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
        depthWrite: false,
      }),
    ),
  );
  const sim = new T.Scene();
  sim.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        fragmentShader: pressure,
        vertexShader:
          "varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
      }),
    ),
  );
  const rng = random(88);
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 24000 }, () => rng() * 2 - 1),
      3,
    ),
  );
  scene.add(
    new T.Points(
      dust,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        blending: T.AdditiveBlending,
        depthTest: false,
        vertexShader: `
 uniform vec4 motion,music;uniform vec2 res;varying vec2 id;
 void main(){
 vec2 p=position.xy;
 float z=position.z,t=motion.x;
 p+=.033*vec2(sin(t+z*33.),cos(t*.6+z*31.));
 gl_Position=vec4(p,0.,1.);gl_PointSize=1.+res.y*.005*pow(abs(z),6.)*(1.+music.w);
 id=vec2(z,exp(-pow(abs(p.y-.12)*2.,2.)));
 }`,
        fragmentShader: `varying vec2 id;uniform vec3 colors[5];void main(){
 float k=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(colors[1],colors[3],.5+.5*sin(id.x*52.))+.32,(1.-smoothstep(.0,.5,k))*id.y*(.24+.6*abs(id.x)));
 }`,
      }),
    ),
  );
  return {
    draw(frame: Frame) {
      const { w, h, a, p, c, ctx, t, dt, touches, budget, d } = frame;
      const { ring, swirl, echo } = d.response;
      uniforms.spin.value.set(
        ring?.x ?? 0.5,
        1 - (ring?.y ?? 0.5),
        swirl,
        echo,
      );
      uniforms.direction.value.set(
        d.transformation,
        d.focusX,
        d.focusY,
        d.surprise,
      );
      uniforms.mode.value.set(
        c.style,
        d.motion,
        d.g.spread,
        d.event?.type ?? -1,
      );
      uniforms.res.value.set(w, h);
      uniforms.profile.value.set(a.character, a.colorShift, a.arc, a.kick);
      uniforms.motion.value.set(
        t * 0.63,
        (((c.seed - 42) * 0.71) % 100) +
          d.transformation * 0.52 +
          a.character * 3.9 +
          a.arc * 1.2 +
          a.colorShift * 3.1,
        a.energy,
        a.tone + 0.36 * a.progress,
      );
      uniforms.music.value.set(a.bass, a.energy, a.voice, a.onset);
      uniforms.shape.value.set(
        c.complexity,
        c.intensity,
        waves ? 1 : 0,
        c.camera,
      );
      uniforms.colors.value.forEach((v, i) =>
        v.set(p[i]).convertLinearToSRGB(),
      );
      uniforms.touch.value.forEach((v, i) => {
        const m = touches.at(-1 - i);
        if (m)
          v.set(
            m.x,
            1 - m.y,
            Math.max(0, t - m.t),
            m.force * (0.72 + d.bloom * 0.5) * d.g.spread,
          );
        else v.set(0, 0, 0, 0);
      });
      dust.setDrawRange(0, Math.floor(3400 * c.density * budget));
      if (waves && (touches.length || a.onset > 0.015 || a.energy > 0.03)) {
        uniforms.stepSize.value = Math.min(1, dt * 52);
        gl.setRenderTarget(back);
        gl.render(sim, camera);
        gl.setRenderTarget(null);
        [front, back] = [back, front];
        uniforms.field.value = front.texture;
      }
      gl.render(scene, camera);
      ctx.drawImage(gl.domElement, 0, 0, w, h);
      pearls(frame);
    },
    dispose() {
      disposeScene(scene);
      disposeScene(sim);
      front.dispose();
      back.dispose();
    },
  };
}
