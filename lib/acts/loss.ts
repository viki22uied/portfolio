import * as THREE from "three";
import { EXTENT, descend, level, loss, type Run } from "@/lib/loss";
import { type Act, INFERNO, ramp, stage } from "@/lib/acts/kit";

export type RunState = { step: number; loss: number; done: boolean; reachedGlobal: boolean };

const SURFACE = 22, HEIGHT = 6;
const RUNS = 5; // kept on the surface at once
const MAX_STEPS = 141;
// The last one reaches the global minimum; the first two do not.
const STARTS: [number, number][] = [[-2.5, 2.35], [-2.55, -2.3], [2.6, 2.3]];
const STEPS_PER_SECOND = 32;

/**
 * The hero: gradient descent on a loss surface of blocks. The block material and click pulse are adapted from
 * "Meteor Grid Background" by clevision (https://21st.dev/@clevision/components/meteor-grid-background).
 */
export function lossSurface(side: number, onRun: (state: RunState) => void): Act {
  const scene = stage(30, 54);
  const uniforms = { uPulse: { value: new THREE.Vector4() }, uGone: { value: 0 } };
  const cell = SURFACE / side;
  const place = new Float32Array(side * side * 4);
  for (let i = 0; i < side * side; i++) {
    const c = i % side, r = side - 1 - Math.floor(i / side); // nearest row first, so hidden pixels are skipped
    const u = ((c + 0.5) / side) * 2 - 1, v = ((r + 0.5) / side) * 2 - 1;
    place.set([u * SURFACE / 2, v * SURFACE / 2, level(u * EXTENT, v * EXTENT), ((i * 0.618034) % 1)], i * 4);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  const box = new THREE.BoxGeometry(1, 1, 1);
  geometry.index = box.index;
  geometry.setAttribute("position", box.attributes.position);
  geometry.setAttribute("normal", box.attributes.normal);
  geometry.setAttribute("aPlace", new THREE.InstancedBufferAttribute(place, 4));
  geometry.instanceCount = side * side;
  // Every block is on its own spring and pulls on its four neighbours, so the mouse lifts some and the rest ripple.
  const lift = new Float32Array(side * side), speed = new Float32Array(side * side);
  const lifts = new THREE.InstancedBufferAttribute(lift, 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aLift", lifts);
  const ripple = (dt: number, at?: { x: number; z: number }) => {
    const h = Math.min(dt, 1 / 50), damp = Math.exp(-h * 1.9);
    for (let i = 0; i < lift.length; i++) {
      const c = i % side, r = i - c, x = lift[i];
      const around = lift[c ? i - 1 : i] + lift[c < side - 1 ? i + 1 : i] + lift[r ? i - side : i] + lift[i + side < lift.length ? i + side : i] - 4 * x;
      let pull = 0;
      if (at) { const dx = place[i * 4] - at.x, dz = place[i * 4 + 1] - at.z; pull = Math.exp(-(dx * dx + dz * dz) / 2.2) * 150; }
      speed[i] = (speed[i] + (around * 620 - x * 26 + pull) * h) * damp;
    }
    for (let i = 0; i < lift.length; i++) lift[i] += speed[i] * h;
    lifts.needsUpdate = true;
  };
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aPlace; attribute float aLift; uniform vec4 uPulse; uniform float uGone;\nvarying float vValue; varying float vLocalY; varying float vPulse; varying vec3 vObjNormal;")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal; vObjNormal = normal;")
      .replace("#include <begin_vertex>", `
        float ring = length(aPlace.xy - uPulse.xy) - uPulse.z * 13.0;
        vPulse = exp(-ring * ring) * uPulse.w + clamp(aLift * 0.16, 0.0, 0.5);
        vLocalY = position.y + 0.5; vValue = aPlace.z;
        float fall = smoothstep(aPlace.w * 0.5, aPlace.w * 0.5 + 0.5, uGone);
        float tall = (0.25 + aPlace.z * ${HEIGHT.toFixed(1)}) * (1.0 + exp(-ring * ring) * uPulse.w * 0.16) * (1.0 - fall);
        tall = max(0.02, tall + aLift * (1.0 - fall));
        vec3 transformed = vec3(aPlace.x + position.x * ${(cell * 0.985).toFixed(5)}, vLocalY * tall - fall * 5.0, aPlace.y + position.z * ${(cell * 0.985).toFixed(5)});`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vValue; varying float vLocalY; varying float vPulse; varying vec3 vObjNormal;\n${INFERNO}`)
      .replace("#include <color_fragment>", "diffuseColor.rgb = heat(0.06 + vValue * 0.9);")
      .replace("#include <emissivemap_fragment>", `
        float top = step(0.5, vObjNormal.y);
        // A block's side runs down the colormap to its foot, so a tall block reads as its own scale.
        vec3 own = heat(0.05 + vValue * mix(pow(vLocalY, 5.0), 1.0, top) * 0.9);
        diffuseColor.rgb = mix(own, diffuseColor.rgb, top);
        totalEmissiveRadiance += own * mix(0.22, 0.34, top) * (0.35 + vValue);
        totalEmissiveRadiance += heat(0.86) * vPulse * (0.12 + top * 0.5);`);
  };
  const blocks = new THREE.Mesh(geometry, material);
  blocks.frustumCulled = false;
  scene.add(blocks);

  // One bead per optimiser step.
  const marks = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#fcffe0", toneMapped: false }), RUNS * MAX_STEPS);
  marks.frustumCulled = false;
  scene.add(marks);
  const runs: (Run & { started: number })[] = [];
  const dummy = new THREE.Object3D(), hit = new THREE.Vector3();
  const world = (x: number, y: number) => {
    const cellOf = (v: number) => Math.min(side - 1, Math.max(0, Math.floor((v / EXTENT + 1) / 2 * side)));
    const up = lift[(side - 1 - cellOf(y)) * side + cellOf(x)]; // runs ride on the blocks
    return [(x / EXTENT) * SURFACE / 2, 0.25 + level(x, y) * HEIGHT + 0.18 + up, (y / EXTENT) * SURFACE / 2] as const;
  };
  /** First point under the surface along a ray, in surface units. */
  const strike = (ray: THREE.Ray, step: number) => {
    for (let d = 5; d < 60; d += step) {
      ray.at(d, hit);
      const x = (hit.x / (SURFACE / 2)) * EXTENT, y = (hit.z / (SURFACE / 2)) * EXTENT;
      if (Math.abs(x) <= EXTENT && Math.abs(y) <= EXTENT && hit.y <= 0.25 + level(x, y) * HEIGHT) return [x, y] as const;
    }
  };
  let clock = 0, reported = -1;
  const drop = (x: number, y: number, delay = 0) => {
    runs.push({ ...descend(x, y), started: clock + delay });
    if (runs.length > RUNS) runs.shift();
    if (delay) return;
    const [wx, , wz] = world(x, y);
    uniforms.uPulse.value.set(wx, wz, 0, 1);
  };
  STARTS.forEach(([x, y], i) => drop(x, y, 0.6 + i * 0.7));

  return {
    scene, rest: 0,
    shot: { pos: [-4, 10.2, 26.5], at: [0, 1.4, 0], shift: 0.05, down: 0.18, span: 13, phoneDown: 0.2 },
    update({ leave, time, dt, still, ray }) {
      clock = time;
      if (!still && leave < 1) ripple(dt, ray && strike(ray, 0.2) ? hit : undefined);
      uniforms.uGone.value = still ? 0 : ramp(leave, 0.12, 0.95);
      const pulse = uniforms.uPulse.value;
      if (pulse.w > 0) { pulse.z += dt; pulse.w = still ? 0 : Math.max(0, 1 - pulse.z / 1.6); }
      const show = 1 - ramp(leave, 0.05, 0.3);
      marks.visible = show > 0;
      const stepOf = (run: { path: unknown[]; started: number }) => still ? run.path.length - 1 : Math.min(run.path.length - 1, Math.floor((time - run.started) * STEPS_PER_SECOND));
      let n = 0;
      for (const run of runs) {
        const step = stepOf(run);
        for (let s = 0; s <= step; s++) {
          dummy.position.set(...world(...run.path[s]));
          dummy.scale.setScalar((s === step ? 0.27 : 0.085) * show);
          dummy.updateMatrix();
          marks.setMatrixAt(n++, dummy.matrix);
        }
      }
      marks.count = n;
      marks.instanceMatrix.needsUpdate = true;
      // Tell the page about the newest run that has begun, only when its step changes.
      const run = runs.findLast((r) => still || time >= r.started);
      if (!run) return;
      const step = stepOf(run), stamp = run.started * 1000 + step;
      if (stamp === reported) return;
      reported = stamp;
      onRun({ step, loss: loss(...run.path[step]), done: step === run.path.length - 1, reachedGlobal: run.reachedGlobal });
    },
    on: { drop: () => drop((Math.random() - 0.5) * 5.6, (Math.random() - 0.5) * 5.6) },
    click(ray) {
      const at = strike(ray, 0.08);
      if (!at) return false;
      drop(...at);
      return true;
    },
  };
}
