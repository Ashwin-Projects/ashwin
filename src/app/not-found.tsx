import { site } from "@/content/site";
import { withBase } from "@/lib/withBase";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[100svh] max-w-2xl flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold">{site.notFound.heading}</h1>
      <p className="mt-3 text-[var(--color-muted)]">{site.notFound.body}</p>
      <p className="mt-6">
        <a className="text-[var(--color-signal-ink)] underline underline-offset-4" href={withBase("/")}>
          {site.notFound.back}
        </a>
      </p>
    </main>
  );
}
