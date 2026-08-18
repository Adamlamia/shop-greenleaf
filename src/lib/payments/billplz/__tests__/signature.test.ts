// CORE — do not edit in forks.
// Unit tests for the Billplz X Signature helpers (M3 test round, chain #7).
//
// The official v3 doc samples are the authoritative fixtures. The key below
// ("S-s7b4yWpp9h7rrkNM1i3Z_g") is NOT a secret: it is the sample X Signature
// key published verbatim in the Billplz API documentation, kept byte-exact so
// the redirect vector reproduces the doc's published digest. All other keys
// in this suite are obviously fake (test_key_...).
//
// Doc-vector caveat (report #6): the callback sample's email is redacted on
// the doc page by Cloudflare email protection, so its published digest cannot
// be reproduced; the callback SOURCE STRING format is pinned instead, and the
// redirect vector — which contains no email — anchors the full algorithm
// (strip → case-insensitive sort → pipe-join → HMAC-SHA256) cryptographically.
import { describe, expect, it } from "vitest";

import {
  buildSignatureSource,
  computeXSignature,
  signatureMatches,
} from "@/lib/payments/billplz/signature";

const DOC_SAMPLE_KEY = "S-s7b4yWpp9h7rrkNM1i3Z_g"; // published doc sample, not a secret
const TEST_KEY = "test_key_x_signature_0000000000";

/* ------------------------------------------------------------------ */
/* Authoritative doc vectors                                           */
/* ------------------------------------------------------------------ */

describe("official doc vectors", () => {
  it("reproduces the redirect-vector digest exactly (4aab095f…b47b)", () => {
    // "X Signature Redirect URL" sample — the cryptographic anchor: any
    // deviation in strip/sort/join/HMAC changes this digest.
    const redirectFields = {
      "billplz[id]": "zq0tm2wc",
      "billplz[paid]": "true",
      "billplz[paid_at]": "2018-09-27 15:15:09 +0800",
    };
    expect(computeXSignature(redirectFields, DOC_SAMPLE_KEY)).toBe(
      "4aab095fe5a39b1d534500988f9a0cb085cd1b6d5bbb55dd4e02ea6fa102b47b",
    );
  });

  it("builds the callback source string in the documented format", () => {
    // "X Signature Callback URL" sample fields (email carries a stand-in
    // value — see the doc-vector caveat in the file header).
    const callbackFields = {
      id: "zq0tm2wc",
      collection_id: "yhx5t1pp",
      paid: "true",
      state: "paid",
      amount: "100",
      paid_amount: "100",
      due_at: "2018-9-27",
      email: "api@billplz.com",
      mobile: "",
      name: "TESTER",
      url: "http://www.billplz-sandbox.com/bills/zq0tm2wc",
      paid_at: "2018-09-27 15:15:09 +0800",
    };
    expect(buildSignatureSource(callbackFields)).toBe(
      "amount100|collection_idyhx5t1pp|due_at2018-9-27|emailapi@billplz.com|idzq0tm2wc|mobile|" +
        "nameTESTER|paid_amount100|paid_at2018-09-27 15:15:09 +0800|paidtrue|statepaid|" +
        "urlhttp://www.billplz-sandbox.com/bills/zq0tm2wc",
    );
  });
});

/* ------------------------------------------------------------------ */
/* Source-string construction — adversarial orderings                  */
/* ------------------------------------------------------------------ */

