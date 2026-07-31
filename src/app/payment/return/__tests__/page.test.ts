// CORE — do not edit in forks.
// Unit tests for the payment return page (M3 test round, chain #7). The REAL
// redirect verification runs (env via vi.stubEnv, signatures computed with
// the public helper); mocked whole are "@/lib/config", "@/lib/log", and
// "@/lib/orders" — the local-DB truth source. Law under test: signature
// verification precedes every rendering decision, and an unconfirmed order
// renders "processing", never "paid".
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

const configMock = vi.hoisted(() => ({
  storeConfig: {
    payment: { provider: "billplz" as "billplz" | "hitpay" },
    showcase: { catalogRouteLabel: "services" },
  },
}));

const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

const ordersMock = vi.hoisted(() => ({
  getPaymentStatusByProviderRef: vi.fn(),
}));

vi.mock("@/lib/config", () => ({ storeConfig: configMock.storeConfig }));
vi.mock("@/lib/log", () => ({ logger: loggerMock }));
vi.mock("@/lib/orders", () => ordersMock);

import PaymentReturnPage from "@/app/payment/return/page";
import { computeXSignature } from "@/lib/payments/billplz/signature";

const X_SIGNATURE_KEY = "test_key_x_signature_0000000000";
const BILL_ID = "bill_test_123";

const REDIRECT_FIELDS: Record<string, string> = {
  "billplz[id]": BILL_ID,
  "billplz[paid]": "true",
  "billplz[paid_at]": "2026-07-27 17:00:00 +0800",
};

function signedParams(): Record<string, string> {
  return {
    ...REDIRECT_FIELDS,
    "billplz[x_signature]": computeXSignature(REDIRECT_FIELDS, X_SIGNATURE_KEY),
  };
}

async function render(
  params: Record<string, string | string[] | undefined>,
): Promise<string> {
  const element = await PaymentReturnPage({ searchParams: Promise.resolve(params) });
  return collectText(element);
}

// Flattens the server component's element tree to its visible text — enough
// to assert which VIEW rendered without a DOM environment.
function collectText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  const props = (node as ReactElement<{ children?: ReactNode }>).props;
  return props ? collectText(props.children) : "";
}

beforeEach(() => {
  vi.clearAllMocks();
  configMock.storeConfig.payment.provider = "billplz";
  vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", X_SIGNATURE_KEY);
  ordersMock.getPaymentStatusByProviderRef.mockResolvedValue(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/* ------------------------------------------------------------------ */
/* Verified redirects — local DB is the only truth                     */
/* ------------------------------------------------------------------ */

describe("verified redirect", () => {
  it("renders 'paid' only when the LOCAL record says PAID", async () => {
    ordersMock.getPaymentStatusByProviderRef.mockResolvedValue("PAID");
    const text = await render(signedParams());
    expect(text).toContain("Payment received");
    expect(ordersMock.getPaymentStatusByProviderRef).toHaveBeenCalledWith(BILL_ID);
  });

  it("verified but webhook-unconfirmed (PENDING) renders 'processing', never 'paid'", async () => {
    // The redirect itself claims paid=true — the page must not believe it.
    ordersMock.getPaymentStatusByProviderRef.mockResolvedValue("PENDING");
    const text = await render(signedParams());
    expect(text).toContain("Payment processing");
    expect(text).not.toContain("Payment received");
  });

  it("unknown reference / DB down (null) also renders 'processing'", async () => {
    ordersMock.getPaymentStatusByProviderRef.mockResolvedValue(null);
    const text = await render(signedParams());
    expect(text).toContain("Payment processing");
    expect(text).not.toContain("Payment received");
  });

  it("renders 'failed' when the local record says FAILED", async () => {
    ordersMock.getPaymentStatusByProviderRef.mockResolvedValue("FAILED");
    const text = await render(signedParams());
    expect(text).toContain("Payment not completed");
  });
});

/* ------------------------------------------------------------------ */
/* Signature gate — before any rendering decision                      */
/* ------------------------------------------------------------------ */

describe("signature gate", () => {
  it("tampered signature → neutral invalid view, DB never consulted, no data leaked", async () => {
    const params = signedParams();
    params["billplz[paid]"] = "false"; // altered after signing
    const text = await render(params);

    expect(text).toContain("Unable to verify this link");
    // Signature verification came FIRST: no order lookup ever happened.
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
    // Neutral output: no bill reference, no status claim from the params.
    expect(text).not.toContain(BILL_ID);
    expect(text).not.toContain("Payment received");
    expect(text).not.toContain("Payment not completed");
    expect(loggerMock.warn).toHaveBeenCalledWith("payment.return.rejected", {
      reason: "invalid_signature",
    });
  });

  it("missing signature → invalid view, no lookup", async () => {
    const text = await render(REDIRECT_FIELDS);
    expect(text).toContain("Unable to verify this link");
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
  });

  it("no params at all → invalid view", async () => {
    const text = await render({});
    expect(text).toContain("Unable to verify this link");
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
  });

  it("repeated (array) params are dropped, breaking the signature → invalid", async () => {
    const params: Record<string, string | string[]> = {
      ...signedParams(),
      "billplz[id]": [BILL_ID, "bill_evil"],
    };
    const text = await render(params);
    expect(text).toContain("Unable to verify this link");
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* Config failures — neutral, detail server-side only                  */
/* ------------------------------------------------------------------ */

describe("config failures", () => {
  it("missing X Signature key → invalid view; detail goes to the log, not the page", async () => {
    vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", "");
    const text = await render(signedParams());

    expect(text).toContain("Unable to verify this link");
    expect(text).not.toContain("BILLPLZ_X_SIGNATURE_KEY");
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
    expect(loggerMock.error).toHaveBeenCalledWith(
      "payment.return.rejected",
      expect.objectContaining({ reason: "config" }),
    );
  });

  it("a non-billplz provider renders the invalid view (no redirect leg in v1)", async () => {
    configMock.storeConfig.payment.provider = "hitpay";
    const text = await render(signedParams());
    expect(text).toContain("Unable to verify this link");
    expect(ordersMock.getPaymentStatusByProviderRef).not.toHaveBeenCalled();
  });

  it("non-config errors are NOT swallowed — they propagate to the error boundary", async () => {
    // Only PaymentConfigError renders neutral; anything else must surface
    // (error.tsx) rather than masquerade as a payment status.
    ordersMock.getPaymentStatusByProviderRef.mockRejectedValue(new Error("unexpected"));
    await expect(render(signedParams())).rejects.toThrow("unexpected");
  });
});
