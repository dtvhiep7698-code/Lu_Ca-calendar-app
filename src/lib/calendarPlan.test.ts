import assert from "node:assert/strict";
import { test } from "node:test";
import { solarToLunar } from "../../lunar.ts";
import { toIsoDate } from "./calendar.ts";
import { calendarDates, planLinks, type CalendarLink } from "./calendarPlan.ts";
import type { LunarEvent } from "./events.ts";

const today = { day: 31, month: 12, year: 2026 };
const event: LunarEvent = {
  id: "a", kind: "memorial", title: "Giỗ ông nội", personName: null, relationship: null, lunarDay: 15, lunarMonth: 8, originalSolarDate: null, recurrence: "yearly",
  startDate: null, endDate: null, leapRule: "regular", reminderOffsets: [0], reminderTime: "08:00", note: null, updatedAt: "",
};
const link = (solarDate: string, content = "old"): CalendarLink => ({ eventId: "a", calendarId: "1", deviceEventId: solarDate, solarDate, content });

test("puts a yearly event on its own solar date in each of the next ten years", () => {
  const dates = calendarDates(event, today);
  assert.deepEqual(dates.map(({ year }) => year), [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036]);
  for (const date of dates) assert.deepEqual([solarToLunar(date).day, solarToLunar(date).month], [15, 8]);
  assert.ok(new Set(dates.map(({ day, month }) => `${day}/${month}`)).size > 5);
});

test("adds both months of a leap year when asked", () => {
  const dates = calendarDates({ ...event, lunarMonth: 6, leapRule: "both" }, { day: 1, month: 1, year: 2025 });
  assert.equal(dates.filter(({ year }) => year === 2025).length, 2);
});

test("leaves monthly events out of the device calendar", () => {
  assert.deepEqual(calendarDates({ ...event, recurrence: "monthly", lunarMonth: null }, today), []);
});

test("creates missing days, updates changed ones, removes moved ones and keeps past ones", () => {
  const dates = calendarDates(event, today);
  const [first, second, ...rest] = dates.map(toIsoDate);
  const links = [link("2026-09-25"), link(first), link(second, "new"), link("2027-05-01")];
  const plan = planLinks(dates, "new", links, today);
  assert.deepEqual(plan.create, rest);
  assert.deepEqual(plan.update, [link(first)]);
  assert.deepEqual(plan.remove, [link("2027-05-01")]);
});

test("does nothing when the device calendar is already right", () => {
  const dates = calendarDates(event, today);
  assert.deepEqual(planLinks(dates, "new", dates.map((date) => link(toIsoDate(date), "new")), today), { create: [], update: [], remove: [] });
});
