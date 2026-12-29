"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { FromEngine, ToEngine, View } from "@/lib/engine";
import { words } from "@/lib/ease";

const EVENTS = ["drop", "message", "signal"];

/** Tells the 3D engine what the page does, and puts what comes back (names, numbers) on the page. */
function start(host: HTMLDivElement, labelHost: HTMLDivElement, off: () => void) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sections = [...document.querySelectorAll<HTMLElement>("[data-act]")];
  const labels: { el: HTMLElement; half: number }[][] = [];
  const stopping = new AbortController(), { signal } = stopping;
  let worker: Worker | undefined, tell: (message: ToEngine) => void = () => {};
  let slots: View["slots"] = [], shown: string[] = [];

  const measure = () => {
    const { scrollY } = window;
    slots = sections.map((el) => { const { top, height } = el.getBoundingClientRect(); return { name: el.dataset.act!, top: top + scrollY, height }; });
    return { width: host.clientWidth, height: host.clientHeight, slots, scroll: scrollY };
  };
  const fade = () => slots.forEach(({ top, height }, i) => {
    const y = top - window.scrollY, show = still.matches ? "1" : words(y, y + height, window.innerHeight).toFixed(3);
    if (show !== shown[i]) sections[i].style.setProperty("--show", shown[i] = show);
  });

  const hear = (message: FromEngine) => {
    if ("place" in message) {
      const on = new Set<HTMLElement>();
      for (const { slot, label, x, y, show } of message.place) {
        const { el, half } = labels[slot][label], { clientWidth } = host;
        on.add(el);
        el.style.opacity = String(show);
        el.style.transform = `translate(${Math.min(clientWidth - half, Math.max(half, x))}px, ${y}px) translate(-50%, -50%)`;
      }
      for (const { el } of labels.flat()) if (el && !on.has(el)) el.style.opacity = "0";
    } else if ("labels" in message) {
      const made = message.labels.map((text) => Object.assign(document.createElement("span"), { textContent: text }));
      labelHost.append(...made);
      labels[message.slot] = made.map((el) => ({ el, half: el.offsetWidth / 2 + 12 }));
    } else if ("run" in message) window.dispatchEvent(new CustomEvent("scene:run", { detail: message.run }));
    else if ("ready" in message) host.dataset.on = "";
    else if ("lost" in message) host.hidden = message.lost;
    else onPage();
  };

  const view = (): View => ({ ...measure(), ratio: window.devicePixelRatio, still: still.matches, hidden: document.hidden, paused: document.documentElement.hasAttribute("data-paused"), pointer: { x: 0, y: 0, on: 0 } });
  const fresh = () => { const canvas = document.createElement("canvas"); host.replaceChildren(canvas); return canvas; };
  // Older browsers cannot draw 3D in a worker; there the same engine runs on the page.
  const onPage = async () => {
    worker?.terminate();
    worker = undefined;
    labelHost.replaceChildren();
    try {
      const { engine } = await import("@/lib/engine");
      if (!signal.aborted) tell = engine(fresh(), hear, view());
    } catch (error) {
      console.warn("3D scene is off:", error);
      off();
    }
  };
  if ("transferControlToOffscreen" in HTMLCanvasElement.prototype) {
    const canvas = fresh().transferControlToOffscreen();
    worker = new Worker(new URL("../lib/engine.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => hear(data);
    worker.onerror = onPage;
    worker.postMessage({ canvas, view: view() }, [canvas]);
    tell = (message) => worker?.postMessage(message);
  } else onPage();

  // Input is read on the window, so the fixed canvas never covers a link.
  const at = (e: MouseEvent) => ({ x: (e.clientX / host.clientWidth) * 2 - 1, y: 1 - (e.clientY / host.clientHeight) * 2 });
  const onLook = () => tell({ view: { still: still.matches, hidden: document.hidden, paused: document.documentElement.hasAttribute("data-paused") } });
  window.addEventListener("scroll", () => { tell({ view: { scroll: window.scrollY } }); fade(); }, { passive: true, signal });
  window.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") tell({ view: { pointer: { ...at(e), on: 1 } } }); }, { passive: true, signal });
  document.documentElement.addEventListener("pointerleave", (e) => tell({ view: { pointer: { ...at(e), on: 0 } } }), { signal });
  window.addEventListener("click", (e) => { if (!(e.target as Element).closest("a, button, input, textarea, label, dialog")) tell({ click: at(e) }); }, { signal });
  for (const name of EVENTS) window.addEventListener(`scene:${name}`, (e) => tell({ event: name, detail: (e as CustomEvent).detail }), { signal });
  window.addEventListener("scene:pause", onLook, { signal });
  document.addEventListener("visibilitychange", onLook, { signal });
  still.addEventListener("change", onLook, { signal });
  const observer = new ResizeObserver(() => { tell({ view: measure() }); fade(); });
  observer.observe(host);
  observer.observe(document.body);

  return () => {
    stopping.abort();
    observer.disconnect();
    if (worker) worker.terminate(); else tell({ stop: true });
    host.replaceChildren();
    labelHost.replaceChildren();
  };
}

export default function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js-scene"); // globals.css pins the sections only while this is set
    const off = () => { root.classList.remove("js-scene"); host.current!.parentElement!.dataset.off = ""; ScrollTrigger.refresh(); };
    const stop = start(host.current!, labels.current!, off);
    ScrollTrigger.refresh();
    return () => { stop(); root.classList.remove("js-scene"); };
  }, []);

  return (
    <div className="scene" aria-hidden="true">
      <div ref={host} className="scene-canvas" />
      <div ref={labels} className="scene-labels" />
    </div>
  );
}
