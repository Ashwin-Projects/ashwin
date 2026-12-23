import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Sora } from "next/font/google";
import { site } from "@/content/site";
import { withBase } from "@/lib/withBase";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

// Link previews need absolute URLs, so they point at the live site, https://ashwin-projects.github.io/ashwin/:
// the origin (SITE_URL overrides it) plus the base path. Next joins this address with the paths below.
const { title, description, shareImage, shareAlt } = site.meta;
const image = { url: shareImage, width: 1200, height: 630, alt: shareAlt };

export const metadata: Metadata = {
  metadataBase: new URL(withBase("/"), process.env.SITE_URL ?? "https://ashwin-projects.github.io"),
  title,
  description,
  openGraph: { type: "website", title, description, url: "/", images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        {/* Motion layout (pinned scenes, focus pulls) only with JavaScript and without a reduced-motion preference. */}
        <script dangerouslySetInnerHTML={{ __html: "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
