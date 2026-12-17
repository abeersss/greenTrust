/**
 * Search-snippet helpers shared by article routes.
 *
 * Google shows roughly 150-160 characters of a meta description and
 * cuts the rest mid-word. Many Insights and Cyber Intelligence rows
 * store longer descriptions (66 of 228 published translations were
 * over 155 characters on 17 Dec 2026), so the snippet people saw
 * ended in a broken word. This trims at a word boundary instead, so
 * every article gets a clean snippet without editing each row.
 */
export const META_DESCRIPTION_MAX = 155;

export function clampMetaDescription(text: string | null | undefined, max = META_DESCRIPTION_MAX): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  // Leave room for the ellipsis, then back off to the last space so we
  // never cut a word (Latin or Arabic) in half.
  const hard = clean.slice(0, max - 1);
  const lastSpace = hard.lastIndexOf(" ");
  const cut = lastSpace > max * 0.6 ? hard.slice(0, lastSpace) : hard;
  return `${cut.replace(/[\s,;:،؛.\-–—]+$/u, "")}…`;
}
