import { solarToLunar } from "../../lunar.ts";
import type { LunarDate, SolarDate } from "../../lunar.ts";
import { isSupportedSolarDate, parseIsoDate, toIsoDate } from "./calendar.ts";
import { addDays, daysBetween, DEFAULT_OFFSETS, lunarDateOptions } from "./events.ts";
import type { EventKind, LeapRule, LunarEvent, Recurrence } from "./events.ts";

export type DateText = { day: string; month: string; year: string };

export type EventForm = {
  kind: Exclude<EventKind, "holiday">;
  title: string;
  personName: string;
  relationship: string;
  note: string;
  recurrence: Recurrence;
  dateMode: "solar" | "lunar";
  solar: DateText;
  afterElevenPm: boolean;
  optionIndex: number | null;
  lunar: { day: string; month: string };
  leapRule: LeapRule;
  start: DateText;
  end: DateText;
  reminderOffsets: number[];
  reminderTime: { hour: string; minute: string };
};

export type FormError = "title" | "solarDate" | "option" | "lunarDate" | "lunarDay" | "period" | "time";

const EMPTY_DATE: DateText = { day: "", month: "", year: "" };
const MOURNING_DAYS = 49;

function toDateText(date: SolarDate | null): DateText {
  return date ? { day: String(date.day), month: String(date.month), year: String(date.year) } : EMPTY_DATE;
}

export function readDate({ day, month, year }: DateText): SolarDate | null {
  const date = { day: Number(day), month: Number(month), year: Number(year) };
  return isSupportedSolarDate(date) ? date : null;
}

export function mourningPeriodEnd(start: SolarDate): DateText {
  return toDateText(addDays(start, MOURNING_DAYS - 1));
}

export function emptyForm(): EventForm {
  return {
    kind: "memorial", title: "", personName: "", relationship: "", note: "", recurrence: "yearly", dateMode: "solar",
    solar: EMPTY_DATE, afterElevenPm: false, optionIndex: null, lunar: { day: "", month: "" }, leapRule: "regular",
    start: EMPTY_DATE, end: EMPTY_DATE, reminderOffsets: DEFAULT_OFFSETS.yearly, reminderTime: { hour: "8", minute: "00" },
  };
}

export function formOptions(form: EventForm): LunarDate[] {
  const solar = readDate(form.solar);
  return solar ? lunarDateOptions(solar, form.afterElevenPm) : [];
}

export function formFromEvent(event: LunarEvent): EventForm {
  const solar = parseIsoDate(event.originalSolarDate ?? "");
  const matches = [false, true].flatMap((afterElevenPm) =>
    (solar ? lunarDateOptions(solar, afterElevenPm) : []).map((lunar, optionIndex) => ({ afterElevenPm, optionIndex, lunar })),
  );
  const match = matches.find(({ lunar }) => lunar.day === event.lunarDay && lunar.month === event.lunarMonth);
  const [hour, minute] = event.reminderTime.split(":");
  return {
    kind: event.kind === "holiday" ? "custom" : event.kind,
    title: event.title,
    personName: event.personName ?? "",
    relationship: event.relationship ?? "",
    note: event.note ?? "",
    recurrence: event.recurrence,
    dateMode: match ? "solar" : "lunar",
    solar: toDateText(solar),
    afterElevenPm: match?.afterElevenPm ?? false,
    optionIndex: match?.optionIndex ?? null,
    lunar: { day: String(event.lunarDay), month: String(event.lunarMonth ?? "") },
    leapRule: event.leapRule,
    start: toDateText(parseIsoDate(event.startDate ?? "")),
    end: toDateText(parseIsoDate(event.endDate ?? "")),
    reminderOffsets: event.reminderOffsets,
    reminderTime: { hour, minute },
  };
}

type Schedule = Pick<LunarEvent, "lunarDay" | "lunarMonth" | "originalSolarDate" | "startDate" | "endDate">;

const isBetween = (value: string, min: number, max: number) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;

function readSchedule(form: EventForm): Schedule | FormError {
  const base = { lunarMonth: null, originalSolarDate: null, startDate: null, endDate: null };
  if (form.recurrence === "daily") {
    const start = readDate(form.start);
    const end = readDate(form.end);
    if (!start || !end || daysBetween(start, end) < 0) return "period";
    return { ...base, lunarDay: solarToLunar(start).day, startDate: toIsoDate(start), endDate: toIsoDate(end) };
  }
  if (form.recurrence === "monthly") {
    return isBetween(form.lunar.day, 1, 30) ? { ...base, lunarDay: Number(form.lunar.day) } : "lunarDay";
  }
  if (form.dateMode === "lunar") {
    if (!isBetween(form.lunar.day, 1, 30) || !isBetween(form.lunar.month, 1, 12)) return "lunarDate";
    return { ...base, lunarDay: Number(form.lunar.day), lunarMonth: Number(form.lunar.month) };
  }
  const solar = readDate(form.solar);
  if (!solar) return "solarDate";
  const options = formOptions(form);
  const lunar = options.length === 1 ? options[0] : options[form.optionIndex ?? -1];
  return lunar ? { ...base, lunarDay: lunar.day, lunarMonth: lunar.month, originalSolarDate: toIsoDate(solar) } : "option";
}

export function readForm(form: EventForm): Omit<LunarEvent, "id" | "updatedAt"> | FormError {
  if (!form.title.trim()) return "title";
  const schedule = readSchedule(form);
  if (typeof schedule === "string") return schedule;
  const { hour, minute } = form.reminderTime;
  if (!isBetween(hour, 0, 23) || !isBetween(minute, 0, 59)) return "time";
  const hasPerson = form.kind !== "custom";
  return {
    ...schedule,
    kind: form.kind,
    title: form.title.trim(),
    personName: (hasPerson && form.personName.trim()) || null,
    relationship: (hasPerson && form.relationship.trim()) || null,
    recurrence: form.recurrence,
    leapRule: form.recurrence === "yearly" ? form.leapRule : "regular",
    reminderOffsets: form.reminderOffsets,
    reminderTime: `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`,
    note: form.note.trim() || null,
  };
}
