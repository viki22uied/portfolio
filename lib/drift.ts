/**
 * Port of check_feature() from github.com/viki22uied/silent (drift_detector.py):
 * drifted = KS p-value below alpha AND (PSI > 0.2 OR Jensen-Shannon distance > 0.15).
 */
export const ALPHA = 0.05;
export const PSI_LIMIT = 0.2;
export const JS_LIMIT = 0.15;

/** Seeded standard-normal sample, so every visitor sees the same data. */
export function normalSample(n: number, seed: number): number[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()));
}

/** Counts per bin; edges are the inner cut points, outer bins are open. */
export function histogram(values: number[], edges: number[]): number[] {
  const counts = new Array(edges.length + 1).fill(0);
  for (const v of values) {
    let i = 0;
    while (i < edges.length && v >= edges[i]) i++;
    counts[i]++;
  }
  return counts;
}

function ks(a: number[], b: number[]) {
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  let i = 0, j = 0, d = 0;
  while (i < x.length && j < y.length) {
    const v = Math.min(x[i], y[j]);
    while (i < x.length && x[i] <= v) i++;
    while (j < y.length && y[j] <= v) j++;
    d = Math.max(d, Math.abs(i / x.length - j / y.length));
  }
  // Asymptotic Kolmogorov p-value; close to scipy's exact one at n = 500.
  const lambda = d * Math.sqrt((x.length * y.length) / (x.length + y.length));
  if (lambda < 0.3) return { d, p: 1 };
  let p = 0;
  for (let k = 1; k <= 100; k++) p += 2 * (k % 2 ? 1 : -1) * Math.exp(-2 * k * k * lambda * lambda);
  return { d, p: Math.min(1, Math.max(0, p)) };
}

export function checkFeature(reference: number[], current: number[], bins = 10) {
  const sorted = [...reference].sort((p, q) => p - q);
  const edges = Array.from({ length: bins - 1 }, (_, i) => sorted[Math.floor(((i + 1) * sorted.length) / bins)]);
  const share = (v: number[]) => histogram(v, edges).map((c) => (c + 0.5) / (v.length + 0.5 * bins));
  const p = share(reference);
  const q = share(current);
  const psi = p.reduce((s, pi, i) => s + (q[i] - pi) * Math.log(q[i] / pi), 0);
  const js = Math.sqrt(
    Math.max(0, p.reduce((s, pi, i) => {
      const m = (pi + q[i]) / 2;
      return s + (pi * Math.log2(pi / m) + q[i] * Math.log2(q[i] / m)) / 2;
    }, 0)),
  );
  const { d, p: pValue } = ks(reference, current);
  const significant = pValue < ALPHA;
  const large = psi > PSI_LIMIT || js > JS_LIMIT;
  return { psi, js, d, pValue, significant, large, drifted: significant && large };
}

/** The rows behind the Drift Monitor section. */
export const DATA_ROWS = 500;
export const referenceSample = normalSample(DATA_ROWS, 7);
export const liveSample = normalSample(DATA_ROWS, 21);
