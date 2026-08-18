// CORE — do not edit in forks.
// Inquiry server action (M4 Integrations) — validates buyer input with Zod,
// writes to Prisma Inquiry model. User-safe errors only; structured log for
// the full detail.
"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/log";

const inquiryInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().trim().email("Valid email is required").max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  message: z.string().trim().min(1, "Message is required").max(2000),
  productSlug: z.string().trim().optional(),
});

export type InquiryResult =
  | { ok: true }
  | { ok: false; error: string };

export async function submitInquiry(formData: FormData): Promise<InquiryResult> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? undefined, // coerce null → undefined
    message: formData.get("message"),
    productSlug: formData.get("productSlug") ?? undefined, // coerce null → undefined
  };

  const parsed = inquiryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Please fill in all required fields correctly." };
  }

  try {
    await prisma.inquiry.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        message: parsed.data.message,
      },
    });
    logger.info("inquiry.created", {
      name: parsed.data.name,
      email: parsed.data.email,
      productSlug: parsed.data.productSlug,
    });
    return { ok: true };
  } catch (error) {
    logger.error("inquiry.create_failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return { ok: false, error: "We could not send your inquiry. Please try again later." };
  }
}
