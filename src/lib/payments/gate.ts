// CORE — do not edit in forks.
// "Pay Now" availability gate (M3). One predicate shared by the UI (whether
// the buyer form renders) and the server entry point (defense in depth —
// server actions are directly invokable), so both always agree.
import { storeConfig } from "@/lib/config";

/** True when the payment config is complete enough to take a payment.
 *  Secrets are deliberately NOT checked here — env problems surface at first
 *  payment use as a typed PaymentConfigError, never as hidden UI. */
export function isPaymentConfigured(): boolean {
  const payment = storeConfig.payment;
  switch (payment.provider) {
    case "billplz":
      return Boolean(payment.collectionId) && payment.sandbox !== undefined;
    case "hitpay":
      // Stub adapter (deferred post-v1) — selectable, but it cannot take
      // payments, so no payment UI may render for it.
      return false;
    default:
      return false;
  }
}

/** Full gate: explicit feature opt-in + payable item + complete config. */
export function isPayNowAvailable(product: { showcaseOnly: boolean }): boolean {
  return storeConfig.features.payNow === true && !product.showcaseOnly && isPaymentConfigured();
}
