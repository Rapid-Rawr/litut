/**
 * Decorative Galaxy x Calculus visual elements (coordinate nebula backdrop, constellation hero, and per-chapter math motifs).
 */

const FLOATING_FORMULAS: ReadonlyArray<{
  text: string;
  className: string;
}> = [
  { text: "lim x→c f(x) = L", className: "top-24 right-10 rotate-[-6deg]" },
  { text: "f′(x) = dy/dx", className: "top-1/3 left-72 rotate-[5deg]" },
  { text: "d/dx (sin x) = cos x", className: "bottom-28 right-14 rotate-[4deg]" },
  { text: "d/dx (eˣ) = eˣ", className: "bottom-14 left-72 rotate-[-4deg]" },
  { text: "m = Δy / Δx", className: "top-2/3 right-1/4 rotate-[-5deg]" },
];

const STAR_POINTS: ReadonlyArray<{ cx: number; cy: number; r: number; delay: string }> = [
  { cx: 8, cy: 14, r: 1.4, delay: "0s" },
  { cx: 22, cy: 42, r: 1.0, delay: "1.2s" },
  { cx: 38, cy: 18, r: 1.6, delay: "0.6s" },
  { cx: 56, cy: 68, r: 1.2, delay: "2.1s" },
  { cx: 71, cy: 25, r: 1.8, delay: "0.3s" },
  { cx: 84, cy: 52, r: 1.1, delay: "1.7s" },
  { cx: 92, cy: 16, r: 1.5, delay: "0.9s" },
  { cx: 64, cy: 86, r: 1.3, delay: "1.4s" },
  { cx: 29, cy: 82, r: 1.5, delay: "2.4s" },
  { cx: 14, cy: 64, r: 1.2, delay: "0.8s" },
];

/**
 * Full-viewport non-interactive galaxy nebula, subtle coordinate grid, twinkling stars, and floating calculus glyphs.
 */
export function CosmicBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="bg-graph absolute inset-0 opacity-35" />

      <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-3xl" />

      <svg
        className="absolute inset-0 h-full w-full opacity-70"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {STAR_POINTS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.cx}
            cy={star.cy}
            r={star.r * 0.16}
            fill="#e9d5ff"
            className="animate-twinkle"
            style={{ animationDelay: star.delay }}
          />
        ))}
      </svg>

      {FLOATING_FORMULAS.map((item) => (
        <span
          key={item.text}
          className={`absolute hidden font-mono text-xs tracking-wide text-purple-300/15 lg:block ${item.className}`}
        >
          {item.text}
        </span>
      ))}
    </div>
  );
}

/**
 * Hero graphic combining cosmic orbits/stars with secant-to-tangent derivative geometry.
 */
export function CalculusConstellationGraphic() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden h-44 w-64 shrink-0 items-center justify-center sm:flex"
    >
      <div className="absolute inset-2 rounded-full border border-purple-200/20" />
      <div className="absolute inset-6 rounded-full border border-dashed border-purple-200/20" />

      <svg viewBox="0 0 240 165" className="relative h-full w-full drop-shadow">
        <defs>
          <linearGradient id="curveGlow" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ddd6fe" />
            <stop offset="100%" stopColor="#f5d0fe" />
          </linearGradient>
        </defs>

        {/* Coordinate axes */}
        <line
          x1="22"
          y1="138"
          x2="220"
          y2="138"
          stroke="rgba(233,213,255,0.35)"
          strokeWidth="1.2"
        />
        <line x1="34" y1="150" x2="34" y2="18" stroke="rgba(233,213,255,0.35)" strokeWidth="1.2" />

        {/* Constellation stars */}
        <circle cx="48" cy="30" r="2" fill="#f5d0fe" />
        <circle cx="198" cy="32" r="2.2" fill="#e9d5ff" />
        <circle cx="212" cy="96" r="1.6" fill="#c4b5fd" />
        <circle cx="72" cy="52" r="1.4" fill="#ffffff" />

        {/* Curve y = f(x) */}
        <path
          d="M36 126 Q116 126 196 34"
          fill="none"
          stroke="url(#curveGlow)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Secant line */}
        <line
          x1="54"
          y1="112"
          x2="196"
          y2="48"
          stroke="#e9d5ff"
          strokeWidth="1.6"
          strokeDasharray="5 4"
          opacity="0.8"
        />

        {/* Tangent line */}
        <line x1="78" y1="128" x2="210" y2="46" stroke="#67e8f9" strokeWidth="2" opacity="0.95" />

        {/* Limit / tangent point halo */}
        <circle cx="142" cy="88" r="8" fill="rgba(103,232,249,0.22)" />
        <circle cx="142" cy="88" r="3.8" fill="#67e8f9" stroke="#ffffff" strokeWidth="1.5" />

        {/* Mathematical annotations */}
        <text x="150" y="26" fill="#ffffff" fontSize="14" fontFamily="JetBrains Mono, monospace">
          f′(x)
        </text>
        <text x="42" y="155" fill="#e9d5ff" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          lim h → 0
        </text>
        <text x="166" y="128" fill="#a5f3fc" fontSize="10" fontFamily="JetBrains Mono, monospace">
          dy/dx
        </text>
      </svg>
    </div>
  );
}

