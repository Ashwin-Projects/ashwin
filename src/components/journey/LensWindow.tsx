// Portrait screens only: an empty band in the page flow where the lens shows. The lens scene centres the lens in
// whichever band is on screen and hides everything outside it, so on phones text never sits over the lens.
// Hidden on wider screens, where the text has its own side of the page.
export default function LensWindow({ fill = false, className = "" }: { fill?: boolean; className?: string }) {
  return <div data-lens-window aria-hidden className={`lens-window ${fill ? "lens-window-fill" : ""} ${className}`} />;
}
