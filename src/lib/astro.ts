// Астрономические вычисления положения Луны
// Упрощённая версия для надёжной работы

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface Place extends GeoPoint {
  label: string;
}

export interface MoonPosition {
  alt: number; // высота над горизонтом
  az: number;  // азимут
  phase: number; // фаза 0-1
  dist: number;  // расстояние в км
}

export interface SunPosition {
  alt: number;
  az: number;
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

// Юлианская дата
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

// Позиция Луны (упрощённая)
export function getMoonPosition(date: Date, location: GeoPoint): MoonPosition {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525.0;
  
  // Средние элементы орбиты Луны
  const L0 = 218.3165 + 481267.8813 * T; // средняя долгота
  const M = 134.9634 + 477198.8676 * T;  // средний аномалия Луны
  const F = 93.2721 + 483202.0175 * T;   // аргумент широты
  
  // Упрощённые поправки
  const lon = L0 + 6.289 * Math.sin(M * RAD);
  const lat = 5.128 * Math.sin(F * RAD);
  
  // Преобразование в экваториальные координаты
  const obliquity = 23.439 - 0.013 * T;
  const ra = Math.atan2(
    Math.sin(lon * RAD) * Math.cos(obliquity * RAD) - Math.tan(lat * RAD) * Math.sin(obliquity * RAD),
    Math.cos(lon * RAD)
  ) * DEG;
  
  const dec = Math.asin(
    Math.sin(lat * RAD) * Math.cos(obliquity * RAD) + 
    Math.cos(lat * RAD) * Math.sin(obliquity * RAD) * Math.sin(lon * RAD)
  ) * DEG;
  
  // Преобразование в горизонтальные координаты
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
  
  // Фаза Луны (упрощённо)
  const sunLon = 280.4665 + 36000.7698 * T;
  const phase = ((lon - sunLon + 360) % 360) / 360;
  
  // Расстояние (упрощённо)
  const dist = 385000 - 20905 * Math.cos(M * RAD);
  
  return {
    alt: alt,
    az: (az + 180 + 360) % 360,
    phase: phase,
    dist: dist
  };
}

// Позиция Солнца (упрощённая)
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

// Форматирование координат
export function formatCoords(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'с.ш.' : 'ю.ш.';
  const lonDir = lon >= 0 ? 'в.д.' : 'з.д.';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

// Название стороны света
export function getCompassDirection(az: number): string {
  const directions = ['С', 'ССВ', 'СВ', 'ВСВ', 'В', 'ВЮВ', 'ЮВ', 'ЮЮВ', 'Ю', 'ЮЮЗ', 'ЮЗ', 'ЗЮЗ', 'З', 'ЗСЗ', 'СЗ', 'ССЗ'];
  const index = Math.round(az / 22.5) % 16;
  return directions[index];
}

// Фаза Луны (название)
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
