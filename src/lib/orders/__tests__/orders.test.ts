// CORE — do not edit in forks.
// Unit tests for the order creation flow (M3 test round, chain #7).
//
// Boundaries mocked whole: "@/lib/db", "@/lib/log", "@/lib/config" (mutable
// fixture — the REAL gate in "@/lib/payments" reads it), and the provider via
// an importOriginal spread that swaps only getPaymentProvider, keeping the
// real error classes and isPayNowAvailable. Money-path law under test: the
// price is re-read from the DB — caller input can never set an amount.
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  prisma: {
    product: { findFirst: vi.fn() },
    order: { create: vi.fn(), updateMany: vi.fn() },
    paymentRecord: { create: vi.fn(), findUnique: vi.fn() },
  },
}));

const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

const configMock = vi.hoisted(() => ({
  storeConfig: {
    identity: { currency: "MYR" },
    payment: {
      provider: "billplz" as const,
      collectionId: "test_collection_1",
      sandbox: true,
    },
    features: { payNow: true },
  },
}));

const providerMock = vi.hoisted(() => ({
  createPayment: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: dbMock.prisma }));
vi.mock("@/lib/log", () => ({ logger: loggerMock }));
vi.mock("@/lib/config", () => ({ storeConfig: configMock.storeConfig }));
vi.mock("@/lib/payments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payments")>();
  return { ...actual, getPaymentProvider: () => providerMock };
});

import {
  buyerInputSchema,
  createOrderForProduct,
  getPaymentStatusByProviderRef,
  type BuyerInput,
} from "@/lib/orders";
import { PaymentGatewayError } from "@/lib/payments";

const PRODUCT = {
  id: "prod_test_1",
  name: "Deep Cleaning",
  slug: "deep-cleaning",
  priceMinor: 45000,
  showcaseOnly: false,
};

const BUYER: BuyerInput = { name: "Test Buyer", email: "buyer@example.test" };

const GENERIC_FAILURE = "We could not start the payment. Please try again later.";

beforeEach(() => {
  vi.clearAllMocks();
  configMock.storeConfig.features.payNow = true;
  configMock.storeConfig.payment.collectionId = "test_collection_1";
  dbMock.prisma.product.findFirst.mockResolvedValue(PRODUCT);
  dbMock.prisma.order.create.mockResolvedValue({
    id: "order_test_1",
    amountMinor: PRODUCT.priceMinor,
    currency: "MYR",
  });
  dbMock.prisma.order.updateMany.mockResolvedValue({ count: 1 });
  dbMock.prisma.paymentRecord.create.mockResolvedValue({ providerRef: "bill_test_123" });
  providerMock.createPayment.mockResolvedValue({
    redirectUrl: "https://www.billplz-sandbox.com/bills/bill_test_123",
    providerRef: "bill_test_123",
  });
});

/* ------------------------------------------------------------------ */
/* Happy path                                                          */
/* ------------------------------------------------------------------ */

