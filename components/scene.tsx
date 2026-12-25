"use client";

/**
 * The 3D behind the page. Every section with a data-act attribute has its own scene and camera, drawn on one fixed canvas
 * that stays in place: while one section scrolls away, its scene dissolves into the next one and the camera keeps moving forward.
 */
import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { learningAid } from "@/lib/acts/aid";
import { type Act, CURSOR, DOT_SCALE, INFERNO, LOADED, PAPER, chase, clamp, dots, mix, ramp } from "@/lib/acts/kit";
import { lossSurface, type RunState } from "@/lib/acts/loss";
import { crime, deepwork, paperpulse, plumbline, refresh } from "@/lib/acts/projects";
import { basin, gyroscope, threads } from "@/lib/acts/rest";

export type { RunState };

const FIELD_OF_VIEW = 34;
const EVENTS = ["drop", "message", "signal"];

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
      vec2 p = vUv * vec2(uAspect, 1.0);
      float n = noise(p * 2.3 + uT) * 0.55 + noise(p * 6.0 - uT) * 0.3 + noise(p * 17.0) * 0.15;
      float k = uT * 1.5 - 0.25 - n, m = smoothstep(-0.16, 0.16, k);
      vec3 from = texture2D(uFrom, vUv).rgb, to = texture2D(uTo, vUv).rgb;
      float rim = exp(-pow(k * 13.0, 2.0)) * smoothstep(0.0, 0.2, uT) * smoothstep(1.0, 0.8, uT);
      gl_FragColor = vec4(mix(from, to, m) + heat(0.62) * rim * 0.6 * smoothstep(0.05, 0.5, dot(from + to, vec3(0.4))), 1.0);
    }`,
});

function start(host: HTMLDivElement, labelHost: HTMLDivElement) {
  const compact = window.innerWidth < 768;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const acts: Record<string, () => Act> = {
    loss: () => lossSurface(compact ? 40 : 64, (detail) => window.dispatchEvent(new CustomEvent<RunState>("scene:run", { detail }))),
    deepwork, paperpulse, refresh, plumbline, crime, aid: learningAid, threads, skills: gyroscope, basin,
  };

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.75 : 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.autoClear = false;
  host.appendChild(renderer.domElement);
  const ground = new THREE.Scene();
  ground.background = new THREE.Color(PAPER);
  const nowhere = new THREE.PerspectiveCamera(50, 1, 0.1, 60);
  // Dust that is there from the first section to the last; scrolling flies through it.
  const DUST = compact ? 500 : 1300;
  const dust = { uTravel: { value: 0 } };
  ground.add(dots(DUST, { aAt: [Float32Array.from({ length: DUST * 3 }, () => Math.random()), 3] }, dust, `
    float z = fract(aAt.z + uTravel); at = vec3((aAt.x - 0.5) * 46.0, (aAt.y - 0.5) * 30.0, z * 40.0 - 40.0);
    size = 0.03 + 0.05 * aAt.x * aAt.y; tint = vec4(heat(0.5 + 0.3 * aAt.x), 0.55 * smoothstep(0.0, 0.3, z) * smoothstep(1.0, 0.85, z));`, true));
  const rooms = new THREE.PMREMGenerator(renderer);
  const reflections = rooms.fromScene(new RoomEnvironment(), 0.04);
  rooms.dispose();

  type Slot = { fog?: [number, number]; el: HTMLElement; name: string; top: number; height: number; act?: Act; p: number; camera: THREE.PerspectiveCamera; labels: HTMLElement[]; seen: Map<string, unknown> };
  const slots: Slot[] = [...document.querySelectorAll<HTMLElement>("[data-act]")].map((el) => ({
    el, name: el.dataset.act!, top: 0, height: 1, p: -1, camera: new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 120), labels: [], seen: new Map(),
  }));

  // Built when the reader gets near, so the page starts with one scene and not ten.
  const build = (slot: Slot) => {
    const act = acts[slot.name]();
    if (act.scene.fog) { const { near, far } = act.scene.fog as THREE.Fog; slot.fog = [near, far]; }
    act.scene.environment = reflections.texture;
    act.scene.environmentIntensity = 0.45;
    slot.labels = (act.labels ?? []).map((l) => {
      const span = document.createElement("span");
      span.textContent = l.text;
      labelHost.append(span);
      return span;
    });
    slot.act = act;
    for (const [name, detail] of slot.seen) act.on?.[name]?.(detail as never);
  };

  let width = 1, height = 1, time = 0, frame = 0, last = 0, slow = 0, lost = false, ahead = 0, waiting = false, warm: Slot | undefined;
  const visible: Slot[] = [];
  let from: Slot | undefined, to: Slot | undefined, change = 1;
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const before = target(), after = target();
  const blend = dissolve(), quad = new FullScreenQuad(blend);
  blend.uniforms.uFrom.value = before.texture; blend.uniforms.uTo.value = after.texture;
  const paint = (into: THREE.WebGLRenderTarget, ...shown: (Slot | undefined)[]) => {
    renderer.setRenderTarget(into);
    renderer.clear();
    renderer.render(ground, nowhere);
    for (const s of shown) if (s) { renderer.clearDepth(); renderer.render(s.act!.scene, s.camera); }
  };
  const composer = new EffectComposer(renderer, target());
  const all = new RenderPass(ground, nowhere);
  all.render = (_, __, into) => {
    if (still.matches) return paint(into, ...visible);
    if (change <= 0 || change >= 1) return paint(into, change >= 1 ? to : from);
    paint(before, from);
    paint(after, to);
    blend.uniforms.uT.value = change;
    renderer.setRenderTarget(into);
    quad.render(renderer);
  };
  composer.addPass(all);
  if (!compact) composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.5, 0.82));
  composer.addPass(new OutputPass());

  const measure = () => {
    for (const slot of slots) {
      const rect = slot.el.getBoundingClientRect();
      slot.top = rect.top + window.scrollY;
      slot.height = rect.height;
    }
  };
  const resize = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    for (const t of [before, after]) t.setSize(width * renderer.getPixelRatio(), height * renderer.getPixelRatio());
    blend.uniforms.uAspect.value = width / height;
    nowhere.aspect = width / height;
    nowhere.updateProjectionMatrix();
    DOT_SCALE.value = (height * renderer.getPixelRatio()) / 2;
    measure();
    wake();
  };

  const spot = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, on: 0 };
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
    if (!still.matches) {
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

  const loop = (now: number) => {
    frame = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    time += dt;
    const mouse = CURSOR.value;
    mouse.set(chase(mouse.x, pointer.x, dt, 9, false), chase(mouse.y, pointer.y, dt, 9, false), width / height, still.matches ? 0 : chase(mouse.w, pointer.on, dt, 5, false));

    visible.length = 0;
    const scroll = window.scrollY;
    const travelled = (scroll / height) * 0.16 + (still.matches ? 0 : time * 0.006);
    dust.uTravel.value = chase(dust.uTravel.value, travelled, dt, 5, still.matches);
    from = to = undefined; change = 1;
    for (const slot of slots) {
      const top = slot.top - scroll, bottom = top + slot.height;
      const near = top < height * 1.9 && bottom > -height * 0.9;
      if (near && !slot.act) build(slot);
      const on = top < height && bottom > 0;
      if (!on || !slot.act) { for (const l of slot.labels) l.style.opacity = "0"; slot.p = -1; continue; }
      visible.push(slot);
      // A pinned stage stays put for as long as its section fills the screen.
      const offset = !still.matches ? 0 : top > 0 ? top : Math.min(0, bottom - height);
      const enter = still.matches ? 1 : clamp(1 - top / height), leave = still.matches ? 0 : clamp(1 - bottom / height);
      if (leave > 0) { from = slot; change = ramp(leave, 0.08, 0.86); }
      else { to = slot; if (enter < 1) change = ramp(enter, 0.08, 0.86); }
      const words = still.matches ? 1 : ramp(enter, 0.5, 0.95) * (1 - ramp(leave, 0.04, 0.5));
      slot.el.style.setProperty("--show", words.toFixed(3));
      const travel = slot.height - height;
      const goal = still.matches ? slot.act.rest : travel > height * 0.3 ? clamp(-top / travel) : clamp((height - top) / (height + slot.height));
      // The scene follows the scroll with a little weight, so a wheel click never shows as a step.
      const p = slot.p = slot.p < 0 ? goal : chase(slot.p, goal, dt, 7, still.matches);
      const tall = aim(slot, offset, mix(1.4, 1, ramp(enter, 0, 1)) * mix(1, 0.62, leave));
      if (mouse.w > 0.02) ray.setFromCamera(ndc.set(mouse.x, mouse.y), slot.camera);
      slot.act.update({ p, enter, leave, time, dt, still: still.matches, tall, ray: mouse.w > 0.02 ? ray.ray : undefined });
      slot.act.labels?.forEach((l, i) => {
        const show = l.show() * words;
        slot.labels[i].style.opacity = String(show);
        if (show < 0.01) return;
        spot.copy(l.at).project(slot.camera);
        const half = slot.labels[i].offsetWidth / 2 + 12;
        const x = Math.min(width - half, Math.max(half, ((spot.x + 1) / 2) * width));
        slot.labels[i].style.transform = `translate(${x}px, ${((1 - spot.y) / 2) * height}px) translate(-50%, -50%)`;
      });
    }
    composer.render(dt);

    const picture = LOADED.shift();
    if (picture) renderer.initTexture(picture);
    // Get the later scenes ready one at a time while the reader is still on the first, so none is built mid-scroll.
    const next = waiting ? undefined : slots.find((s) => !s.act);
    if (next && ++ahead % 6 === 0) {
      waiting = true;
      build(next);
      aim(next, 0, 1);
      next.act!.update({ p: 0, enter: 0, leave: 0, time, dt, still: still.matches, tall: compact });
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
    // Slow machine: after a second of long frames, draw fewer pixels.
    slow = dt > 0.022 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && renderer.getPixelRatio() > 0.75) {
      slow = 0;
      renderer.setPixelRatio(renderer.getPixelRatio() * 0.8);
      resize();
    }
    if (!still.matches) wake(); else last = 0;
  };
  function wake() {
    if (!frame && !document.hidden && !lost) frame = requestAnimationFrame(loop);
    else if (document.hidden) last = 0;
  }

  // Input is read on the window, so the fixed canvas never covers a link.
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = 1 - (e.clientY / height) * 2;
    if (!pointer.on) CURSOR.value.set(pointer.x, pointer.y, 1, 0);
    pointer.on = 1;
  };
  const onAway = () => { pointer.on = 0; };
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("a, button, input, textarea, label")) return;
    ndc.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
    for (const { act, camera } of visible) if (act?.click) { ray.setFromCamera(ndc, camera); if (act.click(ray.ray)) return wake(); }
  };
  const onEvent = (e: Event) => {
    const name = e.type.slice(6), { detail } = e as CustomEvent;
    for (const slot of slots) { slot.seen.set(name, detail); slot.act?.on?.[name]?.(detail as never); }
    wake();
  };
  const onLost = (e: Event) => { e.preventDefault(); lost = true; host.hidden = true; };
  const onRestored = () => { lost = false; host.hidden = false; wake(); };

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(document.body);
  const canvas = renderer.domElement;
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onAway);
  window.addEventListener("click", onClick);
  window.addEventListener("scroll", wake, { passive: true });
  for (const name of EVENTS) window.addEventListener(`scene:${name}`, onEvent);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  resize();

  return () => {
    cancelAnimationFrame(frame);
    lost = true;
    observer.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onAway);
    window.removeEventListener("click", onClick);
    window.removeEventListener("scroll", wake);
    for (const name of EVENTS) window.removeEventListener(`scene:${name}`, onEvent);
    document.removeEventListener("visibilitychange", wake);
    for (const { act } of slots) act?.scene.traverse((o) => {
      const { geometry, material } = o as THREE.Mesh;
      geometry?.dispose();
      for (const m of [material ?? []].flat()) { (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose(); }
    });
    reflections.dispose();
    before.dispose(); after.dispose(); blend.dispose(); quad.dispose();
    composer.dispose();
    renderer.dispose();
    canvas.remove();
    labelHost.replaceChildren();
  };
}

export default function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const off = () => { root.classList.remove("js-scene"); host.current!.parentElement!.dataset.off = ""; };
    if (!document.createElement("canvas").getContext("webgl2")) return off();
    root.classList.add("js-scene"); // globals.css pins the sections only while this is set
    try {
      const stop = start(host.current!, labels.current!);
      ScrollTrigger.refresh();
      return () => { stop(); root.classList.remove("js-scene"); };
    } catch (error) {
      console.warn("3D scene is off:", error);
      off();
    }
  }, []);

  return (
    <div className="scene" aria-hidden="true">
      <div ref={host} className="scene-canvas" />
      <div ref={labels} className="scene-labels" />
    </div>
  );
}
