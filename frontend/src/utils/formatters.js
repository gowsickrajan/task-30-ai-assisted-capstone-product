export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getReadinessStyle(score) {
  if (score >= 80) {
    return { text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", bar: "bg-emerald-500", label: "Ready" };
  }
  if (score >= 60) {
    return { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", bar: "bg-amber-500", label: "Needs Review" };
  }
  return { text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200", bar: "bg-rose-500", label: "High Ambiguity" };
}

export function getStatusBadge(status) {
  const map = {
    draft: "bg-slate-100 text-slate-700 border-slate-200",
    analyzed: "bg-indigo-50 text-indigo-700 border-indigo-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    archived: "bg-zinc-100 text-zinc-500 border-zinc-200",
  };
  return map[status] || map.draft;
}

export function getPriorityBadge(priority) {
  const map = {
    must_have: "bg-rose-50 text-rose-700 border-rose-200",
    should_have: "bg-amber-50 text-amber-700 border-amber-200",
    nice_to_have: "bg-sky-50 text-sky-700 border-sky-200",
  };
  return map[priority] || "bg-slate-100 text-slate-700 border-slate-200";
}

export function getSeverityBadge(severity) {
  const map = {
    critical: "bg-rose-100 text-rose-800 border-rose-300",
    high: "bg-orange-50 text-orange-700 border-orange-200",
    medium: "bg-amber-50 text-amber-700 border-amber-200",
    low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return map[severity] || map.medium;
}

export function formatEngineLabel(engine) {
  const map = {
    gemini: "Google Gemini AI",
    openai: "OpenAI GPT",
    heuristic: "Smart Heuristic NLP",
    heuristic_fallback: "Heuristic Fallback",
    pending: "Not Analyzed",
  };
  return map[engine] || engine;
}
