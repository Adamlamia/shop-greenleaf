// CORE — do not edit in forks.
// Prisma CLI configuration (M2 review round). Replaces the deprecated
// `package.json#prisma` block — the supported form for Prisma 7, working
// cleanly on the pinned v6.
import { defineConfig } from "prisma/config";

// With a config file present, the Prisma CLI no longer auto-loads .env —
// load it explicitly. Missing .env is fine (CI, fresh clones): commands
// that need DATABASE_URL will still fail with Prisma's own clear error.
try {
  process.loadEnvFile();
} catch {
  // no .env file — environment variables come from the shell/host instead
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Same seed command previously wired via package.json#prisma.
    seed: "tsx prisma/seed.ts",
  },
});
