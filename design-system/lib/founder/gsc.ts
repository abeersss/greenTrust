import { createSign } from "node:crypto";

/**
 * Server-only Google Search Console (and optional GA4) client for the
 * Founder "SEO Insights" page. Credentials come from server environment
 * variables only and are never sent to the browser. No third-party
 * packages: a service-account JWT is signed with node:crypto and
 * exchanged for a short-lived access token.
 *
 * Environment variables:
 *   GSC_SERVICE_ACCOUNT_EMAIL  service account client_email
 *   GSC_PRIVATE_KEY            service account private_key (literal \n allowed)
 *   GSC_SITE_URL               e.g. sc-domain:cyberabeer.com
 *   GA4_PROPERTY_ID            optional, numeric GA4 property id
 *
 * Every function returns real API data or an explicit error/disconnected
 * state. Nothing here fabricates numbers.
 */

export const COMPARE_DAYS = [7, 30, 90] as const;
export type RangeDays = (typeof COMPARE_DAYS)[number];

export const DEVICE_OPTIONS = ["ALL", "DESKTOP", "MOBILE", "TABLET"] as const;
export type DeviceFilter = (typeof DEVICE_OPTIONS)[number];

/** ISO 3166-1 alpha-3 (lowercase), as the Search Console API expects. */
export const COUNTRY_OPTIONS: { code: string; label: string }[] = [
  { code: "ALL", label: "All countries" },
  { code: "kwt", label: "Kuwait" },
  { code: "sau", label: "Saudi Arabia" },
  { code: "are", label: "United Arab Emirates" },
  { code: "qat", label: "Qatar" },
  { code: "bhr", label: "Bahrain" },
  { code: "omn", label: "Oman" },
  { code: "can", label: "Canada" },
  { code: "usa", label: "United States" },
  { code: "gbr", label: "United Kingdom" },
];

export interface GscConfig {
  configured: boolean;
  missing: string[];
  siteUrl: string | null;
  ga4Configured: boolean;
}

