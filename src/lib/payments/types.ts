// CORE — do not edit in forks.
// PaymentProvider contract and DTOs (blueprint §4.3). Both Billplz and
// HitPay follow the same lifecycle:
//   create payment → redirect to hosted page → webhook confirms → update order.
// Adapters implement this interface; core code depends only on the contract.
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* DTOs — validated at the boundary                                    */
/* ------------------------------------------------------------------ */

/** Input for creating a payment against the selected gateway. */
export const orderInputSchema = z.object({
  orderId: z.string().min(1),
  /** Amount in the smallest currency unit (e.g. sen for MYR). */
  amountMinor: z.number().int().positive(),
  /** ISO 4217 code — must match store config currency. */
  currency: z.string().length(3),
  description: z.string().min(1),
  customer: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional(),
  }),
});
export type OrderInput = z.infer<typeof orderInputSchema>;

/** Normalized outcome of a verified provider webhook. */
export const paymentResultSchema = z.object({
  orderId: z.string().min(1),
  /** Provider-side reference (bill id / payment request id). */
  providerRef: z.string().min(1),
  status: z.enum(["PAID", "FAILED", "PENDING"]),
  /** Raw provider payload retained for the audit trail (M3). */
  raw: z.unknown(),
});
export type PaymentResult = z.infer<typeof paymentResultSchema>;

/* ------------------------------------------------------------------ */
/* Contract                                                            */
/* ------------------------------------------------------------------ */

export interface PaymentProvider {
  /** Creates a payment at the gateway and returns the hosted-page URL. */
  createPayment(order: OrderInput): Promise<{ redirectUrl: string }>;
  /** Verifies webhook authenticity and normalizes the payload. */
  verifyWebhook(request: Request): Promise<PaymentResult>;
}

/** Thrown by adapter stubs until they are implemented in M3. */
export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`${what} is not implemented yet (scheduled for M3).`);
    this.name = "NotImplementedError";
  }
}
