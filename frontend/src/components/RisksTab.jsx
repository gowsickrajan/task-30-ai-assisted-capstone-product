import { useState } from "react";
import { Plus, ShieldAlert, Trash2, X } from "lucide-react";
import { getSeverityBadge } from "../utils/formatters";

const EMPTY_RISK = {
  title: "",
  description: "",
  category: "scope_ambiguity",
  severity: "medium",
  likelihood: "medium",
  mitigation: "",
};

export default function RisksTab({ risks, onCreateRisk, onUpdateRisk, onDeleteRisk }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_RISK);
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 3 || form.mitigation.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onCreateRisk({
        ...form,
        title: form.title.trim(),
        description: form.description.trim() || form.title.trim(),
        mitigation: form.mitigation.trim(),
      });
      setForm(EMPTY_RISK);
      setShowAdd(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-slate-900">
            {risks.length} Identified Risks
          </span>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            {risks.filter((r) => r.status === "open").length} Open
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Custom Risk
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Add Risk Item</h3>
            <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Risk title..."
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <select
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="low">Severity: Low</option>
              <option value="medium">Severity: Medium</option>
              <option value="high">Severity: High</option>
              <option value="critical">Severity: Critical</option>
            </select>
            <select
              value={form.likelihood}
              onChange={(e) => setForm({ ...form, likelihood: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="low">Likelihood: Low</option>
              <option value="medium">Likelihood: Medium</option>
              <option value="high">Likelihood: High</option>
            </select>
          </div>
          <textarea
            required
            minLength={5}
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Impact & context..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <textarea
            required
            minLength={5}
            rows={2}
            value={form.mitigation}
            onChange={(e) => setForm({ ...form, mitigation: e.target.value })}
            placeholder="Actionable mitigation plan..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white"
            >
              {submitting ? "Saving..." : "Save Risk"}
            </button>
          </div>
        </form>
      )}

      {risks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No risks logged yet.
        </div>
      ) : (
        <div className="space-y-3">
          {risks.map((risk) => (
            <div
              key={risk.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${getSeverityBadge(
                        risk.severity
                      )}`}
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {risk.severity}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      Likelihood: {risk.likelihood}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 capitalize">
                      {risk.category.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{risk.title}</h3>
                  <p className="text-sm text-slate-600">{risk.description}</p>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
                    <span className="font-bold">Mitigation:</span> {risk.mitigation}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label="Risk status"
                    value={risk.status}
                    onChange={(e) => onUpdateRisk(risk.id, { status: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="open">Open</option>
                    <option value="mitigated">Mitigated</option>
                    <option value="accepted">Accepted</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onDeleteRisk(risk.id)}
                    aria-label="Delete risk"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
