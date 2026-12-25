"use client";

import { useState } from "react";
import { useProgress } from "@/components/chapter";
import { RevealText } from "@/components/ui/reveal-text";

const roles = [
  {
    when: "Jul to Sep 2026", role: "Machine Learning Intern", org: "FlyRank AI, remote",
    points: [
      "Built content opportunity scoring notebooks on search data with DuckDB and Hugging Face datasets, including leakage checks and a baseline comparison.",
      "Completed 33 assignments across the AI Fluency and Machine Learning tracks, including a capstone project.",
    ],
  },
  {
    when: "May 2026 to now", role: "Research Consultant Program, Gold tier", org: "WorldQuant BRAIN, remote",
    points: [
      "Submitted 70+ alphas (quantitative trading models), each screened with correlation, robustness and turnover checks.",
      "Placed in the top 20% in Stage 1 of the International Quant Championship 2026 and advanced to Stage 2.",
    ],
  },
];

export function Timeline() {
  const [active, setActive] = useState(0);
  const ref = useProgress<HTMLElement>((p) => setActive(p > 0.5 ? 1 : 0));
  return (
    <section id="experience" ref={ref} className="chapter roles" data-act="threads">
      <div className="chapter-stage container">
        <h2 className="visually-hidden">Experience</h2>
        {roles.map((r, i) => (
          <article key={r.org} className="role" data-on={i === active || undefined}>
            <p className="when">{r.when}</p>
            <RevealText as="h3" type="words">{r.role}</RevealText>
            <p className="org">{r.org}</p>
            <ul>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}
