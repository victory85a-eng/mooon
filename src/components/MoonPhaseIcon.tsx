interface Props {
  phase: number;
  size?: number;
  withGlow?: boolean;
}

export default function MoonPhaseIcon({ phase, size = 64, withGlow = false }: Props) {
  const r = 42;
  const E = phase * 2 * Math.PI;
  const c = Math.cos(E);
  const rx = Math.max(Math.abs(c) * r, 0.02);
  
  let path: string;
  if (phase <= 0.5) {
    const sw = c >= 0 ? 0 : 1;
    path = `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx} ${r} 0 0 ${sw} 0 ${-r} Z`;
  } else {
    const sw = c <= 0 ? 0 : 1;
    path = `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx} ${r} 0 0 ${sw} 0 ${-r} Z`;
  }

  return (
    <svg viewBox="0 0 100 100" width={size} height={size}>
      <defs>
        <radialGradient id="moonLit" cx="38%" cy="34%" r="80%">
          <stop offset="0%" stopColor="#FBF0CE" />
          <stop offset="55%" stopColor="#F2D489" />
          <stop offset="100%" stopColor="#D9A94E" />
        </radialGradient>
        {withGlow && (
          <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="rgba(242,212,137,0.5)" />
            <stop offset="100%" stopColor="rgba(242,212,137,0)" />
          </radialGradient>
        )}
      </defs>
      {withGlow && <circle cx="50" cy="50" r="50" fill="url(#moonGlow)" />}
      <circle cx="50" cy="50" r={r} fill="#101F38" stroke="#2A4568" strokeWidth="1.4" />
      <g fill="#0B1830" opacity="0.85">
        <circle cx="36" cy="38" r="9" />
        <circle cx="58" cy="30" r="6" />
        <circle cx="62" cy="58" r="11" />
        <circle cx="40" cy="66" r="7" />
      </g>
      <g transform="translate(50 50)">
        <path d={path} fill="url(#moonLit)" />
      </g>
    </svg>
  );
}
