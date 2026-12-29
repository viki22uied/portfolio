import * as THREE from "three";
import { scoredPages, seeded } from "@/lib/pages";
import { callPrice } from "@/lib/pricing";
import { decide, urgency, SHIELD_COST, type Verdict } from "@/lib/priority";
import { type Act, BONE, chase, dots, drawn, heat, mix, picture, ramp, stage, yields } from "@/lib/acts/kit";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const FONT = "600 34px system-ui, sans-serif";

/** Deep Work AI: windows of the real app. Scrolling turns the dial, and the dial goes back through the day. */
export function deepwork(): Act {
  const scene = stage();
  const W = 9, H = W / (1410 / 960);
  const shot = (name: string) => { const p = picture(`/scene/dw-${name}.webp`, W, H, 0.2); scene.add(p.group); return p; };
  const focus = shot("focus"), inbox = shot("inbox"), insights = shot("insights");
  const moments = [0, 1, 3, 5].map((i) => shot(`t${i}`));

  // Messages from the classifier's own starter set, held in front of the window.
  const card = (source: string, text: string, tint = "#d3cbc4") => drawn(640, 150, (g) => {
    g.fillStyle = "#1b1621"; g.fillRect(0, 0, 640, 150);
    g.fillStyle = tint; g.fillRect(0, 0, 10, 150);
    g.font = "500 26px system-ui, sans-serif"; g.fillText(source, 38, 54);
    g.fillStyle = BONE; g.font = FONT;
    let line = text;
    while (g.measureText(line).width > 570) line = line.slice(0, -2);
    g.fillText(line === text ? text : `${line.trim()}…`, 38, 106);
  });
  const held = [
    ["GitHub", "PR review requested"], ["Slack", "lunch today at 12:30"], ["Jira", "ticket assigned to you"],
    ["Slack", "weekly sync moved to Thursday"], ["GitHub", "PR merged to develop branch"], ["Jira", "status changed to in progress"], ["Slack", "new emoji added"],
  ].map(([source, text], i) => {
    const p = picture(card(source, text), 3.1, 0.727, 0.12);
    p.group.renderOrder = 5;
    scene.add(p.group);
    return { ...p, home: V(3.1 + Math.sin(i * 2.1) * 1.3, 3.3 - i * 1.08, 2.2 + (i % 3) * 0.7), away: V(12 + (i % 3) * 4, 5 - i * 1.6, 9) };
  });

  const typed = picture(card("Your message", "production is down", "#fb9b06"), 4.4, 1.03, 0.14);
  scene.add(typed.group);
  let outcome = decide(0.83, SHIELD_COST), since = 9;

  const dial = new THREE.Group();
  const knob = new THREE.CylinderGeometry(1.15, 1.22, 0.62, 144, 1);
  const ring = knob.attributes.position;
  for (let i = 0; i < ring.count; i++) {
    const a = Math.atan2(ring.getZ(i), ring.getX(i)), r = Math.hypot(ring.getX(i), ring.getZ(i));
    if (r > 1) { const k = 1 - 0.028 * (Math.sin(a * 48) > 0 ? 1 : 0); ring.setX(i, ring.getX(i) * k); ring.setZ(i, ring.getZ(i) * k); }
  }
  knob.computeVertexNormals();
  const metal = new THREE.MeshStandardMaterial({ color: "#2b2630", metalness: 0.6, roughness: 0.4, flatShading: true });
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.42), new THREE.MeshBasicMaterial({ color: "#fb9b06" }));
  mark.position.set(0, 0.32, 0.72);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.02, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8d8286" }));
  lip.position.y = 0.315;
  dial.add(new THREE.Mesh(knob, metal), lip, mark);
  dial.rotation.x = 0.62;
  const turn = new THREE.Group();
  turn.add(dial);
  scene.add(turn);

  return {
    scene, rest: 0.45,
    shot: { pos: [-3.5, 1.6, 17.5], at: [0, 0, 0], shift: 0.19, down: 0.01, span: 11.5, phoneDown: 0.07 },
    update({ p, enter, time, dt, still }) {
      const toInbox = ramp(p, 0.26, 0.4), toTime = ramp(p, 0.64, 0.72), gone = ramp(p, 0.56, 0.64);
      const drift = still ? 0 : Math.sin(time * 0.5) * 0.12;
      focus.group.position.set(mix(0, -0.7, toInbox), mix(-3 + enter * 3, 1.9, toInbox) + drift, mix(0, -5, toInbox));
      focus.group.rotation.set((1 - enter) * -0.9, -0.42 + p * 0.5, 0);
      focus.fade(1 - gone, 1 - toInbox * 0.6);
      insights.group.position.set(mix(4.6, 4.4, toInbox), mix(2.6, 2.6, toInbox) - drift, -6.5);
      insights.group.rotation.y = -0.42;
      insights.fade((1 - gone) * enter, 0.5);
      inbox.group.position.set(mix(5, 0.3, toInbox), mix(-1, 0, toInbox) + drift, mix(-9, 0.4, toInbox));
      inbox.group.rotation.set(0, mix(-1.3, -0.3, toInbox), 0);
      inbox.fade(toInbox * (1 - gone));

      held.forEach((h, i) => {
        const arrive = ramp(p, i * 0.022, 0.12 + i * 0.022), file = ramp(p, 0.24 + i * 0.012, 0.36 + i * 0.012);
        h.group.position.lerpVectors(h.away, h.home, arrive);
        h.group.position.y += still ? 0 : Math.sin(time * 0.9 + i * 1.7) * 0.09;
        h.group.position.lerp(h.away.clone().setZ(-6), file);
        h.group.rotation.y = -0.38 + (1 - arrive) * 1.2;
        h.fade(arrive * (1 - file));
      });

      // The visitor's own message comes in and is dealt with.
      since += dt;
      const land = still ? 1 : ramp(since, 0, 0.9);
      const goal = { DELIVER: V(-0.4, -0.4, 4.6), HOLD: V(3.2, -2.6, 2.4), BATCH: V(1.4, -4.1, 1.2) }[outcome];
      typed.group.position.lerpVectors(V(7, 3, 9), goal, land);
      typed.group.rotation.set(0, mix(1.1, -0.3, land), 0);
      typed.fade(toInbox * (1 - ramp(p, 0.56, 0.64)) * land * (outcome === "BATCH" ? 0.6 : 1));

      // The dial turns in clicks: each moment stands still to be read, then slides off to the side.
      const clicks = Math.max(0, (p - 0.7) / 0.28) * (moments.length - 1), now = Math.min(moments.length - 1, Math.floor(clicks) + ramp(clicks % 1, 0.45, 1));
      moments.forEach((m, i) => {
        const away = i - now; // moments still ahead wait in the distance, passed ones fly by
        m.group.position.set(away * 1.5 - 0.7 + Math.max(0, -away) * 15, away * 1.05 + 0.3, -away * 3.6 - (1 - toTime) * 14);
        m.group.rotation.y = -0.3;
        m.group.renderOrder = -i;
        m.fade(toTime * (1 - ramp(-away, 0.3, 0.8)), 1 - Math.min(1, Math.max(0, away)) * 0.6 - Math.max(0, away - 1) * 0.12);
      });
      turn.position.set(3.2, mix(-8, -2.75, toTime), 4.4);
      dial.rotation.y = now * 1.15 + p * 2;
      turn.visible = toTime > 0.01;
    },
    on: {
      message(detail: { text: string; verdict: Verdict }) {
        outcome = decide(urgency(detail.verdict), SHIELD_COST);
        since = 0;
        const next = card("Your message", detail.text, { DELIVER: "#fb9b06", HOLD: "#cf4446", BATCH: "#a52c60" }[outcome]);
        (typed.map as THREE.CanvasTexture).image = next.image;
        typed.map.needsUpdate = true;
      },
    },
  };
}

