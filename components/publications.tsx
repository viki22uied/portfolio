import { RevealText } from "@/components/ui/reveal-text";

const papers = [
  {
    title: "Multi-purpose Smart Tourist Safety Monitoring and Incident Response System using AI, Geo-Fencing and Blockchain",
    venue: "IEEE CONIT 2026", link: { label: "Code for this paper", href: "https://github.com/viki22uied/Raksha" },
  },
  {
    title: "AI-Enhanced PGRKAM Employment Analytics Platform",
    venue: "IEEE ISAECT 2025", link: { label: "Read on IEEE Xplore", href: "https://doi.org/10.1109/ISAECT68904.2025.11318700" },
  },
];

export function Publications() {
  return (
    <section id="publications" className="papers container">
      <RevealText as="h2" type="words" className="section-title">Two IEEE papers, first author</RevealText>
      <div className="paper-table">
        {papers.map((p) => (
          <article key={p.title} className="paper">
            <p>{p.venue}</p>
            <h3>{p.title}</h3>
            <i aria-hidden="true" />
            <p className="links"><a href={p.link.href}>{p.link.label}</a></p>
          </article>
        ))}
      </div>
    </section>
  );
}
