import { defineConfig, devices } from "@playwright/test";

// Serves the static export in out/ under the base path, as GitHub Pages does (run `npm run build` first).
// Tests open pages relative to that address ("./"), so a path that ignores the base path fails.
const base = process.env.PAGES_BASE_PATH ?? "/ashwin";
// The lens needs a real GPU: headless Chromium's software WebGL draws about one frame in 30 seconds.
const gpu = ["--ignore-gpu-blocklist", "--enable-gpu", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])];

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2, // each page runs the GPU lens; more at once starves them
  reporter: "list",
  use: { baseURL: `http://localhost:4173${base}/` },
  webServer: { command: "node scripts/serve-pages.mjs 4173", url: `http://localhost:4173${base}/`, reuseExistingServer: true },
  projects: [
    { name: "desktop", testMatch: /smoke\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions: { args: gpu } } },
    {
      name: "no-webgl",
      testMatch: /no-webgl\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], launchOptions: { args: ["--disable-webgl", "--disable-3d-apis"] } },
    },
  ],
});
