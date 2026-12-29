export const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** Smooth 0..1 as x goes from a to b. */
export const ramp = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How visible the words of a section are, from where its top and bottom are on the screen. */
export const words = (top: number, bottom: number, height: number) => ramp(clamp(1 - top / height), 0.5, 0.95) * (1 - ramp(clamp(1 - bottom / height), 0.04, 0.5));