/** PaperPulse: one sheet for each of the 1,700 papers of the first load. They arrive loose, get filed and checked, then ranked. */
export function paperpulse(): Act {
  const scene = stage(20, 46);
  const N = 1700, ROWS = 17;
  const { next } = seeded(3);
  const page = drawn(128, 166, (g) => {
    const light = g.createLinearGradient(0, 0, 128, 166); light.addColorStop(0, "#f3ece2"); light.addColorStop(1, "#cfc4b8");
    g.fillStyle = light; g.fillRect(0, 0, 128, 166);
    g.fillStyle = "#37303d"; g.fillRect(22, 14, 84, 6); g.fillRect(36, 25, 56, 5);
    g.fillStyle = "#8d8589";
    for (let y = 42; y < 152; y += 7) { g.fillRect(12, y, y % 35 === 0 ? 30 : 48, 3); g.fillRect(68, y, y % 28 === 0 ? 26 : 48, 3); }
    g.fillStyle = "#6b6168"; g.fillRect(68, 84, 48, 30);
  });
  const curl = new THREE.PlaneGeometry(0.62, 0.8, 3, 5), bend = curl.attributes.position;
  for (let i = 0; i < bend.count; i++) bend.setZ(i, 0.16 * (bend.getY(i) ** 2 + bend.getX(i) * bend.getY(i) * 0.9));
  curl.computeVertexNormals();
  const sheets = new THREE.InstancedMesh(curl, yields(new THREE.MeshStandardMaterial({ roughness: 0.7, map: page, side: THREE.DoubleSide })), N);
  sheets.frustumCulled = false;
  scene.add(sheets);

  const list = Array.from({ length: N }, (_, i) => {
    const row = i % ROWS, col = Math.floor(i / ROWS), spin = i * 2.399963;
    return {
      a: next() * 6.283, r: 1 + next() ** 0.7 * 4, h: (next() - 0.5) * 8.4, speed: 0.12 + next() * 0.2, tumble: next() * 6.283,
      filed: V((row - (ROWS - 1) / 2) * 0.6, -1.4, 5 - col * 0.15), row, col,
      ranked: V(Math.cos(spin) * Math.sqrt(i) * 0.128, Math.sin(spin) * Math.sqrt(i) * 0.128 + 0.1, -i * 0.0035),
      shade: 0.62 + next() * 0.5, size: 0.34 + 0.75 * Math.exp(-i / 40), tint: heat(0.8 - 0.6 * (i / N) ** 0.6),
    };
  });
  const bone = new THREE.Color("#d8cec4"), color = new THREE.Color(), dummy = new THREE.Object3D();
  const chosen = V(0, 0, 0), bright = new THREE.Color("#a8a29b");
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    scene, rest: 0.78,
    shot: { pos: [2, 3.2, 19], at: [0, 0, 0], shift: -0.19, down: 0.02, span: 11, phoneDown: 0.01 },
    update({ p, enter, time, still }) {
      const t = still ? 0 : time;
      const scan = 6 - ((p - 0.34) / 0.26) * 17;
      for (let i = 0; i < N; i++) {
        const s = list[i], late = (i % 97) / 97 * 0.07;
        const file = ramp(p, 0.2 + late, 0.33 + late), rank = ramp(p, 0.6 + (i / N) * 0.08, 0.72 + (i / N) * 0.08);
        const a = s.a + t * s.speed + p * 5, r = s.r * (1 + (1 - enter) * 1.6);
        dummy.position.set(Math.cos(a) * r, s.h + Math.sin(a * 2 + s.tumble) * 0.8, Math.sin(a) * r * 0.75 - 1);
        q1.setFromEuler(e.set(s.tumble + t * s.speed * 1.4, a, s.tumble * 0.5));
        if (file > 0) {
          const lift = Math.exp(-((s.filed.z - scan) ** 2) * 1.4) * (1 - rank); // the check passes down the rows
          dummy.position.lerp(s.filed, file);
          dummy.position.y += lift * 1.5 * file;
          q1.slerp(q2.setFromEuler(e.set(-0.22 - lift * 0.35, 0, 0)), file);
          color.copy(bone).lerp(heat(0.74), lift * 0.85);
        } else color.copy(bone);
        color.multiplyScalar(mix(s.shade, 1, rank));
        if (rank > 0) {
          dummy.position.lerp(s.ranked, rank);
          dummy.position.z += Math.sin(rank * Math.PI) * 3;
          if (!still) dummy.position.z += Math.sin(t * 1.1 - Math.sqrt(i) * 0.28) * 0.16 * rank;
          q1.slerp(q2.setFromEuler(e.set(0, 0, 0)), rank);
          color.lerp(s.tint, rank);
        }
        // The best matches step out towards the reader.
        const pick = i < 7 ? ramp(p, 0.8 + i * 0.012, 0.9 + i * 0.012) : 0;
        if (pick > 0) {
          const k = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0;
          dummy.position.lerp(chosen.set(k * 1.12, 0.1 - k * k * 0.1, 4.6 - Math.abs(k) * 0.35), pick);
          q1.slerp(q2.setFromEuler(e.set(0, k * -0.12, k * -0.05)), pick);
          color.lerp(bright, pick);
        }
        dummy.quaternion.copy(q1);
        dummy.scale.setScalar(mix(mix(0.9, s.size, rank), i ? 1.7 : 2.1, pick));
        dummy.updateMatrix();
        sheets.setMatrixAt(i, dummy.matrix);
        sheets.setColorAt(i, color);
      }
      sheets.instanceMatrix.needsUpdate = true;
      sheets.instanceColor!.needsUpdate = true;
      const files = ramp(p, 0.22, 0.34) * (1 - ramp(p, 0.62, 0.74));
      sheets.scale.setScalar(1 - files * 0.2);
      sheets.position.set(files * -1.1, files * 0.5, 0);
      sheets.rotation.set(files * 0.42, mix(0, 0.22, ramp(p, 0.6, 0.8)) + files * 0.45, 0);
    },
  };
}

