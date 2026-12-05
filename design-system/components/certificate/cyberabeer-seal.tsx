/**
 * CyberAbeer gold stamp (2026-12-05, founder instruction: "we have to
 * have our own ... gold stamp ... that shows cyberabeer.com and shows
 * what is achieved"). Pure SVG so it renders crisply on screen, in
 * print and in screenshots, with no image request. The ring text is
 * always Latin ("CYBERABEER · VERIFIED · cyberabeer.com") so the stamp
 * reads the same on English and Arabic certificates; the centre line
 * names the achievement in the page's language.
 */
export function CyberAbeerSeal({
  achievement,
  size = 132,
  idSuffix = "seal",
}: {
  /** One or two short words, e.g. "AI-SAFE SHARER". */
  achievement: string;
  size?: number;
  /** Keeps SVG ids unique if more than one seal is on a page. */
  idSuffix?: string;
}) {
  const ringId = `ca-ring-${idSuffix}`;
  const goldId = `ca-gold-${idSuffix}`;
  // Scalloped outer edge: 36 points alternating between two radii.
  const points: string[] = [];
  for (let i = 0; i < 72; i += 1) {
    const angle = (Math.PI * 2 * i) / 72 - Math.PI / 2;
    const r = i % 2 === 0 ? 98 : 91;
    points.push(`${(100 + r * Math.cos(angle)).toFixed(2)},${(100 + r * Math.sin(angle)).toFixed(2)}`);
  }
  const words = achievement.split(" ");
  const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [achievement];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={`CyberAbeer verified seal: ${achievement}. cyberabeer.com`}
      className="drop-shadow-md"
    >
      <defs>
        <radialGradient id={goldId} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#fbe7a1" />
          <stop offset="45%" stopColor="#d4a52c" />
          <stop offset="100%" stopColor="#8a6212" />
        </radialGradient>
        <path id={ringId} d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0" />
      </defs>
      <polygon points={points.join(" ")} fill={`url(#${goldId})`} />
      <circle cx="100" cy="100" r="84" fill="none" stroke="#fff4c9" strokeOpacity="0.7" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="50" fill="none" stroke="#fff4c9" strokeOpacity="0.7" strokeWidth="1.5" />
      <text fill="#3d2a05" fontSize="13" fontWeight="700" letterSpacing="2.2" fontFamily="Arial, Helvetica, sans-serif">
        <textPath href={`#${ringId}`} startOffset="0">
          CYBERABEER · VERIFIED · CYBERABEER.COM ·
        </textPath>
      </text>
      {/* Shield */}
      <path
        d="M100 62 l17 6 v11 c0 10-7 17-17 21 c-10-4-17-11-17-21 v-11 z"
        fill="#3d2a05"
        fillOpacity="0.9"
      />
      <path d="M93 80 l5 5 l10-11" fill="none" stroke="#fbe7a1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {lines.map((line, i) => (
        <text
          key={line}
          x="100"
          y={lines.length === 1 ? 122 : 116 + i * 13}
          textAnchor="middle"
          fill="#3d2a05"
          fontSize="11.5"
          fontWeight="800"
          letterSpacing="0.6"
          fontFamily="Arial, Helvetica, sans-serif"
        >
          {line}
        </text>
      ))}
      <text x="100" y="141" textAnchor="middle" fill="#3d2a05" fontSize="8" fontWeight="700" letterSpacing="1" fontFamily="Arial, Helvetica, sans-serif">
        ★ ★ ★
      </text>
    </svg>
  );
}
