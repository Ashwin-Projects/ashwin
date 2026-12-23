import * as THREE from "three";
import { bladeGeometry, cellRing, edgeBand, glassElement, grooves, lathe, ribbedRing, scaleTexture } from "./geometry";

// The lens: barrel parts, five glass elements and a nine-blade aperture, built along +Y (front at the top).
// Each part sits in its own group so the scene can separate, pop forward and scatter the parts.

export type Part = {
  group: THREE.Group;
  baseY: number;     // assembled height along the axis
  spread: number;    // how far it moves along the axis when the lens comes apart
  scatter: THREE.Vector3; // where it drifts in the projects section
  spin: THREE.Vector3;
  glass: boolean;
  pop: number;       // damped amount it is brought forward (research)
  glassMesh?: THREE.Mesh; // glass elements: the mesh whose first material is the glass
  cellMat?: THREE.MeshPhysicalMaterial; // glass elements: the element's own anodised cell (warmed when it comes forward)
};

export type Lens = {
  root: THREE.Group; parts: Part[]; elements: Part[]; setAperture: (open: number) => void;
  frontGlass: THREE.MeshPhysicalMaterial | null; // the refracting front element (null on phones: reflection-only glass)
  innerGlass: THREE.MeshPhysicalMaterial;        // the coated, reflection-only inner elements
  // Research scenes: the element that comes forward switches to its own coated, reflection-only glass, so the
  // illustration behind shows through it clean (the refraction pass smeared a bright streak across it).
  setPopped: (index: number, on: boolean) => THREE.MeshPhysicalMaterial;
};

