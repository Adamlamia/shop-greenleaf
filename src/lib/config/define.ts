// CORE — do not edit in forks.
// defineStore() — the typed authoring helper used in store.config.ts.
// It gives forks full IntelliSense while authoring and performs no runtime
// work itself; validation happens in the loader so failures surface at
// build time with human-readable messages (blueprint G3).
import type { StoreConfig } from "./schema";

export function defineStore(config: StoreConfig): StoreConfig {
  return config;
}
