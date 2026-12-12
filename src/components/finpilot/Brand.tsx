/** Monograma F geométrico original do FinPilot (mesmo desenho do favicon). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="FinPilot">
      <rect width="64" height="64" rx="16" fill="var(--primary)" />
      <path d="M20 14h28l-8 10H30v6h14l-8 10h-6v10H20z" fill="var(--mint)" />
    </svg>
  );
}

/** Ilustração vetorial: carteira com dois cartões e uma moeda, em verde menta. */
export function WalletIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 180" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="120" cy="162" rx="92" ry="8" fill="var(--mint-soft)" />
      <g transform="rotate(-14 96 60)">
        <rect x="44" y="26" width="118" height="74" rx="10" fill="var(--mint-strong)" />
        <rect x="44" y="42" width="118" height="12" fill="var(--brand-deep)" opacity="0.55" />
        <rect x="56" y="66" width="34" height="6" rx="3" fill="var(--background)" opacity="0.8" />
      </g>
      <g transform="rotate(6 140 60)">
        <rect x="78" y="24" width="118" height="74" rx="10" fill="var(--primary)" />
        <rect x="92" y="40" width="20" height="15" rx="3" fill="var(--mint)" />
        <rect x="92" y="72" width="46" height="5" rx="2.5" fill="var(--mint)" opacity="0.7" />
        <circle cx="170" cy="48" r="8" fill="var(--mint)" opacity="0.55" />
        <circle cx="180" cy="48" r="8" fill="var(--mint)" opacity="0.85" />
      </g>
      <rect x="34" y="70" width="172" height="90" rx="16" fill="var(--brand-deep)" />
      <rect x="34" y="70" width="172" height="90" rx="16" fill="none" stroke="var(--mint-strong)" strokeWidth="2" />
      <path d="M34 92c30 12 142 12 172 0" fill="none" stroke="var(--mint-strong)" strokeWidth="2" opacity="0.6" />
      <rect x="150" y="104" width="64" height="30" rx="15" fill="var(--mint)" />
      <circle cx="168" cy="119" r="6" fill="var(--brand-deep)" />
      <g>
        <circle cx="52" cy="142" r="24" fill="var(--mint)" />
        <circle cx="52" cy="142" r="24" fill="none" stroke="var(--primary)" strokeWidth="3" />
        <circle cx="52" cy="142" r="16" fill="none" stroke="var(--primary)" strokeWidth="2" strokeDasharray="3 4" />
        <path
          d="M52 131v22M58 136.5c-1-2.2-3.2-3.5-6-3.5-3.3 0-5.6 1.8-5.6 4.4 0 6 11.6 2.6 11.6 8.8 0 2.6-2.4 4.4-5.8 4.4-3 0-5.4-1.4-6.4-3.8"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
