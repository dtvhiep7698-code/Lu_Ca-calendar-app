import assert from "node:assert/strict";
import { test } from "node:test";
import { COLORS, DAY_COLORS, dayColor } from "./colors.ts";
import { addDays } from "./events.ts";

const luminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

test("keeps Sundays red and gives the other days of a week six different colors", () => {
  const monday = { day: 28, month: 12, year: 2026 };
  for (let week = 0; week < 60; week += 1) {
    const colors = Array.from({ length: 7 }, (_, day) => dayColor(addDays(monday, week * 7 + day)));
    assert.equal(colors[6], COLORS.sunday);
    assert.deepEqual(new Set(colors.slice(0, 6)), new Set(DAY_COLORS));
  }
});

test("keeps every day color readable on the paper", () => {
  for (const color of [...DAY_COLORS, COLORS.sunday]) assert.ok((luminance(COLORS.paper) + 0.05) / (luminance(color) + 0.05) >= 4.5, color);
});
