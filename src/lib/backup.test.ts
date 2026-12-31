import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBackup, planRestore, serializeBackup, type Backup } from "./backup.ts";
import type { LunarEvent } from "./events.ts";

const event: LunarEvent = {
  id: "0123456789abcdef0123456789abcdef",
  kind: "memorial",
  title: "Giỗ ông nội",
  personName: null,
  relationship: null,
  lunarDay: 15,
  lunarMonth: 3,
  originalSolarDate: null,
  recurrence: "yearly",
  startDate: null,
  endDate: null,
  leapRule: "regular",
  reminderOffsets: [7, 0],
  reminderTime: "08:00",
  note: null,
  updatedAt: "2026-12-30T00:00:00.000Z",
};
const backup: Backup = { events: [event], notes: { "2026-12-30": "Mua hoa\n\"cúc\"" }, disabledHolidays: ["vuLan"] };
const empty: Backup = { events: [], notes: {}, disabledHolidays: [] };
const change = (part: object) => JSON.stringify({ ...JSON.parse(serializeBackup(backup)), ...part });

test("a backup comes back unchanged", () => {
  assert.deepEqual(parseBackup(serializeBackup(backup)), backup);
  assert.deepEqual(parseBackup(serializeBackup(empty)), empty);
  assert.deepEqual(parseBackup(change({ disabledHolidays: ["vuLan", "unknown"] })), backup);
});

test("a broken or foreign file is refused as a whole", () => {
  for (const text of ["", "null", "[]", change({ format: "luca-events" }), change({ version: 2 })]) assert.equal(parseBackup(text), null, text);
  for (const part of [{ events: undefined }, { events: [{ ...event, lunarDay: 31 }] }, { events: [event, event] }, { notes: undefined }, { notes: { "2026-02-30": "x" } }, { notes: { "2026-12-30": 5 } }, { notes: ["x"] }, { disabledHolidays: "vuLan" }]) {
    assert.equal(parseBackup(change(part)), null, JSON.stringify(part));
  }
});

test("restoring on a new phone brings everything back", () => {
  assert.deepEqual(planRestore(backup, empty), { added: [event], updated: [], notes: backup.notes, keptNotes: 0, disabledHolidays: ["vuLan"] });
});

test("restoring never replaces newer events or notes on the phone", () => {
  const nothing = { added: [], updated: [], notes: {}, keptNotes: 0, disabledHolidays: [] };
  assert.deepEqual(planRestore(backup, backup), nothing);
  const edited = { ...backup, events: [{ ...event, updatedAt: "2026-12-31T00:00:00.000Z" }], notes: { "2026-12-30": "Khác" } };
  assert.deepEqual(planRestore(backup, edited), { ...nothing, keptNotes: 1 });
  assert.deepEqual(planRestore(edited, backup).updated, edited.events);
});
