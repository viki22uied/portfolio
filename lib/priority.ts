/**
 * Port of the notification classifier from github.com/viki22uied/Deepworkai (tiny_ml.py, notification_classifier.py
 * and decide() in workflow_intelligence.py): keyword rules first, then TF-IDF with balanced logistic regression,
 * trained here in the browser on the project's own 45 starter messages. priority.test.ts holds it to the Python output.
 */
export type Priority = "HIGH" | "MEDIUM" | "LOW";
export type Decision = "DELIVER" | "HOLD" | "BATCH";

const TRAINING: Record<Priority, string[]> = {
  "HIGH": [
    "production is down site is not loading 500 errors",
    "URGENT: critical bug in prod blocking all users deploy asap",
    "build is broken can't deploy hotfix needed now",
    "security vulnerability found in main branch CVE exploit",
    "customer data breach detected investigate immediately",
    "payment gateway failing all transactions rejected",
    "p0 incident database unreachable service degraded",
    "server is on fire latency 10x all hands needed",
    "blocking issue sprint ends tomorrow need your review now",
    "PR review needed today release scheduled in 2 hours",
    "CEO needs this fixed before demo in 30 minutes",
    "client escalation SLA breach apology call at 3pm",
    "jira CRITICAL blocker assigned to you due today",
    "github PR urgent hotfix needs approval to merge",
    "your review is blocking our release please look now"
  ],
  "MEDIUM": [
    "PR review requested when you get a chance",
    "code review ready please take a look this week",
    "jira ticket assigned to you sprint 22",
    "reminder standup tomorrow at 10am",
    "design feedback needed on the new dashboard mockup",
    "can you check this bug when you have time",
    "new feature request added to backlog",
    "jenkins build succeeded on main branch",
    "weekly sync moved to Thursday at 2pm",
    "ticket updated status changed to in progress",
    "PR merged to develop branch",
    "deployment to staging complete ready for QA",
    "jira story points updated for next sprint",
    "github actions workflow failed on feature branch",
    "new jira epic created roadmap planning"
  ],
  "LOW": [
    "hey how are you doing",
    "happy birthday have a great day",
    "lunch today at 12:30 at the usual place",
    "FYI newsletter edition 42 is out",
    "interesting article about rust programming language",
    "watercooler anyone watching the game tonight",
    "random standup bot daily standup time",
    "spotify wrapped your 2024 stats are ready",
    "new emoji added to the workspace",
    "out of office auto reply will return monday",
    "fun friday zoom trivia at 4pm optional",
    "team lunch outing Friday sign up sheet",
    "github star on your repo",
    "your PR was automatically closed due to inactivity",
    "jira issue closed as won't fix"
  ]
};

const HIGH_RULES = [
  /\b(urgent|asap|critical|p0|p1|blocker|blocking|hotfix|incident|breach|down|broken|fire)\b/i,
  /\b(production|prod)\s+(down|broken|fail|error|unreachable)\b/i,
  /\b(review|approval|merge)\s+needed\s+(today|now|asap|immediately|urgent)\b/i,
  /\b(sla|breach|escalat|customer\s+data|security\s+vuln|cve)\b/i,
  /release\s+(in|scheduled|today|now|tonight|at\s+\d)/i,
  /\b(blocked|blocking)\s+.{0,30}(you|your|team|release|deploy)\b/i,
  /@(here|channel|everyone)\b/i,
];
const LOW_RULES = [
  /\b(lunch|birthday|trivia|fun\s+friday|watercooler|happy|congrats|fyi\b|newsletter|spotify)\b/i,
  /\b(auto[-\s]?reply|out[-\s]of[-\s]office|ooo|vacation)\b/i,
  /\b(standup\s+bot|daily\s+standup|scrum\s+bot)\b/i,
  /\b(won.?t\s+fix|closed\s+as|duplicate|auto[-\s]closed|stale)\b/i,
  /\b(new\s+emoji|team\s+lunch|happy\s+hour|optional|sign[-\s]up)\b/i,
  /^(dependabot|renovate|greenkeeper|snyk-bot|github-actions)\b/i,
  /\bbump\s+\S+\s+from\s+\S+\s+to\s+\S+/i,
];

const CLASSES: Priority[] = ["HIGH", "LOW", "MEDIUM"];
const C = 1.5, EPOCHS = 300, RATE = 0.5;

