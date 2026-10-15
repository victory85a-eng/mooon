// Астрономические вычисления положения Луны

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface Place extends GeoPoint {
  label: string;
}

export interface MoonPosition {
  alt: number;
  az: number;
  phase: number;
  dist: number;
}

export interface SunPosition {
  alt: number;
  az: number;
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

function julianDay(date: Date): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate() + 
    (date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600) / 24;
  
  let y2 = y;
  let m2 = m;
  if (m <= 2) {
    y2 -= 1;
    m2 += 12;
  }
  
  const A = Math.floor(y2 / 100);
  const B = 2 - A + Math.floor(A / 4);
  
  return Math.floor(365.25 * (y2 + 4716)) + Math.floor(30.6001 * (m2 + 1)) + d + B - 1524.5;
}

export function getMoonPosition(date: Date, location: GeoPoint): MoonPosition {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  
  const L0 = 218.3165 + 481267.8813 * T;
  const M = 134.9634 + 477198.8676 * T;
  const F = 93.2721 + 483202.0175 * T;
  
  const lon = L0 + 6.289 * Math.sin(M * RAD);
  const lat = 5.128 * Math.sin(F * RAD);
  
  const obliquity = 23.439 - 0.013 * T;
  const ra = Math.atan2(
    Math.sin(lon * RAD) * Math.cos(obliquity * RAD) - Math.tan(lat * RAD) * Math.sin(obliquity * RAD),
    Math.cos(lon * RAD)
  ) * DEG;
  
  const dec = Math.asin(
    Math.sin(lat * RAD) * Math.cos(obliquity * RAD) + 
    Math.cos(lat * RAD) * Math.sin(obliquity * RAD) * Math.sin(lon * RAD)
  ) * DEG;
  
  const lst = (280.46061837 + 360.98564736629 * (jd - 2451545.0) + location.lon) % 360;
  const ha = (lst - ra + 360) % 360;
  
  const alt = Math.asin(
    Math.sin(location.lat * RAD) * Math.sin(dec * RAD) + 
    Math.cos(location.lat * RAD) * Math.cos(dec * RAD) * Math.cos(ha * RAD)
  ) * DEG;
  
  const az = Math.atan2(
    Math.sin(ha * RAD),
    Math.cos(ha * RAD) * Math.sin(location.lat * RAD) - Math.tan(dec * RAD) * Math.cos(location.lat * RAD)
  ) * DEG;
  
  const sunLon = 280.4665 + 36000.7698 * T;
  const phase = ((lon - sunLon + 360) % 360) / 360;
  
  const dist = 385000 - 20905 * Math.cos(M * RAD);
  
  return {
    alt: alt,
    az: (az + 180 + 360) % 360,
    phase: phase,
    dist: dist
  };
}

export function getSunPosition(date: Date, location: GeoPoint): SunPosition {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  
  const L0 = (280.4665 + 36000.7698 * T) % 360;
  const M = (357.5291 + 35999.0503 * T) % 360;
  
  const lon = L0 + 1.9146 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD);
  
  const obliquity = 23.439 - 0.013 * T;
  const dec = Math.asin(Math.sin(obliquity * RAD) * Math.sin(lon * RAD)) * DEG;
  const ra = Math.atan2(
    Math.cos(obliquity * RAD) * Math.sin(lon * RAD),
    Math.cos(lon * RAD)
  ) * DEG;
  
  const lst = (280.46061837 + 360.98564736629 * (jd - 2451545.0) + location.lon) % 360;
  const ha = (lst - ra + 360) % 360;
  
  const alt = Math.asin(
    Math.sin(location.lat * RAD) * Math.sin(dec * RAD) + 
    Math.cos(location.lat * RAD) * Math.cos(dec * RAD) * Math.cos(ha * RAD)
  ) * DEG;
  
  const az = Math.atan2(
    Math.sin(ha * RAD),
    Math.cos(ha * RAD) * Math.sin(location.lat * RAD) - Math.tan(dec * RAD) * Math.cos(location.lat * RAD)
  ) * DEG;
  
  return {
    alt: alt,
    az: (az + 180 + 360) % 360
  };
}

