"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useState } from "react";
import { isCoarsePointer, readDeviceEnv, shouldUsePoster } from "@/lib/device";

const LensScene = dynamic(() => import("./LensScene"), { ssr: false });

// If WebGL fails after we chose the canvas, fall back to the still image instead of breaking the page.
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// One fixed layer behind the whole page: a still render of the lens (also the no-JS, no-WebGL and
// reduced-motion view), replaced by the live scene once it has drawn its first frame.
export default function LensBackdrop({ posterSrc, portraitPosterSrc }: { posterSrc: string; portraitPosterSrc: string }) {
  const [scene, setScene] = useState<{ simple: boolean } | null>(null);
  const [ready, setReady] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    if (shouldUsePoster(readDeviceEnv())) return;
    const start = () => setScene({ simple: isCoarsePointer() || window.innerWidth < 768 });
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 200);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const vis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, []);

  return (
    <div className="fixed inset-0 -z-10 bg-ink" data-hero-mode={scene ? "canvas" : "poster"} aria-hidden="true">
      <picture>
        <source media="not all and (min-aspect-ratio: 9/10)" srcSet={portraitPosterSrc} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={posterSrc} alt="" width={1440} height={900} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`} />
      </picture>
      {scene && (
        <div className={`lens-canvas absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <SceneBoundary onError={() => { setScene(null); setReady(false); }}>
            <LensScene simple={scene.simple} visible={tabVisible} onFirstFrame={() => setReady(true)} />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
