import { useState } from "react";
import { Sparkles, Layers, Save, Loader2, AlertCircle } from "lucide-react";
import { formatEngineLabel, getReadinessStyle } from "../utils/formatters";

export default function OverviewTab({
  project,
  analyzing,
  onSaveProject,
  onReanalyze,
}) {
  const [editingBrief, setEditingBrief] = useState(false);
  const [briefText, setBriefText] = useState(project.raw_brief);
  const [summaryText, setSummaryText] = useState(project.summary);
  const [saving, setSaving] = useState(false);

  const readiness = getReadinessStyle(project.readiness_score);
  const archEntries = Object.entries(project.architecture || {});

  const handleSaveBrief = async () => {
    if (briefText.trim().length < 20) return;
    setSaving(true);
    try {
      await onSaveProject({ raw_brief: briefText.trim(), summary: summaryText.trim() });
      setEditingBrief(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {project.fallback_notice && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">Fallback Engine Used</p>
            <p className="mt-0.5 text-amber-800">{project.fallback_notice}</p>
          </div>
        </div>
      )}

      {/* Executive Summary + Readiness Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Executive Scope Summary</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              {formatEngineLabel(project.analysis_engine)}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {project.summary || "Click 'Re-Analyze Brief' to generate an executive summary and structured scope."}
          </p>
        </div>

        <div className={`rounded-2xl border p-6 shadow-sm ${readiness.bg} ${readiness.border}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${readiness.text}`}>
              Scope Readiness
            </span>
            <span className={`rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold ${readiness.text}`}>
              {readiness.label}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className={`text-4xl font-extrabold ${readiness.text}`}>
              {project.readiness_score}
            </span>
            <span className={`text-sm font-medium ${readiness.text}`}>/ 100</span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-white/70 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${readiness.bar}`}
              style={{ width: `${project.readiness_score}%` }}
            />
          </div>
          <p className={`mt-3 text-xs leading-relaxed ${readiness.text}`}>
            Improves as requirements are approved, client questions are answered, and high risks are mitigated.
          </p>
        </div>
      </div>

      {/* Recommended Architecture */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Recommended Technical Architecture</h2>
        </div>
        {archEntries.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {archEntries.map(([layer, recommendation]) => (
              <div
                key={layer}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                  {layer.replace("_", " ")}
                </span>
                <p className="text-sm font-medium text-slate-800 leading-snug">
                  {recommendation}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Run brief analysis to generate a tailored tech stack.</p>
        )}
      </div>

      {/* Client Brief Source */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Original Client Brief</h2>
            <p className="text-xs text-slate-500">
              Update the raw brief anytime and re-run AI analysis to regenerate scope items.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!editingBrief ? (
              <button
                type="button"
                onClick={() => {
                  setBriefText(project.raw_brief);
                  setSummaryText(project.summary);
                  setEditingBrief(true);
                }}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Brief
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditingBrief(false)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving || briefText.trim().length < 20}
                  onClick={handleSaveBrief}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            )}
            <button
              type="button"
              disabled={analyzing}
              onClick={() => onReanalyze()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Re-Analyze Brief
                </>
              )}
            </button>
          </div>
        </div>

        {editingBrief ? (
          <div className="space-y-3">
            <textarea
              rows={5}
              value={briefText}
              onChange={(e) => setBriefText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
            />
            {briefText.trim().length < 20 && (
              <p className="text-xs text-rose-600">Brief must contain at least 20 characters.</p>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
            {project.raw_brief}
          </div>
        )}
      </div>
    </div>
  );
}
