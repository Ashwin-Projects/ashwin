"use client";

// Closes the "Read the full study" panel it sits in and returns focus to its summary. Shown only with motion on,
// where the panel covers the page; in ordinary page flow the summary itself closes it. It sits in a solid bar
// across the top of the panel, so it never covers the card's text or charts while scrolling. Its negative top
// matches the panel's top padding: a sticky box sticks inside the padding, so top-0 would leave a gap above it.
export default function ClosePanel() {
  return (
    <div className="study-close sticky -top-12 z-10 -mx-6 -mt-12 mb-8 justify-end border-b border-ink-text/15 bg-[#0f0d0c] px-6 py-3 lg:-top-14 lg:-mx-12 lg:-mt-14 lg:px-12">
    <button
      type="button"
      className="border-b border-ink-text/30 px-1 py-1.5 text-[1.0625rem] text-ink-text hover:border-accent hover:text-accent"
      onClick={(e) => {
        const d = e.currentTarget.closest("details");
        if (!d) return;
        d.open = false;
        d.querySelector<HTMLElement>("summary")?.focus();
      }}
    >
      Close
    </button>
    </div>
  );
}
