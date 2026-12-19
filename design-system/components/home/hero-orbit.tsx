/**
 * Hero centrepiece (home redesign, 15 Dec 2026): CyberAbeer's shield at
 * the centre of slowly turning rings, with the three parts of the
 * platform in orbit. Pure vector and CSS, so it stays sharp, light and
 * on-brand (navy, teal, gold) and never looks generated. Motion is slow
 * and stops entirely for visitors who prefer reduced motion.
 */
export function HeroOrbit({ labels }: { labels: [string, string, string] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]" aria-hidden="true">
      <svg viewBox="0 0 600 600" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="ho-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1d6f82" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#0f4c5c" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#0b2530" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ho-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f4d77f" />
            <stop offset="55%" stopColor="#d4a52c" />
            <stop offset="100%" stopColor="#9c7417" />
          </linearGradient>
          <linearGradient id="ho-shield" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#123b48" />
            <stop offset="100%" stopColor="#071a22" />
          </linearGradient>
        </defs>

        <circle cx="300" cy="300" r="290" fill="url(#ho-core)" />

        {/* Outer ring: fine ticks, turns slowly clockwise */}
        <g className="origin-center motion-safe:animate-[spin_90s_linear_infinite]" style={{ transformBox: "view-box" }}>
          <circle cx="300" cy="300" r="270" fill="none" stroke="#2f8a9c" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 10" />
          <circle cx="300" cy="30" r="5" fill="#d4a52c" />
        </g>

        {/* Middle ring: long dashes, turns the other way */}
        <g className="origin-center motion-safe:animate-[spin_60s_linear_infinite_reverse]" style={{ transformBox: "view-box" }}>
          <circle cx="300" cy="300" r="205" fill="none" stroke="#5fb3c2" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="90 40 10 40" />
          <circle cx="95" cy="300" r="4" fill="#5fb3c2" />
        </g>

        {/* Inner ring: solid hairline with a gold arc */}
        <g className="origin-center motion-safe:animate-[spin_40s_linear_infinite]" style={{ transformBox: "view-box" }}>
          <circle cx="300" cy="300" r="140" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1" />
          <circle
            cx="300"
            cy="300"
            r="140"
            fill="none"
            stroke="url(#ho-gold)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="160 720"
          />
        </g>

        {/* Pulse behind the shield */}
        <circle cx="300" cy="300" r="78" fill="#2f8a9c" fillOpacity="0.18" className="origin-center motion-safe:animate-[ping_4s_cubic-bezier(0,0,0.2,1)_infinite]" style={{ transformBox: "fill-box" }} />

        {/* Shield */}
        <g transform="translate(300 300)">
          <path
            d="M0 -88 L68 -60 C68 -60 72 10 52 40 C34 68 0 88 0 88 C0 88 -34 68 -52 40 C-72 10 -68 -60 -68 -60 Z"
            fill="url(#ho-shield)"
            stroke="url(#ho-gold)"
            strokeWidth="3"
          />
          {/* Keyhole */}
          <circle cx="0" cy="-10" r="14" fill="none" stroke="url(#ho-gold)" strokeWidth="3" />
          <path d="M-6 2 L6 2 L9 34 L-9 34 Z" fill="url(#ho-gold)" />
        </g>
      </svg>

      {/* Orbit labels: HTML so they shape correctly in Arabic */}
      <span className="absolute start-[6%] top-[20%] rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
        {labels[0]}
      </span>
      <span className="absolute end-[2%] top-[46%] rounded-full border border-[#d4a52c]/40 bg-[#d4a52c]/10 px-3 py-1 text-xs font-medium text-[#f2d27a] backdrop-blur">
        {labels[1]}
      </span>
      <span className="absolute bottom-[12%] start-[18%] rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
        {labels[2]}
      </span>
    </div>
  );
}
