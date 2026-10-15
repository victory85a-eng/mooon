import { useState, useEffect, useMemo } from 'react';
import { 
  getMoonPosition, 
  getSunPosition, 
  formatCoords, 
  getCompassDirection, 
  getMoonPhaseName,
  getMoonEvents,
  getMoonPhases,
  getMoonTrajectory,
  type Place 
} from './lib/astro';
import SkyRadar from './components/SkyRadar';
import AltitudeChart from './components/AltitudeChart';
import TimeControls from './components/TimeControls';
import GyroCompass from './components/GyroCompass';
import LocationPanel from './components/LocationPanel';
import PhaseTimeline from './components/PhaseTimeline';

const CITIES: Place[] = [
  { label: 'Москва', lat: 55.75, lon: 37.62 },
  { label: 'Санкт-Петербург', lat: 59.93, lon: 30.32 },
  { label: 'Новосибирск', lat: 55.03, lon: 82.92 },
  { label: 'Екатеринбург', lat: 56.84, lon: 60.60 },
  { label: 'Казань', lat: 55.79, lon: 49.11 },
  { label: 'Владивосток', lat: 43.12, lon: 131.87 },
  { label: 'Сочи', lat: 43.60, lon: 39.73 },
  { label: 'Мурманск', lat: 68.97, lon: 33.08 },
  { label: 'Лондон', lat: 51.51, lon: -0.13 },
  { label: 'Нью-Йорк', lat: 40.71, lon: -74.01 },
];

function App() {
  const [location, setLocation] = useState<Place>(CITIES[0]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLive, setIsLive] = useState(true);

  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, [isLive]);

  const moonPos = useMemo(() => getMoonPosition(currentTime, location), [currentTime, location]);
  const sunPos = useMemo(() => getSunPosition(currentTime, location), [currentTime, location]);
  const moonEvents = useMemo(() => getMoonEvents(currentTime, location), [currentTime, location]);
  const moonPhases = useMemo(() => getMoonPhases(currentTime, 4), [currentTime]);
  const moonTrajectory = useMemo(() => getMoonTrajectory(currentTime, location), [currentTime, location]);

  const moonAboveHorizon = moonPos.alt > 0;
  const moonDirection = getCompassDirection(moonPos.az);
  const moonPhaseName = getMoonPhaseName(moonPos.phase);

  const resetApp = () => {
    setCurrentTime(new Date());
    setIsLive(true);
    setLocation(CITIES[0]);
  };

  const riseEvent = moonEvents.events.find(e => e.kind === 'rise');
  const setEvent = moonEvents.events.find(e => e.kind === 'set');
  const transitEvent = moonEvents.events.find(e => e.kind === 'transit');

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const timeHM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  return (
    <div className="min-h-screen relative" style={{ background: '#0a1628' }}>
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Unbounded' }}>
            Где Луна<span style={{ color: '#f2d489' }}>?</span>
          </h1>
          <p className="text-sm opacity-70">Небесный радар</p>
        </div>

        <TimeControls 
          currentTime={currentTime} 
          setCurrentTime={setCurrentTime} 
          isLive={isLive} 
          setIsLive={setIsLive} 
        />

        <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Небосвод</h2>
          <SkyRadar 
            alt={moonPos.alt} 
            az={moonPos.az} 
            sunAlt={sunPos.alt} 
            sunAz={sunPos.az} 
            phase={moonPos.phase} 
            trail={moonTrajectory.map(p => ({ alt: p.alt, az: p.az }))} 
            below={!moonAboveHorizon} 
          />
          <div className="text-center text-sm opacity-70 mt-2">
            Север сверху · Восток справа
          </div>
        </div>

        <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Луна сейчас</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="text-sm opacity-70 mb-1">Высота</div>
              <div className="text-2xl font-bold" style={{ color: moonAboveHorizon ? '#f2d489' : '#d98b8b' }}>
                {moonPos.alt.toFixed(1)}°
              </div>
            </div>
            <div>
              <div className="text-sm opacity-70 mb-1">Азимут</div>
              <div className="text-2xl font-bold">
                {moonPos.az.toFixed(0)}° ({moonDirection})
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="text-sm opacity-70 mb-1">Фаза</div>
              <div className="text-lg font-semibold">{moonPhaseName}</div>
            </div>
            <div>
              <div className="text-sm opacity-70 mb-1">Расстояние</div>
              <div className="text-lg font-semibold">{Math.round(moonPos.dist).toLocaleString()} км</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '4px', padding: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>Восход</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>{riseEvent ? timeHM(riseEvent.t) : '—'}</div>
            </div>
            <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '4px', padding: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>Кульминация</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>{transitEvent ? timeHM(transitEvent.t) : '—'}</div>
            </div>
            <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '4px', padding: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>Заход</div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>{setEvent ? timeHM(setEvent.t) : '—'}</div>
            </div>
          </div>
          <div style={{ marginTop: '16px', padding: '12px', borderRadius: '8px', background: 'rgba(30, 58, 95, 0.3)' }}>
            {moonAboveHorizon ? (
              <div className="text-center">
                <div className="text-lg font-semibold mb-1" style={{ color: '#f2d489' }}>Луна видна на небе!</div>
                <div className="text-sm">Смотрите на {moonDirection}, поднимите голову на {moonPos.alt.toFixed(0)}°</div>
              </div>
            ) : (
              <div className="text-center" style={{ color: '#d98b8b' }}>Луна под горизонтом</div>
            )}
          </div>
        </div>

        <GyroCompass moonAz={moonPos.az} moonAlt={moonPos.alt} />

        <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Траектория Луны за сутки</h2>
          <AltitudeChart 
            points={moonTrajectory.map(p => ({ t: p.time, alt: p.alt }))} 
            day={new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate())} 
            current={currentTime} 
            events={moonEvents.events} 
            onScrub={(d) => { setIsLive(false); setCurrentTime(d); }} 
          />
          <div className="text-center text-sm opacity-70 mt-2">
            Время: 00:00 — 24:00 | Высота: -90° — +90°
          </div>
        </div>

        <PhaseTimeline phases={moonPhases} />

        <LocationPanel location={location} setLocation={setLocation} />

        <div className="text-center mb-6">
          <button onClick={resetApp} style={{
            padding: '12px 24px',
            borderRadius: '8px',
            background: 'rgba(127, 29, 29, 0.3)',
            border: '1px solid rgba(127, 29, 29, 0.5)',
            color: '#d98b8b',
            fontWeight: 600
          }}>
            🔄 СБРОСИТЬ ПРИЛОЖЕНИЕ
          </button>
        </div>

        <div className="text-center text-sm opacity-50">
          Алгоритмы на основе астрономических вычислений Ж. Меуса
        </div>
      </div>
    </div>
  );
}

export default App;
