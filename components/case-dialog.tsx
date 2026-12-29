"use client";

import { useRef } from "react";
import type { Case } from "@/lib/cases";

/** The facts behind a scene: problem, method, result, limit and the path the data takes. */
export function CaseDialog({ about }: { about: Case }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current!.close();
  return (
    <>
      <button type="button" className="link-button" onClick={() => { ref.current!.showModal(); ref.current!.scrollTop = 0; }}>How it works<span className="visually-hidden">: {about.name}</span></button>
      <dialog ref={ref} className="case" aria-labelledby={`${about.id}-title`} onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="case-body">
          <h4 id={`${about.id}-title`}>{about.name}</h4>
          <ol className="flow" aria-label="Path of the data">{about.flow.map((f, i) => <li key={f} style={{ "--dot": `var(--heat-${i + 4})` } as React.CSSProperties}>{f}</li>)}</ol>
          <dl>
            <div><dt>Problem</dt><dd>{about.problem}</dd></div>
            <div><dt>Method</dt><dd>{about.method}</dd></div>
            <div><dt>Result</dt><dd>{about.outcome}</dd></div>
            <div><dt>Limit</dt><dd>{about.limit}</dd></div>
          </dl>
          <button type="button" className="btn btn--small" onClick={close}>Close</button>
        </div>
      </dialog>
    </>
  );
}
