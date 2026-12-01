import { test } from "node:test";
import assert from "node:assert/strict";
import { token, digest } from "../src/modules/people/policy";

test("activation tokens are distinct and stored as digests", () => {
  const a = token();
  const b = token();
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(a, b);
  assert.notEqual(digest(a), a);
  assert.equal(digest(a).length, 64);
  assert.equal(digest(a), digest(a));
});
