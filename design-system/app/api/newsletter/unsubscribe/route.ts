import { NextResponse, type NextRequest } from "next/server";
import { unsubscribeContact } from "@/lib/newsletter/unsubscribe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * RFC 8058 one-click unsubscribe target, named in every campaign's
 * List-Unsubscribe header. Mail providers (Gmail, Apple Mail, Yahoo)
 * POST here with body "List-Unsubscribe=One-Click" when the reader taps
 * their built-in Unsubscribe button. GET is deliberately not supported:
 * link scanners prefetch URLs, and a GET must never unsubscribe anyone.
 * Readers who click the footer link land on /[locale]/unsubscribe instead.
 */
export async function POST(request: NextRequest) {
  const contactId = request.nextUrl.searchParams.get("c") ?? "";
  const token = request.nextUrl.searchParams.get("t") ?? "";
  const outcome = await unsubscribeContact(contactId, token);
  const status = outcome === "unsubscribed" ? 200 : outcome === "invalid" ? 400 : 500;
  return NextResponse.json({ status: outcome }, { status, headers: { "Cache-Control": "no-store" } });
}

export function GET(request: NextRequest) {
  const url = new URL(`/en/unsubscribe${request.nextUrl.search}`, request.nextUrl.origin);
  return NextResponse.redirect(url, 303);
}
