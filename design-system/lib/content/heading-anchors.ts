/**
 * Adds stable `id` attributes to the <h2> and <h3> headings of an
 * article body (authored HTML from the database), so each section and
 * each FAQ question can be linked directly, e.g.
 * /en/insights/some-guide#faq or a single question shared on social.
 * Google can also use in-page anchors for "jump to" links in results.
 *
 * - Headings that already have an id are left exactly as they are.
 * - Ids keep Unicode letters and digits, so Arabic headings get Arabic
 *   ids (browsers and Google handle these fine when percent-encoded).
 * - Duplicate headings get -2, -3 suffixes so every id is unique.
 * - Only the opening tag is touched; heading text and markup are not.
 */
export function slugifyHeading(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // Arabic diacritics and tatweel
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export function addHeadingIds(html: string): string {
  if (!html) return html;
  const used = new Set<string>();
  // Respect ids that are already in the body.
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) if (m[1]) used.add(m[1]);

  return html.replace(/<(h[23])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi, (full, tag: string, attrs: string | undefined, inner: string) => {
    if (attrs && /\sid\s*=/.test(attrs)) return full;
    const base = slugifyHeading(inner);
    if (!base) return full;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return `<${tag} id="${id}"${attrs ?? ""}>${inner}</${tag}>`;
  });
}
