import { NextResponse } from "next/server";
import { normalizeDomain } from "@/lib/site-score/domain";
import { runSiteScore, DomainNotFoundError, LookupFailedError } from "@/lib/site-score/checks";
import { BlockedAddressError, withTimeout } from "@/lib/site-score/net";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * SiteScore API. Security rules (CEO, 2026-12-05):
 *  1. domain names only (lib/site-score/domain.ts)
 *  2. SSRF protection, every address and redirect vetted (lib/site-score/net.ts)
 *  3. 5 s per request, 20 s overall, headers only
 *  4. rate limits per visitor and per target website, same-origin only, honeypot field
 *  5. JSON only; the page renders results as text, never as HTML
 *  6. nothing submitted is stored or logged; nothing is published
 */

// Fallback limiter for when Upstash isn't configured: per server instance.
const memory = new Map<string, number[]>();
function memoryLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    memory.set(key, hits);
    return false;
  }
  hits.push(now);
  memory.set(key, hits);
  if (memory.size > 5000) memory.clear();
  return true;
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return json({ ok: false, error: "forbidden" }, 403);
    } catch {
      return json({ ok: false, error: "forbidden" }, 403);
    }
  }

  // Per-visitor limit first, so junk requests count too.
  const ip = await getClientIp();
  if (!memoryLimit(`ip:${ip}`, 6, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const byIp = await checkRateLimit(`sitescore:ip:${ip}`);
  if (!byIp.success) return json({ ok: false, error: "rate_limited" }, 429);

  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > 2000) return json({ ok: false, error: "invalid" }, 413);

  let body: { domain?: unknown; website?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return json({ ok: false, error: "invalid" }, 400);
  }
  // Honeypot: real visitors never fill this hidden field.
  if (typeof body.website === "string" && body.website.length > 0) return json({ ok: false, error: "invalid" }, 400);

  const parsed = normalizeDomain(body.domain);
  if (!parsed.ok) return json({ ok: false, error: parsed.reason }, 400);
  const domain = parsed.domain;

  if (!memoryLimit(`target:${domain}`, 10, 60_000)) return json({ ok: false, error: "rate_limited" }, 429);
  const byTarget = await checkRateLimit(`sitescore:target:${domain}`);
  if (!byTarget.success) return json({ ok: false, error: "rate_limited" }, 429);

  try {
    const report = await withTimeout(runSiteScore(domain), 20_000);
    return json({ ok: true, report });
  } catch (e) {
    if (e instanceof BlockedAddressError) return json({ ok: false, error: "blocked" }, 400);
    if (e instanceof DomainNotFoundError) return json({ ok: false, error: "not_found" }, 404);
    if (e instanceof LookupFailedError) return json({ ok: false, error: "unreachable" }, 502);
    if (e instanceof Error && e.message === "timeout") return json({ ok: false, error: "timeout" }, 504);
    return json({ ok: false, error: "unreachable" }, 502);
  }
}

export function GET() {
  return json({ ok: false, error: "method" }, 405);
}
