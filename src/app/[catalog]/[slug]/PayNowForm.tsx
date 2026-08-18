// CORE — do not edit in forks.
// "Pay Now" buyer form (M3) — minimal client island: name + email, posts to
// the createOrderAction server action, which redirects to hosted checkout.
// Rendering is gated by the server component (isPayNowAvailable); this
// component owns only pending/error presentation. Themed via tokens only.
"use client";

import { useActionState } from "react";

import type { PayNowState } from "./actions";

const INITIAL_STATE: PayNowState = { error: null };

export function PayNowForm({
  action,
  priceLabel,
}: {
  /** createOrderAction pre-bound to the product slug by the server page. */
  action: (prev: PayNowState, formData: FormData) => Promise<PayNowState>;
  priceLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-2 rounded-brand border border-neutral-200 p-brand">
      <h2 className="text-lg font-semibold">Pay Now</h2>
      <label className="flex flex-col gap-1 text-sm text-neutral-600">
        Name
        <input
          name="name"
          type="text"
          required
          maxLength={255}
          autoComplete="name"
          className="rounded-brand border border-neutral-300 px-3 py-2 text-neutral-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-neutral-600">
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className="rounded-brand border border-neutral-300 px-3 py-2 text-neutral-900"
        />
      </label>
      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-brand bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-60"
      >
        {pending ? "Starting payment…" : `Pay ${priceLabel}`}
      </button>
      <p className="text-xs text-neutral-500">
        You will be redirected to our payment provider to complete the payment securely.
      </p>
    </form>
  );
}
