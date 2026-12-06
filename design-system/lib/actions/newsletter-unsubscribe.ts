"use server";

import { unsubscribeContact, type UnsubscribeOutcome } from "@/lib/newsletter/unsubscribe";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

/** Button on /[locale]/unsubscribe. Nothing changes on page load, only when the reader confirms. */
export async function confirmUnsubscribe(contactId: string, token: string): Promise<UnsubscribeOutcome> {
  const ip = await getClientIp();
  const rate = await checkRateLimit(`unsubscribe:${ip}`);
  if (!rate.success) return "error";
  return unsubscribeContact(String(contactId ?? ""), String(token ?? ""));
}
