import { useEffect, useMemo, useRef, useState } from "react";
import { Save, RotateCcw, Palette } from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { DEFAULT_BRANDING, applyBranding } from "../../lib/branding";
import type { Branding } from "../../lib/branding";

const PRESETS: { name: string; colors: Partial<Branding> }[] = [
  { name: "Emerald", colors: { brandPrimary: "#22c55e", brandSecondary: "#10b981", brandAccent: "#f59e0b" } },
  { name: "Sapphire", colors: { brandPrimary: "#3b82f6", brandSecondary: "#6366f1", brandAccent: "#f59e0b" } },
  { name: "Crimson", colors: { brandPrimary: "#ef4444", brandSecondary: "#f43f5e", brandAccent: "#f59e0b" } },
  { name: "Gold", colors: { brandPrimary: "#f59e0b", brandSecondary: "#eab308", brandAccent: "#ef4444" } },
  { name: "Violet", colors: { brandPrimary: "#8b5cf6", brandSecondary: "#a855f7", brandAccent: "#22c55e" } },
];

const COLOR_FIELDS: { key: keyof Branding; label: string; hint?: string }[] = [
  { key: "brandPrimary", label: "Primary", hint: "Buttons, links" },
  { key: "brandSecondary", label: "Secondary", hint: "Gradients, badges" },
  { key: "brandAccent", label: "Accent", hint: "Highlights" },
  { key: "brandBackground", label: "Background", hint: "Page bg" },
  { key: "brandSurface", label: "Surface", hint: "Cards, panels" },
  { key: "brandText", label: "Text", hint: "Body text" },
  { key: "brandBorder", label: "Border", hint: "Borders, dividers" },
];

const FONTS = ["Inter", "Poppins", "Space Grotesk", "system-ui"];

export default function BrandingEditor() {
  const [original, setOriginal] = useState<Branding>(DEFAULT_BRANDING);
  const [form, setForm] = useState<Branding>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const originalRef = useRef(original);

  useEffect(() => { originalRef.current = original; }, [original]);

  useEffect(() => {
    api<{ branding: Partial<Branding> }>("/admin/branding")
      .then(d => {
        const merged = { ...DEFAULT_BRANDING, ...d.branding };
        setOriginal(merged);
        setForm(merged);
        applyBranding(merged);
      })
      .catch(e => showToast("error", e?.message || "Failed to load branding"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { applyBranding(form); }, [form]);

  useEffect(() => {
    return () => {
      api<{ branding: Partial<Branding> }>("/admin/branding")
        .then(d => applyBranding({ ...DEFAULT_BRANDING, ...d.branding }))
        .catch(() => applyBranding(originalRef.current));
    };
  }, []);

  const dirty = useMemo(() => JSON.stringify(original) !== JSON.stringify(form), [original, form]);

  const setField = (key: keyof Branding, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
  };

  const applyPreset = (name: string) => {
    const p = PRESETS.find(x => x.name === name);
    if (p) setForm(f => ({ ...f, ...p.colors }));
  };

  const reset = () => setForm(original);
  const resetToDefaults = () => {
    if (confirm("Reset all branding to defaults?")) setForm(DEFAULT_BRANDING);
  };

  const save = async () => {
    setSaving(true);
    try {
      await api("/admin/branding", { method: "PUT", body: JSON.stringify(form) });
      setOriginal(form);
      showToast("success", "Branding saved");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-32 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Branding & Appearance</h2>
        <p className="text-sm text-text-muted mt-1">
          Colors, radius and fonts. The whole admin previews live — save to persist.
        </p>
      </div>

      <div className="space-y-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Palette className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Presets</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map(p => (
              <button
                key={p.name}
                onClick={() => applyPreset(p.name)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface border border-border text-sm"
              >
                <span className="w-3 h-3 rounded-full" style={{ background: p.colors.brandPrimary }} />
                <span className="w-3 h-3 rounded-full" style={{ background: p.colors.brandSecondary }} />
                <span className="w-3 h-3 rounded-full" style={{ background: p.colors.brandAccent }} />
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Colors</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {COLOR_FIELDS.map(f => (
              <div key={f.key}>
                <label className="block text-sm font-medium mb-1.5">
                  {f.label}
                  {f.hint && <span className="text-xs text-text-muted ml-2 font-normal">{f.hint}</span>}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[f.key] as string}
                    onChange={e => setField(f.key, e.target.value)}
                    className="w-10 h-10 rounded-lg border border-border bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={form[f.key] as string}
                    onChange={e => setField(f.key, e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Layout</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Card radius: <span className="text-primary">{form.brandRadius}px</span>
              </label>
              <input
                type="range"
                min="0"
                max="32"
                value={form.brandRadius}
                onChange={e => setField("brandRadius", e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Font family</label>
              <select
                value={form.brandFont}
                onChange={e => setField("brandFont", e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none"
              >
                {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Live preview</h3>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm">Primary</button>
              <button className="px-4 py-2 rounded-lg bg-secondary text-background font-semibold text-sm">Secondary</button>
              <button className="px-4 py-2 rounded-lg border border-border hover:bg-surface-2 text-sm">Outline</button>
            </div>
            <div className="rounded-2xl p-4 bg-surface border border-border">
              <div className="font-semibold mb-1">Card heading</div>
              <div className="text-sm text-text-muted">Body text — muted and readable.</div>
            </div>
            <div className="text-sm">
              <span className="text-primary">Primary link</span> · <span className="text-accent">Accent</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm">
            {dirty ? <span className="text-amber-400">● Unsaved changes</span> : <span className="text-text-muted">All changes saved</span>}
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={resetToDefaults}
              disabled={saving}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50"
            >
              Reset to defaults
            </button>
            <button
              onClick={reset}
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4" /> Discard
            </button>
            <button
              onClick={save}
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-40"
            >
              <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}