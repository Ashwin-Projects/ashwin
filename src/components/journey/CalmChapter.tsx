import { site } from "@/content/site";
import LensWindow from "@/components/journey/LensWindow";

// Chapter 6: education, skills and other work, calm and simple, on the right while the lens reassembles on the left.
export default function CalmChapter() {
  const { education, skills, projects } = site;
  return (
    <section id="skills" data-stage="5" aria-label="Education, skills and other work" className="text-ink-text">
      <div className="mx-auto max-w-7xl px-6 py-[18svh] sm:px-10">
        <LensWindow className="mb-12" />
        <div className="space-y-24 lg:ml-auto lg:max-w-[40rem]">
          <div data-reveal>
            <h2 className="text-[1.0625rem] font-normal text-label">{education.heading}</h2>
            {education.entries.map((e) => (
              <p key={e.degree} className="mt-5 text-[clamp(1.75rem,3vw,2.5rem)] font-light leading-[1.15] tracking-[-0.02em] [font-family:var(--font-heading)]">
                {e.degree} <span className="text-ink-muted">&middot;</span> {e.school}
                <span className="mt-2 block text-lg font-normal tracking-normal text-ink-muted [font-family:var(--font-body)]">{e.dates}</span>
              </p>
            ))}
          </div>

          <div data-reveal>
            <h2 className="text-[1.0625rem] font-normal text-label">{skills.heading}</h2>
            <dl className="mt-6">
              {skills.groups.map((g) => (
                <div key={g.name} className="grid gap-x-6 gap-y-1 border-t border-ink-text/15 py-4 sm:grid-cols-[11rem_1fr]">
                  <dt className="text-[1.0625rem] text-ink-text">{g.name}</dt>
                  <dd className="text-[1.0625rem] leading-[1.7] text-ink-muted">{g.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div data-reveal>
            <h2 className="text-[1.0625rem] font-normal text-label">{projects.otherHeading}</h2>
            <ul className="mt-6">
              {projects.other.map((l) => (
                <li key={l.href} className="border-t border-ink-text/15">
                  <a href={l.href} className="flex items-baseline justify-between gap-4 py-4 text-[1.0625rem] text-ink-text/90 transition-colors hover:text-accent">
                    {l.label} <span aria-hidden className="text-accent">&rarr;</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