/**
 * Per-chapter inline SVG calculus motif displayed in each Bab card on the Materi home view.
 */
export function ChapterMathMotif({ chapterNumber }: { chapterNumber: number }) {
  if (chapterNumber === 1) {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 48" className="h-11 w-28 shrink-0 opacity-80">
        <line x1="8" y1="40" x2="112" y2="40" stroke="rgba(196,181,253,0.35)" strokeWidth="1" />
        <path
          d="M14 34 Q42 18 58 20"
          fill="none"
          stroke="#c4b5fd"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M66 20 Q84 22 106 10"
          fill="none"
          stroke="#a78bfa"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="62" cy="20" r="4" fill="#150e2e" stroke="#67e8f9" strokeWidth="2" />
        <text x="72" y="36" fill="#ddd6fe" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          lim x→c
        </text>
      </svg>
    );
  }

  if (chapterNumber === 2) {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 48" className="h-11 w-28 shrink-0 opacity-80">
        <circle cx="24" cy="24" r="2.2" fill="#818cf8" />
        <circle cx="62" cy="12" r="2.2" fill="#c4b5fd" />
        <circle cx="96" cy="26" r="2.2" fill="#67e8f9" />
        <path
          d="M24 24 L62 12 L96 26"
          fill="none"
          stroke="rgba(165,180,252,0.45)"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />
        <text x="12" y="42" fill="#c7d2fe" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          nxⁿ⁻¹ · eˣ · cos x
        </text>
      </svg>
    );
  }

  if (chapterNumber === 3) {
    return (
      <svg aria-hidden="true" viewBox="0 0 120 48" className="h-11 w-28 shrink-0 opacity-80">
        <path
          d="M10 38 C28 6, 46 6, 60 24 C74 42, 92 42, 110 10"
          fill="none"
          stroke="#f0abfc"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line x1="22" y1="14" x2="50" y2="14" stroke="#67e8f9" strokeWidth="1.5" />
        <circle cx="36" cy="14" r="3" fill="#f0abfc" stroke="#ffffff" strokeWidth="1" />
        <circle cx="84" cy="34" r="3" fill="#67e8f9" stroke="#ffffff" strokeWidth="1" />
        <text x="68" y="14" fill="#f5d0fe" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
          f′(c)=0
        </text>
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 120 48" className="h-11 w-28 shrink-0 opacity-80">
      <path
        d="M12 40 Q56 -2 100 40"
        fill="none"
        stroke="#67e8f9"
        strokeWidth="2"
        strokeDasharray="4 2"
      />
      <circle cx="56" cy="19" r="3.2" fill="#e9d5ff" />
      <rect
        x="82"
        y="14"
        width="18"
        height="14"
        rx="2"
        fill="none"
        stroke="#c084fc"
        strokeWidth="1.4"
      />
      <text x="14" y="14" fill="#a5f3fc" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
        h(t), Vₘₐₓ
      </text>
    </svg>
  );
}
