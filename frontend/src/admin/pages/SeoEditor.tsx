import { useEffect, useMemo, useState } from "react";
import { Save, RotateCcw, Search, Globe } from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { DEFAULT_SEO } from "../../lib/seo";
import type { SeoConfig } from "../../lib/seo";

export default function SeoEditor() {
  const [original, setOriginal] = useState<SeoConfig>(DEFAULT_SEO);
  const [form, setForm] = useState<SeoConfig>(DEFAULT_SEO);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    api<{ seo: Partial<SeoConfig> }>("/admin/seo")
      .then(d => {
        const merged = { ...DEFAULT_SEO, ...d.seo };
        setOriginal(merged);
        setForm(merged);
      })
      .catch(e => showToast("error", e?.message || "Failed to load SEO settings"))
      .finally(() => setLoading(false));
  }, []);

  const dirty = useMemo(() => JSON.stringify(original) !== JSON.stringify(form), [original, form]);

  const setField = (key: keyof SeoConfig, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) {
      setErrors(er => { const n = { ...er }; delete n[key]; return n; });
    }
  };

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      await api("/admin/seo", { method: "PUT", body: JSON.stringify(form) });
      setOriginal(form);
      showToast("success", "SEO settings saved");
    } catch (e: any) {
      if (e?.fields) {
        setErrors(e.fields);
        showToast("error", "Please fix the highlighted fields");
      } else {
        showToast("error", e?.message || "Failed to save");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-32 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">SEO Settings</h2>
        <p className="text-sm text-text-muted mt-1">
          Meta tags used by search engines and social media previews.
        </p>
      </div>

      <form onSubmit={e => { e.preventDefault(); if (dirty) save(); }} className="space-y-4">
        <div className="glass rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Page Title
              <span className="text-xs text-text-muted ml-2 font-normal">
                {form.seoTitle.length}/60 (recommended max)
              </span>
            </label>
            <input
              value={form.seoTitle}
              onChange={e => setField("seoTitle", e.target.value)}
              placeholder="KonohaMC - Minecraft Server"
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${
                errors.seoTitle ? "border-red-500" : "border-border focus:border-primary"
              }`}
              disabled={saving}
            />
            {errors.seoTitle && <p className="text-xs text-red-400 mt-1">{errors.seoTitle}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Description
              <span className="text-xs text-text-muted ml-2 font-normal">
                {form.seoDescription.length}/160 (recommended max)
              </span>
            </label>
            <textarea
              value={form.seoDescription}
              onChange={e => setField("seoDescription", e.target.value)}
              placeholder="Short description shown in search results"
              rows={2}
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none resize-y ${
                errors.seoDescription ? "border-red-500" : "border-border focus:border-primary"
              }`}
              disabled={saving}
            />
            {errors.seoDescription && <p className="text-xs text-red-400 mt-1">{errors.seoDescription}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Keywords</label>
            <input
              value={form.seoKeywords}
              onChange={e => setField("seoKeywords", e.target.value)}
              placeholder="minecraft, server, survival, crossplay"
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${
                errors.seoKeywords ? "border-red-500" : "border-border focus:border-primary"
              }`}
              disabled={saving}
            />
            {errors.seoKeywords && <p className="text-xs text-red-400 mt-1">{errors.seoKeywords}</p>}
            <p className="text-xs text-text-muted mt-1">Comma-separated. Low SEO weight, but helps.</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Social preview</h3>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">OG Image URL</label>
            <input
              value={form.seoOgImage}
              onChange={e => setField("seoOgImage", e.target.value)}
              placeholder="https://example.com/preview.png"
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none font-mono text-sm ${
                errors.seoOgImage ? "border-red-500" : "border-border focus:border-primary"
              }`}
              disabled={saving}
            />
            {errors.seoOgImage && <p className="text-xs text-red-400 mt-1">{errors.seoOgImage}</p>}
            <p className="text-xs text-text-muted mt-1">Recommended: 1200×630. Leave empty for no image.</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Twitter / X Handle</label>
            <input
              value={form.seoTwitterHandle}
              onChange={e => setField("seoTwitterHandle", e.target.value)}
              placeholder="@konohamc"
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${
                errors.seoTwitterHandle ? "border-red-500" : "border-border focus:border-primary"
              }`}
              disabled={saving}
            />
            {errors.seoTwitterHandle && <p className="text-xs text-red-400 mt-1">{errors.seoTwitterHandle}</p>}
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Search className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Google preview</h3>
          </div>
          <div className="rounded-lg bg-white p-4 max-w-xl">
            <div className="text-xs text-gray-600 mb-1">konohamc.net</div>
            <div className="text-lg text-blue-700 hover:underline cursor-pointer truncate">
              {form.seoTitle || "Page Title"}
            </div>
            <div className="text-sm text-gray-700 mt-1 line-clamp-2">
              {form.seoDescription || "Page description goes here."}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm">
            {dirty ? <span className="text-amber-400">● Unsaved changes</span> : <span className="text-text-muted">All changes saved</span>}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setForm(original); setErrors({}); }}
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4" /> Discard
            </button>
            <button
              type="submit"
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-40"
            >
              <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}