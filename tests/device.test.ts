import { describe, expect, it } from "vitest";
import { figureCountFor, lensModeFor, shouldUsePoster } from "../src/lib/device";

const capable = { webgl: true, reducedMotion: false, hardwareConcurrency: 8, deviceMemory: 8, saveData: false };

describe("shouldUsePoster", () => {
  it("uses the poster without WebGL", () => expect(shouldUsePoster({ ...capable, webgl: false })).toBe(true));
  it("uses the poster for reduced motion", () => expect(shouldUsePoster({ ...capable, reducedMotion: true })).toBe(true));
  it("uses the poster on 4 or fewer cores", () => expect(shouldUsePoster({ ...capable, hardwareConcurrency: 4 })).toBe(true));
  it("uses the poster on 4 GB or less memory", () => expect(shouldUsePoster({ ...capable, deviceMemory: 4 })).toBe(true));
  it("uses the poster with Save-Data", () => expect(shouldUsePoster({ ...capable, saveData: true })).toBe(true));
  it("runs the scene on a capable device", () => expect(shouldUsePoster(capable)).toBe(false));
  it("runs the scene when the browser hides cores, memory and Save-Data", () =>
    expect(shouldUsePoster({ webgl: true, reducedMotion: false })).toBe(false));
});

describe("lensModeFor", () => {
  it("drifts on touch screens", () => expect(lensModeFor(true)).toBe("drift"));
  it("follows the cursor otherwise", () => expect(lensModeFor(false)).toBe("cursor"));
});

describe("figureCountFor", () => {
  it("draws a few large figures on phones", () => expect(figureCountFor(375)).toBe(9));
  it("draws 9 just below the 768px breakpoint", () => expect(figureCountFor(767)).toBe(9));
  it("draws a few more on wider screens", () => expect(figureCountFor(1440)).toBe(12));
});
