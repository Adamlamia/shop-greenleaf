"use client";

// CORE — do not edit in forks.
// Global error boundary — generic themed message; Next.js already strips
// server error details in production, and we render none of the error's
// content here (no stack, no message leak).
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-brand p-brand py-24 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-muted">Please try again in a moment.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-brand bg-primary px-6 py-3 font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Try again
      </button>
    </main>
  );
}
