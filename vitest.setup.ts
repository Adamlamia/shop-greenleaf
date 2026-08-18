// CORE — do not edit in forks.
// Global test setup (chain #7). Determinism guard: no test may touch the real
// network — any fetch that a test did not explicitly stub fails loudly. Tests
// that need fetch replace it via vi.stubGlobal("fetch", ...); unstubbing
// restores this guard, not the real implementation.
const NO_NETWORK_GUARD: typeof fetch = () => {
  throw new Error(
    "Unmocked fetch call in a unit test — stub fetch at the boundary (vi.stubGlobal).",
  );
};

globalThis.fetch = NO_NETWORK_GUARD;
