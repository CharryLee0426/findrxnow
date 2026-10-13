/* Decorative vector illustrations for the "Engineered for your body" cards. */

function Shadow() {
  return <ellipse cx="110" cy="206" rx="70" ry="9" fill="#1e3a8a" opacity="0.12" />;
}

const round = (value: number) => Number(value.toFixed(2));

/** Precomputed with rounding so server and browser trig results match during hydration. */
const STOPWATCH_TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2;
  const long = i % 5 === 0;
  return {
    long,
    x1: round(110 + Math.sin(angle) * (long ? 60 : 64)),
    y1: round(118 - Math.cos(angle) * (long ? 60 : 64)),
    x2: round(110 + Math.sin(angle) * 69),
    y2: round(118 - Math.cos(angle) * 69),
  };
});

export function StopwatchArt() {
  const ex = 174;
  const ey = 118;
  return (
    <svg viewBox="0 0 220 220" className="h-52 w-52" aria-hidden="true">
      <defs>
        <linearGradient id="sw-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f6fb" />
          <stop offset="0.5" stopColor="#c9d0de" />
          <stop offset="1" stopColor="#8e98ad" />
        </linearGradient>
        <linearGradient id="sw-arc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b6cf6" />
          <stop offset="1" stopColor="#ff6a3d" />
        </linearGradient>
        <radialGradient id="sw-face" cx="0.4" cy="0.35">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e8edf7" />
        </radialGradient>
      </defs>
      <Shadow />
      <rect x="98" y="20" width="24" height="16" rx="4" fill="url(#sw-ring)" />
      <rect x="104" y="12" width="12" height="10" rx="3" fill="#9aa4b8" />
      <rect x="150" y="34" width="14" height="10" rx="3" fill="#b4bccb" transform="rotate(40 157 39)" />
      <circle cx="110" cy="118" r="84" fill="url(#sw-ring)" />
      <circle cx="110" cy="118" r="74" fill="url(#sw-face)" />
      {STOPWATCH_TICKS.map(({ long, ...line }, i) => (
        <line key={i} {...line} stroke={long ? "#5b6478" : "#b8c0cf"} strokeWidth={long ? 2 : 1} />
      ))}
      <path d={`M110 54 A64 64 0 0 1 ${ex} ${ey}`} fill="none" stroke="url(#sw-arc)" strokeWidth="9" strokeLinecap="round" />
      <line x1="110" y1="118" x2={ex - 8} y2={ey} stroke="#0b1020" strokeWidth="3" strokeLinecap="round" />
      <circle cx="110" cy="118" r="6" fill="#0b1020" />
      <text x="110" y="152" textAnchor="middle" fontSize="20" fontWeight="800" fill="#0b1020" fontFamily="var(--font-manrope)">
        15
      </text>
      <text x="110" y="165" textAnchor="middle" fontSize="8" fontWeight="700" letterSpacing="2" fill="#6b7286">
        MIN
      </text>
    </svg>
  );
}

export function PlateArt() {
  return (
    <svg viewBox="0 0 220 220" className="h-52 w-52" aria-hidden="true">
      <defs>
        <radialGradient id="pl-plate" cx="0.45" cy="0.4">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.75" stopColor="#f1f4fa" />
          <stop offset="1" stopColor="#d9dfeb" />
        </radialGradient>
        <linearGradient id="pl-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b6cf6" />
          <stop offset="1" stopColor="#1d4fd8" />
        </linearGradient>
        <linearGradient id="pl-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c3cad8" />
          <stop offset="1" stopColor="#8f99ad" />
        </linearGradient>
      </defs>
      <Shadow />
      <rect x="18" y="56" width="8" height="120" rx="4" fill="url(#pl-metal)" />
      <rect x="14" y="46" width="2.5" height="34" rx="1.2" fill="#a7b0c2" />
      <rect x="20.7" y="46" width="2.5" height="34" rx="1.2" fill="#a7b0c2" />
      <rect x="27.5" y="46" width="2.5" height="34" rx="1.2" fill="#a7b0c2" />
      <path d="M196 50c8 10 8 40 0 60v66a4 4 0 0 1-8 0V50a4 4 0 0 1 8 0Z" fill="url(#pl-metal)" />
      <circle cx="110" cy="118" r="78" fill="url(#pl-plate)" />
      <circle cx="110" cy="118" r="56" fill="none" stroke="#dfe4ee" strokeWidth="2" />
      <ellipse cx="94" cy="112" rx="26" ry="18" fill="#c8794a" />
      <ellipse cx="94" cy="108" rx="22" ry="13" fill="#e09a63" />
      <path d="M118 128c10-8 24-6 30 2" stroke="#7aa65a" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M116 138c12-4 22-2 28 4" stroke="#93bf72" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="158" cy="72" r="22" fill="url(#pl-badge)" />
      <path d="m148 72 7 7 13-14" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function WindowArt({ days }: { days: string[] }) {
  return (
    <svg viewBox="0 0 220 220" className="h-52 w-52" aria-hidden="true">
      <defs>
        <linearGradient id="wa-bar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#22b5a6" />
          <stop offset="0.5" stopColor="#3b6cf6" />
          <stop offset="1" stopColor="#ff6a3d" />
        </linearGradient>
        <linearGradient id="wa-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef2f9" />
        </linearGradient>
      </defs>
      <Shadow />
      <rect x="22" y="40" width="176" height="150" rx="20" fill="url(#wa-card)" stroke="#dfe4ee" />
      <rect x="22" y="40" width="176" height="34" rx="20" fill="#0b1020" />
      <rect x="22" y="58" width="176" height="16" fill="#0b1020" />
      {days.slice(0, 3).map((day, i) => (
        <g key={day}>
          <text
            x={51 + i * 59}
            y={62}
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            letterSpacing="1.5"
            fill="#ffffff"
          >
            {day}
          </text>
          {i > 0 && <line x1={22 + i * 59} y1="80" x2={22 + i * 59} y2="182" stroke="#e3e8f1" />}
        </g>
      ))}
      <rect x="34" y="104" width="152" height="18" rx="9" fill="#e6ebf4" />
      <rect x="34" y="104" width="152" height="18" rx="9" fill="url(#wa-bar)" />
      <circle cx="34" cy="113" r="11" fill="#ffffff" stroke="#22b5a6" strokeWidth="3" />
      <circle cx="186" cy="113" r="11" fill="#ffffff" stroke="#ff6a3d" strokeWidth="3" />
      <text x="110" y="160" textAnchor="middle" fontSize="30" fontWeight="800" fill="#0b1020" fontFamily="var(--font-manrope)">
        36h
      </text>
    </svg>
  );
}
