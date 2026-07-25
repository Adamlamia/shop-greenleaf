// CORE — do not edit in forks.
// HitPay adapter stub — implemented in M3 (blueprint §4.3).
// Secrets (HITPAY_API_KEY, HITPAY_WEBHOOK_SALT) come from env only.
import {
  NotImplementedError,
  type OrderInput,
  type PaymentProvider,
  type PaymentResult,
} from "../types";

export class HitpayProvider implements PaymentProvider {
  async createPayment(order: OrderInput): Promise<{ redirectUrl: string }> {
    // TODO(M3): create a HitPay payment request via API (env: HITPAY_API_KEY)
    // and return the hosted checkout url as redirectUrl.
    void order;
    throw new NotImplementedError("HitpayProvider.createPayment");
  }

  async verifyWebhook(request: Request): Promise<PaymentResult> {
    // TODO(M3): verify the HMAC signature (env: HITPAY_WEBHOOK_SALT) and
    // normalize the webhook payload into PaymentResult.
    void request;
    throw new NotImplementedError("HitpayProvider.verifyWebhook");
  }
}
