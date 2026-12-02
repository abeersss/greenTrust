import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAppLocale, type AppLocale } from "@/lib/i18n/config";
import { requireFounder } from "@/lib/auth/founder";
import {
  COMPARE_DAYS,
  COUNTRY_OPTIONS,
  DEVICE_OPTIONS,
  getGa4Insights,
  getGscConfig,
  getSeoInsights,
  type DeviceFilter,
  type GscRow,
  type RangeDays,
} from "@/lib/founder/gsc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Always fetch fresh data for an authenticated admin view.
export const dynamic = "force-dynamic";

type SearchParams = { days?: string; country?: string; device?: string };

function parseDays(v: string | undefined): RangeDays {
  const n = Number(v);
  return (COMPARE_DAYS as readonly number[]).includes(n) ? (n as RangeDays) : 30;
}

function parseCountry(v: string | undefined): string {
  return COUNTRY_OPTIONS.some((c) => c.code === v) ? (v as string) : "ALL";
}

function parseDevice(v: string | undefined): DeviceFilter {
  return (DEVICE_OPTIONS as readonly string[]).includes(v ?? "") ? (v as DeviceFilter) : "ALL";
}

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function fmtPct(n: number): string {
  return (n * 100).toFixed(1) + "%";
}

function fmtPos(n: number): string {
  return n === 0 ? "--" : n.toFixed(1);
}

/** Percent change vs the previous period, or "n/a" when there is no baseline. */
function delta(cur: number, prev: number, invert = false): { text: string; good: boolean | null } {
  if (prev === 0) return { text: cur === 0 ? "no change" : "new", good: null };
  const pct = ((cur - prev) / prev) * 100;
  const sign = pct > 0 ? "+" : "";
  const better = invert ? pct < 0 : pct > 0;
  return { text: `${sign}${pct.toFixed(1)}% vs previous`, good: pct === 0 ? null : better };
}

function pageLabel(url: string): string {
  return url.replace(/^https?:\/\/[^/]+/, "") || "/";
}

function Metric({
  label,
  value,
  previous,
  change,
}: {
  label: string;
  value: string;
  previous: string;
  change: { text: string; good: boolean | null };
}) {
  const tone = change.good === null ? "text-text-muted" : change.good ? "text-success-600" : "text-danger-600";
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-text-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold text-text-primary">{value}</p>
        <p className={`mt-1 text-xs ${tone}`}>{change.text}</p>
        <p className="mt-0.5 text-xs text-text-muted">Previous period: {previous}</p>
      </CardContent>
    </Card>
  );
}

