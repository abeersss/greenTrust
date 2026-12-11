import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe-token";

export type UnsubscribeOutcome = "unsubscribed" | "invalid" | "error";

/**
 * Marks every active newsletter subscription of one contact as
 * unsubscribed, after verifying the signed link (lib/email/unsubscribe-token.ts).
 * Uses the service-role client because the person unsubscribing has no
 * session -- the HMAC signature is the authorisation. Idempotent: a
 * second click simply updates nothing and still reports success.
 */
export async function unsubscribeContact(contactId: string, token: string): Promise<UnsubscribeOutcome> {
  if (!verifyUnsubscribeToken(contactId, token)) return "invalid";
  try {
    const supabase = createSupabaseServiceRoleClient();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
      .eq("contact_id", contactId)
      .eq("status", "subscribed");
    if (error) throw error;
    return "unsubscribed";
  } catch (err) {
    console.error("unsubscribeContact failed", err);
    return "error";
  }
}
