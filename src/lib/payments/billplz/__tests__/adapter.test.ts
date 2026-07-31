// CORE — do not edit in forks.
// Unit tests for the Billplz adapter (M3 test round, chain #7).
//
// Boundaries mocked whole, never partially: global fetch (stubbed — the
// vitest setup guard fails any unmocked call), "@/lib/config" (mutable
// fixture), and env via vi.stubEnv. All secrets are obviously fake
// (test_key_...). Money-path law under test: the DB Int is serialized
// verbatim — any /100, rounding, or float would fail these assertions.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const configMock = vi.hoisted(() => ({
  storeConfig: {
    payment: {
      provider: "billplz",
      collectionId: "test_collection_1",
      sandbox: true,
    } as {
      provider: "billplz";
      collectionId?: string;
      sandbox?: boolean;
    },
  },
}));

vi.mock("@/lib/config", () => ({ storeConfig: configMock.storeConfig }));

import { BillplzProvider, verifyBillplzRedirect } from "@/lib/payments/billplz";
import { computeXSignature } from "@/lib/payments/billplz/signature";
import {
  PaymentConfigError,
  PaymentGatewayError,
  WebhookVerificationError,
  type OrderInput,
} from "@/lib/payments/types";

const API_KEY = "test_key_billplz_api";
const X_SIGNATURE_KEY = "test_key_x_signature_0000000000";
const APP_URL = "https://shop.example.test";

const ORDER: OrderInput = {
  orderId: "order_test_1",
  amountMinor: 45000,
  currency: "MYR",
  description: "Deep Cleaning",
  customer: { name: "Test Buyer", email: "buyer@example.test" },
};

