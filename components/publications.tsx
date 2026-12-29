import type { ReactNode } from "react";
import { RevealText } from "@/components/ui/reveal-text";

/** A trip as the model sees it: the last 20 position pings, then a jump that it cannot rebuild. */
const pings = Array.from({ length: 20 }, (_, i) => [24 + i * 13.4, 150 - i * 4.2 + Math.sin(i * 0.8) * 13]);
const trip = (
  <svg viewBox="0 0 400 190" role="img" aria-label="Drawing of a trip: twenty position pings along a path inside a safe area, then one ping far outside it">
    <ellipse cx="160" cy="112" rx="150" ry="68" className="fig-area" />
    <polyline points={pings.map((p) => p.join()).join(" ")} className="fig-line" />
    {pings.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" className="fig-dot" />)}
    <line x1={pings[19][0]} y1={pings[19][1]} x2="362" y2="28" className="fig-jump" />
    <circle cx="362" cy="28" r="9" className="fig-alert" />
  </svg>
);

/** People on the left, jobs on the right, and the matches a recommender makes between them. */
const links = [[0, 1], [1, 0], [1, 2], [2, 2], [3, 4], [4, 3], [4, 5], [5, 5], [6, 6], [2, 4], [6, 5]];
const row = (i: number) => 17 + i * 26;
const match = (
  <svg viewBox="0 0 400 190" role="img" aria-label="Drawing of people on the left matched by lines to jobs on the right">
    {links.map(([a, b], i) => <path key={i} d={`M40 ${row(a)}C170 ${row(a)} 230 ${row(b)} 354 ${row(b)}`} className={i % 4 === 1 ? "fig-jump" : "fig-line"} />)}
    {Array.from({ length: 7 }, (_, i) => <g key={i}><circle cx="34" cy={row(i)} r="7" className="fig-dot" /><rect x="354" y={row(i) - 7} width="26" height="14" rx="2" className="fig-dot" /></g>)}
  </svg>
);

const papers: { title: string; venue: string; what: string; figure: ReactNode; link: { label: string; href: string } }[] = [
  {
    title: "Multi-purpose Smart Tourist Safety Monitoring and Incident Response System using AI, Geo-Fencing and Blockchain",
    venue: "IEEE CONIT 2026", figure: trip,
    what: "The model reads the last 20 position pings of a trip. When it cannot rebuild the movement, it sends an alert. I trained it on simulated trips.",
    link: { label: "Code for this paper", href: "https://github.com/viki22uied/Raksha" },
  },
  {
    title: "AI-Enhanced PGRKAM Employment Analytics Platform",
    venue: "IEEE ISAECT 2025", figure: match,
    what: "A recommender matches people to jobs. I tested it on 15,000 simulated users and 3,500 job adverts, so the gains are simulated too.",
    link: { label: "Read on IEEE Xplore", href: "https://doi.org/10.1109/ISAECT68904.2025.11318700" },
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
            {p.figure}
            <p>{p.what}</p>
            <p className="links"><a href={p.link.href}>{p.link.label}</a></p>
          </article>
        ))}
      </div>
    </section>
  );
}
