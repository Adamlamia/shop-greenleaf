// CORE — do not edit in forks.
// Inquiry form (M4 Integrations) — "Request quote" / contact submission.
// Gated by features.inquiryForm. Writes to Prisma Inquiry model.
"use client";

import { useState, type FormEvent } from "react";
import { submitInquiry } from "@/app/[catalog]/inquiry-action";

export interface InquiryFormProps {
  productSlug?: string;
  productName?: string;
}

export function InquiryForm({ productSlug, productName }: InquiryFormProps) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const result = await submitInquiry(formData);
    if (result.ok) {
      setStatus("success");
      form.reset();
    } else {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="inquiry-form">
      {productSlug && <input type="hidden" name="productSlug" value={productSlug} />}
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
