import { site } from "@/content/site";
import StudyScene from "./StudyScene";

// Chapter 3: the lens comes apart; one pinned scene per study, each with its own glass element brought forward.
export default function ResearchChapter() {
  const r = site.research;
  return (
    <section id="research" data-stage="2" aria-labelledby="research-h" className="text-ink-text">
      <h2 id="research-h" className="sr-only">{r.heading}: {r.intro}</h2>
      {r.studies.map((s) => <StudyScene key={s.id} study={s} />)}
    </section>
  );
}
