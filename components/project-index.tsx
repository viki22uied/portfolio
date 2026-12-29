import { RevealText } from "@/components/ui/reveal-text";
import { cases } from "@/lib/cases";

export function ProjectIndex() {
  return (
    <div className="index container">
      <RevealText as="h2" type="words" className="section-title">Work, with the test results</RevealText>
      <ol>
        {Object.values(cases).map((c) => (
          <li key={c.id}><a href={`#${c.id}`}><strong>{c.name}</strong><span>{c.what}</span><span className="index-result">{c.result}</span></a></li>
        ))}
      </ol>
    </div>
  );
}
