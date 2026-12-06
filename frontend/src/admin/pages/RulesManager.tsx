import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, ChevronUp, ChevronDown,
  X, AlertCircle, ShieldCheck,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Rule {
  id: string;
  title: string;
  body: string;
  sortOrder: number;
}

export default function RulesManager() {
  const [items, setItems] = useState<Rule[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Rule>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: Rule[] }>("/admin/rules");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load rules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const d = drafts[id];
    const i = items.find(x => x.id === id);
    if (!d || !i) return false;
    return d.title !== i.title || d.body !== i.body;
  };

  const updateDraft = (id: string, patch: Partial<Rule>) => {
    const item = items.find(x => x.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      await api(`/admin/rules/${id}`, {
        method: "PUT",
        body: JSON.stringify({ title: draft.title, body: draft.body }),
      });
      setItems(list => list.map(i => i.id === id ? { ...i, title: draft.title, body: draft.body } : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Rule saved");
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
      await api(`/admin/rules/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Rule deleted");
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
      await api("/admin/rules/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map(i => i.id) }),
      });
    } catch {
      showToast("error", "Failed to reorder");
      load();
    }
  };

  const createItem = async (data: { title: string; body: string }) => {
    const r = await api<{ item: Rule }>("/admin/rules", { method: "POST", body: JSON.stringify(data) });
    setItems(list => [...list, r.item]);
    setShowCreate(false);
    showToast("success", "Rule created");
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
          <h2 className="text-2xl font-bold">Rules Editor</h2>
          <p className="text-sm text-text-muted mt-1">
            Numbered rules displayed on the public site.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> Add Rule
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-text-muted mb-4">No rules yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Add your first rule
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
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0 mt-1">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      value={draft.title}
                      onChange={e => updateDraft(item.id, { title: e.target.value })}
                      placeholder="Rule title"
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold"
                      disabled={isSaving}
                    />
                    <textarea
                      value={draft.body}
                      onChange={e => updateDraft(item.id, { body: e.target.value })}
                      placeholder="Rule description"
                      rows={2}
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
                          onClick={() => { if (confirm(`Delete "${item.title}"?`)) deleteItem(item.id); }}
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

      {showCreate && <CreateRuleModal onCancel={() => setShowCreate(false)} onCreate={createItem} />}
    </div>
  );
}

function CreateRuleModal({
  onCancel, onCreate,
}: { onCancel: () => void; onCreate: (d: { title: string; body: string }) => Promise<void>; }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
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
    if (!title.trim()) return setError("Title is required");
    if (!body.trim()) return setError("Body is required");
    setSubmitting(true);
    try {
      await onCreate({ title: title.trim(), body: body.trim() });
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
          <h3 className="text-lg font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> New Rule</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Be respectful" disabled={submitting} autoFocus
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Description</label>
          <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Explain the rule" rows={3} disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none resize-y" />
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Create Rule"}
          </button>
        </div>
      </form>
    </div>
  );
}