interface Props {
  currentTime: Date;
  setCurrentTime: (d: Date) => void;
  isLive: boolean;
  setIsLive: (b: boolean) => void;
}

export default function TimeControls({ currentTime, setCurrentTime, isLive, setIsLive }: Props) {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const localISODate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

  const scrubMin = (m: number) => {
    setIsLive(false);
    const day = new Date(currentTime);
    day.setHours(0, 0, 0, 0);
    setCurrentTime(new Date(day.getTime() + m * 60000));
  };

  const step = (dm: number) => {
    setIsLive(false);
    setCurrentTime(new Date(currentTime.getTime() + dm * 60000));
  };

  const goLive = () => {
    setIsLive(true);
    setCurrentTime(new Date());
  };

  const onDate = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    setIsLive(false);
    const newDate = new Date(currentTime);
    newDate.setFullYear(y, m - 1, d);
    setCurrentTime(newDate);
  };

  return (
    <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Машина времени</h2>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={goLive} style={{
              padding: '8px 16px',
              borderRadius: '9999px',
              fontWeight: 600,
              fontSize: '11px',
              letterSpacing: '0.18em',
              background: isLive ? '#f2d489' : 'rgba(30, 58, 95, 0.5)',
              color: isLive ? '#0a1628' : '#e8f0f8',
              border: isLive ? 'none' : '1px solid rgba(30, 58, 95, 0.7)'
            }}>
              СЕЙЧАС
            </button>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[{ l: '−1ч', d: -60 }, { l: '−15м', d: -15 }, { l: '+15м', d: 15 }, { l: '+1ч', d: 60 }].map(b => (
              <button key={b.l} onClick={() => step(b.d)} style={{
                padding: '4px 10px',
                borderRadius: '4px',
                background: 'rgba(30, 58, 95, 0.5)',
                border: '1px solid rgba(30, 58, 95, 0.7)',
                color: '#e8f0f8',
                fontFamily: 'monospace',
                fontSize: '11px'
              }}>
                {b.l}
              </button>
            ))}
          </div>
        </div>

        <div style={{ minWidth: '190px' }}>
          <div style={{ fontSize: '52px', fontWeight: 700, fontFamily: 'monospace', letterSpacing: '-0.02em' }}>
            {isLive ? (
              `${pad2(currentTime.getHours())}:${pad2(currentTime.getMinutes())}:${pad2(currentTime.getSeconds())}`
            ) : (
              `${pad2(currentTime.getHours())}:${pad2(currentTime.getMinutes())}`
            )}
          </div>
          <div style={{ fontSize: '10px', letterSpacing: '0.22em', color: isLive ? '#f2d489' : '#a8dcf0', marginTop: '6px' }}>
            {isLive ? '● РЕАЛЬНОЕ ВРЕМЯ' : 'ВЫБРАННЫЙ МОМЕНТ'}
          </div>
        </div>

        <div style={{ minWidth: '240px', flex: 1 }}>
          <input type="range" min={0} max={1439} value={minutesOfDay(currentTime)} onChange={e => scrubMin(Number(e.target.value))} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'monospace', fontSize: '10px', opacity: 0.7, marginTop: '6px' }}>
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '10px', letterSpacing: '0.22em', opacity: 0.7 }}>ДАТА</label>
          <input type="date" value={localISODate(currentTime)} onChange={e => e.target.value && onDate(e.target.value)} 
            style={{
              padding: '6px 12px',
              borderRadius: '4px',
              background: 'rgba(30, 58, 95, 0.5)',
              border: '1px solid rgba(30, 58, 95, 0.7)',
              color: '#e8f0f8',
              fontFamily: 'monospace',
              fontSize: '14px'
            }} />
        </div>
      </div>
    </div>
  );
}
