import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { siteUrl } from "@/lib/seo/site";
import type { AppLocale } from "@/lib/i18n/config";

/**
 * Signed, per-contact newsletter unsubscribe links (John, 2026-12-06).
 *
 * The link carries the contact id (a random uuid, never the email
 * address) plus an HMAC-SHA256 signature, so nobody can unsubscribe
 * someone else by guessing ids. The secret is NEWSLETTER_UNSUBSCRIBE_SECRET
 * when set, otherwise the server-only Supabase service-role key, so the
 * feature works in production without a new environment variable.
 * Nothing here is ever sent to the browser.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSecret(): string | null {
  return process.env.NEWSLETTER_UNSUBSCRIBE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

function sign(contactId: string, secret: string): string {
  return createHmac("sha256", secret).update(`newsletter-unsubscribe:${contactId.toLowerCase()}`).digest("base64url");
}

export function createUnsubscribeToken(contactId: string): string | null {
  const secret = getSecret();
  if (!secret || !UUID_RE.test(contactId)) return null;
  return sign(contactId, secret);
}

export function verifyUnsubscribeToken(contactId: string, token: string): boolean {
  const secret = getSecret();
  if (!secret || !UUID_RE.test(contactId) || !token) return false;
  const expected = Buffer.from(sign(contactId, secret));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export interface UnsubscribeLinks {
  /** Human-facing confirmation page (GET shows a button; nothing changes until it's pressed). */
  pageUrl: string;
  /** RFC 8058 one-click endpoint for the List-Unsubscribe header (POST only). */
  oneClickUrl: string;
}

export function buildUnsubscribeLinks(contactId: string, locale: AppLocale): UnsubscribeLinks | null {
  const token = createUnsubscribeToken(contactId);
  if (!token) return null;
  const qs = `c=${encodeURIComponent(contactId)}&t=${encodeURIComponent(token)}`;
  return {
    pageUrl: `${siteUrl}/${locale}/unsubscribe?${qs}`,
    oneClickUrl: `${siteUrl}/api/newsletter/unsubscribe?${qs}`,
  };
}
