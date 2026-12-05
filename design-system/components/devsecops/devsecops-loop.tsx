/**
 * Live DevSecOps loop (2026-12-05, CEO instruction: the page must be
 * visual and alive "before reading it"). An infinity loop, Dev on the
 * left and Ops on the right, with the security shield at the centre.
 * Glowing "changes" travel around the loop and each stage lights up as
 * a change passes it. Pure SVG + SMIL: no script, CSP-safe.
 */
const LOOP =
  "M300,160 C240,70 80,70 80,160 C80,250 240,250 300,160 C360,70 520,70 520,160 C520,250 360,250 300,160";

type Stage = { x: number; y: number; at: number; en: string; ar: string; dx: number; dy: number };
const STAGES: Stage[] = [
  { x: 168, y: 92, at: 0.125, en: "Plan", ar: "التخطيط", dx: 0, dy: -24 },
  { x: 80, y: 160, at: 0.25, en: "Code", ar: "الشيفرة", dx: 0, dy: 38 },
  { x: 168, y: 228, at: 0.375, en: "Build", ar: "البناء", dx: 0, dy: 40 },
  { x: 432, y: 92, at: 0.625, en: "Test", ar: "الاختبار", dx: 0, dy: -24 },
  { x: 520, y: 160, at: 0.75, en: "Release", ar: "الإطلاق", dx: 0, dy: 38 },
  { x: 432, y: 228, at: 0.875, en: "Operate", ar: "التشغيل", dx: 0, dy: 40 },
];
const DUR = 6;
const PACKETS = [0, 2, 4];

export function DevSecOpsLoop({ locale }: { locale: "en" | "ar" }) {
  const ar = locale === "ar";
  // Same fonts as the rest of the site: Cairo for Arabic display text, Inter for English.
  const font = ar ? "var(--font-arabic-display), Cairo, Tahoma, sans-serif" : "var(--font-latin-body), Inter, Arial, sans-serif";
  return (
    <svg
      viewBox="0 0 600 300"
      className="h-auto w-full"
      role="img"
      aria-label={
        ar
          ? "حلقة DevSecOps: التخطيط والشيفرة والبناء ثم الاختبار والإطلاق والتشغيل، والأمن في المركز"
          : "The DevSecOps loop: plan, code and build, then test, release and operate, with security at the centre"
      }
    >
      <defs>
        <linearGradient id="dso-stroke" x1="0" x2="1">
          <stop offset="0" stopColor="#1f7a8c" />
          <stop offset="0.5" stopColor="#d4a52c" />
          <stop offset="1" stopColor="#7fd1c4" />
        </linearGradient>
        <radialGradient id="dso-pkt">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.4" stopColor="#7fd1c4" />
          <stop offset="1" stopColor="#7fd1c4" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="dso-core">
          <stop offset="0" stopColor="#d4a52c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#d4a52c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="600" height="300" rx="24" fill="#071419" />
      {/* faint grid */}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={`v${i}`} x1={i * 60} y1="0" x2={i * 60} y2="300" stroke="#7fd1c4" strokeOpacity="0.05" />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 60} x2="600" y2={i * 60} stroke="#7fd1c4" strokeOpacity="0.05" />
      ))}

      <text x="168" y="166" textAnchor="middle" fill="#7fd1c4" fillOpacity="0.22" style={{ fontFamily: font }} fontSize="34" fontWeight="700">
        DEV
      </text>
      <text x="432" y="166" textAnchor="middle" fill="#7fd1c4" fillOpacity="0.22" style={{ fontFamily: font }} fontSize="34" fontWeight="700">
        OPS
      </text>

      <path d={LOOP} fill="none" stroke="#7fd1c4" strokeOpacity="0.12" strokeWidth="18" strokeLinecap="round" />
      <path d={LOOP} fill="none" stroke="url(#dso-stroke)" strokeWidth="4" strokeDasharray="10 8">
        <animate attributeName="stroke-dashoffset" from="0" to="-180" dur="3s" repeatCount="indefinite" />
      </path>

      {/* stages */}
      {STAGES.map((s) => (
        <g key={s.en}>
          <circle cx={s.x} cy={s.y} r="11" fill="#0b1418" stroke="#7fd1c4" strokeWidth="3" />
          <circle cx={s.x} cy={s.y} r="5" fill="#7fd1c4" opacity="0.25">
            {PACKETS.map((b) => (
              <animate
                key={b}
                attributeName="opacity"
                values="0.25;0.25;1;0.25;0.25"
                keyTimes={`0;${Math.max(0.001, s.at - 0.03).toFixed(3)};${s.at};${Math.min(0.999, s.at + 0.08).toFixed(3)};1`}
                dur={`${DUR}s`}
                begin={`${b}s`}
                repeatCount="indefinite"
                additive="replace"
              />
            ))}
          </circle>
          <circle cx={s.x} cy={s.y} r="11" fill="none" stroke="#7fd1c4" strokeOpacity="0">
            <animate
              attributeName="r"
              values="11;11;24;24"
              keyTimes={`0;${s.at};${Math.min(0.999, s.at + 0.1).toFixed(3)};1`}
              dur={`${DUR / 3}s`}
              begin={`${(s.at * DUR) % (DUR / 3)}s`}
              repeatCount="indefinite"
            />
            <animate
              attributeName="stroke-opacity"
              values="0;0;0.7;0;0"
              keyTimes={`0;${Math.max(0.001, s.at - 0.001).toFixed(3)};${s.at};${Math.min(0.999, s.at + 0.1).toFixed(3)};1`}
              dur={`${DUR / 3}s`}
              begin={`${(s.at * DUR) % (DUR / 3)}s`}
              repeatCount="indefinite"
            />
          </circle>
          <text
            x={s.x + s.dx}
            y={s.y + s.dy}
            textAnchor={s.dx < 0 ? "end" : s.dx > 0 ? "start" : "middle"}
            fill="#f2efe8"
            style={{ fontFamily: font }}
            fontSize="21"
            fontWeight="600"
          >
            {ar ? s.ar : s.en}
          </text>
        </g>
      ))}

      {/* changes travelling the loop */}
      {PACKETS.map((b) => (
        <g key={b}>
          <circle r="12" fill="url(#dso-pkt)">
            <animateMotion dur={`${DUR}s`} begin={`${b}s`} repeatCount="indefinite" path={LOOP} />
          </circle>
          <circle r="3.5" fill="#ffffff">
            <animateMotion dur={`${DUR}s`} begin={`${b}s`} repeatCount="indefinite" path={LOOP} />
          </circle>
        </g>
      ))}

      {/* security core */}
      <circle cx="300" cy="160" r="46" fill="url(#dso-core)">
        <animate attributeName="r" values="40;52;40" dur="2s" repeatCount="indefinite" />
      </circle>
      <path d="M300 128 l24 8 v17 c0 16 -10 26 -24 33 c-14 -7 -24 -17 -24 -33 v-17 z" fill="#154d5b" stroke="#d4a52c" strokeWidth="2.5" />
      <path d="M290 157 l7 7 l13 -14" fill="none" stroke="#d4a52c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <text x="300" y="212" textAnchor="middle" fill="#d4a52c" style={{ fontFamily: font }} fontSize="15" fontWeight="700" letterSpacing={ar ? 0 : 2}>
        {ar ? "الأمن" : "SEC"}
      </text>
    </svg>
  );
}
