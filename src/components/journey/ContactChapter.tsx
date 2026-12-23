import { site } from "@/content/site";
import LensWindow from "@/components/journey/LensWindow";

// Chapter 7: the aperture closes; large links on the left, beside the lens. The #contact anchor is the screen with the
// links, not the section: on wide screens the section opens with an empty gap, and a jump to it showed only the lens.
export default function ContactChapter() {
  const c = site.contact;
  return (
    <section data-stage="6" aria-labelledby="contact-h" className="text-ink-text">
      <div className="contact-gap" aria-hidden />
      <div id="contact" className="contact-screen mx-auto flex max-w-7xl flex-col justify-end px-6 pb-[14svh] pt-20 sm:px-10 lg:flex-row lg:items-center lg:justify-start lg:pb-0 lg:pt-24">
        <LensWindow fill className="mb-8" />
        <div data-reveal data-landing className="readable max-w-[34rem]">
          <h2 id="contact-h" className="sr-only">{c.heading}</h2>
          <p className="text-[clamp(1.6rem,2.6vw,2.2rem)] font-light leading-[1.3] tracking-[-0.01em]">{c.line}</p>
          <div className="mt-8 h-px w-16 bg-accent/70" aria-hidden />
          <ul className="mt-8">
            {c.links.map((l, i) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  className={`group flex items-baseline gap-4 py-2 text-[clamp(2.25rem,5vw,4rem)] font-light leading-[1.1] tracking-[-0.03em] [font-family:var(--font-heading)] transition-colors hover:text-accent ${i === 0 ? "text-accent" : "text-ink-text"}`}
                >
                  {l.label}
                  <span aria-hidden className="text-[0.5em] opacity-60 transition-transform group-hover:translate-x-1">&rarr;</span>
                </a>
              </li>
            ))}
          </ul>
          {/* On narrow phones the address breaks after the @, and anywhere else only if it must. */}
          <p className="mt-6 text-[1.0625rem] text-ink-muted [overflow-wrap:anywhere]">
            {c.email.split("@")[0]}@<wbr />{c.email.split("@")[1]}
          </p>
        </div>
      </div>
    </section>
  );
}
