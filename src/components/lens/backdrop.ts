import * as THREE from "three";

// The studio backdrop and the fisheye grid share one function, so a grid line fades into exactly the colour
// behind it. Both are opaque, so the front glass element refracts them (three.js only refracts opaque objects).

const BACKDROP_GLSL = /* glsl */ `
uniform vec3 uInk;      // deep warm ink at the edges (linear colour)
uniform vec3 uPool;     // colour of the soft pool of light behind the lens
uniform vec2 uCentre;   // where the lens is on screen, 0..1
uniform vec2 uRes;      // canvas size in pixels
uniform float uRadius;  // size of the pool, as a fraction of the screen height

vec3 backdrop(vec2 uv) {
  float aspect = uRes.x / uRes.y;
  vec2 d = (uv - uCentre) * vec2(aspect, 1.0);
  float pool = exp(-dot(d, d) / (uRadius * uRadius));                     // soft falloff, no hard edge
  float corners = smoothstep(1.3, 0.3, length((uv - 0.5) * vec2(aspect, 1.0))); // slightly darker corners
  return uInk * (0.7 + 0.3 * corners) + uPool * pool;
}
// Tiny per-pixel noise, one step of 8-bit colour: stops the dark gradient from showing bands.
float dither() { return (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; }
`;

export function makeBackdropUniforms() {
  return {
    uInk: { value: new THREE.Color() },
    uPool: { value: new THREE.Color() },
    uCentre: { value: new THREE.Vector2(0.7, 0.5) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uRadius: { value: 0.55 },
  };
}
export type BackdropUniforms = ReturnType<typeof makeBackdropUniforms>;

// A full-screen quad at the far plane, drawn first.
export function makeBackdrop(u: BackdropUniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); } // already in screen space
    `,
    fragmentShader: /* glsl */ `
      ${BACKDROP_GLSL}
      varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(backdrop(vUv), 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += dither();
      }
    `,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  quad.renderOrder = -1000;
  return quad;
}

// Fisheye scene: a square grid of fine lines, faded toward its rim. It sits behind the glass element that comes
// forward; inside the glass's circle the lines are bent the way a fisheye lens bends a straight grid (the centre a
// little larger, the rim squeezed, straight lines bowing outward). Decoration only: it carries no data.
export function makeGrid(u: BackdropUniforms, lines = 30, half = 0.8, segments = 120) {
  const pos: number[] = [], fade: number[] = [];
  const push = (x: number, y: number) => {
    pos.push(x, y, 0);
    const r = Math.hypot(x, y) / half;
    fade.push(Math.max(0, 1 - r) ** 1.4); // strongest in the middle, gone at the rim
  };
  for (let i = 0; i <= lines; i++) {
    const c = -half + (2 * half * i) / lines;
    for (let j = 0; j < segments; j++) {
      const a = -half + (2 * half * j) / segments, b = -half + (2 * half * (j + 1)) / segments;
      push(c, a); push(c, b);   // vertical line, one short segment
      push(a, c); push(b, c);   // horizontal line
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("fade", new THREE.Float32BufferAttribute(fade, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { ...u, uLine: { value: new THREE.Color() }, uAmount: { value: 0 }, uBend: { value: 0 }, uR: { value: 0.35 } },
    vertexShader: /* glsl */ `
      uniform float uBend;   // 0 straight .. 1 fully bent
      uniform float uR;      // radius of the glass circle, in the grid's own units
      attribute float fade;
      varying float vFade;
      varying float vIn;                                 // 1 inside the glass
      void main() {
        vec3 p = position;
        float x = length(p.xy) / uR;                     // 0 at the centre of the glass, 1 at its rim
        if (x > 0.0 && x < 1.0) {
          float bent = sin(x * 1.5707963);               // fisheye: centre enlarged, rim squeezed, same at the rim
          p.xy *= mix(1.0, bent / x, uBend);
        }
        vFade = fade;
        vIn = step(x, 1.0) * uBend;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${BACKDROP_GLSL}
      uniform vec3 uLine;     // line colour
      uniform float uAmount;  // 0 hidden .. 1 fully shown
      varying float vFade;
      varying float vIn;
      void main() {
        vec3 behind = backdrop(gl_FragCoord.xy / uRes);
        float a = min(1.0, vFade * uAmount * (1.0 + 0.6 * vIn));         // the bent lines read a little brighter
        gl_FragColor = vec4(mix(behind, uLine, a), 1.0);                // opaque, fades into the backdrop
        #include <colorspace_fragment>
        gl_FragColor.rgb += dither();
      }
    `,
  });
  const grid = new THREE.LineSegments(g, material);
  grid.frustumCulled = false;
  return { grid, material };
}

// Detector and RAPiD scenes: a disc behind the element that comes forward, seen through its glass. Outside the disc
// it draws the backdrop, so only the glass shows it. Decoration only: no data, no people.
//   mode 0: a soft out-of-focus studio view that breaks into 8x8 JPEG blocks as uBlock rises.
//   mode 1: a circular overhead fisheye view of an empty room (floor tiles and walls bending toward the rim).
export function makeDiscView(u: BackdropUniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...u, uMode: { value: 0 }, uAmount: { value: 0 }, uBlock: { value: 0 }, uTint: { value: new THREE.Color() } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${BACKDROP_GLSL}
      uniform int uMode;
      uniform float uAmount;  // 0 hidden .. 1 shown
      uniform float uBlock;   // JPEG: 0 clean .. 1 heavy blocks
      uniform vec3 uTint;     // colour of the light on the view
      varying vec2 vUv;

      vec3 softView(vec2 p) {                       // a few soft out-of-focus lights on warm dark
        vec3 c = vec3(0.05, 0.035, 0.025);
        c += uTint * 0.55 * exp(-dot(p - vec2(-0.3, 0.25), p - vec2(-0.3, 0.25)) * 9.0);
        c += uTint * 0.35 * exp(-dot(p - vec2(0.35, -0.1), p - vec2(0.35, -0.1)) * 14.0);
        c += vec3(0.9, 0.6, 0.45) * 0.25 * exp(-dot(p - vec2(0.05, -0.45), p - vec2(0.05, -0.45)) * 20.0);
        return c;
      }
      vec3 room(vec2 p) {                           // equidistant fisheye looking straight down from the ceiling
        float r = length(p), phi = r * 1.45;        // angle from straight down grows with distance from the centre
        vec2 dir = p / max(r, 1e-4);
        vec2 floorPt = dir * tan(min(phi, 1.5)) * 1.0;      // where that ray meets the floor, 1 unit below
        float wall = 2.2;                                   // square room, walls 2.2 units from the centre
        float edge = max(abs(floorPt.x), abs(floorPt.y));
        vec2 g = abs(fract(floorPt * 2.0) - 0.5);           // floor tiles
        float line = smoothstep(0.47, 0.5, max(g.x, g.y));
        vec3 floorC = mix(vec3(0.10, 0.11, 0.12), vec3(0.24, 0.26, 0.28), line) * (1.2 - 0.6 * r);
        vec3 wallC = vec3(0.16, 0.17, 0.19) * (0.6 + 0.6 * (1.0 - r));
        return mix(floorC, wallC, smoothstep(wall - 0.03, wall + 0.03, edge)) * uTint * 1.6;
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        vec2 q = p;
        if (uMode == 0 && uBlock > 0.0) {             // JPEG: one flat colour per block, plus faint block seams
          float n = mix(64.0, 9.0, uBlock);
          q = (floor((p * 0.5 + 0.5) * n) + 0.5) / n * 2.0 - 1.0;
        }
        vec3 view = uMode == 0 ? softView(q) : room(p);
        if (uMode == 0 && uBlock > 0.0) {
          vec2 f = fract((p * 0.5 + 0.5) * mix(64.0, 9.0, uBlock));
          view *= 1.0 - 0.18 * uBlock * step(0.92, max(f.x, f.y));
        }
        float inside = 1.0 - smoothstep(0.94, 1.0, length(p));   // soft rim of the disc
        vec3 behind = backdrop(gl_FragCoord.xy / uRes);
        gl_FragColor = vec4(mix(behind, view, inside * uAmount), 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += dither();
      }
    `,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  disc.frustumCulled = false;
  return { disc, material };
}
