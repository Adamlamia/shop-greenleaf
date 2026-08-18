// CORE — do not edit in forks.
// defineStore() — the typed authoring helper used in store.config.ts.
// It gives forks full IntelliSense while authoring and performs no runtime
// work itself; validation happens in the loader so failures surface at
// build time with human-readable messages (blueprint G3).
import type { StoreConfigInput } from "./template";

// M4: accepts the template-extended input shape; the added `template`
// namespace is optional, so pre-M4 configs keep type-checking unchanged.
export function defineStore(config: StoreConfigInput): StoreConfigInput {
  return config;
}
