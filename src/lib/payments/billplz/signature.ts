// CORE — do not edit in forks.
// Billplz X Signature mechanics (M3) — verified against the official v3 API
// docs ("X Signature Callback URL" / "X Signature Redirect URL"):
//   1. take every key/value pair except x_signature
//   2. concatenate each pair as `${key}${value}` (redirect keys arrive as
//      "billplz[id]" — brackets are stripped, e.g. "billplzid<value>")
//   3. sort the concatenated strings ascending, case-insensitively
//   4. join with "|" and HMAC-SHA256 with the account X Signature key
// Comparison is constant-time (crypto.timingSafeEqual) on every path.
import { createHmac, timingSafeEqual } from "crypto";

/** Steps 1–4 above: builds the exact source string Billplz signs. */
export function buildSignatureSource(fields: Record<string, string>): string {
  return Object.entries(fields)
    .map(([key, value]) => `${key.replace(/[[\]]/g, "")}${value}`)
    .sort((a, b) => {
      const left = a.toLowerCase();
      const right = b.toLowerCase();
      return left < right ? -1 : left > right ? 1 : 0;
    })
    .join("|");
}

/** HMAC-SHA256 hex digest over the source string. */
export function computeXSignature(fields: Record<string, string>, key: string): string {
  return createHmac("sha256", key).update(buildSignatureSource(fields)).digest("hex");
}

/** Constant-time comparison of hex signatures. Length is checked first
 *  (timingSafeEqual requires equal-length buffers); a length mismatch only
 *  reveals what the attacker already knows about digest sizes. */
export function signatureMatches(expectedHex: string, providedHex: string): boolean {
  if (!/^[0-9a-fA-F]+$/.test(providedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const provided = Buffer.from(providedHex, "hex");
  if (expected.length === 0 || expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}
