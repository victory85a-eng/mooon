import { useState } from 'react';
import type { Place } from '../lib/astro';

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

interface Props {
  location: Place;
  setLocation: (p: Place) => void;
}

export default function LocationPanel({ location, setLocation }: Props) {
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const formatCoords = (lat: number, lon: number) => {
    const latDir = lat >= 0 ? 'с.ш.' : 'ю.ш.';
    const lonDir = lon >= 0 ? 'в.д.' : 'з.д.';
    return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
  };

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
      () => setGeoStatus('error')
    );
  };

  return (
    <div style={{ background: 'rgba(30, 58, 95, 0.3)', borderRadius: '8px', padding: '24px', marginBottom: '24px', border: '1px solid rgba(30, 58, 95, 0.5)' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Местоположение</h2>
      
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '14px', opacity: 0.7, marginBottom: '4px' }}>Текущее</div>
        <div style={{ fontSize: '18px', fontWeight: 600 }}>{location.label}</div>
        <div style={{ fontSize: '14px', opacity: 0.7 }}>{formatCoords(location.lat, location.lon)}</div>
      </div>

      <button onClick={requestGeolocation} disabled={geoStatus === 'loading'} style={{
        width: '100%',
        padding: '12px',
        borderRadius: '8px',
        background: 'rgba(30, 58, 95, 0.5)',
        border: '1px solid rgba(30, 58, 95, 0.7)',
        fontWeight: 600,
        opacity: geoStatus === 'loading' ? 0.5 : 1,
        color: '#e8f0f8',
        marginBottom: '16px'
      }}>
        {geoStatus === 'loading' ? 'ОПРЕДЕЛЯЕМ...' : '📍 НАЙТИ МЕНЯ ПО GPS'}
      </button>

      {geoStatus === 'error' && (
        <div style={{ color: '#d98b8b', fontSize: '14px', marginBottom: '16px', textAlign: 'center' }}>
          Не удалось определить местоположение
        </div>
      )}

      <div style={{ fontSize: '14px', opacity: 0.7, marginBottom: '8px' }}>Или выберите город:</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
        {CITIES.map(city => (
          <button key={city.label} onClick={() => setLocation(city)} style={{
            padding: '8px 12px',
            borderRadius: '4px',
            background: location.label === city.label ? '#f2d489' : 'rgba(30, 58, 95, 0.5)',
            color: location.label === city.label ? '#0a1628' : '#e8f0f8',
            border: location.label === city.label ? 'none' : '1px solid rgba(30, 58, 95, 0.7)',
            fontWeight: location.label === city.label ? 600 : 400
          }}>
            {city.label}
          </button>
        ))}
      </div>
    </div>
  );
}
