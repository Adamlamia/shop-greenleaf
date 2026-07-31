// CORE — do not edit in forks.
// Server action for the "Pay Now" buyer form (M3). Thin boundary: extract
// the two form fields, delegate to the order flow (which re-validates the
// gate, the input, and the DB price), then redirect to hosted checkout.
"use server";

import { redirect } from "next/navigation";

import { createOrderForProduct } from "@/lib/orders";

export type PayNowState = { error: string | null };

export async function createOrderAction(
  productSlug: string,
  _prev: PayNowState,
  formData: FormData,
): Promise<PayNowState> {
  const result = await createOrderForProduct(productSlug, {
    // Zod owns validation downstream; String() only normalizes the
    // FormDataEntryValue type (files become invalid strings and fail there).
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
  });
  if (!result.ok) return { error: result.error };
  // Off to the hosted checkout page. redirect() throws — keep it outside
  // any try/catch so the control-flow signal is never swallowed.
  redirect(result.redirectUrl);
}