/** Content Refresh Scoring: one dot for each of the 30,000 pages, overlapping as much as a 0.75 AUC leaves them. */
export function refresh(): Act {
  const scene = stage();
  const N = 30000;
  const pages = scoredPages(N), { normal, next } = seeded(5);
  const order = pages.map((_, i) => i).sort((a, b) => pages[a].score - pages[b].score);
  const cloud = new Float32Array(N * 3), info = new Float32Array(N * 3), ranked = new Float32Array(N * 3);
  order.forEach((i, rank) => {
    const s = pages[i].score, r = rank / N;
    cloud.set([normal() * 2.5, normal() * 1.75, normal() * 2.2], i * 3);
    info.set([s, r, next()], i * 3);
    // Highest risk stands at the top of a rising spiral.
    const a = r * 15.5, radius = mix(5, 1.5, r) + normal() * 0.13;
    ranked.set([Math.cos(a) * radius, mix(-4.4, 4.4, r) + normal() * 0.12, Math.sin(a) * radius], i * 3);
  });
  const uniforms = { uP: { value: 0 }, uClock: { value: 0 }, uEnter: { value: 0 } };
  const group = new THREE.Group();
  const points = dots(N, { aCloud: [cloud, 3], aInfo: [info, 3], aRank: [ranked, 3] }, uniforms, `
    float late = aInfo.z * 0.08;
    float score = smoothstep(0.22 + late, 0.38 + late, uP), rank = smoothstep(0.58 + (1.0 - aInfo.y) * 0.1, 0.76 + (1.0 - aInfo.y) * 0.1, uP);
    vec3 loose = aCloud * (1.0 + (1.0 - uEnter) * 1.5);
    loose += 0.14 * sin(uClock * 0.7 + aCloud.yzx * 2.0);
    vec3 split = vec3(aInfo.x * 2.05 + sign(aInfo.x) * 0.5, aCloud.y, aCloud.z * 0.8);
    split.y += 0.08 * sin(uClock + aInfo.z * 30.0);
    at = mix(mix(loose, split, score), aRank, rank);
    float top = smoothstep(0.985, 1.0, aInfo.y) * rank;
    size = 0.045 + aInfo.z * 0.025 + top * 0.07;
    vec3 calm = mix(vec3(0.33, 0.29, 0.31), vec3(0.72, 0.66, 0.6), aInfo.z);
    float risk = 1.0 / (1.0 + exp(-aInfo.x * 1.5));
    tint = vec4(mix(calm, heat(0.24 + mix(risk, aInfo.y, rank) * 0.56), score) * (1.0 + top), 1.0);`);
  group.add(points);
  // The boundary the model draws between the two sides.
  const sheet = new THREE.PlaneGeometry(9, 8.4, 28, 26);
  const at = sheet.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 0.7) * 0.22 + Math.cos(at.getY(i) * 0.6) * 0.2);
  sheet.rotateY(Math.PI / 2);
  const wall = new THREE.MeshBasicMaterial({ color: BONE, wireframe: true, transparent: true, depthWrite: false });
  const boundary = new THREE.Mesh(sheet, wall);
  group.add(boundary);
  scene.add(group);
  const mid = V(-3.4, 3.9, 0), high = V(3.6, 3.9, 0), first = V(2.6, 4.5, 0);
  let split = 0, rank = 0;
  return {
    scene, rest: 0.48,
    shot: { pos: [0, 2.6, 19], at: [0, 0, 0], shift: 0.19, down: 0.03, span: 12, phoneDown: 0.01 },
    update({ p, enter, time, still }) {
      uniforms.uP.value = p; uniforms.uEnter.value = enter; uniforms.uClock.value = still ? 0 : time;
      split = ramp(p, 0.3, 0.42) * (1 - ramp(p, 0.56, 0.64)); rank = ramp(p, 0.78, 0.86);
      group.rotation.y = mix(-0.9 + p * 1.2, -0.42 + p * 0.3, ramp(p, 0.2, 0.4)) + ramp(p, 0.6, 1) * 3.4 + (still ? 0 : time * 0.05 * rank);
      wall.opacity = split * 0.2;
      boundary.scale.y = Math.max(0.001, ramp(p, 0.28, 0.4));
      boundary.visible = split > 0.01;
    },
    labels: [
      { text: "Likely steady", at: mid, show: () => split }, { text: "Likely to lose traffic", at: high, show: () => split },
      { text: "Fix these first", at: first, show: () => rank },
    ],
  };
}

