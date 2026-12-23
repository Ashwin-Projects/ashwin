import * as THREE from "three";

// Geometry builders for the lens. Every part turns around the Y axis (the optical axis); the scene
// rotates the finished lens so the axis points at the viewer.

type P = [number, number]; // [radius, height]

// A lathe with control over shading: a profile vertex is either a hard edge (machined corner, two normals)
// or smooth (curved glass surface, one averaged normal). Segments can carry different materials.
export function lathe(
  pts: P[],
  { smooth = [], mats = [], segments = 192, phiStart = 0, phiLength = Math.PI * 2 }:
  { smooth?: boolean[]; mats?: number[]; segments?: number; phiStart?: number; phiLength?: number } = {},
) {
  const segN = pts.length - 1;
  const n2: P[] = [];
  for (let i = 0; i < segN; i++) {
    const dr = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
    const l = Math.hypot(dr, dy) || 1;
    n2.push([dy / l, -dr / l]); // right of the direction of travel: outward when the profile climbs the outside
  }
  const avg = (a: P, b: P): P => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  let total = 0; const cum = [0];
  for (let i = 0; i < segN; i++) { total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); cum.push(total); }

  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const g = new THREE.BufferGeometry();
  let groupStart = 0, groupMat = mats[0] ?? 0;
  for (let i = 0; i < segN; i++) {
    const nA = smooth[i] && i > 0 ? avg(n2[i - 1], n2[i]) : n2[i];
    const nB = smooth[i + 1] && i + 1 < segN ? avg(n2[i], n2[i + 1]) : n2[i];
    const base = pos.length / 3;
    for (const [p, n, v] of [[pts[i], nA, cum[i]], [pts[i + 1], nB, cum[i + 1]]] as [P, P, number][]) {
      for (let j = 0; j <= segments; j++) {
        const phi = phiStart + (j / segments) * phiLength, c = Math.cos(phi), s = Math.sin(phi);
        pos.push(p[0] * c, p[1], p[0] * s);
        nor.push(n[0] * c, n[1], n[0] * s);
        uv.push(j / segments, v / total);
      }
    }
    const first = idx.length;
    for (let j = 0; j < segments; j++) {
      const a = base + j, b = a + 1, c = base + segments + 1 + j, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const m = mats[i] ?? 0;
    if (m !== groupMat) { g.addGroup(groupStart, first - groupStart, groupMat); groupStart = first; groupMat = m; }
  }
  g.addGroup(groupStart, idx.length - groupStart, groupMat);
  g.setIndex(idx);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Fine circumferential grooves (as on a filter ring): a sawtooth in the profile, all hard edges.
export function grooves(r: number, y0: number, y1: number, count: number, depth: number): P[] {
  const out: P[] = [];
  const h = (y1 - y0) / count;
  for (let k = 0; k < count; k++) out.push([r, y0 + k * h], [r - depth, y0 + (k + 0.5) * h]);
  out.push([r, y1]);
  return out;
}

// Rubber focus grip: a cylinder whose radius rises and falls around the circumference (ribs parallel to the axis).
export function ribbedRing(r: number, depth: number, ribs: number, y0: number, y1: number, perRib = 8) {
  const n = ribs * perRib;
  const R = (phi: number) => r - depth + depth * THREE.MathUtils.smoothstep(Math.cos(ribs * phi), -0.35, 0.35);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const y of [y0, y1])
    for (let j = 0; j <= n; j++) {
      const phi = (j / n) * Math.PI * 2, e = 1e-4;
      const rr = R(phi), dr = (R(phi + e) - R(phi - e)) / (2 * e);
      const c = Math.cos(phi), s = Math.sin(phi);
      const ax = dr * c - rr * s, az = dr * s + rr * c; // d(position)/d(phi)
      const l = Math.hypot(ax, az);
      pos.push(rr * c, y, rr * s);
      nor.push(az / l, 0, -ax / l); // outward: axis-direction x tangent
      uv.push(j / n, y === y0 ? 0 : 1);
    }
  for (let j = 0; j < n; j++) { const a = j, b = j + 1, c = n + 1 + j, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// One glass element: two spherical surfaces and a ground edge. R > 0 bulges outward, R < 0 is hollow.
// a = clear radius, tc = centre thickness.
export function glassElement(a: number, tc: number, R1: number, R2: number, rings = 24, segments = 128) {
  const sag = (R: number, r: number) => Math.sign(R) * (Math.abs(R) - Math.sqrt(R * R - r * r));
  const pts: P[] = [], smooth: boolean[] = [];
  for (let k = 0; k <= rings; k++) { const r = (k / rings) * a; pts.push([r, -tc / 2 + sag(R2, r)]); smooth.push(true); }
  for (let k = rings; k >= 0; k--) { const r = (k / rings) * a; pts.push([r, tc / 2 - sag(R1, r)]); smooth.push(true); }
  smooth[rings] = false; smooth[rings + 1] = false; // the edge is a hard cylinder
  const mats = pts.slice(1).map((_, i) => (i === rings ? 1 : 0)); // material 1: the blackened ground edge
  return lathe(pts, { smooth, mats, segments });
}

// Height range of an element's edge band (where its cell ring holds it).
export function edgeBand(tc: number, R1: number, R2: number, a: number): [number, number] {
  const sag = (R: number, r: number) => Math.sign(R) * (Math.abs(R) - Math.sqrt(R * R - r * r));
  return [-tc / 2 + sag(R2, a), tc / 2 - sag(R1, a)];
}

// The thin metal cell that holds an element, with a small lip over the front face of the glass.
export function cellRing(a: number, y0: number, y1: number, w = 0.016, segments = 128) {
  const lo = y0 - 0.006, hi = y1 + 0.006;
  return lathe([[a, lo], [a + w, lo], [a + w + 0.002, lo + 0.004], [a + w + 0.002, hi - 0.004], [a + w, hi],
    [a - 0.008, hi], [a - 0.008, hi - 0.005], [a, hi - 0.007], [a, lo]], { segments });
}

// Tick marks for the distance scale (no numbers, no names), painted white on black around part of the band.
export function scaleTexture() {
  const c = document.createElement("canvas");
  c.width = 4096; c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0d0d0e"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#e9e9e6";
  // The scale faces the camera's side of the lens (around u = 0.96); 41 ticks, every fifth one long.
  for (let k = 0; k <= 40; k++) {
    const u = (0.885 + k * 0.0035) % 1;
    const long = k % 5 === 0;
    x.fillRect(u * c.width - 2, long ? 18 : 48, 4, long ? 92 : 46);
  }
  x.fillRect(((0.885 + 20 * 0.0035) % 1) * c.width - 3, 0, 6, 14); // index mark
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Aperture blades: blade i covers the half-plane beyond a line at distance r from the axis (rotated by a small
// twist, which gives the pinwheel look), clipped to a wedge and to the barrel's inner radius. Together they leave
// a regular polygon open in the middle. Built in the XY plane; the caller lays it across the axis.
export function bladeGeometry(i: number, n: number, r: number, rOut: number) {
  const twist = 0.35, beta = (Math.PI / n) * 1.7, phiC = (i / n) * Math.PI * 2, phiN = phiC + twist;
  const s = new THREE.Shape();
  const arc = 10;
  for (let k = 0; k <= arc; k++) {
    const a = phiC - beta + (k / arc) * 2 * beta;
    const p = [rOut * Math.cos(a), rOut * Math.sin(a)];
    if (k === 0) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]);
  }
  for (const a of [phiC + beta, phiC - beta]) {
    const t = Math.min(rOut, r / Math.cos(a - phiN));
    s.lineTo(t * Math.cos(a), t * Math.sin(a));
  }
  return new THREE.ShapeGeometry(s);
}
