// CORE — do not edit in forks.
// Provider factory — resolves the PaymentProvider adapter from validated
// store config. Switching Billplz ↔ HitPay is a config-only change
// (blueprint G4); the discriminated union makes this switch exhaustive.
import { storeConfig } from "../config/loader";

import { BillplzProvider } from "./billplz";
import { HitpayProvider } from "./hitpay";
import type { PaymentProvider } from "./types";

export function getPaymentProvider(): PaymentProvider {
  const payment = storeConfig.payment;
  switch (payment.provider) {
    case "billplz":
      return new BillplzProvider();
    case "hitpay":
      return new HitpayProvider();
    default: {
      // Exhaustiveness guard — unreachable while the union stays in sync.
      const _exhaustive: never = payment;
      throw new Error(`Unknown payment provider: ${JSON.stringify(_exhaustive)}`);
    }
  }
}
