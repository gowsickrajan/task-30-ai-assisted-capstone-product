import { useEffect, useState } from "react";
import { X, Sparkles, Upload, Loader2, FileText } from "lucide-react";

const DOMAIN_OPTIONS = ["SaaS", "HealthTech", "FinTech", "E-Commerce", "EdTech", "Internal Ops", "Custom"];

export default function NewProjectModal({
  isOpen,
  presets,
  defaults,
  onClose,
  onCreate,
}) {
  const [form, setForm] = useState({
    title: "",
    client_name: "",
    domain: "SaaS",
    raw_brief: "",
    target_timeline_weeks: 8,
    team_size: 3,
    hourly_rate: 95,
    contingency_pct: 15,
    auto_analyze: true,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError("");
      setForm({
        title: "",
        client_name: "",
        domain: "SaaS",
        raw_brief: "",
        target_timeline_weeks: defaults?.default_timeline_weeks ?? 8,
        team_size: defaults?.default_team_size ?? 3,
        hourly_rate: defaults?.default_hourly_rate ?? 95,
        contingency_pct: defaults?.default_contingency_pct ?? 15,
        auto_analyze: true,
      });
    }
  }, [isOpen, defaults]);

  if (!isOpen) return null;

  const handleLoadPreset = (preset) => {
    setError("");
    setForm((prev) => ({
      ...prev,
      title: preset.title,
      client_name: preset.client_name,
      domain: preset.domain,
      target_timeline_weeks: preset.target_timeline_weeks,
      team_size: preset.team_size,
      raw_brief: preset.raw_brief,
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setError("Uploaded brief file must be under 200KB.");
      return;
    }
    const text = await file.text();
    setForm((prev) => ({
      ...prev,
      title: prev.title || file.name.replace(/\.(txt|md)$/i, ""),
      raw_brief: text.trim(),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      setError("Project title must be at least 3 characters.");
      return;
    }
    if (form.client_name.trim().length < 2) {
      setError("Client name must be at least 2 characters.");
      return;
    }
    if (form.raw_brief.trim().length < 20) {
      setError("Please provide at least 20 characters in the client brief for meaningful analysis.");
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        ...form,
        title: form.title.trim(),
        client_name: form.client_name.trim(),
        raw_brief: form.raw_brief.trim(),
        target_timeline_weeks: Number(form.target_timeline_weeks),
        team_size: Number(form.team_size),
        hourly_rate: Number(form.hourly_rate),
        contingency_pct: Number(form.contingency_pct),
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to create project.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">New AI Scope Analysis</h2>
            <p className="text-xs text-slate-500">
              Paste a client brief, upload a .txt/.md file, or start from a sample preset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Sample Presets */}
          {presets?.length > 0 && (
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-indigo-500" />
                  Try Sample Client Brief
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  Upload .txt/.md
                  <input
                    type="file"
                    accept=".txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadPreset(preset)}
                    className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors"
                  >
                    {preset.domain}: {preset.title.split(" ").slice(0, 3).join(" ")}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Telehealth Booking Portal"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Client Name *
              </label>
              <input
                type="text"
                required
                value={form.client_name}
                onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                placeholder="e.g., Acme Health Corp"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Domain
              </label>
              <select
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {DOMAIN_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Weeks
              </label>
              <input
                type="number"
                min={1}
                max={104}
                value={form.target_timeline_weeks}
                onChange={(e) => setForm({ ...form, target_timeline_weeks: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Team Size
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={form.team_size}
                onChange={(e) => setForm({ ...form, team_size: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rate ($/hr)
              </label>
              <input
                type="number"
                min={10}
                max={1000}
                value={form.hourly_rate}
                onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Raw Client Brief / Notes *
              </label>
              <span className="text-[11px] text-slate-400">
                {form.raw_brief.length} chars
              </span>
            </div>
            <textarea
              required
              rows={6}
              value={form.raw_brief}
              onChange={(e) => setForm({ ...form, raw_brief: e.target.value })}
              placeholder="Paste the client's email, RFP notes, feature wishes, integrations, compliance needs, and deadline..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.auto_analyze}
              onChange={(e) => setForm({ ...form, auto_analyze: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Run AI Scope & Risk Analysis immediately after creating project
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Brief...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Create & Analyze
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
