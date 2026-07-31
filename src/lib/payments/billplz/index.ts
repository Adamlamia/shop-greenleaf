// CORE — do not edit in forks.
// Billplz adapter (M3) — implements the PaymentProvider contract against the
// official Billplz v3 API (verified 2026-07: Create a Bill, X Signature
// Callback URL, X Signature Redirect URL, Sandbox mode).
//   create bill (POST /api/v3/bills, HTTP Basic auth: API key as username,
//   empty password) → redirect customer to bill.url → X Signature-verified
//   callback confirms → webhook route owns order state.
// Secrets (BILLPLZ_API_KEY, BILLPLZ_X_SIGNATURE_KEY) come from env only and
// are resolved at first payment use — never at build/module-load time.
import { z } from "zod";

import { storeConfig } from "@/lib/config";

import {
  PaymentConfigError,
  PaymentGatewayError,
  WebhookVerificationError,
  orderInputSchema,
  type OrderInput,
  type PaymentProvider,
  type PaymentResult,
} from "../types";

import { computeXSignature, signatureMatches } from "./signature";

/* ------------------------------------------------------------------ */
/* Runtime config — lazy, typed, actionable                            */
/* ------------------------------------------------------------------ */

// Billplz only settles Malaysian Ringgit (v3 docs: "Billplz API only accepts
// MYR"); anything else is a fork misconfiguration, not a runtime surprise.
const BILLPLZ_CURRENCY = "MYR";

function missingConfigError(missing: string[]): PaymentConfigError {
  return new PaymentConfigError(
    `Billplz payment is not configured — missing: ${missing.join(", ")}. ` +
      "Set the BILLPLZ_* secrets and APP_URL in .env (see .env.example) and " +
      '"payment.collectionId" / "payment.sandbox" in store.config.ts.',
  );
}

/** Non-secret config + API base. Throws PaymentConfigError when incomplete. */
function resolveBillDefaults(): { collectionId: string; apiBase: string; appUrl: string } {
  const payment = storeConfig.payment;
  const missing: string[] = [];
  const collectionId =
    payment.provider === "billplz" ? payment.collectionId : undefined;
  const sandbox = payment.provider === "billplz" ? payment.sandbox : undefined;
  const appUrl = process.env.APP_URL;
  if (payment.provider !== "billplz") missing.push('store.config.ts payment.provider ("billplz")');
  if (!collectionId) missing.push("store.config.ts payment.collectionId");
  if (sandbox === undefined) missing.push("store.config.ts payment.sandbox");
  if (!appUrl) missing.push("APP_URL");
  if (missing.length > 0 || !collectionId || !appUrl) throw missingConfigError(missing);
  return {
    collectionId,
    apiBase: sandbox ? "https://www.billplz-sandbox.com/api" : "https://www.billplz.com/api",
    appUrl: appUrl.replace(/\/$/, ""),
  };
}

function resolveApiKey(): string {
  const apiKey = process.env.BILLPLZ_API_KEY;
  if (!apiKey) throw missingConfigError(["BILLPLZ_API_KEY"]);
  return apiKey;
}

function resolveXSignatureKey(): string {
  const key = process.env.BILLPLZ_X_SIGNATURE_KEY;
  if (!key) throw missingConfigError(["BILLPLZ_X_SIGNATURE_KEY"]);
  return key;
}

/* ------------------------------------------------------------------ */
/* Payload schemas — every external body is validated before use       */
/* ------------------------------------------------------------------ */

/** Create-a-Bill response (v3 docs) — only the fields the flow consumes. */
const billResponseSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
});

/** X Signature callback fields the domain mapping needs; the signature is
 *  computed over ALL posted fields, so unknown extras stay covered. */
const callbackSchema = z.object({
  id: z.string().min(1),
  paid: z.enum(["true", "false"]),
  state: z.string().min(1), // due | paid | deleted (per v3 docs)
});

/* ------------------------------------------------------------------ */
/* Adapter                                                             */
/* ------------------------------------------------------------------ */

export class BillplzProvider implements PaymentProvider {
  async createPayment(order: OrderInput): Promise<{ redirectUrl: string; providerRef: string }> {
    const input = orderInputSchema.parse(order);
    if (input.currency !== BILLPLZ_CURRENCY) {
      throw new PaymentConfigError(
        `Billplz only supports ${BILLPLZ_CURRENCY}; store currency is "${input.currency}". ` +
          "Fix identity.currency in store.config.ts or select another provider.",
      );
    }
    const { collectionId, apiBase, appUrl } = resolveBillDefaults();
    const apiKey = resolveApiKey();

    const body = new URLSearchParams({
      collection_id: collectionId,
      email: input.customer.email,
      name: input.customer.name,
      // Minor units (sen) end-to-end: the DB Int is stringified verbatim —
      // no arithmetic, no float ever touches an amount.
      amount: String(input.amountMinor),
      callback_url: `${appUrl}/api/webhooks/payment`,
      redirect_url: `${appUrl}/payment/return`,
      description: input.description.slice(0, 200), // Billplz cap: 200 chars
      // Dashboard-visible reconciliation aid; callbacks do NOT echo it.
      reference_1_label: "Order ID",
      reference_1: input.orderId,
    });

    const response = await fetch(`${apiBase}/v3/bills`, {
      method: "POST",
      headers: {
        // HTTP Basic auth — API key as username, empty password (v3 docs).
        Authorization: `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!response.ok) {
      // Status only — never the request body, auth header, or raw response.
      throw new PaymentGatewayError("billplz", response.status);
    }

    const bill = billResponseSchema.parse(await response.json());
    return { redirectUrl: bill.url, providerRef: bill.id };
  }

  async verifyWebhook(request: Request): Promise<PaymentResult> {
    const xSignatureKey = resolveXSignatureKey();

    // Billplz callbacks are form-encoded POSTs (v3 docs).
    const params = new URLSearchParams(await request.text());
    const fields: Record<string, string> = {};
    for (const [key, value] of params) {
      if (key !== "x_signature") fields[key] = value;
    }
    const provided = params.get("x_signature");
    if (!provided || Object.keys(fields).length === 0) {
      throw new WebhookVerificationError();
    }
    const expected = computeXSignature(fields, xSignatureKey);
    if (!signatureMatches(expected, provided)) {
      throw new WebhookVerificationError();
    }

    // Only after authenticity is proven does the payload get interpreted.
    const callback = callbackSchema.parse(fields);
    return {
      providerRef: callback.id,
      // paid=false callbacks map to FAILED explicitly; the webhook route's
      // guarded transitions keep a later paid=true retry able to succeed.
      status: callback.paid === "true" ? "PAID" : "FAILED",
      // Verified fields (x_signature excluded) — the audit-trail payload.
      raw: fields,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Redirect leg (X Signature Redirect URL)                             */
/* ------------------------------------------------------------------ */

/** Verifies the `billplz[...]` redirect query params and returns the bill id,
 *  or null when the signature is missing/invalid. The caller must still read
 *  payment truth from the local DB — the webhook is the source of truth. */
export function verifyBillplzRedirect(params: Record<string, string>): { billId: string } | null {
  const xSignatureKey = resolveXSignatureKey();
  const fields: Record<string, string> = {};
  let provided: string | undefined;
  for (const [key, value] of Object.entries(params)) {
    if (!key.startsWith("billplz[")) continue;
    if (key === "billplz[x_signature]") provided = value;
    else fields[key] = value;
  }
  const billId = fields["billplz[id]"];
  if (!provided || !billId) return null;
  return signatureMatches(computeXSignature(fields, xSignatureKey), provided)
    ? { billId }
    : null;
}
