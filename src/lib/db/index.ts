// CORE — do not edit in forks.
// Prisma client singleton — the only sanctioned data-access path.
// All queries are parameterized via Prisma; never interpolate raw SQL.
// DATABASE_URL comes from .env (per-shop database, blueprint §2).
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    // TODO(M3): wire structured query/error logging here (M2 shipped without
    // a logging layer; retagged at M2 close so the marker matches reality).
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
