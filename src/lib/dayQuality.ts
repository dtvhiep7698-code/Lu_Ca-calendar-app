import type { SolarDate } from "../../lunar.ts";
import { dayCanChi, solarTerm } from "./calendar.ts";
import type { CanChi } from "./calendar.ts";

export interface DayQuality {
  dayCanChi: CanChi;
  dayOfficer: number;
  auspiciousHours: number[];
  conflictingBranch: number;
  isMonthBoundary: boolean;
}

const HOUR_OFFSETS = [0, 1, 3, 6, 8, 9];

export function dayQuality(date: SolarDate): DayQuality {
  const canChi = dayCanChi(date);
  const term = solarTerm(date);
  const monthBranch = (Math.floor((term.index + 3) / 2) + 2) % 12;
  const firstHour = 2 * (canChi.branch % 6);
  return {
    dayCanChi: canChi,
    dayOfficer: (canChi.branch - monthBranch + 12) % 12,
    auspiciousHours: HOUR_OFFSETS.map((offset) => (firstHour + offset) % 12).sort((a, b) => a - b),
    conflictingBranch: (canChi.branch + 6) % 12,
    isMonthBoundary: term.startsToday && term.index % 2 === 1,
  };
}

export function hourRange(branch: number): { start: number; end: number } {
  return { start: (2 * branch + 23) % 24, end: 2 * branch + 1 };
}

export function dayQualityUrl(template: string, { day, month, year }: SolarDate): string {
  return template.replace("{date}", `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`);
}
