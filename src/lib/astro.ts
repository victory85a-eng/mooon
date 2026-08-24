// ─────────────────────────────────────────────────────────────────────────────
// Астрономические вычисления по Ж. Меусу, «Астрономические алгоритмы» (2-е изд.)
// Полные таблицы периодических членов Луны 47.A / 47.B (по 60 рядов),
// Солнце — гл. 25, звёздное время — гл. 12, горизонтальные координаты — гл. 13.
// Точность Луны ≈ 10″ по долготе и 4″ по широте; воспроизводит пример 47.a:
// 1992-04-12 00:00 TD → λ 133.1627°, β −3.2291°, Δ 368 409.7 км.
// ─────────────────────────────────────────────────────────────────────────────

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface Place extends GeoPoint {
  label: string;
}

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;
export const SYNODIC = 29.530588853;

export const norm360 = (x: number) => ((x % 360) + 360) % 360;
export const norm180 = (x: number) => {
  const n = norm360(x);
  return n > 180 ? n - 360 : n;
};
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Юлианская дата по всемирному времени */
export function julianDate(date: Date): number {
  let y = date.getUTCFullYear();
  let m = date.getUTCMonth() + 1;
  const d =
    date.getUTCDate() +
    (date.getUTCHours() +
      date.getUTCMinutes() / 60 +
      (date.getUTCSeconds() + date.getUTCMilliseconds() / 1000) / 3600) /
      24;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

// Table 47.A: D, M, M′, F, коэф. долготы Σl (10⁻⁶°), коэф. расстояния Σr (10⁻³ км)
const LR_TERMS: number[][] = [
  [0, 0, 1, 0, 6288774, -20905355],
  [2, 0, -1, 0, 1274027, -3699111],
  [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888],
  [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158],
  [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586],
  [0, 1, -1, 0, -40923, -129620],
  [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755],
  [2, 0, 0, -2, 15327, 10321],
  [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782],
  [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636],
  [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379],
  [1, 1, 0, 0, 4987, -16675],
  [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445],
  [4, 0, 0, 0, 3861, -11650],
  [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0],
  [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322],
  [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751],
  [0, 2, 0, 0, -2069, 0],
  [2, -2, -1, 0, 2048, -4950],
  [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0],
  [4, -1, -1, 0, 1215, -3958],
  [0, 0, 2, 2, -1110, 0],
  [3, 0, -1, 0, -892, 3258],
  [2, 1, 1, 0, -810, 2616],
  [4, -1, -2, 0, 759, -1897],
  [0, 2, -1, 0, -713, -2117],
  [2, 2, -1, 0, -700, 2354],
  [2, 1, -2, 0, 691, 0],
  [2, -1, 0, -2, 596, 0],
  [4, 0, 1, 0, 549, -1423],
  [0, 0, 4, 0, 537, -1117],
  [4, -1, 0, 0, 520, -1571],
  [1, 0, -2, 0, -487, -1739],
  [2, 1, 0, -2, -399, 0],
  [0, 0, 2, -2, -381, -4421],
  [1, 1, 1, 0, 351, 0],
  [3, 0, -2, 0, -340, 0],
  [4, 0, -3, 0, 330, 0],
  [2, -1, 2, 0, 327, 0],
  [0, 2, 1, 0, -323, 1165],
  [1, 1, -1, 0, 299, 0],
  [2, 0, 3, 0, 294, 0],
  [2, 0, -1, -2, 0, 8752],
];

// Table 47.B: D, M, M′, F, коэф. широты Σb (10⁻⁶°)
const B_TERMS: number[][] = [
  [0, 0, 0, 1, 5128122],
  [0, 0, 1, 1, 280602],
  [0, 0, 1, -1, 277693],
  [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573],
  [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266],
  [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200],
  [2, 1, 0, -1, -3359],
  [2, -1, -1, 1, 2463],
  [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065],
  [0, 1, -1, -1, -1870],
  [4, 0, -1, -1, 1828],
  [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749],
  [0, 1, -1, 1, -1565],
  [1, 0, 0, 1, -1491],
  [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410],
  [0, 1, 0, -1, -1344],
  [1, 0, 0, -1, -1335],
  [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021],
  [4, 0, -1, 1, 833],
  [0, 0, 1, -3, 777],
  [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607],
  [2, 0, 2, -1, 596],
  [2, -1, 1, -1, 491],
  [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439],
  [2, 0, 2, 1, 422],
  [2, 0, -3, -1, 421],
  [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351],
  [4, 0, 0, 1, 331],
  [2, -1, 1, 1, 315],
  [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283],
  [2, 1, 1, -1, -229],
  [1, 1, 0, -1, 223],
  [1, 1, 0, 1, 223],
  [0, 1, -2, -1, -220],
  [2, 1, -1, -1, -220],
  [1, 0, 1, 1, -185],
  [2, -1, -2, -1, 181],
  [0, 1, 2, 1, -177],
  [4, 0, -2, -1, 176],
  [4, -1, -1, -1, 166],
  [1, 0, 1, -1, -164],
  [4, 0, 1, -1, 132],
  [1, 0, -1, -1, -119],
  [4, -1, 0, -1, 115],
  [2, -2, 0, 1, 107],
];

export interface MoonGeocentric {
  lambda: number; // эклиптическая долгота, °
  beta: number; // эклиптическая широта, °
  delta: number; // расстояние, км
}

/** Геоцентрические координаты Луны (средний эквинокс даты) */
export function moonGeocentric(jd: number): MoonGeocentric {
  const T = (jd - 2451545) / 36525;
  const T2 = T * T;
  const T3 = T2 * T;
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - (T2 * T2) / 65194000);
  const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - (T2 * T2) / 113065000);
  const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - (T2 * T2) / 14712000);
  const F = norm360(93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + (T2 * T2) / 863310000);
  const A1 = norm360(119.75 + 131.849 * T);
  const A2 = norm360(53.09 + 479264.29 * T);
  const A3 = norm360(313.45 + 481266.484 * T);
  const E = 1 - 0.002516 * T - 0.0000074 * T2;

  let sl = 0;
  let sr = 0;
  for (const t of LR_TERMS) {
    const m = t[1];
    const eCor = m === 1 || m === -1 ? E : m === 2 || m === -2 ? E * E : 1;
    const arg = (t[0] * D + m * M + t[2] * Mp + t[3] * F) * RAD;
    sl += t[4] * eCor * Math.sin(arg);
    sr += t[5] * eCor * Math.cos(arg);
  }
  let sb = 0;
  for (const t of B_TERMS) {
    const m = t[1];
    const eCor = m === 1 || m === -1 ? E : m === 2 || m === -2 ? E * E : 1;
    const arg = (t[0] * D + m * M + t[2] * Mp + t[3] * F) * RAD;
    sb += t[4] * eCor * Math.sin(arg);
  }

  sl += 3958 * Math.sin(A1 * RAD) + 1962 * Math.sin(norm180(Lp - F) * RAD) + 318 * Math.sin(A2 * RAD);
  sb +=
    -2235 * Math.sin(Lp * RAD) +
    382 * Math.sin(A3 * RAD) +
    175 * Math.sin(norm180(A1 - F) * RAD) +
    175 * Math.sin(norm180(A1 + F) * RAD) +
    127 * Math.sin(norm180(Lp - Mp) * RAD) -
    115 * Math.sin(norm180(Lp + Mp) * RAD);

  return {
    lambda: norm360(Lp + sl / 1e6),
    beta: sb / 1e6,
    delta: 385000.56 + sr / 1000,
  };
}

