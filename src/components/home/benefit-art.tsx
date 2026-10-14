import Image from "next/image";
import connectionImage from "@/assets/couple-connection.jpg";

/* Illustrations for the "Made for real-life moments" cards. */

function Shadow() {
  return <ellipse cx="110" cy="206" rx="70" ry="9" fill="#1e3a8a" opacity="0.12" />;
}

const INSTRUCTION_ROWS = [
  { y: 100, bars: [88, 58] },
  { y: 132, bars: [70, 80] },
  { y: 164, bars: [82, 50] },
];

/** A prescription label with numbered instructions and a generic tablet outline — no specific dosage form implied. */
export function DosingArt() {
  return (
    <svg viewBox="0 0 220 220" className="h-52 w-52" aria-hidden="true">
      <defs>
        <linearGradient id="da-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef2f9" />
        </linearGradient>
        <linearGradient id="da-step" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b6cf6" />
          <stop offset="1" stopColor="#1d4fd8" />
        </linearGradient>
        <linearGradient id="da-tablet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e4e9f3" />
        </linearGradient>
      </defs>
      <Shadow />
      <rect x="24" y="44" width="160" height="148" rx="20" fill="url(#da-card)" stroke="#dfe4ee" />
      <rect x="24" y="44" width="160" height="36" rx="20" fill="#0b1020" />
      <rect x="24" y="62" width="160" height="18" fill="#0b1020" />
      <text x="44" y="68" fontSize="15" fontWeight="800" fill="#ffffff" fontFamily="var(--font-manrope)">
        Rx
      </text>
      <rect x="72" y="56" width="56" height="5" rx="2.5" fill="#ffffff" opacity="0.35" />
      <rect x="72" y="65" width="36" height="4" rx="2" fill="#ffffff" opacity="0.2" />
      {INSTRUCTION_ROWS.map(({ y, bars }, i) => (
        <g key={y}>
          <circle cx="48" cy={y} r="9" fill="url(#da-step)" />
          <text x="48" y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff" fontFamily="var(--font-manrope)">
            {i + 1}
          </text>
          <rect x="66" y={y - 6} width={bars[0]} height="5" rx="2.5" fill="#c9d2e3" />
          <rect x="66" y={y + 3} width={bars[1]} height="4" rx="2" fill="#e1e7f1" />
        </g>
      ))}
      <g transform="rotate(-28 176 46)">
        <ellipse cx="177" cy="51" rx="25" ry="14" fill="#1e3a8a" opacity="0.1" />
        <ellipse cx="176" cy="46" rx="25" ry="14" fill="url(#da-tablet)" stroke="#c3cbdb" strokeWidth="2" />
        <line x1="176" y1="34" x2="176" y2="58" stroke="#c3cbdb" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function ConnectionPhoto({ alt }: { alt: string }) {
  return (
    <div className="relative aspect-[3/2] w-64 overflow-hidden rounded-[1.75rem] shadow-[0_24px_50px_-24px_rgba(15,23,42,0.45)] ring-1 ring-black/5 sm:w-72">
      <Image src={connectionImage} alt={alt} fill placeholder="blur" sizes="(min-width: 640px) 288px, 256px" className="object-cover" />
    </div>
  );
}

function ClockIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="13" fill="#ffffff" stroke={color} strokeWidth="2" />
      <path d={`M${cx} ${cy - 7}V${cy}l5 3`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Two timing labels from the FDA-approved labels; deliberately not bars on a shared axis. */
export function TimingArt({ rows }: { rows: Array<{ name: string; note: string }> }) {
  const colors = ["#3b6cf6", "#ff6a3d"];
  return (
    <svg viewBox="0 0 220 220" className="h-52 w-52" aria-hidden="true">
      <defs>
        <linearGradient id="ta-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef2f9" />
        </linearGradient>
      </defs>
      <Shadow />
      <rect x="18" y="48" width="184" height="140" rx="20" fill="url(#ta-card)" stroke="#dfe4ee" />
      <line x1="34" y1="118" x2="186" y2="118" stroke="#e3e8f1" />
      {rows.slice(0, 2).map((row, i) => {
        const cy = 83 + i * 70;
        return (
          <g key={row.name}>
            <ClockIcon cx={48} cy={cy} color={colors[i]} />
            <text x="72" y={cy - 2} fontSize="14" fontWeight="800" fill="#0b1020" fontFamily="var(--font-manrope)">
              {row.name}
            </text>
            <text x="72" y={cy + 14} fontSize="11" fontWeight="600" fill="#6b7286">
              {row.note}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
