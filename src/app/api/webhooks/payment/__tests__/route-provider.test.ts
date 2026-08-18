// CORE — do not edit in forks.
// Webhook route tests for branches the real Billplz adapter can never emit
// (M3 test round, chain #7): a PENDING verification result and a stub
// provider throwing NotImplementedError. "@/lib/payments" is mocked at the
// module boundary with importOriginal so the route still sees the REAL error
// classes — only getPaymentProvider is swapped for a controllable stub.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dbMock = vi.hoisted(() => ({
  prisma: { $transaction: vi.fn() },
}));

const loggerMock = vi.hoisted(() => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}));

const providerMock = vi.hoisted(() => ({
  verifyWebhook: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: dbMock.prisma }));
vi.mock("@/lib/log", () => ({ logger: loggerMock }));
vi.mock("@/lib/payments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payments")>();
  return { ...actual, getPaymentProvider: () => providerMock };
});

import { POST } from "@/app/api/webhooks/payment/route";
import { NotImplementedError } from "@/lib/payments";

function request(): Request {
  return new Request("https://shop.example.test/api/webhooks/payment", {
    method: "POST",
    body: "irrelevant-for-a-stubbed-provider",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("webhook route with a stubbed provider", () => {
  it("a PENDING verification result is acknowledged without any DB work", async () => {
    providerMock.verifyWebhook.mockResolvedValue({
      providerRef: "bill_test_123",
      status: "PENDING",
      raw: {},
    });
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(dbMock.prisma.$transaction).not.toHaveBeenCalled();
    expect(loggerMock.info).toHaveBeenCalledWith("payment.webhook.ignored", {
      providerRef: "bill_test_123",
      reason: "non_terminal_status",
    });
  });

  it("a stub provider (NotImplementedError) → 501 with security headers", async () => {
    providerMock.verifyWebhook.mockRejectedValue(
      new NotImplementedError("hitpay provider is not implemented."),
    );
    const response = await POST(request());

    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({ error: "Not implemented." });
    expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(dbMock.prisma.$transaction).not.toHaveBeenCalled();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.webhook.rejected", {
      reason: "provider_stub",
    });
  });

  it("a thrown non-Error value is a malformed payload — 400, name 'unknown'", async () => {
    providerMock.verifyWebhook.mockRejectedValue("raw string failure");
    const response = await POST(request());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid payload." });
    expect(dbMock.prisma.$transaction).not.toHaveBeenCalled();
    expect(loggerMock.error).toHaveBeenCalledWith("payment.webhook.rejected", {
      reason: "malformed_payload",
      errorName: "unknown",
    });
  });
});
