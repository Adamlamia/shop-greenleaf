// CORE — do not edit in forks.
// Inquiry server action tests (M4-R3). Deterministic: Prisma and logger are
// mocked at the module boundary; no real DB, no network.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  inquiryCreate: vi.fn(),
  loggerInfo: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    inquiry: { create: mocks.inquiryCreate },
  },
}));

vi.mock("@/lib/log", () => ({
  logger: {
    info: mocks.loggerInfo,
    warn: vi.fn(),
    error: mocks.loggerError,
  },
}));

import { submitInquiry } from "../inquiry-action";

function makeFormData(overrides: Record<string, string> = {}): FormData {
  const fd = new FormData();
  const defaults: Record<string, string> = {
    name: "Zzname",
    email: "zz@example.com",
    phone: "",
    message: "Zzmessage body",
    productSlug: "",
  };
  const merged = { ...defaults, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (value !== undefined && value !== null) {
      fd.append(key, value);
    }
  }
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.inquiryCreate.mockResolvedValue({ id: "zz-inquiry-id" });
});

describe("submitInquiry — Zod validation", () => {
  it("returns { ok: true } for valid input with all required fields", async () => {
    const result = await submitInquiry(makeFormData());
    expect(result).toEqual({ ok: true });
  });

  it("returns { ok: false } with a user-safe error when name is missing", async () => {
    const result = await submitInquiry(makeFormData({ name: "" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeTruthy();
      expect(typeof result.error).toBe("string");
    }
  });

  it("returns { ok: false } when email is invalid", async () => {
    const result = await submitInquiry(makeFormData({ email: "not-an-email" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeTruthy();
    }
  });

  it("returns { ok: false } when message is empty", async () => {
    const result = await submitInquiry(makeFormData({ message: "" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeTruthy();
    }
  });

  it("returns { ok: false } when message exceeds 2000 characters", async () => {
    const longMessage = "a".repeat(2001);
    const result = await submitInquiry(makeFormData({ message: longMessage }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeTruthy();
    }
  });

  it("succeeds when phone is empty (optional field)", async () => {
    const result = await submitInquiry(makeFormData({ phone: "" }));
    expect(result.ok).toBe(true);
  });

  it("succeeds when phone is not provided at all (null coerced to undefined)", async () => {
    // When phone is absent from FormData, formData.get("phone") returns null.
    // The server action coerces null → undefined so the Zod optional schema accepts it.
    const fd = new FormData();
    fd.append("name", "Zzname");
    fd.append("email", "zz@example.com");
    fd.append("message", "Zzmessage");
    fd.append("productSlug", "");
    const result = await submitInquiry(fd);
    expect(result.ok).toBe(true);
  });

  it("succeeds when productSlug is not provided at all (null coerced to undefined)", async () => {
    const fd = new FormData();
    fd.append("name", "Zzname");
    fd.append("email", "zz@example.com");
    fd.append("message", "Zzmessage");
    // productSlug intentionally omitted
    const result = await submitInquiry(fd);
    expect(result.ok).toBe(true);
  });
});

describe("submitInquiry — Prisma write", () => {
  it("calls prisma.inquiry.create with the correct data on success", async () => {
    const result = await submitInquiry(
      makeFormData({ name: "Zzbuyer", email: "buyer@test.com", message: "Zz inquiry" }),
    );
    expect(result).toEqual({ ok: true });
    expect(mocks.inquiryCreate).toHaveBeenCalledOnce();
    expect(mocks.inquiryCreate).toHaveBeenCalledWith({
      data: {
        name: "Zzbuyer",
        email: "buyer@test.com",
        phone: null,
        message: "Zz inquiry",
      },
    });
  });

  it("returns { ok: false } with a user-safe error when prisma.inquiry.create rejects", async () => {
    mocks.inquiryCreate.mockRejectedValueOnce(new Error("DB connection lost"));
    const result = await submitInquiry(makeFormData());
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(
        "We could not send your inquiry. Please try again later.",
      );
    }
  });
});

describe("submitInquiry — structured logging", () => {
  it("logs inquiry.created on success with relevant context", async () => {
    await submitInquiry(
      makeFormData({ name: "Zzname", email: "zz@test.com", productSlug: "zzproduct" }),
    );
    expect(mocks.loggerInfo).toHaveBeenCalledOnce();
    expect(mocks.loggerInfo).toHaveBeenCalledWith("inquiry.created", {
      name: "Zzname",
      email: "zz@test.com",
      productSlug: "zzproduct",
    });
  });

  it("logs inquiry.create_failed on prisma error", async () => {
    mocks.inquiryCreate.mockRejectedValueOnce(new Error("zzfail"));
    await submitInquiry(makeFormData());
    expect(mocks.loggerError).toHaveBeenCalledOnce();
    expect(mocks.loggerError).toHaveBeenCalledWith("inquiry.create_failed", {
      errorName: "Error",
    });
  });
});
