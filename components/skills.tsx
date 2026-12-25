"use client";

import { useState } from "react";
import { useProgress } from "@/components/chapter";
import { RevealText } from "@/components/ui/reveal-text";
import { skillAt, skills } from "@/lib/skills";

export function Skills() {
  const [active, setActive] = useState(0);
  const ref = useProgress<HTMLElement>((p) => setActive(skillAt(p)));

  return (
    <section id="skills" ref={ref} className="chapter skills" data-act="skills">
      <div className="chapter-stage container">
        <RevealText as="h2" type="words">Skills, and where I used them</RevealText>
        <ol className="skill-list">
          {skills.map((s, i) => (
            <li key={s.area} data-on={i === active || undefined}>
              <h3>{s.area}</h3>
              <div><p>{s.tools.join(", ")}</p><p className="tools">Used in {s.used.join(", ")}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
