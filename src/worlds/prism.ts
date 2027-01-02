// Optional Brass Cathedral backend. Loaded only on request. Share geometry
// and transforms with WebGL so a fallback doesn't change the choreography.
import {
  WebGPURenderer,
  MeshStandardNodeMaterial,
  type Scene,
  type PerspectiveCamera,
  type InstancedMesh,
} from "three/webgpu";
import {
  Fn,
  instanceIndex,
  instancedArray,
  uniform,
  vec3,
  float,
} from "three/tsl";

export async function prism() {
  const renderer = new WebGPURenderer({ antialias: false });
  let lost = false;
  renderer.onDeviceLost = () => {
    lost = true;
  };
  await renderer.init();
  if (!("isWebGPUBackend" in renderer.backend)) {
    renderer.dispose();
    throw Error("WebGPU unavailable");
  }
  const material = new MeshStandardNodeMaterial({
    roughness: 0.26,
    metalness: 0.7,
  });
  const pulse = uniform(0),
    time = uniform(0),
    voice = uniform(0);
  // One light level per instance. The vocal wave travels down the vault.
  const light = instancedArray(864, "float");
  const compute = Fn(() => {
    const i = float(instanceIndex);
    const wave = i.div(36).floor().mul(0.61).add(time).sin().mul(0.5).add(0.5);
    const edge = i.mul(0.524).add(time).cos().pow2();
    light
      .element(instanceIndex)
      .assign(
        wave
          .pow(5)
          .mul(voice.mul(0.62).add(0.14))
          .add(edge.mul(pulse).mul(0.28)),
      );
  })().compute(864);
  material.emissiveNode = vec3(0.98, 0.46, 0.14).mul(
    light.element(instanceIndex),
  );
  return {
    draw(
      scene: Scene,
      camera: PerspectiveCamera,
      mesh: InstancedMesh,
      w: number,
      h: number,
      t: number,
      hit: number,
      singing: number,
    ) {
      if (lost) throw Error("GPU device lost");
      if (renderer.domElement.width !== w || renderer.domElement.height !== h)
        renderer.setSize(w, h, false);
      time.value = t * 1.9;
      pulse.value = hit;
      voice.value = singing;
      renderer.compute(compute);
      const old = mesh.material;
      try {
        mesh.material = material;
        renderer.render(scene, camera);
      } finally {
        mesh.material = old;
      }
      return renderer.domElement;
    },
    dispose() {
      material.dispose();
      renderer.dispose();
    },
  };
}
