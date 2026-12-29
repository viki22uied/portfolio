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

/** Education: one ring for each year of the degree. They draw themselves in order, and the subjects land on the last one, the year I graduated. */
export function orbit(): Act {
  const scene = stage(24, 50);
  const YEARS = ["2022", "2023", "2024", "2025", "2026"], SUBJECTS = ["Applied statistics", "Data analytics", "Data mining", "Machine learning", "Neural networks"];
  const world = new THREE.Group(), BACK = -Math.PI / 2, TURN = Math.PI * 2, LAST = YEARS.length - 1;
  const spot = (r: number, a: number, into = new THREE.Vector3()) => into.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), new THREE.MeshStandardMaterial({ color: heat(0.8), emissive: heat(0.62), emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.3 }));
  world.add(core);

  const rings = YEARS.map((_, i) => {
    const r = 1.55 + i * 1.02, tone = heat(0.36 + i * 0.1).multiplyScalar(1 - i * 0.12); // under the glow limit, so the lines stay sharp
    const circle = new THREE.CatmullRomCurve3(Array.from({ length: 96 }, (_, k) => spot(r, BACK + (k / 96) * TURN)), true);
    const track = new THREE.Mesh(new THREE.TubeGeometry(circle, 256, 0.014, 6, true), new THREE.MeshBasicMaterial({ color: "#5b4d58" }));
    const line = new THREE.Mesh(new THREE.TubeGeometry(circle, 256, 0.05, 10, true), new THREE.MeshStandardMaterial({ color: tone, emissive: tone, emissiveIntensity: 0.5, roughness: 0.45 }));
    const mover = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ color: "#e9dfd4", emissive: tone, emissiveIntensity: 0.5, roughness: 0.3 }));
    world.add(track, line, mover);
    return { r, line, mover, count: line.geometry.index!.count, drawn: 0, name: spot(r, BACK) };
  });
  const outer = rings[LAST].r;
  const beads = SUBJECTS.map((_, i) => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 28), new THREE.MeshStandardMaterial({ color: heat(0.44 + i * 0.09), emissive: heat(0.44 + i * 0.09), emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.35 }));
    world.add(bead);
    return { bead, angle: ([212, 124, 76, 28, -22][i] * Math.PI) / 180, shown: 0, near: 0, at: new THREE.Vector3() };
  });
  world.rotation.x = 0.2;
  scene.add(world);

  const names = rings.map(() => new THREE.Vector3()), put = new THREE.Vector3();
  let now = 0, narrow = false;
  return {
    scene, rest: 1,
    shot: { pos: [0, 14.5, 18.5], at: [0, 0, 0], shift: 0.225, down: 0.02, span: 13.4, phoneDown: 0.26 },
    update({ p, time, dt, still, tall, ray }) {
      narrow = tall;
      const t = still ? 0 : time, sway = Math.sin(t * 0.3) * 0.09;
      world.rotation.z = Math.sin(t * 0.4) * 0.035;
      world.updateMatrixWorld();
      now = -1;
      rings.forEach((ring, i) => {
        ring.drawn = chase(ring.drawn, ramp(p, 0.14 + i * 0.045, 0.21 + i * 0.045), dt, 9, still);
        ring.line.geometry.setDrawRange(0, Math.round((ring.drawn * ring.count) / 60) * 60); // whole segments only
        ring.line.visible = ring.mover.visible = ring.drawn > 0.01;
        if (ring.drawn > 0.3) now = i;
        // The light draws the ring first, then keeps going round it.
        spot(ring.r, BACK + ring.drawn * TURN + (ring.drawn > 0.99 ? t * (0.42 - i * 0.05) : 0), ring.mover.position);
        if (i === LAST) ring.mover.scale.setScalar(Math.max(0.001, 1 - ramp(ring.drawn, 0.9, 1))); // makes room for the subjects
        world.localToWorld(names[i].copy(ring.name));
      });
      core.scale.setScalar(1 + rings[LAST].drawn * 0.25 + Math.sin(t * 1.4) * 0.02);
      beads.forEach((b, i) => {
        b.shown = chase(b.shown, ramp(p, 0.36 + i * 0.02, 0.41 + i * 0.02), dt, 8, still);
        spot(outer, b.angle + sway, b.bead.position).setY((1 - b.shown) * 5);
        world.localToWorld(b.at.copy(b.bead.position));
        b.near = chase(b.near, ray && ray.distanceToPoint(b.at) < 0.9 ? 1 : 0, dt, 9, still);
        b.bead.scale.setScalar(Math.max(0.001, b.shown * (1 + b.near * 0.5)));
        b.at.add(put.set(0, (tall ? 1.25 : 0.85) + b.near * 0.2, 0));
      });
    },
    labels: [
      ...YEARS.map((text, i) => ({ text, at: names[i], show: () => (narrow && i !== now ? 0 : ramp(rings[i].drawn, 0.05, 0.4)) })),
      ...SUBJECTS.map((text, i) => ({ text, at: beads[i].at, show: () => ramp(beads[i].shown, 0.6, 1) })),
    ],
  };
}
