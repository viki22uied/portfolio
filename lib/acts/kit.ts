import * as THREE from "three";
import { clamp } from "@/lib/ease";

export { clamp, ramp } from "@/lib/ease";

/** What the engine tells an act on every frame. */
export type Frame = {
  p: number; // 0..1 through the section
  enter: number; // 0..1 as the section comes up the screen
  leave: number; // 0..1 as it goes out of the top
  time: number; dt: number; still: boolean; tall: boolean;
  ray?: THREE.Ray; // where the mouse points, if there is one
};

export type Label = { text: string; at: THREE.Vector3; show: () => number; kind?: "quiet" };

/** One 3D scene, tied to the section that carries its name in data-act. */
export type Act = {
  scene: THREE.Scene;
  /** Camera position and target; how far right of and below centre it sits on wide screens and on phones; the world width that must fit on a phone. */
  shot: { pos: number[]; at: number[]; shift: number; down: number; span: number; phoneDown: number };
  /** Progress shown under reduced motion. */
  rest: number;
  update: (f: Frame) => void;
  labels?: Label[];
  /** Reaction to a window event, "scene:<name>". */
  on?: Record<string, (detail: never) => void>;
  click?: (ray: THREE.Ray) => boolean;
};

export const mix = THREE.MathUtils.lerp;
/** Frame-rate independent easing towards a target. */
export const chase = (from: number, to: number, dt: number, rate: number, still: boolean) => still ? to : mix(from, to, 1 - Math.exp(-dt * rate));

// Inferno, the matplotlib colormap, as Matt Zucker's polynomial fit (public domain).
const C = [
  [0.0002189403691192265, 0.001651004631001012, -0.01948089843709184], [0.1065134194856116, 0.5639564367884091, 3.932712388889277],
  [11.60249308247187, -3.972853965665698, -15.9423941062914], [-41.70399613139459, 17.43639888205313, 44.35414519872813],
  [77.162935699427, -33.40235894210092, -81.80730925738993], [-71.31942824499214, 32.62606426397723, 73.20951985803202],
  [25.13112622477341, -12.24266895238567, -23.07032500287172],
];
export const INFERNO = /* glsl */ `
  vec3 inferno(float t) {
    return ${C.slice(0, -1).map((c, i) => `vec3(${c.join(",")}) + t * (`).join("")}vec3(${C[6].join(",")})${")".repeat(6)};
  }
  vec3 heat(float t) { return pow(max(inferno(clamp(t, 0.0, 1.0)), 0.0), vec3(2.2)); }`;
export function heat(t: number, into = new THREE.Color()) {
  const x = clamp(t);
  const [r, g, b] = [0, 1, 2].map((k) => clamp(C.reduceRight((sum, c) => sum * x + c[k], 0)));
  return into.setRGB(r, g, b, THREE.SRGBColorSpace);
}

export const PAPER = "#07050b";
export const BONE = "#f6f1ea";

export function stage(fogNear?: number, fogFar?: number) {
  const scene = new THREE.Scene();
  if (fogNear && fogFar) scene.fog = new THREE.Fog(PAPER, fogNear, fogFar);
  scene.add(new THREE.HemisphereLight("#ffe9d2", "#1b0c41", 1.1));
  const key = new THREE.DirectionalLight("#fff1dc", 2.6);
  key.position.set(-9, 14, 9);
  const back = new THREE.DirectionalLight("#cf4446", 1.6);
  back.position.set(12, 5, -12);
  scene.add(key, back);
  return scene;
}

export function drawn(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = (typeof document === "undefined" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height })) as HTMLCanvasElement;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Pictures that have arrived. The engine sends them to the graphics card one per frame, before they are needed. */
export const LOADED: THREE.Texture[] = [];

/** A flat picture in space, with a hairline edge so a dark window still has an outline on a dark ground. */
export function picture(src: string | THREE.Texture, width: number, height: number, radius: number) {
  const x = width / 2, y = height / 2, r = radius;
  const shape = new THREE.Shape().moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r)
    .absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const geometry = new THREE.ShapeGeometry(shape, 8);
  const at = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / width + 0.5, at.getY(i) / height + 0.5);
  let map = src as THREE.Texture;
  if (typeof src === "string") {
    const loaded = map = new THREE.Texture();
    map.flipY = false; // the loader turns the picture over, off the main thread
    new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" }).load(src, (image) => { loaded.image = image; loaded.needsUpdate = true; LOADED.push(loaded); }, undefined, () => {});
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
  }
  const face = new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide });
  const edge = new THREE.LineBasicMaterial({ color: BONE, transparent: true });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, face), new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints(8)), edge));
  /** o is opacity; lit darkens the picture without making it see-through. */
  const fade = (o: number, lit = 1) => { face.opacity = o; face.color.setScalar(lit); edge.opacity = o * 0.55 * lit; group.visible = o > 0.01; };
  fade(1);
  return { group, map, fade };
}

/** The mouse on the drawing: x, y, aspect ratio, and 0..1 for whether it is there. The engine keeps it current. */
export const CURSOR = { value: new THREE.Vector4(0, 0, 1, 0) };
/** Moves one small thing away from the mouse; `origin` is its middle, in view space. */
export const PUSH = /* glsl */ `
  uniform vec4 uCursor;
  vec3 push(vec3 view, vec3 origin) {
    vec4 c = projectionMatrix * vec4(origin, 1.0);
    vec2 d = (c.xy / c.w - uCursor.xy) * vec2(uCursor.z, 1.0);
    return view + vec3(d / (length(d) + 0.06), 0.7) * exp(-dot(d, d) * 15.0) * uCursor.w * -view.z * 0.055;
  }`;
/** Gives the instances of a built-in material the same reaction. */
export function yields<T extends THREE.Material>(material: T) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCursor = CURSOR;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${PUSH}`).replace("#include <project_vertex>", `#include <project_vertex>
      mvPosition.xyz = push(mvPosition.xyz, (modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return material;
}

/** Round dots whose place is worked out in GLSL. `place` must set vec3 at, float size and vec4 tint. */
export function dots(count: number, attributes: Record<string, [Float32Array, number]>, uniforms: Record<string, THREE.IUniform>, place: string, glow = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  for (const [name, [data, size]] of Object.entries(attributes)) geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  const type = (size: number) => (size === 1 ? "float" : `vec${size}`);
  const kind = (v: unknown) => (typeof v === "number" ? "float" : v instanceof THREE.Vector4 ? "vec4" : "vec3");
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uPixels: DOT_SCALE, uCursor: CURSOR }, transparent: true, depthWrite: !glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `${Object.entries(attributes).map(([n, [, s]]) => `attribute ${type(s)} ${n};`).join("\n")}
      ${Object.entries(uniforms).map(([n, u]) => `uniform ${kind(u.value)} ${n};`).join("\n")}
      uniform float uPixels; varying vec4 vTint; ${INFERNO} ${PUSH}
      void main() {
        vec3 at = vec3(0.0); float size = 0.05; vec4 tint = vec4(1.0);
        ${place}
        vTint = tint;
        vec4 view = modelViewMatrix * vec4(at, 1.0);
        view.xyz = push(view.xyz, view.xyz);
        gl_Position = projectionMatrix * view;
        gl_PointSize = max(1.0, size * uPixels * projectionMatrix[1][1] / -view.z);
      }`,
    fragmentShader: `varying vec4 vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(vTint.rgb, vTint.a * ${glow ? "smoothstep(0.5, 0.05, d)" : "smoothstep(0.5, 0.4, d)"});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
/** Half the drawing height in real pixels; the engine keeps it current. */
export const DOT_SCALE = { value: 500 };
