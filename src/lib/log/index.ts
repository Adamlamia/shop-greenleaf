// CORE — do not edit in forks.
// Minimal structured JSON logger (M3) — one NDJSON line per event on the
// process streams (console transport, no dependencies). Every payment state
// change, webhook accept/reject, and db/catalog error hook flows through
// here so deployed shops can grep/ship logs uniformly.
//
// Redaction is enforced by the type surface: context values are flat
// primitives only, so full payloads, request objects, or secret-bearing
// structures are a compile error, not a review finding. Callers must pass
// identifiers (orderId, providerRef, status) — never buyer PII beyond what
// the audit trail needs, and never secrets or signatures.

type LogLevel = "info" | "warn" | "error";

/** Flat primitive context — objects/arrays are deliberately unrepresentable. */
export type LogContext = Record<string, string | number | boolean | null | undefined>;

function emit(level: LogLevel, event: string, context: LogContext = {}): void {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...context });
  // stdout for info, stderr for warn/error — conventional stream split.
  (level === "info" ? process.stdout : process.stderr).write(`${line}\n`);
}

export const logger = {
  info: (event: string, context?: LogContext) => emit("info", event, context),
  warn: (event: string, context?: LogContext) => emit("warn", event, context),
  error: (event: string, context?: LogContext) => emit("error", event, context),
};
