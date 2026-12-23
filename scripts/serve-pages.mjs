// Serve out/ the way GitHub Pages serves this project site, for the browser tests and the image scripts:
// only under the base path (PAGES_BASE_PATH, default /ashwin), folders answer with their index.html, the bare
// base path redirects to it with a slash, and anything missing gets out/404.html with status 404.
// Usage: node scripts/serve-pages.mjs [port]   (build first)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";

const port = Number(process.argv[2] ?? 4173);
const base = process.env.PAGES_BASE_PATH ?? "/ashwin";
const root = join(process.cwd(), "out");
const TYPES = {
  ".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
  ".pdf": "application/pdf", ".ico": "image/x-icon",
};

async function find(path) {
  try {
    const s = await stat(path);
    return s.isDirectory() ? find(join(path, "index.html")) : path;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (base && path === base) {
    res.writeHead(301, { location: `${base}/` }).end();
    return;
  }
  let file = null;
  if (path.startsWith(`${base}/`)) {
    const local = join(root, normalize(path.slice(base.length)));
    if (local === root || local.startsWith(root + sep)) file = await find(local);
  }
  const served = file ?? join(root, "404.html");
  res.writeHead(file ? 200 : 404, { "content-type": TYPES[extname(served)] ?? "application/octet-stream" });
  res.end(await readFile(served));
}).listen(port, () => console.log(`out/ at http://localhost:${port}${base}/`));