// Fetch stub returning a happy Create-a-Bill response unless overridden.
function stubFetch(
  response: Partial<{ ok: boolean; status: number; json: () => Promise<unknown> }> = {},
) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ id: "bill_test_123", url: "https://www.billplz-sandbox.com/bills/bill_test_123" }),
    ...response,
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function signedCallbackRequest(fields: Record<string, string>, signature?: string): Request {
  const params = new URLSearchParams(fields);
  params.set("x_signature", signature ?? computeXSignature(fields, X_SIGNATURE_KEY));
  return new Request("https://shop.example.test/api/webhooks/payment", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
}

const CALLBACK_FIELDS: Record<string, string> = {
  id: "bill_test_123",
  collection_id: "test_collection_1",
  paid: "true",
  state: "paid",
  amount: "45000",
  paid_amount: "45000",
  email: "buyer@example.test",
  mobile: "",
  name: "Test Buyer",
};

beforeEach(() => {
  vi.clearAllMocks();
  configMock.storeConfig.payment = {
    provider: "billplz",
    collectionId: "test_collection_1",
    sandbox: true,
  };
  vi.stubEnv("BILLPLZ_API_KEY", API_KEY);
  vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", X_SIGNATURE_KEY);
  vi.stubEnv("APP_URL", APP_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals(); // restores the no-network guard from vitest.setup.ts
});

/* ------------------------------------------------------------------ */
/* Lazy config resolution                                              */
/* ------------------------------------------------------------------ */

describe("lazy secret resolution", () => {
  it("module import + construction alone never touch env or config", () => {
    // The import at the top of this file ran with NO env stubs in place
    // (beforeEach had not executed) — reaching this line is itself the
    // build-safety proof; construction must be equally inert.
    vi.unstubAllEnvs();
    expect(() => new BillplzProvider()).not.toThrow();
  });

  it("missing BILLPLZ_API_KEY fails at first use, naming the exact key", async () => {
    vi.stubEnv("BILLPLZ_API_KEY", "");
    const fetchMock = stubFetch();
    const error = await new BillplzProvider().createPayment(ORDER).then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error).toBeInstanceOf(PaymentConfigError);
    expect(error?.message).toContain("BILLPLZ_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("missing collectionId names the store.config.ts field", async () => {
    delete configMock.storeConfig.payment.collectionId;
    const fetchMock = stubFetch();
    await expect(new BillplzProvider().createPayment(ORDER)).rejects.toThrow(
      /payment\.collectionId/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("missing sandbox flag and APP_URL are both named in one error", async () => {
    delete configMock.storeConfig.payment.sandbox;
    vi.stubEnv("APP_URL", "");
    stubFetch();
    const error = await new BillplzProvider().createPayment(ORDER).then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error).toBeInstanceOf(PaymentConfigError);
    expect(error?.message).toContain("payment.sandbox");
    expect(error?.message).toContain("APP_URL");
  });

  it("a non-billplz provider selection is itself named as missing config", async () => {
    // Defense in depth: constructing the Billplz adapter while the config
    // selects another provider must fail loudly at first use, not misroute.
    (configMock.storeConfig.payment as { provider: string }).provider = "hitpay";
    const fetchMock = stubFetch();
    await expect(new BillplzProvider().createPayment(ORDER)).rejects.toThrow(
      /payment\.provider/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("missing BILLPLZ_X_SIGNATURE_KEY fails webhook verification lazily", async () => {
    vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", "");
    const error = await new BillplzProvider()
      .verifyWebhook(signedCallbackRequest(CALLBACK_FIELDS))
      .then(
        () => null,
        (e: unknown) => e as Error,
      );
    expect(error).toBeInstanceOf(PaymentConfigError);
    expect(error?.message).toContain("BILLPLZ_X_SIGNATURE_KEY");
  });
});

/* ------------------------------------------------------------------ */
/* createPayment                                                       */
/* ------------------------------------------------------------------ */

describe("createPayment", () => {
  it("POSTs the documented bill fields with Basic auth (key as username, empty password)", async () => {
    const fetchMock = stubFetch();
    const result = await new BillplzProvider().createPayment(ORDER);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://www.billplz-sandbox.com/api/v3/bills");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from(`${API_KEY}:`).toString("base64")}`,
    );

    const body = init.body as URLSearchParams;
    expect(body.get("collection_id")).toBe("test_collection_1");
    expect(body.get("email")).toBe("buyer@example.test");
    expect(body.get("name")).toBe("Test Buyer");
    expect(body.get("callback_url")).toBe(`${APP_URL}/api/webhooks/payment`);
    expect(body.get("redirect_url")).toBe(`${APP_URL}/payment/return`);
    expect(body.get("reference_1")).toBe("order_test_1");
    expect(result).toEqual({
      redirectUrl: "https://www.billplz-sandbox.com/bills/bill_test_123",
      providerRef: "bill_test_123",
    });
  });

  it("serializes the amount Int verbatim — RM 9.99-style sen (999)", async () => {
    const fetchMock = stubFetch();
    await new BillplzProvider().createPayment({ ...ORDER, amountMinor: 999 });
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as URLSearchParams;
    // Any /100 or float would produce "9.99" (or "999.00"-style noise).
    expect(body.get("amount")).toBe("999");
    expect(String(body)).not.toContain("9.99");
  });

  it("serializes a large-sen amount verbatim (987654321)", async () => {
    const fetchMock = stubFetch();
    await new BillplzProvider().createPayment({ ...ORDER, amountMinor: 987654321 });
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as URLSearchParams;
    expect(body.get("amount")).toBe("987654321");
  });

  it("uses the production API base when sandbox is false", async () => {
    configMock.storeConfig.payment.sandbox = false;
    const fetchMock = stubFetch();
    await new BillplzProvider().createPayment(ORDER);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe("https://www.billplz.com/api/v3/bills");
  });

  it("caps the description at Billplz's 200-char limit", async () => {
    const fetchMock = stubFetch();
    await new BillplzProvider().createPayment({ ...ORDER, description: "x".repeat(300) });
    const body = (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as URLSearchParams;
    expect(body.get("description")).toHaveLength(200);
  });

  it("rejects a non-MYR currency (JPY) before any network call", async () => {
    const fetchMock = stubFetch();
    await expect(
      new BillplzProvider().createPayment({ ...ORDER, currency: "JPY" }),
    ).rejects.toBeInstanceOf(PaymentConfigError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a fractional amountMinor at the input boundary (floats are defects)", async () => {
    const fetchMock = stubFetch();
    await expect(
      new BillplzProvider().createPayment({ ...ORDER, amountMinor: 99.5 }),
    ).rejects.toBeInstanceOf(z.ZodError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("non-2xx → PaymentGatewayError carrying the status and nothing else", async () => {
    stubFetch({
      ok: false,
      status: 422,
      // Response body deliberately poisoned — it must never surface.
      json: async () => ({ error: { message: "gateway-secret-detail" } }),
    });
    const error = await new BillplzProvider().createPayment(ORDER).then(
      () => null,
      (e: unknown) => e as PaymentGatewayError,
    );
    expect(error).toBeInstanceOf(PaymentGatewayError);
    expect(error?.status).toBe(422);
    // Status only: no auth material, no request body, no response body.
    expect(error?.message).toBe("billplz API call failed with HTTP 422.");
    expect(error?.message).not.toContain(Buffer.from(`${API_KEY}:`).toString("base64"));
    expect(error?.message).not.toContain(API_KEY);
    expect(error?.message).not.toContain("buyer@example.test");
    expect(error?.message).not.toContain("gateway-secret-detail");
  });

  it("rejects a malformed bill response (missing url) as a validation error", async () => {
    stubFetch({ json: async () => ({ id: "bill_test_123" }) });
    await expect(new BillplzProvider().createPayment(ORDER)).rejects.toBeInstanceOf(z.ZodError);
  });
});

/* ------------------------------------------------------------------ */
/* verifyWebhook                                                       */
/* ------------------------------------------------------------------ */

describe("verifyWebhook", () => {
  it("accepts a validly signed paid=true callback and maps it to PAID", async () => {
    const result = await new BillplzProvider().verifyWebhook(
      signedCallbackRequest(CALLBACK_FIELDS),
    );
    expect(result.providerRef).toBe("bill_test_123");
    expect(result.status).toBe("PAID");
  });

  it("maps a validly signed paid=false callback to FAILED (explicit handling)", async () => {
    const fields = { ...CALLBACK_FIELDS, paid: "false", state: "due", paid_amount: "0" };
    const result = await new BillplzProvider().verifyWebhook(signedCallbackRequest(fields));
    expect(result.status).toBe("FAILED");
  });

  it("excludes x_signature from the retained raw audit payload", async () => {
    const result = await new BillplzProvider().verifyWebhook(
      signedCallbackRequest(CALLBACK_FIELDS),
    );
    expect(result.raw).toEqual(CALLBACK_FIELDS);
    expect(Object.keys(result.raw as Record<string, string>)).not.toContain("x_signature");
  });

  it("rejects a tampered signature with the detail-free error", async () => {
    const valid = computeXSignature(CALLBACK_FIELDS, X_SIGNATURE_KEY);
    const tampered = valid.slice(0, -1) + (valid.endsWith("0") ? "1" : "0");
    await expect(
      new BillplzProvider().verifyWebhook(signedCallbackRequest(CALLBACK_FIELDS, tampered)),
    ).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it("rejects a payload whose fields were altered after signing", async () => {
    const signatureForOriginal = computeXSignature(CALLBACK_FIELDS, X_SIGNATURE_KEY);
    const alteredFields = { ...CALLBACK_FIELDS, paid_amount: "1" };
    await expect(
      new BillplzProvider().verifyWebhook(
        signedCallbackRequest(alteredFields, signatureForOriginal),
      ),
    ).rejects.toBeInstanceOf(WebhookVerificationError);
  });

  it("rejects a body with no x_signature at all", async () => {
    const request = new Request("https://shop.example.test/api/webhooks/payment", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(CALLBACK_FIELDS).toString(),
    });
    await expect(new BillplzProvider().verifyWebhook(request)).rejects.toBeInstanceOf(
      WebhookVerificationError,
    );
  });

  it("rejects an empty body", async () => {
    const request = new Request("https://shop.example.test/api/webhooks/payment", {
      method: "POST",
      body: "",
    });
    await expect(new BillplzProvider().verifyWebhook(request)).rejects.toBeInstanceOf(
      WebhookVerificationError,
    );
  });

  it("a signed but incomplete payload (no id) fails Zod, not signature, checks", async () => {
    const { id: _id, ...withoutId } = CALLBACK_FIELDS;
    await expect(
      new BillplzProvider().verifyWebhook(signedCallbackRequest(withoutId)),
    ).rejects.toBeInstanceOf(z.ZodError);
  });
});

/* ------------------------------------------------------------------ */
/* verifyBillplzRedirect                                                */
/* ------------------------------------------------------------------ */

describe("verifyBillplzRedirect", () => {
  const redirectFields = {
    "billplz[id]": "bill_test_123",
    "billplz[paid]": "true",
    "billplz[paid_at]": "2026-07-27 17:00:00 +0800",
  };
  const signed = () => ({
    ...redirectFields,
    "billplz[x_signature]": computeXSignature(redirectFields, X_SIGNATURE_KEY),
  });

  it("returns the bill id for a validly signed redirect", () => {
    expect(verifyBillplzRedirect(signed())).toEqual({ billId: "bill_test_123" });
  });

  it("ignores non-billplz query params when verifying", () => {
    // Attacker-appended params outside the billplz[] namespace must not
    // break (or influence) verification of the signed set.
    expect(verifyBillplzRedirect({ ...signed(), utm_source: "mail" })).toEqual({
      billId: "bill_test_123",
    });
  });

  it("returns null for a tampered signature", () => {
    const params = signed();
    params["billplz[paid]"] = "false";
    expect(verifyBillplzRedirect(params)).toBeNull();
  });

  it("returns null when the signature param is missing", () => {
    expect(verifyBillplzRedirect(redirectFields)).toBeNull();
  });

  it("returns null when billplz[id] is missing", () => {
    const fields = { "billplz[paid]": "true" };
    expect(
      verifyBillplzRedirect({
        ...fields,
        "billplz[x_signature]": computeXSignature(fields, X_SIGNATURE_KEY),
      }),
    ).toBeNull();
  });
});
