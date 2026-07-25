// CORE — do not edit in forks.
// Vitest runner configuration (M2 test round).
//
// Conventions:
//   • Tests are CORE and live in colocated __tests__/ directories next to
//     the module under test (src/**/__tests__/*.test.ts) — one uniform rule.
//   • Environment is plain Node: M2 surfaces are pure functions, Zod
//     schemas, and server-side handlers — no DOM needed, no jsdom dep.
//   • Determinism: no database, no network. Prisma and fs are mocked at the
//     module boundary inside the tests themselves (vi.mock), never partially
//     through a layer.
import { fileURLToPath } from "url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Mirror the "@/*" path alias from tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Coverage is reported for the M2 behavioral surfaces under test —
      // not for pages/components (covered by build + manual render checks).
      include: [
        "src/lib/config/schema.ts",
        "src/lib/config/theme.ts",
        "src/lib/config/fonts.ts",
        "src/lib/format.ts",
        "src/lib/catalog/**",
        "src/lib/content/**",
        "src/app/api/content-images/**",
      ],
    },
  },
});
