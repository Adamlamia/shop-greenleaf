// CORE — do not edit in forks.
// Prisma client singleton — the only sanctioned data-access path.
// All queries are parameterized via Prisma; never interpolate raw SQL.
// DATABASE_URL comes from .env (per-shop database, blueprint §2).
import { PrismaClient } from "@prisma/client";

import { logger } from "@/lib/log";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Structured query/error logging (M3): engine warn/error events flow into
// the shared JSON logger. Only the engine message is recorded — never query
// parameters, which may carry buyer PII.
function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: [
      { emit: "event", level: "warn" },
      { emit: "event", level: "error" },
    ],
  });
  client.$on("warn", (event) => logger.warn("db.warn", { message: event.message }));
  client.$on("error", (event) => logger.error("db.error", { message: event.message }));
  return client;
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
