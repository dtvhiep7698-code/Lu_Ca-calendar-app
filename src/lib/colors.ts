import type { SolarDate } from "../../lunar.ts";
import { toJulianDay } from "../../lunar.ts";
import { weekdayIndex } from "./calendar.ts";
import { isPublicHoliday } from "./events.ts";

export const COLORS = {
  accent: "#8C1D18",
  bar: "#E6C998",
  engraved: "#5A3517",
  ink: "#2B1A0E",
  paper: "#FFFCF3",
  sunday: "#C8201C",
  window: "#FBF0D9",
};

export const DAY_COLORS = ["#1565C0", "#2E7D32", "#7B1FA2", "#B45309", "#00796B", "#B3178F"];

export function dayColor(date: SolarDate): string {
  const weekday = weekdayIndex(date);
  if (weekday === 6 || isPublicHoliday(date)) return COLORS.sunday;
  const week = Math.floor(toJulianDay(date) / 7);
  const step = week % 2 === 0 ? 1 : 5;
  return DAY_COLORS[(weekday * step + week * 2) % DAY_COLORS.length];
}
