// CORE — do not edit in forks.
// Payment return page (M3) — the redirect leg of the Billplz flow. The
// browser lands here with `billplz[...]` query params; the X Signature
// redirect variant is verified before the params influence anything.
// Status is then rendered FROM THE LOCAL DB: the webhook is the source of
// truth, so a paid redirect with an unconfirmed order shows "processing",
// never "paid". Errors are neutral by design — no signature/config detail.
import type { Metadata } from "next";
import Link from "next/link";

import { storeConfig } from "@/lib/config";
import { logger } from "@/lib/log";
import { getPaymentStatusByProviderRef } from "@/lib/orders";
import { PaymentConfigError } from "@/lib/payments";
import { verifyBillplzRedirect } from "@/lib/payments/billplz";

export const metadata: Metadata = { title: "Payment status" };

type ReturnView = {
  heading: string;
  body: string;
};

const VIEWS = {
  paid: {
    heading: "Payment received",
    body: "Thank you — your payment has been confirmed. A record of your order has been saved.",
  },
  failed: {
    heading: "Payment not completed",
    body: "The payment was not completed. You have not been charged a confirmed amount — please try again.",
  },
  processing: {
    heading: "Payment processing",
    body: "We are confirming your payment with the gateway. This page reflects the confirmed status — check back shortly.",
  },
  invalid: {
    heading: "Unable to verify this link",
    body: "This payment return link could not be verified. If you completed a payment, it is still being processed safely.",
  },
} satisfies Record<string, ReturnView>;

function resolveView(status: "PAID" | "FAILED" | "PENDING" | null): ReturnView {
  if (status === "PAID") return VIEWS.paid;
  if (status === "FAILED") return VIEWS.failed;
  // PENDING or unknown/DB-down: the webhook hasn't confirmed anything yet.
  return VIEWS.processing;
}

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  // Flatten to single string values — repeated params are not part of the
  // Billplz redirect contract and are dropped rather than guessed at.
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") flat[key] = value;
  }

  let view: ReturnView;
  if (storeConfig.payment.provider !== "billplz") {
    // Only the Billplz redirect leg exists in v1 (HitPay deferred post-v1).
    view = VIEWS.invalid;
  } else {
    try {
      const verified = verifyBillplzRedirect(flat);
      if (!verified) {
        logger.warn("payment.return.rejected", { reason: "invalid_signature" });
        view = VIEWS.invalid;
      } else {
        view = resolveView(await getPaymentStatusByProviderRef(verified.billId));
      }
    } catch (error) {
      // Missing X Signature key etc. — log the actionable detail, render
      // neutral: unverified params must not drive any status claim.
      if (!(error instanceof PaymentConfigError)) throw error;
      logger.error("payment.return.rejected", { reason: "config", detail: error.message });
      view = VIEWS.invalid;
    }
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-brand p-brand">
      <h1 className="text-3xl font-bold">{view.heading}</h1>
      <p className="max-w-prose text-neutral-600">{view.body}</p>
      <Link
        href={`/${storeConfig.showcase.catalogRouteLabel}`}
        className="text-sm text-primary hover:underline"
      >
        ← Back to {storeConfig.showcase.catalogRouteLabel}
      </Link>
    </main>
  );
}
