// Lighting and colour (champagne amber). The background stays the same deep warm
// ink in every chapter; what changes is the light on the lens: three direct lights (key and two rims) and the soft
// pool of light behind the lens, keyframed on the scroll stage so the light blends while scrolling.
// The studio panels the metal and glass reflect are baked once (studio.ts). Ice blue appears only in the RAPiD room.

export type StudioTints = { key: string; strip: string; rim: string; fill: string; card: string; ring: string };

// Broad panels stay close to white so the barrel keeps its black anodised finish; colour lives in thin rim strips.
export const STUDIO: StudioTints = { key: "#fff6ec", strip: "#fff4e8", rim: "#ffb766", fill: "#ffcf96", card: "#fff7ee", ring: "#fff6ec" };
export const INK = "#080707"; // deep warm ink at the edges of the frame

// One chapter's lighting: [colour, intensity] per light; pool: the colour of the light behind the lens.
export type LightSet = { key: [string, number]; rimL: [string, number]; rimR: [string, number]; pool: string };

const WARM: LightSet = { key: ["#fff3e4", 0.5], rimL: ["#ffcf94", 0.25], rimR: ["#ffb460", 0.5], pool: "#27231f" };
const GRAZE: LightSet = { key: ["#ffe9cc", 1.1], rimL: ["#ffc27a", 0.5], rimR: ["#fff0dc", 0.2], pool: "#24211d" }; // low side light for the macro
const LAB: LightSet = { key: ["#ffe6c4", 0.8], rimL: ["#ffbd70", 0.5], rimR: ["#fff0dc", 0.25], pool: "#23201c" };
const ICE: LightSet = { key: ["#d6e8fc", 0.9], rimL: ["#a8cff2", 0.6], rimR: ["#cfe4fa", 0.4], pool: "#1b2026" };
const DIM: LightSet = { key: ["#ffdcb0", 0.5], rimL: ["#ffc27a", 0.4], rimR: ["#ffb460", 0.3], pool: "#1b1917" };
const CLOSE: LightSet = { key: ["#fff1e0", 0.45], rimL: ["#ffc27a", 0.35], rimR: ["#ffb460", 0.7], pool: "#2b2622" };

// [stage, lighting]. Stages: 0 hero, 1 who I am, 2 research (three studies), 3 Mirador, 4 projects,
// 5 education / skills / other work, 6 contact.
const KEYS: [number, LightSet][] = [
  [0.5, WARM], [1.15, GRAZE], [1.85, GRAZE], [2.08, LAB], [2.6, LAB],
  [2.72, ICE], [2.95, ICE], [3.1, DIM], [3.9, DIM], [4.9, WARM], [5.9, WARM], [6.4, CLOSE],
];

const lerpHex = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) + ((((pb >> sh) & 255) - ((pa >> sh) & 255)) * t));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
};

export function lightAt(s: number): LightSet {
  if (s <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [s0, a] = KEYS[i], [s1, b] = KEYS[i + 1];
    if (s <= s1) {
      const x = (s - s0) / (s1 - s0), t = x * x * (3 - 2 * x);
      const mix = (u: [string, number], v: [string, number]): [string, number] => [lerpHex(u[0], v[0], t), u[1] + (v[1] - u[1]) * t];
      return { key: mix(a.key, b.key), rimL: mix(a.rimL, b.rimL), rimR: mix(a.rimR, b.rimR), pool: lerpHex(a.pool, b.pool, t) };
    }
  }
  return KEYS[KEYS.length - 1][1];
}
