/**
 * The 3D behind the page. Every section with a data-act attribute has its own scene and camera, drawn on one fixed canvas
 * that stays in place: while one section scrolls away, its scene dissolves into the next one and the camera keeps moving forward.
 * Nothing here touches the page, so it runs in a worker and can never hold up the text or the scroll.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { learningAid } from "@/lib/acts/aid";
import { type Act, CURSOR, DOT_SCALE, INFERNO, LOADED, PAPER, chase, clamp, dots, mix, ramp } from "@/lib/acts/kit";
import { words } from "@/lib/ease";
import { lossSurface, type RunState } from "@/lib/acts/loss";
import { crime, deepwork, paperpulse, plumbline, refresh } from "@/lib/acts/projects";
import { basin, gyroscope, threads } from "@/lib/acts/rest";
import { checks, orbit } from "@/lib/acts/study";

/** What the page knows and the engine needs. Positions are in CSS pixels from the top of the page. */
export type View = {
  width: number; height: number; ratio: number; scroll: number; still: boolean; hidden: boolean; paused: boolean;
  slots: { name: string; top: number; height: number }[];
  pointer: { x: number; y: number; on: number };
};
export type ToEngine = { view: Partial<View> } | { event: string; detail: unknown } | { click: { x: number; y: number } } | { stop: true };
export type FromEngine =
  | { ready: true } | { failed: string } | { lost: boolean } | { run: RunState }
  | { labels: string[]; slot: number }
  | { place: { slot: number; label: number; x: number; y: number; show: number }[] };

const FIELD_OF_VIEW = 34;

