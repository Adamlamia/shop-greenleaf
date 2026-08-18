// CORE — do not edit in forks.
// HitPay adapter stub — deferred at M3: the first shop ships on Billplz
// (blueprint §8); HitPay stays config-selectable and throws until built.
// Secrets (HITPAY_API_KEY, HITPAY_WEBHOOK_SALT) come from env only.
import {
  NotImplementedError,
  type OrderInput,
  type PaymentProvider,
  type PaymentResult,
} from "../types";

export class HitpayProvider implements PaymentProvider {
  async createPayment(order: OrderInput): Promise<{ redirectUrl: string; providerRef: string }> {
    // TODO(post-v1): create a HitPay payment request via API (env:
    // HITPAY_API_KEY) and return the hosted checkout url as redirectUrl.
    // Deferred at M3 — first shop chose Billplz (blueprint §8).
    void order;
    throw new NotImplementedError("HitpayProvider.createPayment");
  }

  async verifyWebhook(request: Request): Promise<PaymentResult> {
    // TODO(post-v1): verify the HMAC signature (env: HITPAY_WEBHOOK_SALT) and
    // normalize the webhook payload into PaymentResult.
    // Deferred at M3 — first shop chose Billplz (blueprint §8).
    void request;
    throw new NotImplementedError("HitpayProvider.verifyWebhook");
  }
}