/** Геоцентрическая долгота Солнца (гл. 25, ≈ 0,01°) */
export function sunGeocentric(jd: number): { lambda: number } {
  const T = (jd - 2451545) / 36525;
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD) +
    0.000289 * Math.sin(3 * M * RAD);
  return { lambda: norm360(L0 + C) };
}

export function obliquity(T: number): number {
  return 23.43929111 - 0.0130041667 * T;
}

/** Экваториальные координаты из эклиптических */
export function equatorial(lambda: number, beta: number, T: number): { ra: number; dec: number } {
  const eps = obliquity(T) * RAD;
  const l = lambda * RAD;
  const b = beta * RAD;
  const ra = norm360(Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l)) * DEG);
  const dec = Math.asin(clamp(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l), -1, 1)) * DEG;
  return { ra, dec };
}

/** Гринвичское среднее звёздное время, ° */
export function gmst(jd: number): number {
  const T = (jd - 2451545) / 36525;
  return norm360(
    280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - (T * T * T) / 38710000
  );
}

/** Горизонтальные координаты. Азимут — от севера по часовой стрелке. */
export function horizontal(jd: number, ra: number, dec: number, p: GeoPoint): { alt: number; az: number } {
  const H = norm180(gmst(jd) + p.lon - ra) * RAD;
  const phi = p.lat * RAD;
  const d = dec * RAD;
  const sinAlt = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(clamp(sinAlt, -1, 1)) * DEG;
  const az = norm360(
    Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(d) * Math.cos(phi)) * DEG + 180
  );
  return { alt, az };
}

