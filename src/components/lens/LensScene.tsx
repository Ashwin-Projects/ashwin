"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { makeBackdrop, makeBackdropUniforms, makeDiscView, makeGrid } from "./backdrop";
import { buildLens, type Lens } from "./lensModel";
import { INK, STUDIO, lightAt } from "./looks";
import { focusAt, poseAt, readStage, type Pose } from "./path";
import { makeStudio } from "./studio";

declare global { interface Window { __heroFrames?: number; __stage?: number } }

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Portrait screens: the lens window (see LensWindow) most on screen, or the nearest one if none is.
function pickWindow(h: number) {
  let best: DOMRect | null = null, bestVis = 0, near: DOMRect | null = null, nearD = Infinity;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-lens-window]"))) {
    const r = el.getBoundingClientRect();
    if (r.height === 0) continue;
    const vis = Math.min(r.bottom, h) - Math.max(r.top, 0);
    if (vis > bestVis) { bestVis = vis; best = r; }
    const d = Math.abs((r.top + r.bottom) / 2 - h / 2);
    if (d < nearD) { nearD = d; near = r; }
  }
  const r = best ?? near;
  return r ? { top: r.top, bottom: r.bottom, vis: bestVis } : null;
}

// Gives the page a turn: loading work is split into small tasks so taps and scrolling stay responsive.
const yieldToPage = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

type RigProps = { simple: boolean; onCompiled: () => void; onFirstFrame: () => void };

// Builds the lens in small steps (phones with fewer segments around the axis), then sets up the scene.
function Rig(props: RigProps) {
  const [lens, setLens] = useState<Lens | null>(null);
  useEffect(() => {
    let live = true;
    buildLens({ simpleGlass: props.simple, detail: props.simple ? 0.5 : 1 }, yieldToPage).then((l) => { if (live) setLens(l); });
    return () => { live = false; };
  }, [props.simple]);
  return lens ? <LensRig {...props} lens={lens} /> : null;
}

