// CORE — do not edit in forks.
// Themed 404 — used by notFound() from catalog routes and unknown paths.
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-brand p-brand py-24 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted">The page you are looking for does not exist.</p>
      <Link
        href="/"
        className="rounded-brand bg-primary px-6 py-3 font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Back to home
      </Link>
    </main>
  );
}
