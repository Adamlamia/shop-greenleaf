// @vitest-environment jsdom
// CORE — do not edit in forks.
// InquiryForm component tests (M4-R3). Deterministic: the server action is
// mocked at the module boundary; no real DB, no network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  submitInquiry: vi.fn(),
}));

vi.mock("@/app/[catalog]/inquiry-action", () => ({
  submitInquiry: mocks.submitInquiry,
}));

import { InquiryForm } from "../InquiryForm";

const user = userEvent.setup();

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("InquiryForm — rendering", () => {
  it("renders all fields: name, email, phone, message, and a submit button", () => {
    render(<InquiryForm />);
    expect(screen.getByLabelText(/name/i)).toBeTruthy();
    expect(screen.getByLabelText(/email/i)).toBeTruthy();
    expect(screen.getByLabelText(/phone/i)).toBeTruthy();
    expect(screen.getByLabelText(/message/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /send inquiry/i })).toBeTruthy();
  });

  it('phone label includes "(optional)" text', () => {
    render(<InquiryForm />);
    const phoneLabel = screen.getByLabelText(/phone/i);
    const labelEl = phoneLabel.closest("div")?.querySelector("label");
    expect(labelEl?.textContent).toContain("(optional)");
  });

  it('shows "Send inquiry" on the submit button when idle', () => {
    render(<InquiryForm />);
    expect(screen.getByRole("button", { name: /send inquiry/i })).toBeTruthy();
  });

  it("renders a hidden productSlug input when the prop is provided", () => {
    render(<InquiryForm productSlug="zzproduct" />);
    const input = document.querySelector('input[name="productSlug"]') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe("hidden");
    expect(input.value).toBe("zzproduct");
  });

  it("does not render a productSlug input when the prop is absent", () => {
    render(<InquiryForm />);
    const input = document.querySelector('input[name="productSlug"]');
    expect(input).toBeNull();
  });
});

describe("InquiryForm — submission states", () => {
  it("calls submitInquiry with FormData on submit", async () => {
    mocks.submitInquiry.mockResolvedValueOnce({ ok: true });
    render(<InquiryForm />);

    await user.type(screen.getByLabelText(/name/i), "Zzname");
    await user.type(screen.getByLabelText(/email/i), "zz@test.com");
    await user.type(screen.getByLabelText(/message/i), "Zzmessage");
    await user.click(screen.getByRole("button", { name: /send inquiry/i }));

    await waitFor(() => expect(mocks.submitInquiry).toHaveBeenCalledOnce());
    const arg = mocks.submitInquiry.mock.calls[0][0];
    expect(arg).toBeInstanceOf(FormData);
    expect(arg.get("name")).toBe("Zzname");
    expect(arg.get("email")).toBe("zz@test.com");
    expect(arg.get("message")).toBe("Zzmessage");
  });

  it('shows "Sending…" and disables the button during submission', async () => {
    // Never-resolving promise keeps the component in "submitting" state.
    mocks.submitInquiry.mockReturnValueOnce(new Promise(() => {}));
    render(<InquiryForm />);

    await user.type(screen.getByLabelText(/name/i), "Zzname");
    await user.type(screen.getByLabelText(/email/i), "zz@test.com");
    await user.type(screen.getByLabelText(/message/i), "Zzmessage");
    await user.click(screen.getByRole("button", { name: /send inquiry/i }));

    await waitFor(() => {
      const btn = screen.getByRole("button");
      expect(btn.textContent).toContain("Sending");
      expect(btn.hasAttribute("disabled")).toBe(true);
    });
  });

  it("shows success message after successful submission", async () => {
    mocks.submitInquiry.mockResolvedValueOnce({ ok: true });
    render(<InquiryForm />);

    await user.type(screen.getByLabelText(/name/i), "Zzname");
    await user.type(screen.getByLabelText(/email/i), "zz@test.com");
    await user.type(screen.getByLabelText(/message/i), "Zzmessage");
    await user.click(screen.getByRole("button", { name: /send inquiry/i }));

    await waitFor(() => {
      expect(screen.getByText(/inquiry sent/i)).toBeTruthy();
    });
  });

  it("shows error message after failed submission", async () => {
    mocks.submitInquiry.mockResolvedValueOnce({ ok: false, error: "Something went wrong" });
    render(<InquiryForm />);

    await user.type(screen.getByLabelText(/name/i), "Zzname");
    await user.type(screen.getByLabelText(/email/i), "zz@test.com");
    await user.type(screen.getByLabelText(/message/i), "Zzmessage");
    await user.click(screen.getByRole("button", { name: /send inquiry/i }));

    await waitFor(() => {
      expect(screen.getByText(/something went wrong/i)).toBeTruthy();
    });
  });
});
