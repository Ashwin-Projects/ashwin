# Ashwin Lakshminarasimhan: portfolio

Source of my personal site, live at https://ashwin-projects.github.io/ashwin/. It covers my research on where vision
models fail (three studies, each with its report and code), my internship at Mirador AI Technologies, and my
projects.

The page is one long scroll behind a camera lens rendered in WebGL. The lens is decoration: every number on the
site is plain HTML next to it, with its test condition and a link to the study it comes from.

## Stack

- Next.js 16 (App Router) as a static export, React 19, TypeScript
- Tailwind CSS 4
- three.js with React Three Fiber; the lens is built in code with short custom shaders (no downloaded models)
- Vitest for unit tests, Playwright for browser tests
- GitHub Pages, deployed by `.github/workflows/pages.yml`

All copy lives in `src/content/site.ts`.

Phones get a lighter version of the lens. With reduced motion, without WebGL or without JavaScript, a still
image of the lens replaces the 3D scene and the whole page still reads.

## Run it

Needs Node 22.

```bash
npm ci
npm run dev        # http://localhost:3000/ashwin/
npm test           # unit tests
npm run build      # static site in out/
npm run test:e2e   # browser tests against out/ (build first)
node scripts/serve-pages.mjs 4173   # preview out/ at http://localhost:4173/ashwin/
```

The browser tests and the image scripts (`scripts/make-poster.mjs`, `scripts/make-share-image.mjs`) render
the lens and need a machine with a GPU. In headless Chromium, software WebGL is far too slow.

The site is served from the `/ashwin` path (the repository name). Builds use it by default; set `PAGES_BASE_PATH`
to change it. To deploy, push to `main` with the repository's Pages source set to GitHub Actions.
