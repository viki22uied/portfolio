/** Random numbers that are the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, normal };
}

/** Two normal classes this many standard deviations apart overlap to exactly 0.75 AUC, the project's result. */
const GAP = 0.9539;

/** Generated stand-ins for the scored pages: whether each lost traffic, and the score a 0.75 AUC model gives it. */
export function scoredPages(n: number) {
  const { normal } = seeded(11);
  return Array.from({ length: n }, (_, i) => {
    const lost = i % 2 === 1;
    return { lost, score: normal() + (lost ? GAP / 2 : -GAP / 2) };
  });
}

/** 50,000 generated points in clusters, and an exact nearest-neighbour search over them, as FAISS's flat index does. */
export const VECTORS = 50_000;
export const QUERY = [-0.4, 0.9, 3];

export function vectorSpace() {
  const { next, normal } = seeded(29);
  const at = new Float32Array(VECTORS * 3);
  const centres = [QUERY, ...Array.from({ length: 21 }, () => {
    const z = next() * 2 - 1, a = next() * 6.28318, r = 2.6 + next() * 2.6, k = Math.sqrt(1 - z * z);
    return [Math.cos(a) * k * r, z * r, Math.sin(a) * k * r];
  })];
  for (let i = 0; i < VECTORS; i++) {
    const c = centres[Math.floor(next() ** 1.2 * centres.length)], spread = i % 5 ? 0.62 : 1.9;
    for (let k = 0; k < 3; k++) at[i * 3 + k] = c[k] + normal() * spread;
  }
  return at;
}

export function nearest(at: Float32Array, q: number[], count: number) {
  const far = new Float32Array(at.length / 3);
  for (let i = 0; i < far.length; i++) far[i] = (at[i * 3] - q[0]) ** 2 + (at[i * 3 + 1] - q[1]) ** 2 + (at[i * 3 + 2] - q[2]) ** 2;
  return Array.from(far.keys()).sort((a, b) => far[a] - far[b]).slice(0, count);
}
