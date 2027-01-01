import { openDatabaseSync } from "expo-sqlite";
import type { Backup, RestorePlan } from "./backup";
import type { CalendarLink } from "./calendarPlan";
import type { LunarEvent } from "./events";
import type { Place, Weather } from "./weather";

type Setting = "language" | "textSize" | "weakDeviceNotice";

const database = openDatabaseSync("luca.db");
database.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS day_notes (date TEXT PRIMARY KEY NOT NULL, note TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS disabled_holidays (id TEXT PRIMARY KEY NOT NULL);
  CREATE TABLE IF NOT EXISTS calendar_links (deviceEventId TEXT PRIMARY KEY NOT NULL, eventId TEXT NOT NULL, calendarId TEXT NOT NULL, solarDate TEXT NOT NULL, content TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS weather (id INTEGER PRIMARY KEY CHECK (id = 1), place TEXT NOT NULL, weather TEXT);
`);

export function dataVersion(): number {
  return database.getFirstSync<{ version: number }>("SELECT total_changes() AS version")?.version ?? 0;
}

export function listEvents(): LunarEvent[] {
  return database.getAllSync<{ data: string }>("SELECT data FROM events").map(({ data }) => JSON.parse(data));
}

export function getEvent(id: string): LunarEvent | null {
  const row = database.getFirstSync<{ data: string }>("SELECT data FROM events WHERE id = ?", id);
  return row && JSON.parse(row.data);
}

function writeEvent(event: LunarEvent): void {
  database.runSync("INSERT OR REPLACE INTO events (id, data) VALUES (?, ?)", event.id, JSON.stringify(event));
}

export function saveEvent(event: Omit<LunarEvent, "id" | "updatedAt">, existingId: string | null): void {
  const id = existingId ?? database.getFirstSync<{ id: string }>("SELECT lower(hex(randomblob(16))) AS id")?.id;
  if (!id) throw new Error("Could not create an event id");
  writeEvent({ ...event, id, updatedAt: new Date().toISOString() });
}

export function importEvents(events: LunarEvent[]): void {
  database.withTransactionSync(() => {
    for (const event of events) writeEvent(event);
  });
}

export function deleteEvent(id: string): void {
  database.runSync("DELETE FROM events WHERE id = ?", id);
}

export function listCalendarLinks(eventId: string | null = null): CalendarLink[] {
  return database.getAllSync<CalendarLink>("SELECT * FROM calendar_links WHERE ? IS NULL OR eventId = ? ORDER BY solarDate", eventId, eventId);
}

export function saveCalendarLink({ deviceEventId, eventId, calendarId, solarDate, content }: CalendarLink): void {
  database.runSync("INSERT OR REPLACE INTO calendar_links (deviceEventId, eventId, calendarId, solarDate, content) VALUES (?, ?, ?, ?, ?)", deviceEventId, eventId, calendarId, solarDate, content);
}

export function deleteCalendarLink(deviceEventId: string): void {
  database.runSync("DELETE FROM calendar_links WHERE deviceEventId = ?", deviceEventId);
}

export function listDisabledHolidays(): string[] {
  return database.getAllSync<{ id: string }>("SELECT id FROM disabled_holidays").map(({ id }) => id);
}

export function setHolidayEnabled(id: string, isEnabled: boolean): void {
  database.runSync(isEnabled ? "DELETE FROM disabled_holidays WHERE id = ?" : "INSERT OR IGNORE INTO disabled_holidays (id) VALUES (?)", id);
}

export function listNotes(): Record<string, string> {
  return Object.fromEntries(database.getAllSync<{ date: string; note: string }>("SELECT date, note FROM day_notes").map(({ date, note }) => [date, note]));
}

export function getNote(date: string): string {
  return database.getFirstSync<{ note: string }>("SELECT note FROM day_notes WHERE date = ?", date)?.note ?? "";
}

export function saveNote(date: string, note: string): void {
  if (note.trim() === "") database.runSync("DELETE FROM day_notes WHERE date = ?", date);
  else database.runSync("INSERT OR REPLACE INTO day_notes (date, note) VALUES (?, ?)", date, note);
}

export function getSavedWeather(): { place: Place | null; weather: Weather | null } {
  const row = database.getFirstSync<{ place: string; weather: string | null }>("SELECT place, weather FROM weather");
  return { place: row && JSON.parse(row.place), weather: row?.weather ? JSON.parse(row.weather) : null };
}

export function savePlace(place: Place): void {
  database.runSync("INSERT OR REPLACE INTO weather (id, place, weather) VALUES (1, ?, NULL)", JSON.stringify(place));
}

export function replacePlace(current: Place, next: Place): void {
  database.runSync("UPDATE weather SET place = ?, weather = NULL WHERE place = ?", JSON.stringify(next), JSON.stringify(current));
}

export function getSetting(key: Setting): string | null {
  return database.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = ?", key)?.value ?? null;
}

export function saveSetting(key: Setting, value: string): void {
  database.runSync("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", key, value);
}

export function readBackup(): Backup {
  return { events: listEvents(), notes: listNotes(), disabledHolidays: listDisabledHolidays() };
}

export function restoreBackup({ added, updated, notes, disabledHolidays }: RestorePlan): void {
  database.withTransactionSync(() => {
    for (const event of [...added, ...updated]) writeEvent(event);
    for (const [date, note] of Object.entries(notes)) saveNote(date, note);
    for (const id of disabledHolidays) setHolidayEnabled(id, false);
  });
}

export function saveWeather(place: Place, weather: Weather): void {
  database.runSync("UPDATE weather SET weather = ? WHERE place = ?", JSON.stringify(weather), JSON.stringify(place));
}
