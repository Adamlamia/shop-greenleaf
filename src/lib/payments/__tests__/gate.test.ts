// CORE — do not edit in forks.
// Unit tests for the "Pay Now" gate (M3 test round, chain #7). The one
// boundary — "@/lib/config" — is mocked whole as a mutable fixture; the full
// decision matrix proves exactly one combination renders the payment UI.
import { beforeEach, describe, expect, it, vi } from "vitest";

const configMock = vi.hoisted(() => ({
  storeConfig: {
    payment: {
      provider: "billplz" as "billplz" | "hitpay",
      collectionId: undefined as string | undefined,
      sandbox: undefined as boolean | undefined,
    },
    features: { payNow: false as boolean },
  },
}));

vi.mock("@/lib/config", () => ({ storeConfig: configMock.storeConfig }));

import { isPayNowAvailable, isPaymentConfigured } from "@/lib/payments/gate";

function setConfig(options: {
  payNow: boolean;
  collectionId?: string;
  sandbox?: boolean;
  provider?: "billplz" | "hitpay";
}): void {
  configMock.storeConfig.payment.provider = options.provider ?? "billplz";
  configMock.storeConfig.payment.collectionId = options.collectionId;
  configMock.storeConfig.payment.sandbox = options.sandbox;
  configMock.storeConfig.features.payNow = options.payNow;
}

const PAYABLE = { showcaseOnly: false };
const SHOWCASE = { showcaseOnly: true };

beforeEach(() => {
  setConfig({ payNow: true, collectionId: "test_collection_1", sandbox: true });
});

describe("isPayNowAvailable — decision matrix", () => {
  // Axes: payNow flag × product payability × payment config completeness.
  // Exactly one row of the matrix may render payment UI.
  const matrix: Array<{
    label: string;
    payNow: boolean;
    product: { showcaseOnly: boolean };
    collectionId?: string;
    sandbox?: boolean;
    expected: boolean;
  }> = [
    { label: "all green", payNow: true, product: PAYABLE, collectionId: "test_collection_1", sandbox: true, expected: true },
    { label: "flag off", payNow: false, product: PAYABLE, collectionId: "test_collection_1", sandbox: true, expected: false },
    { label: "showcase-only product", payNow: true, product: SHOWCASE, collectionId: "test_collection_1", sandbox: true, expected: false },
    { label: "missing collectionId", payNow: true, product: PAYABLE, sandbox: true, expected: false },
    { label: "missing sandbox flag", payNow: true, product: PAYABLE, collectionId: "test_collection_1", expected: false },
    { label: "flag off + showcase", payNow: false, product: SHOWCASE, collectionId: "test_collection_1", sandbox: true, expected: false },
    { label: "flag off + incomplete config", payNow: false, product: PAYABLE, expected: false },
    { label: "showcase + incomplete config", payNow: true, product: SHOWCASE, expected: false },
    { label: "everything wrong", payNow: false, product: SHOWCASE, expected: false },
  ];

  for (const row of matrix) {
    it(`${row.label} → ${row.expected}`, () => {
      setConfig({ payNow: row.payNow, collectionId: row.collectionId, sandbox: row.sandbox });
      expect(isPayNowAvailable(row.product)).toBe(row.expected);
    });
  }

  it("exactly one matrix combination is true", () => {
    const positives = matrix.filter((row) => row.expected);
    expect(positives).toHaveLength(1);
    expect(positives[0]?.label).toBe("all green");
    // And the code agrees with the table, row by row.
    for (const row of matrix) {
      setConfig({ payNow: row.payNow, collectionId: row.collectionId, sandbox: row.sandbox });
      expect(isPayNowAvailable(row.product)).toBe(row.expected);
    }
  });

  it("sandbox=false is a COMPLETE config (production), not a missing one", () => {
    setConfig({ payNow: true, collectionId: "test_collection_1", sandbox: false });
    expect(isPayNowAvailable(PAYABLE)).toBe(true);
  });
});

describe("isPaymentConfigured — provider dimension", () => {
  it("billplz with collectionId + sandbox flag is configured", () => {
    expect(isPaymentConfigured()).toBe(true);
  });

  it("an empty-string collectionId is incomplete", () => {
    setConfig({ payNow: true, collectionId: "", sandbox: true });
    expect(isPaymentConfigured()).toBe(false);
  });

  it("the hitpay stub can never take payments, even with payNow on", () => {
    setConfig({ payNow: true, collectionId: "test_collection_1", sandbox: true, provider: "hitpay" });
    expect(isPaymentConfigured()).toBe(false);
    expect(isPayNowAvailable(PAYABLE)).toBe(false);
  });
});
