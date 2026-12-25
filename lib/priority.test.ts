// Run: node --experimental-strip-types --test lib/priority.test.ts
import assert from "node:assert/strict";
import test from "node:test";
// @ts-ignore -- node needs the extension, tsc does not allow it
import { classify, decide, urgency } from "./priority.ts";

// Output of the Python classifier: text, priority, confidence, [HIGH, LOW, MEDIUM] probabilities.
const PYTHON: [string, string, number, number[]][] = [
 [
  "production is down",
  "HIGH",
  0.95,
  [ 0.48448, 0.275122, 0.240398 ]
 ],
 [
  "can you look at my pull request this week",
  "MEDIUM",
  0.495633,
  [ 0.259269, 0.245098, 0.495633 ]
 ],
 [
  "anyone up for coffee",
  "MEDIUM",
  0.38979,
  [ 0.270647, 0.38979, 0.339563 ]
 ],
 [
  "the login page returns 500 for all users",
  "MEDIUM",
  0.389955,
  [ 0.389955, 0.311539, 0.298506 ]
 ],
 [
  "lunch at 1?",
  "LOW",
  0.9,
  [ 0.254811, 0.449944, 0.295245 ]
 ],
 [
  "ticket assigned to you",
  "MEDIUM",
  0.502604,
  [ 0.275787, 0.221608, 0.502604 ]
 ],
 [
  "customers cannot pay",
  "MEDIUM",
  0.348792,
  [ 0.329588, 0.348792, 0.32162 ]
 ],
 [
  "design review moved to Friday",
  "MEDIUM",
  0.437692,
  [ 0.272145, 0.290163, 0.437692 ]
 ],
 [
  "",
  "MEDIUM",
  0.348792,
  [ 0.329588, 0.348792, 0.32162 ]
 ],
 [
  "hello",
  "MEDIUM",
  0.348792,
  [ 0.329588, 0.348792, 0.32162 ]
 ],
 [
  "jenkins failed on main branch",
  "MEDIUM",
  0.522107,
  [ 0.253211, 0.224682, 0.522107 ]
 ],
 [
  " github actions failing on release branch please check",
  "MEDIUM",
  0.430492,
  [ 0.322378, 0.24713, 0.430492 ]
 ],
 [
  "Happy hour optional",
  "LOW",
  0.9,
  [ 0.281438, 0.444872, 0.27369 ]
 ],
 [
  "server latency is climbing",
  "MEDIUM",
  0.470599,
  [ 0.470599, 0.287308, 0.242093 ]
 ]
];

test("matches the Python classifier", () => {
  for (const [text, priority, confidence, [high, low, medium]] of PYTHON) {
    const v = classify(text);
    assert.equal(v.priority, priority, text);
    for (const [ours, theirs] of [[v.confidence, confidence], [v.proba.HIGH, high], [v.proba.LOW, low], [v.proba.MEDIUM, medium]])
      assert.ok(Math.abs(ours - theirs) < 1e-5, `${text}: ${ours} vs ${theirs}`);
  }
});

test("routes like the project's own decide() tests", () => {
  const deep = 0.88, idle = 0.1;
  assert.equal(decide(urgency({ priority: "HIGH", confidence: 0.95 }), deep), "DELIVER");
  assert.equal(decide(urgency({ priority: "MEDIUM", confidence: 0.7 }), deep), "HOLD");
  assert.equal(decide(urgency({ priority: "LOW", confidence: 0.9 }), deep), "BATCH");
  assert.equal(decide(urgency({ priority: "MEDIUM", confidence: 0.7 }), idle), "DELIVER");
});
