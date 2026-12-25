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
    const observer = new IntersectionObserver(([entry]) => setPlay(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className="line-figure"><Figure play={play} intensity={0.8} label={label} /></div>;
}
