import { useCallback, useEffect, useState } from "react";
import { Menu, ShieldCheck, RefreshCw } from "lucide-react";
import { api } from "./api/client";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import ProjectDetailView from "./components/ProjectDetailView";
import NewProjectModal from "./components/NewProjectModal";
import SettingsView from "./components/SettingsView";
import Toast from "./components/Toast";

export default function App() {
  const [activeView, setActiveView] = useState("dashboard"); // dashboard | project | settings
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [presets, setPresets] = useState([]);
  const [settings, setSettings] = useState(null);
  const [health, setHealth] = useState(null);

  const [filters, setFilters] = useState({ search: "", status: "all", domain: "all" });
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-1), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchProjects = useCallback(async () => {
    setLoadingList(true);
    setApiError("");
    try {
      const data = await api.listProjects(filters);
      setProjects(data);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoadingList(false);
    }
  }, [filters]);

  const bootstrap = useCallback(async () => {
    try {
      const [healthData, presetData, settingsData] = await Promise.all([
        api.getHealth(),
        api.getPresets(),
        api.getSettings(),
      ]);
      setHealth(healthData);
      setPresets(presetData);
      setSettings(settingsData);
    } catch {
      // Handled by list error state
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const openProject = async (projectId) => {
    setActiveView("project");
    setLoadingDetail(true);
    try {
      const detail = await api.getProject(projectId);
      setSelectedProject(detail);
    } catch (err) {
      addToast(err.message, "error");
      setActiveView("dashboard");
    } finally {
      setLoadingDetail(false);
    }
  };

  const refreshSelectedProject = async (projectId) => {
    const detail = await api.getProject(projectId);
    setSelectedProject(detail);
    await fetchProjects();
  };

  const handleCreateProject = async (payload) => {
    const created = await api.createProject(payload);
    addToast(
      payload.auto_analyze
        ? `Analyzed "${created.title}" (${created.requirements.length} requirements)`
        : `Created draft "${created.title}"`,
      "success"
    );
    await fetchProjects();
    setSelectedProject(created);
    setActiveView("project");
  };

  const handleDuplicateProject = async (projectId) => {
    try {
      const copy = await api.duplicateProject(projectId);
      addToast(`Duplicated "${copy.title}"`, "success");
      await fetchProjects();
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleToggleArchive = async (proj) => {
    const nextStatus = proj.status === "archived" ? "analyzed" : "archived";
    try {
      await api.updateProject(proj.id, { status: nextStatus });
      addToast(
        nextStatus === "archived" ? "Project archived" : "Project restored",
        "info"
      );
      await fetchProjects();
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      await api.deleteProject(projectId);
      addToast("Project deleted", "info");
      if (selectedProject?.id === projectId) {
        setSelectedProject(null);
        setActiveView("dashboard");
      }
      await fetchProjects();
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleSaveProject = async (updates) => {
    if (!selectedProject) return;
    try {
      const updated = await api.updateProject(selectedProject.id, updates);
      setSelectedProject(updated);
      addToast("Project updated", "success");
      await fetchProjects();
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleReanalyze = async () => {
    if (!selectedProject) return;
    setAnalyzing(true);
    try {
      const updated = await api.analyzeProject(selectedProject.id);
      setSelectedProject(updated);
      addToast(
        updated.fallback_notice
          ? "Analysis complete using fallback engine"
          : `Brief analyzed (${updated.requirements.length} requirements generated)`,
        updated.fallback_notice ? "warning" : "success"
      );
      await fetchProjects();
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExportDownload = async (format) => {
    if (!selectedProject) return;
    try {
      const text = await api.exportProjectText(selectedProject.id, format);
      const blob = new Blob([text], {
        type: format === "json" ? "application/json" : "text/markdown",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const slug = selectedProject.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      a.href = url;
      a.download = `${slug}-${format === "json" ? "scope.json" : "proposal.md"}`;
      a.click();
      URL.revokeObjectURL(url);
      addToast(`Exported ${format.toUpperCase()} proposal`, "success");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  const handleCopyProposal = async () => {
    if (!selectedProject) return;
    try {
      const md = await api.exportProjectText(selectedProject.id, "markdown");
      await navigator.clipboard.writeText(md);
      addToast("Markdown proposal copied to clipboard", "success");
    } catch (err) {
      addToast(err.message || "Clipboard copy failed", "error");
    }
  };

  const handleSaveSettings = async (data) => {
    try {
      const updated = await api.updateSettings(data);
      setSettings(updated);
      addToast("Workspace settings saved", "success");
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        selectedProjectId={selectedProject?.id}
        projects={projects}
        health={health}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigateDashboard={() => setActiveView("dashboard")}
        onSelectProject={openProject}
        onOpenNewProject={() => setNewModalOpen(true)}
        onNavigateSettings={() => setActiveView("settings")}
      />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            ScopeGuard AI
          </div>
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            + New
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {apiError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={fetchProjects}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {activeView === "dashboard" && (
            <DashboardView
              projects={projects}
              loading={loadingList}
              filters={filters}
              onFiltersChange={setFilters}
              onOpenNewProject={() => setNewModalOpen(true)}
              onSelectProject={openProject}
              onDuplicateProject={handleDuplicateProject}
              onToggleArchive={handleToggleArchive}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeView === "project" && (
            <ProjectDetailView
              project={selectedProject}
              loading={loadingDetail}
              analyzing={analyzing}
              onBack={() => setActiveView("dashboard")}
              onSaveProject={handleSaveProject}
              onReanalyze={handleReanalyze}
              onExportDownload={handleExportDownload}
              onCopyProposal={handleCopyProposal}
              onCreateRequirement={async (data) => {
                await api.createRequirement(selectedProject.id, data);
                addToast("Requirement added", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onUpdateRequirement={async (reqId, data) => {
                await api.updateRequirement(reqId, data);
                addToast("Requirement updated", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onDeleteRequirement={async (reqId) => {
                await api.deleteRequirement(reqId);
                addToast("Requirement removed", "info");
                await refreshSelectedProject(selectedProject.id);
              }}
              onCreateRisk={async (data) => {
                await api.createRisk(selectedProject.id, data);
                addToast("Risk logged", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onUpdateRisk={async (riskId, data) => {
                await api.updateRisk(riskId, data);
                addToast("Risk status updated", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onDeleteRisk={async (riskId) => {
                await api.deleteRisk(riskId);
                addToast("Risk deleted", "info");
                await refreshSelectedProject(selectedProject.id);
              }}
              onCreateClarification={async (data) => {
                await api.createClarification(selectedProject.id, data);
                addToast("Question added", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onUpdateClarification={async (qId, data) => {
                await api.updateClarification(qId, data);
                addToast("Client response saved", "success");
                await refreshSelectedProject(selectedProject.id);
              }}
              onDeleteClarification={async (qId) => {
                await api.deleteClarification(qId);
                addToast("Question removed", "info");
                await refreshSelectedProject(selectedProject.id);
              }}
            />
          )}

          {activeView === "settings" && (
            <SettingsView
              settings={settings}
              health={health}
              onSaveSettings={handleSaveSettings}
            />
          )}
        </main>
      </div>

      <NewProjectModal
        isOpen={newModalOpen}
        presets={presets}
        defaults={settings}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateProject}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
