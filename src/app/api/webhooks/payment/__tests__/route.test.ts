// CORE — do not edit in forks.
// Unit tests for the payment webhook route (M3 test round, chain #7).
//
// The REAL Billplz provider runs here — only the boundaries are mocked whole:
// "@/lib/db" (Prisma client), "@/lib/log", and env via vi.stubEnv. Requests
// are signed locally with the same public helper the adapter uses, so the
// enforcement order (signature → idempotency → transaction → audit) is proven
// against genuine verification, not a stub that always says yes.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => {
  const tx = {
    paymentRecord: { findUnique: vi.fn(), updateMany: vi.fn() },
    order: { updateMany: vi.fn() },
  };
  return {
    tx,
    prisma: {
      $transaction: vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    },
  };
});

const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: dbMock.prisma }));
vi.mock("@/lib/log", () => ({ logger: loggerMock }));

import { POST } from "@/app/api/webhooks/payment/route";
import { computeXSignature } from "@/lib/payments/billplz/signature";

const X_SIGNATURE_KEY = "test_key_x_signature_0000000000";
const PROVIDER_REF = "bill_test_123";

const CALLBACK_FIELDS: Record<string, string> = {
  id: PROVIDER_REF,
  collection_id: "test_collection_1",
  paid: "true",
  state: "paid",
  amount: "45000",
  paid_amount: "45000",
  email: "buyer@example.test",
  mobile: "",
  name: "Test Buyer",
};

function webhookRequest(fields: Record<string, string>, signature?: string): Request {
  const params = new URLSearchParams(fields);
  params.set("x_signature", signature ?? computeXSignature(fields, X_SIGNATURE_KEY));
  return new Request("https://shop.example.test/api/webhooks/payment", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
}

function expectSecurityHeaders(response: Response): void {
  expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
  expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
}

function expectNoDatabaseActivity(): void {
  expect(dbMock.prisma.$transaction).not.toHaveBeenCalled();
  expect(dbMock.tx.paymentRecord.findUnique).not.toHaveBeenCalled();
  expect(dbMock.tx.paymentRecord.updateMany).not.toHaveBeenCalled();
  expect(dbMock.tx.order.updateMany).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", X_SIGNATURE_KEY);
  // Default happy DB shape — individual tests override per scenario.
  dbMock.tx.paymentRecord.findUnique.mockResolvedValue({
    orderId: "order_test_1",
    status: "PENDING",
  });
  dbMock.tx.paymentRecord.updateMany.mockResolvedValue({ count: 1 });
  dbMock.tx.order.updateMany.mockResolvedValue({ count: 1 });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/* ------------------------------------------------------------------ */
/* Enforcement order: signature gate before any DB touch               */
/* ------------------------------------------------------------------ */

describe("signature gate", () => {
  it("tampered signature → 401 generic body before any DB call", async () => {
    const valid = computeXSignature(CALLBACK_FIELDS, X_SIGNATURE_KEY);
    const tampered = valid.slice(0, -1) + (valid.endsWith("0") ? "1" : "0");
    const response = await POST(webhookRequest(CALLBACK_FIELDS, tampered));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid signature." });
    expectSecurityHeaders(response);
    expectNoDatabaseActivity();
    expect(loggerMock.warn).toHaveBeenCalledWith("payment.webhook.rejected", {
      reason: "invalid_signature",
    });
  });

  it("missing signature → 401, zero DB calls", async () => {
    const request = new Request("https://shop.example.test/api/webhooks/payment", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(CALLBACK_FIELDS).toString(),
    });
    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid signature." });
    expectSecurityHeaders(response);
    expectNoDatabaseActivity();
  });

  it("validly signed but malformed payload (no id) → 400, zero DB calls", async () => {
    const { id: _id, ...withoutId } = CALLBACK_FIELDS;
    const response = await POST(webhookRequest(withoutId));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid payload." });
    expectSecurityHeaders(response);
    expectNoDatabaseActivity();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.webhook.rejected", {
      reason: "malformed_payload",
      errorName: "ZodError",
    });
  });

  it("missing X-signature secret → 500 generic body, detail server-side only", async () => {
    vi.stubEnv("BILLPLZ_X_SIGNATURE_KEY", "");
    const response = await POST(webhookRequest(CALLBACK_FIELDS));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Webhook processing failed." });
    expectSecurityHeaders(response);
    expectNoDatabaseActivity();
    expect(loggerMock.error).toHaveBeenCalledWith(
      "payment.webhook.rejected",
      expect.objectContaining({ reason: "config" }),
    );
  });
});

/* ------------------------------------------------------------------ */
/* Transitions inside one transaction                                  */
/* ------------------------------------------------------------------ */

