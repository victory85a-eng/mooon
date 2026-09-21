import MoonPhaseIcon from './MoonPhaseIcon';
import type { PhaseKind } from '../lib/astro';
import { daysUntil, dateMedium, timeHM } from '../lib/format';

const KIND: Record<PhaseKind, { label: string; phase: number }> = {
  new: { label: 'Новолуние', phase: 0.0001 },
  first: { label: 'Первая четверть', phase: 0.25 },
  full: { label: 'Полнолуние', phase: 0.5 },
  last: { label: 'Последняя четверть', phase: 0.75 },
};

export default function PhaseTimeline({
  events,
  from,
}: {
  events: { t: Date; kind: PhaseKind }[];
  from: Date;
}) {
  return (
    <div className="relative">
      {/* нить времени */}
      <div
        className="absolute left-[8%] right-[8%] top-[30px] hidden h-px md:block"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(242,212,137,0.45) 18%, rgba(127,196,228,0.4) 82%, transparent)',
        }}
      />
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
        {events.map((e, i) => {
          const k = KIND[e.kind];
          const big = e.kind === 'full';
          return (
            <div key={i} className="relative z-10 flex flex-col items-center text-center">
              <div
                className={`rounded-full border bg-night-850 p-1.5 transition-transform duration-300 hover:scale-110 ${
                  big
                    ? 'border-moon-400/70 shadow-[0_0_28px_rgba(242,212,137,0.35)]'
                    : 'border-line'
                }`}
              >
                <MoonPhaseIcon phase={k.phase} size={big ? 52 : 42} withGlow={big} />
              </div>
              <div className={`mt-3 font-semibold ${big ? 'text-moon-300' : 'text-ink'}`}>{k.label}</div>
              <div className="mt-0.5 font-mono text-xs text-dim">
                {dateMedium(e.t)}, {timeHM(e.t)}
              </div>
              <div className="mt-1 font-display text-[10px] tracking-[0.18em] text-ice-400/90 uppercase">
                {daysUntil(from, e.t)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
