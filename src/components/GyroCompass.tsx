import { useState, useEffect } from 'react';
import { getCompassDirection } from '../lib/astro';

interface Props {
  moonAz: number;
  moonAlt: number;
}

export default function GyroCompass({ moonAz, moonAlt }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [calibrationOffset, setCalibrationOffset] = useState(0);
  const [showCalibration, setShowCalibration] = useState(false);

  const toggleCompass = async () => {
    if (enabled) {
      setEnabled(false);
      setDeviceHeading(null);
      setCalibrationOffset(0);
      setShowCalibration(false);
    } else {
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const permission = await (DeviceOrientationEvent as any).requestPermission();
          if (permission === 'granted') setEnabled(true);
        } catch (err) {
          console.error(err);
        }
      } else {
        setEnabled(true);
      }
    }
  };

  useEffect(() => {
    if (!enabled) return;

    const handler = (event: DeviceOrientationEvent) => {
      let heading: number | null = null;
      if ((event as any).webkitCompassHeading !== undefined) {
        heading = (event as any).webkitCompassHeading;
      } else if (event.alpha !== null) {
        heading = (360 - event.alpha) % 360;
      }
      if (heading !== null) setDeviceHeading(heading);
    };

    window.addEventListener('deviceorientation', handler, true);
    return () => window.removeEventListener('deviceorientation', handler, true);
  }, [enabled]);

  const calibrate = () => {
    if (deviceHeading !== null) {
      setCalibrationOffset(deviceHeading);
      setShowCalibration(false);
    }
  };

  const calibratedHeading = deviceHeading !== null ? (deviceHeading - calibrationOffset + 360) % 360 : null;
  const moonAboveHorizon = moonAlt > 0;
  const moonDirection = getCompassDirection(moonAz);

  return (
    <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Компас направления</h2>
      
      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <button onClick={toggleCompass} style={{
          padding: '12px 24px',
          borderRadius: '9999px',
          fontWeight: 600,
          background: enabled ? '#f2d489' : 'rgba(30, 58, 95, 0.5)',
          color: enabled ? '#0a1628' : '#f2d489',
          border: enabled ? 'none' : '1px solid rgba(242, 212, 137, 0.5)'
        }}>
          {enabled ? '🧭 ВЫКЛЮЧИТЬ КОМПАС' : '🧭 ВКЛЮЧИТЬ КОМПАС'}
        </button>
      </div>

      {enabled && (
        <>
          {calibratedHeading !== null && (
            <div style={{ textAlign: 'center', fontSize: '14px', marginBottom: '16px', opacity: 0.7 }}>
              Направление устройства: {calibratedHeading.toFixed(0)}°
            </div>
          )}

          {!showCalibration ? (
            <div style={{ textAlign: 'center' }}>
              <button onClick={() => setShowCalibration(true)} style={{
                padding: '8px 16px',
                borderRadius: '4px',
                background: 'rgba(30, 58, 95, 0.5)',
                border: '1px solid rgba(30, 58, 95, 0.7)',
                color: '#e8f0f8'
              }}>
                ⚙️ КАЛИБРОВАТЬ
              </button>
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '14px', marginBottom: '12px' }}>
                Повернитесь лицом на <b>СЕВЕР</b> и нажмите кнопку
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                <button onClick={calibrate} style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  background: 'rgba(242, 212, 137, 0.2)',
                  color: '#f2d489',
                  border: '1px solid rgba(242, 212, 137, 0.5)'
                }}>
                  ✓ Я СМОТРЮ НА СЕВЕР
                </button>
                <button onClick={() => setShowCalibration(false)} style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  background: 'rgba(30, 58, 95, 0.5)',
                  border: '1px solid rgba(30, 58, 95, 0.7)',
                  color: '#e8f0f8'
                }}>
                  ✗ ОТМЕНА
                </button>
              </div>
            </div>
          )}

          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'center' }}>
            <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: '320px' }}>
              <circle cx="150" cy="150" r="145" fill="#0a1628" stroke="#1e3a5f" strokeWidth="2" />
              
              <g style={{ 
                transform: calibratedHeading !== null ? `rotate(${-calibratedHeading}deg)` : 'none', 
                transformOrigin: '150px 150px' 
              }}>
                <text x="150" y="40" textAnchor="middle" fill="#a8dcf0" fontSize="24" fontWeight="bold">С</text>
                <text x="260" y="155" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">В</text>
                <text x="150" y="270" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">Ю</text>
                <text x="40" y="155" textAnchor="middle" fill="#8fa6c4" fontSize="20" fontWeight="bold">З</text>
              </g>

              <g style={{ 
                transform: `rotate(${enabled && calibratedHeading !== null ? ((moonAz - calibratedHeading + 360) % 360) : moonAz}deg)`, 
                transformOrigin: '150px 150px' 
              }}>
                <line x1="150" y1="150" x2="150" y2="50" 
                  stroke={moonAboveHorizon ? '#f2d489' : '#d98b8b'} 
                  strokeWidth="3" />
                <circle cx="150" cy="50" r="8" 
                  fill={moonAboveHorizon ? '#f7e3ae' : '#d98b8b'} />
              </g>

              <circle cx="150" cy="150" r="6" fill="#f7e3ae" />
            </svg>
          </div>

          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <div style={{ fontSize: '16px', fontWeight: 600 }}>
              {moonAboveHorizon ? 'Луна на небе' : 'Луна под горизонтом'}
            </div>
            <div style={{ fontSize: '14px', opacity: 0.7, marginTop: '4px' }}>
              {moonAboveHorizon ? (
                enabled && calibratedHeading !== null ? (
                  <>Поверните телефон так, чтобы стрелка указывала вверх — смотрите в направлении <b style={{ color: '#f2d489' }}>{moonDirection}</b></>
                ) : (
                  <>Смотрите на <b style={{ color: '#f2d489' }}>{moonDirection}</b>, поднимите голову на <b style={{ color: '#f2d489' }}>{Math.round(moonAlt)}°</b></>
                )
              ) : (
                <>Луна не видна — находится под горизонтом</>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
