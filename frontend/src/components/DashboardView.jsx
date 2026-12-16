import { useState } from "react";
import {
  Plus,
  Search,
  Sparkles,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Trash2,
  ArrowRight,
  FolderOpen,
  Archive,
  RotateCcw,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatEngineLabel,
  getReadinessStyle,
  getStatusBadge,
} from "../utils/formatters";

const DOMAINS = ["all", "SaaS", "HealthTech", "FinTech", "E-Commerce", "EdTech", "Internal Ops", "Custom"];
const STATUSES = ["all", "draft", "analyzed", "approved", "archived"];

export default function DashboardView({
  projects,
  loading,
  filters,
  onFiltersChange,
  onOpenNewProject,
  onSelectProject,
  onDuplicateProject,
  onToggleArchive,
  onDeleteProject,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const activeProjects = projects.filter((p) => p.status !== "archived");
  const totalHours = activeProjects.reduce((sum, p) => sum + (p.estimation?.total_hours || 0), 0);
  const totalHighRisks = activeProjects.reduce((sum, p) => sum + (p.high_risks_count || 0), 0);
  const avgReadiness = activeProjects.length
    ? Math.round(activeProjects.reduce((sum, p) => sum + (p.readiness_score || 0), 0) / activeProjects.length)
    : 0;

  const domainCounts = activeProjects.reduce((acc, p) => {
    acc[p.domain] = (acc[p.domain] || 0) + 1;
    return acc;
  }, {});
  const maxDomainCount = Math.max(1, ...Object.values(domainCounts));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Scoping Portfolio Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Analyze raw client briefs, quantify engineering risk, and generate client-ready proposals.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewProject}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Analyze New Brief
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Scopes
            </span>
            <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{activeProjects.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {activeProjects.filter((p) => p.status === "approved").length} approved for delivery
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg. Readiness Score
            </span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{avgReadiness}/100</p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${avgReadiness}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pipeline Effort
            </span>
            <span className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{Math.round(totalHours)} hrs</p>
          <p className="mt-1 text-xs text-slate-500">Includes contingency buffers</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Open High Risks
            </span>
            <span className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{totalHighRisks}</p>
          <p className="mt-1 text-xs text-slate-500">High & critical items needing mitigation</p>
        </div>
      </div>

      {/* Domain Breakdown Strip */}
      {Object.keys(domainCounts).length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-800 mb-3">
            Active Portfolio by Domain
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(domainCounts).map(([dom, count]) => (
              <div key={dom} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{dom}</span>
                  <span className="text-slate-500">{count} project(s)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${(count / maxDomainCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            placeholder="Search by project title, client name, or domain..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by domain"
            value={filters.domain}
            onChange={(e) => onFiltersChange({ ...filters, domain: e.target.value })}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d === "all" ? "All Domains" : d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading / Empty / Project List */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="h-5 w-1/2 rounded bg-slate-200 mb-3" />
              <div className="h-4 w-1/3 rounded bg-slate-100 mb-6" />
              <div className="h-10 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No scoping projects match your view
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {filters.search || filters.status !== "all" || filters.domain !== "all"
              ? "Try clearing your search query or filter selections."
              : "Paste a raw client brief or load a realistic sample preset to generate requirements, risks, and cost estimates."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {(filters.search || filters.status !== "all" || filters.domain !== "all") && (
              <button
                type="button"
                onClick={() => onFiltersChange({ search: "", status: "all", domain: "all" })}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewProject}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Create New Scope
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {projects.map((proj) => {
            const readiness = getReadinessStyle(proj.readiness_score);
            const isConfirming = confirmDeleteId === proj.id;
            return (
              <div
                key={proj.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadge(
                            proj.status
                          )}`}
                        >
                          {proj.status}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {proj.domain}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatEngineLabel(proj.analysis_engine)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.id)}
                        className="text-left text-lg font-bold text-slate-900 hover:text-indigo-600 transition-colors line-clamp-1"
                      >
                        {proj.title}
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Client: <span className="font-medium text-slate-700">{proj.client_name}</span> • Updated{" "}
                        {formatDate(proj.updated_at)}
                      </p>
                    </div>

                    <div
                      className={`shrink-0 rounded-xl border px-3 py-1.5 text-center ${readiness.bg} ${readiness.border}`}
                    >
                      <span className={`block text-lg font-extrabold leading-none ${readiness.text}`}>
                        {proj.readiness_score}
                      </span>
                      <span className={`text-[10px] font-semibold uppercase ${readiness.text}`}>
                        Score
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="block text-slate-500">Est. Effort</span>
                      <span className="font-bold text-slate-900">
                        {proj.estimation?.total_hours?.toFixed(0) || 0} hrs
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Est. Budget</span>
                      <span className="font-bold text-slate-900">
                        {formatCurrency(proj.estimation?.estimated_cost)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">Schedule</span>
                      <span
                        className={`font-bold ${
                          proj.estimation?.is_timeline_feasible
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {proj.estimation?.projected_weeks || 0}w / {proj.target_timeline_weeks}w
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span>{proj.requirements_count} requirements</span>
                    <span>•</span>
                    <span className={proj.high_risks_count > 0 ? "text-rose-600 font-semibold" : ""}>
                      {proj.risks_count} risks ({proj.high_risks_count} high)
                    </span>
                    <span>•</span>
                    <span>{proj.unanswered_questions_count} open Qs</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj.id)}
                      title="Duplicate project"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(proj)}
                      title={proj.status === "archived" ? "Restore project" : "Archive project"}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {proj.status === "archived" ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" />
                          Archive
                        </>
                      )}
                    </button>
                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        title="Delete project"
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 transition-colors"
                  >
                    Open Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
