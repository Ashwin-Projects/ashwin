import type { Study } from "@/content/site";
import ResearchCard from "@/components/research/ResearchCard";
import ClosePanel from "./ClosePanel";
import LensWindow from "@/components/journey/LensWindow";

// One research study's pinned scene: label, headline number, its test condition, one limit, and the full study
// card behind "Read the full study" (a native disclosure, so it works without JavaScript). Text sits on the left in
// clear space; the glass element that illustrates the idea comes forward on the right (on phones, in the space above).
// With motion on, the wrapper is two screens tall and the scene stays pinned while the lens element comes forward;
// the full card opens as a scrollable panel over the lens. Without motion it is ordinary page flow.
export default function StudyScene({ study }: { study: Study }) {
  const sc = study.scene;
  if (!sc) return null;
  const lines = sc.headline.split(/(?<=\.)\s+/); // "772 people. A small effect." -> two lines
  return (
    <div className="study-pin-wrap">
      <div className="study-pin">
        <div className="mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-6 pb-10 pt-16 sm:px-10 lg:flex-row lg:items-center lg:justify-start lg:pb-0 lg:pt-24">
          <LensWindow fill className="mb-6" />
          <div data-landing className="readable max-w-[31rem]">
            <p className="text-[1.0625rem] text-label">{sc.label}</p>
            <h3 className="mt-5 text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.04] tracking-[-0.03em] text-ink-text">
              {lines.map((l) => <span key={l} className="block">{l}</span>)}
            </h3>
            <div className="mt-8 h-px w-16 bg-accent/70" aria-hidden />
            <p className="mt-7 text-[1.0625rem] leading-[1.7] text-ink-text/85">{sc.condition}</p>
            <p className="mt-5 text-[1.0625rem] leading-[1.7] text-ink-muted">
              <span className="text-ink-text/90">Limit.</span> {sc.limit}
            </p>
            <details className="study-more group mt-8">
              <summary className="inline-flex cursor-pointer list-none items-center gap-2 border-b border-accent/70 py-1.5 text-[1.0625rem] text-accent hover:border-accent">
                {sc.more} <span aria-hidden className="transition-transform group-open:rotate-90">&rarr;</span>
              </summary>
              <div className="study-panel on-ink">
                <ClosePanel />
                <ResearchCard study={study} />              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
