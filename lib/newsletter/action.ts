"use server";

import { z } from "zod";

import type { NewsletterState } from "@/lib/newsletter/types";
import { isAdminApiConfigured } from "@/lib/shopify/admin/server";
import { subscribeToNewsletter } from "@/lib/shopify/operations/newsletter/server";

// `company` is a honeypot: people never see it, form-filling bots usually do.
const NEWSLETTER_INPUT = z.strictObject({
  company: z.literal(""),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});

export async function subscribeNewsletterAction(
  _previous: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const parsed = NEWSLETTER_INPUT.safeParse({
    company: formData.get("company") ?? "",
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) return { message: "Enter a valid email address.", status: "error" };
  if (!isAdminApiConfigured())
    return { message: "Sign-up is unavailable right now.", status: "error" };

  try {
    await subscribeToNewsletter(parsed.data.email);
    return { status: "subscribed" };
  } catch {
    return { message: "We couldn't sign you up. Please try again.", status: "error" };
  }
}
