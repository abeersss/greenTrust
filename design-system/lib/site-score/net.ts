import "server-only";
import { promises as dns } from "node:dns";
import { isIP } from "node:net";
import tls from "node:tls";
import https from "node:https";
import http from "node:http";
import type { IncomingHttpHeaders } from "node:http";

/**
 * Network safety for SiteScore (security rules 2 and 3). We resolve
 * every hostname ourselves, refuse private, loopback, link-local,
 * carrier-grade NAT, multicast, reserved and cloud-metadata addresses,
 * then connect to the vetted IP directly (with the real hostname for
 * TLS and the Host header), so DNS rebinding can't swap the address
 * between the check and the connection. Every redirect is re-checked.
 * Hard limits: 5-second timeouts, headers only (the body is never read).
 */

export const TIMEOUT_MS = 5000;
const USER_AGENT = "CyberAbeer-SiteScore/1.0 (+https://cyberabeer.com/free-tools/site-score; look-only)";

function v4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, o) => (acc << 8) + Number(o), 0) >>> 0;
}

const V4_BLOCKS: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

function isPublicV4(ip: string): boolean {
  const n = v4ToInt(ip);
  return !V4_BLOCKS.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (v4ToInt(base) & mask);
  });
}

function expandV6(ip: string): number[] | null {
  let s = ip.toLowerCase().split("%")[0]!;
  // Embedded IPv4 (e.g. ::ffff:1.2.3.4)
  const v4 = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const n = v4ToInt(v4[1]!);
    s = s.replace(v4[1]!, `${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`);
  }
  const [head, tail] = s.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : [];
  if (tail === undefined && h.length !== 8) return null;
  const fill = 8 - h.length - t.length;
  if (fill < 0) return null;
  const parts = [...h, ...Array(tail !== undefined ? fill : 0).fill("0"), ...t].map((p) => parseInt(p, 16));
  return parts.length === 8 && parts.every((p) => p >= 0 && p <= 0xffff) ? parts : null;
}

function isPublicV6(ip: string): boolean {
  const p = expandV6(ip);
  if (!p) return false;
  // IPv4-mapped / IPv4-compatible / NAT64: judge the embedded IPv4.
  if (p.slice(0, 5).every((x) => x === 0) && (p[5] === 0xffff || p[5] === 0)) {
    return isPublicV4(`${p[6]! >> 8}.${p[6]! & 255}.${p[7]! >> 8}.${p[7]! & 255}`);
  }
  if (p[0] === 0x64 && p[1] === 0xff9b) {
    return isPublicV4(`${p[6]! >> 8}.${p[6]! & 255}.${p[7]! >> 8}.${p[7]! & 255}`);
  }
  const first = p[0]!;
  if ((first & 0xe000) !== 0x2000) return false; // only global unicast 2000::/3
  if (first === 0x2001 && p[1]! < 0x200) return false; // 2001::/23 special purpose
  if (first === 0x2001 && p[1] === 0x0db8) return false; // documentation
  if (first === 0x2002) return false; // 6to4
  return true;
}

export function isPublicIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return isPublicV4(ip);
  if (v === 6) return isPublicV6(ip);
  return false;
}

export class BlockedAddressError extends Error {}

/** Resolve a host; every address must be public, otherwise refuse. Returns one vetted IP. */
export async function resolvePublic(host: string): Promise<string> {
  const results = await withTimeout(dns.lookup(host, { all: true, verbatim: true }), TIMEOUT_MS);
  if (!results.length) throw new Error("no_address");
  if (!results.every((r) => isPublicIp(r.address))) throw new BlockedAddressError("blocked_address");
  const v4 = results.find((r) => r.family === 4);
  return (v4 ?? results[0]!).address;
}

export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

export type CertInfo = {
  authorized: boolean;
  authError?: string;
  validTo?: string;
  daysLeft?: number;
  protocol?: string | null;
  issuer?: string;
};

/** Read the TLS certificate on port 443 (the same handshake every browser makes). */
export async function readCertificate(host: string): Promise<CertInfo> {
  const ip = await resolvePublic(host);
  return new Promise<CertInfo>((resolve, reject) => {
    const socket = tls.connect({
      host: ip,
      port: 443,
      servername: host,
      rejectUnauthorized: false,
      timeout: TIMEOUT_MS,
      ALPNProtocols: ["http/1.1"],
    });
    const done = (fn: () => void) => {
      socket.removeAllListeners();
      socket.on("error", () => {});
      socket.destroy();
      fn();
    };
    socket.once("secureConnect", () => {
      // Read everything before the socket is destroyed.
      const cert = socket.getPeerCertificate();
      const validTo = cert?.valid_to;
      const daysLeft = validTo ? Math.floor((new Date(validTo).getTime() - Date.now()) / 86_400_000) : undefined;
      const issuerO = cert?.issuer?.O;
      const info: CertInfo = {
        authorized: socket.authorized,
        authError: socket.authorizationError ? String(socket.authorizationError) : undefined,
        validTo,
        daysLeft,
        protocol: socket.getProtocol(),
        issuer: Array.isArray(issuerO) ? issuerO[0] : issuerO,
      };
      done(() => resolve(info));
    });
    socket.once("timeout", () => done(() => reject(new Error("timeout"))));
    socket.once("error", (e) => done(() => reject(e)));
  });
}

