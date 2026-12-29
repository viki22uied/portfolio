const summary =
  "I make practical machine learning and data tools, either to learn a new area or to solve a problem I ran into myself. Then I check them hard: held-out clients, reference engines, leakage checks, and a plain note on what still fails.";

export function About() {
  return (
    <section id="about" className="about" data-act="checks">
      <div className="container">
        <h2 className="visually-hidden">About</h2>
        <p className="statement">
          {summary.split(" ").map((w, i) => <span key={i}>{w} </span>)}
        </p>
      </div>
    </section>
  );
}
