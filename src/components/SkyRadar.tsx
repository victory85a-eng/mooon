interface Props {
  alt: number;
  az: number;
  sunAlt: number;
  sunAz: number;
  phase: number;
  trail: Array<{ alt: number; az: number }>;
  below: boolean;
}

export default function SkyRadar({ alt, az, sunAlt, sunAz, phase, trail, below }: Props) {
  const SIZE = 480;
  const C = SIZE / 2;
  const R = 190;

  const proj = (alt: number, az: number) => {
    const r = R * (1 - Math.max(alt, 0) / 90);
    const a = (az * Math.PI) / 180;
    return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
  };

  const moonPos = below ? proj(0, az) : proj(alt, az);
  const sunPos = proj(Math.max(sunAlt, 0), sunAz);

  const segments: string[] = [];
  let cur: string[] = [];
  for (const pt of trail) {
    if (pt.alt > 0.4) {
      const p = proj(pt.alt, pt.az);
      cur.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    } else {
      if (cur.length > 1) segments.push(cur.join(' '));
      cur = [];
    }
  }
  if (cur.length > 1) segments.push(cur.join(' '));

  return (
    <div style={{ position: 'relative', margin: '0 auto', width: '100%', maxWidth: '560px', aspectRatio: '1' }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        <defs>
          <radialGradient id="dome" cx="50%" cy="46%" r="62%">
            <stop offset="0%" stopColor="#13294B" />
            <stop offset="68%" stopColor="#0C1F3C" />
            <stop offset="100%" stopColor="#0A1830" />
          </radialGradient>
          <radialGradient id="mglow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(247,227,174,0.55)" />
            <stop offset="45%" stopColor="rgba(242,212,137,0.22)" />
            <stop offset="100%" stopColor="rgba(242,212,137,0)" />
          </radialGradient>
          <radialGradient id="sglow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,233,176,0.5)" />
            <stop offset="100%" stopColor="rgba(229,168,118,0)" />
          </radialGradient>
        </defs>

        <circle cx={C} cy={C} r={R + 7} fill="none" stroke="rgba(22,50,79,0.75)" strokeWidth={14} />
        <circle cx={C} cy={C} r={R} fill="url(#dome)" stroke="#2A4568" strokeWidth={1.4} />

        {[30, 60].map(h => (
          <circle key={h} cx={C} cy={C} r={R * (1 - h / 90)} fill="none" stroke="rgba(93,118,153,0.3)" strokeDasharray="1 5" />
        ))}

        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
          const a1 = (a * Math.PI) / 180;
          const p1 = { x: C + 12 * Math.sin(a1), y: C - 12 * Math.cos(a1) };
          const p2 = { x: C + R * Math.sin(a1), y: C - R * Math.cos(a1) };
          return (
            <line key={a} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} 
              stroke={a % 90 === 0 ? 'rgba(93,118,153,0.35)' : 'rgba(93,118,153,0.16)'} />
          );
        })}

        {[
          { az: 0, l: 'С', m: true },
          { az: 45, l: 'СВ' },
          { az: 90, l: 'В', m: true },
          { az: 135, l: 'ЮВ' },
          { az: 180, l: 'Ю', m: true },
          { az: 225, l: 'ЮЗ' },
          { az: 270, l: 'З', m: true },
          { az: 315, l: 'СЗ' }
        ].map(c => {
          const a = (c.az * Math.PI) / 180;
          const r = c.m ? R + 27 : R + 24;
          const x = C + r * Math.sin(a);
          const y = C - r * Math.cos(a);
          return (
            <text key={c.az} x={x} y={y} textAnchor="middle" dominantBaseline="central" 
              fontSize={c.m ? 15 : 10} fontWeight={c.m ? 700 : 500}
              fill={c.az === 0 ? '#A8DCF0' : c.m ? '#8FA6C4' : '#5D7699'}>
              {c.l}
            </text>
          );
        })}

        <circle cx={C} cy={C} r={2.4} fill="#5D7699" />

        {segments.map((s, i) => (
          <polyline key={i} points={s} fill="none" stroke="rgba(242,212,137,0.5)" strokeWidth={1.6} strokeDasharray="5 4" strokeLinecap="round" />
        ))}

        {sunAlt > -0.6 && (
          <>
            <circle cx={sunPos.x} cy={sunPos.y} r={17} fill="url(#sglow)" />
            <circle cx={sunPos.x} cy={sunPos.y} r={6.5} fill="#FFE9B0" stroke="#C8895A" strokeWidth={1.2} />
          </>
        )}

        <g>
          {below ? (
            <>
              <circle cx={moonPos.x} cy={moonPos.y} r={12} fill="none" stroke="#D98B8B" strokeWidth={1.6} strokeDasharray="3.5 3.5" />
              <circle cx={moonPos.x} cy={moonPos.y} r={2.4} fill="#D98B8B" />
            </>
          ) : (
            <>
              <circle cx={moonPos.x} cy={moonPos.y} r={30} fill="url(#mglow)" />
              <circle cx={moonPos.x} cy={moonPos.y} r={11.5} fill="#16294A" stroke="rgba(242,212,137,0.55)" strokeWidth={1.2} />
              <circle cx={moonPos.x} cy={moonPos.y} r={11.5} fill="#F6E7BC" />
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
