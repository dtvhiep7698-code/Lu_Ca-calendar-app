import assert from "node:assert/strict";
import { test } from "node:test";
import { solarToLunar } from "../../lunar.ts";
import { addDays, daysBetween, eventTitles, HOLIDAYS, isPublicHoliday, pictureOfYear, lunarDateOptions, nextHoliday, nextOccurrences } from "./events.ts";
import type { LunarEvent } from "./events.ts";
import { emptyForm, formFromEvent, formOptions, mourningPeriodEnd, readForm } from "./eventForm.ts";
import type { EventForm } from "./eventForm.ts";

const solar = (day: number, month: number, year: number) => ({ day, month, year });
const text = (day: number, month: number, year: number) => ({ day: String(day), month: String(month), year: String(year) });
const labels = (dates: { day: number; month: number; year: number }[]) => dates.map(({ day, month, year }) => `${day}/${month}/${year}`);
const lunarLabels = (dates: { day: number; month: number; isLeapMonth: boolean }[]) => dates.map(({ day, month, isLeapMonth }) => `${day}/${month}${isLeapMonth ? "N" : ""}`);

const fill = (changes: Partial<EventForm>): EventForm => ({ ...emptyForm(), title: "Giỗ ông nội", ...changes });
const save = (form: EventForm): LunarEvent => {
  const result = readForm(form);
  if (typeof result === "string") throw new Error(result);
  return { ...result, id: "a", updatedAt: "2026-12-30T00:00:00.000Z" };
};
const yearly = (day: number, month: number, leapRule: LunarEvent["leapRule"] = "regular") =>
  save(fill({ dateMode: "lunar", lunar: { day: String(day), month: String(month) }, leapRule }));

test("offers both time zones only when they disagree before 13/6/1975", () => {
  assert.deepEqual(lunarLabels(lunarDateOptions(solar(30, 4, 1975), false)), ["20/3", "19/3"]);
  assert.equal(lunarDateOptions(solar(1, 1, 1970), false).length, 1);
  assert.deepEqual(lunarLabels(lunarDateOptions(solar(1, 9, 1938), false)), ["8/8", "8/7N"]);
  for (let date = solar(13, 6, 1975); date.year < 2000; date = addDays(date, 1)) assert.equal(lunarDateOptions(date, false).length, 1);
});

test("moves deaths after 11 pm to the next lunar day", () => {
  assert.deepEqual(lunarLabels(lunarDateOptions(solar(29, 12, 2026), false)), ["21/11"]);
  assert.deepEqual(lunarLabels(lunarDateOptions(solar(29, 12, 2026), true)), ["22/11"]);
  assert.deepEqual(lunarLabels(lunarDateOptions(solar(7, 1, 2027), true)), ["1/12"]);
});

test("repeats yearly with short and leap months", () => {
  assert.deepEqual(labels(nextOccurrences(yearly(15, 8), solar(30, 12, 2026), 1)), ["15/9/2027"]);
  assert.deepEqual(labels(nextOccurrences(yearly(30, 12), solar(1, 3, 2026), 1)), ["5/2/2027"]);
  assert.deepEqual(labels(nextOccurrences(yearly(1, 6), solar(1, 1, 2025), 2)), ["25/6/2025", "14/7/2026"]);
  assert.deepEqual(labels(nextOccurrences(yearly(1, 6, "leap"), solar(1, 1, 2025), 2)), ["25/7/2025", "14/7/2026"]);
  assert.deepEqual(labels(nextOccurrences(yearly(1, 6, "both"), solar(1, 1, 2025), 3)), ["25/6/2025", "25/7/2025", "14/7/2026"]);
  assert.deepEqual(labels(nextOccurrences(yearly(1, 6), solar(25, 6, 2025), 1)), ["25/6/2025"]);
  assert.deepEqual(nextOccurrences(yearly(1, 6), solar(31, 12, 2100), 5), []);
});

test("keeps the regular month for someone who died in a leap month", () => {
  const event = save(fill({ solar: text(1, 8, 2025) }));
  assert.deepEqual([event.lunarDay, event.lunarMonth, event.leapRule], [8, 6, "regular"]);
  assert.deepEqual(labels(nextOccurrences(event, solar(1, 1, 2028), 1)), labels(nextOccurrences(yearly(8, 6), solar(1, 1, 2028), 1)));
});

test("repeats monthly through leap and short months", () => {
  const event = save(fill({ kind: "custom", recurrence: "monthly", lunar: { day: "30", month: "" } }));
  const dates = nextOccurrences(event, solar(1, 1, 2025), 40);
  assert.equal(dates.length, 40);
  for (const date of dates) assert.equal(solarToLunar(addDays(date, 1)).day, 1);
  for (let index = 1; index < dates.length; index += 1) assert.ok([29, 30].includes(daysBetween(dates[index - 1], dates[index])));
  assert.ok(dates.some((date) => solarToLunar(date).isLeapMonth));
  const lastDates = nextOccurrences(event, solar(1, 11, 2100), 40);
  assert.ok(lastDates.length > 0 && lastDates.every(({ year }) => year === 2100));
});

