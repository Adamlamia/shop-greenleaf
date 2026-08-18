// CORE — do not edit in forks.
// Config loader — validates store.config.ts against the Zod schema.
// Imported by next.config.ts so an invalid fork config fails the build
// loudly and early with human-readable messages (blueprint G3), e.g.:
//
//   ✖ Invalid store.config.ts
//     • identity.currency: "identity.currency" is required
//
import rawConfig from "../../../store.config";
import { storeConfigWithTemplateSchema, type ResolvedStoreConfig } from "./template";

/** Validation failure is fully explained by its message; the stack is
 *  suppressed so build output stays human-readable, not a stack dump. */
class StoreConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreConfigError";
    this.stack = `${this.name}: ${message}`;
  }
}

function formatIssues(issues: { path: (string | number)[]; message: string }[]): string {
  return issues
    .map((issue) => `  • ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

function loadStoreConfig(): ResolvedStoreConfig {
  // M4: parse with the template-extended schema — a superset of the M2/M3
  // schema whose additions are all optional with safe defaults, so every
  // pre-M4 store.config.ts validates unchanged (template slots resolve to
  // empty arrays and collapse in the UI).
  const result = storeConfigWithTemplateSchema.safeParse(rawConfig);
  if (!result.success) {
    throw new StoreConfigError(
      `\n✖ Invalid store.config.ts — the build cannot continue.\n${formatIssues(
        result.error.issues,
      )}\n\nFix the fields above in store.config.ts and rebuild.\n`,
    );
  }
  return result.data;
}

/** Validated store configuration. Import this everywhere — never the raw file. */
export const storeConfig: ResolvedStoreConfig = loadStoreConfig();
