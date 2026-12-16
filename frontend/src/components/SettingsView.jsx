import { useEffect, useState } from "react";
import { Save, Shield, Server, Cpu, CheckCircle2, AlertCircle } from "lucide-react";

export default function SettingsView({ settings, health, onSaveSettings }) {
  const [form, setForm] = useState({
    default_hourly_rate: 95,
    default_contingency_pct: 15,
    default_team_size: 3,
    default_timeline_weeks: 8,
    preferred_ai_mode: "auto",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        default_hourly_rate: settings.default_hourly_rate,
        default_contingency_pct: settings.default_contingency_pct,
        default_team_size: settings.default_team_size,
        default_timeline_weeks: settings.default_timeline_weeks,
        preferred_ai_mode: settings.preferred_ai_mode,
      });
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        default_hourly_rate: Number(form.default_hourly_rate),
        default_contingency_pct: Number(form.default_contingency_pct),
        default_team_size: Number(form.default_team_size),
        default_timeline_weeks: Number(form.default_timeline_weeks),
        preferred_ai_mode: form.preferred_ai_mode,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Workspace & AI Engine Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure default estimation parameters and inspect server-side AI integration health.
        </p>
      </div>

      {/* Diagnostics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
            <Server className="h-4 w-4 text-indigo-600" />
            Backend & Database Status
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">API Service</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {health?.status || "unknown"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Database Connection</span>
              <span className="font-semibold text-slate-900">
                {health?.database_connected ? "Connected" : "Disconnected"}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
            <Cpu className="h-4 w-4 text-indigo-600" />
            Server AI Key Status (Masked)
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Google Gemini Key</span>
              <span className="inline-flex items-center gap-1 font-medium">
                {settings?.gemini_configured ? (
                  <span className="text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Configured
                  </span>
                ) : (
                  <span className="text-slate-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" /> Not set (.env)
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">OpenAI Key</span>
              <span className="inline-flex items-center gap-1 font-medium">
                {settings?.openai_configured ? (
                  <span className="text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Configured
                  </span>
                ) : (
                  <span className="text-slate-500 flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" /> Not set (.env)
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
        <Shield className="h-5 w-5 shrink-0 text-indigo-600 mt-0.5" />
        <div>
          <p className="font-semibold">Zero-Exposure Key Security</p>
          <p className="mt-0.5 text-indigo-800">
            API keys are read strictly on the backend from <code>.env</code> and are never exposed in
            frontend code or network responses. When no external key is present or an external API fails,
            ScopeGuard AI automatically falls back to its built-in Smart Heuristic NLP Engine.
          </p>
        </div>
      </div>

      {/* Persistent Defaults Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <h2 className="text-base font-bold text-slate-900">Default Scoping Parameters</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Hourly Rate (USD)
            </label>
            <input
              type="number"
              min={10}
              max={1000}
              step="1"
              value={form.default_hourly_rate}
              onChange={(e) => setForm({ ...form, default_hourly_rate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Contingency Buffer (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              step="1"
              value={form.default_contingency_pct}
              onChange={(e) => setForm({ ...form, default_contingency_pct: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Team Size (Engineers)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={form.default_team_size}
              onChange={(e) => setForm({ ...form, default_team_size: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Target Timeline (Weeks)
            </label>
            <input
              type="number"
              min={1}
              max={104}
              value={form.default_timeline_weeks}
              onChange={(e) => setForm({ ...form, default_timeline_weeks: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Preferred AI Analysis Mode
          </label>
          <select
            value={form.preferred_ai_mode}
            onChange={(e) => setForm({ ...form, preferred_ai_mode: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="auto">Auto (Use configured LLM key, else Smart Heuristic)</option>
            <option value="heuristic">Smart Heuristic NLP Engine Only (Offline / Deterministic)</option>
            <option value="gemini">Google Gemini (with Heuristic Fallback)</option>
            <option value="openai">OpenAI GPT (with Heuristic Fallback)</option>
          </select>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Workspace Defaults"}
          </button>
        </div>
      </form>
    </div>
  );
}
