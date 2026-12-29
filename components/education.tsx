import { RevealText } from "@/components/ui/reveal-text";

export function Education() {
  return (
    <section id="education" className="education" data-act="galton">
      <div className="education-stage container">
        <h2 className="kicker" data-rise>Education</h2>
        <RevealText as="h3" type="words">B.Tech, Information Science and Technology</RevealText>
        <p className="lead" data-rise>AI and Data Science, Presidency University, Bengaluru</p>
        <p className="when" data-rise>Aug 2022 to Jul 2026, CGPA 7.76 out of 10</p>
        <p data-rise>Data mining, data analytics, machine learning, neural networks and applied statistics.</p>
      </div>
    </section>
  );
}