export type HeadResult = {
  status: number;
  headers: IncomingHttpHeaders;
  finalUrl: string;
  redirects: number;
};

/**
 * One normal page visit, headers only. Redirects are followed
 * manually (max 3), each new host is re-resolved and re-vetted, and
 * only https is followed (except the very first http:// probe, which
 * only checks whether the site sends visitors to https).
 */
export async function visit(
  startUrl: string,
  opts: { maxRedirects?: number; allowHttp?: boolean } = {},
): Promise<HeadResult> {
  const maxRedirects = opts.maxRedirects ?? 3;
  let url = new URL(startUrl);
  for (let i = 0; ; i++) {
    const res = await requestHeaders(url);
    const loc = res.headers.location;
    if (res.status >= 300 && res.status < 400 && loc && i < maxRedirects) {
      const next = new URL(Array.isArray(loc) ? loc[0]! : loc, url);
      const httpHopAllowed = opts.allowHttp && next.protocol === "http:";
      if (next.protocol !== "https:" && !httpHopAllowed) {
        return { status: res.status, headers: res.headers, finalUrl: next.toString(), redirects: i + 1 };
      }
      if (next.port && next.port !== (next.protocol === "https:" ? "443" : "80")) {
        throw new BlockedAddressError("blocked_port");
      }
      if (next.username || next.password) throw new BlockedAddressError("blocked_credentials");
      url = next;
      continue;
    }
    return { status: res.status, headers: res.headers, finalUrl: url.toString(), redirects: i };
  }
}

async function requestHeaders(url: URL): Promise<{ status: number; headers: IncomingHttpHeaders }> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new BlockedAddressError("blocked_scheme");
  if (url.port && url.port !== (url.protocol === "https:" ? "443" : "80")) {
    throw new BlockedAddressError("blocked_port");
  }
  if (isIP(url.hostname.replace(/^\[|\]$/g, ""))) throw new BlockedAddressError("blocked_ip_host");
  const ip = await resolvePublic(url.hostname);
  const lib = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        host: ip,
        port: url.protocol === "https:" ? 443 : 80,
        path: `${url.pathname}${url.search}` || "/",
        method: "GET",
        servername: url.hostname,
        rejectUnauthorized: false,
        headers: {
          Host: url.hostname,
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
        },
        timeout: TIMEOUT_MS,
        agent: false,
      },
      (res) => {
        // Headers only: never read the body.
        const out = { status: res.statusCode ?? 0, headers: res.headers };
        res.destroy();
        req.destroy();
        resolve(out);
      },
    );
    req.once("timeout", () => {
      req.destroy();
      reject(new Error("timeout"));
    });
    req.once("error", (e) => reject(e));
    req.end();
  });
}

const NO_RECORD = new Set(["ENODATA", "ENOTFOUND", "NXDOMAIN"]);

/**
 * Public DNS lookups. A record that genuinely doesn't exist returns [];
 * a lookup that failed (timeout, server error) returns null, so a
 * temporary DNS problem is never reported as a missing protection.
 */
export async function txt(name: string): Promise<string[] | null> {
  try {
    const recs = await withTimeout(dns.resolveTxt(name), TIMEOUT_MS);
    return recs.map((r) => r.join(""));
  } catch (e) {
    return NO_RECORD.has((e as NodeJS.ErrnoException).code ?? "") ? [] : null;
  }
}

export async function mx(name: string): Promise<string[] | null> {
  try {
    const recs = await withTimeout(dns.resolveMx(name), TIMEOUT_MS);
    return recs.map((r) => r.exchange);
  } catch (e) {
    return NO_RECORD.has((e as NodeJS.ErrnoException).code ?? "") ? [] : null;
  }
}

/** Does the domain exist in public DNS at all (any NS/SOA)? */
export async function domainExists(name: string): Promise<boolean | null> {
  try {
    await withTimeout(dns.resolveSoa(name), TIMEOUT_MS);
    return true;
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code ?? "";
    if (code === "ENOTFOUND" || code === "NXDOMAIN") return false;
    if (code === "ENODATA") {
      // No SOA at this exact name (e.g. a subdomain): fall back to an address lookup.
      try {
        await withTimeout(dns.lookup(name), TIMEOUT_MS);
        return true;
      } catch {
        return false;
      }
    }
    return null;
  }
}

export async function caa(name: string): Promise<number> {
  try {
    const recs = await withTimeout(dns.resolveCaa(name), TIMEOUT_MS);
    return recs.length;
  } catch {
    return 0;
  }
}

/** Public registry data via RDAP (the modern WHOIS), through the IANA-bootstrapped rdap.org redirector. */
export async function rdap(domain: string): Promise<{ expires?: string; dnssec?: boolean } | null> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/rdap+json", "User-Agent": USER_AGENT },
      signal: controller.signal,
      redirect: "follow",
      cache: "no-store",
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > 500_000) return null;
    const data = JSON.parse(text) as {
      events?: Array<{ eventAction?: string; eventDate?: string }>;
      secureDNS?: { delegationSigned?: boolean };
    };
    const exp = data.events?.find((e) => e.eventAction === "expiration")?.eventDate;
    return { expires: exp, dnssec: data.secureDNS?.delegationSigned };
  } catch {
    return null;
  }
}
