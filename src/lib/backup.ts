import { parseIsoDate } from "./calendar.ts";
import { HOLIDAYS } from "./events.ts";
import type { LunarEvent } from "./events.ts";
import { parseEventList, planImport } from "./share.ts";

export type Backup = { events: LunarEvent[]; notes: Record<string, string>; disabledHolidays: string[] };
export type RestorePlan = { added: LunarEvent[]; updated: LunarEvent[]; notes: Record<string, string>; keptNotes: number; disabledHolidays: string[] };

export const MAX_BACKUP_SIZE = 10_000_000;

const FORMAT = "luca-backup";
const VERSION = 1;

export function serializeBackup({ events, notes, disabledHolidays }: Backup): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, events, notes, disabledHolidays }, null, 2);
}

function isNotes(value: unknown): value is Record<string, string> {
  if (typeof value !== "object" || value === null) return false;
  return Object.entries(value).every(([date, note]) => parseIsoDate(date) !== null && typeof note === "string" && note.trim() !== "");
}

export function parseBackup(text: string): Backup | null {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.format !== FORMAT || data.version !== VERSION || !isNotes(data.notes) || !Array.isArray(data.disabledHolidays)) return null;
  const events = parseEventList(data.events);
  return events && { events, notes: data.notes, disabledHolidays: HOLIDAYS.map(({ id }) => id).filter((id) => data.disabledHolidays.includes(id)) };
}

export function planRestore(backup: Backup, current: Backup): RestorePlan {
  const items = planImport(backup.events, current.events);
  const notes = Object.entries(backup.notes);
  return {
    added: items.filter(({ status }) => status === "new").map(({ event }) => event),
    updated: items.filter(({ status }) => status === "update").map(({ event }) => event),
    notes: Object.fromEntries(notes.filter(([date]) => !(date in current.notes))),
    keptNotes: notes.filter(([date, note]) => date in current.notes && current.notes[date] !== note).length,
    disabledHolidays: backup.disabledHolidays.filter((id) => !current.disabledHolidays.includes(id)),
  };
}
