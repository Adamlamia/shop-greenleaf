// CORE — do not edit in forks.
// Billplz adapter stub — implemented in M3 (blueprint §4.3).
// Secrets (BILLPLZ_API_KEY, BILLPLZ_X_SIGNATURE_KEY) come from env only.
import {
  NotImplementedError,
  type OrderInput,
  type PaymentProvider,
  type PaymentResult,
} from "../types";

export class BillplzProvider implements PaymentProvider {
  async createPayment(order: OrderInput): Promise<{ redirectUrl: string }> {
    // TODO(M3): create a Billplz bill via API (env: BILLPLZ_API_KEY,
    // config: payment.collectionId) and return bill.url as redirectUrl.
    void order;
    throw new NotImplementedError("BillplzProvider.createPayment");
  }

  async verifyWebhook(request: Request): Promise<PaymentResult> {
    // TODO(M3): verify X-Signature (env: BILLPLZ_X_SIGNATURE_KEY) and
    // normalize the callback payload into PaymentResult.
    void request;
    throw new NotImplementedError("BillplzProvider.verifyWebhook");
  }
}