export function getGscConfig(): GscConfig {
  const missing: string[] = [];
  if (!process.env.GSC_SERVICE_ACCOUNT_EMAIL) missing.push("GSC_SERVICE_ACCOUNT_EMAIL");
  if (!process.env.GSC_PRIVATE_KEY) missing.push("GSC_PRIVATE_KEY");
  if (!process.env.GSC_SITE_URL) missing.push("GSC_SITE_URL");
  return {
    configured: missing.length === 0,
    missing,
    siteUrl: process.env.GSC_SITE_URL ?? null,
    ga4Configured: Boolean(process.env.GA4_PROPERTY_ID),
  };
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=+$/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 60 > now) return cachedToken.value;

  const email = process.env.GSC_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GSC_PRIVATE_KEY;
  if (!email || !rawKey) throw new Error("Search Console credentials are not configured.");
  const privateKey = rawKey.replace(/\\n/g, "\n");

  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: email,
      scope:
        "https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = base64url(signer.sign(privateKey));
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token request failed (HTTP ${res.status}). Check the service account key.`);
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error("Google token response had no access token.");
  cachedToken = { value: json.access_token, expiresAt: now + (json.expires_in ?? 3600) };
  return json.access_token;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getTime());
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export interface DateWindow {
  start: string;
  end: string;
}

/**
 * Search Console data lags by about 2 to 3 days, so the window ends 3 days
 * ago. The previous window is the same length, immediately before.
 */
export function getWindows(days: RangeDays, today = new Date()) {
  const endDate = addDays(today, -3);
  const startDate = addDays(endDate, -(days - 1));
  const prevEnd = addDays(startDate, -1);
  const prevStart = addDays(prevEnd, -(days - 1));
  return {
    current: { start: isoDate(startDate), end: isoDate(endDate) } satisfies DateWindow,
    previous: { start: isoDate(prevStart), end: isoDate(prevEnd) } satisfies DateWindow,
  };
}

export interface GscRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GscTotals {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface QueryArgs {
  window: DateWindow;
  dimensions: string[];
  country: string;
  device: DeviceFilter;
  rowLimit: number;
}

async function searchAnalytics(args: QueryArgs): Promise<GscRow[]> {
  const siteUrl = process.env.GSC_SITE_URL;
  if (!siteUrl) throw new Error("GSC_SITE_URL is not set.");
  const token = await getAccessToken();

  const filters: { dimension: string; operator: string; expression: string }[] = [];
  if (args.country !== "ALL") filters.push({ dimension: "country", operator: "equals", expression: args.country });
  if (args.device !== "ALL") filters.push({ dimension: "device", operator: "equals", expression: args.device });

  const body: Record<string, unknown> = {
    startDate: args.window.start,
    endDate: args.window.end,
    rowLimit: args.rowLimit,
    dataState: "final",
  };
  if (args.dimensions.length > 0) body.dimensions = args.dimensions;
  if (filters.length > 0) body.dimensionFilterGroups = [{ groupType: "and", filters }];

  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        "Search Console denied access (HTTP 403). Add the service account email as a user on the property in Search Console."
      );
    }
    throw new Error(`Search Console query failed (HTTP ${res.status}).`);
  }
  const json = (await res.json()) as { rows?: GscRow[] };
  return json.rows ?? [];
}

function totalsOf(rows: GscRow[]): GscTotals {
  const first = rows[0];
  if (!first) return { clicks: 0, impressions: 0, ctr: 0, position: 0 };
  return { clicks: first.clicks, impressions: first.impressions, ctr: first.ctr, position: first.position };
}

export interface Ga4Summary {
  activeUsers: number;
  sessions: number;
}

async function ga4Summary(window: DateWindow): Promise<Ga4Summary> {
  const propertyId = process.env.GA4_PROPERTY_ID;
  if (!propertyId) throw new Error("GA4_PROPERTY_ID is not set.");
  const token = await getAccessToken();
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: window.start, endDate: window.end }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }],
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GA4 report failed (HTTP ${res.status}). Grant the service account Viewer access on the property.`);
  const json = (await res.json()) as { rows?: { metricValues?: { value?: string }[] }[] };
  const values = json.rows?.[0]?.metricValues ?? [];
  return {
    activeUsers: Number(values[0]?.value ?? 0),
    sessions: Number(values[1]?.value ?? 0),
  };
}

export interface SeoInsights {
  windows: ReturnType<typeof getWindows>;
  current: GscTotals;
  previous: GscTotals;
  queries: GscRow[];
  pages: GscRow[];
  refreshedAt: string;
}

export async function getSeoInsights(args: {
  days: RangeDays;
  country: string;
  device: DeviceFilter;
}): Promise<SeoInsights> {
  const windows = getWindows(args.days);
  const base = { country: args.country, device: args.device };
  const [curTotals, prevTotals, queries, pages] = await Promise.all([
    searchAnalytics({ ...base, window: windows.current, dimensions: [], rowLimit: 1 }),
    searchAnalytics({ ...base, window: windows.previous, dimensions: [], rowLimit: 1 }),
    searchAnalytics({ ...base, window: windows.current, dimensions: ["query"], rowLimit: 25 }),
    searchAnalytics({ ...base, window: windows.current, dimensions: ["page"], rowLimit: 25 }),
  ]);
  return {
    windows,
    current: totalsOf(curTotals),
    previous: totalsOf(prevTotals),
    queries,
    pages,
    refreshedAt: new Date().toISOString(),
  };
}

export async function getGa4Insights(days: RangeDays): Promise<{ current: Ga4Summary; previous: Ga4Summary }> {
  const windows = getWindows(days);
  const [current, previous] = await Promise.all([ga4Summary(windows.current), ga4Summary(windows.previous)]);
  return { current, previous };
}