function features(text: string) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) ?? [];
  return [...words, ...words.slice(1).map((w, i) => `${words[i]} ${w}`)];
}

function train() {
  const docs = CLASSES.flatMap((label, y) => TRAINING[label].map((text) => ({ text, y })));
  const n = docs.length, k = CLASSES.length;
  const df = new Map<string, number>();
  for (const { text } of docs) for (const f of new Set(features(text))) df.set(f, (df.get(f) ?? 0) + 1);
  const vocab = new Map([...df.keys()].map((f, i) => [f, i]));
  const idf = [...df.values()].map((count) => Math.log((1 + n) / (1 + count)) + 1);

  const vector = (text: string): [number, number][] => {
    const tf = new Map<number, number>();
    for (const f of features(text)) {
      const i = vocab.get(f);
      if (i !== undefined) tf.set(i, (tf.get(i) ?? 0) + 1);
    }
    const v = [...tf].map(([i, count]): [number, number] => [i, (1 + Math.log(count)) * idf[i]]);
    const norm = Math.hypot(...v.map(([, x]) => x)) || 1;
    return v.map(([i, x]) => [i, x / norm]);
  };

  const w = CLASSES.map(() => new Float64Array(vocab.size));
  const b = CLASSES.map(() => 0);
  const proba = (x: [number, number][]) => {
    const z = w.map((row, j) => x.reduce((s, [f, v]) => s + row[f] * v, b[j]));
    const top = Math.max(...z);
    const e = z.map((v) => Math.exp(v - top));
    const sum = e.reduce((p, q) => p + q);
    return e.map((v) => v / sum);
  };

  const rows = docs.map(({ text, y }) => ({ x: vector(text), y }));
  const share = CLASSES.map((label) => n / (k * TRAINING[label].length));
  const decay = 1 / (C * n);
  for (let epoch = 0; epoch < EPOCHS; epoch++) {
    const gw = CLASSES.map(() => new Float64Array(vocab.size));
    const gb = CLASSES.map(() => 0);
    for (const { x, y } of rows) {
      const p = proba(x);
      for (let j = 0; j < k; j++) {
        const g = ((p[j] - (j === y ? 1 : 0)) * share[y]) / n;
        gb[j] += g;
        for (const [f, v] of x) gw[j][f] += g * v;
      }
    }
    for (let j = 0; j < k; j++) {
      for (let f = 0; f < vocab.size; f++) w[j][f] -= RATE * (gw[j][f] + decay * w[j][f]);
      b[j] -= RATE * gb[j];
    }
  }
  return (text: string) => proba(vector(text));
}

let model: ReturnType<typeof train> | undefined;

export type Verdict = { priority: Priority; confidence: number; by: "rule" | "model" | "unsure"; proba: Record<Priority, number> };

export function classify(text: string): Verdict {
  model ??= train();
  const [HIGH, LOW, MEDIUM] = model(text);
  const proba = { HIGH, MEDIUM, LOW };
  const clean = text.trim().toLowerCase();
  if (HIGH_RULES.some((r) => r.test(clean))) return { priority: "HIGH", confidence: 0.95, by: "rule", proba };
  if (LOW_RULES.some((r) => r.test(clean))) return { priority: "LOW", confidence: 0.9, by: "rule", proba };
  const confidence = Math.max(HIGH, MEDIUM, LOW);
  if (confidence < 0.6) return { priority: "MEDIUM", confidence, by: "unsure", proba };
  return { priority: CLASSES.find((c) => proba[c] === confidence)!, confidence, by: "model", proba };
}

export const urgency = (v: Pick<Verdict, "priority" | "confidence">) =>
  ({ HIGH: 0.85, MEDIUM: 0.5, LOW: 0.15 })[v.priority] * (0.6 + 0.4 * v.confidence);

/** The Focus Shield counts an interruption as costing at least this much. */
export const SHIELD_COST = 0.8;

/** decide() without the learned sender weight. Urgency alone fixes the priority there: only HIGH reaches 0.75, only LOW is under 0.3. */
export function decide(urgent: number, cost: number): Decision {
  if (urgent >= 0.75 || urgent > cost + 0.15) return "DELIVER";
  return urgent < 0.3 ? "BATCH" : "HOLD";
}