export function formatCoords(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'с.ш.' : 'ю.ш.';
  const lonDir = lon >= 0 ? 'в.д.' : 'з.д.';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

export function getCompassDirection(az: number): string {
  const directions = ['С', 'ССВ', 'СВ', 'ВСВ', 'В', 'ВЮВ', 'ЮВ', 'ЮЮВ', 'Ю', 'ЮЮЗ', 'ЮЗ', 'ЗЮЗ', 'З', 'ЗСЗ', 'СЗ', 'ССЗ'];
  const index = Math.round(az / 22.5) % 16;
  return directions[index];
}

export function getMoonPhaseName(phase: number): string {
  if (phase < 0.03 || phase > 0.97) return 'Новолуние';
  if (phase < 0.22) return 'Молодая Луна';
  if (phase < 0.28) return 'Первая четверть';
  if (phase < 0.47) return 'Прибывающая Луна';
  if (phase < 0.53) return 'Полнолуние';
  if (phase < 0.72) return 'Убывающая Луна';
  if (phase < 0.78) return 'Последняя четверть';
  return 'Старая Луна';
}

export interface SkyEvent {
  t: Date;
  kind: 'rise' | 'set' | 'transit';
}

export function getMoonEvents(date: Date, location: GeoPoint): { events: SkyEvent[]; maxAlt: number } {
  const events: SkyEvent[] = [];
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  let prevAlt = getMoonPosition(day, location).alt;
  let maxAlt = -Infinity;
  let transitTime = day;
  
  for (let i = 5; i <= 24 * 60; i += 5) {
    const t = new Date(day.getTime() + i * 60000);
    const alt = getMoonPosition(t, location).alt;
    
    if (prevAlt < 0 && alt >= 0) {
      events.push({ t, kind: 'rise' });
    }
    if (prevAlt >= 0 && alt < 0) {
      events.push({ t, kind: 'set' });
    }
    if (alt > maxAlt) {
      maxAlt = alt;
      transitTime = t;
    }
    
    prevAlt = alt;
  }
  
  if (maxAlt > -Infinity) {
    events.push({ t: transitTime, kind: 'transit' });
  }
  
  events.sort((a, b) => a.t.getTime() - b.t.getTime());
  
  return { events, maxAlt };
}

export type PhaseKind = 'new' | 'first' | 'full' | 'last';

export function getMoonPhases(fromDate: Date, count: number = 4): Array<{ date: Date; phase: PhaseKind; illumination: number }> {
  const phases: Array<{ date: Date; phase: PhaseKind; illumination: number }> = [];
  const current = new Date(fromDate);
  
  for (let i = 0; i < count * 8 && phases.length < count; i++) {
    const pos = getMoonPosition(current, { lat: 0, lon: 0 });
    const phase = pos.phase;
    
    if (phase < 0.03 || phase > 0.97) {
      phases.push({ date: new Date(current), phase: 'new', illumination: 0 });
    } else if (Math.abs(phase - 0.25) < 0.03) {
      phases.push({ date: new Date(current), phase: 'first', illumination: 0.5 });
    } else if (Math.abs(phase - 0.5) < 0.03) {
      phases.push({ date: new Date(current), phase: 'full', illumination: 1 });
    } else if (Math.abs(phase - 0.75) < 0.03) {
      phases.push({ date: new Date(current), phase: 'last', illumination: 0.5 });
    }
    
    current.setDate(current.getDate() + 1);
  }
  
  return phases.slice(0, count);
}

export function getMoonTrajectory(date: Date, location: GeoPoint): Array<{ time: Date; alt: number; az: number }> {
  const trajectory: Array<{ time: Date; alt: number; az: number }> = [];
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const time = new Date(startOfDay);
      time.setHours(hour, minute, 0, 0);
      const pos = getMoonPosition(time, location);
      trajectory.push({ time, alt: pos.alt, az: pos.az });
    }
  }
  
  return trajectory;
}
