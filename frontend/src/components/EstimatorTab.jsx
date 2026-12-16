import { useEffect, useState } from "react";
import {
  Download,
  Copy,
  Printer,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export default function EstimatorTab({
  project,
  onSaveProject,
  onExportDownload,
  onCopyProposal,
}) {
  const [params, setParams] = useState({
    hourly_rate: project.hourly_rate,
    contingency_pct: project.contingency_pct,
    team_size: project.team_size,
    target_timeline_weeks: project.target_timeline_weeks,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setParams({
      hourly_rate: project.hourly_rate,
      contingency_pct: project.contingency_pct,
      team_size: project.team_size,
      target_timeline_weeks: project.target_timeline_weeks,
    });
  }, [project]);

  const est = project.estimation || {};
  const phases = project.phase_breakdown || [];

  const handleApplyParams = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProject({
        hourly_rate: Number(params.hourly_rate),
        contingency_pct: Number(params.contingency_pct),
        team_size: Number(params.team_size),
        target_timeline_weeks: Number(params.target_timeline_weeks),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feasibility Alert */}
      {est.base_hours > 0 && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
            est.is_timeline_feasible
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          {est.is_timeline_feasible ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          )}
          <div>
            <p className="font-bold">
              {est.is_timeline_feasible
                ? "Schedule Target is Feasible"
                : `Schedule Alert: Projected ${est.projected_weeks} weeks exceeds ${est.target_timeline_weeks}-week target`}
            </p>
            <p className="mt-0.5 opacity-90">
              {est.is_timeline_feasible
                ? `With ${params.team_size} engineer(s), projected delivery is ${est.projected_weeks} weeks against a ${est.target_timeline_weeks}-week goal.`
                : `Consider staffing ${est.recommended_team_size} engineer(s), deferring Nice-to-Have scope, or extending target timeline to ${Math.ceil(
                    est.projected_weeks
                  )} weeks.`}
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Base Effort</span>
          <p className="mt-1 text-2xl font-bold text-slate-900">{est.base_hours?.toFixed(1)}h</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Total w/ Buffer ({project.contingency_pct}%)
          </span>
          <p className="mt-1 text-2xl font-bold text-indigo-700">{est.total_hours?.toFixed(1)}h</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Projected Cost</span>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(est.estimated_cost)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold uppercase text-slate-500">Projected Timeline</span>
          <p className="mt-1 text-2xl font-bold text-slate-900">{est.projected_weeks} wks</p>
        </div>
      </div>

      {/* Parameter Simulator & Phase Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleApplyParams}
          className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            Adjust Pricing & Capacity
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Blended Rate ($/hr)
            </label>
            <input
              type="number"
              min={10}
              max={1000}
              value={params.hourly_rate}
              onChange={(e) => setParams({ ...params, hourly_rate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contingency Buffer ({params.contingency_pct}%)
            </label>
            <input
              type="range"
              min={0}
              max={40}
              step={5}
              value={params.contingency_pct}
              onChange={(e) => setParams({ ...params, contingency_pct: e.target.value })}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Team Size
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={params.team_size}
                onChange={(e) => setParams({ ...params, team_size: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Weeks
              </label>
              <input
                type="number"
                min={1}
                max={104}
                value={params.target_timeline_weeks}
                onChange={(e) => setParams({ ...params, target_timeline_weeks: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            {saving ? "Recalculating..." : "Recalculate & Save"}
          </button>
        </form>

        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Phase-by-Phase Effort Allocation</h3>
          {phases.length === 0 ? (
            <p className="text-sm text-slate-500">Add requirements or run analysis to compute phase allocation.</p>
          ) : (
            <div className="space-y-3.5">
              {phases.map((p) => (
                <div key={p.phase} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{p.phase}</span>
                    <span className="font-bold text-indigo-700">
                      {p.hours.toFixed(1)}h ({p.percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${p.percentage}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{p.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Client Export Actions */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-1">Client Proposal Export</h3>
        <p className="text-xs text-slate-500 mb-4">
          Download a structured scope proposal for client sign-off or copy directly into Notion/Docs.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onExportDownload("markdown")}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            <Download className="h-4 w-4" />
            Download Markdown (.md)
          </button>
          <button
            type="button"
            onClick={() => onExportDownload("json")}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download Spec (.json)
          </button>
          <button
            type="button"
            onClick={onCopyProposal}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-4 w-4" />
            Copy Proposal to Clipboard
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