describe("buildSignatureSource", () => {
  it("is independent of field insertion order", () => {
    const ordered = { amount: "100", id: "abc", state: "paid" };
    const shuffled = { state: "paid", amount: "100", id: "abc" };
    expect(buildSignatureSource(shuffled)).toBe(buildSignatureSource(ordered));
    expect(computeXSignature(shuffled, TEST_KEY)).toBe(computeXSignature(ordered, TEST_KEY));
  });

  it("strips brackets from redirect-style keys before sorting", () => {
    // "billplz[id]x" must serialize as "billplzidx" — identical to a
    // hypothetical flat key of that name.
    expect(buildSignatureSource({ "billplz[id]": "x" })).toBe(
      buildSignatureSource({ billplzid: "x" }),
    );
  });

  it("sorts case-insensitively (doc rule), not by byte order", () => {
    // Byte order would put "Zebra1" ("Z" = 0x5a) before "apple2" ("a" = 0x61);
    // the documented case-insensitive sort reverses that.
    expect(buildSignatureSource({ Zebra: "1", apple: "2" })).toBe("apple2|Zebra1");
  });

  it("sorts on the concatenated key+value string, values included", () => {
    // Same key twice is impossible in a Record, but two keys sharing a
    // prefix prove the value participates in the sort: "a2" > "ab1" is
    // false ("a2" < "ab1" since "2" < "b"), pinning concatenate-then-sort.
    expect(buildSignatureSource({ a: "2", ab: "1" })).toBe("a2|ab1");
  });

  it("keeps empty values as bare keys (doc sample: 'mobile' pipes empty)", () => {
    expect(buildSignatureSource({ mobile: "", name: "X" })).toBe("mobile|nameX");
  });

  it("treats case-folded-equal entries as ties (stable, insertion order)", () => {
    // "Ax" and "aX" both lower to "ax" — the comparator's equal path.
    expect(buildSignatureSource({ A: "x", a: "X" })).toBe("Ax|aX");
  });
});

/* ------------------------------------------------------------------ */
/* signatureMatches — pre-checks and constant-time comparison          */
/* ------------------------------------------------------------------ */

describe("signatureMatches", () => {
  const fields = { id: "bill_1", paid: "true" };
  const valid = computeXSignature(fields, TEST_KEY);

  it("accepts the matching signature", () => {
    expect(signatureMatches(valid, valid)).toBe(true);
  });

  it("accepts uppercase hex for the same digest (hex is case-insensitive)", () => {
    expect(signatureMatches(valid, valid.toUpperCase())).toBe(true);
  });

  it("rejects a tampered last character", () => {
    const tampered = valid.slice(0, -1) + (valid.endsWith("0") ? "1" : "0");
    expect(signatureMatches(valid, tampered)).toBe(false);
  });

  // timingSafeEqual THROWS on unequal-length buffers; each malformed input
  // below returning false (instead of throwing) proves the hex/length
  // pre-checks short-circuit before crypto.timingSafeEqual is ever reached —
  // no crypto mocking, driven entirely through the public API.
  it("rejects a truncated (even-length) signature without throwing", () => {
    const truncated = valid.slice(0, 62);
    expect(() => signatureMatches(valid, truncated)).not.toThrow();
    expect(signatureMatches(valid, truncated)).toBe(false);
  });

  it("rejects an odd-length hex string without throwing", () => {
    const odd = valid.slice(0, 63);
    expect(odd.length % 2).toBe(1);
    expect(() => signatureMatches(valid, odd)).not.toThrow();
    expect(signatureMatches(valid, odd)).toBe(false);
  });

  it("rejects non-hex input without throwing", () => {
    const nonHex = "z".repeat(64);
    expect(() => signatureMatches(valid, nonHex)).not.toThrow();
    expect(signatureMatches(valid, nonHex)).toBe(false);
  });

  it("rejects an empty provided signature", () => {
    expect(signatureMatches(valid, "")).toBe(false);
  });

  it("rejects when the expected side is empty (zero-length guard)", () => {
    // Defensive: an empty expected digest must never compare equal.
    expect(signatureMatches("", valid)).toBe(false);
    expect(signatureMatches("", "")).toBe(false);
  });

  it("rejects a same-length but different digest (wrong key)", () => {
    const otherKey = computeXSignature(fields, "test_key_x_signature_1111111111");
    expect(otherKey).toHaveLength(valid.length);
    expect(signatureMatches(valid, otherKey)).toBe(false);
  });
});
