import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, X, AlertCircle, Megaphone,
  Pin, PinOff, Eye, EyeOff,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Announcement {
  id: string;
  title: string;
  body: string;
  published: boolean;
  pinned: boolean;
  createdAt: string;
  author: { username: string | null } | null;
}

export default function AnnouncementsManager() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Announcement>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: Announcement[] }>("/admin/announcements");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const d = drafts[id];
    const i = items.find(x => x.id === id);
    if (!d || !i) return false;
    return d.title !== i.title || d.body !== i.body
      || d.published !== i.published || d.pinned !== i.pinned;
  };

  const updateDraft = (id: string, patch: Partial<Announcement>) => {
    const item = items.find(x => x.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      const r = await api<{ item: Announcement }>(`/admin/announcements/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: draft.title, body: draft.body,
          published: draft.published, pinned: draft.pinned,
        }),
      });
      setItems(list => list.map(i => i.id === id ? r.item : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Announcement saved");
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
      await api(`/admin/announcements/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Announcement deleted");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const createItem = async (data: { title: string; body: string; published: boolean; pinned: boolean }) => {
    const r = await api<{ item: Announcement }>("/admin/announcements", {
      method: "POST", body: JSON.stringify(data),
    });
    setItems(list => [r.item, ...list]);
    setShowCreate(false);
    showToast("success", "Announcement created");
  };

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  if (loading) {
    return (
      <div className="max-w-4xl space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-32 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Announcements</h2>
          <p className="text-sm text-text-muted mt-1">
            News posts displayed on the public site and dashboard.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> New Announcement
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <Megaphone className="w-8 h-8 text-primary mx-auto mb-3" />
          <p className="text-text-muted mb-4">No announcements yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Write your first announcement
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => {
            const draft = drafts[item.id] || item;
            const dirty = isDirty(item.id);
            const isSaving = saving === item.id;
            return (
              <div
                key={item.id}
                className={`glass rounded-2xl p-4 sm:p-5 border ${dirty ? "border-amber-500/40" : "border-border"}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3 flex-wrap">
                    <input
                      value={draft.title}
                      onChange={e => updateDraft(item.id, { title: e.target.value })}
                      placeholder="Announcement title"
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold"
                      disabled={isSaving}
                    />
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateDraft(item.id, { pinned: !draft.pinned })}
                        disabled={isSaving}
                        title={draft.pinned ? "Unpin" : "Pin to top"}
                        className={`p-2 rounded-lg transition-colors ${draft.pinned ? "text-amber-400 bg-amber-400/10" : "text-text-muted bg-surface-2"}`}
                      >
                        {draft.pinned ? <Pin className="w-4 h-4" /> : <PinOff className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => updateDraft(item.id, { published: !draft.published })}
                        disabled={isSaving}
                        title={draft.published ? "Published" : "Draft"}
                        className={`p-2 rounded-lg transition-colors ${draft.published ? "text-primary bg-primary/10" : "text-text-muted bg-surface-2"}`}
                      >
                        {draft.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={draft.body}
                    onChange={e => updateDraft(item.id, { body: e.target.value })}
                    placeholder="Announcement content"
                    rows={4}
                    className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm resize-y"
                    disabled={isSaving}
                  />

                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2 text-text-muted">
                      {item.author?.username && <span>by <span className="text-text">{item.author.username}</span></span>}
                      <span>·</span>
                      <span>{fmtDate(item.createdAt)}</span>
                      {dirty && <span className="text-amber-400 ml-2">● Unsaved changes</span>}
                      {!draft.published && <span className="text-amber-400 ml-2">Draft</span>}
                      {draft.pinned && <span className="text-amber-400 ml-2">Pinned</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => resetItem(item.id)}
                        disabled={!dirty || isSaving}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-surface-2 disabled:opacity-30"
                        title="Discard"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => saveItem(item.id)}
                        disabled={!dirty || isSaving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-background font-semibold disabled:opacity-30"
                      >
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
  onCreate: (d: { title: string; body: string; published: boolean; pinned: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [published, setPublished] = useState(true);
  const [pinned, setPinned] = useState(false);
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
      await onCreate({ title: title.trim(), body: body.trim(), published, pinned });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-primary" /> New Announcement
          </h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Season 2 starts this weekend!"
            disabled={submitting} autoFocus
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Body</label>
          <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Details..." rows={6}
            disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none resize-y" />
        </div>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)}
              disabled={submitting} className="accent-primary" />
            <span className="text-sm">Publish immediately</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)}
              disabled={submitting} className="accent-primary" />
            <span className="text-sm">Pin to top of list</span>
          </label>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting}
            className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting}
            className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}