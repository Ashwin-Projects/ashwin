// Scroll -> one continuous camera path. Each page chapter owns one unit of "stage": 0 hero, 1 who I am (macro),
// 2 research (three pinned studies), 3 Mirador (through the barrel), 4 projects, 5 education / skills / other work,
// 6 contact. Poses are keyframes on that line, eased in between, so there are no cuts.

export type Pose = {
  rho: number; theta: number; z: number;   // camera in cylinder coordinates around the lens axis (world z)
  tx: number; ty: number; tz: number;      // point the camera looks at
  shiftX: number; shiftY: number;          // where the lens sits on screen (fraction of the viewport)
  explode: number;                         // 0 assembled .. 1 parts spread along the axis
  scatter: number;                         // 0 .. 1 parts drift apart (projects)
  aperture: number;                        // 1 open .. 0 closed
  roll: number;                            // slow turn of the lens about its axis
};

const D = Math.PI / 180;
const P = (o: Partial<Pose>): Pose => ({ rho: 3, theta: 0, z: 2, tx: 0, ty: 0, tz: 0, shiftX: 0, shiftY: 0, explode: 0, scatter: 0, aperture: 0.62, roll: 0, ...o });
const HERO = P({ rho: 2.9, theta: 14 * D, z: 2.55, tz: 0.02, shiftX: -0.255 }); // clear space between the name and the rim
// Research: the lens apart, seen from the side; the camera barely drifts while each study is pinned.
const LAB = (roll: number, theta: number) => P({ rho: 6.5, theta: theta * D, z: 3.7, ty: 0.15, shiftX: -0.235, explode: 1, aperture: 0.5, roll });

// [stage, pose]. The camera never cuts through a part: it only enters on the axis in the Mirador chapter.
const KEYS: [number, Pose][] = [
  [0.0, HERO],
  [0.55, HERO],
  // Who I am: a slow macro move along the barrel, from the engraved scale, across the ridged grip, to the rear.
  [1.12, P({ rho: 1.25, theta: 38 * D, z: 0.75, tx: 0.24, ty: 0.12, tz: 0.42, shiftX: -0.3, roll: 0.15 })],
  [1.5, P({ rho: 1.2, theta: 48 * D, z: 0.4, tx: 0.22, ty: 0.16, tz: 0.12, shiftX: -0.3, roll: 0.3 })],
  [1.88, P({ rho: 1.25, theta: 58 * D, z: 0.05, tx: 0.2, ty: 0.2, tz: -0.2, shiftX: -0.3, roll: 0.45 })],
  [2.04, LAB(0.5, 12)],
  [2.95, LAB(0.9, 4)],
  // Mirador: line up on the axis, fly into the barrel past the aperture (while the chapter title is on screen),
  // leave sideways through a gap between parts and turn back toward the lens, so it never leaves the frame.
  // The lens sits right of centre so the three projects can be read on the left.
  [3.08, P({ rho: 0, theta: 4 * D, z: 3.1, shiftX: -0.22, explode: 0.35, aperture: 0.85, roll: 0.9 })],
  [3.26, P({ rho: 0, theta: 95 * D, z: 0.55, tz: -6, shiftX: -0.25, explode: 0.85, aperture: 0.85, roll: 1.05 })],
  [3.4, P({ rho: 1.3, theta: 95 * D, z: 0.55, tz: -0.2, shiftX: -0.28, explode: 1, aperture: 0.8, roll: 1.15 })],
  // Projects 2 and 3: pull back to a calm three-quarter view, the parts on one axis (no scatter: nothing tilts into
  // spikes or passes through another part), small enough to stay in the right third, clear of the text.
  [3.62, P({ rho: 5.0, theta: 62 * D, z: 1.7, shiftX: -0.27, explode: 0.45, aperture: 0.8, roll: 1.25 })],
  [3.82, P({ rho: 5.6, theta: 44 * D, z: 2.2, shiftX: -0.27, explode: 0.35, aperture: 0.75, roll: 1.4 })],
  // Projects: one calm lens, assembled, resting at the lower right edge (the page blurs it softly), below and
  // beside the screenshots, never behind the text. It settles there before the first screenshot comes on screen
  // (about stage 3.93), so it never passes behind it.
  [3.9, P({ rho: 2.9, theta: 18 * D, z: 2.8, tz: 0.05, shiftX: -0.62, shiftY: -0.52, aperture: 0.7, roll: 1.5 })],
  [4.85, P({ rho: 2.9, theta: 26 * D, z: 2.7, tz: 0.05, shiftX: -0.62, shiftY: -0.52, aperture: 0.6, roll: 1.75 })],
  // Education, skills, other work: the lens reassembles on the left, calm.
  [5.35, P({ rho: 3.7, theta: 22 * D, z: 2.8, tz: 0.05, shiftX: 0.3, explode: 0.25, scatter: 0.15, roll: 2.0 })],
  [5.85, P({ rho: 3.7, theta: 18 * D, z: 2.9, tz: 0.05, shiftX: 0.3, roll: 2.1 })],
  // Contact: face the lens and close the aperture; the links sit beside it.
  // Contact: the lens holds its calm pose until the last rows of the calm chapter have left the screen (wide screens
  // scroll through an empty gap first), then turns to face the camera and the aperture closes as the links arrive.
  [6.2, P({ rho: 3.7, theta: 18 * D, z: 2.9, tz: 0.05, shiftX: 0.3, roll: 2.15 })],
  [6.4, P({ rho: 0.35, theta: 30 * D, z: 3.3, tz: 0.3, shiftX: -0.2, roll: 2.2 })],
  [6.56, P({ rho: 0.3, theta: 30 * D, z: 2.8, tz: 0.3, shiftX: -0.2, aperture: 0, roll: 2.3 })],
];

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10); // smootherstep

export function poseAt(s: number): Pose {
  if (s <= KEYS[0][0]) return { ...KEYS[0][1] };
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [s0, a] = KEYS[i], [s1, b] = KEYS[i + 1];
    if (s <= s1) {
      const t = ease((s - s0) / (s1 - s0));
      const out = {} as Pose;
      (Object.keys(a) as (keyof Pose)[]).forEach((k) => { out[k] = a[k] + (b[k] - a[k]) * t; });
      return out;
    }
  }
  return { ...KEYS[KEYS.length - 1][1] };
}

// Which study's element is brought forward, and how far (research chapter, stage 2-3).
export function focusAt(s: number): { index: number; amount: number } {
  if (s < 2 || s >= 3) return { index: -1, amount: 0 };
  const sub = (s - 2) * 3, index = Math.min(2, Math.floor(sub)), f = sub - index;
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return { index, amount: sm(0.05, 0.3, f) * (1 - sm(0.75, 0.98, f)) };
}

// Stage from the page: the section under the middle of the viewport, and how far through it we are.
export function readStage(): number {
  const mid = window.innerHeight / 2;
  const secs = document.querySelectorAll<HTMLElement>("[data-stage]");
  let s = 0;
  secs.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) s = Number(el.dataset.stage) + (mid - r.top) / r.height;
  });
  if (secs.length && secs[secs.length - 1].getBoundingClientRect().bottom <= mid) s = Number(secs[secs.length - 1].dataset.stage) + 0.999;
  return s;
}
