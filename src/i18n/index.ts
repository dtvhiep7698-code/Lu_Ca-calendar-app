import type { LunarDate, SolarDate } from "../../lunar";
import { solarToLunar } from "../../lunar";
import { parseIsoDate, weekdayIndex, type CanChi } from "../lib/calendar";
import { daysBetween, type LunarEvent } from "../lib/events";
import type { Reminder } from "../lib/reminders";
import { getSetting } from "../lib/store";
import en from "./en.json";
import vi from "./vi.json";

type Messages = typeof vi;
type KeysOf<Value> = { [Key in keyof Messages]: Messages[Key] extends Value ? Key : never }[keyof Messages];

const deviceLanguage = Intl.DateTimeFormat().resolvedOptions().locale.startsWith("vi") ? "vi" : "en";
export const language = getSetting("language") ?? deviceLanguage;
const messages: Messages = language === "vi" ? vi : en;

export function t(key: KeysOf<string>, params: Record<string, string | number> = {}): string {
  return messages[key].replace(/\{(\w+)\}/g, (_, name: string) => String(params[name]));
}

export function names(key: KeysOf<string[]>): string[] {
  return messages[key];
}

export function formatSolar(date: SolarDate): string {
  return t("date.solar", { weekday: names("names.weekdays")[weekdayIndex(date)], ...date });
}

export function formatLunar({ day, month, isLeapMonth }: LunarDate): string {
  return t(isLeapMonth ? "date.lunarLeap" : "date.lunar", { day, month });
}

export function formatCanChi({ stem, branch }: CanChi): string {
  return `${names("names.stems")[stem]} ${names("names.branches")[branch]}`;
}

export function formatNext(next: SolarDate | undefined, today: SolarDate): string {
  if (!next) return t("memorials.finished");
  const days = daysBetween(today, next);
  const distance = days === 0 ? t("distance.today") : days === 1 ? t("distance.tomorrow") : t("distance.days", { days });
  return t("memorials.next", { date: formatSolar(next), distance });
}

function formatIso(value: string | null): string {
  const date = parseIsoDate(value ?? "");
  return date ? `${date.day}/${date.month}/${date.year}` : "";
}

export function formatSchedule(event: LunarEvent): string {
  if (event.recurrence === "monthly") return t("schedule.monthly", { day: event.lunarDay });
  if (event.recurrence === "daily") return t("schedule.daily", { start: formatIso(event.startDate), end: formatIso(event.endDate) });
  return t("schedule.yearly", { day: event.lunarDay, month: event.lunarMonth ?? "" });
}

export function formatOffset(days: number): string {
  return days === 0 ? t("event.offset.sameDay") : t(days === 1 ? "event.offset.day" : "event.offset.days", { days });
}

export function formatEventDetails(event: LunarEvent): string[] {
  const offsets = [...event.reminderOffsets].sort((a, b) => b - a).map(formatOffset);
  const original = formatIso(event.originalSolarDate);
  return [
    event.title,
    event.personName && `${t("event.personName")}: ${event.personName}`,
    event.relationship && `${t("event.relationship")}: ${event.relationship}`,
    formatSchedule(event),
    original && t("share.original", { date: original }),
    event.leapRule !== "regular" && `${t("event.leapRule")}: ${t(`event.leapRule.${event.leapRule}`)}`,
    event.note && `${t("event.note")}: ${event.note}`,
    offsets.length > 0 && `${t("event.reminders")}: ${offsets.join(", ")} (${event.reminderTime})`,
  ].filter((line): line is string => Boolean(line));
}

export function formatReminder({ title, date, offset }: Reminder): { title: string; body: string } {
  const lunar = solarToLunar(date);
  const heading = offset === 0 ? t("notification.today", { title }) : offset === 1 ? t("notification.tomorrow", { title }) : t("notification.days", { days: offset, title });
  const body = t(lunar.isLeapMonth ? "notification.bodyLeap" : "notification.body", {
    lunarDay: lunar.day,
    lunarMonth: lunar.month,
    weekday: names("names.weekdays")[weekdayIndex(date)],
    day: date.day,
    month: date.month,
  });
  return { title: heading, body };
}
