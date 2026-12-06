import { useEffect, useState } from "react";
import { Save, ChevronUp, ChevronDown, Eye, EyeOff, LayoutDashboard, RotateCcw } from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Section { id: string; visible: boolean; }

const LABELS: Record<string, string> = {
  hero: "Hero Section",
  announcements: "Announcements",
  features: "Features",
  gallery: "Gallery",
  rules: "Server Rules",
  staff: "Staff Members",
  faq: "FAQ",
  discord: "Discord CTA",
};

export default function HomepageEditor() {
  const [sections, setSections] = useState<Section[]>([]);
  const [original, setOriginal] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ sections: Section[] }>("/admin/homepage")
      .then(d => { setSections(d.sections); setOriginal(d.sections); })
      .catch(e => showToast("error", e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const dirty = JSON.stringify(sections) !== JSON.stringify(original);

  const toggle = (id: string) =>
    setSections(s => s.map(x => x.id === id ? { ...x, visible: !x.visible } : x));

  const move = (id: string, dir: -1 | 1) => {
    const idx = sections.findIndex(s => s.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= sections.length) return;
    const next = [...sections];
    [next[idx], next[ni]] = [next[ni], next[idx]];
    setSections(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      await api("/admin/homepage", { method: "PUT", body: JSON.stringify({ sections }) });
      setOriginal(sections);
      showToast("success", "Homepage layout saved");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-20 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <LayoutDashboard className="w-5 h-5 text-primary" /> Homepage Editor
        </h2>
        <p className="text-sm text-text-muted mt-1">
          Control section order and visibility on the public homepage.
        </p>
      </div>

      <div className="space-y-2 mb-4">
        {sections.map((s, idx) => (
          <div key={s.id} className={`glass rounded-xl p-3 flex items-center gap-3 ${!s.visible ? "opacity-60" : ""}`}>
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
              {idx + 1}
            </div>
            <div className="flex-1 font-medium">{LABELS[s.id] || s.id}</div>
            <button onClick={() => move(s.id, -1)} disabled={idx === 0}
              className="p-1.5 rounded hover:bg-surface-2 disabled:opacity-30" title="Move up">
              <ChevronUp className="w-4 h-4" />
            </button>
            <button onClick={() => move(s.id, 1)} disabled={idx === sections.length - 1}
              className="p-1.5 rounded hover:bg-surface-2 disabled:opacity-30" title="Move down">
              <ChevronDown className="w-4 h-4" />
            </button>
            <button onClick={() => toggle(s.id)}
              className={`p-2 rounded-lg ${s.visible ? "text-primary bg-primary/10" : "text-text-muted bg-surface-2"}`}
              title={s.visible ? "Visible — click to hide" : "Hidden — click to show"}>
              {s.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center gap-3 flex-wrap">
        <div className="text-sm">
          {dirty ? <span className="text-amber-400">● Unsaved changes</span> : <span className="text-text-muted">All changes saved</span>}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setSections(original)} disabled={!dirty || saving}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-40">
            <RotateCcw className="w-4 h-4" /> Discard
          </button>
          <button onClick={save} disabled={!dirty || saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm disabled:opacity-40">
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}