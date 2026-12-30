import assert from "node:assert/strict";
import { test } from "node:test";
import type { LunarEvent } from "./events.ts";
import { parseSharedEvents, planImport, serializeEvents } from "./share.ts";

const event: LunarEvent = {
  id: "0123456789abcdef0123456789abcdef",
  kind: "memorial",
  title: "Giỗ ông nội",
  personName: "Nguyễn Văn A",
  relationship: "Ông nội",
  lunarDay: 15,
  lunarMonth: 3,
  originalSolarDate: "1990-04-10",
  recurrence: "yearly",
  startDate: null,
  endDate: null,
  leapRule: "regular",
  reminderOffsets: [7, 0],
  reminderTime: "08:00",
  note: null,
  updatedAt: "2026-12-30T00:00:00.000Z",
};
const otherId = "f".repeat(32);
const file = (...events: unknown[]) => JSON.stringify({ format: "luca-events", version: 1, events });

test("shared events come back unchanged, without unknown fields", () => {
  const daily: LunarEvent = { ...event, id: otherId, recurrence: "daily", lunarMonth: null, startDate: "2026-01-01", endDate: "2026-02-18" };
  assert.deepEqual(parseSharedEvents(serializeEvents([event, daily])), [event, daily]);
  assert.deepEqual(parseSharedEvents(file({ ...event, extra: 1 })), [event]);
});

test("a file with any broken event is refused as a whole", () => {
  for (const text of ["", "not json", "null", "[]", "{}", file(), JSON.stringify({ format: "luca-events", version: 2, events: [event] })]) assert.equal(parseSharedEvents(text), null, text);
  const broken: Record<string, unknown>[] = [
    { id: "new" }, { id: 5 }, { kind: "holiday" }, { title: " " }, { personName: 1 }, { note: undefined }, { lunarDay: 31 }, { lunarDay: 1.5 }, { lunarMonth: 13 }, { lunarMonth: null },
    { originalSolarDate: "1990-02-30" }, { recurrence: "weekly" }, { leapRule: "x" }, { reminderOffsets: [1, 1] }, { reminderOffsets: [-1] }, { reminderOffsets: "7" }, { reminderTime: "24:00" },
    { updatedAt: "yesterday" }, { updatedAt: "2026-12-30" }, { recurrence: "daily" }, { recurrence: "daily", startDate: "2026-02-01", endDate: "2026-01-01" },
  ];
  for (const change of broken) assert.equal(parseSharedEvents(file({ ...event, id: otherId }, { ...event, ...change })), null, JSON.stringify(change));
  assert.equal(parseSharedEvents(file(event, null)), null);
  assert.equal(parseSharedEvents(file(event, event)), null);
});

test("the newer copy of an event wins", () => {
  const status = (updatedAt: string) => planImport([{ ...event, updatedAt }], [event])[0].status;
  assert.equal(status("2026-12-31T00:00:00.000Z"), "update");
  assert.equal(status("2026-12-29T00:00:00.000Z"), "keep");
  assert.equal(status(event.updatedAt), "keep");
  assert.equal(planImport([event], [])[0].status, "new");
});
