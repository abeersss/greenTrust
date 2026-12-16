/** Link to the members-only download route (see app/api/download/route.ts). */
export function downloadHref(
  target: { file: string } | { id: string },
  locale: string,
  next: string,
): string {
  const q = new URLSearchParams("file" in target ? { file: target.file } : { id: target.id });
  q.set("l", locale);
  q.set("next", next);
  return `/api/download?${q.toString()}`;
}
