/** The hero's loss surface and the optimiser that runs on it. Both are real: the page draws what these return. */
export const EXTENT = 3; // the surface covers [-3, 3] on both axes

// [x, y, height, width]: negative heights are basins, positive ones are ridges.
const FEATURES = [
  [1.15, 0.35, -1.75, 0.75],
  [-1.35, 1.15, -1.05, 0.6],
  [-0.9, -1.55, -0.85, 0.55],
  [-0.15, 0.1, 0.75, 0.5],
  [1.5, -1.6, 0.8, 0.7],
  [-0.1, 2.3, 0.25, 0.5],
] as const;

export function rawLoss(x: number, y: number) {
  let f = 0.13 * (x * x + y * y);
  for (const [cx, cy, h, w] of FEATURES) f += h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w * w));
  return f;
}

export function gradient(x: number, y: number): [number, number] {
  let gx = 0.26 * x, gy = 0.26 * y;
  for (const [cx, cy, h, w] of FEATURES) {
    const e = (h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w * w))) / (w * w);
    gx -= e * (x - cx);
    gy -= e * (y - cy);
  }
  return [gx, gy];
}

// Lowest and highest point of the drawn surface, found once by scanning it.
const range = (() => {
  let min = Infinity, max = -Infinity, at: [number, number] = [0, 0];
  for (let i = 0; i <= 240; i++) for (let j = 0; j <= 240; j++) {
    const x = -EXTENT + (i / 240) * 2 * EXTENT, y = -EXTENT + (j / 240) * 2 * EXTENT;
    const f = rawLoss(x, y);
    if (f < min) { min = f; at = [x, y]; }
    max = Math.max(max, f);
  }
  return { min, max, at };
})();

export const GLOBAL_MIN = range.at;
/** Loss above the global minimum, so the best possible run ends at 0. */
export const loss = (x: number, y: number) => Math.max(0, rawLoss(x, y) - range.min);
/** The same loss scaled to 0..1 for height and colour. */
export const level = (x: number, y: number) => Math.min(1, Math.max(0, loss(x, y) / (range.max - range.min)));

export type Run = { path: [number, number][]; loss: number; reachedGlobal: boolean };

/** Gradient descent with momentum from one starting point until the gradient is flat. */
export function descend(x: number, y: number, rate = 0.035, momentum = 0.8, maxSteps = 140): Run {
  const path: [number, number][] = [[x, y]];
  let vx = 0, vy = 0;
  for (let i = 0; i < maxSteps; i++) {
    const [gx, gy] = gradient(x, y);
    if (Math.hypot(gx, gy) < 0.01 && Math.hypot(vx, vy) < 0.002) break;
    vx = momentum * vx - rate * gx;
    vy = momentum * vy - rate * gy;
    x = Math.min(EXTENT, Math.max(-EXTENT, x + vx));
    y = Math.min(EXTENT, Math.max(-EXTENT, y + vy));
    path.push([x, y]);
  }
  return { path, loss: loss(x, y), reachedGlobal: Math.hypot(x - GLOBAL_MIN[0], y - GLOBAL_MIN[1]) < 0.15 };
}
