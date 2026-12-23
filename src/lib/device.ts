// Decisions about how the hero renders on this device. Pure functions are unit-tested;
// readDeviceEnv() is the only part that touches the browser.

export type DeviceEnv = {
  webgl: boolean;
  reducedMotion: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number; // GB, Chromium only
  saveData?: boolean;
};

// Static poster instead of the WebGL scene: no WebGL, reduced motion, or a low-power device.
export function shouldUsePoster(env: DeviceEnv): boolean {
  if (!env.webgl || env.reducedMotion || env.saveData) return true;
  if (env.hardwareConcurrency !== undefined && env.hardwareConcurrency <= 4) return true;
  if (env.deviceMemory !== undefined && env.deviceMemory <= 4) return true;
  return false;
}

// Touch screens have no cursor, so the lens drifts on its own.
export function lensModeFor(coarsePointer: boolean): "cursor" | "drift" {
  return coarsePointer ? "drift" : "cursor";
}

export function figureCountFor(viewportWidth: number): number {
  return viewportWidth < 768 ? 9 : 12; // few, large figures so a missed person is easy to see
}

type NavigatorExtras = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

export function readDeviceEnv(): DeviceEnv {
  const nav = navigator as NavigatorExtras;
  let webgl = false;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return {
    webgl,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    hardwareConcurrency: nav.hardwareConcurrency || undefined,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData,
  };
}

export function isCoarsePointer(): boolean {
  return window.matchMedia("(pointer: coarse)").matches;
}
