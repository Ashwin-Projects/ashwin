// Screenshot the lens in its hero pose (no page text) into the two poster images used when the 3D scene
// does not run: public/hero-poster.jpg (landscape) and public/hero-poster-portrait.jpg (phones).
// Usage: build, run node scripts/serve-pages.mjs 4174, then: node scripts/make-poster.mjs [http://localhost:4174/ashwin/]
// Uses the real GPU (ANGLE on Direct3D 11); the software renderer is far too slow for the glass.
import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:4174/ashwin/";
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] });

for (const [file, viewport, mobile] of [
  ["public/hero-poster.jpg", { width: 1440, height: 900 }, false],
  ["public/hero-poster-portrait.jpg", { width: 390, height: 844 }, true],
]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
    Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
  });
  await page.goto(url);
  await page.addStyleTag({ content: "[data-stage],header{visibility:hidden}" }); // the lens only, no text or menu
  await page.waitForSelector("[data-hero-mode=canvas] canvas");
  await page.waitForFunction(() => (window.__heroFrames ?? 0) > 150); // let the camera settle
  await page.waitForTimeout(400);
  await page.screenshot({ path: file, type: "jpeg", quality: 82 });
  await page.close();
  console.log("wrote", file);
}
await browser.close();
