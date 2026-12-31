import { fromJulianDay, lunarToSolar, solarToLunar, toJulianDay } from "../../lunar.ts";
import type { LunarDate, SolarDate } from "../../lunar.ts";
import { isSupportedSolarDate, LAST_YEAR, parseIsoDate, toIsoDate } from "./calendar.ts";

export type EventKind = "memorial" | "birthday" | "custom" | "holiday";
export type Recurrence = "yearly" | "monthly" | "daily";
export type LeapRule = "regular" | "leap" | "both";

export interface LunarEvent {
  id: string;
  kind: EventKind;
  title: string;
  personName: string | null;
  relationship: string | null;
  lunarDay: number;
  lunarMonth: number | null;
  originalSolarDate: string | null;
  recurrence: Recurrence;
  startDate: string | null;
  endDate: string | null;
  leapRule: LeapRule;
  reminderOffsets: number[];
  reminderTime: string;
  note: string | null;
  updatedAt: string;
}

export const DEFAULT_OFFSETS: Record<Recurrence, number[]> = { yearly: [7, 3, 1, 0], monthly: [1, 0], daily: [0] };

const OLD_TIME_ZONE = 8;
const TIME_ZONE_CHOICE_END = toJulianDay({ day: 13, month: 6, year: 1975 });

export const HOLIDAYS = [
  { id: "newYear", lunarDay: 1, lunarMonth: 1 },
  { id: "firstFullMoon", lunarDay: 15, lunarMonth: 1 },
  { id: "coldFood", lunarDay: 3, lunarMonth: 3 },
  { id: "hungKings", lunarDay: 10, lunarMonth: 3 },
  { id: "buddhaBirthday", lunarDay: 15, lunarMonth: 4 },
  { id: "doanNgo", lunarDay: 5, lunarMonth: 5 },
  { id: "vuLan", lunarDay: 15, lunarMonth: 7 },
  { id: "midAutumn", lunarDay: 15, lunarMonth: 8 },
  { id: "kitchenGods", lunarDay: 23, lunarMonth: 12 },
  { id: "newYearEve", lunarDay: null, lunarMonth: null },
] as const;

export type Holiday = (typeof HOLIDAYS)[number];

export function daysBetween(from: SolarDate, to: SolarDate): number {
  return toJulianDay(to) - toJulianDay(from);
}

export function addDays(date: SolarDate, days: number): SolarDate {
  return fromJulianDay(toJulianDay(date) + days);
}

export function lunarDateOptions(solar: SolarDate, afterElevenPm: boolean): LunarDate[] {
  const date = afterElevenPm ? addDays(solar, 1) : solar;
  const current = solarToLunar(date);
  if (toJulianDay(solar) >= TIME_ZONE_CHOICE_END) return [current];
  const old = solarToLunar(date, OLD_TIME_ZONE);
  const isSame = old.day === current.day && old.month === current.month && old.isLeapMonth === current.isLeapMonth;
  return isSame ? [current] : [current, old];
}

function resolveInYear(day: number, month: number, year: number, isLeapMonth: boolean): SolarDate | null {
  return lunarToSolar({ day, month, year, isLeapMonth }) ?? (day === 30 ? lunarToSolar({ day: 29, month, year, isLeapMonth }) : null);
}

type YearlyRule = Pick<LunarEvent, "lunarDay" | "leapRule"> & { lunarMonth: number };

function nextYearly({ lunarDay, lunarMonth, leapRule }: YearlyRule, from: SolarDate, count: number): SolarDate[] {
  const dates: SolarDate[] = [];
  for (let year = solarToLunar(from).year; year <= LAST_YEAR && dates.length < count; year += 1) {
    const regular = resolveInYear(lunarDay, lunarMonth, year, false);
    const leap = leapRule === "regular" ? null : resolveInYear(lunarDay, lunarMonth, year, true);
    const candidates = leapRule === "leap" && leap ? [leap] : [regular, leap];
    for (const date of candidates) if (date && isSupportedSolarDate(date) && daysBetween(from, date) >= 0) dates.push(date);
  }
  return dates.slice(0, count);
}

function nextMonthly(lunarDay: number, from: SolarDate, count: number): SolarDate[] {
  const dates: SolarDate[] = [];
  let monthStart = addDays(from, 1 - solarToLunar(from).day);
  while (dates.length < count) {
    const nextMonthStart = addDays(monthStart, solarToLunar(addDays(monthStart, 29)).day === 1 ? 29 : 30);
    const date = addDays(monthStart, Math.min(lunarDay, daysBetween(monthStart, nextMonthStart)) - 1);
    if (!isSupportedSolarDate(date) && date.year > LAST_YEAR) break;
    if (daysBetween(from, date) >= 0) dates.push(date);
    monthStart = nextMonthStart;
  }
  return dates;
}

function nextDaily(start: SolarDate, end: SolarDate, from: SolarDate, count: number): SolarDate[] {
  const first = daysBetween(from, start) > 0 ? start : from;
  const length = Math.max(0, Math.min(count, daysBetween(first, end) + 1));
  return Array.from({ length }, (_, index) => addDays(first, index));
}

export function nextOccurrences(event: LunarEvent, from: SolarDate, count: number): SolarDate[] {
  if (event.recurrence === "monthly") return nextMonthly(event.lunarDay, from, count);
  if (event.recurrence === "daily") {
    const start = parseIsoDate(event.startDate ?? "");
    const end = parseIsoDate(event.endDate ?? "");
    return start && end ? nextDaily(start, end, from, count) : [];
  }
  return event.lunarMonth === null ? [] : nextYearly({ ...event, lunarMonth: event.lunarMonth }, from, count);
}

export function holidayDates(holiday: Holiday, from: SolarDate, count: number): SolarDate[] {
  if (holiday.lunarDay !== null) return nextYearly({ ...holiday, leapRule: "regular" }, from, count);
  return nextYearly({ lunarDay: 1, lunarMonth: 1, leapRule: "regular" }, addDays(from, 1), count).map((newYear) => addDays(newYear, -1));
}

export function nextHoliday(holiday: Holiday, from: SolarDate): SolarDate | undefined {
  return holidayDates(holiday, from, 1).at(0);
}

type Titled = { title: string; nextDates: (from: SolarDate, count: number) => SolarDate[] };

export function eventTitles(sources: Titled[], first: SolarDate, last: SolarDate): Record<string, string[]> {
  const titles: Record<string, string[]> = {};
  for (const { title, nextDates } of sources) {
    let date = nextDates(first, 1).at(0);
    while (date && daysBetween(date, last) >= 0) {
      (titles[toIsoDate(date)] ??= []).push(title);
      date = nextDates(addDays(date, 1), 1).at(0);
    }
  }
  return titles;
}

const PUBLIC_SOLAR_HOLIDAYS = ["1/1", "30/4", "1/5", "2/9"];

export function isTet({ day, month, isLeapMonth }: LunarDate): boolean {
  return month === 1 && day <= 3 && !isLeapMonth;
}

export function pictureOfYear<T>(pictures: T[], lunarYear: number): T {
  return pictures[lunarYear % pictures.length];
}

export function isPublicHoliday(solar: SolarDate, lunar = solarToLunar(solar)): boolean {
  return isTet(lunar) || (lunar.month === 3 && lunar.day === 10 && !lunar.isLeapMonth) || PUBLIC_SOLAR_HOLIDAYS.includes(`${solar.day}/${solar.month}`);
}
