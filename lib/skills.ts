export const skills = [
  { area: "MLOps", tools: ["Docker", "GitHub Actions", "FastAPI", "Drift detection", "Prometheus", "pytest"], used: ["PaperPulse", "Drift Monitor", "Financial Crime Detection"] },
  { area: "Data engineering", tools: ["SQL", "PostgreSQL", "dbt", "Airflow", "DuckDB"], used: ["PaperPulse", "Content Refresh Scoring"] },
  { area: "Machine learning", tools: ["scikit-learn", "Statistical testing", "Hugging Face", "LSTM models"], used: ["Content Refresh Scoring", "RakshaSetu"] },
  { area: "LLMs and search", tools: ["LLM APIs", "Whisper", "FAISS", "Qdrant", "Sentence embeddings"], used: ["Intent Divergence Engine", "LEARNING-AID"] },
  { area: "Languages", tools: ["Python", "SQL", "R", "C++"], used: ["Plumbline"] },
  { area: "Reporting", tools: ["Tableau", "Power BI", "Excel"], used: ["Financial Crime Detection"] },
];
/** Which area the pinned section shows at a given progress. */
export const skillAt = (p: number) => Math.min(skills.length - 1, Math.floor(p * skills.length));