/** Атмосферная рефракция (формула Беннета), ° */
export function refraction(altDeg: number): number {
  if (altDeg < -1) return 0;
  const r = 1.02 / Math.tan((altDeg + 10.3 / (altDeg + 5.11)) * RAD); // угловые минуты
  return Math.max(0, r) / 60;
}

export interface MoonState {
  alt: number; // видимая высота (топоцентрический параллакс + рефракция), °
  az: number; // азимут от севера по часовой, °
  ra: number;
  dec: number;
  lambda: number;
  beta: number;
  dist: number; // км
  parallax: number; // горизонтальный параллакс, °
  elong: number; // элонгация от Солнца 0..360
  phase: number; // фаза 0..1 (0 — новолуние, 0.5 — полнолуние)
  illum: number; // освещённость диска 0..1
  ageDays: number; // возраст Луны, сут
}

export function moonState(date: Date, p: GeoPoint): MoonState {
  const jd = julianDate(date);
  const T = (jd - 2451545) / 36525;
  const g = moonGeocentric(jd);
  const s = sunGeocentric(jd);
  const { ra, dec } = equatorial(g.lambda, g.beta, T);
  const h = horizontal(jd, ra, dec, p);
  // Луна близка: топоцентрическая поправка достигает почти градуса у горизонта
  const parallax = Math.asin(clamp(6378.137 / g.delta, -1, 1)) * DEG;
  const geoAlt = h.alt - parallax * Math.cos(h.alt * RAD);
  const alt = geoAlt + refraction(geoAlt);
  const elong = norm360(g.lambda - s.lambda);
  const phase = elong / 360;
  return {
    alt,
    az: h.az,
    ra,
    dec,
    lambda: g.lambda,
    beta: g.beta,
    dist: g.delta,
    parallax,
    elong,
    phase,
    illum: (1 - Math.cos(elong * RAD)) / 2,
    ageDays: phase * SYNODIC,
  };
}

export interface SunState {
  alt: number;
  az: number;
  lambda: number;
}

export function sunApparent(date: Date, p: GeoPoint): SunState {
  const jd = julianDate(date);
  const T = (jd - 2451545) / 36525;
  const s = sunGeocentric(jd);
  const { ra, dec } = equatorial(s.lambda, 0, T);
  const h = horizontal(jd, ra, dec, p);
  return { alt: h.alt + refraction(h.alt), az: h.az, lambda: s.lambda };
}

// ── События дня: восход / заход / кульминация ────────────────────────────────

export interface SkyEvent {
  t: Date;
  kind: 'rise' | 'set' | 'transit';
}

