import { useState } from "react";
import { Plus, CheckCircle2, Circle, Trash2, Pencil, X, Check } from "lucide-react";
import { getPriorityBadge } from "../utils/formatters";

const EMPTY_REQ = {
  title: "",
  description: "",
  category: "functional",
  priority: "must_have",
  acceptance_criteria: "",
  estimated_hours: 12,
};

export default function RequirementsTab({
  requirements,
  onCreateRequirement,
  onUpdateRequirement,
  onDeleteRequirement,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [newReq, setNewReq] = useState(EMPTY_REQ);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [filterCat, setFilterCat] = useState("all");
  const [submitting, setSubmitting] = useState(false);

  const filtered = requirements.filter((r) => filterCat === "all" || r.category === filterCat);
  const totalHours = requirements.reduce((s, r) => s + Number(r.estimated_hours || 0), 0);
  const approvedCount = requirements.filter((r) => r.is_approved).length;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (newReq.title.trim().length < 3 || newReq.description.trim().length < 5) return;
    setSubmitting(true);
    try {
      await onCreateRequirement({
        ...newReq,
        title: newReq.title.trim(),
        description: newReq.description.trim(),
        acceptance_criteria: newReq.acceptance_criteria.trim(),
        estimated_hours: Number(newReq.estimated_hours),
      });
      setNewReq(EMPTY_REQ);
      setShowAdd(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (reqId) => {
    await onUpdateRequirement(reqId, {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      category: editForm.category,
      priority: editForm.priority,
      acceptance_criteria: editForm.acceptance_criteria.trim(),
      estimated_hours: Number(editForm.estimated_hours),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-bold text-slate-900">
            {requirements.length} Requirements ({totalHours.toFixed(1)}h base)
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            {approvedCount}/{requirements.length} Approved
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter requirements by category"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Categories</option>
            <option value="functional">Functional</option>
            <option value="non_functional">Non-Functional</option>
            <option value="security">Security</option>
            <option value="integration">Integration</option>
          </select>
          <button
            type="button"
            onClick={() => setShowAdd(!showAdd)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Requirement
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">New Requirement / User Story</h3>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              minLength={3}
              value={newReq.title}
              onChange={(e) => setNewReq({ ...newReq, title: e.target.value })}
              placeholder="Requirement title..."
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <select
              value={newReq.category}
              onChange={(e) => setNewReq({ ...newReq, category: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="functional">Functional</option>
              <option value="non_functional">Non-Functional</option>
              <option value="security">Security</option>
              <option value="integration">Integration</option>
            </select>
            <select
              value={newReq.priority}
              onChange={(e) => setNewReq({ ...newReq, priority: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="must_have">Must-Have</option>
              <option value="should_have">Should-Have</option>
              <option value="nice_to_have">Nice-to-Have</option>
            </select>
          </div>
          <textarea
            required
            minLength={5}
            rows={2}
            value={newReq.description}
            onChange={(e) => setNewReq({ ...newReq, description: e.target.value })}
            placeholder="Describe user behavior or technical specification..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={newReq.acceptance_criteria}
              onChange={(e) => setNewReq({ ...newReq, acceptance_criteria: e.target.value })}
              placeholder="Acceptance criteria (optional)..."
              className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0.5}
              max={500}
              step="0.5"
              value={newReq.estimated_hours}
              onChange={(e) => setNewReq({ ...newReq, estimated_hours: e.target.value })}
              placeholder="Hours"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              {submitting ? "Adding..." : "Save Requirement"}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No requirements in this category yet. Click &ldquo;Add Requirement&rdquo; or run brief analysis.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const isEditing = editingId === req.id;
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-300"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                      />
                      <select
                        value={editForm.priority}
                        onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                        className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-sm"
                      >
                        <option value="must_have">Must-Have</option>
                        <option value="should_have">Should-Have</option>
                        <option value="nice_to_have">Nice-to-Have</option>
                      </select>
                      <input
                        type="number"
                        min={0.5}
                        step="0.5"
                        value={editForm.estimated_hours}
                        onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={editForm.acceptance_criteria}
                      onChange={(e) =>
                        setEditForm({ ...editForm, acceptance_criteria: e.target.value })
                      }
                      placeholder="Acceptance criteria..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(req.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                          {req.code}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${getPriorityBadge(
                            req.priority
                          )}`}
                        >
                          {req.priority.replace("_", " ")}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 capitalize">
                          {req.category.replace("_", " ")}
                        </span>
                        <span className="text-xs font-bold text-indigo-700">
                          {req.estimated_hours} hrs
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{req.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{req.description}</p>
                      {req.acceptance_criteria && (
                        <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                          <span className="font-semibold text-slate-700">Acceptance Criteria:</span>{" "}
                          {req.acceptance_criteria}
                        </p>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRequirement(req.id, { is_approved: !req.is_approved })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          req.is_approved
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {req.is_approved ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approved
                          </>
                        ) : (
                          <>
                            <Circle className="h-3.5 w-3.5" />
                            Approve
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(req.id);
                            setEditForm({ ...req });
                          }}
                          aria-label="Edit requirement"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequirement(req.id)}
                          aria-label="Delete requirement"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
