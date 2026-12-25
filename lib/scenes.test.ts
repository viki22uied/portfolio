// Run: node --experimental-strip-types --test lib/scenes.test.ts
import assert from "node:assert/strict";
import test from "node:test";
// @ts-ignore -- node needs the extension, tsc does not allow it
import { callPrice } from "./pricing.ts";
// @ts-ignore -- as above
import { QUERY, VECTORS, nearest, scoredPages, vectorSpace } from "./pages.ts";

test("the price surface matches the textbook Black-Scholes value", () => {
  assert.ok(Math.abs(callPrice(100, 100, 1, 0.05, 0.2) - 10.4506) < 1e-3);
});

test("the dots overlap as much as a 0.75 AUC model leaves them", () => {
  const ranked = scoredPages(30000).sort((a: { score: number }, b: { score: number }) => a.score - b.score);
  let below = 0, wins = 0;
  for (const page of ranked) if (page.lost) wins += below; else below++;
  assert.ok(Math.abs(wins / (below * (ranked.length - below)) - 0.75) < 0.01);
});

test("the vector search returns the closest points, nearest first", () => {
  const at = vectorSpace(), found = nearest(at, QUERY, 18);
  const far = (i: number) => Math.hypot(...QUERY.map((q, k) => at[i * 3 + k] - q));
  assert.ok(found.every((id, i) => !i || far(id) >= far(found[i - 1])));
  let closer = 0;
  for (let i = 0; i < VECTORS; i++) if (far(i) < far(found[17])) closer++;
  assert.equal(closer, 17);
});
