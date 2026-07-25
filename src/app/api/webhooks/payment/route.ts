// CORE — do not edit in forks.
// Payment webhook endpoint — provider-routed core code (blueprint §4.3).
// The configured adapter verifies authenticity; this route owns order/
// payment-record state transitions. Skeleton only — logic lands in M3.
import { NextResponse } from "next/server";

import { getPaymentProvider } from "@/lib/payments";

export async function POST(request: Request): Promise<NextResponse> {
  const provider = getPaymentProvider();

  // TODO(M3): signature verification — delegate to provider.verifyWebhook();
  // reject with 401 on invalid signature. Never trust an unverified payload.

  // TODO(M3): idempotency — look up PaymentRecord by providerRef and skip
  // already-processed events so replayed webhooks cannot double-transition
  // an order (blueprint §9: idempotent webhook handlers).

  // TODO(M3): state transition — update Order.status and append a
  // PaymentRecord row inside a single transaction via @/lib/db.

  // TODO(M3): audit logging — record verified payload, provider ref, and
  // resulting transition for manual reconciliation.

  void provider;
  void request;

  // Stub response — 501 with a generic body; no internals exposed to callers.
  return NextResponse.json({ error: "Not implemented." }, { status: 501 });
}
