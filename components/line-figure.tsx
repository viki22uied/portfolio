"use client";

import { useEffect, useRef, useState } from "react";
import { Branches, Dish, Hub, Riffle, Settle, Slow, Vault } from "@lucasmarkes/hairline/react";

const figures = { branches: Branches, dish: Dish, hub: Hub, riffle: Riffle, settle: Settle, slow: Slow, vault: Vault };
export type FigureName = keyof typeof figures;

/** Moves on its own while it is on screen, until the pointer takes over. */
export function LineFigure({ name, label }: { name: FigureName; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);
  const Figure = figures[name];

  useEffect(() => {
    let seen = false;
    const apply = () => setPlay(seen && !document.documentElement.hasAttribute("data-paused"));
    const observer = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; apply(); }, { threshold: 0.4 });
    observer.observe(ref.current!);
    window.addEventListener("scene:pause", apply);
    return () => { observer.disconnect(); window.removeEventListener("scene:pause", apply); };
  }, []);

  return <div ref={ref} className="line-figure"><Figure play={play} intensity={0.8} label={label} /></div>;
}
