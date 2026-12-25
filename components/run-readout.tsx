"use client";

import { useEffect, useState } from "react";
import type { RunState } from "@/lib/acts/loss";

const HEAT = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Live numbers from the newest gradient descent run on the surface. Empty until the 3D scene is running. */
export function RunReadout() {
  const [run, setRun] = useState<RunState | null>(null);

  useEffect(() => {
    const onRun = (e: Event) => setRun((e as CustomEvent<RunState>).detail);
    window.addEventListener("scene:run", onRun);
    return () => window.removeEventListener("scene:run", onRun);
  }, []);

  if (!run) return null;
  const verdict = !run.done ? "Gradient descent, running" : run.reachedGlobal ? "Found the lowest point" : "Stuck in a local minimum";

  return (
    <div className="readout">
      <p className="readout-verdict">{verdict}</p>
      <dl>
        <div><dt>Step</dt><dd>{run.step}</dd></div>
        <div><dt>Loss</dt><dd>{run.loss.toFixed(3)}</dd></div>
      </dl>
      <p className="scale"><span>Low loss</span>{HEAT.map((n) => <i key={n} style={{ background: `var(--heat-${n})` }} aria-hidden="true" />)}<span>High</span></p>
      <button type="button" className="btn btn--small" onClick={() => window.dispatchEvent(new Event("scene:drop"))}>Drop a new run</button>
    </div>
  );
}
