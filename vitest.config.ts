// CORE — do not edit in forks.
// Vitest runner configuration (M2 test round).
//
// Conventions:
//   • Tests are CORE and live in colocated __tests__/ directories next to
//     the module under test (src/**/__tests__/*.test.ts) — one uniform rule.
//     Component/route render tests use the .test.tsx extension so JSX reads
//     naturally (M4-R4 test round); both extensions are collected.
//   • Environment is plain Node: M2 surfaces are pure functions, Zod
//     schemas, and server-side handlers — no DOM needed, no jsdom dep.
//     M4-R4 render tests therefore assert server-rendered markup via
//     react-dom/server (structure, classes, ARIA), not live DOM events.
//   • Determinism: no database, no network. Prisma and fs are mocked at the
//     module boundary inside the tests themselves (vi.mock), never partially
//     through a layer.
import { fileURLToPath } from "url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig.json sets jsx:"preserve" for Next's compiler; the test
  // transformer (Vite 8 / oxc) must still compile JSX so tests can import
  // server components (return page).
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    // Mirror the "@/*" path alias from tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/__tests__/**/*.test.ts", "src/**/__tests__/**/*.test.tsx"],
    // No-network determinism guard (chain #7): unmocked fetch fails the test.
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      // Coverage is reported for every behavioral surface under test. M4-R5
      // widened this to the baseline UI (src/components/**) and the catalog
      // view mappers (src/lib/catalog/** already covers view.ts); the
      // resulting numbers are the post-v1 baseline — no threshold imposed.
      // Note: `test:coverage` runs with --pool=threads --no-file-parallelism —
      // starting the jsdom suite's worker under v8 instrumentation can exceed
      // Vitest's fixed 60s pool handshake timeout on Windows; worker threads
      // avoid the process-spawn cost and the serial run avoids CPU contention
      // (per-file isolation is unchanged — plain `npm test` stays parallel).
      include: [
        "src/components/**",
        "src/lib/config/schema.ts",
        "src/lib/config/theme.ts",
        "src/lib/config/fonts.ts",
        "src/lib/format.ts",
        "src/lib/catalog/**",
        "src/lib/content/**",
        "src/app/api/content-images/**",
        // M3 money-path surfaces (chain #7) — the return page is the one
        // exception to the no-pages rule: its verification branching is a
        // security surface, tested by invoking the server component directly.
        "src/lib/payments/billplz/**",
        "src/lib/payments/gate.ts",
        "src/lib/orders/**",
        "src/app/api/webhooks/payment/route.ts",
        "src/app/payment/return/page.tsx",
      ],
    },
  },
});
