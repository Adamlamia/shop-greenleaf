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
  /** Local order id when the provider echoes it. Billplz callbacks do NOT
   *  echo merchant references (verified against the v3 docs, M3), so
   *  correlation happens via the unique providerRef instead. */
  orderId: z.string().min(1).optional(),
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
  /** Creates a payment at the gateway; returns the hosted-page URL plus the
   *  provider-side reference (bill id / payment request id) — the order flow
   *  persists that reference so webhooks can correlate (M3: Billplz callbacks
   *  echo no merchant reference, so providerRef is the only join key). */
  createPayment(order: OrderInput): Promise<{ redirectUrl: string; providerRef: string }>;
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

/** Missing payment config/secrets, surfaced at first payment use — never at
 *  build time. The message is actionable (names the exact missing keys) and
 *  is for server logs only; callers show users a generic failure. */
export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentConfigError";
  }
}

/** Webhook/redirect signature verification failed. Deliberately detail-free:
 *  routes translate this to a generic 401 without leaking why. */
export class WebhookVerificationError extends Error {
  constructor(message = "Webhook signature verification failed.") {
    super(message);
    this.name = "WebhookVerificationError";
  }
}

/** Gateway API call failed. Carries the HTTP status only — never the request
 *  body, auth material, or raw gateway response. */
export class PaymentGatewayError extends Error {
  readonly status: number;
  constructor(provider: string, status: number) {
    super(`${provider} API call failed with HTTP ${status}.`);
    this.name = "PaymentGatewayError";
    this.status = status;
  }
}
