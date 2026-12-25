import * as THREE from "three";
import { BANDS, MOMENTS, SOUND, WORDS } from "@/lib/speech";
import { QUERY, VECTORS, nearest, vectorSpace } from "@/lib/pages";
import { type Act, BONE, chase, dots, drawn, heat, mix, ramp, stage } from "@/lib/acts/kit";

const LONG = 15, DEEP = 7.5, FOUND = 9;

/** LEARNING-AID: a real recording as a landscape of sound. Its words lift off, then the same dots become the vectors it searches. */
export function learningAid(): Act {
  const scene = stage();
  const sound = Uint8Array.from(atob(SOUND), (c) => c.charCodeAt(0));
  const loud = (x: number, y: number) => {
    const i = Math.min(MOMENTS - 2, Math.floor(x)), j = Math.min(BANDS - 2, Math.floor(y)), u = x - i, v = y - j;
    const s = (a: number, b: number) => sound[a * BANDS + b] / 255;
    return mix(mix(s(i, j), s(i + 1, j), u), mix(s(i, j + 1), s(i + 1, j + 1), u), v);
  };
  const cloud = vectorSpace(), found = nearest(cloud, QUERY, FOUND);
  const from = new Float32Array(VECTORS * 3), info = new Float32Array(VECTORS * 3);
  const COLS = 400, ROWS = VECTORS / COLS;
  for (let i = 0; i < VECTORS; i++) {
    const u = (i % COLS) / (COLS - 1), v = Math.floor(i / COLS) / (ROWS - 1), l = loud(u * (MOMENTS - 1), v * (BANDS - 1));
    from.set([(u - 0.5) * LONG, l * 2.7 - 1.7, (0.5 - v) * DEEP], i * 3);
    info.set([l, Math.hypot(cloud[i * 3] - QUERY[0], cloud[i * 3 + 1] - QUERY[1], cloud[i * 3 + 2] - QUERY[2]), (i * 0.618034) % 1], i * 3);
  }
  const uniforms = { uHeard: { value: 0 }, uFly: { value: 0 }, uFind: { value: 0 }, uClock: { value: 0 } };
  const points = dots(VECTORS, { aFrom: [from, 3], aTo: [cloud, 3], aInfo: [info, 3] }, uniforms, `
    float u = aFrom.x / ${LONG.toFixed(1)} + 0.5;
    float heard = smoothstep(0.0, 0.05, uHeard * 1.06 - u);
    float edge = exp(-pow((uHeard * 1.06 - u) * 38.0, 2.0)) * step(uHeard, 0.98);
    vec3 ground = aFrom; ground.y = mix(-1.7, aFrom.y, heard) + edge * aInfo.x * 0.7;
    float f = smoothstep(0.0, 1.0, clamp(uFly * 1.7 - aInfo.z * 0.7, 0.0, 1.0));
    float a = (1.0 - f) * f * 5.0;
    at = mix(ground, aTo, f);
    at.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * at.xz;
    float wave = exp(-pow((aInfo.y - uFind * 11.0) * 1.5, 2.0)) * step(0.001, uFind) * (1.0 - uFind);
    size = mix(0.026 + aInfo.x * 0.03, 0.03 + wave * 0.05, f);
    vec3 soundTint = heat(0.2 + aInfo.x * 0.58) * (0.45 + aInfo.x) + heat(0.8) * edge * 0.7;
    vec3 spaceTint = heat(0.3 + 0.2 * aInfo.z) * 0.75 + heat(0.76) * wave;
    tint = vec4(mix(soundTint, spaceTint, f), mix(0.35 + 0.65 * heard, 0.85, f));`);
  const world = new THREE.Group();
  world.add(points);
  scene.add(world);

  // The transcript, in order over the length of the recording.
  const words = WORDS.map((text, i) => {
    const map = drawn(512, 128, (g) => { g.fillStyle = BONE; g.font = "600 76px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 64); });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false }));
    sprite.scale.set(2.9, 0.725, 1);
    sprite.renderOrder = 1;
    world.add(sprite);
    return { sprite, x: (0.075 + (i / (WORDS.length - 1)) * 0.84 - 0.5) * LONG, row: i % 4 };
  });

  // What the search returns, pulled towards the reader and tied to the question.
  const page = drawn(180, 230, (g) => {
    g.fillStyle = "#ded6cd"; g.fillRect(0, 0, 180, 230);
    g.fillStyle = "#1d1721"; g.fillRect(18, 22, 118, 12); g.fillRect(18, 42, 78, 12);
    g.fillStyle = "#93898a"; for (let y = 78; y < 210; y += 13) g.fillRect(18, y, y > 195 ? 80 : 144, 4);
  });
  const pages = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.26, 1.61), new THREE.MeshBasicMaterial({ map: page, side: THREE.DoubleSide }), FOUND);
  const ask = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: heat(0.84) }));
  pages.frustumCulled = false;
  const ties = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(FOUND * 6), 3)), new THREE.LineBasicMaterial({ color: heat(0.72), transparent: true }));
  ties.frustumCulled = false;
  world.add(pages, ask, ties);
  const q = new THREE.Vector3(...QUERY), spots = found.map((id, i) => {
    const home = new THREE.Vector3().fromArray(cloud, id * 3), a = (i / FOUND) * 6.283, r = 2.7 + (i % 2) * 0.7;
    return { home, out: q.clone().add(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.86, 2.2 + (i % 3) * 0.7)) };
  });
  const centre = q.clone().add(new THREE.Vector3(0, 0, 2.2)), dummy = new THREE.Object3D(), line = ties.geometry.attributes.position;
  let turn = 0;

  return {
    scene, rest: 0.48,
    shot: { pos: [-4, 6, 23], at: [0, 0.2, 0], shift: -0.2, down: 0.03, span: 14, phoneDown: 0.07 },
    update({ p, enter, time, dt, still }) {
      const fly = ramp(p, 0.5, 0.74), find = ramp(p, 0.76, 0.96);
      uniforms.uClock.value = time;
      uniforms.uHeard.value = still ? 1 : Math.min(1, enter * 0.25 + ramp(p, 0, 0.26) * 0.75);
      uniforms.uFly.value = fly; uniforms.uFind.value = find;
      turn = chase(turn, -0.5 + p * 0.55, dt, 4, still);
      world.rotation.y = turn;
      words.forEach(({ sprite, x, row }, i) => {
        const t = ramp(p, 0.2 + i * 0.011, 0.31 + i * 0.011), gone = ramp(p, 0.5 + (i % 5) * 0.012, 0.62 + (i % 5) * 0.012);
        sprite.position.set(mix(x, q.x, gone), mix(mix(-0.6, 1.5 + row * 0.82, t), q.y, gone), mix(0, q.z, gone));
        (sprite.material as THREE.SpriteMaterial).opacity = t * (1 - gone);
        sprite.visible = t > 0.01 && gone < 0.99;
      });
      pages.visible = ask.visible = ties.visible = fly > 0.6;
      if (!pages.visible) return;
      spots.forEach(({ home, out }, i) => {
        const t = ramp(find, 0.15 + i * 0.02, 0.6 + i * 0.02);
        dummy.position.lerpVectors(home, out, t);
        dummy.scale.setScalar(t);
        dummy.rotation.set(0.12, -turn - 0.15 + Math.sin(time * 0.6 + i) * 0.12 + (1 - t) * 3, 0);
        dummy.updateMatrix(); pages.setMatrixAt(i, dummy.matrix);
        centre.toArray(line.array, i * 6); dummy.position.toArray(line.array, i * 6 + 3);
      });
      ask.position.copy(centre); ask.scale.setScalar(Math.max(0.001, ramp(fly, 0.7, 1)));
      pages.instanceMatrix.needsUpdate = true; line.needsUpdate = true;
      (ties.material as THREE.LineBasicMaterial).opacity = ramp(find, 0.25, 0.7) * 0.7;
    },
  };
}
