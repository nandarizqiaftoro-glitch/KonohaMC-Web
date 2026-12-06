import { useEffect, useState } from "react";
import {
  Save, RotateCcw, Trash2, Plus, ChevronUp, ChevronDown,
  Eye, EyeOff, X, AlertCircle,
} from "lucide-react";
import {
  Sword, Shield, Swords, Axe, Pickaxe, Hammer, Crosshair, Gem,
  Crown, Map, Compass, Coins, TrendingUp, Trophy, Star, Zap,
  Target, Award, Medal, Users, MessageCircle, Globe, Heart,
  Sparkles, Gift, PartyPopper, Flame, Snowflake, Skull, Ghost,
  Wand2, FlaskConical, Leaf, Mountain, Clock, Calendar, Timer, Box
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
  sortOrder: number;
  published: boolean;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sword: Sword, shield: Shield, swords: Swords, axe: Axe, pickaxe: Pickaxe,
  hammer: Hammer, crosshair: Crosshair, gem: Gem, crown: Crown, map: Map,
  compass: Compass, coins: Coins, "trending-up": TrendingUp, trophy: Trophy,
  star: Star, zap: Zap, target: Target, award: Award, medal: Medal,
  users: Users, "message-circle": MessageCircle, globe: Globe, heart: Heart,
  sparkles: Sparkles, gift: Gift, "party-popper": PartyPopper, flame: Flame,
  snowflake: Snowflake, skull: Skull, ghost: Ghost, "wand-2": Wand2,
  flask: FlaskConical, leaf: Leaf, mountain: Mountain, clock: Clock,
  calendar: Calendar, timer: Timer, box: Box,
};
const ICON_KEYS = Object.keys(ICONS);

function IconFor({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] || Box;
  return <C className={className} />;
}

