import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, ChevronUp, ChevronDown,
  X, AlertCircle, Link as LinkIcon, ExternalLink,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Social {
  id: string;
  label: string;
  url: string;
  icon: string | null;
  sortOrder: number;
}

const SUGGESTIONS = [
  { label: "Discord", url: "https://discord.gg/", icon: "message-circle" },
  { label: "YouTube", url: "https://youtube.com/@", icon: "youtube" },
  { label: "Twitter / X", url: "https://x.com/", icon: "twitter" },
  { label: "Instagram", url: "https://instagram.com/", icon: "instagram" },
  { label: "TikTok", url: "https://tiktok.com/@", icon: "tiktok" },
  { label: "Twitch", url: "https://twitch.tv/", icon: "twitch" },
];

export default function SocialManager() {
  const [items, setItems] = useState<Social[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Social>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: Social[] }>("/admin/social");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load social links");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const d = drafts[id];
    const i = items.find(x => x.id === id);
    if (!d || !i) return false;
    return d.label !== i.label || d.url !== i.url || (d.icon || "") !== (i.icon || "");
  };

  const updateDraft = (id: string, patch: Partial<Social>) => {
    const item = items.find(x => x.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      const r = await api<{ item: Social }>(`/admin/social/${id}`, {
        method: "PUT",
        body: JSON.stringify({ label: draft.label, url: draft.url, icon: draft.icon || null }),
      });
      setItems(list => list.map(i => i.id === id ? r.item : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Social link saved");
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
      await api(`/admin/social/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Social link removed");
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
      await api("/admin/social/reorder", { method: "PATCH", body: JSON.stringify({ ids: next.map(i => i.id) }) });
    } catch {
      showToast("error", "Failed to reorder");
      load();
    }
  };

  const createItem = async (data: { label: string; url: string; icon: string | null }) => {
    const r = await api<{ item: Social }>("/admin/social", { method: "POST", body: JSON.stringify(data) });
    setItems(list => [...list, r.item]);
    setShowCreate(false);
    showToast("success", "Social link added");
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-24 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Social Links</h2>
          <p className="text-sm text-text-muted mt-1">
            Shown in the footer of the public site.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> Add Link
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <LinkIcon className="w-8 h-8 text-primary mx-auto mb-3" />
          <p className="text-text-muted mb-4">No social links yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Add your first link
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const draft = drafts[item.id] || item;
            const dirty = isDirty(item.id);
            const isSaving = saving === item.id;
            return (
              <div key={item.id} className={`glass rounded-2xl p-4 border ${dirty ? "border-amber-500/40" : "border-border"}`}>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <LinkIcon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={draft.label}
                        onChange={e => updateDraft(item.id, { label: e.target.value })}
                        placeholder="Label (e.g. Discord)"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold text-sm"
                        disabled={isSaving}
                      />
                      <a
                        href={draft.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2 py-2 text-xs text-text-muted hover:text-primary truncate"
                        title={draft.url}
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{draft.url}</span>
                      </a>
                    </div>
                    <input
                      value={draft.url}
                      onChange={e => updateDraft(item.id, { url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm font-mono"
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
                          onClick={() => { if (confirm(`Delete "${item.label}"?`)) deleteItem(item.id); }}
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

      {showCreate && <CreateModal onCancel={() => setShowCreate(false)} onCreate={createItem} />}
    </div>
  );
}

function CreateModal({
  onCancel, onCreate,
}: {
  onCancel: () => void;
  onCreate: (d: { label: string; url: string; icon: string | null }) => Promise<void>;
}) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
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
    if (!label.trim()) return setError("Label is required");
    if (!url.trim()) return setError("URL is required");
    setSubmitting(true);
    try {
      await onCreate({ label: label.trim(), url: url.trim(), icon: null });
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
          <h3 className="text-lg font-bold flex items-center gap-2"><LinkIcon className="w-4 h-4 text-primary" /> New Social Link</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Label</label>
          <input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Discord" disabled={submitting} autoFocus
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">URL</label>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm" />
        </div>
        <div>
          <div className="text-xs text-text-muted mb-1.5">Quick presets:</div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map(s => (
              <button
                key={s.label}
                type="button"
                onClick={() => { setLabel(s.label); setUrl(s.url); }}
                disabled={submitting}
                className="text-xs px-2.5 py-1 rounded-md bg-surface-2 hover:bg-surface border border-border"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Adding..." : "Add Link"}
          </button>
        </div>
      </form>
    </div>
  );
}