export function localDayStart(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function refineCrossing(day: Date, p: GeoPoint, m0: number, m1: number, rising: boolean): Date {
  let a = m0;
  let b = m1;
  for (let k = 0; k < 16; k++) {
    const mid = (a + b) / 2;
    const alt = moonState(new Date(day.getTime() + mid * 60000), p).alt;
    if (alt >= 0 === rising) b = mid;
    else a = mid;
  }
  return new Date(day.getTime() + ((a + b) / 2) * 60000);
}

export function moonDayEvents(day: Date, p: GeoPoint): { events: SkyEvent[]; maxAlt: number } {
  const events: SkyEvent[] = [];
  const step = 5; // минут
  let prev = moonState(day, p).alt;
  let best = { alt: -Infinity, t: day };
  for (let i = step; i <= 24 * 60; i += step) {
    const t = new Date(day.getTime() + i * 60000);
    const alt = moonState(t, p).alt;
    if (prev < 0 && alt >= 0) events.push({ t: refineCrossing(day, p, i - step, i, true), kind: 'rise' });
    if (prev >= 0 && alt < 0) events.push({ t: refineCrossing(day, p, i - step, i, false), kind: 'set' });
    if (alt > best.alt) best = { alt, t };
    prev = alt;
  }
  if (best.alt > -Infinity) events.push({ t: best.t, kind: 'transit' });
  events.sort((x, y) => x.t.getTime() - y.t.getTime());
  return { events, maxAlt: best.alt };
}

/** Кривая высоты Луны за сутки (видимая высота), шаг stepMin */
export function sampleMoonDay(day: Date, p: GeoPoint, stepMin = 10) {
  const pts: { t: Date; alt: number; az: number }[] = [];
  const n = Math.round((24 * 60) / stepMin);
  for (let i = 0; i <= n; i++) {
    const t = new Date(day.getTime() + i * stepMin * 60000);
    const m = moonState(t, p);
    pts.push({ t, alt: m.alt, az: m.az });
  }
  return pts;
}

// ── Фазы Луны ────────────────────────────────────────────────────────────────

export type PhaseKind = 'new' | 'first' | 'full' | 'last';

function elongAt(t: Date): number {
  const jd = julianDate(t);
  return norm360(moonGeocentric(jd).lambda - sunGeocentric(jd).lambda);
}

function refinePhase(lo0: number, hi0: number, target: number): Date {
  let lo = lo0;
  let hi = hi0;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    const e = norm180(elongAt(new Date(mid)) - target);
    if (e < 0) lo = mid;
    else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

/** Ближайшие фазовые события (геоцентрически — не зависят от координат) */
export function nextPhases(from: Date, count = 4): { t: Date; kind: PhaseKind }[] {
  const out: { t: Date; kind: PhaseKind }[] = [];
  const t0 = Math.floor(from.getTime() / 3600000) * 3600000;
  let prev = elongAt(new Date(t0));
  const KINDS: Record<number, PhaseKind> = { 0: 'new', 90: 'first', 180: 'full', 270: 'last' };
  for (let i = 1; i <= 900 && out.length < count; i++) {
    const cur = elongAt(new Date(t0 + i * 3600000));
    const d = norm360(cur - prev);
    const b = Math.ceil((prev + 1e-9) / 90) * 90;
    if (norm360(b - prev) <= d) {
      out.push({ t: refinePhase(t0 + (i - 1) * 3600000, t0 + i * 3600000, b), kind: KINDS[b % 360] });
    }
    prev = cur;
  }
  return out;
}

// ── Созвездие (зодиакальное положение) ──────────────────────────────────────

export const ZODIAC_NOM = [
  'Овен', 'Телец', 'Близнецы', 'Рак', 'Лев', 'Дева',
  'Весы', 'Скорпион', 'Стрелец', 'Козерог', 'Водолей', 'Рыбы',
];
export const ZODIAC_LOC = [
  'Овне', 'Тельце', 'Близнецах', 'Раке', 'Льве', 'Деве',
  'Весах', 'Скорпионе', 'Стрельце', 'Козероге', 'Водолее', 'Рыбах',
];

export function zodiacIndex(lambda: number): number {
  return Math.floor(norm360(lambda) / 30) % 12;
}

/** Русское название фазы по значению 0..1 */
export function phaseName(p: number): string {
  if (p < 0.0339 || p > 0.9661) return 'Новолуние';
  if (p < 0.2161) return 'Молодая Луна';
  if (p < 0.2839) return 'Первая четверть';
  if (p < 0.4661) return 'Прибывающая Луна';
  if (p < 0.5339) return 'Полнолуние';
  if (p < 0.7161) return 'Убывающая Луна';
  if (p < 0.7839) return 'Последняя четверть';
  return 'Старая Луна';
}