export default function FeaturesManager() {
  const [items, setItems] = useState<Feature[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Feature>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ items: Feature[] }>("/admin/features");
      setItems(d.items);
      setDrafts({});
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load features");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const isDirty = (id: string) => {
    const draft = drafts[id];
    const item = items.find(i => i.id === id);
    if (!draft || !item) return false;
    return draft.title !== item.title
      || draft.description !== item.description
      || draft.icon !== item.icon
      || draft.published !== item.published;
  };

  const updateDraft = (id: string, patch: Partial<Feature>) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setDrafts(d => ({ ...d, [id]: { ...(d[id] || item), ...patch } }));
  };

  const saveItem = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id);
    try {
      await api(`/admin/features/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          icon: draft.icon,
          published: draft.published,
        }),
      });
      setItems(list => list.map(i => i.id === id ? { ...i, ...draft } : i));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Feature saved");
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
    setDeletingId(id);
    try {
      await api(`/admin/features/${id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== id));
      setDrafts(d => { const n = { ...d }; delete n[id]; return n; });
      showToast("success", "Feature deleted");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  const move = async (id: string, dir: -1 | 1) => {
    const idx = items.findIndex(i => i.id === id);
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= items.length) return;
    const next = [...items];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    setItems(next);
    try {
      await api("/admin/features/reorder", {
        method: "PATCH",
        body: JSON.stringify({ ids: next.map(i => i.id) }),
      });
    } catch {
      showToast("error", "Failed to reorder -- reloading");
      load();
    }
  };

  const createItem = async (data: { title: string; description: string; icon: string; published: boolean }) => {
    const r = await api<{ item: Feature }>("/admin/features", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setItems(list => [...list, r.item]);
    setShowCreate(false);
    showToast("success", "Feature created");
  };

  if (loading) {
    return (
      <div className="max-w-5xl space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-32 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Features Management</h2>
          <p className="text-sm text-text-muted mt-1">
            Cards shown in the "What Makes Us Different" section.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110"
        >
          <Plus className="w-4 h-4" /> Add Feature
        </button>
      </div>

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-text-muted mb-4">No features yet.</p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm"
          >
            <Plus className="w-4 h-4" /> Add your first feature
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
                className={`glass rounded-2xl p-4 sm:p-5 border ${dirty ? "border-amber-500/40" : "border-border"}`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-1">
                    <IconFor name={draft.icon} className="w-5 h-5 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="grid sm:grid-cols-[1fr,auto] gap-2">
                      <input
                        type="text"
                        value={draft.title}
                        onChange={e => updateDraft(item.id, { title: e.target.value })}
                        placeholder="Feature title"
                        className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-semibold"
                        disabled={isSaving}
                      />
                      <div className="flex items-center gap-1">
                        <select
                          value={draft.icon}
                          onChange={e => updateDraft(item.id, { icon: e.target.value })}
                          className="px-2 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm max-w-[140px]"
                          disabled={isSaving}
                        >
                          {ICON_KEYS.map(k => <option key={k} value={k}>{k}</option>)}
                        </select>
                        <button
                          onClick={() => updateDraft(item.id, { published: !draft.published })}
                          disabled={isSaving}
                          title={draft.published ? "Published" : "Draft"}
                          className={`p-2 rounded-lg transition-colors ${
                            draft.published ? "text-primary bg-primary/10" : "text-text-muted bg-surface-2"
                          }`}
                        >
                          {draft.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={draft.description}
                      onChange={e => updateDraft(item.id, { description: e.target.value })}
                      placeholder="Feature description"
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm resize-y"
                      disabled={isSaving}
                    />

                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="text-xs">
                        {dirty ? (
                          <span className="text-amber-400">Unsaved changes</span>
                        ) : !item.published ? (
                          <span className="text-text-muted">Draft</span>
                        ) : (
                          <span className="text-text-muted">Published</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => move(item.id, -1)} disabled={idx === 0} className="p-1.5 rounded-md hover:bg-surface-2 disabled:opacity-30" title="Move up"><ChevronUp className="w-4 h-4" /></button>
                        <button onClick={() => move(item.id, 1)} disabled={idx === items.length - 1} className="p-1.5 rounded-md hover:bg-surface-2 disabled:opacity-30" title="Move down"><ChevronDown className="w-4 h-4" /></button>
                        <button onClick={() => resetItem(item.id)} disabled={!dirty || isSaving} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md hover:bg-surface-2 text-xs disabled:opacity-30" title="Discard"><RotateCcw className="w-3.5 h-3.5" /></button>
                        <button onClick={() => saveItem(item.id)} disabled={!dirty || isSaving} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary text-background font-semibold text-xs disabled:opacity-30">
                          <Save className="w-3.5 h-3.5" />
                          {isSaving ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={() => { if (confirm(`Delete "${item.title}"?`)) deleteItem(item.id); }}
                          disabled={isSaving || deletingId === item.id}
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

      {showCreate && (
        <CreateModal onCancel={() => setShowCreate(false)} onCreate={createItem} />
      )}
    </div>
  );
}

function CreateModal({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (data: { title: string; description: string; icon: string; published: boolean }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const [published, setPublished] = useState(true);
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
    if (title.trim().length < 1) { setError("Title is required"); return; }
    if (description.trim().length < 1) { setError("Description is required"); return; }
    setSubmitting(true);
    try {
      await onCreate({ title: title.trim(), description: description.trim(), icon, published });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">New Feature</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1.5">Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Custom Gameplay"
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none" disabled={submitting} autoFocus />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Short description" rows={2}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none resize-y" disabled={submitting} />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Icon</label>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 p-1">
            {ICON_KEYS.map(k => (
              <button key={k} type="button" onClick={() => setIcon(k)} title={k}
                className={`p-2 rounded-lg border transition-colors ${icon === k ? "border-primary bg-primary/10 text-primary" : "border-border text-text-muted hover:bg-surface-2"}`}>
                <IconFor name={k} className="w-5 h-5" />
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} disabled={submitting} className="accent-primary" />
          <span className="text-sm">Publish immediately</span>
        </label>

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Create Feature"}
          </button>
        </div>
      </form>
    </div>
  );
}