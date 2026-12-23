// Render the 1200x630 link-preview image (public/share.png): the real lens in its hero pose from the built site,
// with the name and role set in the site's own fonts. Nothing is drawn by hand; the lens is a screenshot of the scene.
// Usage: build, run node scripts/serve-pages.mjs 4174, then: node scripts/make-share-image.mjs [http://localhost:4174/ashwin/]
// Uses the real GPU (ANGLE on Direct3D 11); the software renderer is far too slow for the glass.
import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:4174/ashwin/";
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.addInitScript(() => {
  Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
  Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
});
await page.goto(url);
await page.waitForSelector("[data-hero-mode=canvas] canvas");
await page.waitForFunction(() => (window.__heroFrames ?? 0) > 150); // let the camera settle
// The page's own text goes; the name and role come back as one quiet block on the left, clear of the lens.
const name = await page.locator("h1").innerText();
const role = await page.getByTestId("hero").locator("p").first().innerText();
await page.addStyleTag({ content: "[data-stage],header{visibility:hidden}" });
await page.evaluate(([name, role]) => {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:64px;top:50%;transform:translateY(-50%);z-index:100;max-width:520px;color:#efe6d6";
  box.innerHTML = `<p style="font:400 22px/1.3 var(--font-inter),sans-serif;color:#e2bf8a;margin:0 0 22px">${role}</p>` +
    `<p style="font:300 54px/1.06 var(--font-sora),sans-serif;letter-spacing:-0.03em;margin:0">${name.replace(" ", "<br>")}</p>`;
  document.body.appendChild(box);
}, [name, role]);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
await page.screenshot({ path: "public/share.png" });
console.log("wrote public/share.png");
await browser.close();