describe("createOrderForProduct — happy path", () => {
  it("creates a PENDING order from the DB price and returns the redirect", async () => {
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({
      ok: true,
      redirectUrl: "https://www.billplz-sandbox.com/bills/bill_test_123",
    });
    expect(dbMock.prisma.order.create).toHaveBeenCalledWith({
      data: {
        items: [
          {
            productId: "prod_test_1",
            slug: "deep-cleaning",
            name: "Deep Cleaning",
            priceMinor: 45000,
            quantity: 1,
          },
        ],
        amountMinor: 45000,
        currency: "MYR",
        customerName: "Test Buyer",
        customerEmail: "buyer@example.test",
      },
      select: { id: true, amountMinor: true, currency: true },
    });
    expect(providerMock.createPayment).toHaveBeenCalledWith({
      orderId: "order_test_1",
      amountMinor: 45000,
      currency: "MYR",
      description: "Deep Cleaning",
      customer: { name: "Test Buyer", email: "buyer@example.test" },
    });
    expect(loggerMock.info).toHaveBeenCalledWith("payment.created", {
      orderId: "order_test_1",
      providerRef: "bill_test_123",
      amountMinor: 45000,
      currency: "MYR",
    });
  });

  it("persists providerRef as the webhook correlation key on success", async () => {
    await createOrderForProduct("deep-cleaning", BUYER);
    expect(dbMock.prisma.paymentRecord.create).toHaveBeenCalledWith({
      data: {
        orderId: "order_test_1",
        provider: "billplz",
        providerRef: "bill_test_123",
      },
      select: { providerRef: true },
    });
  });

  it("ignores a poisoned client-side amount — the DB price is authoritative", async () => {
    // A hostile caller smuggles price fields alongside the buyer form. The
    // function signature cannot even represent an amount; Zod strips the
    // extras, and every money value downstream must be the DB's 45000.
    const poisoned = {
      ...BUYER,
      amountMinor: 1,
      priceMinor: 1,
      amount: "0.01",
    } as BuyerInput;
    const result = await createOrderForProduct("deep-cleaning", poisoned);

    expect(result.ok).toBe(true);
    expect(dbMock.prisma.order.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ amountMinor: 45000 }) }),
    );
    expect(providerMock.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor: 45000 }),
    );
    // The poison value never reaches the gateway in any field.
    expect(JSON.stringify(providerMock.createPayment.mock.calls[0])).not.toContain('"0.01"');
  });
});

/* ------------------------------------------------------------------ */
/* Refusals — validation, availability, gate                           */
/* ------------------------------------------------------------------ */

describe("createOrderForProduct — refusals", () => {
  it("rejects invalid buyer input before touching the database", async () => {
    const result = await createOrderForProduct("deep-cleaning", {
      name: "",
      email: "not-an-email",
    });
    expect(result).toEqual({
      ok: false,
      error: "Please provide a valid name and email address.",
    });
    expect(dbMock.prisma.product.findFirst).not.toHaveBeenCalled();
    expect(dbMock.prisma.order.create).not.toHaveBeenCalled();
  });

  it("queries only published, payable products — showcase/unpublished are unfindable", async () => {
    dbMock.prisma.product.findFirst.mockResolvedValue(null);
    const result = await createOrderForProduct("showcase-item", BUYER);

    expect(result).toEqual({
      ok: false,
      error: "This item is not available for online payment.",
    });
    // The refusal is baked into the WHERE clause, not post-hoc filtering.
    expect(dbMock.prisma.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: "showcase-item", published: true, showcaseOnly: false },
      }),
    );
    expect(dbMock.prisma.order.create).not.toHaveBeenCalled();
    expect(providerMock.createPayment).not.toHaveBeenCalled();
  });

  it("re-checks the Pay Now gate server-side (flag off → refusal, no order)", async () => {
    configMock.storeConfig.features.payNow = false;
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({
      ok: false,
      error: "This item is not available for online payment.",
    });
    expect(dbMock.prisma.order.create).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* Failure handling — no orphaned PENDING, no leaks                    */
/* ------------------------------------------------------------------ */

describe("createOrderForProduct — gateway failure", () => {
  it("adapter throw → order flipped to FAILED via the status guard", async () => {
    providerMock.createPayment.mockRejectedValue(new PaymentGatewayError("billplz", 422));
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
    // Guarded flip: only a still-PENDING order is touched — a state the
    // webhook set meanwhile is never clobbered.
    expect(dbMock.prisma.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order_test_1", status: "PENDING" },
      data: { status: "FAILED" },
    });
    expect(dbMock.prisma.paymentRecord.create).not.toHaveBeenCalled();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.create_failed", {
      orderId: "order_test_1",
      errorName: "PaymentGatewayError",
      detail: "billplz API call failed with HTTP 422.",
    });
  });

  it("returns the user-safe generic error — no gateway detail in the result", async () => {
    providerMock.createPayment.mockRejectedValue(new PaymentGatewayError("billplz", 500));
    const result = await createOrderForProduct("deep-cleaning", BUYER);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(GENERIC_FAILURE);
      expect(result.error).not.toContain("500");
      expect(result.error).not.toContain("billplz");
    }
  });

  it("reduces an unexpected error to its name — no detail forwarded to logs", async () => {
    providerMock.createPayment.mockRejectedValue(new TypeError("secret-internal-detail"));
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
    expect(loggerMock.error).toHaveBeenCalledWith("payment.create_failed", {
      orderId: "order_test_1",
      errorName: "TypeError",
      detail: undefined,
    });
  });

  it("a thrown non-Error value is logged as 'unknown'", async () => {
    providerMock.createPayment.mockRejectedValue("raw string failure");
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
    expect(loggerMock.error).toHaveBeenCalledWith("payment.create_failed", {
      orderId: "order_test_1",
      errorName: "unknown",
      detail: undefined,
    });
  });

  it("a persistence failure AFTER bill creation still lands in the FAILED flip", async () => {
    dbMock.prisma.paymentRecord.create.mockRejectedValue(new Error("db down"));
    const result = await createOrderForProduct("deep-cleaning", BUYER);

    expect(result).toEqual({ ok: false, error: GENERIC_FAILURE });
    expect(dbMock.prisma.order.updateMany).toHaveBeenCalledWith({
      where: { id: "order_test_1", status: "PENDING" },
      data: { status: "FAILED" },
    });
  });
});

