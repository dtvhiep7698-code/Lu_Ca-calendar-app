import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fromJulianDay, toJulianDay } from "../../lunar.ts";
import { parseIsoDate } from "./calendar.ts";
import { dayQuality, dayQualityUrl, hourRange } from "./dayQuality.ts";

const vi = JSON.parse(readFileSync(new URL("../i18n/vi.json", import.meta.url), "utf8"));
const { extra } = JSON.parse(readFileSync(new URL("../../app.json", import.meta.url), "utf8")).expo;
const branchName = (index: number) => vi["names.branches"][index];
const officerOn = (day: number, month: number, year: number) => vi["names.officers"][dayQuality({ day, month, year }).dayOfficer];

const OFFICERS_BY_REAL_SOLAR_TERM: Record<string, string> = { "2026-03-05": "Bế", "2026-08-07": "Chấp", "2026-11-07": "Khai" };

test("matches 24 days published on lichngaytot.com, except officers on days when the solar month changes", () => {
  const published: [string, string, string, string, string][] = [
    ["2026-02-03", "Mậu Thân", "Nguy", "Dần", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-02-04", "Kỷ Dậu", "Nguy", "Mão", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-02-17", "Nhâm Tuất", "Thành", "Tuất/Thân/Thìn/Dần", "Dần Thìn Tỵ Thân Dậu Hợi"],
    ["2026-03-05", "Mậu Dần", "Kiến", "Thân", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-03-06", "Kỷ Mão", "Kiến", "Dậu", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-04-04", "Mậu Thân", "Chấp", "Dần", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-04-05", "Kỷ Dậu", "Chấp", "Mão", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-04-30", "Giáp Tuất", "Phá", "Tuất/Thìn", "Dần Thìn Tỵ Thân Dậu Hợi"],
    ["2026-05-15", "Kỷ Sửu", "Thành", "Mùi", "Dần Mão Tỵ Thân Tuất Hợi"],
    ["2026-06-21", "Bính Dần", "Thành", "Tuất/Thân/Thìn", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-07-10", "Ất Dậu", "Mãn", "Mùi/Sửu/Mão", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-08-06", "Nhâm Tý", "Chấp", "Thìn/Tuất/Ngọ", "Tý Sửu Mão Ngọ Thân Dậu"],
    ["2026-08-07", "Quý Sửu", "Phá", "Mùi/Tỵ/Hợi", "Dần Mão Tỵ Thân Tuất Hợi"],
    ["2026-09-02", "Kỷ Mão", "Nguy", "Dậu", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-09-25", "Nhâm Dần", "Chấp", "Thân/Dần", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-10-20", "Đinh Mão", "Chấp", "Dậu/Tỵ/Hợi", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-11-06", "Giáp Thân", "Khai", "Ngọ/Dần/Tý", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-11-07", "Ất Dậu", "Bế", "Mùi/Sửu/Mão", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-12-06", "Giáp Dần", "Bình", "Thân/Ngọ/Tý", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-12-07", "Ất Mão", "Bình", "Dậu/Mùi/Sửu", "Tý Dần Mão Ngọ Mùi Dậu"],
    ["2026-12-24", "Nhâm Thân", "Thành", "Thân/Dần", "Tý Sửu Thìn Tỵ Mùi Tuất"],
    ["2026-12-29", "Đinh Sửu", "Trừ", "Mùi", "Dần Mão Tỵ Thân Tuất Hợi"],
    ["2027-01-01", "Canh Thìn", "Định", "Tuất/Thìn", "Dần Thìn Tỵ Thân Dậu Hợi"],
    ["2027-02-06", "Bính Thìn", "Mãn", "Thìn/Tuất/Ngọ/Tý", "Dần Thìn Tỵ Thân Dậu Hợi"],
  ];
  assert.equal(published.length, 24);
  for (const [iso, canChi, officer, conflicts, hours] of published) {
    const date = parseIsoDate(iso);
    assert.ok(date);
    const quality = dayQuality(date);
    assert.equal(`${vi["names.stems"][quality.dayCanChi.stem]} ${branchName(quality.dayCanChi.branch)}`, canChi, iso);
    assert.equal(vi["names.officers"][quality.dayOfficer], OFFICERS_BY_REAL_SOLAR_TERM[iso] ?? officer, iso);
    assert.ok(conflicts.split("/").includes(branchName(quality.conflictingBranch)), iso);
    assert.equal(quality.auspiciousHours.map(branchName).join(" "), hours, iso);
    if (iso in OFFICERS_BY_REAL_SOLAR_TERM) assert.ok(quality.isMonthBoundary, iso);
  }
});

test("matches the sample day in the spec", () => {
  const quality = dayQuality({ day: 29, month: 12, year: 2026 });
  assert.equal(vi["names.officers"][quality.dayOfficer], "Trừ");
  assert.equal(branchName(quality.conflictingBranch), "Mùi");
  assert.deepEqual(quality.auspiciousHours.map(branchName), ["Dần", "Mão", "Tỵ", "Thân", "Tuất", "Hợi"]);
});

test("changes the officer month with the solar term, not with the lunar month", () => {
  assert.deepEqual([officerOn(3, 2, 2026), officerOn(4, 2, 2026), officerOn(5, 2, 2026)], ["Nguy", "Nguy", "Thành"]);
  assert.deepEqual([officerOn(16, 2, 2026), officerOn(17, 2, 2026), officerOn(18, 2, 2026)], ["Nguy", "Thành", "Thu"]);
});

test("repeats the officer only on the first day of a solar month", () => {
  const start = toJulianDay({ day: 1, month: 1, year: 1900 });
  const end = toJulianDay({ day: 31, month: 12, year: 2100 });
  let previous = dayQuality(fromJulianDay(start - 1)).dayOfficer;
  for (let julianDay = start; julianDay <= end; julianDay += 1) {
    const { dayOfficer, isMonthBoundary } = dayQuality(fromJulianDay(julianDay));
    assert.equal(dayOfficer, isMonthBoundary ? previous : (previous + 1) % 12);
    previous = dayOfficer;
  }
});

test("names the clock hours of each branch", () => {
  assert.deepEqual([hourRange(0), hourRange(2), hourRange(11)], [{ start: 23, end: 1 }, { start: 3, end: 5 }, { start: 21, end: 23 }]);
});

test("links to the page of the chosen day", () => {
  assert.equal(dayQualityUrl(extra.dayQualityUrl, { day: 5, month: 2, year: 2027 }), "https://lichngaytot.com/xem-ngay-tot-xau-05-02-2027");
});
