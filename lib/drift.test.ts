// Run: node --experimental-strip-types --test lib/drift.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-ignore -- node needs the extension, tsc does not allow it
import { checkFeature, normalSample } from "./drift.ts";

const ref = normalSample(500, 7);
const live = normalSample(500, 21);
const at = (shift: number) => checkFeature(ref, live.map((v) => v + shift));

test("same distribution is not drift", () => assert.equal(at(0).drifted, false));
test("identical data scores zero", () => {
  const r = checkFeature(ref, ref);
  assert.equal(r.psi, 0);
  assert.equal(r.pValue, 1);
});
test("a small shift is significant but not large, so no alert", () => {
  const r = at(0.15);
  assert.ok(r.significant && !r.large && !r.drifted, JSON.stringify(r));
});
test("a big shift is drift", () => assert.equal(at(1).drifted, true));
test("PSI rises with the shift", () => assert.ok(at(1.5).psi > at(1).psi && at(1).psi > at(0.5).psi));
