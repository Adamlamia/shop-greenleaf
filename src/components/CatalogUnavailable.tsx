// CORE — do not edit in forks.
// Graceful DB-unavailable state — shared by catalog pages. Generic copy,
// zero internals (blueprint: no stack/connection details ever leak).
export function CatalogUnavailable() {
  return (
    <div className="rounded-brand border border-dashed border-border p-brand text-center text-muted">
      <p className="font-semibold">Catalog temporarily unavailable</p>
      <p className="mt-1 text-sm">Please try again in a few minutes.</p>
    </div>
  );
}
