"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CaseDialog } from "@/components/case-dialog";
import { RevealText } from "@/components/ui/reveal-text";
import { cases } from "@/lib/cases";

/** Progress 0..1 through a pinned section. */
export function useProgress<T extends HTMLElement>(onUpdate: (p: number) => void) {
  const ref = useRef<T>(null);
  const latest = useRef(onUpdate);
  useEffect(() => { latest.current = onUpdate; });
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({ trigger: ref.current, start: "top top", end: "bottom bottom", onUpdate: (self) => latest.current(self.progress) });
    return () => trigger.kill();
  }, []);
  return ref;
}

type ChapterProps = {
  act: keyof typeof cases; side?: "end" | "wide"; tools: string; steps: string[]; stops?: number[];
  result?: string; note?: string; caption: string; links: { label: string; href: string }[]; children?: ReactNode;
};

/** One project: its 3D scene stays in place while the steps change. Without the scene everything is laid out at once. */
export function Chapter({ act, side, tools, steps, stops = [0.24, 0.62], result, note, caption, links, children }: ChapterProps) {
  const about = cases[act], { id, name } = about, all = Object.values(cases);
  const next = all[all.indexOf(about) + 1]?.id ?? "more-projects";
  const [step, setStep] = useState(0);
  const ref = useProgress<HTMLElement>((p) => setStep(stops.filter((s) => p >= s).length));

  return (
    <article id={id} ref={ref} className="chapter" data-act={act} data-step={step} data-side={side}>
      <div className="chapter-stage container">
        <div className="chapter-head">
          <RevealText as="h3" type="chars">{name}</RevealText>
          <p className="tools">{tools}</p>
        </div>
        <div className="chapter-body">
          <ol className="chapter-steps">{steps.map((s, i) => <li key={s} data-on={i === step || undefined}>{s}</li>)}</ol>
          {children}
        </div>
        <div className="chapter-foot">
          {result && <p className="result"><strong>{result}</strong> {note}</p>}
          <div className="links"><CaseDialog about={about} />{links.map((l) => <a key={l.href} href={l.href}>{l.label}<span className="visually-hidden"> for {name}</span></a>)}<a href={`#${next}`}>Next project</a></div>
          <p className="caption">{caption}</p>
        </div>
      </div>
    </article>
  );
}
