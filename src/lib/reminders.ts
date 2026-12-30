import type { SolarDate } from "../../lunar.ts";
import { toIsoDate, toSolarDate } from "./calendar.ts";
import { addDays } from "./events.ts";

export const MAX_REMINDERS = 60;

export interface ReminderSource {
  id: string;
  title: string;
  offsets: number[];
  time: string;
  nextDates: (from: SolarDate, count: number) => SolarDate[];
}

export interface Reminder {
  id: string;
  title: string;
  date: SolarDate;
  offset: number;
  fireAt: Date;
}

export function planReminders(sources: ReminderSource[], now: Date): Reminder[] {
  const today = toSolarDate(now);
  const reminders: Reminder[] = [];
  for (const { id, title, offsets, time, nextDates } of sources) {
    const [hour, minute] = time.split(":").map(Number);
    for (const date of offsets.length > 0 ? nextDates(today, MAX_REMINDERS + 2) : []) {
      for (const offset of offsets) {
        const day = addDays(date, -offset);
        const fireAt = new Date(day.year, day.month - 1, day.day, hour, minute);
        if (fireAt > now) reminders.push({ id: `${toIsoDate(day)}T${time}#${id}#${offset}`, title, date, offset, fireAt });
      }
    }
  }
  return reminders.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, MAX_REMINDERS);
}
