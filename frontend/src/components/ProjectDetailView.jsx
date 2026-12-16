import { useState } from "react";
import {
  ArrowLeft,
  FileText,
  ListChecks,
  ShieldAlert,
  HelpCircle,
  Calculator,
  Sparkles,
  Loader2,
} from "lucide-react";
import OverviewTab from "./OverviewTab";
import RequirementsTab from "./RequirementsTab";
import RisksTab from "./RisksTab";
import ClarificationsTab from "./ClarificationsTab";
import EstimatorTab from "./EstimatorTab";
import { getStatusBadge } from "../utils/formatters";

export default function ProjectDetailView({
  project,
  loading,
  analyzing,
  onBack,
  onSaveProject,
  onReanalyze,
  onExportDownload,
  onCopyProposal,
  onCreateRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
  onCreateRisk,
  onUpdateRisk,
  onDeleteRisk,
  onCreateClarification,
  onUpdateClarification,
  onDeleteClarification,
}) {
  const [activeTab, setActiveTab] = useState("overview");

  if (loading || !project) {
    return (
      <div className="space-y-4">
        <div className="h-12 w-1/3 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview & Stack", icon: FileText },
    {
      id: "requirements",
      label: `Requirements (${project.requirements?.length || 0})`,
      icon: ListChecks,
    },
    {
      id: "risks",
      label: `Risks (${project.risks?.length || 0})`,
      icon: ShieldAlert,
    },
    {
      id: "clarifications",
      label: `Client Q&A (${project.clarifications?.length || 0})`,
      icon: HelpCircle,
    },
    { id: "estimator", label: "Budget & Export", icon: Calculator },
  ];

  return (
    <div className="space-y-6">
      {/* Project Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{project.title}</h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadge(
                project.status
              )}`}
            >
              {project.status}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Client: <span className="font-semibold text-slate-800">{project.client_name}</span> •{" "}
            {project.domain} • {project.target_timeline_weeks}w target • {project.team_size} engineer(s)
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Project status"
            value={project.status}
            onChange={(e) => onSaveProject({ status: e.target.value })}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="draft">Status: Draft</option>
            <option value="analyzed">Status: Analyzed</option>
            <option value="approved">Status: Approved</option>
            <option value="archived">Status: Archived</option>
          </select>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => onReanalyze()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Re-Analyze Brief
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="no-print flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      {activeTab === "overview" && (
        <OverviewTab
          project={project}
          analyzing={analyzing}
          onSaveProject={onSaveProject}
          onReanalyze={onReanalyze}
        />
      )}
      {activeTab === "requirements" && (
        <RequirementsTab
          requirements={project.requirements || []}
          onCreateRequirement={onCreateRequirement}
          onUpdateRequirement={onUpdateRequirement}
          onDeleteRequirement={onDeleteRequirement}
        />
      )}
      {activeTab === "risks" && (
        <RisksTab
          risks={project.risks || []}
          onCreateRisk={onCreateRisk}
          onUpdateRisk={onUpdateRisk}
          onDeleteRisk={onDeleteRisk}
        />
      )}
      {activeTab === "clarifications" && (
        <ClarificationsTab
          clarifications={project.clarifications || []}
          onCreateClarification={onCreateClarification}
          onUpdateClarification={onUpdateClarification}
          onDeleteClarification={onDeleteClarification}
        />
      )}
      {activeTab === "estimator" && (
        <EstimatorTab
          project={project}
          onSaveProject={onSaveProject}
          onExportDownload={onExportDownload}
          onCopyProposal={onCopyProposal}
        />
      )}
    </div>
  );
}
