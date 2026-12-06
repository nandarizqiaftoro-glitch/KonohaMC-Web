import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, ChevronUp, ChevronDown,
  X, AlertCircle, HelpCircle,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Faq {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export default function FaqManager() {
  const [items, setItems] = useState<Faq[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Faq>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: Faq[] }>("/admin/faq");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load FAQ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const d = drafts[id];
    const i = items.find(x => x.id === id);
    if (!d || !i) return false;
    return d.question !== i.question || d.answer !== i.answer;
  };

  const updateDraft = (id: string, patch: Partial<Faq>) => {
    const item = items.find(x => x.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      await api(`/admin/faq/${id}`, {
        method: "PUT",
        body: JSON.stringify({ question: draft.question, answer: draft.answer }),
      });
      setItems(list => list.map(i => i.id === id ? { ...i, question: draft.question, answer: draft.answer } : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "FAQ saved");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(null);
    }
  };

  const resetItem = (id: string) => {
    setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
  };

  const deleteItem = async (id: string) => {
    try {
      await api(`/admin/faq/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "FAQ deleted");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const move = async (id: string, dir: -1 | 1) => {
    const idx = items.findIndex(i => i.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= items.length) return;
    const next = [...items];
    [next[idx], next[ni]] = [next[ni], next[idx]];
    setItems(next);
    try {
      await api("/admin/faq/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map(i => i.id) }),
      });
    } catch {
      showToast("error", "Failed to reorder");
      load();
    }
  };

  const createItem = async (data: { question: string; answer: string }) => {
    const r = await api<{ item: Faq }>("/admin/faq", { method: "POST", body: JSON.stringify(data) });
    setItems(list => [...list, r.item]);
    setShowCreate(false);
    showToast("success", "FAQ created");
  };

  if (loading) {
    return (
      <div className="max-w-4xl space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-24 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">FAQ Management</h2>
          <p className="text-sm text-text-muted mt-1">
            Questions shown in the accordion on the public site.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> Add FAQ
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-text-muted mb-4">No FAQ entries yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Add your first question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const draft = drafts[item.id] || item;
            const dirty = isDirty(item.id);
            const isSaving = saving === item.id;
            return (
              <div
                key={item.id}
                className={`glass rounded-2xl p-4 border ${dirty ? "border-amber-500/40" : "border-border"}`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
                    <HelpCircle className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      value={draft.question}
                      onChange={e => updateDraft(item.id, { question: e.target.value })}
                      placeholder="Question"
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold"
                      disabled={isSaving}
                    />
                    <textarea
                      value={draft.answer}
                      onChange={e => updateDraft(item.id, { answer: e.target.value })}
                      placeholder="Answer"
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm resize-y"
                      disabled={isSaving}
                    />
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="text-xs">
                        {dirty ? <span className="text-amber-400">● Unsaved changes</span> : <span className="text-text-muted">Saved</span>}
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => move(item.id, -1)} disabled={idx === 0} className="p-1.5 rounded-md hover:bg-surface-2 disabled:opacity-30" title="Move up"><ChevronUp className="w-4 h-4" /></button>
                        <button onClick={() => move(item.id, 1)} disabled={idx === items.length - 1} className="p-1.5 rounded-md hover:bg-surface-2 disabled:opacity-30" title="Move down"><ChevronDown className="w-4 h-4" /></button>
                        <button onClick={() => resetItem(item.id)} disabled={!dirty || isSaving} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-surface-2 text-xs disabled:opacity-30"><RotateCcw className="w-3.5 h-3.5" /></button>
                        <button onClick={() => saveItem(item.id)} disabled={!dirty || isSaving} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-background font-semibold text-xs disabled:opacity-30">
                          <Save className="w-3.5 h-3.5" />
                          {isSaving ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={() => { if (confirm(`Delete "${item.question}"?`)) deleteItem(item.id); }}
                          disabled={isSaving}
                          className="p-1.5 rounded-md hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && <CreateFaqModal onCancel={() => setShowCreate(false)} onCreate={createItem} />}
    </div>
  );
}

function CreateFaqModal({
  onCancel, onCreate,
}: { onCancel: () => void; onCreate: (d: { question: string; answer: string }) => Promise<void>; }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCancel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!question.trim()) return setError("Question is required");
    if (!answer.trim()) return setError("Answer is required");
    setSubmitting(true);
    try {
      await onCreate({ question: question.trim(), answer: answer.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><HelpCircle className="w-4 h-4 text-primary" /> New FAQ</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Question</label>
          <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="e.g. How do I join?" disabled={submitting} autoFocus
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Answer</label>
          <textarea value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Answer the question" rows={3} disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none resize-y" />
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Create FAQ"}
          </button>
        </div>
      </form>
    </div>
  );
}