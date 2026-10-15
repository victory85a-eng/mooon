// Форматирование чисел, дат и направлений (ru-RU)

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const timeHM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

export const timeHMS = (d: Date) =>
  `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

export const dateLong = (d: Date) =>
  d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' });

export const dateMedium = (d: Date) =>
  d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export const localISODate = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const fmtInt = (n: number) => Math.round(n).toLocaleString('ru-RU');

/** «+34,6°» / «−12,4°» — знак и запятая по-русски */
export const fmtSignedDeg = (x: number, digits = 1) =>
  `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(digits).replace('.', ',')}°`;

export const fmtNum = (x: number, digits = 1) => x.toFixed(digits).replace('.', ',');

const COMPASS_16 = [
  'С', 'ССВ', 'СВ', 'ВСВ', 'В', 'ВЮВ', 'ЮВ', 'ЮЮВ',
  'Ю', 'ЮЮЗ', 'ЮЗ', 'ЗЮЗ', 'З', 'ЗСЗ', 'СЗ', 'ССЗ',
];

export const compassName = (az: number) => COMPASS_16[Math.round(az / 22.5) % 16];

export const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const fmtDuration = (totalMin: number) => {
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  if (h === 0) return `${m} мин`;
  return `${h} ч ${pad2(m)} мин`;
};

export const daysUntil = (from: Date, to: Date) => {
  const d = Math.round((to.getTime() - from.getTime()) / 86400000);
  if (d <= 0) return 'сегодня';
  if (d === 1) return 'завтра';
  return `через ${d} дн.`;
};
