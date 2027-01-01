import assert from "node:assert/strict";
import { test } from "node:test";
import type { SolarDate } from "../../lunar.ts";
import { toSolarDate } from "./calendar.ts";
import { addDays, DEFAULT_OFFSETS, HOLIDAYS, holidayDates, nextOccurrences, type LunarEvent } from "./events.ts";
import { MAX_REMINDERS, planReminders, type ReminderSource } from "./reminders.ts";

const base: LunarEvent = {
  id: "a", kind: "memorial", title: "Giỗ ông nội", personName: null, relationship: null, lunarDay: 15, lunarMonth: 8, originalSolarDate: null,
  recurrence: "yearly", startDate: null, endDate: null, leapRule: "regular", reminderOffsets: [7, 3, 1, 0], reminderTime: "08:00", note: null, updatedAt: "",
};
const source = (changes: Partial<LunarEvent> = {}): ReminderSource => {
  const event = { ...base, ...changes };
  return { id: event.id, title: event.title, offsets: event.reminderOffsets, time: event.reminderTime, nextDates: nextOccurrences.bind(null, event) };
};
const holidays = HOLIDAYS.map((holiday) => ({ id: holiday.id, title: holiday.id, offsets: DEFAULT_OFFSETS.yearly, time: "08:00", nextDates: holidayDates.bind(null, holiday) }));

test("reminds 7, 3 and 1 days before and on the day at local time", () => {
  const plan = planReminders([source()], new Date(2027, 8, 1)).slice(0, 5);
  assert.deepEqual(plan.map(({ id }) => id), ["2027-09-08T08:00#a#7", "2027-09-12T08:00#a#3", "2027-09-14T08:00#a#1", "2027-09-15T08:00#a#0", "2028-09-26T08:00#a#7"]);
  assert.deepEqual(plan[0].fireAt, new Date(2027, 8, 8, 8, 0));
  assert.deepEqual(plan[0].date, { day: 15, month: 9, year: 2027 });
});

test("skips reminders that are already past", () => {
  const first = (hour: number) => planReminders([source()], new Date(2027, 8, 15, hour))[0].id;
  assert.equal(first(7), "2027-09-15T08:00#a#0");
  assert.equal(first(8), "2028-09-26T08:00#a#7");
});

test("keeps the 60 nearest reminders across all events, in order", () => {
  const now = new Date(2026, 11, 30, 9);
  const sources = [source(), source({ id: "b", recurrence: "monthly", lunarDay: 30, lunarMonth: null, reminderOffsets: [30, 1, 0] }), ...holidays];
  const plan = planReminders(sources, now);
  const separate = sources.flatMap((item) => planReminders([item], now));
  const expected = separate.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, MAX_REMINDERS);
  assert.equal(plan.length, 60);
  assert.deepEqual(plan.map(({ fireAt }) => fireAt), expected.map(({ fireAt }) => fireAt));
  assert.equal(new Set(plan.map(({ id }) => id)).size, 60);
  assert.ok(plan.every(({ fireAt }) => fireAt > now));
});

test("stops daily reminders at the end date and skips events without reminders", () => {
  const daily = source({ recurrence: "daily", startDate: "2026-12-29", endDate: "2027-01-02", reminderOffsets: [0], reminderTime: "17:30" });
  const plan = planReminders([daily, source({ id: "c", reminderOffsets: [] })], new Date(2026, 11, 30, 18));
  assert.deepEqual(plan.map(({ id }) => id), ["2026-12-31T17:30#a#0", "2027-01-01T17:30#a#0", "2027-01-02T17:30#a#0"]);
});

test("gives the same plan as looking 62 dates ahead, without computing that many", () => {
  const events = Array.from({ length: 24 }, (_, index) =>
    source({
      id: `e${index}`,
      recurrence: index % 6 === 5 ? "monthly" : "yearly",
      lunarDay: 1 + ((index * 7) % 30),
      lunarMonth: 1 + (index % 12),
      leapRule: (["regular", "leap", "both"] as const)[index % 3],
      reminderOffsets: [[7, 3, 1, 0], [30, 0], [0], []][index % 4],
    }),
  );
  const daily = source({ id: "d", recurrence: "daily", startDate: "2027-05-01", endDate: "2027-06-15", reminderOffsets: [0, 3] });
  for (const sources of [holidays, events.slice(0, 1), events.slice(5, 6), [daily], [...events, daily, ...holidays]]) {
    for (const now of [new Date(2027, 0, 10, 9), new Date(2028, 4, 31, 23), new Date(2099, 10, 1)]) {
      let largest = 0;
      const counted = sources.map((item) => ({ ...item, nextDates: (from: SolarDate, count: number) => { largest = Math.max(largest, count); return item.nextDates(from, count); } }));
      const expected = sources
        .flatMap(({ id, offsets, time, nextDates }) => nextDates(toSolarDate(now), 62).flatMap((date) => offsets.map((offset) => {
          const { day, month, year } = addDays(date, -offset);
          const [hour, minute] = time.split(":").map(Number);
          return { id, offset, date, fireAt: new Date(year, month - 1, day, hour, minute) };
        })))
        .filter(({ fireAt }) => fireAt > now)
        .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
        .slice(0, MAX_REMINDERS);
      assert.deepEqual(planReminders(counted, now).map(({ date, offset, fireAt }) => ({ date, offset, fireAt })), expected.map(({ date, offset, fireAt }) => ({ date, offset, fireAt })));
      if (sources === holidays && now.getFullYear() < 2099) assert.ok(largest <= 8);
    }
  }
});
