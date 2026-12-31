import assert from "node:assert/strict";
import { test } from "node:test";
import { textBoost } from "./textScale.ts";

test("large text reaches 150% but never goes past the system size or a limit", () => {
  assert.equal(textBoost(1), 1.5);
  assert.equal(textBoost(1.25) * 1.25, 1.5);
  assert.equal(textBoost(2), 1);
  assert.equal(textBoost(1, 1.15), 1.15);
  assert.equal(textBoost(1.3, 1.15), 1);
});
