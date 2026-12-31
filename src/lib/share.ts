import { parseIsoDate } from "./calendar.ts";
import { daysBetween } from "./events.ts";
import type { LunarEvent } from "./events.ts";

export type ImportStatus = "new" | "update" | "keep";
export type ImportItem = { event: LunarEvent; current: LunarEvent | null; status: ImportStatus };

export const MAX_FILE_SIZE = 1_000_000;

const FORMAT = "luca-events";
const VERSION = 1;
const KINDS = ["memorial", "birthday", "custom"];
const RECURRENCES = ["yearly", "monthly", "daily"];
const LEAP_RULES = ["regular", "leap", "both"];
const MAX_OFFSET = 365;

export function serializeEvents(events: LunarEvent[]): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, events }, null, 2);
}

const isBetween = (value: unknown, min: number, max: number) => Number.isInteger(value) && Number(value) >= min && Number(value) <= max;
const isTextOrNull = (value: unknown) => value === null || typeof value === "string";
const isDateOrNull = (value: unknown) => value === null || (typeof value === "string" && parseIsoDate(value) !== null);

function isTimestamp(value: unknown): boolean {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value;
}

function hasSchedule({ recurrence, lunarMonth, startDate, endDate }: any): boolean {
  if (recurrence === "yearly") return lunarMonth !== null;
  if (recurrence === "monthly") return true;
  return startDate !== null && endDate !== null && daysBetween(parseIsoDate(startDate)!, parseIsoDate(endDate)!) >= 0;
}

function isEvent(value: any): value is LunarEvent {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.id === "string" &&
    /^[0-9a-f]{32}$/.test(value.id) &&
    KINDS.includes(value.kind) &&
    typeof value.title === "string" &&
    value.title.trim() !== "" &&
    [value.personName, value.relationship, value.note].every(isTextOrNull) &&
    isBetween(value.lunarDay, 1, 30) &&
    (value.lunarMonth === null || isBetween(value.lunarMonth, 1, 12)) &&
    [value.originalSolarDate, value.startDate, value.endDate].every(isDateOrNull) &&
    RECURRENCES.includes(value.recurrence) &&
    LEAP_RULES.includes(value.leapRule) &&
    Array.isArray(value.reminderOffsets) &&
    value.reminderOffsets.every((offset: unknown) => isBetween(offset, 0, MAX_OFFSET)) &&
    new Set(value.reminderOffsets).size === value.reminderOffsets.length &&
    typeof value.reminderTime === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value.reminderTime) &&
    isTimestamp(value.updatedAt) &&
    hasSchedule(value)
  );
}

function pickFields(event: LunarEvent): LunarEvent {
  const { id, kind, title, personName, relationship, lunarDay, lunarMonth, originalSolarDate, recurrence, startDate, endDate, leapRule, reminderOffsets, reminderTime, note, updatedAt } = event;
  return { id, kind, title, personName, relationship, lunarDay, lunarMonth, originalSolarDate, recurrence, startDate, endDate, leapRule, reminderOffsets, reminderTime, note, updatedAt };
}

export function parseEventList(list: unknown): LunarEvent[] | null {
  if (!Array.isArray(list) || !list.every(isEvent)) return null;
  const events = list.map(pickFields);
  return new Set(events.map(({ id }) => id)).size === events.length ? events : null;
}

export function parseSharedEvents(text: string): LunarEvent[] | null {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.format !== FORMAT || data.version !== VERSION) return null;
  const events = parseEventList(data.events);
  return events && events.length > 0 ? events : null;
}

export function planImport(incoming: LunarEvent[], existing: LunarEvent[]): ImportItem[] {
  const byId = new Map(existing.map((event) => [event.id, event]));
  return incoming.map((event) => {
    const current = byId.get(event.id) ?? null;
    return { event, current, status: !current ? "new" : event.updatedAt > current.updatedAt ? "update" : "keep" };
  });
}
