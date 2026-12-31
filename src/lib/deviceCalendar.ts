import { Availability, EntityTypes, ExpoCalendar, ExpoCalendarEvent, getCalendarPermissions, getCalendars, requestCalendarPermissions } from "expo-calendar";
import { formatSchedule, t } from "../i18n";
import { parseIsoDate, toSolarDate } from "./calendar";
import { calendarDates, planLinks, type CalendarLink } from "./calendarPlan";
import type { LunarEvent } from "./events";
import { deleteCalendarLink, getEvent, listCalendarLinks, saveCalendarLink } from "./store";

const DAY = 24 * 60 * 60 * 1000;

let lastTask: Promise<unknown> = Promise.resolve();

function enqueue<Result>(task: () => Promise<Result>): Promise<Result> {
  const result = lastTask.then(task);
  lastTask = result.catch(() => undefined);
  return result;
}

function reportError(error: unknown): void {
  console.error("Could not update the device calendar", error);
}

async function findDeviceEvent({ deviceEventId }: CalendarLink): Promise<ExpoCalendarEvent | null> {
  return ExpoCalendarEvent.get(deviceEventId).catch(() => null);
}

async function removeLinks(links: CalendarLink[]): Promise<void> {
  for (const link of links) {
    await (await findDeviceEvent(link))?.delete();
    deleteCalendarLink(link.deviceEventId);
  }
}

async function reconcile(event: LunarEvent, calendarId: string, links: CalendarLink[]): Promise<void> {
  const today = toSolarDate(new Date());
  const details = { title: event.title, notes: t("deviceCalendar.eventNote", { schedule: formatSchedule(event) }) };
  const content = JSON.stringify(details);
  const plan = planLinks(calendarDates(event, today), content, links, today);
  await removeLinks(plan.remove);
  const missing = [...plan.create];
  for (const link of plan.update) {
    const deviceEvent = await findDeviceEvent(link);
    if (deviceEvent) {
      await deviceEvent.update(details);
      saveCalendarLink({ ...link, content });
    } else {
      deleteCalendarLink(link.deviceEventId);
      missing.push(link.solarDate);
    }
  }
  if (missing.length === 0) return;
  const calendar = await ExpoCalendar.get(calendarId);
  for (const solarDate of missing) {
    const date = parseIsoDate(solarDate);
    if (!date) continue;
    const start = Date.UTC(date.year, date.month - 1, date.day);
    const created = await calendar.createEvent({
      ...details,
      startDate: new Date(start),
      endDate: new Date(start + DAY),
      allDay: true,
      timeZone: "UTC",
      endTimeZone: "UTC",
      availability: Availability.FREE,
    });
    saveCalendarLink({ eventId: event.id, calendarId, deviceEventId: created.id, solarDate, content });
  }
}

export async function writableCalendars(): Promise<ExpoCalendar[] | null> {
  const { granted } = await requestCalendarPermissions();
  return granted ? (await getCalendars(EntityTypes.EVENT)).filter(({ allowsModifications }) => allowsModifications) : null;
}

export function addToDeviceCalendar(event: LunarEvent, calendarId: string): Promise<void> {
  return enqueue(() => reconcile(event, calendarId, listCalendarLinks(event.id)));
}

export function removeFromDeviceCalendar(eventId: string): Promise<void> {
  return enqueue(async () => {
    if (!(await requestCalendarPermissions()).granted) throw new Error("Calendar permission is missing");
    await removeLinks(listCalendarLinks(eventId));
  });
}

export function syncDeviceCalendar(): Promise<void> {
  return enqueue(async () => {
    const links = listCalendarLinks();
    if (links.length === 0 || !(await getCalendarPermissions()).granted) return;
    for (const eventId of new Set(links.map((link) => link.eventId))) {
      const event = getEvent(eventId);
      const eventLinks = links.filter((link) => link.eventId === eventId);
      await (event ? reconcile(event, eventLinks[0].calendarId, eventLinks) : removeLinks(eventLinks)).catch(reportError);
    }
  }).catch(reportError);
}
