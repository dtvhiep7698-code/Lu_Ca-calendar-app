import type { SolarDate } from "../../lunar.ts";
import { parseIsoDate, toIsoDate } from "./calendar.ts";
import { daysBetween, nextOccurrences } from "./events.ts";
import type { LunarEvent } from "./events.ts";

export const CALENDAR_YEARS = 10;

export interface CalendarLink {
  eventId: string;
  calendarId: string;
  deviceEventId: string;
  solarDate: string;
  content: string;
}

export function calendarDates(event: LunarEvent, today: SolarDate): SolarDate[] {
  if (event.recurrence !== "yearly") return [];
  const end = { ...today, year: today.year + CALENDAR_YEARS };
  return nextOccurrences(event, today, 2 * CALENDAR_YEARS + 2).filter((date) => daysBetween(date, end) > 0);
}

export function planLinks(dates: SolarDate[], content: string, links: CalendarLink[], today: SolarDate) {
  const wanted = dates.map(toIsoDate);
  const upcoming = links.filter(({ solarDate }) => {
    const date = parseIsoDate(solarDate);
    return date !== null && daysBetween(today, date) >= 0;
  });
  return {
    create: wanted.filter((date) => !upcoming.some(({ solarDate }) => solarDate === date)),
    update: upcoming.filter((link) => wanted.includes(link.solarDate) && link.content !== content),
    remove: upcoming.filter(({ solarDate }) => !wanted.includes(solarDate)),
  };
}
