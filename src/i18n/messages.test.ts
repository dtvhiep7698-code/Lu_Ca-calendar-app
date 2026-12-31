import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type Messages = Record<string, string | string[]>;
const read = (name: string): Messages => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const vi = read("./vi.json");
const en = read("./en.json");
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();

test("both languages have the same texts, lists and placeholders", () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(vi).sort());
  for (const [key, value] of Object.entries(vi)) {
    const other = en[key];
    if (typeof value === "string" && typeof other === "string") assert.deepEqual(placeholders(other), placeholders(value), key);
    else assert.equal(other.length, value.length, key);
  }
  for (const text of [...Object.values(vi), ...Object.values(en)].flat()) assert.notEqual(text.trim(), "");
});
