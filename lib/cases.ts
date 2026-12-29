/** What stands behind each project scene. Every fact is from the project's own README. */
export type Case = { id: string; name: string; what: string; result: string; problem: string; method: string; outcome: string; limit: string; flow: string[] };

export const cases = {
  deepwork: {
    id: "deep-work-ai", name: "Deep Work AI", what: "Holds notifications while you focus", result: "Top 50, Logitech DevStudio",
    problem: "Notifications break your focus, and then it is hard to find your place again.",
    method: "A small model sorts each GitHub, Slack and Jira message as high, medium or low. The app holds messages while the focus shield is on. It also saves your windows and tabs, and the dial brings them back.",
    outcome: "A Top 50 project in the Logitech DevStudio Hackathon. The team was a semi-finalist.",
    limit: "It is a beta for Windows 10 and 11, and it needs a Logitech MX Creative Console.",
    flow: ["Keys and dial", "Logitech plugin", "App on your computer", "Priority model", "Inbox"],
  },
  paperpulse: {
    id: "paperpulse", name: "PaperPulse", what: "Loads, tests and ranks new arXiv papers", result: "1,700+ papers in the first run",
    problem: "arXiv publishes hundreds of new papers each day. Nobody can read them all.",
    method: "Airflow loads AI, maths and finance papers into Postgres each weekday. dbt builds the tables and tests them. Each paper gets a score for the usable information that it states.",
    outcome: "1,700+ papers in the first run and 26 data tests on every build. The ranking tool is on PyPI.",
    limit: "The score shows what a paper states, such as code and data. It does not show that the paper is right.",
    flow: ["arXiv", "Airflow", "Postgres", "dbt, 26 tests", "Scored papers"],
  },
  refresh: {
    id: "content-refresh", name: "Content Refresh Scoring", what: "Finds the web pages that will lose traffic", result: "0.75 AUC on unseen clients",
    problem: "An editor has 30,000 pages. Which ones must be fixed first?",
    method: "A model ranks the pages by the risk that they lose search traffic, and it gives a reason for each page. The test clients are never in the training data.",
    outcome: "0.75 AUC on the starter data, against 0.63 for a simple rule. On the full March data it was 0.85, against 0.68.",
    limit: "There are only 32 clients. A different split gave 0.61, so I do not trust one number alone.",
    flow: ["Page data", "Features", "Split by client", "Model", "Ranked list"],
  },
  plumbline: {
    id: "plumbline", name: "Plumbline", what: "Checks pricing models against known mathematics", result: "384 tests, 93% coverage",
    problem: "An AI tool can write a pricing model that runs without an error and still gives a wrong price.",
    method: "Six separate checks compare the model with reference engines: prices, put-call parity, Greeks, convergence, edge cases and arbitrage.",
    outcome: "It finds all five errors that I put in the broken sample model. The 384 tests cover 93% of the core.",
    limit: "It covers six types of contract. It checks a model; it does not trade or manage money.",
    flow: ["Your model", "Reference engines", "Six checks", "Score", "Report"],
  },
  crime: {
    id: "financial-crime", name: "Financial Crime Detection", what: "Finds money that goes round and comes back", result: "0.85 precision on real Bitcoin data",
    problem: "Illegal money moves through many accounts, and an analyst cannot read every payment.",
    method: "The pipeline finds circles by time and amount. Then rules and a trained model score each payment. The test uses only payments that come after the training data.",
    outcome: "0.85 precision at 0.72 recall on real Bitcoin transactions. All of the top 100 alerts were illicit.",
    limit: "After a dark market closed, recall fell from 85% to 2%. A model for real use must be trained again often.",
    flow: ["Payments", "Find circles", "Features", "Rules and model", "Alerts"],
  },
  aid: {
    id: "learning-aid", name: "LEARNING-AID", what: "Listens to speech and finds free lessons", result: "3 ms to search 50,000 vectors",
    problem: "You hear about a subject and want free lessons on it.",
    method: "Whisper writes the speech down. spaCy and KeyBERT pick out the key ideas. A vector search then compares their meaning with open sources such as Wikipedia and OpenStax.",
    outcome: "3 ms to search 50,000 vectors on a laptop. Ten seconds of speech take 1.7 seconds to write down.",
    limit: "A new database is empty until you collect material. Some licences do not allow commercial use.",
    flow: ["Speech", "Whisper", "Key ideas", "Vector search", "Free lessons"],
  },
} satisfies Record<string, Case>;
