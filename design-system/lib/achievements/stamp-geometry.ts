/**
 * Shared geometry for the CyberAbeer medal stamp (2026-12-10, founder
 * instruction: the badges and medals must carry the same professional
 * CyberAbeer gold stamp as the certificates). Used by the on-site
 * <AchievementMedal> and by the badge share image, so what people see
 * in their account is exactly what they share.
 */
export const STAMP_CX = 50;
export const STAMP_CY = 48;

/** Scalloped seal edge: 60 points alternating between two radii. */
export function scallopPoints(outer = 46, inner = 42.5, count = 60): string {
  const pts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push(`${(STAMP_CX + r * Math.cos(a)).toFixed(2)},${(STAMP_CY + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

/** Closed circle path for the ring text, starting at the left so the text reads over the top. */
export function ringPath(r = 35.5): string {
  return `M${STAMP_CX - r},${STAMP_CY} a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 ${-2 * r},0`;
}

export function ringText(arcText: string): string {
  return `${arcText.toUpperCase()} · VERIFIED · CYBERABEER.COM ·`;
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Standalone SVG string of the unlocked stamp (shield + tick in place of
 * the per-achievement symbol), for the OG/share image renderer.
 */
export function stampSvgString({ number, arcText = "CYBERABEER" }: { number: string; arcText?: string }): string {
  const fs = number.length <= 2 ? 15 : number.length <= 4 ? 12 : 9.5;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="400" height="480">
<defs>
<radialGradient id="g" cx="35%" cy="30%" r="75%"><stop offset="0%" stop-color="#fbe7a1"/><stop offset="45%" stop-color="#d4a52c"/><stop offset="100%" stop-color="#8a6212"/></radialGradient>
<path id="ring" d="${ringPath()}"/>
</defs>
<path d="M30 74 L30 117 L42 109 L42 74 Z" fill="#0f4c5c"/><path d="M70 74 L70 117 L58 109 L58 74 Z" fill="#0f4c5c"/>
<path d="M36 74 L36 113 L50 104 L64 113 L64 74 Z" fill="#c9a227" stroke="#7a5f0d" stroke-width="0.8"/>
<polygon points="${scallopPoints()}" fill="url(#g)" stroke="#7a5f0d" stroke-width="0.8"/>
<circle cx="50" cy="48" r="40" fill="none" stroke="#fff4c9" stroke-opacity="0.75" stroke-width="0.8"/>
<circle cx="50" cy="48" r="31" fill="none" stroke="#fff4c9" stroke-opacity="0.75" stroke-width="0.8"/>
<text fill="#3d2a05" font-size="5.6" font-weight="700" font-family="Arial, Helvetica, sans-serif"><textPath href="#ring" startOffset="0" textLength="216" lengthAdjust="spacing">${esc(ringText(arcText))}</textPath></text>
<circle cx="50" cy="48" r="27" fill="#0f4c5c" stroke="#f4d675" stroke-width="1"/>
<path d="M50 30 l9 3.2 v5.8 c0 5.3-3.7 9-9 11.2 c-5.3-2.2-9-5.9-9-11.2 v-5.8 z" fill="#f4d675"/>
<path d="M46.2 39.5 l2.7 2.7 l5.4-5.9" fill="none" stroke="#0f4c5c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
<text x="50" y="65" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#ffffff" font-family="Arial, Helvetica, sans-serif">${esc(number || "★")}</text>
</svg>`;
}
