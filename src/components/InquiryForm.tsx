// CORE — do not edit in forks.
// Inquiry form (M4 Integrations) — "Request quote" / contact submission.
// Gated by features.inquiryForm. Writes to Prisma Inquiry model.
// R1: presentational stub — R2 wires the server action.
"use client";

import { useState, type FormEvent } from "react";

export interface InquiryFormProps {
  productSlug?: string;
  productName?: string;
}

export function InquiryForm({ productSlug, productName }: InquiryFormProps) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // R2: replace with server action call
    setStatus("submitting");
    void productSlug;
    void productName;
    // Placeholder — R2 implements the actual submission
    setStatus("idle");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="inquiry-form">
      <div>
        <label htmlFor="inquiry-name" className="block text-sm font-medium">
          Name
        </label>
        <input
          id="inquiry-name"
          name="name"
          type="text"
          required
          className="mt-1 w-full rounded border p-2"
        />
      </div>
      <div>
        <label htmlFor="inquiry-email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="inquiry-email"
          name="email"
          type="email"
          required
          className="mt-1 w-full rounded border p-2"
        />
      </div>
      <div>
        <label htmlFor="inquiry-phone" className="block text-sm font-medium">
          Phone <span className="text-xs opacity-60">(optional)</span>
        </label>
        <input
          id="inquiry-phone"
          name="phone"
          type="tel"
          className="mt-1 w-full rounded border p-2"
        />
      </div>
      <div>
        <label htmlFor="inquiry-message" className="block text-sm font-medium">
          Message
        </label>
        <textarea
          id="inquiry-message"
          name="message"
          required
          rows={4}
          className="mt-1 w-full rounded border p-2"
        />
      </div>
      <button
        type="submit"
        disabled={status === "submitting"}
        className="rounded bg-[var(--color-primary)] px-6 py-2 text-[var(--color-primary-foreground)] disabled:opacity-50"
      >
        {status === "submitting" ? "Sending…" : "Send inquiry"}
      </button>
      {status === "success" && (
        <p className="text-sm text-green-600">Inquiry sent — we'll be in touch.</p>
      )}
      {status === "error" && (
        <p className="text-sm text-red-600">Something went wrong. Please try again.</p>
      )}
    </form>
  );
}
