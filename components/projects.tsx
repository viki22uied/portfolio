import { Suspense } from "react";
import { Chapter } from "@/components/chapter";
import { DeepWork } from "@/components/deepwork";
import { ProjectIndex } from "@/components/project-index";
import { LineFigure, type FigureName } from "@/components/line-figure";
import { RevealText } from "@/components/ui/reveal-text";

const gh = (repo: string) => `https://github.com/viki22uied/${repo}`;

const more: { name: string; repo: string; what: string; tools: string; figure: FigureName; label: string }[] = [
  { name: "RakshaSetu", repo: "Raksha", what: "Tourist safety system; an LSTM autoencoder flags unusual movement", tools: "Keras, TypeScript, MongoDB", figure: "dish", label: "Line drawing of a dish that turns to follow the pointer" },
  { name: "Intent Divergence Engine", repo: "intent-divergence-engine", what: "Tests whether AI-written code does what the request asked for", tools: "LLM APIs, Hypothesis, GitHub Actions", figure: "branches", label: "Line drawing of a branch that leaves the main line and comes back" },
  { name: "Drift Monitor", repo: "silent", what: "Tells you when the data going into a model has changed", tools: "FastAPI, SciPy, scikit-learn", figure: "riffle", label: "Line drawing of a tray of cards; one card stands up from the rest" },
  { name: "Invoice Review OpenEnv", repo: "Open", what: "Benchmark that scores AI agents on invoice and procurement review", tools: "OpenEnv, Python, Docker", figure: "slow", label: "Line drawing of crates passing through a checking gate" },
  { name: "Project Rainfall", repo: "project-rainfall", what: "Crime data platform with entity resolution, case clustering and an audit trail", tools: "Python, Node.js, Zoho Catalyst", figure: "hub", label: "Line drawing of tiles linked to one centre" },
  { name: "Aadhya", repo: "Aadhya", what: "Wealth advisor chat where the LLM talks and tested code does every calculation", tools: "Groq, FastAPI, Next.js", figure: "vault", label: "Line drawing of a vault door with a turning dial" },
  { name: "People’s Priorities", repo: "Priorities", what: "Groups citizen reports in many languages into ranked local priorities", tools: "Gemini, FastAPI, Firestore", figure: "settle", label: "Line drawing of loose tiles that settle into a tree" },
];

// Every number here is taken from the project's own README.
export function Projects() {
  return (
    <section id="projects" aria-label="Projects">
      <Suspense><ProjectIndex /></Suspense>
      <Suspense><DeepWork /></Suspense>
      <Suspense><Chapter
        act="paperpulse" side="end" tools="Python, Postgres, dbt, Airflow, Docker, GitHub Actions"
        steps={["Loads new arXiv papers into Postgres every weekday", "Runs 26 data tests on every build", "Ranks the papers by your interests"]}
        stops={[0.24, 0.62]}
        result="1,700+ papers" note="loaded in the first run" caption="One sheet for each of 1,700 papers"
        links={[{ label: "Code", href: gh("PaperPulse") }, { label: "PyPI package", href: "https://pypi.org/project/paperpulse/" }]}
      /></Suspense>
      <Suspense><Chapter
        act="refresh" tools="scikit-learn, pandas, DuckDB"
        steps={["Starts with 30,000 web pages", "Scores the risk that each one loses search traffic", "Tells an editor which to fix first"]}
        stops={[0.24, 0.6]}
        result="0.75 AUC" note="on clients the model had never seen, against 0.63 for a simple rule. A different client split gave 0.61, and the report says so."
        caption="One dot per page. Positions are generated to overlap as a 0.75 AUC does"
        links={[{ label: "Code", href: gh("ML") }, { label: "Full report", href: `${gh("ML")}/blob/main/work/capstone_report.md` }]}
      /></Suspense>
      <Suspense><Chapter
        act="plumbline" side="wide" tools="Python, C++, FastAPI, Docker"
        steps={["Takes a model that prices derivatives", "Checks it against known mathematics", "Explains each failure in plain language"]}
        stops={[0.26, 0.74]}
        result="384 tests" note="with 93% coverage of the core, on Linux, macOS and Windows"
        caption="One weight for each test. They hang at Black-Scholes prices; I moved a few to show a failure"
        links={[{ label: "Code", href: gh("plumbline") }]}
      /></Suspense>
      <Suspense><Chapter
        act="crime" tools="scikit-learn, NetworkX, Flask, Docker, Prometheus, Tableau"
        steps={["Follows payments from account to account", "Finds money that goes round and comes back", "Scores every payment with a trained model", "Gives each alert to an analyst, with the facts"]}
        stops={[0.28, 0.62, 0.86]}
        result="0.85 precision" note="at 0.72 recall on later, real Bitcoin transactions. After a dark market closed, recall fell to 2%."
        caption="Generated payments. The wall shows the Bitcoin result"
        links={[{ label: "Code", href: gh("Financial-Crime-Detection-Pipeline") }]}
      /></Suspense>
      <Suspense><Chapter
        act="aid" side="end" tools="Whisper, spaCy, KeyBERT, FAISS, Qdrant, FastAPI, Next.js"
        steps={["Listens to speech", "Writes it down and picks out the key ideas", "Finds free lessons on the same subject by meaning"]}
        stops={[0.2, 0.56]}
        result="3 ms" note="to search 50,000 vectors on a laptop. Ten seconds of speech take 1.7 seconds to write down."
        caption="50,000 dots. The sound is the project’s own test recording (Mini LibriSpeech, CC BY 4.0); the search runs over generated points"
        links={[{ label: "Code", href: gh("LEARNING-AID") }]}
      /></Suspense>
      <div id="more-projects" className="gallery">
        <div className="gallery-stage">
          <RevealText as="h3" type="words" className="container section-title">More AI and ML projects</RevealText>
          <ul className="gallery-row">
            {more.map((p) => (
              <li key={p.repo}>
                <a href={gh(p.repo)}>
                  <LineFigure name={p.figure} label={p.label} />
                  <span className="gallery-name">{p.name}</span>
                  <span>{p.what}</span>
                  <span className="tools">{p.tools}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
