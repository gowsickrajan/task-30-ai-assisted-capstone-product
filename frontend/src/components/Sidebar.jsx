import {
  LayoutDashboard,
  PlusCircle,
  Settings,
  ShieldCheck,
  FolderKanban,
  X,
  Activity,
} from "lucide-react";

export default function Sidebar({
  activeView,
  selectedProjectId,
  projects,
  health,
  isOpen,
  onClose,
  onNavigateDashboard,
  onSelectProject,
  onOpenNewProject,
  onNavigateSettings,
}) {
  const navContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100 w-72">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <button
          type="button"
          onClick={onNavigateDashboard}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">
              ScopeGuard AI
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Engineering Scope Intelligence
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={() => {
            onOpenNewProject();
            onClose();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          New Scope Analysis
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 space-y-6">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onNavigateDashboard();
              onClose();
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeView === "dashboard"
                ? "bg-slate-800 text-white"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <LayoutDashboard className="h-4 w-4 text-indigo-400" />
            Portfolio Dashboard
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigateSettings();
              onClose();
            }}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeView === "settings"
                ? "bg-slate-800 text-white"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <Settings className="h-4 w-4 text-slate-400" />
            Workspace & AI Settings
          </button>
        </div>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Projects
            </span>
            <span className="text-xs text-slate-500">{projects.length}</span>
          </div>
          <div className="space-y-1">
            {projects.slice(0, 8).map((proj) => {
              const isSelected =
                activeView === "project" && selectedProjectId === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    onSelectProject(proj.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-indigo-600/20 text-indigo-200 border border-indigo-500/30"
                      : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FolderKanban className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate font-medium">{proj.title}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                    {proj.readiness_score}
                  </span>
                </button>
              );
            })}
            {projects.length === 0 && (
              <p className="px-3 py-2 text-xs text-slate-500">
                No projects yet. Create one above.
              </p>
            )}
          </div>
        </div>
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="rounded-xl bg-slate-800/70 p-3 text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              System Status
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                health?.database_connected ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
          </div>
          <p className="text-slate-400">
            API: {health?.status === "healthy" ? "Online" : "Checking..."}
          </p>
          <p className="text-slate-400">
            AI:{" "}
            {health?.gemini_configured
              ? "Gemini Active"
              : health?.openai_configured
                ? "OpenAI Active"
                : "Smart Heuristic Engine"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="no-print hidden lg:block lg:shrink-0">{navContent}</aside>

      {/* Mobile/Tablet drawer */}
      {isOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="relative z-50 flex">{navContent}</div>
        </div>
      )}
    </>
  );
}
