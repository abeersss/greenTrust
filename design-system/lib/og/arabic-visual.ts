/**
 * Arabic for the Open Graph image renderer (2026-12-10).
 *
 * next/og (Satori) has no Arabic shaping and no right-to-left layout:
 * letters came out unjoined and words in reverse order on shared
 * certificates and badges. This converts a single line of text into
 * "visual order" with Arabic presentation forms, so Satori can draw it
 * left-to-right and it reads correctly. Use only for single lines
 * (set whiteSpace: "nowrap"); the font must contain the Arabic
 * presentation forms: use public/fonts/og-cairo-*.ttf, a Cairo build
 * with the isolated forms mapped in.
 */

// [isolated, final, initial, medial]; right-joining letters have no initial/medial.
const FORMS: Record<string, [number, number, number?, number?]> = {
  "ء": [0xfe80, 0xfe80],
  "آ": [0xfe81, 0xfe82],
  "أ": [0xfe83, 0xfe84],
  "ؤ": [0xfe85, 0xfe86],
  "إ": [0xfe87, 0xfe88],
  "ئ": [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c],
  "ا": [0xfe8d, 0xfe8e],
  "ب": [0xfe8f, 0xfe90, 0xfe91, 0xfe92],
  "ة": [0xfe93, 0xfe94],
  "ت": [0xfe95, 0xfe96, 0xfe97, 0xfe98],
  "ث": [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c],
  "ج": [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0],
  "ح": [0xfea1, 0xfea2, 0xfea3, 0xfea4],
  "خ": [0xfea5, 0xfea6, 0xfea7, 0xfea8],
  "د": [0xfea9, 0xfeaa],
  "ذ": [0xfeab, 0xfeac],
  "ر": [0xfead, 0xfeae],
  "ز": [0xfeaf, 0xfeb0],
  "س": [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4],
  "ش": [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8],
  "ص": [0xfeb9, 0xfeba, 0xfebb, 0xfebc],
  "ض": [0xfebd, 0xfebe, 0xfebf, 0xfec0],
  "ط": [0xfec1, 0xfec2, 0xfec3, 0xfec4],
  "ظ": [0xfec5, 0xfec6, 0xfec7, 0xfec8],
  "ع": [0xfec9, 0xfeca, 0xfecb, 0xfecc],
  "غ": [0xfecd, 0xfece, 0xfecf, 0xfed0],
  "ف": [0xfed1, 0xfed2, 0xfed3, 0xfed4],
  "ق": [0xfed5, 0xfed6, 0xfed7, 0xfed8],
  "ك": [0xfed9, 0xfeda, 0xfedb, 0xfedc],
  "ل": [0xfedd, 0xfede, 0xfedf, 0xfee0],
  "م": [0xfee1, 0xfee2, 0xfee3, 0xfee4],
  "ن": [0xfee5, 0xfee6, 0xfee7, 0xfee8],
  "ه": [0xfee9, 0xfeea, 0xfeeb, 0xfeec],
  "و": [0xfeed, 0xfeee],
  "ى": [0xfeef, 0xfef0],
  "ي": [0xfef1, 0xfef2, 0xfef3, 0xfef4],
};
// Lam + alef ligatures: [isolated, final]
const LAM_ALEF: Record<string, [number, number]> = {
  "آ": [0xfef5, 0xfef6],
  "أ": [0xfef7, 0xfef8],
  "إ": [0xfef9, 0xfefa],
  "ا": [0xfefb, 0xfefc],
};
const isHaraka = (c: string) => /[ً-ٰٟ]/.test(c);
const isArabicChar = (c: string) => /[\u0600-\u065f\u066a-\u06ef\u06fa-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/.test(c);
const dual = (c: string) => FORMS[c]?.[2] !== undefined;

export function hasArabic(s: string): boolean {
  return /[؀-ۿ]/.test(s);
}

function shapeRun(run: string): string {
  // Drop harakat (diacritics); they cannot be positioned without a shaper.
  const chars = [...run].filter((c) => !isHaraka(c) && c !== "ـ");
  const out: string[] = [];
  for (let i = 0; i < chars.length; i += 1) {
    const c = chars[i] ?? "";
    const f = FORMS[c];
    if (!f) {
      out.push(c);
      continue;
    }
    const prev = i > 0 ? (chars[i - 1] ?? "") : "";
    const joinsPrev = prev !== "" && dual(prev);
    const after = chars[i + 1] ?? "";
    const lig = c === "\u0644" ? LAM_ALEF[after] : undefined;
    if (lig) {
      out.push(String.fromCharCode(joinsPrev ? lig[1] : lig[0]));
      i += 1;
      continue;
    }
    const next = after;
    const joinsNext = dual(c) && next !== "" && FORMS[next] !== undefined;
    let code: number;
    if (joinsPrev && joinsNext) code = f[3]!;
    else if (joinsPrev) code = f[1];
    else if (joinsNext) code = f[2]!;
    else code = f[0];
    out.push(String.fromCharCode(code));
  }
  return out.join("");
}

/** One line of mixed Arabic/Latin text, in left-to-right visual order. */
export function arabicVisual(text: string): string {
  if (!hasArabic(text)) return text;
  // Runs of Arabic letters vs everything else. Neutral characters
  // (punctuation) stay with the run before them; spaces between runs
  // are recorded separately so they survive the reversal.
  const runs: { ar: boolean; s: string; spaceBefore: boolean }[] = [];
  let pendingSpace = false;
  for (const ch of [...text]) {
    if (ch === " ") {
      const last = runs[runs.length - 1];
      if (last && last.ar) last.s += ch; // spaces inside an Arabic phrase
      else pendingSpace = true;
      continue;
    }
    const letter = isArabicChar(ch) || isHaraka(ch);
    const neutral = !letter && !/[A-Za-z0-9\u0660-\u0669]/.test(ch);
    const last = runs[runs.length - 1];
    if (last && (last.ar === letter || neutral) && !pendingSpace) {
      last.s += ch;
    } else if (last && last.ar === letter && pendingSpace && !neutral) {
      last.s += " " + ch;
    } else {
      runs.push({ ar: letter, s: ch, spaceBefore: pendingSpace });
    }
    pendingSpace = false;
  }
  // Trailing spaces inside Arabic runs belong between runs.
  for (let i = 0; i < runs.length; i += 1) {
    const r = runs[i]!;
    if (r.ar && r.s.endsWith(" ")) {
      r.s = r.s.replace(/ +$/, "");
      const nextRun = runs[i + 1];
      if (nextRun) nextRun.spaceBefore = true;
    }
  }
  const mirror = (c: string) => (c === "(" ? ")" : c === ")" ? "(" : c);
  const parts: string[] = [];
  for (let i = runs.length - 1; i >= 0; i -= 1) {
    const r = runs[i]!;
    parts.push(r.ar ? [...shapeRun(r.s)].reverse().map(mirror).join("") : r.s);
    if (i > 0 && r.spaceBefore) parts.push(" ");
  }
  return parts.join("");
}
