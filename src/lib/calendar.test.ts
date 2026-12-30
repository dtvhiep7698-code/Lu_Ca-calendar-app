import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { solarToLunar } from "../../lunar.ts";
import {
  convertLunarDate, dayCanChi, isSupportedSolarDate, lunarMonthLength, monthAt, monthCanChi, monthDays, monthIndex, MONTH_COUNT, parseIsoDate,
  solarTerm, toIsoDate, weekdayIndex, yearCanChi,
} from "./calendar.ts";

const solar = (day: number, month: number, year: number) => ({ day, month, year });
const readMessages = (language: string) => JSON.parse(readFileSync(new URL(`../i18n/${language}.json`, import.meta.url), "utf8"));
const vi = readMessages("vi");
const en = readMessages("en");
const nameOf = ({ stem, branch }: { stem: number; branch: number }) => `${vi["names.stems"][stem]} ${vi["names.branches"][branch]}`;

test("computes can chi for day, month and year", () => {
  const date = solar(29, 12, 2026);
  assert.equal(nameOf(dayCanChi(date)), "Đinh Sửu");
  assert.equal(nameOf(monthCanChi(solarToLunar(date))), "Canh Tý");
  assert.equal(nameOf(yearCanChi(solarToLunar(date))), "Bính Ngọ");
  assert.equal(nameOf(yearCanChi(solarToLunar(solar(5, 2, 2027)))), "Bính Ngọ");
  assert.equal(nameOf(yearCanChi(solarToLunar(solar(6, 2, 2027)))), "Đinh Mùi");
  assert.equal(nameOf(monthCanChi(solarToLunar(solar(17, 2, 2026)))), "Canh Dần");
});

test("changes solar term on the right day", () => {
  const termName = (day: number, month: number, year: number) => {
    const term = solarTerm(solar(day, month, year));
    return `${vi["names.solarTerms"][term.index]}${term.startsToday ? " *" : ""}`;
  };
  assert.equal(termName(3, 2, 2026), "Đại hàn");
  assert.equal(termName(4, 2, 2026), "Lập xuân *");
  assert.equal(termName(5, 2, 2026), "Lập xuân");
  assert.equal(termName(21, 12, 2026), "Đại tuyết");
  assert.equal(termName(22, 12, 2026), "Đông chí *");
  assert.equal(termName(20, 3, 2026), "Xuân phân *");
});

test("starts exactly 24 solar terms every year", () => {
  for (let index = 0; index < MONTH_COUNT; index += 12) {
    const starts = Array.from({ length: 12 }, (_, month) => monthDays(index + month)).flat().filter((day) => solarTerm(day.solar).startsToday);
    assert.equal(starts.length, 24);
  }
});

test("tells 30 day lunar months from 29 day ones", () => {
  assert.equal(lunarMonthLength({ day: 11, month: 12, year: 2019, isLeapMonth: false }), 30);
  assert.equal(lunarMonthLength({ day: 21, month: 11, year: 2026, isLeapMonth: false }), 30);
  assert.equal(lunarMonthLength({ day: 1, month: 6, year: 2025, isLeapMonth: true }), 29);
});

test("lays out months with their leap months", () => {
  assert.deepEqual(monthAt(monthIndex(solar(29, 12, 2026))), { month: 12, year: 2026 });
  assert.equal(monthDays(monthIndex(solar(1, 2, 2024))).length, 29);
  assert.equal(monthDays(MONTH_COUNT - 1).length, 31);
  assert.equal(weekdayIndex(solar(29, 12, 2026)), 1);
  const leapDays = monthDays(monthIndex(solar(1, 7, 2025))).filter((day) => day.lunar.isLeapMonth);
  assert.deepEqual(leapDays[0], { solar: solar(25, 7, 2025), lunar: { day: 1, month: 6, year: 2025, isLeapMonth: true } });
  assert.equal(leapDays.length, 7);
});

test("month days match the direct conversion for every supported day", () => {
  for (let index = 0; index < MONTH_COUNT; index += 1) {
    for (const day of monthDays(index)) assert.deepEqual(day.lunar, solarToLunar(day.solar));
  }
});

test("rejects dates that do not exist or are out of range", () => {
  assert.equal(isSupportedSolarDate(solar(29, 2, 2023)), false);
  assert.equal(isSupportedSolarDate(solar(31, 12, 1899)), false);
  assert.equal(isSupportedSolarDate(solar(1.5, 1, 2000)), false);
  assert.equal(parseIsoDate("2026-13-01"), null);
  assert.equal(parseIsoDate("hello"), null);
  assert.deepEqual(parseIsoDate(toIsoDate(solar(9, 1, 2027))), solar(9, 1, 2027));
  const lunar = (day: number, month: number, year: number, isLeapMonth = false) => convertLunarDate({ day, month, year, isLeapMonth });
  assert.equal(lunar(1, 13, 2026), null);
  assert.equal(lunar(30, 12, 2026), null);
  assert.equal(lunar(1, 6, 2026, true), null);
  assert.equal(lunar(29, 12, 2100), null);
  assert.deepEqual(lunar(1, 12, 1899), solar(1, 1, 1900));
  assert.deepEqual(lunar(1, 6, 2025, true), solar(25, 7, 2025));
});

test("has matching translations", () => {
  assert.deepEqual(Object.keys(en), Object.keys(vi));
  for (const key of Object.keys(vi)) if (Array.isArray(vi[key])) assert.equal(en[key].length, vi[key].length);
  assert.deepEqual([vi["names.stems"].length, vi["names.branches"].length, vi["names.solarTerms"].length, vi["names.weekdays"].length], [10, 12, 24, 7]);
});
