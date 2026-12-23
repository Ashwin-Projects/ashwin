// Prefix a site-root path ("/file.pdf") with the GitHub Pages base path.
// Anchors, absolute URLs, mailto: and protocol-relative URLs pass through unchanged.
export function withBase(path: string, base: string = process.env.NEXT_PUBLIC_BASE_PATH ?? ""): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${base}${path}`;
}
