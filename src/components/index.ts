// CORE — do not edit in forks.
// Shared UI components live here from M2 onward. Rules for every component:
//   - themed exclusively via Tailwind tokens backed by CSS variables
//     (text-primary, rounded-brand, font-brand) — never hardcoded brand values
//   - no brand strings — identity text flows from store.config.ts or /content
//   - feature-flagged modules check storeConfig.features before rendering
// M4 baseline template — structure scaffolded from the Polywood reference
// teardown (docs/reference/polywood/POLYWOOD_SKELETON.md) filtered by the
// human scope adjudication. All display data arrives via props prepared by
// routes/config.
export * from "./types";
export * from "./primitives";
export * from "./layout";
export * from "./home";
export * from "./plp";
export * from "./pdp";
export * from "./content";
export * from "./pages";
// Legacy M2 showcase components — removed later in M4-R3 once routes are
// remounted on the template pages.
export { CatalogUnavailable } from "./CatalogUnavailable";
export { CatalogView } from "./CatalogView";
export { ProductCard } from "./ProductCard";
