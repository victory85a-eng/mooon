import MoonPhaseIcon from './MoonPhaseIcon';

interface Phase {
  date: Date;
  phase: 'new' | 'first' | 'full' | 'last';
  illumination: number;
}

interface Props {
  phases: Phase[];
}

export default function PhaseTimeline({ phases }: Props) {
  const dateMedium = (d: Date) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const timeHM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  const daysUntil = (from: Date, to: Date) => {
    const d = Math.round((to.getTime() - from.getTime()) / 86400000);
    if (d <= 0) return 'сегодня';
    if (d === 1) return 'завтра';
    return `через ${d} дн.`;
  };

  const phaseLabels: Record<string, string> = {
    new: 'Новолуние',
    first: 'Первая четверть',
    full: 'Полнолуние',
    last: 'Последняя четверть'
  };

  return (
    <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Ближайшие фазы Луны</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
        {phases.map((phase, i) => {
          const big = phase.phase === 'full';
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <div style={{
                borderRadius: '9999px',
                border: big ? '1px solid rgba(242, 212, 137, 0.7)' : '1px solid #1e3a5f',
                background: '#0b1b33',
                padding: '6px',
                boxShadow: big ? '0 0 28px rgba(242,212,137,0.35)' : 'none'
              }}>
                <MoonPhaseIcon phase={phase.phase === 'new' ? 0.0001 : phase.phase === 'first' ? 0.25 : phase.phase === 'full' ? 0.5 : 0.75} size={big ? 52 : 42} withGlow={big} />
              </div>
              <div style={{ marginTop: '12px', fontWeight: 600, color: big ? '#f7e3ae' : '#e8f0f8' }}>
                {phaseLabels[phase.phase]}
              </div>
              <div style={{ marginTop: '2px', fontFamily: 'monospace', fontSize: '12px', opacity: 0.7 }}>
                {dateMedium(phase.date)}, {timeHM(phase.date)}
              </div>
              <div style={{ marginTop: '4px', fontSize: '10px', letterSpacing: '0.18em', color: '#a8dcf0', textTransform: 'uppercase' }}>
                {daysUntil(new Date(), phase.date)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
