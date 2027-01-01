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

function remindersFrom(sources: ReminderSource[], now: Date, count: number): { reminders: Reminder[]; completeUntil: Date | null } {
  const today = toSolarDate(now);
  const reminders: Reminder[] = [];
  let completeUntil: Date | null = null;
  for (const { id, title, offsets, time, nextDates } of sources) {
    const [hour, minute] = time.split(":").map(Number);
    const dates = offsets.length > 0 ? nextDates(today, count) : [];
    if (dates.length === count) {
      const day = addDays(dates[count - 1], -Math.max(...offsets));
      const known = new Date(day.year, day.month - 1, day.day);
      if (!completeUntil || known < completeUntil) completeUntil = known;
    }
    for (const date of dates) {
      for (const offset of offsets) {
        const day = addDays(date, -offset);
        const fireAt = new Date(day.year, day.month - 1, day.day, hour, minute);
        if (fireAt > now) reminders.push({ id: `${toIsoDate(day)}T${time}#${id}#${offset}`, title, date, offset, fireAt });
      }
    }
  }
  reminders.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return { reminders: reminders.slice(0, MAX_REMINDERS), completeUntil };
}

export function planReminders(sources: ReminderSource[], now: Date): Reminder[] {
  for (let count = 2; ; count *= 2) {
    const { reminders, completeUntil } = remindersFrom(sources, now, Math.min(count, MAX_REMINDERS + 2));
    const last = reminders.at(MAX_REMINDERS - 1);
    if (count >= MAX_REMINDERS + 2 || !completeUntil || (last && last.fireAt < completeUntil)) return reminders;
  }
}
