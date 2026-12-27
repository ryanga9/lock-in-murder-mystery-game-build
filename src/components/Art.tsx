// Original artwork: Blackwood Lodge in the storm, drawn as inline SVG.

export function LodgeArt() {
  const drops = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 53) % 420,
    y: (i * 97) % 240 - 60,
    l: 10 + ((i * 7) % 9),
  }));
  return (
    <svg viewBox="0 0 400 220" role="img" aria-label="A mountain lodge at night in a rainstorm, one window lit">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0f12" />
          <stop offset="1" stopColor="#2a2a2e" />
        </linearGradient>
        <radialGradient id="lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#eba63f" stopOpacity="0.55" />
          <stop offset="1" stopColor="#eba63f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="220" fill="url(#sky)" />
      <g className="lightning" opacity="0">
        <rect width="400" height="220" fill="#cfd9ea" opacity="0.35" />
        <path d="M300 0 L286 44 L298 46 L278 92 L290 60 L279 58 L292 0Z" fill="#f4f7ff" />
      </g>
      <path d="M0 150 L70 70 L120 120 L190 40 L260 115 L310 80 L400 150 V220 H0Z" fill="#1b1d21" />
      <path d="M0 175 L60 130 L130 165 L200 120 L290 170 L400 135 V220 H0Z" fill="#17191c" />
      {[20, 48, 330, 356, 378].map((x, i) => (
        <path key={x} d={`M${x} 190 l12 -${44 + (i % 3) * 10} l12 ${44 + (i % 3) * 10}z`} fill="#0f1113" />
      ))}
      <circle className="window-glow" cx="214" cy="158" r="46" fill="url(#lamp)" />
      <g fill="#0b0c0e">
        <path d="M120 190 V150 L200 104 L280 150 V190Z" />
        <path d="M108 152 L200 98 L292 152 L284 158 L200 110 L116 158Z" />
        <rect x="236" y="104" width="14" height="30" />
        <rect x="150" y="160" width="100" height="30" />
      </g>
      <g className="window-glow" fill="#eba63f">
        <rect x="205" y="148" width="18" height="22" rx="1" />
        <rect x="190" y="126" width="20" height="10" rx="1" opacity="0.5" />
      </g>
      <g fill="#3a2a12">
        <rect x="213" y="148" width="2" height="22" />
        <rect x="205" y="158" width="18" height="2" />
      </g>
      <rect x="160" y="150" width="16" height="20" rx="1" fill="#16181b" />
      <rect x="140" y="172" width="14" height="18" fill="#16181b" />
      <rect y="190" width="400" height="30" fill="#0b0c0e" />
      <g className="rain" stroke="#9fb0c4" strokeOpacity="0.28" strokeWidth="1">
        {drops.map((d, i) => (
          <line key={i} x1={d.x} y1={d.y} x2={d.x - d.l / 3} y2={d.y + d.l} />
        ))}
      </g>
    </svg>
  );
}

export function Seal({ sigil, small, dim }: { sigil: string; small?: boolean; dim?: boolean }) {
  return (
    <span className={`seal${small ? " sm" : ""}${dim ? " dim" : ""}`} aria-hidden="true">
      {sigil}
    </span>
  );
}
