// CORE — do not edit in forks.
// Wiring test for the Prisma client singleton (M4-R5 observability review):
// the degraded-DB story depends on engine warn/error events reaching the
// structured logger as "db.warn"/"db.error" — previously asserted nowhere.
// PrismaClient is mocked at the module boundary with an $on-capturing stub,
// so no database or engine is involved.
import { describe, expect, it, vi } from "vitest";

const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

const prismaState = vi.hoisted(() => ({
  handlers: new Map<string, (event: { message: string }) => void>(),
  constructorArgs: [] as unknown[],
}));

vi.mock("@/lib/log", () => ({ logger: loggerMock }));
vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor(options: unknown) {
      prismaState.constructorArgs.push(options);
    }
    $on(event: string, handler: (event: { message: string }) => void) {
      prismaState.handlers.set(event, handler);
    }
  },
}));

// Importing the module runs createPrismaClient() against the stub above.
import "@/lib/db";

describe("db singleton — engine events flow into the structured logger", () => {
  it("subscribes to engine warn/error events (event emit, not stdout)", () => {
    expect(prismaState.constructorArgs[0]).toEqual({
      log: [
        { emit: "event", level: "warn" },
        { emit: "event", level: "error" },
      ],
    });
    expect([...prismaState.handlers.keys()].sort()).toEqual(["error", "warn"]);
  });

  it('an engine error event fires logger.error("db.error") with only the message', () => {
    prismaState.handlers.get("error")?.({ message: "zz engine failure" });
    expect(loggerMock.error).toHaveBeenCalledTimes(1);
    // Only the engine message is recorded — never query parameters (PII).
    expect(loggerMock.error).toHaveBeenCalledWith("db.error", { message: "zz engine failure" });
  });

  it('an engine warn event fires logger.warn("db.warn")', () => {
    prismaState.handlers.get("warn")?.({ message: "zz slow query" });
    expect(loggerMock.warn).toHaveBeenCalledWith("db.warn", { message: "zz slow query" });
  });
});
