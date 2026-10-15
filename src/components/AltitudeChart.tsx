interface Props {
  points: Array<{ t: Date; alt: number }>;
  day: Date;
  current: Date;
  events: Array<{ t: Date; kind: string }>;
  onScrub: (d: Date) => void;
}

export default function AltitudeChart({ points, day, current, events, onScrub }: Props) {
  const W = 720;
  const H = 280;
  const PL = 46;
  const PR = 14;
  const PT = 18;
  const PB = 30;

  let yMin = Infinity, yMax = -Infinity;
  for (const p of points) {
    if (p.alt < yMin) yMin = p.alt;
    if (p.alt > yMax) yMax = p.alt;
  }
  yMax = Math.max(30, Math.ceil((yMax + 10) / 15) * 15);
  yMin = Math.min(-15, Math.floor((yMin - 8) / 15) * 15);

  const x = (t: Date) => PL + ((t.getTime() - day.getTime()) / 86400000) * (W - PL - PR);
  const y = (alt: number) => PT + ((yMax - alt) / (yMax - yMin)) * (H - PT - PB);

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)} ${y(p.alt).toFixed(1)}`).join(' ');
  const horizonY = y(0);

  const m = (current.getTime() - day.getTime()) / 60000;
  const f = Math.min(Math.max(m / 10, 0), points.length - 1);
  const ci = Math.floor(f);
  const cj = Math.min(ci + 1, points.length - 1);
  const curAlt = points[ci].alt + (points[cj].alt - points[ci].alt) * (f - ci);
  const curX = x(current);
  const curY = y(curAlt);

  const riseSets = events.filter(e => e.kind === 'rise' || e.kind === 'set');
  const transit = events.find(e => e.kind === 'transit');

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const timeHM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', touchAction: 'none' }}>
        <defs>
          <linearGradient id="altArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(242,212,137,0.34)" />
            <stop offset="100%" stopColor="rgba(242,212,137,0.02)" />
          </linearGradient>
        </defs>

        {[0, 15, 30, 45, 60, 75, 90].filter(g => g > yMin && g < yMax).map(g => (
          <g key={g}>
            <line x1={PL} y1={y(g)} x2={W - PR} y2={y(g)} 
              stroke={g === 0 ? 'rgba(127,196,228,0.55)' : 'rgba(93,118,153,0.22)'} 
              strokeDasharray={g === 0 ? undefined : '2 5'} />
            <text x={PL - 7} y={y(g) + 3} textAnchor="end" fontSize={9.5} fill="#5D7699" fontFamily="monospace">
              {g}°
            </text>
          </g>
        ))}

        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => {
          const tx = PL + (h / 24) * (W - PL - PR);
          return (
            <g key={h}>
              <line x1={tx} y1={H - PB} x2={tx} y2={H - PB + 4} stroke="rgba(93,118,153,0.5)" />
              <text x={tx} y={H - PB + 16} textAnchor="middle" fontSize={9.5} fill="#5D7699" fontFamily="monospace">
                {pad2(h % 24)}
              </text>
            </g>
          );
        })}

        <path d={`${linePath} L ${x(points[points.length - 1].t).toFixed(1)} ${horizonY.toFixed(1)} L ${x(points[0].t).toFixed(1)} ${horizonY.toFixed(1)} Z`} fill="url(#altArea)" />
        <path d={linePath} fill="none" stroke="#F2D489" strokeWidth={2.2} strokeLinejoin="round" />

        {riseSets.map((e, i) => {
          const ex = x(e.t);
          const up = e.kind === 'rise';
          const cy = horizonY + (up ? 12 : -12);
          return (
            <g key={i}>
              <path d={up ? `M ${ex} ${cy - 5} L ${ex - 5} ${cy + 4} L ${ex + 5} ${cy + 4} Z` : `M ${ex} ${cy + 5} L ${ex - 5} ${cy - 4} L ${ex + 5} ${cy - 4} Z`} 
                fill={up ? '#F2D489' : '#8FA6C4'} />
              <text x={ex} y={up ? cy + 17 : cy - 10} textAnchor="middle" fontSize={9} 
                fill={up ? '#F2D489' : '#8FA6C4'} fontFamily="monospace">
                {timeHM(e.t)}
              </text>
            </g>
          );
        })}

        {transit && (
          <text x={x(transit.t)} y={PT + 2} textAnchor="middle" fontSize={9} fill="#A8DCF0" fontFamily="monospace">
            кульминация {timeHM(transit.t)}
          </text>
        )}

        <line x1={curX} y1={PT} x2={curX} y2={H - PB} stroke="rgba(242,212,137,0.55)" strokeDasharray="3 4" />
        <circle cx={curX} cy={curY} r={9} fill="rgba(242,212,137,0.22)" />
        <circle cx={curX} cy={curY} r={4.6} fill="#F7E3AE" stroke="#0B1B33" strokeWidth={1.6} />

        <rect x={PL} y={PT - 10} width={W - PL - PR} height={H - PT - PB + 20} fill="transparent" style={{ cursor: 'crosshair' }}
          onPointerDown={e => {
            const rect = (e.target as SVGElement).getBoundingClientRect();
            const frac = Math.min(Math.max((((e.clientX - rect.left) / rect.width) * W - PL) / (W - PL - PR), 0), 1);
            onScrub(new Date(day.getTime() + Math.round(frac * 1440) * 60000));
          }} />
      </svg>
    </div>
  );
}
