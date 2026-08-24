import { ReactNode, useEffect, useMemo, useState, type CSSProperties } from 'react';
import SkyRadar from './components/SkyRadar';
import AltitudeChart from './components/AltitudeChart';
import TimeControls from './components/TimeControls';
import PhaseTimeline from './components/PhaseTimeline';
import LocationPanel, { formatCoords } from './components/LocationPanel';
import MoonPhaseIcon from './components/MoonPhaseIcon';
import { Corners, Reveal, Starfield } from './components/ambient';
import {
  clamp,
  localDayStart,
  moonDayEvents,
  moonState,
  nextPhases,
  norm360,
  phaseName,
  sampleMoonDay,
  sunApparent,
  ZODIAC_LOC,
  zodiacIndex,
  type Place,
} from './lib/astro';
import {
  compassName,
  dateLong,
  fmtDuration,
  fmtInt,
  fmtNum,
  fmtSignedDeg,
  timeHM,
  timeHMS,
} from './lib/format';

// ── вспомогательные визуальные элементы ─────────────────────────────────────

function CompassRose({ az }: { az: number }) {
  const P = (r: number, a: number) => ({
    x: 44 + r * Math.sin((a * Math.PI) / 180),
    y: 44 - r * Math.cos((a * Math.PI) / 180),
  });
  const ticks = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const letters = [
    { a: 0, t: 'С' },
    { a: 90, t: 'В' },
    { a: 180, t: 'Ю' },
    { a: 270, t: 'З' },
  ];
  return (
    <svg viewBox="0 0 88 88" className="h-24 w-24 shrink-0">
      <circle cx="44" cy="44" r="42" fill="#0C1F3C" stroke="#2A4568" />
      {ticks.map((a) => {
        const main = a % 90 === 0;
        const p1 = P(main ? 29 : 33, a);
        const p2 = P(39, a);
        return (
          <line
            key={a}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={main ? 'rgba(143,166,196,0.8)' : 'rgba(93,118,153,0.45)'}
            strokeWidth={main ? 1.4 : 1}
          />
        );
      })}
      {letters.map((l) => {
        const p = P(22, l.a);
        return (
          <text
            key={l.a}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="8"
            fontWeight="700"
            fill={l.a === 0 ? '#A8DCF0' : '#8FA6C4'}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {l.t}
          </text>
        );
      })}
      <g
        style={{
          transform: `rotate(${az}deg)`,
          transformOrigin: '44px 44px',
          transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <polygon points="44,10 49,44 44,39 39,44" fill="#F2D489" />
        <polygon points="44,78 49,44 44,49 39,44" fill="#33507A" />
      </g>
      <circle cx="44" cy="44" r="3" fill="#F7E3AE" />
    </svg>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-line/60 bg-night-800/40 p-3.5 transition-colors hover:border-moon-400/40">
      <div className="font-display text-[9px] font-semibold tracking-[0.22em] text-faint">{label}</div>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

type RGB = [number, number, number];
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
/** Цвет «суточного слайдера»: ночь → сумерки → заря → день по высоте Солнца */
function dayColor(alt: number): string {
  const NIGHT: RGB = [10, 22, 44];
  const CIVIL: RGB = [40, 68, 104];
  const GLOW: RGB = [198, 134, 86];
  const DAY: RGB = [104, 156, 200];
  let c: RGB;
  if (alt <= -18) c = NIGHT;
  else if (alt < -6) c = mixRgb(NIGHT, CIVIL, (alt + 18) / 12);
  else if (alt < 0) c = mixRgb(CIVIL, GLOW, (alt + 6) / 6);
  else if (alt < 8) c = mixRgb(GLOW, DAY, alt / 8);
  else c = DAY;
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function skyMode(alt: number) {
  if (alt > 0) return { label: 'Солнце над горизонтом', cls: 'text-moon-300' };
  if (alt > -6) return { label: 'Гражданские сумерки', cls: 'text-warm-400' };
  if (alt > -12) return { label: 'Навигационные сумерки', cls: 'text-ice-300' };
  if (alt > -18) return { label: 'Астрономические сумерки', cls: 'text-ice-400' };
  return { label: 'Астрономическая ночь', cls: 'text-ice-500' };
}

const LogoMark = () => (
  <svg viewBox="0 0 40 40" className="h-10 w-10">
    <circle cx="20" cy="20" r="18.5" fill="#0E2240" stroke="#2A4568" />
    <path d="M 20 1.5 A 18.5 18.5 0 0 1 20 38.5 A 14.5 14.5 0 0 0 20 1.5 Z" fill="#F2D489" />
    <circle cx="14" cy="13" r="1.6" fill="#F7E3AE" opacity="0.9" />
  </svg>
);

// ── приложение ───────────────────────────────────────────────────────────────

export default function App() {
  const [loc, setLoc] = useState<Place>({ label: 'Москва', lat: 55.75, lon: 37.62 });
  const [mode, setMode] = useState<'live' | 'manual'>('live');
  const [viewTime, setViewTime] = useState<Date>(() => new Date());
  const [playing, setPlaying] = useState(false);
  const [geo, setGeo] = useState<{ status: 'idle' | 'busy' | 'ok' | 'err'; msg?: string }>({
    status: 'idle',
  });

  const tz = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  // реальный ход времени
  useEffect(() => {
    if (mode !== 'live') return;
    const id = setInterval(() => setViewTime(new Date()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  // ускоренная прокрутка суток (≈ 40 мин за секунду, зациклено)
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setViewTime((t) => {
        const day0 = localDayStart(t).getTime();
        const next = t.getTime() + 2 * 60000;
        return new Date(next >= day0 + 86400000 ? day0 + (next - day0 - 86400000) : next);
      });
    }, 50);
    return () => clearInterval(id);
  }, [playing]);

  // клавиатура: ←/→ ±15 мин (с Shift ±1 ч), пробел — проигрывание
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dm = (e.shiftKey ? 60 : 15) * (e.key === 'ArrowRight' ? 1 : -1);
        setMode('manual');
        setPlaying(false);
        setViewTime((t) => new Date(t.getTime() + dm * 60000));
      } else if (e.key === ' ') {
        e.preventDefault();
        setMode('manual');
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ── расчёты ──
  const ms = useMemo(() => moonState(viewTime, loc), [viewTime, loc]);
  const ss = useMemo(() => sunApparent(viewTime, loc), [viewTime, loc]);

  const day = useMemo(
    () => localDayStart(viewTime),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewTime.getFullYear(), viewTime.getMonth(), viewTime.getDate(), loc]
  );

  const curve = useMemo(() => sampleMoonDay(day, loc, 10), [day, loc]);
  const evToday = useMemo(() => moonDayEvents(day, loc), [day, loc]);
  const evTomorrow = useMemo(
    () => moonDayEvents(new Date(day.getTime() + 86400000), loc),
    [day, loc]
  );

  const hourKey = Math.floor(viewTime.getTime() / 3600000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const phases = useMemo(() => nextPhases(viewTime, 4), [hourKey]);

  const nextEvent = useMemo(() => {
    const all = [...evToday.events, ...evTomorrow.events];
    return all.find((e) => e.kind !== 'transit' && e.t.getTime() > viewTime.getTime()) ?? null;
  }, [evToday, evTomorrow, viewTime]);

  const trackStyle = useMemo<CSSProperties>(() => {
    const stops: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = new Date(day.getTime() + i * 30 * 60000);
      stops.push(`${dayColor(sunApparent(t, loc).alt)} ${((i / 48) * 100).toFixed(2)}%`);
    }
    return { background: `linear-gradient(90deg, ${stops.join(', ')})` };
  }, [day, loc]);

  // ── производные для отображения ──
  const above = ms.alt > 0;
  const rises = evToday.events.filter((e) => e.kind === 'rise');
  const sets = evToday.events.filter((e) => e.kind === 'set');
  const transit = evToday.events.find((e) => e.kind === 'transit');
  const visibleMinutes = useMemo(() => curve.filter((p) => p.alt > 0).length * 10, [curve]);
  const distFrac = clamp((ms.dist - 356500) / (406700 - 356500), 0, 1);
  const sm = skyMode(ss.alt);
  const zi = zodiacIndex(ms.lambda);
  const isTomorrow = nextEvent !== null && localDayStart(nextEvent.t).getTime() !== day.getTime();

  // ── обработчики времени ──
  const scrubMinutes = (m: number) => {
    setMode('manual');
    setPlaying(false);
    setViewTime(new Date(day.getTime() + m * 60000));
  };
  const scrubToDate = (d: Date) => {
    setMode('manual');
    setPlaying(false);
    setViewTime(d);
  };
  const step = (dm: number) => {
    setMode('manual');
    setPlaying(false);
    setViewTime((t) => new Date(t.getTime() + dm * 60000));
  };
  const goLive = () => {
    setPlaying(false);
    setMode('live');
    setViewTime(new Date());
  };
  const onDateInput = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    setMode('manual');
    setPlaying(false);
    setViewTime(new Date(y, m - 1, d, viewTime.getHours(), viewTime.getMinutes()));
  };
  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ status: 'err', msg: 'Геолокация недоступна в этом браузере' });
      return;
    }
    setGeo({ status: 'busy' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoc({
          label: 'Моё местоположение',
          lat: +pos.coords.latitude.toFixed(2),
          lon: +pos.coords.longitude.toFixed(2),
        });
        setGeo({ status: 'ok' });
      },
      () => setGeo({ status: 'err', msg: 'Браузер не выдал координаты — выберите город или введите их вручную.' }),
      { timeout: 9000 }
    );
  };

  return (
    <div className="relative min-h-screen">
      <Starfield />

      {/* шапка */}
      <header className="relative z-10 border-b border-line/40 bg-night-950/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <LogoMark />
            <div>
              <div className="font-display text-xl font-extrabold leading-none tracking-[0.06em]">
                ГДЕ ЛУНА<span className="text-moon-400">?</span>
              </div>
              <div className="mt-1.5 font-display text-[9px] font-semibold tracking-[0.42em] text-ice-400">
                НЕБЕСНЫЙ РАДАР
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-2xl font-bold leading-none tabular-nums sm:text-3xl">
              {timeHMS(viewTime)}
            </div>
            <div className="mt-1.5 hidden text-[11px] text-dim sm:block">
              {dateLong(viewTime)} · {tz}
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6">
        {/* зачин */}
        <Reveal>
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <h1 className="max-w-2xl font-display text-[26px] font-bold leading-snug sm:text-4xl">
              Луна прямо сейчас — <span className="text-moon-300">наведите взгляд</span> в эту точку неба
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-dim">
              Радар показывает высоту и азимут Луны для ваших координат. Крутите «машину времени» —
              траектория, фаза и восходы перестроятся на любой момент.
            </p>
          </div>
        </Reveal>

        {/* радар + показания */}
        <Reveal delay={80}>
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="panel h-full">
                <Corners />
                <div className="panel-head">
                  <span className="panel-title">Небосвод · радар</span>
                  <span className="hidden font-mono text-[11px] text-faint md:inline">
                    {loc.label} · {formatCoords(loc.lat, loc.lon)}
                  </span>
                </div>
                <div className="px-4 pb-2 pt-4 sm:px-7">
                  <SkyRadar
                    alt={ms.alt}
                    az={ms.az}
                    sunAlt={ss.alt}
                    sunAz={ss.az}
                    phase={ms.phase}
                    trail={curve}
                    below={!above}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-5 pt-1 text-[11px] text-faint">
                  <span>Север сверху · восток справа · кольцо — горизонт</span>
                  <span className="flex items-center gap-2">
                    <svg width="26" height="4" aria-hidden>
                      <line x1="0" y1="2" x2="26" y2="2" stroke="#F2D489" strokeWidth="1.6" strokeDasharray="5 4" />
                    </svg>
                    путь Луны за сутки
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="panel flex h-full flex-col gap-5 p-5 sm:p-6">
                {/* статус */}
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-display text-[10px] font-semibold tracking-[0.2em] ${
                      above
                        ? 'border-moon-400/50 bg-moon-400/15 text-moon-300'
                        : 'border-rose-400/40 bg-rose-400/10 text-rose-400'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${above ? 'live-dot bg-moon-400' : 'bg-rose-400'}`}
                    />
                    {above ? 'ЛУНА НАД ГОРИЗОНТОМ' : 'ЛУНА ЗА ГОРИЗОНТОМ'}
                  </span>
                  {nextEvent && (
                    <span className="text-xs text-dim">
                      {nextEvent.kind === 'rise' ? 'взойдёт' : 'скроется'} в{' '}
                      <b className="font-mono text-ink">{timeHM(nextEvent.t)}</b>
                      {isTomorrow ? ' (завтра)' : ''}
                    </span>
                  )}
                </div>

                {/* высота + азимут */}
                <div className="grid grid-cols-[1fr_auto] items-center gap-5">
                  <div>
                    <div className="panel-title">Высота над горизонтом</div>
                    <div
                      className={`mt-1.5 font-display text-[54px] font-bold leading-none tracking-tight tabular-nums sm:text-[64px] ${
                        above ? 'text-moon-300' : 'text-rose-400'
                      }`}
                    >
                      {fmtSignedDeg(ms.alt)}
                    </div>
                    <div className="mt-2 text-xs text-dim">
                      {above
                        ? 'столько градусов от горизонта до Луны'
                        : 'сейчас Луна не видна — она под горизонтом'}
                    </div>
                    <div className="mt-5 flex items-end gap-3">
                      <div>
                        <div className="panel-title">Азимут</div>
                        <div className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">
                          {Math.round(ms.az)}°
                        </div>
                      </div>
                      <div className="pb-0.5 font-display text-sm font-semibold text-ice-300">
                        {compassName(ms.az)}
                      </div>
                    </div>
                  </div>
                  <CompassRose az={ms.az} />
                </div>

                <div className="border-t border-line/60" />

                {/* фаза */}
                <div className="flex items-center gap-5">
                  <MoonPhaseIcon phase={ms.phase} size={88} withGlow className="float-slow shrink-0" />
                  <div>
                    <div className="font-display text-base font-semibold text-moon-300">
                      {phaseName(ms.phase)}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-dim">
                      <span>
                        освещено{' '}
                        <b className="font-mono text-ink">{Math.round(ms.illum * 100)}%</b>
                      </span>
                      <span>
                        возраст{' '}
                        <b className="font-mono text-ink">{fmtNum(ms.ageDays)} сут</b>
                      </span>
                      <span>
                        на небе <b className="text-ink">в {ZODIAC_LOC[zi]}</b>
                      </span>
                      <span>
                        до Луны{' '}
                        <b className="font-mono text-ink">{fmtInt(ms.dist)} км</b>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-line/60" />

                {/* события дня */}
                <div>
                  <div className="mb-2.5 flex items-baseline justify-between">
                    <span className="panel-title">Сегодня на небе</span>
                    <span className="font-mono text-[10px] text-faint">{dateLong(viewTime)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { l: 'ВОСХОД', v: rises.length ? timeHM(rises[0].t) : '—' },
                      { l: 'КУЛЬМИНАЦИЯ', v: transit ? timeHM(transit.t) : '—' },
                      { l: 'ЗАХОД', v: sets.length ? timeHM(sets[0].t) : '—' },
                    ].map((c) => (
                      <div
                        key={c.l}
                        className="rounded-lg border border-line/70 bg-night-800/50 px-2 py-3 text-center transition-colors hover:border-moon-400/40"
                      >
                        <div className="font-display text-[9px] tracking-[0.18em] text-faint">{c.l}</div>
                        <div className="mt-1 font-mono text-lg font-semibold text-ink">{c.v}</div>
                      </div>
                    ))}
                  </div>
                  {transit && (
                    <div className="mt-2 text-[11px] text-faint">
                      в кульминации Луна поднимется до{' '}
                      <b className="font-mono text-dim">{fmtSignedDeg(evToday.maxAlt)}</b>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* машина времени */}
        <Reveal className="mt-6">
          <TimeControls
            viewTime={viewTime}
            mode={mode}
            playing={playing}
            trackStyle={trackStyle}
            onScrubMinutes={scrubMinutes}
            onStep={step}
            onPlay={() => {
              setMode('manual');
              setPlaying((p) => !p);
            }}
            onLive={goLive}
            onDate={onDateInput}
          />
        </Reveal>

        {/* траектория + сведения */}
        <Reveal className="mt-6">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="panel h-full">
                <div className="panel-head">
                  <span className="panel-title">Траектория суток</span>
                  <span className="hidden font-mono text-[11px] text-faint sm:inline">
                    наведите и перетащите, чтобы перемотать время
                  </span>
                </div>
                <div className="px-3 pb-3 pt-5 sm:px-5">
                  <AltitudeChart
                    points={curve}
                    day={day}
                    current={viewTime}
                    events={evToday.events}
                    onScrub={scrubToDate}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="panel h-full">
                <div className="panel-head">
                  <span className="panel-title">Сведения</span>
                </div>
                <div className="flex flex-col gap-3.5 p-5">
                  <Tile label="РАССТОЯНИЕ ДО ЛУНЫ">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xl font-semibold tabular-nums text-moon-300">
                        {fmtInt(ms.dist)} км
                      </span>
                      <span className="font-mono text-[10px] text-faint">
                        параллакс {fmtNum(ms.parallax, 2)}°
                      </span>
                    </div>
                    <div className="relative mt-3 h-1.5 rounded-full bg-night-700">
                      <div
                        className="absolute -top-[3.5px] h-3 w-3 -translate-x-1/2 rounded-full bg-moon-400 shadow-[0_0_10px_rgba(242,212,137,0.8)] transition-all duration-500"
                        style={{ left: `${distFrac * 100}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-faint">
                      <span>перигей 356 500</span>
                      <span>апогей 406 700</span>
                    </div>
                  </Tile>

                  <div className="grid grid-cols-2 gap-3.5">
                    <Tile label="ВИДИМОСТЬ СЕГОДНЯ">
                      <div className="font-mono text-lg font-semibold text-ink">
                        {fmtDuration(visibleMinutes)}
                      </div>
                      <div className="mt-2 h-1 rounded-full bg-night-700">
                        <div
                          className="h-1 rounded-full bg-ice-400 transition-all duration-500"
                          style={{ width: `${(visibleMinutes / 1440) * 100}%` }}
                        />
                      </div>
                    </Tile>
                    <Tile label="НЕБО СЕЙЧАС">
                      <div className={`text-[13px] font-semibold leading-snug ${sm.cls}`}>{sm.label}</div>
                      <div className="mt-1 font-mono text-[10px] text-faint">
                        Солнце: {fmtSignedDeg(ss.alt)}
                      </div>
                    </Tile>
                    <Tile label="ВОЗРАСТ ЛУНЫ">
                      <div className="font-mono text-lg font-semibold text-ink">
                        {fmtNum(ms.ageDays)} сут
                      </div>
                      <div className="mt-2 h-1 rounded-full bg-night-700">
                        <div
                          className="h-1 rounded-full bg-moon-400 transition-all duration-500"
                          style={{ width: `${ms.phase * 100}%` }}
                        />
                      </div>
                    </Tile>
                    <Tile label="ЗОДИАКАЛЬНОЕ ПОЛОЖЕНИЕ">
                      <div className="text-[13px] font-semibold text-ink">в {ZODIAC_LOC[zi]}</div>
                      <div className="mt-1 font-mono text-[10px] text-faint">
                        λ {fmtNum(norm360(ms.lambda))}°
                      </div>
                    </Tile>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* фазы */}
        <Reveal className="mt-6">
          <div className="panel">
            <div className="panel-head">
              <span className="panel-title">Фазы Луны впереди</span>
              <span className="font-mono text-[11px] text-faint">ближайшие четыре события</span>
            </div>
            <div className="px-6 py-7">
              <PhaseTimeline events={phases} from={viewTime} />
            </div>
          </div>
        </Reveal>

        {/* местоположение */}
        <Reveal className="mt-6">
          <LocationPanel loc={loc} geo={geo} onSelect={setLoc} onGeo={locate} />
        </Reveal>
      </main>

      <footer className="relative z-10 mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <div className="flex flex-col justify-between gap-3 border-t border-line/40 pt-6 text-[11px] text-faint sm:flex-row">
          <span className="font-mono">
            Полные ряды ELP-2000/82 по Ж. Меусу (табл. 47.A/B) · топоцентрический параллакс ·
            рефракция Беннета · точность ≈ 10″
          </span>
          <span>
            Время в поясе устройства · клавиши ← → листают время (Shift — час), пробел — проигрывание
          </span>
        </div>
      </footer>
    </div>
  );
}
