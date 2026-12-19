import "server-only";

/**
 * Allowlist HTML sanitizer for newsletter campaign bodies (John, 2026-12-06).
 *
 * Campaign drafts can be written by agents (Sara, Adam) as full HTML so
 * links and images survive -- the Gmail connector rewrites every link
 * into a google.com/url redirect, which is why newsletters now go out
 * through the site's own Resend sender instead. Drafts are only
 * insertable by platform admins (RLS on newsletter_campaigns), and Dr.
 * Abeer previews every draft before it goes out, but the body is still
 * sanitized here as defense in depth before anything reaches an inbox:
 *
 *  - dangerous containers (script, style, iframe, object, form, svg ...)
 *    are removed with their contents; comments are removed
 *  - any other tag outside the allowlist is dropped, its text kept
 *  - attributes are allowlisted; on* handlers never survive
 *  - href must be https:, http: or mailto:; src must be https:
 *  - inline style is kept for email layout, but url(), expression(),
 *    @import, behavior and javascript: are rejected
 *  - every text segment is re-escaped, so the only "<" in the output
 *    belongs to a tag this function rebuilt itself
 *
 * No new dependency: the repo ships without sanitize-html/DOMPurify and
 * email HTML is a small, predictable subset.
 */

const DROP_WITH_CONTENT = [
  "script",
  "style",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "noscript",
  "template",
  "svg",
  "math",
  "form",
  "textarea",
  "select",
  "button",
  "head",
  "title",
  "xml",
];

const ALLOWED_TAGS = new Set([
  "a", "p", "br", "hr", "div", "span", "strong", "b", "em", "i", "u", "small",
  "h1", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "img",
  "table", "thead", "tbody", "tfoot", "tr", "td", "th", "center", "sup", "sub",
]);

const VOID_TAGS = new Set(["br", "hr", "img"]);

const ALLOWED_ATTRS = new Set([
  "href", "src", "alt", "title", "width", "height", "style", "align", "valign",
  "dir", "lang", "colspan", "rowspan", "cellpadding", "cellspacing", "border",
  "role", "bgcolor", "target",
]);

function decodeForCheck(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec: string) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "")
    .replace(/&newline;/gi, "")
    .replace(/[\u0000- \u007f-\u009f]/g, "")
    .toLowerCase();
}

function escapeAttr(value: string): string {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeText(value: string): string {
  return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function isSafeUrl(value: string, attr: "href" | "src"): boolean {
  const decoded = decodeForCheck(value);
  const raw = value.trim().toLowerCase();
  if (attr === "src") return raw.startsWith("https://") && decoded.startsWith("https://");
  return ["https://", "http://", "mailto:"].some((p) => raw.startsWith(p) && decoded.startsWith(p));
}

function isSafeStyle(value: string): boolean {
  const decoded = decodeForCheck(value.replace(/\\/g, ""));
  return !/(url\(|expression|@import|behavior|javascript:|-moz-binding)/.test(decoded);
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  const out: string[] = [];
  const attrRe = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = attrRe.exec(rawAttrs)) !== null) {
    const name = m[1]!.toLowerCase();
    const value = m[2] ?? m[3] ?? m[4] ?? "";
    if (!ALLOWED_ATTRS.has(name) || seen.has(name)) continue;
    if (name === "href" && (tag !== "a" || !isSafeUrl(value, "href"))) continue;
    if (name === "src" && (tag !== "img" || !isSafeUrl(value, "src"))) continue;
    if (name === "style" && !isSafeStyle(value)) continue;
    if (name === "target") {
      if (tag !== "a") continue;
      seen.add(name);
      out.push('target="_blank" rel="noopener noreferrer"');
      continue;
    }
    seen.add(name);
    out.push(`${name}="${escapeAttr(value)}"`);
  }
  return out.length ? " " + out.join(" ") : "";
}

export function sanitizeEmailHtml(input: string): string {
  let html = input.replace(/<!--[\s\S]*?(-->|$)/g, "");
  html = html.replace(/<!\[CDATA\[[\s\S]*?(\]\]>|$)/gi, "");
  html = html.replace(/<![^>]*>/g, "");
  for (const tag of DROP_WITH_CONTENT) {
    html = html.replace(new RegExp(`<${tag}\\b[\\s\\S]*?(<\\/${tag}\\s*>|$)`, "gi"), "");
    html = html.replace(new RegExp(`<\\/${tag}\\s*>`, "gi"), "");
  }

  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^>]*)?)\s*\/?>/g;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(html)) !== null) {
    out += escapeText(html.slice(last, m.index));
    last = m.index + m[0].length;
    const closing = m[1] === "/";
    const tag = m[2]!.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) continue;
    if (closing) {
      if (!VOID_TAGS.has(tag)) out += `</${tag}>`;
      continue;
    }
    const attrs = sanitizeAttributes(tag, m[3] ?? "");
    out += VOID_TAGS.has(tag) ? `<${tag}${attrs} />` : `<${tag}${attrs}>`;
  }
  out += escapeText(html.slice(last));
  return out.trim();
}
