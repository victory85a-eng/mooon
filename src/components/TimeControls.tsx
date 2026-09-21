import type { CSSProperties } from 'react';
import { localISODate, minutesOfDay, pad2, timeHMS } from '../lib/format';

interface Props {
  viewTime: Date;
  mode: 'live' | 'manual';
  playing: boolean;
  trackStyle: CSSProperties;
  onScrubMinutes: (m: number) => void;
  onStep: (dm: number) => void;
  onPlay: () => void;
  onLive: () => void;
  onDate: (iso: string) => void;
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M8 5.5v13l11-6.5z" />
  </svg>
);
const PauseIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
    <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" />
  </svg>
);
const LiveIcon = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
    <circle cx="12" cy="12" r="5" />
    <path
      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14z"
      opacity="0.45"
    />
  </svg>
);

function StepBtn({ label, onClick, title }: { label: string; onClick: () => void; title: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="rounded-md border border-line bg-night-800/80 px-2.5 py-1 font-mono text-[11px] text-dim transition-all hover:border-moon-400/60 hover:text-moon-300 active:scale-95"
    >
      {label}
    </button>
  );
}

export default function TimeControls({
  viewTime,
  mode,
  playing,
  trackStyle,
  onScrubMinutes,
  onStep,
  onPlay,
  onLive,
  onDate,
}: Props) {
  const mins = minutesOfDay(viewTime);
  const live = mode === 'live';

  return (
    <div className="panel">
      <div className="panel-head">
        <span className="panel-title">Машина времени</span>
        <span className="hidden font-mono text-[11px] text-faint sm:inline">
          {live ? 'следим за небом в реальном времени' : 'путешествуем по времени'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-6 px-5 py-5 md:px-7">
        {/* режим + шаги */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={onLive}
              className={`flex items-center gap-2 rounded-full px-4 py-2 font-display text-[11px] font-semibold tracking-[0.18em] transition-all active:scale-95 ${
                live
                  ? 'bg-moon-400 text-night-900 shadow-[0_0_24px_rgba(242,212,137,0.4)]'
                  : 'border border-line bg-night-800/80 text-dim hover:border-moon-400/60 hover:text-moon-300'
              }`}
              title="Вернуться к реальному времени"
            >
              <span className={live ? 'live-dot h-2 w-2 rounded-full bg-night-900' : 'h-2 w-2 rounded-full bg-faint'} />
              <LiveIcon />
              СЕЙЧАС
            </button>
            <button
              onClick={onPlay}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all active:scale-90 ${
                playing
                  ? 'border-moon-400 bg-moon-400/15 text-moon-300 shadow-[0_0_18px_rgba(242,212,137,0.35)]'
                  : 'border-line bg-night-800/80 text-dim hover:border-moon-400/60 hover:text-moon-300'
              }`}
              title={playing ? 'Пауза' : 'Проиграть сутки (ускорение ×2400)'}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <StepBtn label="−1ч" onClick={() => onStep(-60)} title="На час назад" />
            <StepBtn label="−15м" onClick={() => onStep(-15)} title="На 15 минут назад" />
            <StepBtn label="+15м" onClick={() => onStep(15)} title="На 15 минут вперёд" />
            <StepBtn label="+1ч" onClick={() => onStep(60)} title="На час вперёд" />
          </div>
        </div>

        {/* крупное время */}
        <div className="min-w-[190px]">
          <div className="font-mono text-[52px] font-bold leading-none tracking-tight text-ink tabular-nums">
            {live ? timeHMS(viewTime) : `${pad2(viewTime.getHours())}:${pad2(viewTime.getMinutes())}`}
          </div>
          <div className={`mt-1.5 font-display text-[10px] tracking-[0.22em] ${live ? 'text-moon-400' : 'text-ice-400'}`}>
            {live ? '● РЕАЛЬНОЕ ВРЕМЯ' : 'ВЫБРАННЫЙ МОМЕНТ'}
          </div>
        </div>

        {/* слайдер суток */}
        <div className="min-w-[240px] flex-1">
          <input
            type="range"
            min={0}
            max={1439}
            value={mins}
            onChange={(e) => onScrubMinutes(Number(e.target.value))}
            className="sky-range"
            style={trackStyle}
            aria-label="Время суток"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-faint">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
        </div>

        {/* дата */}
        <div className="flex flex-col gap-2">
          <label className="font-display text-[10px] tracking-[0.22em] text-faint" htmlFor="sky-date">
            ДАТА
          </label>
          <input
            id="sky-date"
            type="date"
            value={localISODate(viewTime)}
            onChange={(e) => e.target.value && onDate(e.target.value)}
            className="rounded-md border border-line bg-night-800/80 px-3 py-1.5 font-mono text-sm text-ink outline-none transition-colors focus:border-moon-400/70"
          />
        </div>
      </div>
    </div>
  );
}
