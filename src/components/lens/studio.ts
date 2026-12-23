import * as THREE from "three";
import type { StudioTints } from "./looks";

// A photo studio made in code: a near-black room with a few bright softboxes and strip lights, baked into
// a prefiltered environment map. Metal and glass get their highlights from these panels (no image files).
// The panels are tinted by the chosen look, so the reflections carry its colour.
export async function makeStudio(renderer: THREE.WebGLRenderer, tint: StudioTints): Promise<THREE.Texture> {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x040303, side: THREE.BackSide })));

  const panel = (w: number, h: number, intensity: number, pos: [number, number, number], color: string) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  // The hero camera looks from front right, so the front glass mirrors the front-left-below of the room:
  // the ring light and a soft card sit there; strips above and to the right draw the barrel's edges.
  panel(7, 3.5, 9, [-3, 6, 5], tint.key);          // key: large softbox, above, front left
  panel(0.8, 12, 16, [7, 0.5, 2], tint.strip);     // long strip on the right: the bright line down the barrel
  panel(14, 0.6, 10, [0, 8, 1], tint.strip);       // long strip overhead: the top edge of the barrel
  panel(0.5, 12, 7, [-7, -0.5, -1], tint.strip);   // thinner strip on the left
  panel(12, 1.4, 6, [0, 3.5, -8], tint.strip);     // broad light behind: neutral, because the barrel's sides mirror it
  // Colour only in thin strips that grazing edges alone can mirror: high behind (the top edges) and far behind on
  // the left (the left silhouette). A broad coloured panel would tint the whole barrel and lose its black finish.
  panel(10, 0.25, 12, [0, 7, -5], tint.rim);
  panel(0.3, 10, 9, [-4, 0, -9], tint.rim);
  // Rim light. Silhouette edges mirror what lies straight behind the lens as seen from the hero camera, so a panel
  // there outlines the lens in colour without touching its broad sides.
  panel(5, 5, 12, [-7, -1.6, -6.4], tint.rim);
  panel(4, 2, 2.5, [3, -5, 4], tint.fill);         // fill from below
  panel(3.5, 2.2, 1.4, [-5.5, 2.4, 6.5], tint.card); // soft card mirrored in the upper part of the front glass
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.16, 12, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint.ring).multiplyScalar(5) }));
  ring.position.set(-6.2, -1.2, 6.4); ring.lookAt(0, 0, 0); room.add(ring); // ring light: the circle in the front glass

  const pmrem = new THREE.PMREMGenerator(renderer);
  await compileFilters(renderer, pmrem);
  const env = pmrem.fromScene(room, 0.01, 0.1, 50, { size: 512 }).texture;
  pmrem.dispose();
  room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return env;
}

// three's generator filters the map with large shaders (a 256-sample GGX loop) that it compiles the first time it
// draws, which froze the page for one to three seconds. A dry run with drawing switched off makes it create those
// shaders, the browser compiles them in parallel (compileAsync) while the still image shows, and the real run then
// reuses the compiled programs. This reads two internal fields of the generator; if they change, it does nothing
// and the real run compiles as before.
type CubeMapGen = {
  render: (target: THREE.WebGLRenderTarget, lod: number, material: THREE.Material) => void;
  _boxMesh: THREE.Mesh;
  _cubeCamera: THREE.CubeCamera;
};
async function compileFilters(renderer: THREE.WebGLRenderer, pmrem: THREE.PMREMGenerator) {
  const gen = (pmrem as unknown as { _cubeMapGenerator?: CubeMapGen })._cubeMapGenerator;
  if (!gen || typeof gen.render !== "function" || !gen._boxMesh || !gen._cubeCamera?.children[0]) return;
  const materials = new Set<THREE.Material>();
  const draw = gen.render;
  gen.render = (_target, _lod, material) => { materials.add(material); };
  let dry: THREE.WebGLRenderTarget;
  try { dry = pmrem.fromScene(new THREE.Scene(), 0.01, 0.1, 50, { size: 512 }); } finally { gen.render = draw; }
  // The filters draw into half-float cube targets (no tone mapping), so they are compiled with one bound.
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(dry);
  const jobs = [...materials].map((m) => { gen._boxMesh.material = m; return renderer.compileAsync(gen._boxMesh, gen._cubeCamera.children[0] as THREE.Camera); });
  renderer.setRenderTarget(previous);
  await Promise.all(jobs).catch(() => undefined);
  dry.dispose();
}
