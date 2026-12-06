import "server-only";
import { readCertificate, visit, txt, mx, caa, rdap, domainExists, BlockedAddressError, type CertInfo, type HeadResult } from "./net";
import type { Category, Finding, SiteScoreReport } from "./types";

/**
 * SiteScore checks. Look-only: public DNS records, one normal visit to
 * the homepage (plus one http:// visit to see whether it redirects to
 * https), the TLS handshake every browser makes, and public RDAP
 * registry data. No port scanning, no paths beyond "/", no form
 * submissions, no password attempts, and the page body is never read.
 */

// hostingermail-a: Hostinger Email; resend: Resend (both common in Kuwait/GCC small business setups).
const DKIM_SELECTORS = ["google", "selector1", "selector2", "default", "k1", "s1", "dkim", "mail", "resend", "hostingermail-a"];

function f(
  id: string,
  category: Category,
  status: Finding["status"],
  weight: number,
  params?: Record<string, string | number>,
): Finding {
  return { id, category, status, weight, params };
}

function header(h: HeadResult["headers"], name: string): string | undefined {
  const v = h[name];
  if (v === undefined) return undefined;
  return Array.isArray(v) ? v.join(", ") : String(v);
}

async function emailChecks(domain: string): Promise<Finding[]> {
  const [root, dmarc, mxs] = await Promise.all([txt(domain), txt(`_dmarc.${domain}`), mx(domain)]);
  const out: Finding[] = [];
  if (root === null || dmarc === null) {
    // DNS didn't answer: say so rather than guess.
    return [f("email_lookup_failed", "email", "info", 0)];
  }

  const spf = root.filter((r) => /^v=spf1(\s|$)/i.test(r.trim()));
  if (spf.length === 0) out.push(f("spf_missing", "email", "fail", 15));
  else if (spf.length > 1) out.push(f("spf_multiple", "email", "fail", 15));
  else {
    const rec = spf[0]!.toLowerCase();
    if (/\s-all\b/.test(rec)) out.push(f("spf_strict", "email", "pass", 15));
    else if (/\s~all\b/.test(rec)) out.push(f("spf_soft", "email", "warn", 15));
    else out.push(f("spf_weak", "email", "fail", 15));
  }

  const dm = dmarc.find((r) => /^v=dmarc1/i.test(r.trim()));
  if (!dm) out.push(f("dmarc_missing", "email", "fail", 20));
  else {
    const p = dm.match(/(?:^|;)\s*p\s*=\s*(\w+)/i)?.[1]?.toLowerCase();
    const pct = Number(dm.match(/(?:^|;)\s*pct\s*=\s*(\d+)/i)?.[1] ?? 100);
    if ((p === "reject" || p === "quarantine") && pct >= 100) out.push(f("dmarc_enforced", "email", "pass", 20, { policy: p }));
    else if (p === "reject" || p === "quarantine") out.push(f("dmarc_partial", "email", "warn", 20, { policy: p, pct }));
    else out.push(f("dmarc_monitor", "email", "warn", 20));
  }

  const dkimHits = await Promise.all(
    DKIM_SELECTORS.map(async (s) => ((await txt(`${s}._domainkey.${domain}`)) ?? []).some((r) => /p=/i.test(r)) ? s : null),
  );
  const found = dkimHits.find(Boolean);
  out.push(found ? f("dkim_found", "email", "pass", 0, { selector: found }) : f("dkim_unknown", "email", "info", 0));

  if (mxs !== null && mxs.length === 0) out.push(f("no_mx", "email", "info", 0));
  return out;
}

function certChecks(cert: CertInfo | null): Finding[] {
  if (!cert) return [f("no_https", "padlock", "fail", 30)];
  const out: Finding[] = [];
  out.push(
    cert.authorized
      ? f("cert_valid", "padlock", "pass", 20, { issuer: cert.issuer ?? "" })
      : f("cert_invalid", "padlock", "fail", 20, { reason: cert.authError ?? "" }),
  );
  if (cert.daysLeft !== undefined) {
    if (cert.daysLeft < 0) out.push(f("cert_expired", "padlock", "fail", 5));
    else if (cert.daysLeft < 14) out.push(f("cert_expiring", "padlock", "warn", 5, { days: cert.daysLeft }));
    else out.push(f("cert_fresh", "padlock", "pass", 5, { days: cert.daysLeft }));
  }
  const proto = cert.protocol ?? "";
  out.push(
    proto === "TLSv1.3" || proto === "TLSv1.2"
      ? f("tls_modern", "padlock", "pass", 5, { protocol: proto })
      : f("tls_old", "padlock", "fail", 5, { protocol: proto || "?" }),
  );
  return out;
}

