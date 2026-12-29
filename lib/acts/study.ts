import * as THREE from "three";
import { seeded } from "@/lib/pages";
import { type Act, chase, dots, heat, ramp, stage } from "@/lib/acts/kit";

/** About: a stream of work goes through three checks. What fails a check drops out; what is left comes out narrow and bright. */
export function checks(): Act {
  const scene = stage(24, 50);
  const N = 9000, GATES = [-6, 0, 6], NAMES = ["Held-out clients", "Reference engines", "Leakage checks"];
  const { next, normal } = seeded(41);
  const seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) seed.set([next(), normal(), normal(), next()], i * 4);
  const uniforms = { uClock: { value: 0 }, uEnter: { value: 0 } };
  scene.add(dots(N, { aSeed: [seed, 4] }, uniforms, `
    float x = (fract(aSeed.x + uClock * (0.022 + fract(aSeed.w * 7.0) * 0.012)) - 0.5) * 34.0;
    float passed = smoothstep(-6.6, -5.4, x) + smoothstep(-0.6, 0.6, x) + smoothstep(5.4, 6.6, x);
    float gate = aSeed.w < 0.16 ? -6.0 : aSeed.w < 0.3 ? 0.0 : aSeed.w < 0.42 ? 6.0 : 99.0; // which check this one fails
    float down = max(0.0, x - gate), wide = mix(1.05, 0.26, passed / 3.0) * (1.0 + (1.0 - uEnter) * 2.0);
    at = vec3(x - down * 0.55, aSeed.y * wide + 0.25 * sin(x * 0.5 + uClock * 0.4) - down * down * 0.42, aSeed.z * wide);
    size = 0.05 + 0.03 * aSeed.w;
    vec3 good = heat(0.24 + passed * 0.18), bad = heat(0.56);
    tint = vec4(mix(good * (0.7 + passed * 0.22), bad, step(0.01, down)), smoothstep(17.0, 13.0, abs(x)) * (1.0 - smoothstep(1.6, 4.6, down)) * uEnter);`));
  const rings = GATES.map((x, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5 - i * 0.45, 0.045, 12, 120).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: heat(0.55 + i * 0.12), emissive: heat(0.55 + i * 0.12), emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.3 }));
    ring.position.x = x;
    scene.add(ring);
    return ring;
  });
  const shown = [0, 0, 0], at = GATES.map((x) => new THREE.Vector3(x, 0, 0)); // on phones the names stand at two heights
  return {
    scene, rest: 0.8,
    shot: { pos: [-7, 3, 21], at: [0, 0, 0], shift: 0, down: 0.24, span: 17, phoneDown: 0.27 },
    update({ p, enter, time, still, tall }) {
      at.forEach((v, i) => { v.y = (tall ? 3.4 + (i % 2) * 1.6 : 3.1) - i * 0.45; });
      uniforms.uClock.value = still ? 6 : time; uniforms.uEnter.value = enter;
      rings.forEach((ring, i) => {
        shown[i] = ramp(p, 0.2 + i * 0.12, 0.34 + i * 0.12);
        ring.scale.setScalar(Math.max(0.001, shown[i]));
        ring.rotation.x = (still ? 0 : time * 0.2) + i;
      });
    },
    labels: NAMES.map((text, i) => ({ text, at: at[i], show: () => shown[i] })),
  };
}

/** Education: a Galton board. Each ball turns left or right at every pin, and together they always make the same curve. */
export function galton(): Act {
  const scene = stage(24, 50);
  const N = 2600, ROWS = 12, GAP = 0.62, TOP = 4.5, STEP = 0.4, FLOOR = -4.8;
  const { next } = seeded(23);
  const path = new Float32Array(N * 4), rest = new Float32Array(N * 3), filled = new Array(ROWS + 1).fill(0);
  for (let i = 0; i < N; i++) {
    const bits = Math.floor(next() * 2 ** ROWS), bin = bits.toString(2).split("1").length - 1, k = filled[bin]++;
    path.set([i / N, bits, next(), bin], i * 4);
    rest.set([(bin - ROWS / 2) * GAP + ((k % 5) - 2) * 0.105, FLOOR + Math.floor(k / 15) * 0.092, (Math.floor(k / 5) % 3 - 1) * 0.13], i * 3);
  }
  const uniforms = { uFill: { value: 0 }, uClock: { value: 0 } };
  const world = new THREE.Group();
  const balls = dots(N, { aPath: [path, 4], aRest: [rest, 3] }, uniforms, `
    float q = (uFill * 1.3 - aPath.x) / 0.3, r = clamp(q * 1.25, 0.0, 1.0) * ${ROWS}.0, x = 0.0, side = 0.0;
    for (int i = 0; i < ${ROWS}; i++) {
      side = mod(floor(aPath.y / exp2(float(i))), 2.0) - 0.5;
      x += side * ${GAP} * smoothstep(0.0, 1.0, clamp(r - float(i), 0.0, 1.0));
    }
    float hop = abs(sin(r * 3.14159)) * 0.12 * step(0.01, r) * step(r, ${ROWS}.0 - 0.01), land = smoothstep(0.8, 1.0, q);
    vec3 fall = vec3(x, ${TOP.toFixed(2)} - r * ${STEP} + hop, (aPath.z - 0.5) * 0.2);
    vec3 wait = vec3((aPath.z - 0.5) * 1.6, ${(TOP + 0.45).toFixed(2)} + fract(aPath.z * 13.0) * 0.45, (fract(aPath.z * 7.0) - 0.5) * 0.5);
    at = q < 0.0 ? wait : mix(fall, aRest, land * land);
    size = 0.1;
    float near = 1.0 - abs(aPath.w - ${ROWS / 2}.0) / ${ROWS / 2}.0;
    tint = vec4(mix(vec3(0.62, 0.56, 0.5), heat(0.26 + near * 0.52), smoothstep(0.0, 1.0, q)), 1.0);`);
  world.add(balls);
  const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 14, 10), new THREE.MeshStandardMaterial({ color: "#d3cbc4", metalness: 0.8, roughness: 0.3 }), (ROWS * (ROWS + 1)) / 2);
  const m = new THREE.Matrix4();
  for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c <= r; c++) pins.setMatrixAt(i++, m.makeTranslation((c - r / 2) * GAP, TOP - r * STEP - 0.18, 0));
  world.add(pins);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 4.6, 0.5), new THREE.MeshStandardMaterial({ color: "#5d5359", metalness: 0.7, roughness: 0.4 }), ROWS + 2);
  for (let c = 0; c < ROWS + 2; c++) walls.setMatrixAt(c, m.makeTranslation((c - (ROWS + 1) / 2) * GAP, FLOOR + 2.2, 0));
  world.add(walls);
  scene.add(world);
  let fill = 0;
  return {
    scene, rest: 1,
    shot: { pos: [0, 1.5, 21], at: [0, 0.4, 0], shift: 0.21, down: 0.03, span: 11.5, phoneDown: 0.25 },
    update({ p, time, dt, still }) {
      fill = still ? 1 : chase(fill, ramp(p, 0.2, 0.72), dt, 3, false);
      uniforms.uFill.value = fill; uniforms.uClock.value = time;
      world.rotation.y = still ? -0.3 : -0.5 + p * 0.6 + Math.sin(time * 0.3) * 0.05;
    },
  };
}
