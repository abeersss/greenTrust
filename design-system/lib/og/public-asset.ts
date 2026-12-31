import { siteUrl } from "@/lib/seo/site";

/**
 * Fetch a file from /public inside an image route (31 Dec 2026). On
 * Hostinger the request URL points at the app's internal address
 * (0.0.0.0:3000), which refuses connections, so the old
 * `fetch(new URL(path, request.url))` threw and the certificate and badge
 * share images returned errors. Try the public site address first, then
 * the request's own origin; never throw (null = asset unavailable).
 */
export async function fetchPublicAsset(request: Request, path: string): Promise<Response | null> {
  const bases = [siteUrl, new URL(request.url).origin].filter((b, i, a) => b && a.indexOf(b) === i);
  for (const base of bases) {
    try {
      const res = await fetch(new URL(path, base));
      if (res.ok) return res;
    } catch {
      // try the next address
    }
  }
  return null;
}