/** Plumbline: 384 weights on threads, one for each test. Together they take the shape of a price surface, and each is checked. */
export function plumbline(): Act {
  const scene = stage(26, 46);
  const COLS = 24, ROWS = 16, N = COLS * ROWS, GAP = 0.64, RISE = 7.4, TOP = 13;
  const FAULT = { col: 15, row: 9 };
  const metal = new THREE.MeshStandardMaterial({ metalness: 0.88, roughness: 0.27 });
  const profile = [[0, 0], [0.03, 0.07], [0.17, 0.36], [0.2, 0.46], [0.19, 0.55], [0.08, 0.6], [0.07, 0.68], [0.1, 0.7], [0.1, 0.75], [0, 0.77]].map(([r, h]) => new THREE.Vector2(r, h - 0.4));
  const bobs = new THREE.InstancedMesh(new THREE.LatheGeometry(profile, 10), metal, N);
  bobs.frustumCulled = false;
  bobs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const strands = (count: number, color: THREE.ColorRepresentation) => {
    const line = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage)), new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }));
    line.frustumCulled = false;
    return { line, at: line.geometry.attributes.position, material: line.material };
  };
  const cords = strands(N, "#a89c98"), net = strands(N * 2, heat(0.5));
  const list = Array.from({ length: N }, (_, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const right = callPrice(0.45 + (col / (COLS - 1)) * 1.15, 1, 0.05 + (1 - row / (ROWS - 1)) * 2, 0.03, 0.32);
    const wrong = Math.exp(-((col - FAULT.col) ** 2 + (row - FAULT.row) ** 2) / 3.2);
    return { x: (col - (COLS - 1) / 2) * GAP, z: (row - (ROWS - 1) / 2) * GAP, col, row, right, wrong: wrong > 0.2 ? wrong : 0, ox: 0, oz: 0, vx: 0, vz: 0, y: 0 };
  });
  const top = Math.max(...list.map((b) => b.right)), DENT = 0.24;
  const bad = list.filter((b) => b.wrong), worst = list[FAULT.row * COLS + FAULT.col];
  const misses = strands(bad.length, heat(0.86));
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.27, 0.022, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f6f1ea" }), bad.length);
  rings.frustumCulled = false;
  const world = new THREE.Group();
  world.add(bobs, cords.line, net.line, misses.line, rings);
  scene.add(world);
  const dummy = new THREE.Object3D(), color = new THREE.Color(), gold = new THREE.Color("#e8b45a"), up = V(0, 1, 0), pull = V(0, 0, 0), near = V(0, 0, 0), here = V(0, 0, 0), note = V(0, 0, 0);
  const local = new THREE.Ray(), back = new THREE.Matrix4();
  const height = (price: number) => price * RISE - 2.7;
  let found = 0;
  return {
    scene, rest: 0.92,
    shot: { pos: [-7, 6, 25.5], at: [0, 0.4, 0], shift: -0.07, down: 0.0, span: 15, phoneDown: 0.01 },
    update({ p, enter, time, dt, still, tall, ray }) {
      const form = ramp(p, 0.08, 0.3), sweep = still ? 9 : ((p - 0.34) / 0.36) * 1.25, settle = ramp(p, 0.3, 0.45);
      found = ramp(p, 0.74, 0.84);
      world.rotation.y = -0.38 + p * 0.62;
      world.updateMatrixWorld();
      if (ray) local.copy(ray).applyMatrix4(back.copy(world.matrixWorld).invert());
      const h = Math.min(dt, 1 / 40);
      list.forEach((b, i) => {
        // Before the model arrives the weights rise and fall in slow waves.
        const wave = still ? 0 : Math.sin(b.x * 0.75 + time * 1.1) * 1.15 + Math.cos(b.z * 0.9 - time * 0.8 + b.x * 0.3) * 0.75;
        b.y = mix(wave + 0.4, height(b.right - b.wrong * DENT), ramp(form, (b.col / COLS) * 0.5, 0.5 + (b.col / COLS) * 0.5)) + mix(9, 0, ramp(enter, (b.row / ROWS) * 0.3, 0.7 + (b.row / ROWS) * 0.3));
        // Each one swings as its own pendulum; the mouse brushes them aside.
        if (still) b.ox = b.oz = 0;
        else {
          let fx = -b.ox * 15, fz = -b.oz * 15;
          if (ray) {
            here.set(b.x + b.ox, b.y, b.z + b.oz);
            local.closestPointToPoint(here, near);
            pull.subVectors(here, near); pull.y = 0;
            const d = pull.length();
            const force = Math.exp(-d * d * 0.7) * 34 / (d + 0.15);
            fx += pull.x * force; fz += pull.z * force;
          }
          fx += Math.sin(time * 0.9 + i) * 0.35 * (1 - settle);
          b.vx = (b.vx + fx * h) * Math.exp(-h * 1.5); b.vz = (b.vz + fz * h) * Math.exp(-h * 1.5);
          b.ox += b.vx * h; b.oz += b.vz * h;
        }
        const x = b.x + b.ox, z = b.z + b.oz, checked = ramp(sweep - b.col / COLS, 0, 0.09), flash = checked * (1 - ramp(sweep - b.col / COLS, 0.05, 0.24));
        dummy.position.set(x, b.y, z);
        dummy.quaternion.setFromUnitVectors(up, pull.set(b.x - x, TOP - b.y, b.z - z).normalize());
        dummy.scale.setScalar(1 + flash * 0.35 + (b.wrong ? found * 0.25 : 0));
        dummy.updateMatrix();
        bobs.setMatrixAt(N - 1 - i, dummy.matrix); // nearest first, so hidden pixels are skipped
        color.set("#8f8388").lerp(heat(0.28 + (b.right / top) * 0.4), form * 0.85);
        if (b.wrong) color.lerp(heat(0.6), checked).multiplyScalar(1 + checked * 0.5);
        else color.lerp(gold, checked).multiplyScalar((1 - checked * 0.42) * (1 + flash * 1.1));
        bobs.setColorAt(N - 1 - i, color);
        cords.at.setXYZ(i * 2, x, b.y + 0.36, z); cords.at.setXYZ(i * 2 + 1, b.x, TOP, b.z);
      });
      list.forEach((b, i) => {
        const next = b.col < COLS - 1 ? list[i + 1] : b, below = b.row < ROWS - 1 ? list[i + COLS] : b;
        [b, next, b, below].forEach((c, k) => net.at.setXYZ(i * 4 + k, c.x + c.ox, c.y, c.z + c.oz));
      });
      bad.forEach((b, i) => {
        const y = height(b.right);
        misses.at.setXYZ(i * 2, b.x + b.ox, b.y + 0.3, b.z + b.oz); misses.at.setXYZ(i * 2 + 1, b.x, mix(b.y + 0.3, y, found), b.z);
        dummy.position.set(b.x, y, b.z); dummy.quaternion.identity(); dummy.scale.setScalar(Math.max(0.001, found)); dummy.updateMatrix(); rings.setMatrixAt(i, dummy.matrix);
      });
      bobs.instanceMatrix.needsUpdate = bobs.instanceColor!.needsUpdate = rings.instanceMatrix.needsUpdate = true;
      cords.at.needsUpdate = net.at.needsUpdate = misses.at.needsUpdate = true;
      cords.material.opacity = (tall ? 0.05 : 0.17) * enter; net.material.opacity = form * 0.5; misses.material.opacity = found;
      rings.visible = misses.line.visible = found > 0.01;
      note.set(worst.x, height(worst.right) + 1.5, worst.z).applyMatrix4(world.matrixWorld);
    },
    labels: [{ text: `Model says ${((worst.right - DENT) * 100).toFixed(1)}. Correct price ${(worst.right * 100).toFixed(1)}`, at: note, show: () => found }],
  };
}

