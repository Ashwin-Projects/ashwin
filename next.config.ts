import type { NextConfig } from "next";

// Empty for the live user page (https://ashwin-projects.github.io/). Set PAGES_BASE_PATH (e.g. "/site") only to
// serve from a sub-path.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
  // Raw asset URLs (CV, figures, poster) read this through withBase().
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // Keep next dev from writing its managed agent-instruction files into the repo (agentRules). agentUpgrade: false
  // also turns off Next's upgrade reminders during dev and build, so security releases need checking by hand.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
