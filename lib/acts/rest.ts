import * as THREE from "three";
import { seeded } from "@/lib/pages";
import { skillAt, skills } from "@/lib/skills";
import { EXTENT, GLOBAL_MIN, descend, level } from "@/lib/loss";
import { type Act, BONE, CURSOR, PUSH, chase, drawn, INFERNO, mix, ramp, stage } from "@/lib/acts/kit";


/** Experience: a ribbon for each of the 70 submitted alphas. The first 33, one per internship assignment, light up first. */
export function threads(): Act {
  const scene = stage();
  const N = 70, STEPS = 110;
  const at: number[] = [], info: number[] = [], index: number[] = [];
  const { next } = seeded(17);
  for (let i = 0; i < N; i++) {
    const seed = next();
    for (let k = 0; k <= STEPS; k++) for (const side of [-1, 1]) { at.push(k / STEPS, side, 0); info.push(i, seed); }
    const o = i * (STEPS + 1) * 2;
    for (let k = 0; k < STEPS; k++) index.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 2));
  geometry.setIndex(index);
  const uniforms = { uClock: { value: 0 }, uP: { value: 0 }, uEnter: { value: 0 }, uTall: { value: 0 }, uCursor: CURSOR };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aInfo; uniform float uClock; uniform float uP; uniform float uEnter; uniform float uTall; varying vec4 vTint; ${INFERNO} ${PUSH}
      void main() {
        float u = position.x, id = aInfo.x, n = id / 69.0, calm = smoothstep(0.45, 0.85, uP);
        float x = (u - 0.5) * 30.0;
        // Each thread wanders on its own; as the second role comes in, all of them turn into one twisting rope.
        float wander = sin(x * 0.42 + aInfo.y * 6.28 + uClock * 0.5) * 1.3 + sin(x * 0.9 - uClock * 0.35 + id) * 0.45;
        vec3 free = vec3(x, (n - 0.5) * 9.0 + wander, sin(x * 0.3 + id * 0.7 + uClock * 0.3) * 2.2);
        float a = n * 6.2832 * 3.0 + x * 0.34 + uClock * 0.35 + uP * 5.0;
        float r = 1.1 + 2.1 * (0.5 + 0.5 * sin(x * 0.28 + uClock * 0.2)) + 0.35 * fract(id * 0.618);
        vec3 rope = vec3(x, cos(a) * r, sin(a) * r);
        vec3 at = mix(free, rope, calm);
        at.y += position.y * (0.018 + 0.02 * aInfo.y);
        float lit = id < 33.0 ? 1.0 : smoothstep(0.42, 0.62, uP - n * 0.05);
        float comet = pow(fract(u * 1.2 - uClock * (0.05 + aInfo.y * 0.05) + aInfo.y), 7.0);
        vTint = vec4(heat(0.3 + 0.42 * aInfo.y + comet * 0.3) * (0.75 + comet * 1.6), mix(0.1, 0.85, lit) * step(u, uEnter * 1.3) * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u));
        vec3 view = (modelViewMatrix * vec4(at, 1.0)).xyz;
        gl_Position = projectionMatrix * vec4(push(view, view), 1.0);
        // Quiet behind the text: the left side on wide screens, all but the bottom on a phone.
        vec2 on = gl_Position.xy / gl_Position.w;
        vTint.a *= mix(mix(0.05, 1.0, smoothstep(-0.12, 0.4, on.x)), mix(0.7, 0.07, smoothstep(-0.75, -0.4, on.y)), uTall);
      }`,
    fragmentShader: "varying vec4 vTint; void main() { gl_FragColor = vTint;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    scene, rest: 0.8,
    shot: { pos: [6, 1.5, 17], at: [1.5, 0, 0], shift: 0.16, down: 0, span: 13, phoneDown: 0.24 },
    update({ p, enter, time, still, tall }) {
      uniforms.uTall.value = tall ? 1 : 0;
      uniforms.uClock.value = still ? 4 : time; uniforms.uP.value = p; uniforms.uEnter.value = enter;
      mesh.rotation.z = mix(-0.12, 0.1, p);
    },
  };
}

/** Skills: a gyroscope with one metal band per area and its tools engraved round it. The active band swings out and levels. */
export function gyroscope(): Act {
  const scene = stage();
  const R = 4.3, TALL = 0.92, ROUND = Math.PI * 2 * R;
  const metal = new THREE.MeshStandardMaterial({ color: "#5d5359", metalness: 1, roughness: 0.3 });
  const inner = new THREE.MeshStandardMaterial({ color: "#2c252d", metalness: 1, roughness: 0.42, side: THREE.BackSide });
  const wall = new THREE.CylinderGeometry(R, R, TALL, 128, 1, true), back = new THREE.CylinderGeometry(R - 0.05, R - 0.05, TALL, 128, 1, true);
  const rim = new THREE.TorusGeometry(R - 0.025, 0.05, 10, 160).rotateX(Math.PI / 2);
  const bands = skills.map((s, i) => {
    const text = drawn(4096, Math.round((4096 * TALL) / ROUND), (g) => {
      const { width, height } = g.canvas;
      g.font = "600 88px system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#fff";
      const wide = s.tools.reduce((sum, t) => sum + g.measureText(t).width, 0);
      const times = Math.max(1, Math.floor(width / (wide + s.tools.length * 130))), gap = (width - wide * times) / (s.tools.length * times);
      let x = gap / 2;
      for (let k = 0; k < times; k++) for (const t of s.tools) { g.fillText(t, x, height / 2 + 4); x += g.measureText(t).width + gap; g.fillRect(x - gap / 2 - 2, height * 0.3, 4, height * 0.4); }
    });
    const face = new THREE.MeshStandardMaterial({ color: "#3a3038", metalness: 0.85, roughness: 0.36, emissive: BONE, emissiveMap: text });
    const group = new THREE.Group(), top = new THREE.Mesh(rim, metal), low = new THREE.Mesh(rim, metal);
    top.position.y = TALL / 2; low.position.y = -TALL / 2;
    group.add(new THREE.Mesh(wall, face), new THREE.Mesh(back, inner), top, low);
    scene.add(group);
    // Where the band rests when it is not in use, like the nested rings of a gimbal.
    const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9 + i * 0.75, 0, 0.5 + i * 1.1));
    return { group, face, rest, on: i ? 0 : 1, size: 1, spin: 0 };
  });
  const level0 = new THREE.Quaternion(), spin = new THREE.Quaternion(), wobble = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0.3).normalize();
  const tilt = new THREE.Euler();
  return {
    scene, rest: 0.05,
    shot: { pos: [0, 3.4, 17], at: [0, 0, 0], shift: 0.19, down: 0.02, span: 9.8, phoneDown: 0.2 },
    update({ p, enter, time, dt, still }) {
      const active = skillAt(p), into = p * skills.length - active;
      bands.forEach((b, i) => {
        const inward = (i - active + skills.length) % skills.length; // the next area is always the next ring in
        b.on = chase(b.on, i === active ? 1 : 0, dt, 3.4, still);
        b.size = chase(b.size, inward ? 0.86 - inward * 0.125 : 1.05, dt, 3.4, still);
        b.spin += dt * (0.1 + (1 - b.on) * 0.22);
        tilt.set(0.17 + Math.sin(time * 0.5) * 0.03, 0, -0.1 + Math.cos(time * 0.4) * 0.03);
        level0.setFromEuler(tilt);
        wobble.setFromAxisAngle(side, still ? 0 : time * 0.16 + p * 5);
        b.group.quaternion.copy(wobble).multiply(b.rest).slerp(level0, b.on);
        // Scrolling through an area turns its band, so every tool comes past the front.
        b.group.quaternion.multiply(spin.setFromAxisAngle(up, -b.spin - (i === active ? into * 1.7 : 1.7) + i));
        b.group.scale.setScalar(b.size * mix(0.55, 1, ramp(enter, 0.1 + i * 0.05, 0.75 + i * 0.05)));
        b.face.emissiveIntensity = mix(0.1, 1.15, b.on);
        b.face.color.setRGB(mix(0.035, 0.2, b.on), mix(0.027, 0.045, b.on), mix(0.036, 0.02, b.on));
      });
    },
  };
}

/** Contact: the hero's loss surface as a contour map, with hundreds of real gradient-descent runs on their way down. */
export function basin(): Act {
  const scene = stage();
  const SIZE = 26, HIGH = 5.2, SIDE = 150;
  const uniforms = { uClock: { value: 0 }, uShow: { value: 0 }, uPulse: { value: 9 }, uTall: { value: 0 } };
  const spot = (x: number, y: number, lift = 0) => [(x / EXTENT) * SIZE / 2, level(x, y) * HIGH + lift, (y / EXTENT) * SIZE / 2];
  const land = new THREE.PlaneGeometry(SIZE, SIZE, SIDE, SIDE).rotateX(-Math.PI / 2), at = land.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, level((at.getX(i) / SIZE) * 2 * EXTENT, (at.getZ(i) / SIZE) * 2 * EXTENT) * HIGH);
  const [gx, , gz] = spot(...GLOBAL_MIN);
  const map = new THREE.Mesh(land, new THREE.ShaderMaterial({
    uniforms, transparent: true, side: THREE.DoubleSide,
    vertexShader: "varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uShow; uniform float uPulse; varying vec3 vAt; ${INFERNO}
      void main() {
        float v = vAt.y / ${HIGH.toFixed(1)}, k = v * 26.0;
        float line = 1.0 - smoothstep(0.0, 1.0, abs(fract(k - 0.5) - 0.5) / fwidth(k) - 0.35);
        float far = length(vAt.xz - vec2(${gx.toFixed(3)}, ${gz.toFixed(3)}));
        float ring = exp(-pow((far - uPulse * 11.0) * 0.8, 2.0)) * max(0.0, 1.0 - uPulse * 0.6);
        float edge = smoothstep(1.0, 0.72, length(vAt.xz) / ${(SIZE / 2).toFixed(1)});
        vec3 tint = heat(0.05 + v * 0.1) * 0.22 + heat(0.26 + v * 0.5) * line * (0.55 + ring * 2.5) + heat(0.6) * ring * 0.1;
        gl_FragColor = vec4(tint, edge * uShow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const RUNS = 420, STEPS = 64, line: number[] = [], info: number[] = [];
  const { next } = seeded(41);
  for (let r = 0; r < RUNS; r++) {
    const { path } = descend((next() - 0.5) * 5.4, (next() - 0.5) * 5.4), seed = next();
    const point = (k: number) => {
      const s = (k / STEPS) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(s)), u = s - i;
      return spot(mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u), 0.07);
    };
    for (let k = 0; k < STEPS; k++) { line.push(...point(k), ...point(k + 1)); info.push(k / STEPS, seed, (k + 1) / STEPS, seed); }
  }
  const trails = new THREE.BufferGeometry();
  trails.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
  trails.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 2));
  const runs = new THREE.LineSegments(trails, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aInfo; uniform float uClock; uniform float uShow; uniform float uTall; varying vec4 vTint; ${INFERNO}
      void main() {
        float head = fract(uClock * (0.09 + aInfo.y * 0.05) + aInfo.y * 7.0) * 1.5, behind = head - aInfo.x;
        float lit = step(0.0, behind) * exp(-behind * 7.0) * smoothstep(1.5, 1.1, head);
        vTint = vec4(heat(0.5 + aInfo.x * 0.32) * (0.3 + lit * 3.4), uShow * (0.16 + lit) * smoothstep(13.0, 9.5, length(position.xz)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vTint.a *= mix(mix(0.3, 1.0, smoothstep(-0.35, -0.05, gl_Position.x / gl_Position.w)), 0.6, uTall); // quiet behind the text
      }`,
    fragmentShader: "varying vec4 vTint; void main() { gl_FragColor = vTint;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  }));
  const world = new THREE.Group();
  runs.renderOrder = 1; // over the map, whichever is nearer
  world.add(map, runs);
  scene.add(world);
  let clock = 3, boost = 0;
  return {
    scene, rest: 1,
    shot: { pos: [0, 12, 24], at: [0, 0.6, 0], shift: 0, down: 0.06, span: 19, phoneDown: 0.12 },
    update({ enter, time, dt, still, tall }) {
      uniforms.uTall.value = tall ? 1 : 0;
      boost = chase(boost, 0, dt, 1.3, still); clock += dt * (1 + boost * 4); uniforms.uPulse.value += dt;
      uniforms.uClock.value = still ? 6 : clock; uniforms.uShow.value = ramp(enter, 0.1, 0.8);
      world.rotation.y = 0.25 + (still ? 0 : Math.sin(time * 0.09) * 0.28);
    },
    on: { signal: () => { boost = 1; if (uniforms.uPulse.value > 0.45) uniforms.uPulse.value = 0; } },
  };
}