/* ------------------------------------------------------------------ */
/* buyerInputSchema                                                    */
/* ------------------------------------------------------------------ */

describe("buyerInputSchema", () => {
  it("trims and accepts a valid buyer", () => {
    const parsed = buyerInputSchema.parse({
      name: "  Test Buyer  ",
      email: "  buyer@example.test ",
    });
    expect(parsed).toEqual({ name: "Test Buyer", email: "buyer@example.test" });
  });

  it("rejects an overlong email (RFC cap 254)", () => {
    const email = `${"a".repeat(250)}@example.test`;
    expect(buyerInputSchema.safeParse({ name: "X", email }).success).toBe(false);
  });
});

/* ------------------------------------------------------------------ */
/* getPaymentStatusByProviderRef                                       */
/* ------------------------------------------------------------------ */

describe("getPaymentStatusByProviderRef", () => {
  it("returns the local record status", async () => {
    dbMock.prisma.paymentRecord.findUnique.mockResolvedValue({ status: "PAID" });
    await expect(getPaymentStatusByProviderRef("bill_test_123")).resolves.toBe("PAID");
    expect(dbMock.prisma.paymentRecord.findUnique).toHaveBeenCalledWith({
      where: { providerRef: "bill_test_123" },
      select: { status: true },
    });
  });

  it("returns null for an unknown reference", async () => {
    dbMock.prisma.paymentRecord.findUnique.mockResolvedValue(null);
    await expect(getPaymentStatusByProviderRef("bill_unknown")).resolves.toBeNull();
  });

  it("returns null (never throws) when the DB is unavailable, logging the lookup failure", async () => {
    dbMock.prisma.paymentRecord.findUnique.mockRejectedValue(new Error("connect ECONNREFUSED"));
    await expect(getPaymentStatusByProviderRef("bill_test_123")).resolves.toBeNull();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.return.lookup_failed", {
      providerRef: "bill_test_123",
      errorName: "Error",
    });
  });

  it("a thrown non-Error value during lookup is logged as 'unknown'", async () => {
    dbMock.prisma.paymentRecord.findUnique.mockRejectedValue("raw string failure");
    await expect(getPaymentStatusByProviderRef("bill_test_123")).resolves.toBeNull();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.return.lookup_failed", {
      providerRef: "bill_test_123",
      errorName: "unknown",
    });
  });
});
