import { useMemo } from 'react';
import { moonLitPath } from './MoonPhaseIcon';

const SIZE = 480;
const C = 240;
const R = 190;
const rad = Math.PI / 180;

/** Проекция «высота/азимут → плоскость радара» (зенит в центре, север сверху, восток справа) */
function proj(alt: number, az: number) {
  const rr = Math.max(0, R * (1 - Math.max(alt, 0) / 90));
  const a = az * rad;
  return { x: C + rr * Math.sin(a), y: C - rr * Math.cos(a) };
}

function polar(cx: number, cy: number, r: number, azDeg: number) {
  const a = azDeg * rad;
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

export interface RadarProps {
  alt: number;
  az: number;
  sunAlt: number;
  sunAz: number;
  phase: number;
  trail: { alt: number; az: number }[];
  below: boolean;
}

const CARDINALS = [
  { az: 0, label: 'С', main: true },
  { az: 45, label: 'СВ' },
  { az: 90, label: 'В', main: true },
  { az: 135, label: 'ЮВ' },
  { az: 180, label: 'Ю', main: true },
  { az: 225, label: 'ЮЗ' },
  { az: 270, label: 'З', main: true },
  { az: 315, label: 'СЗ' },
];

export default function SkyRadar({ alt, az, sunAlt, sunAz, phase, trail, below }: RadarProps) {
  const moonPos = below ? proj(0, az) : proj(alt, az);
  const sunPos = proj(Math.max(sunAlt, 0), sunAz);
  const rimPt = polar(C, C, R, az);
  const rimOuter = polar(C, C, R + 9, az);

  const segments = useMemo(() => {
    const segs: string[] = [];
    let cur: string[] = [];
    for (const pt of trail) {
      if (pt.alt > 0.4) {
        const p = proj(pt.alt, pt.az);
        cur.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      } else {
        if (cur.length > 1) segs.push(cur.join(' '));
        cur = [];
      }
    }
    if (cur.length > 1) segs.push(cur.join(' '));
    return segs;
  }, [trail]);

  const ticks = useMemo(() => {
    const arr: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
    for (let a = 0; a < 360; a += 15) {
      const p1 = polar(C, C, R, a);
      const p2 = polar(C, C, R + (a % 45 === 0 ? 10 : 5), a);
      arr.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, major: a % 45 === 0 });
    }
    return arr;
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[560px] aspect-square select-none">
      {/* радарная развёртка (под сеткой SVG) */}
      <div className="radar-sweep" style={{ inset: '10.4167%' }} />

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full">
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

        {/* купол */}
        <circle cx={C} cy={C} r={R + 7} fill="none" stroke="rgba(22,50,79,0.75)" strokeWidth={14} />
        <circle cx={C} cy={C} r={R} fill="url(#dome)" stroke="#2A4568" strokeWidth={1.4} />

        {/* высотные круги */}
        {[30, 60].map((h) => (
          <circle
            key={h}
            cx={C}
            cy={C}
            r={R * (1 - h / 90)}
            fill="none"
            stroke="rgba(93,118,153,0.3)"
            strokeDasharray="1 5"
          />
        ))}
        {[30, 60].map((h) => (
          <text
            key={`t${h}`}
            x={C + 5}
            y={C - R * (1 - h / 90) + 12}
            fontSize={9}
            fill="#5D7699"
            className="font-mono"
          >
            {h}°
          </text>
        ))}

        {/* радиальные спицы */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const p1 = polar(C, C, 12, a);
          const p2 = polar(C, C, R, a);
          return (
            <line
              key={a}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={a % 90 === 0 ? 'rgba(93,118,153,0.35)' : 'rgba(93,118,153,0.16)'}
            />
          );
        })}
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? 'rgba(143,166,196,0.7)' : 'rgba(93,118,153,0.45)'}
            strokeWidth={t.major ? 1.4 : 1}
          />
        ))}

        {/* стороны света */}
        {CARDINALS.map((c) => {
          const p = polar(C, C, c.main ? R + 27 : R + 24, c.az);
          return (
            <text
              key={c.az}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={c.main ? 15 : 10}
              fontWeight={c.main ? 700 : 500}
              fill={c.az === 0 ? '#A8DCF0' : c.main ? '#8FA6C4' : '#5D7699'}
              style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.08em' }}
            >
              {c.label}
            </text>
          );
        })}

        {/* зенит */}
        <circle cx={C} cy={C} r={2.4} fill="#5D7699" />
        <text
          x={C}
          y={C - 10}
          textAnchor="middle"
          fontSize={8.5}
          fill="#5D7699"
          style={{ letterSpacing: '0.3em' }}
        >
          ЗЕНИТ
        </text>

        {/* траектория Луны за сутки (над горизонтом) */}
        {segments.map((s, i) => (
          <polyline
            key={i}
            points={s}
            fill="none"
            stroke="rgba(242,212,137,0.5)"
            strokeWidth={1.6}
            strokeDasharray="5 4"
            strokeLinecap="round"
          />
        ))}

        {/* азимутальная метка на ободе */}
        <line
          x1={rimPt.x}
          y1={rimPt.y}
          x2={rimOuter.x}
          y2={rimOuter.y}
          stroke={below ? '#D98B8B' : '#F2D489'}
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* пунктир от зенита к Луне */}
        {!below && (
          <line
            x1={C}
            y1={C}
            x2={moonPos.x}
            y2={moonPos.y}
            stroke="rgba(242,212,137,0.3)"
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        )}

        {/* Солнце */}
        {sunAlt > -0.6 && (
          <g>
            <circle cx={sunPos.x} cy={sunPos.y} r={17} fill="url(#sglow)" />
            <circle cx={sunPos.x} cy={sunPos.y} r={6.5} fill="#FFE9B0" stroke="#C8895A" strokeWidth={1.2} />
            <text
              x={sunPos.x}
              y={sunPos.y + 21}
              textAnchor="middle"
              fontSize={8.5}
              fill="#E5A876"
              style={{ letterSpacing: '0.22em' }}
            >
              СОЛНЦЕ
            </text>
          </g>
        )}

        {/* Луна */}
        <g
          className="moon-marker"
          style={{ transform: `translate(${moonPos.x}px, ${moonPos.y}px)` }}
        >
          {below ? (
            <>
              <circle r={12} fill="none" stroke="#D98B8B" strokeWidth={1.6} strokeDasharray="3.5 3.5" />
              <circle r={2.4} fill="#D98B8B" />
              <text
                y={30}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={600}
                fill="#D98B8B"
                style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.2em' }}
              >
                ЛУНА
              </text>
              <text y={44} textAnchor="middle" fontSize={9} fill="#D98B8B" className="font-mono">
                {`${alt >= 0 ? '+' : '−'}${Math.abs(alt).toFixed(1).replace('.', ',')}°`}
              </text>
            </>
          ) : (
            <>
              <circle r={30} fill="url(#mglow)" />
              <circle r={11.5} fill="#16294A" stroke="rgba(242,212,137,0.55)" strokeWidth={1.2} />
              <path d={moonLitPath(phase, 11.5)} fill="#F6E7BC" />
              <text
                y={30}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={600}
                fill="#F2D489"
                style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.2em' }}
              >
                ЛУНА
              </text>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