function LensRig({ simple, onCompiled, onFirstFrame, lens }: RigProps & { lens: Lens }) {
  const { gl, scene, camera } = useThree();
  const tilt = useMemo(() => new THREE.Group(), []);   // cursor tilt
  const axis = useMemo(() => { const g = new THREE.Group(); g.rotation.x = Math.PI / 2; return g; }, []); // lens +Y -> world +Z
  const cur = useRef<Pose | null>(null);
  const stage = useRef(0);
  const pointer = useRef([0, 0]);
  const tiltNow = useRef([0, 0]);
  const first = useRef(false);
  const mask = useRef("");
  // Thin-film coating strength. Phones use the coated inner glass for every element, where at full strength it
  // reads as violet and blue streaks; there it stays faint so the lens keeps the warm look.
  const irid = simple ? 0.3 : 0.85;

  // Backdrop, the three research illustrations and the lights, all set up once.
  const bgU = useMemo(() => makeBackdropUniforms(), []);
  const backdrop = useMemo(() => makeBackdrop(bgU), [bgU]);
  const fish = useMemo(() => makeGrid(bgU), [bgU]);          // study 1: a fine grid the glass bends
  const view = useMemo(() => makeDiscView(bgU), [bgU]);      // studies 2 and 3: JPEG blocks, an empty room
  const lights = useMemo(() => ({ key: new THREE.DirectionalLight(), rimL: new THREE.DirectionalLight(), rimR: new THREE.DirectionalLight() }), []);
  // A soft light from the camera: lets the aperture blades and the inner barrel read when seen head-on.
  const head = useMemo(() => new THREE.DirectionalLight(0xfff4e8, 0.55), []);

  useEffect(() => {
    axis.add(lens.root);
    tilt.add(axis);
    scene.add(head, head.target, backdrop, fish.grid, view.disc);
    Object.values(lights).forEach((l) => scene.add(l, l.target));
    scene.background = null;
    gl.setClearColor(INK);
    bgU.uInk.value.set(INK);
    const move = (e: PointerEvent) => { pointer.current = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; };
    addEventListener("pointermove", move, { passive: true });
    // Compile every shader before the first frame without holding up the page: the browser compiles them in
    // parallel (KHR_parallel_shader_compile) while the still image shows, and the scene starts once all are ready.
    // The research illustrations are shown for the compile, so their scenes do not stall when they first arrive.
    // The refracting front glass draws the scene into an offscreen target first, where shaders run without tone
    // mapping (a second variant of each), so those are compiled too, with an offscreen target bound.
    // Tone mapping is part of each shader, so it is set before compiling (onCreated can run after this effect).
    // The studio environment comes first (see makeStudio): whether a material has an environment changes its shader.
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1;
    let live = true;
    let env: THREE.Texture | null = null;
    makeStudio(gl, STUDIO).then((studio) => {
      if (!live) { studio.dispose(); return; }
      env = studio;
      scene.environment = studio;
      // The glass gets the studio as its own envMap: envMapIntensity only scales a material's own map, not
      // scene.environment, and the frame loop dims the glass reflections where they line up into hot spots.
      const glass = [lens.innerGlass, lens.frontGlass, ...lens.elements.map((_, i) => lens.setPopped(i, false))];
      glass.forEach((m) => { if (m) { m.envMap = studio; m.needsUpdate = true; } });
      const hidden = [fish.grid, view.disc].filter((o) => !o.visible);
      hidden.forEach((o) => { o.visible = true; });
      // Phones have no refracting glass, so no offscreen pass and no second set of shaders.
      const offscreen = simple ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      // One part at a time, with a turn for the page in between; each part is compiled against the whole scene
      // (its lights and environment), so the shaders are the ones the frame loop will use.
      const compileInSteps = async () => {
        const jobs: Promise<unknown>[] = [];
        for (const o of [backdrop, fish.grid, view.disc, ...lens.parts.map((pt) => pt.group)]) {
          if (!live) return;
          jobs.push(gl.compileAsync(o, camera, scene));
          if (offscreen) { gl.setRenderTarget(offscreen); jobs.push(gl.compileAsync(o, camera, scene)); gl.setRenderTarget(null); }
          await yieldToPage();
        }
        await Promise.all(jobs);
      };
      const done = () => { hidden.forEach((o) => { o.visible = false; }); offscreen?.dispose(); if (live) onCompiled(); };
      compileInSteps().then(done, done);
    });
    return () => { live = false; removeEventListener("pointermove", move); env?.dispose(); };
  }, [gl, scene, camera, lens, tilt, axis, bgU, backdrop, fish, view, lights, head, onCompiled, simple]);

  const v = useMemo(() => ({
    camLocal: new THREE.Vector3(), q: new THREE.Quaternion(), ax: new THREE.Vector3(),
    right: new THREE.Vector3(), up: new THREE.Vector3(), back: new THREE.Vector3(), dir: new THREE.Vector3(),
    elPos: new THREE.Vector3(), scr: new THREE.Vector3(), col: new THREE.Color(), tgt: new THREE.Vector3(),
    cellRest: new THREE.Color(0x2b2d31), cellWarm: new THREE.Color(0x9a7446), // element cell: anodised, champagne
  }), []);

  useFrame((state, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3.2);   // damping: the camera eases toward the scroll position
    stage.current += (readStage() - stage.current) * k;
    const s = stage.current, target = poseAt(s);
    window.__stage = s;
    if (!cur.current) cur.current = { ...target };
    const p = cur.current;
    (Object.keys(target) as (keyof Pose)[]).forEach((key) => { p[key] += (target[key] - p[key]) * k; });

    // Portrait screens: the lens shows only in a lens window, an empty band in the page flow (see LensWindow).
    // It is centred in the band on screen and sized to it, and the canvas is masked to the band, so text never
    // sits over the lens. In a research scene the stack sits low in the band and the element comes forward above it.
    const { width: w, height: h } = state.size, portrait = w / h < 0.9;
    const win = portrait ? pickWindow(h) : null;
    const cy = win ? (win.top + win.bottom) / 2 : h / 2, wh = win ? win.bottom - win.top : h;
    const focus = focusAt(s);
    // In a research scene the element coming forward is what matters: show it larger and let the band crop the stack.
    const fit = win ? THREE.MathUtils.clamp(wh / (0.4 * h), 0.5, 1.15) * (1 + 1.1 * focus.amount) : 1;
    // Narrow phones pull back further; so do nearly square screens with the wide layout, where the lens has only
    // its half of a narrow screen beside the text. Wider portrait screens (tablets) keep at least the distance of a
    // wide phone, so the lens stays inside its band.
    const dist = portrait ? Math.min(2.1, Math.max(1.6, 0.9 / (w / h))) / fit : Math.max(1, 1.5 / (w / h));
    const cam = state.camera as THREE.PerspectiveCamera;
    cam.position.set(p.rho * Math.cos(p.theta) * dist, p.rho * Math.sin(p.theta) * dist, p.z * dist);
    cam.lookAt(p.tx, p.ty, p.tz);
    head.position.copy(cam.position);
    const lensCy = cy + (win ? focus.amount * 0.42 * wh : 0);
    const sx = portrait ? 0 : p.shiftX, sy = portrait ? (h / 2 - lensCy) / h : p.shiftY;
    cam.setViewOffset(w, h, sx * w, sy * h, w, h);
    const wrap = gl.domElement.closest<HTMLElement>(".lens-canvas");
    let m = "none";
    if (win) {
      const a = THREE.MathUtils.clamp(win.vis / (0.35 * wh), 0, 1).toFixed(2), f = Math.round(Math.min(56, 0.22 * wh));
      const t0 = Math.round(win.top), t1 = Math.round(win.bottom);
      m = `linear-gradient(to bottom, transparent ${t0}px, rgba(0,0,0,${a}) ${t0 + f}px, rgba(0,0,0,${a}) ${t1 - f}px, transparent ${t1}px)`;
    }
    if (wrap && m !== mask.current) { wrap.style.maskImage = m; wrap.style.setProperty("-webkit-mask-image", m); mask.current = m; }

    // A slight tilt toward the cursor, strongest in the hero.
    const heroW = Math.max(0, 1 - s);
    tiltNow.current[0] += (pointer.current[1] * 0.1 * heroW - tiltNow.current[0]) * k;
    tiltNow.current[1] += (pointer.current[0] * 0.16 * heroW - tiltNow.current[1]) * k;
    tilt.rotation.set(tiltNow.current[0], tiltNow.current[1], 0);
    lens.root.rotation.y = p.roll;

    // Parts: spread along the axis, drift apart, and one element comes forward per study.
    const t = state.clock.elapsedTime;
    lens.root.updateWorldMatrix(true, false);
    v.camLocal.copy(cam.position); lens.root.worldToLocal(v.camLocal); v.camLocal.y = 0; v.camLocal.normalize();
    lens.root.getWorldQuaternion(v.q).invert();
    cam.updateMatrixWorld();
    v.right.setFromMatrixColumn(cam.matrixWorld, 0);
    lens.parts.forEach((part, i) => {
      const g = part.group, sc = p.scatter;
      g.position.set(part.scatter.x * sc, part.baseY + p.explode * part.spread + part.scatter.y * sc, part.scatter.z * sc);
      g.position.y += Math.sin(t * 0.5 + i) * 0.04 * sc;
      g.rotation.set(part.spin.x * sc * (1 + 0.2 * Math.sin(t * 0.3 + i)), part.spin.y * sc, part.spin.z * sc * (1 + 0.2 * Math.cos(t * 0.27 + i)));
      const fi = lens.elements.indexOf(part);
      const want = fi >= 0 && fi === focus.index ? focus.amount : 0;
      part.pop += (want - part.pop) * k;
      if (part.pop > 0.001) {
        // Come forward to the same place on screen whichever element it is: right of the text, above the stack
        // (in the upper part of the lens window on portrait screens), 40% of the way from the lens to the camera.
        v.tgt.set(portrait ? 0 : 0.5, portrait ? 1 - (2 * (cy - 0.06 * wh)) / h : 0.3, 0.5).unproject(cam).sub(cam.position).normalize();
        v.tgt.multiplyScalar(cam.position.length() * 0.6).add(cam.position);
        lens.root.worldToLocal(v.tgt);
        g.position.lerp(v.tgt, part.pop);
        // Face the camera exactly: then the element's own metal cell ring lines up with its rim instead of
        // showing through the glass as a bright arc.
        v.ax.copy(cam.position); lens.root.worldToLocal(v.ax); v.ax.sub(g.position).normalize();
        v.q.setFromUnitVectors(Y_AXIS, v.ax);
        g.quaternion.slerp(v.q, part.pop);
        g.scale.setScalar(1);
      } else g.scale.setScalar(1);
    });
    lens.setAperture(p.aperture);

    // Lighting for this point of the journey, placed relative to the camera like a studio rig.
    const L = lightAt(s);
    v.up.setFromMatrixColumn(cam.matrixWorld, 1);
    v.back.setFromMatrixColumn(cam.matrixWorld, 2);            // from the scene toward the camera
    const place = (l: THREE.DirectionalLight, c: [string, number], x: number, y: number, z: number) => {
      l.color.set(c[0]); l.intensity = c[1];
      v.dir.copy(v.right).multiplyScalar(x).addScaledVector(v.up, y).addScaledVector(v.back, z).normalize();
      l.position.copy(v.dir).multiplyScalar(8);                // target stays at the lens centre
    };
    place(lights.key, L.key, -0.8, 0.9, 0.7);                 // key: front, above, left
    // contact: head-on, the right rim lines up with an inner glass surface and shows as a small hot spot near the
    // centre, so it swings further out to the side as the lens turns to face the camera.
    const turn = smooth(6.15, 6.4, s);
    place(lights.rimR, L.rimR, 0.8 + 1.4 * turn, 0.3 + 0.5 * turn, -1.6 + 0.6 * turn); // rims: well behind the lens,
    place(lights.rimL, L.rimL, -0.8, 0.2, -1.6);              // right and left, so they only catch the edges

    // Research illustrations sit behind the element that comes forward, facing the camera, at the same apparent
    // size as if they were at the element; behind every other part, so no part is drawn over.
    let popped = -1, popAmt = 0;
    lens.elements.forEach((e, i) => { if (e.pop > popAmt) { popAmt = e.pop; popped = i; } });
    const placeBehind = (o: THREE.Object3D, part: (typeof lens.elements)[number], size: number) => {
      part.group.getWorldPosition(v.elPos);
      v.dir.copy(v.elPos).sub(cam.position).normalize();
      const dEl = v.elPos.distanceTo(cam.position);
      const behind = Math.max(2.5, cam.position.length() - dEl + 2.0);   // behind the whole lens, not just the element
      o.position.copy(v.elPos).addScaledVector(v.dir, behind);
      o.scale.setScalar(size * (dEl + behind) / dEl);
      o.quaternion.copy(cam.quaternion);
    };
    const front = lens.elements[0];
    placeBehind(fish.grid, front, 1);
    fish.material.uniforms.uAmount.value = 0.6 * front.pop;
    fish.material.uniforms.uBend.value = front.pop;
    fish.material.uniforms.uLine.value.set("#eadbc4");
    fish.grid.visible = front.pop > 0.02 && popped === 0;   // the grid is opaque, so hide it as soon as its scene ends

    const showView = popped === 1 || popped === 2;
    view.disc.visible = showView && popAmt > 0.002;
    if (showView) {
      placeBehind(view.disc, lens.elements[popped], 1.05);
      const u = view.material.uniforms;
      u.uMode.value = popped === 1 ? 0 : 1;
      u.uAmount.value = popAmt;
      u.uBlock.value = popped === 1 ? smooth(0.2, 0.7, (s - 2) * 3 - 1) : 0;   // the view breaks up as the scene goes on
      u.uTint.value.set(popped === 1 ? "#ffd9ac" : "#cfe3f7");
    }

    // The element brought forward: coated glass with quieter reflections and coating colour, so the illustration
    // reads through it with no streaks or colour fringes.
    // Its cell warms to a champagne metal, so every study's element has the same amber ring, even against a bright
    // view behind it.
    lens.elements.forEach((e, i) => {
      const mat = lens.setPopped(i, e.pop > 0.03);
      mat.envMapIntensity = 1 - 0.94 * e.pop;                  // a faint sheen only: no strip-light streak
      mat.iridescence = irid * (1 - 0.8 * e.pop);
      e.cellMat!.color.lerpColors(v.cellRest, v.cellWarm, e.pop);
    });
    // Mirador: looking down the axis, the coated glass lines up the studio reflections into one stretched bright
    // spot; quieter reflections and coating while the camera is on the axis and inside the barrel.
    const onAxis = smooth(2.95, 3.1, s) * (1 - smooth(3.32, 3.48, s));
    const facing = smooth(6.2, 6.45, s);                     // contact: facing the glass head-on as the aperture closes
    lens.innerGlass.envMapIntensity = (1 - 0.7 * onAxis) * (1 - 0.5 * facing);
    lens.innerGlass.iridescence = irid * (1 - 0.6 * onAxis);
    if (lens.frontGlass) lens.frontGlass.envMapIntensity = (1 - 0.6 * onAxis) * (1 - 0.5 * facing);
    // The camera light lets the blades read head-on, but straight down the axis (and through a research element)
    // it reflects back as a hot spot.
    // contact: facing the glass head-on, the camera and key lights would show as bright dots on the front glass,
    // so both fade out before the camera has turned to face it.
    const closing = smooth(6.12, 6.32, s);
    head.intensity = 0.55 * Math.max(0, 1 - 2 * popAmt) * (1 - onAxis) * (1 - closing); // off on the axis: no flash in the barrel
    lights.rimL.intensity *= 1 - 0.8 * onAxis;              // the rims line up behind the barrel when on the axis
    lights.rimR.intensity *= 1 - 0.8 * onAxis;
    lights.key.intensity *= (1 - 0.7 * onAxis) * (1 - closing); // head-on, the key shows as one bright dot on the front glass

    // Mirador projects: the barrel's sides face a broad neutral studio panel from this angle and read grey; dim the
    // studio reflections there so the warm lights carry the metal.
    scene.environmentIntensity = 1 - 0.55 * smooth(3.42, 3.6, s) * (1 - smooth(3.95, 4.2, s));

    // Backdrop: the pool of light follows the lens on screen (or the element that comes forward).
    if (popped >= 0) lens.elements[popped].group.getWorldPosition(v.elPos); else v.elPos.set(0, 0, 0);
    v.scr.set(0, 0, 0).lerp(v.elPos, popAmt).project(cam);
    bgU.uCentre.value.set(v.scr.x * 0.5 + 0.5, v.scr.y * 0.5 + 0.5);
    bgU.uRes.value.set(gl.domElement.width, gl.domElement.height);
    bgU.uPool.value.set(L.pool);

    window.__heroFrames = (window.__heroFrames ?? 0) + 1;
    if (!first.current) { first.current = true; onFirstFrame(); }
  });

  return <primitive object={tilt} />;
}

export default function LensScene({ simple, visible, onFirstFrame }: { simple: boolean; visible: boolean; onFirstFrame: () => void }) {
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useMemo(() => () => setCompiled(true), []);
  return (
    <Canvas
      dpr={simple ? [1, 1.25] : [1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 26, near: 0.02, far: 60, position: [2.5, 0.6, 2.3] }}
      frameloop={visible && compiled ? "always" : "never"}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1; }}
    >
      <Rig simple={simple} onCompiled={onCompiled} onFirstFrame={onFirstFrame} />
    </Canvas>
  );
}