test("repeats daily inside a period that must end", () => {
  const start = solar(29, 12, 2026);
  const form = fill({ kind: "custom", recurrence: "daily", start: text(29, 12, 2026), end: mourningPeriodEnd(start) });
  const event = save(form);
  assert.equal(nextOccurrences(event, solar(1, 1, 2026), 100).length, 49);
  assert.deepEqual(labels(nextOccurrences(event, solar(14, 2, 2027), 10)), ["14/2/2027", "15/2/2027"]);
  assert.deepEqual(nextOccurrences(event, solar(16, 2, 2027), 10), []);
  assert.equal(readForm({ ...form, end: text(28, 12, 2026) }), "period");
  assert.equal(readForm({ ...form, end: { day: "", month: "", year: "" } }), "period");
});

test("finds holidays and New Year's Eve in every year", () => {
  for (let year = 1901; year <= 2099; year += 1) {
    const from = solar(1, 7, year);
    const [newYear, eve] = [HOLIDAYS[0], HOLIDAYS[9]].map((holiday) => nextHoliday(holiday, from));
    assert.ok(newYear && eve);
    assert.equal(daysBetween(eve, newYear), 1);
  }
  assert.deepEqual(nextHoliday(HOLIDAYS[9], solar(5, 2, 2027)), solar(5, 2, 2027));
  assert.deepEqual(nextHoliday(HOLIDAYS[3], solar(1, 1, 2026)), solar(26, 4, 2026));
});

test("requires a choice when the lunar dates differ", () => {
  const form = fill({ solar: text(30, 4, 1975) });
  assert.equal(readForm(form), "option");
  assert.equal(save({ ...form, optionIndex: 0 }).lunarDay, 20);
  assert.equal(save({ ...form, optionIndex: 1 }).lunarDay, 19);
});

test("rejects incomplete forms", () => {
  assert.equal(readForm(fill({ title: "  " })), "title");
  assert.equal(readForm(fill({ solar: text(30, 2, 2020) })), "solarDate");
  assert.equal(readForm(fill({ dateMode: "lunar", lunar: { day: "31", month: "1" } })), "lunarDate");
  assert.equal(readForm(fill({ dateMode: "lunar", lunar: { day: "1", month: "" } })), "lunarDate");
  assert.equal(readForm(fill({ recurrence: "monthly", lunar: { day: "", month: "" } })), "lunarDay");
  assert.equal(readForm(fill({ dateMode: "lunar", lunar: { day: "1", month: "1" }, reminderTime: { hour: "24", minute: "00" } })), "time");
  assert.equal(readForm(fill({ dateMode: "lunar", lunar: { day: "1", month: "1" }, reminderTime: { hour: "", minute: "00" } })), "time");
});

test("reopens a saved event without changing it", () => {
  const forms = [
    fill({ solar: text(29, 12, 2026), afterElevenPm: true, personName: "Nguyễn Văn A", relationship: "Ông nội", note: "Cúng trưa" }),
    fill({ solar: text(30, 4, 1975), optionIndex: 1 }),
    fill({ dateMode: "lunar", lunar: { day: "30", month: "12" }, leapRule: "both", reminderOffsets: [], reminderTime: { hour: "19", minute: "5" } }),
    fill({ kind: "custom", recurrence: "monthly", lunar: { day: "15", month: "" } }),
    fill({ kind: "custom", recurrence: "daily", start: text(29, 12, 2026), end: text(15, 2, 2027) }),
  ];
  for (const form of forms) {
    const event = save(form);
    const reopened = formFromEvent(event);
    assert.deepEqual(save(reopened), event);
    assert.equal(reopened.afterElevenPm, form.afterElevenPm);
    if (event.recurrence === "yearly") assert.equal(reopened.dateMode, form.dateMode);
  }
  assert.equal(formOptions(forms[1]).length, 2);
  const ambiguous = save(fill({ solar: text(30, 4, 1975), optionIndex: 1, afterElevenPm: true }));
  assert.deepEqual(save(formFromEvent(ambiguous)), ambiguous);
});

test("lists event titles by day within a range", () => {
  const source = (title: string, event: LunarEvent) => ({ title, nextDates: nextOccurrences.bind(null, event) });
  const mourning = save(fill({ kind: "custom", recurrence: "daily", start: text(30, 12, 2026), end: text(1, 1, 2027) }));
  const monthly = save(fill({ kind: "custom", recurrence: "monthly", lunar: { day: "23", month: "" } }));
  const sources = [source("a", yearly(23, 11)), source("b", mourning), source("c", monthly), source("d", yearly(1, 5))];
  assert.deepEqual(eventTitles(sources, solar(1, 12, 2026), solar(31, 12, 2026)), { "2026-12-01": ["c"], "2026-12-30": ["b"], "2026-12-31": ["a", "b", "c"] });
  assert.deepEqual(eventTitles(sources, solar(2, 1, 2027), solar(2, 1, 2027)), {});
});

test("finds the public holidays of a year", () => {
  const dates = Array.from({ length: 365 }, (_, index) => addDays(solar(1, 1, 2027), index)).filter((date) => isPublicHoliday(date));
  assert.deepEqual(labels(dates), ["1/1/2027", "6/2/2027", "7/2/2027", "8/2/2027", "16/4/2027", "30/4/2027", "1/5/2027", "2/9/2027"]);
});

test("changes the Tet picture every lunar year", () => {
  for (const year of [2026, 2027, 2028]) assert.notEqual(pictureOfYear(["a", "b"], year), pictureOfYear(["a", "b"], year + 1));
});
