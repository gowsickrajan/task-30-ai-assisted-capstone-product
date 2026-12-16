import { useState } from "react";
import { HelpCircle, Plus, CheckCircle2, Trash2, X, Send } from "lucide-react";

export default function ClarificationsTab({
  clarifications,
  onCreateClarification,
  onUpdateClarification,
  onDeleteClarification,
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [question, setQuestion] = useState("");
  const [priority, setPriority] = useState("high");
  const [draftAnswers, setDraftAnswers] = useState({});

  const answeredCount = clarifications.filter((q) => q.is_answered).length;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (question.trim().length < 5) return;
    await onCreateClarification({
      question: question.trim(),
      category: "functional",
      priority,
    });
    setQuestion("");
    setShowAdd(false);
  };

  const handleSaveAnswer = async (item) => {
    const answerText = (draftAnswers[item.id] ?? item.answer ?? "").trim();
    await onUpdateClarification(item.id, {
      answer: answerText,
      is_answered: answerText.length > 0,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-slate-900">
            Client Discovery Questions ({answeredCount}/{clarifications.length} Answered)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Question
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">New Clarification Question</h3>
            <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              required
              minLength={5}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What question needs client sign-off before kickoff?"
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {clarifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No open clarification questions.
        </div>
      ) : (
        <div className="space-y-3">
          {clarifications.map((q) => {
            const currentAnswer = draftAnswers[q.id] ?? q.answer ?? "";
            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-5 shadow-sm transition-colors ${
                  q.is_answered
                    ? "border-emerald-200 bg-emerald-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {q.is_answered ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                    ) : (
                      <HelpCircle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                          {q.priority}
                        </span>
                        <span className="text-xs text-slate-400 capitalize">{q.category}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteClarification(q.id)}
                    aria-label="Delete question"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={currentAnswer}
                    onChange={(e) =>
                      setDraftAnswers({ ...draftAnswers, [q.id]: e.target.value })
                    }
                    placeholder="Record client's answer here to boost Readiness Score..."
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveAnswer(q)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Save Answer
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
