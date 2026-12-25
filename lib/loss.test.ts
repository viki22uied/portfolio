import assert from "node:assert/strict";
import test from "node:test";
// @ts-expect-error node strips types and needs the extension
import { descend, gradient, loss, rawLoss } from "./loss.ts";

test("gradient matches finite differences", () => {
  const h = 1e-5;
  for (const [x, y] of [[0.3, -1.1], [1.9, 0.4], [-2.2, 2.4]]) {
    const [gx, gy] = gradient(x, y);
    assert.ok(Math.abs(gx - (rawLoss(x + h, y) - rawLoss(x - h, y)) / (2 * h)) < 1e-6);
    assert.ok(Math.abs(gy - (rawLoss(x, y + h) - rawLoss(x, y - h)) / (2 * h)) < 1e-6);
  }
});

test("every run ends lower than it started, some in the global minimum and some in a local one", () => {
  const ends = new Set<boolean>();
  for (let x = -2.8; x <= 2.8; x += 0.7) for (let y = -2.8; y <= 2.8; y += 0.7) {
    const run = descend(x, y);
    assert.ok(run.loss <= loss(x, y) + 1e-9);
    ends.add(run.reachedGlobal);
  }
  assert.equal(ends.size, 2);
});
