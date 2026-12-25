"use client";

import { useState } from "react";
import { Chapter } from "@/components/chapter";
import { SHIELD_COST, classify, decide, urgency, type Verdict } from "@/lib/priority";

const FIRST_MESSAGE = "production is down"; // the scene starts with the same one
const OUTCOME = { DELIVER: "let through", HOLD: "held for a break", BATCH: "batched for later" };
const percent = (p: number) => `${Math.round(p * 100)}%`;

function reason({ by, proba, confidence }: Verdict) {
  if (by === "rule") return "An urgent or social keyword decided it before the model was asked.";
  if (by === "model") return `The model was ${percent(confidence)} sure.`;
  const lean = proba.HIGH === confidence ? "high" : proba.LOW === confidence ? "low" : "medium";
  return `The model leaned ${lean} at ${percent(confidence)}, under its 60% bar, so it stays medium.`;
}

export function DeepWork() {
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const read = (text: string) => {
    const next = classify(text);
    setVerdict(next);
    window.dispatchEvent(new CustomEvent("scene:message", { detail: { text, verdict: next } }));
  };

  return (
    <Chapter
      act="deepwork" name="Deep Work AI" tools="Focus plugin for the Logitech MX Creative Console. Python, SQLite, Node.js"
      steps={["Holds GitHub, Slack and Jira notifications while you focus", "Scores each one, then holds it or lets it through", "Turn the dial to go back through your day"]}
      stops={[0.28, 0.63]}
      caption="The real app, showing its own sample data"
      links={[{ label: "Code", href: "https://github.com/viki22uied/Deepworkai" }]}
    >
      <div className="try">
        <label htmlFor="try-message">Try a message. It stays in your browser</label>
        <input id="try-message" type="text" maxLength={140} autoComplete="off" placeholder={FIRST_MESSAGE} onFocus={() => verdict ?? read(FIRST_MESSAGE)} onChange={(e) => read(e.target.value.trim() || FIRST_MESSAGE)} />
        <p role="status">
          {verdict && <><strong>{verdict.priority[0] + verdict.priority.slice(1).toLowerCase()}, {OUTCOME[decide(urgency(verdict), SHIELD_COST)]}</strong> {reason(verdict)}</>}
        </p>
      </div>
    </Chapter>
  );
}
