import { fromJulianDay, lunarToSolar, solarToLunar, toJulianDay, VIETNAM_TIME_ZONE } from "../../lunar.ts";
import type { LunarDate, SolarDate } from "../../lunar.ts";

export type CanChi = { stem: number; branch: number };
export type CalendarDay = { solar: SolarDate; lunar: LunarDate };

export const FIRST_YEAR = 1900;
export const LAST_YEAR = 2100;
export const MONTH_COUNT = (LAST_YEAR - FIRST_YEAR + 1) * 12;

const RAD = Math.PI / 180;

export function isSupportedSolarDate(date: SolarDate): boolean {
  const { day, month, year } = date;
  if (![day, month, year].every(Number.isInteger) || year < FIRST_YEAR || year > LAST_YEAR) return false;
  const normalized = fromJulianDay(toJulianDay(date));
  return normalized.day === day && normalized.month === month && normalized.year === year;
}

export function convertLunarDate(date: LunarDate): SolarDate | null {
  const { day, month, year } = date;
  if (![day, month, year].every(Number.isInteger) || month < 1 || month > 12) return null;
  if (year < FIRST_YEAR - 1 || year > LAST_YEAR) return null;
  const solar = lunarToSolar(date);
  return solar && isSupportedSolarDate(solar) ? solar : null;
}

export function toSolarDate(date: Date): SolarDate {
  return { day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear() };
}

export function toIsoDate({ day, month, year }: SolarDate): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseIsoDate(value: string): SolarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = { day: Number(match[3]), month: Number(match[2]), year: Number(match[1]) };
  return isSupportedSolarDate(date) ? date : null;
}

export function weekdayIndex(date: SolarDate): number {
  return toJulianDay(date) % 7;
}

export function monthIndex({ month, year }: SolarDate): number {
  return (year - FIRST_YEAR) * 12 + month - 1;
}

export function monthAt(index: number): { month: number; year: number } {
  return { month: (index % 12) + 1, year: FIRST_YEAR + Math.floor(index / 12) };
}

export function monthDays(index: number): CalendarDay[] {
  const { month, year } = monthAt(index);
  const start = toJulianDay({ day: 1, month, year });
  const length = toJulianDay({ day: 1, ...monthAt(index + 1) }) - start;
  const days: CalendarDay[] = [];
  for (let day = 1; day <= length; day += 1) {
    const solar = { day, month, year };
    const previous = days.at(-1)?.lunar;
    const lunar = previous && previous.day < 29 ? { ...previous, day: previous.day + 1 } : solarToLunar(solar);
    days.push({ solar, lunar });
  }
  return days;
}

export function lunarMonthLength(date: LunarDate): 29 | 30 {
  return lunarToSolar({ ...date, day: 30 }) ? 30 : 29;
}

export function dayCanChi(date: SolarDate): CanChi {
  const julianDay = toJulianDay(date);
  return { stem: (julianDay + 9) % 10, branch: (julianDay + 1) % 12 };
}

export function monthCanChi({ month, year }: LunarDate): CanChi {
  return { stem: (year * 12 + month + 3) % 10, branch: (month + 1) % 12 };
}

export function yearCanChi({ year }: LunarDate): CanChi {
  return { stem: (year + 6) % 10, branch: (year + 8) % 12 };
}

function apparentSunLongitude(julianTime: number): number {
  const t = (julianTime - 2451545) / 36525;
  const m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD;
  const center =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m);
  const mean = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const degrees = mean + center - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * RAD);
  return degrees - 360 * Math.floor(degrees / 360);
}

export function solarTerm(date: SolarDate): { index: number; startsToday: boolean } {
  const dayStart = toJulianDay(date) - 0.5 - VIETNAM_TIME_ZONE / 24;
  const index = Math.floor(apparentSunLongitude(dayStart + 1) / 15);
  return { index, startsToday: index !== Math.floor(apparentSunLongitude(dayStart) / 15) };
}
