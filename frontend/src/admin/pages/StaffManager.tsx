import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, ChevronUp, ChevronDown,
  X, AlertCircle, UserCog, Image as ImageIcon,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { usePfpMap } from "../../lib/usePfpMap";

interface StaffMember {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  avatarUrl: string | null;
  uuid: string | null;
  sortOrder: number;
}

function initials(name: string) {
  return name.split(" ").map(p => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

function Avatar({ name, avatarUrl, size = "md" }: { name: string; avatarUrl: string | null; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "w-14 h-14 text-base" : "w-12 h-12 text-sm";
  if (avatarUrl) {
    return <img src={avatarUrl} alt={name} className={`${cls} rounded-xl object-cover border border-border shrink-0`}
      onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />;
  }
  return (
    <div className={`${cls} rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-background shrink-0`}>
      {initials(name) || "?"}
    </div>
  );
}

export default function StaffManager() {
  const [items, setItems] = useState<StaffMember[]>([]);
  const pfpMap = usePfpMap();
  const [drafts, setDrafts] = useState<Record<string, StaffMember>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: StaffMember[] }>("/admin/staff");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load staff");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const d = drafts[id];
    const i = items.find(x => x.id === id);
    if (!d || !i) return false;
    return d.name !== i.name || d.role !== i.role
      || (d.bio || "") !== (i.bio || "")
      || (d.avatarUrl || "") !== (i.avatarUrl || "")
      || (d.uuid || "") !== (i.uuid || "");
  };

  const updateDraft = (id: string, patch: Partial<StaffMember>) => {
    const item = items.find(x => x.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      const r = await api<{ item: StaffMember }>(`/admin/staff/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: draft.name, role: draft.role,
          bio: draft.bio || null,
          avatarUrl: draft.avatarUrl || null,
          uuid: draft.uuid || null,
        }),
      });
      setItems(list => list.map(i => i.id === id ? r.item : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Staff member saved");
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
      await api(`/admin/staff/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Staff member removed");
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
      await api("/admin/staff/reorder", { method: "PATCH", body: JSON.stringify({ ids: next.map(i => i.id) }) });
    } catch {
      showToast("error", "Failed to reorder");
      load();
    }
  };

  const createItem = async (data: { name: string; role: string; bio: string | null; avatarUrl: string | null; uuid: string | null }) => {
    const r = await api<{ item: StaffMember }>("/admin/staff", { method: "POST", body: JSON.stringify(data) });
    setItems(list => [...list, r.item]);
    setShowCreate(false);
    showToast("success", "Staff member added");
  };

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
          <h2 className="text-2xl font-bold">Staff Management</h2>
          <p className="text-sm text-text-muted mt-1">
            Team members shown on the public site.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <UserCog className="w-8 h-8 text-primary mx-auto mb-3" />
          <p className="text-text-muted mb-4">No staff members yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Add your first staff member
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
                <div className="flex items-start gap-4">
                  <Avatar name={draft.name} avatarUrl={pfpMap[draft.uuid || ""] || draft.avatarUrl} />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={draft.name}
                        onChange={e => updateDraft(item.id, { name: e.target.value })}
                        placeholder="Display name"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold"
                        disabled={isSaving}
                      />
                      <input
                        value={draft.role}
                        onChange={e => updateDraft(item.id, { role: e.target.value })}
                        placeholder="Role (e.g. Owner, Admin)"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm"
                        disabled={isSaving}
                      />
                    </div>
                    <textarea
                      value={draft.bio || ""}
                      onChange={e => updateDraft(item.id, { bio: e.target.value })}
                      placeholder="Short bio (optional)"
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm resize-y"
                      disabled={isSaving}
                    />
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={draft.avatarUrl || ""}
                        onChange={e => updateDraft(item.id, { avatarUrl: e.target.value })}
                        placeholder="Avatar URL (optional)"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm font-mono"
                        disabled={isSaving}
                      />
                      <input
                        value={draft.uuid || ""}
                        onChange={e => updateDraft(item.id, { uuid: e.target.value })}
                        placeholder="Minecraft UUID (optional)"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm font-mono"
                        disabled={isSaving}
                      />
                    </div>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="text-xs">
                        {dirty ? <span className="text-amber-400">â— Unsaved changes</span> : <span className="text-text-muted">Saved</span>}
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
                          onClick={() => { if (confirm(`Remove "${item.name}" from staff?`)) deleteItem(item.id); }}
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
  onCreate: (d: { name: string; role: string; bio: string | null; avatarUrl: string | null; uuid: string | null }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uuid, setUuid] = useState("");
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
    if (!name.trim()) return setError("Name is required");
    if (!role.trim()) return setError("Role is required");
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(), role: role.trim(),
        bio: bio.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        uuid: uuid.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><UserCog className="w-4 h-4 text-primary" /> New Staff Member</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Display name" disabled={submitting} autoFocus
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Role</label>
          <input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Owner, Admin, Moderator" disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Bio (optional)</label>
          <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Short bio" rows={2} disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none resize-y" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5 flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> Avatar URL (optional)</label>
          <input value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} placeholder="https://..." disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Minecraft UUID (optional)</label>
          <input value={uuid} onChange={e => setUuid(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm" />
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Add Staff"}
          </button>
        </div>
      </form>
    </div>
  );
}