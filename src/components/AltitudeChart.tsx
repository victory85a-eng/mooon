import { useMemo, useRef, useState } from 'react';
import type { SkyEvent } from '../lib/astro';
import { fmtSignedDeg, pad2, timeHM } from '../lib/format';

const W = 720;
const H = 200;
const PL = 46;
const PR = 14;
const PT = 18;
const PB = 30;

interface Props {
  points: { t: Date; alt: number }[];
  day: Date;
  current: Date;
  events: SkyEvent[];
  onScrub: (d: Date) => void;
}

export default function AltitudeChart({ points, day, current, events, onScrub }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ x: number; y: number; alt: number; t: Date } | null>(null);

  const { yMax, yMin } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of points) {
      if (p.alt < lo) lo = p.alt;
      if (p.alt > hi) hi = p.alt;
    }
    return {
      yMax: Math.max(30, Math.ceil((hi + 10) / 15) * 15),
      yMin: Math.min(-15, Math.floor((lo - 8) / 15) * 15),
    };
  }, [points]);

  const x = (t: Date) => PL + ((t.getTime() - day.getTime()) / 86400000) * (W - PL - PR);
  const y = (alt: number) => PT + ((yMax - alt) / (yMax - yMin)) * (H - PT - PB);

  const linePath = useMemo(
    () =>
      points
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)} ${y(p.alt).toFixed(1)}`)
        .join(' '),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [points, yMax, yMin, day]
  );

  const horizonY = y(0);
  const areaPath = `${linePath} L ${x(points[points.length - 1].t).toFixed(1)} ${horizonY.toFixed(
    1
  )} L ${x(points[0].t).toFixed(1)} ${horizonY.toFixed(1)} Z`;

  const cur = useMemo(() => {
    const m = (current.getTime() - day.getTime()) / 60000;
    const f = Math.min(Math.max(m / 10, 0), points.length - 1);
    const i = Math.floor(f);
    const j = Math.min(i + 1, points.length - 1);
    const alt = points[i].alt + (points[j].alt - points[i].alt) * (f - i);
    return { alt, cx: x(current), cy: y(alt) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, points, yMax, yMin, day]);

  const gridAlts = [0, 15, 30, 45, 60, 75, 90].filter((g) => g > yMin && g < yMax);

  const toMinutes = (clientX: number) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    const fx = (clientX - rect.left) / rect.width;
    const svgX = fx * W;
    const frac = Math.min(Math.max((svgX - PL) / (W - PL - PR), 0), 1);
    return Math.round(frac * 1440);
  };

  const handleMove = (e: React.PointerEvent<SVGRectElement>, scrub: boolean) => {
    const mins = toMinutes(e.clientX);
    const t = new Date(day.getTime() + mins * 60000);
    const m = Math.min(mins / 10, points.length - 1);
    const i = Math.floor(m);
    const j = Math.min(i + 1, points.length - 1);
    const alt = points[i].alt + (points[j].alt - points[i].alt) * (m - i);
    setHover({ x: x(t), y: y(alt), alt, t });
    if (scrub) onScrub(t);
  };

  const riseSets = events.filter((e) => e.kind === 'rise' || e.kind === 'set');
  const transit = events.find((e) => e.kind === 'transit');

  return (
    <div ref={wrapRef} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ touchAction: 'none' }}>
        <defs>
          <linearGradient id="altArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(242,212,137,0.34)" />
            <stop offset="100%" stopColor="rgba(242,212,137,0.02)" />
          </linearGradient>
          <clipPath id="aboveHorizon">
            <rect x={PL} y={0} width={W - PL - PR} height={Math.max(horizonY, 0)} />
          </clipPath>
        </defs>

        {/* сетка высот */}
        {gridAlts.map((g) => (
          <g key={g}>
            <line
              x1={PL}
              y1={y(g)}
              x2={W - PR}
              y2={y(g)}
              stroke={g === 0 ? 'rgba(127,196,228,0.55)' : 'rgba(93,118,153,0.22)'}
              strokeDasharray={g === 0 ? undefined : '2 5'}
              strokeWidth={g === 0 ? 1.3 : 1}
            />
            <text x={PL - 7} y={y(g) + 3} textAnchor="end" fontSize={9.5} fill="#5D7699" className="font-mono">
              {g}°
            </text>
          </g>
        ))}
        <text
          x={W - PR - 2}
          y={horizonY - 5}
          textAnchor="end"
          fontSize={8.5}
          fill="#7FC4E4"
          style={{ letterSpacing: '0.25em' }}
        >
          ГОРИЗОНТ
        </text>

        {/* шкала времени */}
        {[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => {
          const tx = PL + (h / 24) * (W - PL - PR);
          return (
            <g key={h}>
              <line x1={tx} y1={H - PB} x2={tx} y2={H - PB + 4} stroke="rgba(93,118,153,0.5)" />
              <text x={tx} y={H - PB + 16} textAnchor="middle" fontSize={9.5} fill="#5D7699" className="font-mono">
                {pad2(h % 24)}
              </text>
            </g>
          );
        })}

        {/* область над горизонтом */}
        <path d={areaPath} fill="url(#altArea)" clipPath="url(#aboveHorizon)" />
        <path d={linePath} fill="none" stroke="#F2D489" strokeWidth={2.2} strokeLinejoin="round" />

        {/* восходы / заходы */}
        {riseSets.map((e, i) => {
          const ex = x(e.t);
          const up = e.kind === 'rise';
          const cy = horizonY + (up ? 12 : -12);
          return (
            <g key={i}>
              <path
                d={
                  up
                    ? `M ${ex} ${cy - 5} L ${ex - 5} ${cy + 4} L ${ex + 5} ${cy + 4} Z`
                    : `M ${ex} ${cy + 5} L ${ex - 5} ${cy - 4} L ${ex + 5} ${cy - 4} Z`
                }
                fill={up ? '#F2D489' : '#8FA6C4'}
              />
              <text
                x={ex}
                y={up ? cy + 17 : cy - 10}
                textAnchor="middle"
                fontSize={9}
                fill={up ? '#F2D489' : '#8FA6C4'}
                className="font-mono"
              >
                {timeHM(e.t)}
              </text>
            </g>
          );
        })}
        {transit && (
          <text
            x={x(transit.t)}
            y={PT + 2}
            textAnchor="middle"
            fontSize={9}
            fill="#A8DCF0"
            className="font-mono"
          >
            кульминация {timeHM(transit.t)}
          </text>
        )}

        {/* текущий момент */}
        <line
          x1={cur.cx}
          y1={PT}
          x2={cur.cx}
          y2={H - PB}
          stroke="rgba(242,212,137,0.55)"
          strokeDasharray="3 4"
        />
        <circle cx={cur.cx} cy={cur.cy} r={9} fill="rgba(242,212,137,0.22)" />
        <circle cx={cur.cx} cy={cur.cy} r={4.6} fill="#F7E3AE" stroke="#0B1B33" strokeWidth={1.6} />

        {/* зона указателя: наведение + перемотка */}
        <rect
          x={PL}
          y={PT - 10}
          width={W - PL - PR}
          height={H - PT - PB + 20}
          fill="transparent"
          style={{ cursor: 'crosshair' }}
          onPointerMove={(e) => handleMove(e, (e.buttons & 1) === 1)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handleMove(e, true);
          }}
          onPointerLeave={() => setHover(null)}
        />
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 rounded-md border border-line bg-night-850/95 px-2.5 py-1.5 text-center shadow-xl"
          style={{
            left: `${(hover.x / W) * 100}%`,
            top: `${(hover.y / H) * 100}%`,
            transform: 'translate(-50%, -130%)',
          }}
        >
          <div className="font-mono text-[11px] text-moon-300">{timeHM(hover.t)}</div>
          <div className="font-mono text-[11px] text-dim">{fmtSignedDeg(hover.alt)} над горизонтом</div>
        </div>
      )}
    </div>
  );
}