// Built in steps: `pause` gives the page a turn between parts, so building never holds it up for long.
// `detail` scales the number of segments around the axis (phones use fewer; the lens is small on screen there).
export async function buildLens(
  { simpleGlass, detail = 1 }: { simpleGlass: boolean; detail?: number },
  pause: () => Promise<void> = async () => {},
): Promise<Lens> {
  const seg = (n: number) => Math.max(48, Math.round(n * detail));
  // Materials: black anodised aluminium, bare machined aluminium, chrome mount, rubber grip, matte interior.
  const anodised = new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 0.85, roughness: 0.42, anisotropy: 0.4, clearcoat: 1, clearcoatRoughness: 0.32 });
  const machined = new THREE.MeshPhysicalMaterial({ color: 0xb8bbc0, metalness: 1, roughness: 0.22, anisotropy: 0.8 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xd6d8dc, metalness: 1, roughness: 0.1 });
  const rubber = new THREE.MeshPhysicalMaterial({ color: 0x161618, metalness: 0, roughness: 0.6, specularIntensity: 0.6, sheen: 0.6, sheenRoughness: 0.5, sheenColor: 0x3a3a40 });
  const interior = new THREE.MeshStandardMaterial({ color: 0x060607, metalness: 0, roughness: 0.95 });
  const scale = new THREE.MeshPhysicalMaterial({ map: scaleTexture(), metalness: 0.3, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const bladeMat = new THREE.MeshPhysicalMaterial({ color: 0x3c3e42, metalness: 0.35, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide });

  // Glass. Front element: real refraction through the transmission pass, a little dispersion, and a thin-film
  // coating that tints reflections green and violet. three.js cannot refract one glass element through another,
  // so the inner elements are reflection-only glass (black base, added on top): through the front element you see
  // their coated reflections, as in a real lens, and the aperture behind them stays visible.
  // Phones use reflection-only glass everywhere (no transmission pass).
  const coating = { iridescence: 0.85, iridescenceIOR: 1.45, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 300 }; // violet-blue coatings
  const innerGlass = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.02, ior: 1.65, specularIntensity: 1,
    envMapIntensity: 1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...coating });
  const frontGlass = simpleGlass ? innerGlass
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.012, transmission: 1, thickness: 0.14, ior: 1.62,
        dispersion: 0.25, attenuationColor: new THREE.Color(0xf3f0ea), attenuationDistance: 2.5, specularIntensity: 1,
        envMapIntensity: 1, depthWrite: false, ...coating });

  await pause();

  const root = new THREE.Group();
  const parts: Part[] = [];
  const add = (meshes: THREE.Object3D[], baseY: number, spread: number, isGlass = false) => {
    const group = new THREE.Group();
    meshes.forEach((m) => group.add(m));
    group.position.y = baseY;
    spread *= 0.55; // overall separation when the lens comes apart
    root.add(group);
    const rnd = (k: number) => Math.sin(parts.length * 12.9898 + k * 78.233) * 0.5 + 0.5; // fixed pseudo-random
    const ang = rnd(1) * Math.PI * 2;
    const part: Part = {
      group, baseY, spread, glass: isGlass, pop: 0,
      scatter: new THREE.Vector3(Math.cos(ang) * (0.9 + rnd(2) * 1.1), (rnd(3) - 0.5) * 1.6, Math.sin(ang) * (0.7 + rnd(4))),
      spin: new THREE.Vector3(rnd(5) - 0.5, rnd(6) - 0.5, rnd(7) - 0.5).multiplyScalar(1.2),
    };
    parts.push(part);
    return part;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);

  // Mount (back): chrome flange, inner bore and three bayonet tabs.
  const mount = lathe([[0.245, -0.06], [0.3, -0.06], [0.318, -0.045], [0.322, 0.0], [0.322, 0.06], [0.24, 0.06], [0.24, -0.02], [0.245, -0.06]], { mats: [0, 0, 0, 0, 1, 1, 0], segments: seg(192) });
  const tabs = [0, 1, 2].map((k) => mesh(lathe([[0.215, -0.1], [0.3, -0.1], [0.3, -0.065], [0.215, -0.065], [0.215, -0.1]], { phiStart: k * 2.094 + 0.3, phiLength: 0.62, segments: 24 }), chrome));
  add([mesh(mount, [chrome, interior]), ...tabs], 0, -1.7);
  await pause();

  // Rear barrel: chamfered black body, a thin machined accent ring, the core tube under the focus grip,
  // and the dark inner wall.
  const rear = lathe([
    [0.33, 0.06], [0.352, 0.08], [0.362, 0.12], [0.366, 0.39], [0.369, 0.4], [0.373, 0.405], [0.373, 0.445], [0.369, 0.45],
    [0.366, 0.46], [0.366, 0.86], [0.3, 0.86], [0.285, 0.84], [0.28, 0.1], [0.27, 0.06], [0.33, 0.06],
  ], { mats: [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 2, 2, 2, 2], segments: seg(192) });
  add([mesh(rear, [anodised, machined, interior])], 0, -1.05);
  await pause();

  // Focus ring: rubber with axial ribs between two plain lips.
  const lipsAndCaps = lathe([[0.37, 0.47], [0.398, 0.47], [0.401, 0.475], [0.401, 0.5], [0.394, 0.505]], { mats: [0, 0, 0, 0], segments: seg(192) });
  const lipsTop = lathe([[0.394, 0.815], [0.401, 0.82], [0.401, 0.845], [0.398, 0.85], [0.37, 0.85]], { mats: [0, 0, 0, 0], segments: seg(192) });
  add([mesh(lipsAndCaps, anodised), mesh(ribbedRing(0.404, 0.01, 84, 0.505, 0.815), rubber), mesh(lipsTop, anodised)], 0, 0.15);
  await pause();

  // Front barrel: scale band with tick marks, a ring with fine grooves, the filter lip and the inner wall.
  const frontPts: [number, number][] = [
    [0.37, 0.865], [0.386, 0.865], [0.389, 0.87], [0.389, 0.97], [0.395, 0.975],
    ...grooves(0.416, 0.982, 1.08, 16, 0.0012), [0.41, 1.105], [0.4, 1.115], [0.368, 1.115], [0.362, 1.105],
    [0.356, 1.095], [0.352, 0.88], [0.37, 0.865],
  ];
  const lipStart = frontPts.length - 5; // segment from [0.368, 1.115] down into the barrel
  const frontGeo = lathe(frontPts, { mats: frontPts.slice(1).map((_, i) => (i === 2 ? 1 : i >= lipStart ? 2 : 0)), segments: seg(192) });
  // The fine grooves are narrower than a pixel at most sizes. Steep groove facets catch the rim light one by one
  // (amber specks), so the grooves are shallow and the ring has a satin finish with only a faint clearcoat.
  const satin = new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 0.85, roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.6 });
  add([mesh(frontGeo, [satin, scale, interior])], 0, 0.95);
  await pause();

  // Glass, rear to front. Each element: clear radius, centre thickness, front and back curvature.
  // Each element has a blackened ground edge (as real elements do, to stop stray light) and sits in a thin
  // anodised cell; the cell's bright chamfers give the element a readable outline when it floats free.
  const edge = new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, metalness: 0, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const el = (a: number, tc: number, R1: number, R2: number, y: number, spread: number, m: THREE.Material = innerGlass) => {
    const [y0, y1] = edgeBand(tc, R1, R2, a);
    const glass = mesh(glassElement(a, tc, R1, R2, 24, seg(128)), [m, edge]);
    const cellMat = anodised.clone();
    const part = add([glass, mesh(cellRing(a, y0, y1, a > 0.33 ? 0.006 : 0.016, seg(128)), cellMat)], y, spread, true);
    part.glassMesh = glass;
    part.cellMat = cellMat;
    return part;
  };
  const rearEl = el(0.22, 0.08, 2.0, 0.9, 0.2, -1.4);
  const e4 = el(0.24, 0.12, 0.7, 2.5, 0.37, -0.7);
  await pause();
  const e3 = el(0.23, 0.045, -0.8, -0.9, 0.62, 0.35);
  const e2 = el(0.28, 0.1, 1.2, 1.5, 0.79, 0.75);
  await pause();
  const frontEl = el(0.345, 0.14, 0.75, -2.0, 1.035, 1.4, frontGlass);
  await pause();

  // Aperture: nine blades laid across the axis, each a hair above the last so they overlap like real blades.
  const blades = new THREE.Group();
  const N = 9, rOut = 0.276;
  const bladeMeshes = Array.from({ length: N }, (_, i) => {
    const m = new THREE.Mesh(bladeGeometry(i, N, rOut * 0.9, rOut), bladeMat);
    // Real blades overlap at a slight slant, so each catches the light a little differently: tilt each one
    // a few degrees about its own radial line.
    const phiC = (i / N) * Math.PI * 2;
    m.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(phiC), Math.sin(phiC), 0), 0.09);
    const holder = new THREE.Group();
    holder.rotation.x = -Math.PI / 2;
    holder.position.y = i * 0.0016;
    holder.add(m);
    blades.add(holder);
    return m;
  });
  add([blades], 0.5, 0);
  let lastOpen = -1;
  const setAperture = (open: number) => {
    if (Math.abs(open - lastOpen) < 0.002) return;
    lastOpen = open;
    bladeMeshes.forEach((m, i) => { m.geometry.dispose(); m.geometry = bladeGeometry(i, N, Math.max(0.004, open) * rOut, rOut); });
  };
  setAperture(0.62);

  root.position.y = -0.53; // centre the lens on its middle
  const elements = [frontEl, e2, e3, e4, rearEl];
  const restMats = elements.map((p) => (p.glassMesh!.material as THREE.Material[])[0]);
  const popMats = elements.map(() => innerGlass.clone());
  const setPopped = (index: number, on: boolean) => {
    (elements[index].glassMesh!.material as THREE.Material[])[0] = on ? popMats[index] : restMats[index];
    return popMats[index];
  };
  return { root, parts, elements, setAperture, frontGlass: simpleGlass ? null : frontGlass, innerGlass, setPopped };
}
