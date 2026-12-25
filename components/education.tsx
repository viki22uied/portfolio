import { RevealText } from "@/components/ui/reveal-text";

const subjects = ["Data mining", "Data analytics", "Machine learning", "Neural networks", "Applied statistics"];

export function Education() {
  return (
    <section id="education" className="education">
      <div className="education-stage container">
        <div className="education-text">
          <h2 className="kicker" data-rise>Education</h2>
          <RevealText as="h3" type="words">B.Tech, Information Science and Technology</RevealText>
          <p className="lead" data-rise>AI and Data Science, Presidency University, Bengaluru</p>
          <p className="when" data-rise>Aug 2022 to Jul 2026, CGPA 7.76 out of 10</p>
        </div>
        <div className="drum">
          <ul>{[...subjects, ...subjects].map((s, i) => <li key={i} aria-hidden={i >= subjects.length || undefined} style={{ "--i": i } as React.CSSProperties}>{s}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