function headerChecks(page: HeadResult | null, httpProbe: HeadResult | null | "closed"): Finding[] {
  const out: Finding[] = [];
  if (httpProbe === "closed") out.push(f("http_closed", "browser", "pass", 5));
  else if (httpProbe && httpProbe.finalUrl.startsWith("https://")) out.push(f("http_redirects", "browser", "pass", 5));
  else out.push(f("http_no_redirect", "browser", "fail", 5));

  if (!page) return out;
  const h = page.headers;

  const hsts = header(h, "strict-transport-security");
  const maxAge = Number(hsts?.match(/max-age\s*=\s*"?(\d+)/i)?.[1] ?? 0);
  if (!hsts) out.push(f("hsts_missing", "browser", "fail", 8));
  else if (maxAge < 15_552_000) out.push(f("hsts_short", "browser", "warn", 8));
  else out.push(f("hsts_ok", "browser", "pass", 8));

  const csp = header(h, "content-security-policy");
  out.push(csp ? f("csp_ok", "browser", "pass", 7) : f("csp_missing", "browser", "fail", 7));

  const xcto = header(h, "x-content-type-options");
  out.push(/nosniff/i.test(xcto ?? "") ? f("xcto_ok", "browser", "pass", 3) : f("xcto_missing", "browser", "fail", 3));

  const xfo = header(h, "x-frame-options");
  const frameOk = /deny|sameorigin/i.test(xfo ?? "") || /frame-ancestors/i.test(csp ?? "");
  out.push(frameOk ? f("frame_ok", "browser", "pass", 4) : f("frame_missing", "browser", "fail", 4));

  const rp = header(h, "referrer-policy");
  out.push(rp ? f("referrer_ok", "browser", "pass", 2) : f("referrer_missing", "browser", "warn", 2));

  const pp = header(h, "permissions-policy");
  out.push(pp ? f("permissions_ok", "browser", "pass", 1) : f("permissions_missing", "browser", "warn", 1));
  return out;
}

async function domainChecks(domain: string): Promise<Finding[]> {
  const [reg, caaCount] = await Promise.all([rdap(domain), caa(domain)]);
  const out: Finding[] = [];
  if (reg?.expires) {
    const days = Math.floor((new Date(reg.expires).getTime() - Date.now()) / 86_400_000);
    if (Number.isNaN(days)) out.push(f("expiry_unknown", "domain", "info", 0));
    else if (days < 30) out.push(f("expiry_soon", "domain", "fail", 5, { days }));
    else if (days < 60) out.push(f("expiry_near", "domain", "warn", 5, { days }));
    else out.push(f("expiry_ok", "domain", "pass", 5, { days }));
  } else out.push(f("expiry_unknown", "domain", "info", 0));

  if (reg?.dnssec === true) out.push(f("dnssec_on", "domain", "pass", 3));
  else if (reg?.dnssec === false) out.push(f("dnssec_off", "domain", "warn", 3));

  out.push(caaCount > 0 ? f("caa_ok", "domain", "pass", 2) : f("caa_missing", "domain", "warn", 2));
  return out;
}

async function firstReachable(domain: string): Promise<{ host: string; page: HeadResult } | null> {
  for (const host of [domain, `www.${domain}`]) {
    try {
      return { host, page: await visit(`https://${host}/`) };
    } catch (e) {
      if (e instanceof BlockedAddressError) throw e;
    }
  }
  return null;
}

export class DomainNotFoundError extends Error {}
export class LookupFailedError extends Error {}

export async function runSiteScore(domain: string): Promise<SiteScoreReport> {
  const exists = await domainExists(domain);
  if (exists === false) throw new DomainNotFoundError("not_found");
  if (exists === null) throw new LookupFailedError("lookup_failed");

  const [email, web, dom] = await Promise.all([
    emailChecks(domain),
    (async () => {
      const reach = await firstReachable(domain);
      const host = reach?.host ?? domain;
      const [cert, httpProbe] = await Promise.all([
        reach ? readCertificate(host).catch(() => null) : Promise.resolve(null),
        visit(`http://${host}/`, { maxRedirects: 3, allowHttp: true }).catch((e) => {
          if (e instanceof BlockedAddressError) throw e;
          return "closed" as const;
        }),
      ]);
      return { cert, page: reach?.page ?? null, httpProbe, host };
    })(),
    domainChecks(domain),
  ]);

  const findings = [...email, ...certChecks(web.cert), ...headerChecks(web.page, web.httpProbe), ...dom];

  let earned = 0;
  let total = 0;
  for (const x of findings) {
    if (x.status === "info" || x.weight === 0) continue;
    total += x.weight;
    earned += x.status === "pass" ? x.weight : x.status === "warn" ? x.weight / 2 : 0;
  }
  let score = total ? Math.round((earned / total) * 100) : 0;
  const padlockBroken = findings.some((x) => ["no_https", "cert_invalid", "cert_expired"].includes(x.id));
  if (padlockBroken) score = Math.min(score, 59);
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";

  return { domain, checkedHost: web.host, checkedAt: new Date().toISOString(), score, grade, findings };
}
