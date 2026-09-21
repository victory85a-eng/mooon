import { useState, useEffect, useMemo } from 'react';
import { getMoonPosition, getSunPosition, formatCoords, getCompassDirection, getMoonPhaseName, type Place } from './lib/astro';

// Города по умолчанию
const CITIES: Place[] = [
  { label: 'Москва', lat: 55.75, lon: 37.62 },
  { label: 'Санкт-Петербург', lat: 59.93, lon: 30.32 },
  { label: 'Новосибирск', lat: 55.03, lon: 82.92 },
  { label: 'Екатеринбург', lat: 56.84, lon: 60.60 },
  { label: 'Казань', lat: 55.79, lon: 49.11 },
  { label: 'Владивосток', lat: 43.12, lon: 131.87 },
  { label: 'Сочи', lat: 43.60, lon: 39.73 },
  { label: 'Мурманск', lat: 68.97, lon: 33.08 },
];

function App() {
  const [location, setLocation] = useState<Place>(CITIES[0]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLive, setIsLive] = useState(true);
  const [compassEnabled, setCompassEnabled] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [calibrationOffset, setCalibrationOffset] = useState(0);
  const [showCalibration, setShowCalibration] = useState(false);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Обновление времени
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [isLive]);

  // Получение геолокации
  const requestGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }
    
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          label: 'Моё местоположение',
          lat: position.coords.latitude,
          lon: position.coords.longitude
        });
        setGeoStatus('success');
      },
      () => {
        setGeoStatus('error');
      }
    );
  };

  // Вычисление позиции Луны
  const moonPos = useMemo(() => getMoonPosition(currentTime, location), [currentTime, location]);
  const sunPos = useMemo(() => getSunPosition(currentTime, location), [currentTime, location]);

  // Компас
  useEffect(() => {
    if (!compassEnabled) return;

    const handler = (event: DeviceOrientationEvent) => {
      let heading: number | null = null;

      // iOS
      if ((event as any).webkitCompassHeading !== undefined) {
        heading = (event as any).webkitCompassHeading;
      }
      // Android
      else if (event.alpha !== null) {
        heading = (360 - event.alpha) % 360;
      }

      if (heading !== null) {
        setDeviceHeading(heading);
      }
    };

    window.addEventListener('deviceorientation', handler, true);
    return () => window.removeEventListener('deviceorientation', handler, true);
  }, [compassEnabled]);

  const toggleCompass = async () => {
    if (compassEnabled) {
      setCompassEnabled(false);
      setDeviceHeading(null);
      setCalibrationOffset(0);
      setShowCalibration(false);
    } else {
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const permission = await (DeviceOrientationEvent as any).requestPermission();
          if (permission === 'granted') {
            setCompassEnabled(true);
          }
        } catch (err) {
          console.error(err);
        }
      } else {
        setCompassEnabled(true);
      }
    }
  };

  const calibrate = () => {
    if (deviceHeading !== null) {
      setCalibrationOffset(deviceHeading);
      setShowCalibration(false);
    }
  };

  const calibratedHeading = deviceHeading !== null 
    ? (deviceHeading - calibrationOffset + 360) % 360 
    : null;

  const moonAboveHorizon = moonPos.alt > 0;
  const moonDirection = getCompassDirection(moonPos.az);
  const moonPhaseName = getMoonPhaseName(moonPos.phase);

  // Сброс приложения
  const resetApp = () => {
    setCurrentTime(new Date());
    setIsLive(true);
    setCompassEnabled(false);
    setDeviceHeading(null);
    setCalibrationOffset(0);
    setShowCalibration(false);
    setLocation(CITIES[0]);
  };

  return (
    <div className="min-h-screen relative">
      {/* Звёздное небо */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at top, #1a2f4a 0%, #0a1628 100%)'
        }} />
        {Array.from({ length: 100 }).map((_, i) => (
          <div
            key={i}
            className="star"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${Math.random() * 2 + 1}px`,
              height: `${Math.random() * 2 + 1}px`,
              animationDelay: `${Math.random() * 3}s`
            }}
          />
        ))}
      </div>

      {/* Контент */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8">
        {/* Заголовок */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ fontFamily: 'Unbounded' }}>
            Где Луна<span className="text-yellow-400">?</span>
          </h1>
          <p className="text-sm opacity-70">Небесный радар</p>
        </div>

        {/* Время */}
        <div className="bg-blue-900/30 backdrop-blur-sm rounded-lg p-6 mb-6 border border-blue-700/30">
          <div className="text-center">
            <div className="text-3xl font-mono font-bold mb-2">
              {currentTime.toLocaleTimeString('ru-RU')}
            </div>
            <div className="text-sm opacity-70">
              {currentTime.toLocaleDateString('ru-RU', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </div>

        {/* Основная информация о Луне */}
        <div className="bg-blue-900/30 backdrop-blur-sm rounded-lg p-6 mb-6 border border-blue-700/30">
          <h2 className="text-xl font-semibold mb-4">Луна сейчас</h2>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="text-sm opacity-70 mb-1">Высота</div>
              <div className={`text-2xl font-bold ${moonAboveHorizon ? 'text-yellow-400' : 'text-red-400'}`}>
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm opacity-70 mb-1">Фаза</div>
              <div className="text-lg font-semibold">{moonPhaseName}</div>
            </div>
            <div>
              <div className="text-sm opacity-70 mb-1">Расстояние</div>
              <div className="text-lg font-semibold">{Math.round(moonPos.dist).toLocaleString()} км</div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-blue-800/30">
            {moonAboveHorizon ? (
              <div className="text-center">
                <div className="text-lg font-semibold text-yellow-400 mb-1">
                  Луна видна на небе!
                </div>
                <div className="text-sm">
                  Смотрите на {moonDirection}, поднимите голову на {moonPos.alt.toFixed(0)}°
                </div>
              </div>
            ) : (
              <div className="text-center text-red-400">
                Луна под горизонтом
              </div>
            )}
          </div>
        </div>

        {/* Компас */}
        <div className="bg-blue-900/30 backdrop-blur-sm rounded-lg p-6 mb-6 border border-blue-700/30">
          <h2 className="text-xl font-semibold mb-4">Компас направления</h2>
          
          <div className="text-center mb-4">
            <button
              onClick={toggleCompass}
              className={`px-6 py-3 rounded-full font-semibold transition-all ${
                compassEnabled
                  ? 'bg-yellow-400 text-blue-900'
                  : 'bg-blue-800/50 text-yellow-400 border border-yellow-400/50'
              }`}
            >
              {compassEnabled ? '🧭 ВЫКЛЮЧИТЬ КОМПАС' : '🧭 ВКЛЮЧИТЬ КОМПАС'}
            </button>
          </div>

          {compassEnabled && (
            <>
              {calibratedHeading !== null && (
                <div className="text-center text-sm mb-4 opacity-70">
                  Направление устройства: {calibratedHeading.toFixed(0)}°
                </div>
              )}

              {!showCalibration ? (
                <div className="text-center">
                  <button
                    onClick={() => setShowCalibration(true)}
                    className="px-4 py-2 rounded bg-blue-800/50 text-sm border border-blue-600/50"
                  >
                    ⚙️ КАЛИБРОВАТЬ
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-3">
                  <div className="text-sm">
                    Повернитесь лицом на <b>СЕВЕР</b> и нажмите кнопку
                  </div>
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={calibrate}
                      className="px-4 py-2 rounded bg-yellow-400/20 text-yellow-400 text-sm border border-yellow-400/50"
                    >
                      ✓ Я СМОТРЮ НА СЕВЕР
                    </button>
                    <button
                      onClick={() => setShowCalibration(false)}
                      className="px-4 py-2 rounded bg-blue-800/50 text-sm border border-blue-600/50"
                    >
                      ✗ ОТМЕНА
                    </button>
                  </div>
                </div>
              )}

              {/* SVG компас */}
              <div className="mt-6 flex justify-center">
                <svg viewBox="0 0 300 300" className="w-full max-w-xs">
                  <circle cx="150" cy="150" r="145" fill="#0a1628" stroke="#1e3a5f" strokeWidth="2" />
                  
                  {/* Поворачиваемые стороны света */}
                  <g style={{
                    transform: calibratedHeading !== null ? `rotate(${-calibratedHeading}deg)` : 'none',
                    transformOrigin: '150px 150px',
                    transition: 'transform 0.3s ease-out'
                  }}>
                    <text x="150" y="40" textAnchor="middle" fill="#a8dcf0" fontSize="24" fontWeight="bold">С</text>
                    <text x="260" y="155" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">В</text>
                    <text x="150" y="270" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">Ю</text>
                    <text x="40" y="155" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">З</text>
                  </g>

                  {/* Стрелка на Луну */}
                  <g style={{
                    transform: `rotate(${compassEnabled && calibratedHeading !== null 
                      ? ((moonPos.az - calibratedHeading + 360) % 360) 
                      : moonPos.az}deg)`,
                    transformOrigin: '150px 150px',
                    transition: 'transform 0.6s ease-out'
                  }}>
                    <line x1="150" y1="150" x2="150" y2="50" 
                      stroke={moonAboveHorizon ? '#f2d489' : '#d98b8b'} 
                      strokeWidth="3" />
                    <circle cx="150" cy="50" r="8" 
                      fill={moonAboveHorizon ? '#f7e3ae' : '#d98b8b'} />
                  </g>

                  {/* Центр */}
                  <circle cx="150" cy="150" r="6" fill="#f7e3ae" />
                </svg>
              </div>
            </>
          )}
        </div>

        {/* Выбор местоположения */}
        <div className="bg-blue-900/30 backdrop-blur-sm rounded-lg p-6 mb-6 border border-blue-700/30">
          <h2 className="text-xl font-semibold mb-4">Местоположение</h2>
          
          <div className="mb-4">
            <div className="text-sm opacity-70 mb-1">Текущее</div>
            <div className="text-lg font-semibold">{location.label}</div>
            <div className="text-sm opacity-70">{formatCoords(location.lat, location.lon)}</div>
          </div>

          <button
            onClick={requestGeolocation}
            disabled={geoStatus === 'loading'}
            className="w-full py-3 rounded-lg bg-blue-800/50 border border-blue-600/50 font-semibold mb-4 disabled:opacity-50"
          >
            {geoStatus === 'loading' ? 'ОПРЕДЕЛЯЕМ...' : '📍 НАЙТИ МЕНЯ ПО GPS'}
          </button>

          {geoStatus === 'error' && (
            <div className="text-red-400 text-sm mb-4 text-center">
              Не удалось определить местоположение
            </div>
          )}

          <div className="text-sm opacity-70 mb-2">Или выберите город:</div>
          <div className="grid grid-cols-2 gap-2">
            {CITIES.map(city => (
              <button
                key={city.label}
                onClick={() => setLocation(city)}
                className={`py-2 px-3 rounded text-sm transition-all ${
                  location.label === city.label
                    ? 'bg-yellow-400 text-blue-900 font-semibold'
                    : 'bg-blue-800/50 border border-blue-600/50'
                }`}
              >
                {city.label}
              </button>
            ))}
          </div>
        </div>

        {/* Кнопка сброса */}
        <div className="text-center mb-6">
          <button
            onClick={resetApp}
            className="px-6 py-3 rounded-lg bg-red-900/30 border border-red-700/50 text-red-400 font-semibold hover:bg-red-900/50 transition-all"
          >
            🔄 СБРОСИТЬ ПРИЛОЖЕНИЕ
          </button>
        </div>

        {/* Подвал */}
        <div className="text-center text-sm opacity-50">
          Алгоритмы на основе астрономических вычислений Ж. Меуса
        </div>
      </div>
    </div>
  );
}

export default App;