function RowsTable({ title, rows, kind }: { title: string; rows: GscRow[]; kind: "query" | "page" }) {
  return (
    <>
      <h2 className="mt-8 font-display text-lg font-bold text-text-primary">{title}</h2>
      <Card className="mt-3">
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{kind === "query" ? "Query" : "Landing page"}</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Impressions</TableHead>
                <TableHead>CTR</TableHead>
                <TableHead>Avg. position</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const key = row.keys[0] ?? "";
                return (
                  <TableRow key={key}>
                    <TableCell className="max-w-[22rem] break-words font-medium text-text-primary">
                      {kind === "page" ? pageLabel(key) : key}
                    </TableCell>
                    <TableCell>{fmtInt(row.clicks)}</TableCell>
                    <TableCell>{fmtInt(row.impressions)}</TableCell>
                    <TableCell>{fmtPct(row.ctr)}</TableCell>
                    <TableCell>{fmtPos(row.position)}</TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-text-muted">
                    No Search Console rows for this filter and period.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}

function SetupSteps({ missing }: { missing: string[] }) {
  return (
    <Card className="mt-6">
      <CardContent className="space-y-3 p-5 text-sm text-text-secondary">
        <div className="flex items-center gap-2">
          <Badge variant="warning">Not connected</Badge>
          <span className="font-medium text-text-primary">Google Search Console is not connected yet.</span>
        </div>
        <p>
          No data is shown until the integration is configured. Nothing on this page is sample data.
          {missing.length > 0 ? ` Missing server settings: ${missing.join(", ")}.` : ""}
        </p>
        <ol className="list-decimal space-y-2 ps-5">
          <li>
            Open Google Search Console and add the property. Choose the Domain type for cyberabeer.com and verify it
            with the DNS TXT record Google shows you (add it at your domain registrar or DNS host). A URL-prefix
            property for https://cyberabeer.com also works but covers fewer URL variants.
          </li>
          <li>
            In Search Console open Sitemaps and submit https://cyberabeer.com/sitemap.xml. Check that the status
            reads Success and the discovered page count looks right.
          </li>
          <li>
            In Google Cloud Console create or choose a project, enable the Google Search Console API, then create a
            service account and download a JSON key.
          </li>
          <li>
            In Search Console open Settings, Users and permissions, and add the service account email as a user with
            Restricted (read) access.
          </li>
          <li>
            In Vercel project settings add environment variables: GSC_SERVICE_ACCOUNT_EMAIL (the client_email from
            the key), GSC_PRIVATE_KEY (the private_key from the key), and GSC_SITE_URL (sc-domain:cyberabeer.com for
            a Domain property, or https://cyberabeer.com/ for a URL-prefix property). Redeploy.
          </li>
          <li>
            Optional for GA4: enable the Google Analytics Data API, add the same service account as a Viewer on the
            GA4 property, and set GA4_PROPERTY_ID to the numeric property ID.
          </li>
        </ol>
        <p>Search Console data lags by about 2 to 3 days and starts accumulating after verification.</p>
      </CardContent>
    </Card>
  );
}

export default async function FounderSeoInsightsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  if (!isAppLocale(locale)) notFound();
  const l = locale as AppLocale;

  // Authorization first: nothing below runs for non-founders.
  await requireFounder(l);

  const sp = await searchParams;
  const days = parseDays(sp.days);
  const country = parseCountry(sp.country);
  const device = parseDevice(sp.device);

  const config = getGscConfig();

  let insights: Awaited<ReturnType<typeof getSeoInsights>> | null = null;
  let gscError: string | null = null;
  if (config.configured) {
    try {
      insights = await getSeoInsights({ days, country, device });
    } catch (e) {
      gscError = e instanceof Error ? e.message : "Search Console request failed.";
    }
  }

  let ga4: Awaited<ReturnType<typeof getGa4Insights>> | null = null;
  let ga4Error: string | null = null;
  if (config.configured && config.ga4Configured) {
    try {
      ga4 = await getGa4Insights(days);
    } catch (e) {
      ga4Error = e instanceof Error ? e.message : "GA4 request failed.";
    }
  }

  const refreshed = insights
    ? new Date(insights.refreshedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kuwait" }) + " (Kuwait time)"
    : null;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-text-primary tablet:text-3xl">SEO Insights</h1>
      <p className="mt-1 text-sm text-text-muted">
        Organic search performance from Google Search Console, fetched on the server for authorized admins only. Data
        lags about 2 to 3 days.
      </p>

      <form method="get" className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-xs text-text-muted">
          Period
          <select
            name="days"
            defaultValue={String(days)}
            className="mt-1 block rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary"
          >
            {COMPARE_DAYS.map((d) => (
              <option key={d} value={d}>
                Last {d} days
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-text-muted">
          Country
          <select
            name="country"
            defaultValue={country}
            className="mt-1 block rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary"
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-text-muted">
          Device
          <select
            name="device"
            defaultValue={device}
            className="mt-1 block rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary"
          >
            {DEVICE_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d === "ALL" ? "All devices" : d.charAt(0) + d.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="md">
          Apply
        </Button>
      </form>

      {!config.configured && <SetupSteps missing={config.missing} />}

      {config.configured && gscError && (
        <Card className="mt-6">
          <CardContent className="space-y-2 p-5 text-sm text-text-secondary">
            <div className="flex items-center gap-2">
              <Badge variant="danger">Connection error</Badge>
              <span className="font-medium text-text-primary">Search Console could not be queried.</span>
            </div>
            <p>{gscError}</p>
            <p>Property: {config.siteUrl}. No data is shown while the connection is failing.</p>
          </CardContent>
        </Card>
      )}

      {insights && (
        <>
          <p className="mt-4 text-xs text-text-muted">
            Period {insights.windows.current.start} to {insights.windows.current.end}, compared with{" "}
            {insights.windows.previous.start} to {insights.windows.previous.end}. Last refreshed: {refreshed}. Property:{" "}
            {config.siteUrl}.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 tablet:grid-cols-4">
            <Metric
              label="Clicks"
              value={fmtInt(insights.current.clicks)}
              previous={fmtInt(insights.previous.clicks)}
              change={delta(insights.current.clicks, insights.previous.clicks)}
            />
            <Metric
              label="Impressions"
              value={fmtInt(insights.current.impressions)}
              previous={fmtInt(insights.previous.impressions)}
              change={delta(insights.current.impressions, insights.previous.impressions)}
            />
            <Metric
              label="CTR"
              value={fmtPct(insights.current.ctr)}
              previous={fmtPct(insights.previous.ctr)}
              change={delta(insights.current.ctr, insights.previous.ctr)}
            />
            <Metric
              label="Average position"
              value={fmtPos(insights.current.position)}
              previous={fmtPos(insights.previous.position)}
              change={delta(insights.current.position, insights.previous.position, true)}
            />
          </div>

          <RowsTable title="Top queries" rows={insights.queries} kind="query" />
          <RowsTable title="Top landing pages" rows={insights.pages} kind="page" />
        </>
      )}

      <h2 className="mt-10 font-display text-lg font-bold text-text-primary">GA4 traffic</h2>
      <p className="mt-1 text-sm text-text-muted">
        Shown separately from Search Console. GA4 counts all traffic sources, not only organic search, and is not
        filtered by the country or device selections above.
      </p>
      {!config.ga4Configured && (
        <Card className="mt-3">
          <CardContent className="space-y-2 p-5 text-sm text-text-secondary">
            <Badge variant="warning">Not connected</Badge>
            <p>
              GA4 is not connected. Set GA4_PROPERTY_ID in Vercel, enable the Google Analytics Data API, and add the
              service account email as a Viewer on the GA4 property. Active users and sessions will then appear here.
            </p>
          </CardContent>
        </Card>
      )}
      {config.ga4Configured && ga4Error && (
        <Card className="mt-3">
          <CardContent className="space-y-2 p-5 text-sm text-text-secondary">
            <Badge variant="danger">Connection error</Badge>
            <p>{ga4Error}</p>
          </CardContent>
        </Card>
      )}
      {ga4 && (
        <div className="mt-3 grid grid-cols-2 gap-4 tablet:grid-cols-4">
          <Metric
            label="Active users"
            value={fmtInt(ga4.current.activeUsers)}
            previous={fmtInt(ga4.previous.activeUsers)}
            change={delta(ga4.current.activeUsers, ga4.previous.activeUsers)}
          />
          <Metric
            label="Sessions"
            value={fmtInt(ga4.current.sessions)}
            previous={fmtInt(ga4.previous.sessions)}
            change={delta(ga4.current.sessions, ga4.previous.sessions)}
          />
        </div>
      )}
    </div>
  );
}
