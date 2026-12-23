import type { NextConfig } from "next";

// The live site is the project page https://ashwin-projects.github.io/ashwin/, so every build uses /ashwin by default
// (local preview included: http://localhost:3000/ashwin/). The deploy workflow passes the path GitHub reports.
const basePath = process.env.PAGES_BASE_PATH ?? "/ashwin";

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
