import assert from "node:assert/strict";
import { test } from "node:test";
import { fromJulianDay, lunarToSolar, resolveMemorialDate, solarToLunar, toJulianDay } from "./lunar.ts";

const solar = (day: number, month: number, year: number) => ({ day, month, year });
const lunar = (day: number, month: number, year: number, isLeapMonth = false) => ({ day, month, year, isLeapMonth });

test("round trips every day from 1900 to 2100", () => {
  const end = toJulianDay(solar(31, 12, 2100));
  for (let jd = toJulianDay(solar(1, 1, 1900)); jd <= end; jd += 1) {
    const date = fromJulianDay(jd);
    assert.deepEqual(lunarToSolar(solarToLunar(date)), date);
  }
});

test("matches known Tet dates", () => {
  assert.deepEqual(lunarToSolar(lunar(1, 1, 1985)), solar(21, 1, 1985));
  assert.deepEqual(lunarToSolar(lunar(1, 1, 2007)), solar(17, 2, 2007));
  assert.deepEqual(lunarToSolar(lunar(1, 1, 2025)), solar(29, 1, 2025));
  assert.deepEqual(lunarToSolar(lunar(1, 1, 2026)), solar(17, 2, 2026));
  assert.deepEqual(lunarToSolar(lunar(1, 1, 2027)), solar(6, 2, 2027));
  assert.deepEqual(lunarToSolar(lunar(1, 1, 2030)), solar(2, 2, 2030));
});

test("handles leap months", () => {
  assert.deepEqual(solarToLunar(solar(25, 7, 2025)), lunar(1, 6, 2025, true));
  assert.equal(lunarToSolar(lunar(1, 6, 2026, true)), null);
});

test("supports the old southern time zone", () => {
  assert.deepEqual(solarToLunar(solar(30, 4, 1975), 8), lunar(19, 3, 1975));
  assert.deepEqual(solarToLunar(solar(30, 4, 1975), 7), lunar(20, 3, 1975));
});

test("falls back to day 29 in short months", () => {
  assert.equal(lunarToSolar(lunar(30, 12, 2026)), null);
  assert.deepEqual(resolveMemorialDate(30, 12, 2026), solar(5, 2, 2027));
});

test("advances one lunar day at a time in both time zones", () => {
  const start = toJulianDay(solar(1, 1, 1900));
  const end = toJulianDay(solar(31, 12, 2100));
  for (const timeZone of [7, 8]) {
    let previous = solarToLunar(fromJulianDay(start - 1), timeZone);
    for (let jd = start; jd <= end; jd += 1) {
      const current = solarToLunar(fromJulianDay(jd), timeZone);
      if (current.day === 1) {
        assert.ok(previous.day === 29 || previous.day === 30);
        const sameMonthRepeated = current.isLeapMonth && current.month === previous.month;
        const nextMonth = !current.isLeapMonth && current.month === (previous.month % 12) + 1;
        assert.ok(sameMonthRepeated || nextMonth);
      } else {
        assert.deepEqual(current, { ...previous, day: previous.day + 1 });
      }
      previous = current;
    }
  }
});

test("matches 24 published Vietnamese calendar dates", () => {
  const published: [ReturnType<typeof solar>, ReturnType<typeof lunar>][] = [
    [solar(23, 11, 1984), lunar(1, 11, 1984)],
    [solar(21, 1, 1985), lunar(1, 1, 1985)],
    [solar(21, 3, 1985), lunar(1, 2, 1985, true)],
    [solar(25, 1, 2020), lunar(1, 1, 2020)],
    [solar(12, 2, 2021), lunar(1, 1, 2021)],
    [solar(1, 2, 2022), lunar(1, 1, 2022)],
    [solar(22, 1, 2023), lunar(1, 1, 2023)],
    [solar(10, 2, 2024), lunar(1, 1, 2024)],
    [solar(29, 1, 2025), lunar(1, 1, 2025)],
    [solar(17, 2, 2026), lunar(1, 1, 2026)],
    [solar(1, 1, 2027), lunar(24, 11, 2026)],
    [solar(7, 1, 2027), lunar(30, 11, 2026)],
    [solar(8, 1, 2027), lunar(1, 12, 2026)],
    [solar(22, 1, 2027), lunar(15, 12, 2026)],
    [solar(30, 1, 2027), lunar(23, 12, 2026)],
    [solar(31, 1, 2027), lunar(24, 12, 2026)],
    [solar(6, 2, 2027), lunar(1, 1, 2027)],
    [solar(26, 1, 2028), lunar(1, 1, 2028)],
    [solar(13, 2, 2029), lunar(1, 1, 2029)],
    [solar(2, 2, 2030), lunar(1, 1, 2030)],
    [solar(23, 1, 2031), lunar(1, 1, 2031)],
    [solar(11, 2, 2032), lunar(1, 1, 2032)],
    [solar(31, 1, 2033), lunar(1, 1, 2033)],
    [solar(19, 2, 2034), lunar(1, 1, 2034)],
  ];
  assert.equal(published.length, 24);
  for (const [solarDate, lunarDate] of published) assert.deepEqual(solarToLunar(solarDate), lunarDate);
});
