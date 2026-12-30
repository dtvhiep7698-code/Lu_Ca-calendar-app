export type SolarDate = { day: number; month: number; year: number };
export type LunarDate = SolarDate & { isLeapMonth: boolean };

const SYNODIC_MONTH = 29.530588853;
const NEW_MOON_EPOCH = 2415021.076998695;
const RAD = Math.PI / 180;

export const VIETNAM_TIME_ZONE = 7;

export function toJulianDay({ day, month, year }: SolarDate): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

export function fromJulianDay(julianDay: number): SolarDate {
  const a = julianDay + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((b * 146097) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    day: e - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: b * 100 + d - 4800 + Math.floor(m / 10),
  };
}

function newMoonTime(k: number): number {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3 + 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * RAD);
  const m = (359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3) * RAD;
  const mp = (306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3) * RAD;
  const f = (21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3) * RAD;
  const correction =
    (0.1734 - 0.000393 * t) * Math.sin(m) +
    0.0021 * Math.sin(2 * m) -
    0.4068 * Math.sin(mp) +
    0.0161 * Math.sin(2 * mp) -
    0.0004 * Math.sin(3 * mp) +
    0.0104 * Math.sin(2 * f) -
    0.0051 * Math.sin(m + mp) -
    0.0074 * Math.sin(m - mp) +
    0.0004 * Math.sin(2 * f + m) -
    0.0004 * Math.sin(2 * f - m) -
    0.0006 * Math.sin(2 * f + mp) +
    0.001 * Math.sin(2 * f - mp) +
    0.0005 * Math.sin(2 * mp + m);
  const deltaT =
    t < -11
      ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
      : -0.000278 + 0.000265 * t + 0.000262 * t2;
  return mean + correction - deltaT;
}

function sunLongitude(julianTime: number): number {
  const t = (julianTime - 2451545) / 36525;
  const t2 = t * t;
  const m = (357.5291 + 35999.0503 * t - 0.0001559 * t2 - 0.00000048 * t * t2) * RAD;
  const l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  const center = (1.9146 - 0.004817 * t - 0.000014 * t2) * Math.sin(m) + (0.019993 - 0.000101 * t) * Math.sin(2 * m) + 0.00029 * Math.sin(3 * m);
  const degrees = l0 + center;
  return degrees - 360 * Math.floor(degrees / 360);
}

const newMoonDay = (k: number, timeZone: number) => Math.floor(newMoonTime(k) + 0.5 + timeZone / 24);
const sunSector = (julianDay: number, timeZone: number) => Math.floor(sunLongitude(julianDay - 0.5 - timeZone / 24) / 30);

function lunarMonth11(year: number, timeZone: number): number {
  const k = Math.floor((toJulianDay({ day: 31, month: 12, year }) - 2415021) / SYNODIC_MONTH);
  const start = newMoonDay(k, timeZone);
  return sunSector(start, timeZone) >= 9 ? newMoonDay(k - 1, timeZone) : start;
}

function leapMonthOffset(month11: number, timeZone: number): number {
  const k = Math.floor((month11 - NEW_MOON_EPOCH) / SYNODIC_MONTH + 0.5);
  let index = 1;
  let previous: number;
  let current = sunSector(newMoonDay(k + index, timeZone), timeZone);
  do {
    previous = current;
    index += 1;
    current = sunSector(newMoonDay(k + index, timeZone), timeZone);
  } while (current !== previous && index < 14);
  return index - 1;
}

export function solarToLunar(date: SolarDate, timeZone = VIETNAM_TIME_ZONE): LunarDate {
  const julianDay = toJulianDay(date);
  const k = Math.floor((julianDay - NEW_MOON_EPOCH) / SYNODIC_MONTH);
  let monthIndex = k + 1;
  while (newMoonDay(monthIndex, timeZone) > julianDay) monthIndex -= 1;
  const monthStart = newMoonDay(monthIndex, timeZone);
  let start11 = lunarMonth11(date.year, timeZone);
  let end11 = start11;
  let year = date.year;
  if (start11 >= monthStart) {
    start11 = lunarMonth11(date.year - 1, timeZone);
  } else {
    year += 1;
    end11 = lunarMonth11(date.year + 1, timeZone);
  }
  const diff = Math.floor((monthStart - start11) / 29);
  let month = diff + 11;
  let isLeapMonth = false;
  if (end11 - start11 > 365) {
    const leapOffset = leapMonthOffset(start11, timeZone);
    if (diff >= leapOffset) {
      month = diff + 10;
      isLeapMonth = diff === leapOffset;
    }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && diff < 4) year -= 1;
  return { day: julianDay - monthStart + 1, month, year, isLeapMonth };
}

export function lunarToSolar(date: LunarDate, timeZone = VIETNAM_TIME_ZONE): SolarDate | null {
  const { day, month, year, isLeapMonth } = date;
  const startYear = month < 11 ? year - 1 : year;
  const start11 = lunarMonth11(startYear, timeZone);
  const end11 = lunarMonth11(startYear + 1, timeZone);
  const hasLeapMonth = end11 - start11 > 365;
  if (isLeapMonth && !hasLeapMonth) return null;
  const k = Math.floor(0.5 + (start11 - NEW_MOON_EPOCH) / SYNODIC_MONTH);
  let offset = month - 11;
  if (offset < 0) offset += 12;
  if (hasLeapMonth) {
    const leapOffset = leapMonthOffset(start11, timeZone);
    let leapMonth = leapOffset - 2;
    if (leapMonth <= 0) leapMonth += 12;
    if (isLeapMonth && month !== leapMonth) return null;
    if (isLeapMonth || offset >= leapOffset) offset += 1;
  }
  const monthStart = newMoonDay(k + offset, timeZone);
  const monthLength = newMoonDay(k + offset + 1, timeZone) - monthStart;
  if (day < 1 || day > monthLength) return null;
  return fromJulianDay(monthStart + day - 1);
}

export function resolveMemorialDate(day: number, month: number, lunarYear: number): SolarDate {
  const exact = lunarToSolar({ day, month, year: lunarYear, isLeapMonth: false });
  const fallback = exact ?? lunarToSolar({ day: day - 1, month, year: lunarYear, isLeapMonth: false });
  if (!fallback) throw new RangeError(`Invalid lunar date: ${day}/${month}`);
  return fallback;
}
