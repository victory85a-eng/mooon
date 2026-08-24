import { useState } from 'react';
import type { Place } from '../lib/astro';

const CITIES: Place[] = [
  { label: 'Москва', lat: 55.75, lon: 37.62 },
  { label: 'Санкт-Петербург', lat: 59.94, lon: 30.31 },
  { label: 'Новосибирск', lat: 55.03, lon: 82.92 },
  { label: 'Екатеринбург', lat: 56.84, lon: 60.65 },
  { label: 'Казань', lat: 55.79, lon: 49.12 },
  { label: 'Владивосток', lat: 43.12, lon: 131.89 },
  { label: 'Сочи', lat: 43.6, lon: 39.73 },
  { label: 'Мурманск', lat: 68.97, lon: 33.08 },
  { label: 'Калининград', lat: 54.71, lon: 20.51 },
  { label: 'Алматы', lat: 43.24, lon: 76.95 },
  { label: 'Минск', lat: 53.9, lon: 27.56 },
  { label: 'Лондон', lat: 51.51, lon: -0.13 },
  { label: 'Нью-Йорк', lat: 40.71, lon: -74.01 },
  { label: 'Токио', lat: 35.68, lon: 139.69 },
];

export function formatCoords(lat: number, lon: number): string {
  const la = `${Math.abs(lat).toFixed(2).replace('.', ',')}° ${lat >= 0 ? 'с. ш.' : 'ю. ш.'}`;
  const lo = `${Math.abs(lon).toFixed(2).replace('.', ',')}° ${lon >= 0 ? 'в. д.' : 'з. д.'}`;
  return `${la} · ${lo}`;
}

interface Props {
  loc: Place;
  geo: { status: 'idle' | 'busy' | 'ok' | 'err'; msg?: string };
  onSelect: (p: Place) => void;
  onGeo: () => void;
}

const GpsIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
    <path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22" strokeLinecap="round" />
    <circle cx="12" cy="12" r="7.5" />
  </svg>
);

export default function LocationPanel({ loc, geo, onSelect, onGeo }: Props) {
  const [latS, setLatS] = useState('');
  const [lonS, setLonS] = useState('');
  const [err, setErr] = useState('');

  const apply = () => {
    const lat = parseFloat(latS.replace(',', '.'));
    const lon = parseFloat(lonS.replace(',', '.'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setErr('Введите числа, например 55,75 и 37,62');
      return;
    }
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setErr('Широта −90…90, долгота −180…180');
      return;
    }
    setErr('');
    onSelect({ label: 'Свои координаты', lat, lon });
  };

  const inputCls =
    'w-full rounded-md border border-line bg-night-800/80 px-3 py-2 font-mono text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-moon-400/70';

  return (
    <div className="panel">
      <div className="panel-head">
        <span className="panel-title">Точка наблюдения</span>
        <span className="hidden font-mono text-[11px] text-faint sm:inline">
          небо рассчитывается для ваших координат
        </span>
      </div>

      <div className="grid gap-8 px-5 py-6 md:px-7 lg:grid-cols-[330px_1fr]">
        {/* текущая точка + GPS + ручной ввод */}
        <div className="flex flex-col gap-5">
          <div>
            <div className="font-display text-[10px] tracking-[0.24em] text-faint">СЕЙЧАС ВЫБРАНО</div>
            <div className="mt-1.5 font-display text-2xl font-semibold text-ink">{loc.label}</div>
            <div className="mt-1 font-mono text-xs text-dim">{formatCoords(loc.lat, loc.lon)}</div>
          </div>

          <button
            onClick={onGeo}
            disabled={geo.status === 'busy'}
            className="flex w-fit items-center gap-2.5 rounded-full border border-moon-400/60 bg-moon-400/10 px-5 py-2.5 font-display text-[11px] font-semibold tracking-[0.16em] text-moon-300 transition-all hover:bg-moon-400/20 hover:shadow-[0_0_24px_rgba(242,212,137,0.25)] active:scale-95 disabled:opacity-60"
          >
            <span className={geo.status === 'busy' ? 'animate-spin' : ''}>
              <GpsIcon />
            </span>
            {geo.status === 'busy' ? 'ОПРЕДЕЛЯЕМ…' : 'НАЙТИ МЕНЯ ПО GPS'}
          </button>
          {geo.status === 'err' && <div className="text-xs text-rose-400">{geo.msg}</div>}
          {geo.status === 'ok' && <div className="text-xs text-ice-400">Координаты определены — радар наведён.</div>}

          <div className="border-t border-line/60 pt-4">
            <div className="font-display text-[10px] tracking-[0.24em] text-faint">ИЛИ ВРУЧНУЮ</div>
            <div className="mt-2.5 flex gap-2">
              <input
                value={latS}
                onChange={(e) => setLatS(e.target.value)}
                placeholder="широта 55,75"
                className={inputCls}
                inputMode="decimal"
              />
              <input
                value={lonS}
                onChange={(e) => setLonS(e.target.value)}
                placeholder="долгота 37,62"
                className={inputCls}
                inputMode="decimal"
              />
            </div>
            {err && <div className="mt-1.5 text-xs text-rose-400">{err}</div>}
            <button
              onClick={apply}
              className="mt-2.5 rounded-md border border-line bg-night-800/80 px-4 py-2 text-sm font-semibold text-dim transition-all hover:border-moon-400/60 hover:text-moon-300 active:scale-95"
            >
              Навести радар
            </button>
          </div>
        </div>

        {/* города */}
        <div>
          <div className="font-display text-[10px] tracking-[0.24em] text-faint">БЫСТРЫЙ ВЫБОР</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {CITIES.map((c) => {
              const active = c.label === loc.label;
              return (
                <button
                  key={c.label}
                  onClick={() => onSelect(c)}
                  className={`rounded-full border px-4 py-2 text-sm transition-all active:scale-95 ${
                    active
                      ? 'border-moon-400 bg-moon-400 text-night-900 font-semibold shadow-[0_0_18px_rgba(242,212,137,0.35)]'
                      : 'border-line bg-night-800/70 text-dim hover:border-ice-400/60 hover:text-ice-300'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          <p className="mt-5 max-w-md text-xs leading-relaxed text-faint">
            Координаты сдвигают Луну на небе заметно: каждый градус широты меняет высоту кульминации,
            а долгота — момент восхода. Время на экране — в часовом поясе вашего устройства.
          </p>
        </div>
      </div>
    </div>
  );
}
