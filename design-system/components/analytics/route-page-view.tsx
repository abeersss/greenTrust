"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics/track";

/**
 * Fires a generic "page_view" event on every route change, including
 * client-side navigations Plausible's own automatic pageview script
 * would otherwise miss under the App Router's soft navigation. Mounted
 * once in the root locale layout (app/[locale]/layout.tsx) so it
 * covers every route without each page adding its own tracker; the
 * two page-specific PageViewTracker instances (challenge_viewed,
 * greentrust_viewed) fire alongside this, not instead of it.
 */
/**
 * First-party view counter for the founder Analytics Dashboard. Sends
 * the path (and, on the first page of a visit, the external referrer)
 * to /api/pv. Uses sendBeacon so it never delays navigation; falls back
 * to a keepalive fetch. Failures are ignored.
 */
let isFirstView = true;
function sendFirstPartyPageView(path: string) {
  try {
    const referrer = isFirstView ? document.referrer || undefined : undefined;
    isFirstView = false;
    const body = JSON.stringify({ path, referrer });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/pv", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/pv", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
    }
  } catch {
    // analytics must never break the page
  }
}

export function RoutePageView() {
  const pathname = usePathname();
  const lastPath = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackEvent("page_view", { path: pathname });
    sendFirstPartyPageView(pathname);
  }, [pathname]);

  return null;
}
