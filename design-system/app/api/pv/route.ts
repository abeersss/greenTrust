import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * First-party page view beacon. components/analytics/route-page-view.tsx
 * sends one POST here per route change. Stores only the path, locale and
 * referring host (see database/migrations/016_page_views.sql); no IP,
 * cookie or user agent is kept. Always answers 204 so a failure here
 * can never affect the visitor's page.
 */
const bodySchema = z.object({
  path: z.string().min(1).max(300).startsWith("/"),
  referrer: z.string().max(500).optional(),
});

const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|uptime/i;

export async function POST(request: NextRequest) {
  const noContent = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

  try {
    const ua = request.headers.get("user-agent") ?? "";
    if (!ua || BOT_UA.test(ua)) return noContent;

    const parsed = bodySchema.safeParse(JSON.parse(await request.text()));
    if (!parsed.success) return noContent;

    // Strip query string and hash; skip the founder admin area itself.
    const path = parsed.data.path.split(/[?#]/)[0] || "/";
    if (/^\/(en|ar)\/founder(\/|$)/.test(path)) return noContent;

    const localeMatch = path.match(/^\/(en|ar)(\/|$)/);
    const locale = localeMatch ? localeMatch[1] : null;

    let referrerHost: string | null = null;
    if (parsed.data.referrer) {
      try {
        const host = new URL(parsed.data.referrer).hostname.replace(/^www\./, "");
        if (host && !host.endsWith("cyberabeer.com")) referrerHost = host.slice(0, 120);
      } catch {
        // ignore malformed referrer
      }
    }

    const supabase = createSupabaseServiceRoleClient();
    await supabase.from("page_views").insert({ path, locale, referrer_host: referrerHost });
  } catch (err) {
    console.error("page view beacon failed", err);
  }

  return noContent;
}