/** Two pictures, one dissolving into the other along drifting noise. */
const dissolve = () => new THREE.ShaderMaterial({
  uniforms: { uFrom: { value: null as THREE.Texture | null }, uTo: { value: null as THREE.Texture | null }, uT: { value: 0 }, uAspect: { value: 1 } },
  depthTest: false, depthWrite: false, toneMapped: false,
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D uFrom; uniform sampler2D uTo; uniform float uT; uniform float uAspect; varying vec2 vUv; ${INFERNO}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      if (uT <= 0.0) { gl_FragColor = vec4(texture2D(uFrom, vUv).rgb, 1.0); return; }
      vec2 p = vUv * vec2(uAspect, 1.0);
      float n = noise(p * 2.3 + uT) * 0.55 + noise(p * 6.0 - uT) * 0.3 + noise(p * 17.0) * 0.15;
      float k = uT * 1.5 - 0.25 - n, m = smoothstep(-0.16, 0.16, k);
      vec3 from = texture2D(uFrom, vUv).rgb, to = texture2D(uTo, vUv).rgb;
      float rim = exp(-pow(k * 13.0, 2.0)) * smoothstep(0.0, 0.2, uT) * smoothstep(1.0, 0.8, uT);
      gl_FragColor = vec4(mix(from, to, m) + heat(0.62) * rim * 0.6 * smoothstep(0.05, 0.5, dot(from + to, vec3(0.4))), 1.0);
    }`,
});

export function engine(canvas: HTMLCanvasElement | OffscreenCanvas, send: (message: FromEngine) => void, view: View) {
  const compact = view.width < 768;
  const acts: Record<string, () => Act> = {
    loss: () => lossSurface(compact ? 40 : 64, (detail) => send({ run: detail })),
    deepwork, paperpulse, refresh, plumbline, crime, aid: learningAid, threads, skills: gyroscope, basin, checks, orbit,
  };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(view.ratio, compact ? 1.75 : 1.5));
  renderer.debug.checkShaderErrors = process.env.NODE_ENV === "development"; // the check stops the page until the GPU answers
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.autoClear = false;
  const ground = new THREE.Scene();
  const paper = ground.background = new THREE.Color(PAPER);
  const nowhere = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
  // Dust that is there from the first section to the last; scrolling flies through it.
  const DUST = compact ? 500 : 1300;
  const dust = { uTravel: { value: 0 } };
  const motes = dots(DUST, { aAt: [Float32Array.from({ length: DUST * 3 }, () => Math.random()), 3] }, dust, `
    float z = fract(aAt.z + uTravel); at = vec3((aAt.x - 0.5) * 46.0, (aAt.y - 0.5) * 30.0, z * 40.0 - 40.0);
    size = 0.03 + 0.05 * aAt.x * aAt.y; tint = vec4(heat(0.5 + 0.3 * aAt.x), 0.55 * smoothstep(0.0, 0.3, z) * smoothstep(1.0, 0.85, z));`, true);
  // It is drawn inside each scene but through its own lens, behind everything else: one pass, so edges are smoothed once.
  motes.renderOrder = -1;
  motes.material.uniforms.uLens = { value: nowhere.projectionMatrix };
  motes.material.vertexShader = `uniform mat4 uLens;\n${motes.material.vertexShader.replaceAll("projectionMatrix", "uLens").replace("modelViewMatrix * ", "").replace("gl_PointSize", "gl_Position.z = gl_Position.w * 0.99999; gl_PointSize")}`;
  const rooms = new THREE.PMREMGenerator(renderer);
  const reflections = rooms.fromScene(new RoomEnvironment(), 0.04);
  rooms.dispose();

  type Slot = { fog?: [number, number]; id: number; name: string; top: number; height: number; act?: Act; p: number; camera: THREE.PerspectiveCamera; seen: Map<string, unknown> };
  const slots: Slot[] = view.slots.map((slot, id) => ({
    ...slot, id, p: -1, camera: new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 120), seen: new Map(),
  }));

  // Built when the reader gets near, so the page starts with one scene and not ten.
  const build = (slot: Slot) => {
    const act = acts[slot.name]();
    if (act.scene.fog) { const { near, far } = act.scene.fog as THREE.Fog; slot.fog = [near, far]; }
    act.scene.environment = reflections.texture;
    act.scene.environmentIntensity = 0.45;
    if (act.labels) send({ labels: act.labels.map((l) => l.text), slot: slot.id });
    slot.act = act;
    for (const [name, detail] of slot.seen) act.on?.[name]?.(detail as never);
  };

  const sharp = [renderer.getPixelRatio(), renderer.getPixelRatio()], LEAST = [0.75, 1]; // pixel ratio while the page moves, and at rest
  let rests = false;
  let width = 1, height = 1, time = 0, frame = 0, last = 0, slow = 0, lost = false, quiet = 0, rested = -1, waiting = false, placed = false, ready = false, warm: Slot | undefined;
  const visible: Slot[] = [];
  let from: Slot | undefined, to: Slot | undefined, change = 1;
  // Edges are smoothed once, where a scene is drawn. Smoothing the later passes as well took three quarters of the frame.
  const target = (samples = 2) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, resolveDepthBuffer: false, samples });
  const before = target(), after = target();
  const blend = dissolve(), quad = new FullScreenQuad(blend);
  blend.uniforms.uFrom.value = before.texture; blend.uniforms.uTo.value = after.texture;
  const paint = (into: THREE.WebGLRenderTarget, ...shown: (Slot | undefined)[]) => {
    renderer.setRenderTarget(into);
    renderer.clear();
    const scenes = shown.filter((s) => s !== undefined);
    if (!scenes.length) { ground.add(motes); renderer.render(ground, nowhere); }
    scenes.forEach(({ act, camera }, i) => {
      if (i) renderer.clearDepth();
      else { act!.scene.add(motes); act!.scene.background = paper; }
      renderer.render(act!.scene, camera);
      act!.scene.background = null;
    });
  };
  const composer = new EffectComposer(renderer, target(0));
  const all = new RenderPass(ground, nowhere);
  all.render = (_, __, into) => {
    const mixing = !view.still && change > 0 && change < 1;
    if (mixing) { paint(before, from); paint(after, to); }
    else paint(before, ...(view.still ? visible : [change >= 1 ? to : from]));
    blend.uniforms.uT.value = mixing ? change : 0;
    renderer.setRenderTarget(into);
    quad.render(renderer);
  };
  composer.addPass(all);
  if (!compact) composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.5, 0.82));
  composer.addPass(new OutputPass());

  const resize = () => {
    width = view.width;
    height = view.height;
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    for (const t of [before, after]) t.setSize(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
    blend.uniforms.uAspect.value = width / height;
    nowhere.aspect = width / height;
    nowhere.updateProjectionMatrix();
    DOT_SCALE.value = (height * renderer.getPixelRatio()) / 2;
    wake();
  };

  const spot = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pos = new THREE.Vector3(), at = new THREE.Vector3();
  const aim = ({ camera, act, fog }: Slot, top: number, push: number) => {
    const { shot, scene } = act!;
    pos.fromArray(shot.pos); at.fromArray(shot.at);
    const tall = width / height < 0.9;
    camera.aspect = width / height;
    // Narrower windows step back, so a scene made for a wide screen still fits beside its text.
    const squeeze = tall ? 1 : Math.max(1, 1.55 / camera.aspect);
    if (tall) pos.sub(at).setLength(shot.span / (2 * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) * camera.aspect)).add(at);
    else pos.sub(at).multiplyScalar(squeeze).add(at);
    pos.sub(at).multiplyScalar(push).add(at);
    if (!view.still) {
      pos.x += Math.sin(time * 0.12) * 0.4;
    }
    // Fog is set for the wide view; from further back it starts further away.
    if (fog) { const k = pos.distanceTo(at) / spot.fromArray(shot.pos).distanceTo(at); Object.assign(scene.fog!, { near: fog[0] * k, far: fog[1] * k }); }
    camera.position.copy(pos);
    camera.lookAt(at);
    camera.setViewOffset(width, height, tall ? 0 : -shot.shift * width, -(tall ? shot.phoneDown : shot.down) * height - top, width, height);
    camera.updateMatrixWorld();
    return tall;
  };

  // One frame at a time on the graphics card, so the page never waits in a queue behind the 3D when it scrolls.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let sent: WebGLSync | null = null;
  const busy = () => {
    if (!sent) return false;
    if (gl.clientWaitSync(sent, 0, 0) === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(sent);
    sent = null;
    return false;
  };

  const loop = (now: number) => {
    frame = 0;
    if (busy()) return wake();
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    const { pointer, scroll, still } = view;
    if (!view.paused) time += dt; // paused: scenes still follow the scroll and the mouse, but nothing moves by itself
    const mouse = CURSOR.value;
    mouse.set(chase(mouse.x, pointer.x, dt, 9, false), chase(mouse.y, pointer.y, dt, 9, false), width / height, still ? 0 : chase(mouse.w, pointer.on, dt, 5, false));

    visible.length = 0;
    const place: Extract<FromEngine, { place: unknown }>["place"] = [];
    const travelled = (scroll / height) * 0.16 + (still ? 0 : time * 0.006);
    dust.uTravel.value = chase(dust.uTravel.value, travelled, dt, 5, still);
    from = to = undefined; change = 1;
    for (const slot of slots) {
      const top = slot.top - scroll, bottom = top + slot.height;
      const on = top < height && bottom > 0;
      if (on && !slot.act) build(slot);
      if (!on || !slot.act) { slot.p = -1; continue; }
      visible.push(slot);
      // A pinned stage stays put for as long as its section fills the screen.
      const offset = !still ? 0 : top > 0 ? top : Math.min(0, bottom - height);
      const enter = still ? 1 : clamp(1 - top / height), leave = still ? 0 : clamp(1 - bottom / height);
      if (leave > 0) { from = slot; change = ramp(leave, 0.08, 0.86); }
      else { to = slot; if (enter < 1) change = ramp(enter, 0.08, 0.86); }
      const shown = still ? 1 : words(top, bottom, height);
      const travel = slot.height - height;
      const goal = still ? slot.act.rest : travel > height * 0.3 ? clamp(-top / travel) : clamp((height - top) / (height + slot.height));
      // The scene follows the scroll with a little weight, so a wheel click never shows as a step.
      const p = slot.p = slot.p < 0 ? goal : chase(slot.p, goal, dt, 7, still);
      const tall = aim(slot, offset, mix(1.4, 1, ramp(enter, 0, 1)) * mix(1, 0.62, leave));
      if (mouse.w > 0.02) ray.setFromCamera(ndc.set(mouse.x, mouse.y), slot.camera);
      slot.act.update({ p, enter, leave, time, dt, still: still, tall, ray: mouse.w > 0.02 ? ray.ray : undefined });
      slot.act.labels?.forEach((l, label) => {
        const show = l.show() * shown;
        if (show < 0.01) return;
        spot.copy(l.at).project(slot.camera);
        place.push({ slot: slot.id, label, show, x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height });
      });
    }
    if (place.length || placed) send({ place });
    placed = place.length > 0;
    composer.render(dt);
    sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!ready) { ready = true; send({ ready }); }

    const picture = LOADED.shift();
    if (picture) renderer.initTexture(picture);
    // Get one scene ready at a time: a near one at once, the others in moments when the page does not move.
    if (scroll !== rested) { rested = scroll; quiet = 0; } else quiet += dt;
    const idle = quiet > (scroll > 0 ? 0.3 : 2.5);
    const next = waiting ? undefined : slots.find((s) => !s.act && (idle || (s.top < scroll + height * 2.5 && s.top + s.height > scroll - height * 1.5)));
    if (next && (idle || scroll > 0)) {
      waiting = true; quiet = 0;
      build(next);
      aim(next, 0, 1);
      next.act!.update({ p: 0, enter: 0, leave: 0, time, dt, still: still, tall: compact });
      renderer.setRenderTarget(after); // the shaders depend on where they draw
      renderer.compileAsync(next.act!.scene, next.camera).finally(() => { warm = next; });
    }
    if (warm) {
      const hidden: THREE.Object3D[] = [];
      warm.act!.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
      paint(after, warm);
      for (const o of hidden) o.visible = false;
      paint(before);
      renderer.setRenderTarget(composer.readBuffer);
      quad.render(renderer); // compiles the dissolve as well
      warm = undefined; waiting = false; last = 0;
    }
    // Slow machine: draw fewer pixels while the page moves, and all of them again when it stops.
    const calm = quiet > 0.4, part = calm ? 1 : 0;
    slow = waiting || calm !== rests ? 0 : dt > (calm ? 0.034 : 0.022) ? slow + 1 : Math.max(0, slow - 1);
    rests = calm;
    if (slow > 45 && sharp[part] > LEAST[part]) { slow = 0; sharp[part] = Math.max(LEAST[part], sharp[part] * 0.8); }
    if (sharp[part] !== renderer.getPixelRatio()) { renderer.setPixelRatio(sharp[part]); resize(); last = 0; }
    if (!still && !(view.paused && quiet > 3)) wake(); else last = 0; // paused and nothing to follow: stop drawing
  };
  function wake() {
    if (!frame && !view.hidden && !lost) frame = requestAnimationFrame(loop);
    else if (view.hidden) last = 0;
  }

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; send({ lost }); });
  canvas.addEventListener("webglcontextrestored", () => { lost = false; send({ lost }); wake(); });
  resize();

  return (message: ToEngine) => {
    if (view.paused) quiet = 0;
    if ("view" in message) {
      const { pointer, slots: moved } = message.view;
      if (pointer?.on && !view.pointer.on) CURSOR.value.set(pointer.x, pointer.y, 1, 0);
      Object.assign(view, message.view);
      moved?.forEach((slot, i) => Object.assign(slots[i], slot));
      if (view.width !== width || view.height !== height) return resize();
    } else if ("event" in message) {
      for (const slot of slots) { slot.seen.set(message.event, message.detail); slot.act?.on?.[message.event]?.(message.detail as never); }
    } else if ("click" in message) {
      ndc.set(message.click.x, message.click.y);
      for (const { act, camera } of visible) if (act?.click) { ray.setFromCamera(ndc, camera); if (act.click(ray.ray)) break; }
    } else {
      lost = true;
      cancelAnimationFrame(frame);
      renderer.dispose();
      renderer.forceContextLoss();
    }
    wake();
  };
}
