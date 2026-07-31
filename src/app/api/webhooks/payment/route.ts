// CORE — do not edit in forks.
// Payment webhook endpoint (M3) — provider-routed core code (blueprint §4.3).
// Order of operations is security-ordered and non-negotiable:
//   1. signature verification (adapter) — invalid → 401, generic body
//   2. idempotency + state transition in ONE Prisma transaction, guarded by
//      the DB itself (unique providerRef + status-conditional updateMany),
//      never an in-memory flag — replays are 200 no-ops (blueprint §9)
//   3. audit trail: verified payload persisted on the PaymentRecord row,
//      transition logged as structured JSON (no PII, no secrets)
// Billplz retries non-200 responses, so every handled outcome answers 200
// promptly; only unverifiable or unprocessable requests are rejected.
import { NextResponse } from "next/server";

import { Prisma, type PaymentStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { logger } from "@/lib/log";
import {
  NotImplementedError,
  PaymentConfigError,
  WebhookVerificationError,
  getPaymentProvider,
  type PaymentResult,
} from "@/lib/payments";

// Hardening headers on every response path, matching the M2 API-route
// pattern: an error response is still an attacker-facing response.
const SECURITY_HEADERS = {
  "Content-Security-Policy": "default-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store",
} as const;

function respond(body: Record<string, string | boolean>, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: SECURITY_HEADERS });
}

type TransitionOutcome =
  | { kind: "unknown" }
  | { kind: "replay"; orderId: string }
  | { kind: "transitioned"; orderId: string; from: PaymentStatus; to: PaymentStatus };

export async function POST(request: Request): Promise<NextResponse> {
  const provider = getPaymentProvider();

  // 1. Signature verification — never trust an unverified payload.
  let result: PaymentResult;
  try {
    result = await provider.verifyWebhook(request);
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      logger.warn("payment.webhook.rejected", { reason: "invalid_signature" });
      return respond({ error: "Invalid signature." }, 401);
    }
    if (error instanceof PaymentConfigError) {
      // Actionable detail goes to server logs only; the caller learns nothing.
      logger.error("payment.webhook.rejected", { reason: "config", detail: error.message });
      return respond({ error: "Webhook processing failed." }, 500);
    }
    if (error instanceof NotImplementedError) {
      logger.error("payment.webhook.rejected", { reason: "provider_stub" });
      return respond({ error: "Not implemented." }, 501);
    }
    // Signature checked out but the payload didn't parse — malformed input.
    logger.error("payment.webhook.rejected", {
      reason: "malformed_payload",
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return respond({ error: "Invalid payload." }, 400);
  }

  // Billplz maps paid=true → PAID, paid=false → FAILED; PENDING is not a
  // webhook-transition target — acknowledge and wait for a terminal event.
  if (result.status === "PENDING") {
    logger.info("payment.webhook.ignored", {
      providerRef: result.providerRef,
      reason: "non_terminal_status",
    });
    return respond({ received: true }, 200);
  }
  const to: PaymentStatus = result.status;

  // 2 + 3. Idempotent transition + audit payload in one transaction. The
  // guards live in the WHERE clauses, so the database — not process memory —
  // decides whether this event has already been applied:
  //   PENDING → PAID | FAILED   (normal confirmation)
  //   FAILED  → PAID            (Billplz bills stay payable after a failed
  //                              attempt; money collected must be recorded)
  //   PAID    → (nothing)       (terminal — replays and late FAILED are no-ops)
  const allowedFrom: PaymentStatus[] = to === "PAID" ? ["PENDING", "FAILED"] : ["PENDING"];
  const outcome = await prisma.$transaction(async (tx): Promise<TransitionOutcome> => {
    // providerRef is @unique — the one join key between callback and order.
    const record = await tx.paymentRecord.findUnique({
      where: { providerRef: result.providerRef },
      select: { orderId: true, status: true },
    });
    if (!record) return { kind: "unknown" };

    const updated = await tx.paymentRecord.updateMany({
      where: { providerRef: result.providerRef, status: { in: allowedFrom } },
      data: {
        status: to,
        // Verified payload retained for manual reconciliation (audit trail).
        rawPayload: result.raw as Prisma.InputJsonValue,
      },
    });
    // Zero rows updated = the record was already in a state this event may
    // not leave (e.g. replayed callback) — a concurrent duplicate loses the
    // race here and becomes a no-op, proven by the row's own status.
    if (updated.count === 0) return { kind: "replay", orderId: record.orderId };

    await tx.order.updateMany({
      // A PAID order is never downgraded; FAILED only ever lands on PENDING.
      where: { id: record.orderId, status: to === "PAID" ? { not: "PAID" } : "PENDING" },
      data: { status: to },
    });
    return { kind: "transitioned", orderId: record.orderId, from: record.status, to };
  });

  switch (outcome.kind) {
    case "unknown":
      // Verified signature but no matching record — a bill not created by
      // this shop (e.g. dashboard-issued). Acknowledge to stop retries;
      // leave a trail for reconciliation.
      logger.warn("payment.webhook.ignored", {
        providerRef: result.providerRef,
        reason: "unknown_provider_ref",
      });
      return respond({ received: true }, 200);
    case "replay":
      logger.info("payment.webhook.replayed", {
        providerRef: result.providerRef,
        orderId: outcome.orderId,
      });
      return respond({ received: true }, 200);
    case "transitioned":
      logger.info("payment.webhook.accepted", {
        providerRef: result.providerRef,
        orderId: outcome.orderId,
        from: outcome.from,
        to: outcome.to,
      });
      logger.info("order.status_changed", { orderId: outcome.orderId, status: outcome.to });
      return respond({ received: true }, 200);
  }
}
