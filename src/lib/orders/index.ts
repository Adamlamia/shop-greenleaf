// CORE — do not edit in forks.
// Order creation flow (M3) — the only server-side path from a buyer form to
// a hosted-checkout redirect. Money-path rules enforced here:
//   - buyer input is Zod-validated; the price is re-read from the DB — a
//     client-supplied amount is never trusted, never even representable
//   - Order (PENDING) snapshots the item + price before the gateway call
//   - providerRef (bill id) is persisted as a PENDING PaymentRecord so the
//     webhook can correlate callbacks (Billplz echoes no merchant reference)
//   - any failure marks the order FAILED and returns a user-safe error —
//     no orphaned half-state, no gateway/internal detail leaks
import { z } from "zod";

import { storeConfig } from "@/lib/config";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/log";
import {
  PaymentConfigError,
  PaymentGatewayError,
  getPaymentProvider,
  isPayNowAvailable,
} from "@/lib/payments";

/** Buyer-facing form fields — everything else is derived server-side. */
export const buyerInputSchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: z.string().trim().email().max(254),
});
export type BuyerInput = z.infer<typeof buyerInputSchema>;

export type CreateOrderResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; error: string };

// User-safe messages only — typed detail goes to the structured log.
const GENERIC_FAILURE = "We could not start the payment. Please try again later.";

export async function createOrderForProduct(
  productSlug: string,
  buyer: BuyerInput,
): Promise<CreateOrderResult> {
  const parsed = buyerInputSchema.safeParse(buyer);
  if (!parsed.success) {
    return { ok: false, error: "Please provide a valid name and email address." };
  }

  // Authoritative price re-read: published, payable item only.
  const product = await prisma.product.findFirst({
    where: { slug: productSlug, published: true, showcaseOnly: false },
    select: { id: true, name: true, slug: true, priceMinor: true, showcaseOnly: true },
  });
  // Server-side gate re-check — actions are directly invokable, so the flag
  // and config must hold here too, not only where the form renders.
  if (!product || !isPayNowAvailable(product)) {
    return { ok: false, error: "This item is not available for online payment." };
  }

  const order = await prisma.order.create({
    data: {
      // Price snapshot: the catalog can change later; the order cannot.
      items: [
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceMinor: product.priceMinor,
          quantity: 1,
        },
      ],
      amountMinor: product.priceMinor,
      currency: storeConfig.identity.currency,
      customerName: parsed.data.name,
      customerEmail: parsed.data.email,
    },
    select: { id: true, amountMinor: true, currency: true },
  });

  try {
    const { redirectUrl, providerRef } = await getPaymentProvider().createPayment({
      orderId: order.id,
      // The DB Int, verbatim — minor units end-to-end, no arithmetic.
      amountMinor: order.amountMinor,
      currency: order.currency,
      description: product.name,
      customer: { name: parsed.data.name, email: parsed.data.email },
    });
    // The bill exists at the gateway from this point; persisting providerRef
    // is what lets the webhook find this order. Failure below still lands in
    // the catch → order FAILED + providerRef logged for reconciliation.
    await prisma.paymentRecord.create({
      data: {
        orderId: order.id,
        provider: storeConfig.payment.provider,
        providerRef,
      },
      select: { providerRef: true },
    });
    logger.info("payment.created", {
      orderId: order.id,
      providerRef,
      amountMinor: order.amountMinor,
      currency: order.currency,
    });
    return { ok: true, redirectUrl };
  } catch (error) {
    // Guarded: never clobber a state the webhook may have set meanwhile.
    await prisma.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "FAILED" },
    });
    logger.error("payment.create_failed", {
      orderId: order.id,
      errorName: error instanceof Error ? error.name : "unknown",
      // Config/gateway errors carry actionable, secret-free messages by
      // construction; anything else is reduced to its name above.
      detail:
        error instanceof PaymentConfigError || error instanceof PaymentGatewayError
          ? error.message
          : undefined,
    });
    return { ok: false, error: GENERIC_FAILURE };
  }
}

/** Local payment status for the redirect return page. The webhook is the
 *  source of truth — this only reads what it has (or hasn't) confirmed.
 *  null = unknown reference or DB unavailable; callers render a neutral
 *  "processing" state, never an inferred success. */
export async function getPaymentStatusByProviderRef(
  providerRef: string,
): Promise<"PAID" | "FAILED" | "PENDING" | null> {
  try {
    const record = await prisma.paymentRecord.findUnique({
      where: { providerRef },
      select: { status: true },
    });
    return record?.status ?? null;
  } catch (error) {
    logger.error("payment.return.lookup_failed", {
      providerRef,
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return null;
  }
}