/** Financial Crime Detection: a river of payments. Some of the money curls away into rings; what gets flagged lines up as a wall. */
export function crime(): Act {
  const scene = stage();
  const N = 26000, COINS = 100, WRONG = [3, 9, 16, 22, 27, 35, 41, 48, 50, 57, 64, 72, 79, 86, 93]; // 15 in 100, the project's 0.85 precision on Bitcoin data
  const { next, normal } = seeded(29);
  const seedOf = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) seedOf.set([next(), normal(), normal(), next()], i * 4);
  const uniforms = { uClock: { value: 0 }, uEnter: { value: 0 }, uFound: { value: 0 }, uWall: { value: 0 } };
  const river = dots(N, { aSeed: [seedOf, 4] }, uniforms, `
    float u = fract(aSeed.x + uClock * (0.018 + aSeed.w * 0.022)), x = (u - 0.5) * 34.0, lane = floor(aSeed.w * 5.0) - 2.0;
    float bend = sin(x * 0.32 + uClock * 0.25) * 1.5 + sin(x * 0.13 + 1.0) * 1.2;
    float wide = 0.32 + 0.35 * (0.5 + 0.5 * sin(x * 0.4 + lane * 2.0 + uClock * 0.2));
    at = vec3(x, bend + lane * (0.75 + 0.35 * sin(x * 0.25 + lane)) + aSeed.y * wide, cos(x * 0.3 + lane) * 1.8 + aSeed.z * wide);
    at.y += (1.0 - uEnter) * (aSeed.y * 5.0);
    at.z -= uFound * 4.0 + uWall * 5.0;
    float streak = pow(fract(u * 3.0 - uClock * 0.12 + lane * 0.21), 6.0);
    size = 0.028 + 0.035 * aSeed.w + streak * 0.03;
    tint = vec4(heat(0.26 + 0.1 * (lane + 2.0) + streak * 0.18) * (0.8 + streak), (1.0 - uFound * 0.72) * (1.0 - uWall * 0.5) * mix(0.1, 1.0, smoothstep(0.2, 0.46, u)) * smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.92, u));`);
  scene.add(river);

  const face = drawn(256, 256, (g) => {
    g.fillStyle = "#c9c1b8"; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.stroke();
    g.fillStyle = "#3a2c22"; g.font = "700 150px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("₿", 128, 136);
  });
  const metal = { metalness: 0.72, roughness: 0.3 };
  const flat = yields(new THREE.MeshStandardMaterial({ ...metal, map: face }));
  // Turned so the face looks along z and the sign stands upright.
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 28).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [yields(new THREE.MeshStandardMaterial(metal)), flat, flat], COINS);
  coins.frustumCulled = false;
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(coins);
  const RINGS = [
    { size: 34, at: V(-2.5, 1.7, 1.5), r: 2.2, tilt: new THREE.Euler(1.05, 0.25, 0.3), spin: 0.42 },
    { size: 33, at: V(2.7, 2, 0), r: 2.0, tilt: new THREE.Euler(1.25, -0.5, -0.4), spin: -0.5 },
    { size: 33, at: V(0.6, -2.1, 2), r: 2.35, tilt: new THREE.Euler(1.2, 0.1, -0.12), spin: 0.36 },
  ];
  const tracks = RINGS.map((r) => {
    const track = new THREE.Mesh(new THREE.TorusGeometry(r.r, 0.02, 8, 120), new THREE.MeshBasicMaterial({ color: heat(0.72), transparent: true }));
    track.position.copy(r.at); track.rotation.copy(r.tilt);
    scene.add(track);
    return track;
  });
  const list = Array.from({ length: COINS }, (_, i) => {
    const ring = i < 34 ? 0 : i < 67 ? 1 : 2, k = i - [0, 34, 67][ring];
    return { ring: RINGS[ring], angle: (k / RINGS[ring].size) * 6.283, u: next(), lane: next() * 4 - 2, turn: next() * 6.283, order: ((i * 37) % 100) / 100, honest: WRONG.includes(i) };
  });
  const dummy = new THREE.Object3D(), color = new THREE.Color(), to = V(0, 0, 0), q = new THREE.Quaternion(), roll = new THREE.Quaternion(), facing = new THREE.Quaternion(), e = new THREE.Euler();
  const pale = new THREE.Color("#a79f9d"), note = V(0, 0, 0);
  let named = 0;
  return {
    scene, rest: 0.9,
    shot: { pos: [0, 1.2, 21], at: [0, 0, 0], shift: 0.19, down: 0.02, span: 11, phoneDown: -0.02 },
    update({ p, enter, time, still }) {
      const t = (still ? 0 : time) + p * 9, found = ramp(p, 0.26, 0.44), wall = ramp(p, 0.64, 0.82);
      named = ramp(p, 0.84, 0.92);
      uniforms.uClock.value = t; uniforms.uEnter.value = enter; uniforms.uFound.value = found; uniforms.uWall.value = wall;
      tracks.forEach((track) => { (track.material as THREE.MeshBasicMaterial).opacity = found * (1 - wall); track.visible = found > 0.01 && wall < 0.99; });
      list.forEach((c, i) => {
        // In the river, one payment like any other.
        const u = (c.u + t * 0.022) % 1, x = (u - 0.5) * 30;
        dummy.position.set(x, Math.sin(x * 0.32 + t * 0.25) * 1.5 + Math.sin(x * 0.13 + 1) * 1.2 + c.lane, Math.cos(x * 0.3) * 1.6 + 0.8);
        q.setFromEuler(e.set(c.turn + t * 0.7, c.turn * 2 + t * 0.9, 0));
        // Round and round, back to where it started.
        const curl = ramp(found, c.order * 0.4, 0.6 + c.order * 0.4), a = c.angle + t * c.ring.spin;
        to.set(Math.cos(a) * c.ring.r, Math.sin(a) * c.ring.r, 0).applyEuler(c.ring.tilt).add(c.ring.at);
        dummy.position.lerp(to, curl);
        facing.setFromEuler(c.ring.tilt).multiply(roll.setFromEuler(e.set(Math.PI / 2, a, 0, "ZYX")));
        q.slerp(facing, curl);
        // Flagged: ten by ten, faces to the reader.
        const line = ramp(wall, c.order * 0.45, 0.55 + c.order * 0.45);
        to.set((i % 10 - 4.5) * 0.82, (4.5 - Math.floor(i / 10)) * 0.82, 3 + Math.sin(line * Math.PI) * 2.5 + (c.honest ? named * 0.3 : still ? 0 : Math.sin(time * 1.3 + i * 0.35) * 0.07));
        dummy.position.lerp(to, line);
        q.slerp(facing.setFromEuler(e.set(0, (1 - line) * 9 + (still ? 0 : Math.sin(time * 0.8 + (i % 10) * 0.4) * 0.16), 0, "XYZ")), line);
        dummy.quaternion.copy(q);
        dummy.scale.setScalar(ramp(enter, c.order * 0.5, 0.5 + c.order * 0.5) * mix(0.62, 1, Math.max(curl * 0.6, line)));
        dummy.updateMatrix();
        coins.setMatrixAt(i, dummy.matrix);
        color.copy(pale).lerp(heat(0.74), curl).multiplyScalar(1 - curl * 0.12);
        if (c.honest) color.lerp(pale, named);
        coins.setColorAt(i, color);
      });
      coins.instanceMatrix.needsUpdate = coins.instanceColor!.needsUpdate = true;
      note.set(0, -4.75, 3);
      scene.rotation.y = (still ? 0 : Math.sin(time * 0.25) * 0.08) - 0.28 + p * 0.16;
      note.applyEuler(scene.rotation);
    },
    labels: [{ text: "85 of 100 flagged are illicit", at: note, show: () => named }],
  };
}