describe("state transitions", () => {
  it("happy path: PENDING → PAID, Order + PaymentRecord in ONE $transaction", async () => {
    const response = await POST(webhookRequest(CALLBACK_FIELDS));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expectSecurityHeaders(response);

    // Exactly one transaction wraps both writes.
    expect(dbMock.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(dbMock.tx.paymentRecord.updateMany).toHaveBeenCalledWith({
      where: { providerRef: PROVIDER_REF, status: { in: ["PENDING", "FAILED"] } },
      data: { status: "PAID", rawPayload: CALLBACK_FIELDS },
    });
    expect(dbMock.tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order_test_1", status: { not: "PAID" } },
      data: { status: "PAID" },
    });
    expect(loggerMock.info).toHaveBeenCalledWith("payment.webhook.accepted", {
      providerRef: PROVIDER_REF,
      orderId: "order_test_1",
      from: "PENDING",
      to: "PAID",
    });
    expect(loggerMock.info).toHaveBeenCalledWith("order.status_changed", {
      orderId: "order_test_1",
      status: "PAID",
    });
  });

  it("paid=false → FAILED, allowed only from PENDING (never off PAID)", async () => {
    const fields = { ...CALLBACK_FIELDS, paid: "false", state: "due", paid_amount: "0" };
    const response = await POST(webhookRequest(fields));

    expect(response.status).toBe(200);
    expect(dbMock.tx.paymentRecord.updateMany).toHaveBeenCalledWith({
      where: { providerRef: PROVIDER_REF, status: { in: ["PENDING"] } },
      data: { status: "FAILED", rawPayload: fields },
    });
    // FAILED only ever lands on a PENDING order — a PAID order is untouchable.
    expect(dbMock.tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order_test_1", status: "PENDING" },
      data: { status: "FAILED" },
    });
  });

  it("FAILED → PAID retry is allowed (bill stays payable after a failed attempt)", async () => {
    dbMock.tx.paymentRecord.findUnique.mockResolvedValue({
      orderId: "order_test_1",
      status: "FAILED",
    });
    const response = await POST(webhookRequest(CALLBACK_FIELDS));

    expect(response.status).toBe(200);
    expect(loggerMock.info).toHaveBeenCalledWith("payment.webhook.accepted", {
      providerRef: PROVIDER_REF,
      orderId: "order_test_1",
      from: "FAILED",
      to: "PAID",
    });
  });
});

/* ------------------------------------------------------------------ */
/* Idempotency: replays and terminal states                            */
/* ------------------------------------------------------------------ */

describe("idempotency", () => {
  it("replayed callback → count-0 no-op, payment.webhook.replayed logged", async () => {
    dbMock.tx.paymentRecord.findUnique.mockResolvedValue({
      orderId: "order_test_1",
      status: "PAID",
    });
    dbMock.tx.paymentRecord.updateMany.mockResolvedValue({ count: 0 });
    const response = await POST(webhookRequest(CALLBACK_FIELDS));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expectSecurityHeaders(response);
    // The DB's own WHERE guard decided; the order row is never touched.
    expect(dbMock.tx.order.updateMany).not.toHaveBeenCalled();
    expect(loggerMock.info).toHaveBeenCalledWith("payment.webhook.replayed", {
      providerRef: PROVIDER_REF,
      orderId: "order_test_1",
    });
    expect(loggerMock.info).not.toHaveBeenCalledWith(
      "order.status_changed",
      expect.anything(),
    );
  });

  it("PAID stays terminal against a contradicting FAILED callback", async () => {
    dbMock.tx.paymentRecord.findUnique.mockResolvedValue({
      orderId: "order_test_1",
      status: "PAID",
    });
    dbMock.tx.paymentRecord.updateMany.mockResolvedValue({ count: 0 });
    const fields = { ...CALLBACK_FIELDS, paid: "false", state: "due", paid_amount: "0" };
    const response = await POST(webhookRequest(fields));

    expect(response.status).toBe(200);
    // The guard itself: FAILED may only leave PENDING — PAID is not in the set.
    expect(dbMock.tx.paymentRecord.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { providerRef: PROVIDER_REF, status: { in: ["PENDING"] } },
      }),
    );
    expect(dbMock.tx.order.updateMany).not.toHaveBeenCalled();
    expect(loggerMock.info).toHaveBeenCalledWith(
      "payment.webhook.replayed",
      expect.objectContaining({ providerRef: PROVIDER_REF }),
    );
  });

  it("valid signature + unknown providerRef → safe 200, no writes", async () => {
    dbMock.tx.paymentRecord.findUnique.mockResolvedValue(null);
    const response = await POST(webhookRequest(CALLBACK_FIELDS));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expectSecurityHeaders(response);
    expect(dbMock.tx.paymentRecord.updateMany).not.toHaveBeenCalled();
    expect(dbMock.tx.order.updateMany).not.toHaveBeenCalled();
    expect(loggerMock.warn).toHaveBeenCalledWith("payment.webhook.ignored", {
      providerRef: PROVIDER_REF,
      reason: "unknown_provider_ref",
    });
  });
});
