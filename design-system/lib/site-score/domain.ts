import { domainToASCII } from "node:url";
import { isIP } from "node:net";

/**
 * Input validation for SiteScore (security rule 1): accept a domain
 * name only. To be friendly, a leading "http://" or "https://" and a
 * single trailing "/" are stripped; anything else that is not a plain
 * domain (paths, query strings, ports, credentials, IP addresses,
 * single-label names, internal suffixes) is rejected.
 * Arabic and other international domains are converted to punycode.
 */
export type DomainResult = { ok: true; domain: string } | { ok: false; reason: DomainError };
export type DomainError = "empty" | "too_long" | "not_a_domain" | "ip_not_allowed" | "internal_name";

const INTERNAL_SUFFIXES = [
  "localhost",
  "local",
  "internal",
  "intranet",
  "lan",
  "home",
  "corp",
  "private",
  "test",
  "invalid",
  "example",
  "onion",
  "arpa",
  "home.arpa",
];

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

export function normalizeDomain(raw: unknown): DomainResult {
  if (typeof raw !== "string") return { ok: false, reason: "not_a_domain" };
  let s = raw.trim();
  if (!s) return { ok: false, reason: "empty" };
  if (s.length > 300) return { ok: false, reason: "too_long" };

  s = s.replace(/^https?:\/\//i, "");
  if (s.endsWith("/")) s = s.slice(0, -1);
  if (s.endsWith(".")) s = s.slice(0, -1);

  // Anything URL-ish beyond a bare host is rejected outright.
  if (/[\/\\?#@:\s%]/.test(s)) {
    if (isIP(s.replace(/^\[|\]$/g, ""))) return { ok: false, reason: "ip_not_allowed" };
    return { ok: false, reason: "not_a_domain" };
  }
  if (isIP(s)) return { ok: false, reason: "ip_not_allowed" };

  const ascii = domainToASCII(s.toLowerCase());
  if (!ascii) return { ok: false, reason: "not_a_domain" };
  if (ascii.length > 253) return { ok: false, reason: "too_long" };
  // Numeric-only hosts such as "2130706433" or "127.1" are IP tricks.
  if (/^[0-9.]+$/.test(ascii) || /^0x/i.test(ascii)) return { ok: false, reason: "ip_not_allowed" };

  let labels = ascii.split(".");
  // "www.example.com" → "example.com": email and registry records live on
  // the main name, and the page check tries www. on its own.
  if (labels[0] === "www" && labels.length > 2) labels = labels.slice(1);
  if (labels.length < 2) return { ok: false, reason: "not_a_domain" };
  if (!labels.every((l) => LABEL.test(l))) return { ok: false, reason: "not_a_domain" };
  if (!TLD.test(labels[labels.length - 1]!)) return { ok: false, reason: "not_a_domain" };

  const lastTwo = labels.slice(-2).join(".");
  const last = labels[labels.length - 1]!;
  if (INTERNAL_SUFFIXES.includes(last) || INTERNAL_SUFFIXES.includes(lastTwo)) {
    return { ok: false, reason: "internal_name" };
  }

  return { ok: true, domain: labels.join(".") };
}
