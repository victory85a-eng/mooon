import { useId } from 'react';

/**
 * SVG-путь освещённой части лунного диска.
 * p ∈ [0, 1): 0 — новолуние, 0.25 — первая четверть, 0.5 — полнолуние, 0.75 — последняя.
 * Для северного полушария растущая Луна освещена справа.
 */
export function moonLitPath(p: number, r: number): string {
  const E = p * 2 * Math.PI;
  const c = Math.cos(E);
  const rx = Math.max(Math.abs(c) * r, 0.02);
  const waxing = p <= 0.5;
  if (waxing) {
    const sweepIn = c >= 0 ? 0 : 1;
    return `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx} ${r} 0 0 ${sweepIn} 0 ${-r} Z`;
  }
  const sweepIn = c <= 0 ? 0 : 1;
  return `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx} ${r} 0 0 ${sweepIn} 0 ${-r} Z`;
}

export default function MoonPhaseIcon({
  phase,
  size = 64,
  withGlow = false,
  className = '',
}: {
  phase: number;
  size?: number;
  withGlow?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/[:]/g, '');
  const litId = `lit-${uid}`;
  const glowId = `glow-${uid}`;
  const r = 42;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`Фаза Луны: ${Math.round(phase * 100)}% цикла`}
    >
      <defs>
        <radialGradient id={litId} cx="38%" cy="34%" r="80%">
          <stop offset="0%" stopColor="#FBF0CE" />
          <stop offset="55%" stopColor="#F2D489" />
          <stop offset="100%" stopColor="#D9A94E" />
        </radialGradient>
        {withGlow && (
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="rgba(242,212,137,0.5)" />
            <stop offset="100%" stopColor="rgba(242,212,137,0)" />
          </radialGradient>
        )}
      </defs>
      {withGlow && <circle cx="50" cy="50" r="50" fill={`url(#${glowId})`} />}
      <circle cx="50" cy="50" r={r} fill="#101F38" stroke="#2A4568" strokeWidth="1.4" />
      {/* моря на тёмной стороне */}
      <g fill="#0B1830" opacity="0.85">
        <circle cx="36" cy="38" r="9" />
        <circle cx="58" cy="30" r="6" />
        <circle cx="62" cy="58" r="11" />
        <circle cx="40" cy="66" r="7" />
        <circle cx="52" cy="46" r="4.5" />
      </g>
      <g transform="translate(50 50)">
        <path d={moonLitPath(phase, r)} fill={`url(#${litId})`} />
        <path d={moonLitPath(phase, r)} fill="none" stroke="rgba(251,240,206,0.35)" strokeWidth="0.8" />
      </g>
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(242,212,137,0.28)" strokeWidth="1" />
    </svg>
  );
}
