import { useEffect, useMemo, useState } from "react";
import { Save, RotateCcw, AlertTriangle, Server, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { useAdmin } from "../AdminContext";

interface FieldSpec {
  key: string;
  label: string;
  placeholder: string;
  full?: boolean;
  help?: string;
}

const FIELDS: FieldSpec[] = [
  { key: "siteTitle", label: "Site Title", placeholder: "KonohaMC", help: "Browser tab + navbar name" },
  { key: "siteDescription", label: "Site Description", placeholder: "A cozy, crossplay Minecraft server", full: true },
  { key: "heroTitle", label: "Hero Title", placeholder: "Welcome to KonohaMC" },
  { key: "heroSubtitle", label: "Hero Subtitle", placeholder: "Join a thriving world of survival, economy, and events.", full: true },
  { key: "discordUrl", label: "Discord URL", placeholder: "https://discord.gg/konohamc", full: true },
  { key: "footerText", label: "Footer Text", placeholder: "(c) KonohaMC. Not affiliated with Mojang.", full: true },
];

const DEFAULTS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, ""]));

export default function WebsiteEditor() {
  const { user } = useAdmin();
  const canEdit = user?.role !== "EDITOR";

  const [original, setOriginal] = useState<Record<string, string>>(DEFAULTS);
  const [form, setForm] = useState<Record<string, string>>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    api<{ settings: Record<string, string> }>("/admin/settings")
      .then(d => {
        const merged: Record<string, string> = { ...DEFAULTS };
        for (const k of Object.keys(DEFAULTS)) {
          if (d.settings[k] !== undefined) merged[k] = d.settings[k];
        }
        setOriginal(merged);
        setForm(merged);
      })
      .catch(e => showToast("error", e?.message || "Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const dirty = useMemo(() => JSON.stringify(original) !== JSON.stringify(form), [original, form]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const setField = (key: string, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key]) {
      setErrors(er => {
        const next = { ...er };
        delete next[key];
        return next;
      });
    }
  };

  const reset = () => {
    setForm(original);
    setErrors({});
  };

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      await api("/admin/settings", { method: "PUT", body: JSON.stringify(form) });
      setOriginal(form);
      showToast("success", "Settings saved");
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && e.fields) {
        setErrors(e.fields);
        showToast("error", "Please fix the highlighted fields");
      } else if (e instanceof ApiError && e.status === 403) {
        showToast("error", "Your role cannot edit these settings");
      } else {
        showToast("error", e instanceof Error ? e.message : "Failed to save");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="glass rounded-2xl h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Website Editor</h2>
        <p className="text-sm text-text-muted mt-1">
          Core site content. Changes appear on the public site immediately after saving.
        </p>
      </div>

      <Link
        to="/admin/server"
        className="glass rounded-xl p-3 mb-4 flex items-center gap-3 hover:border-primary/40 transition-colors group"
      >
        <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <Server className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold">Server IP, ports, version, and max players</div>
          <div className="text-xs text-text-muted">
            Moved to <span className="text-text">Server Information</span> for a single source of truth.
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors shrink-0" />
      </Link>

      {!canEdit && (
        <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Your role cannot save changes on this page.
        </div>
      )}

      <form
        onSubmit={e => { e.preventDefault(); if (canEdit && dirty) save(); }}
        className="space-y-4"
      >
        <div className="glass rounded-2xl p-5 grid sm:grid-cols-2 gap-4">
          {FIELDS.map(f => (
            <div key={f.key} className={f.full ? "sm:col-span-2" : ""}>
              <label className="block text-sm font-medium mb-1.5">{f.label}</label>
              <input
                type="text"
                value={form[f.key] || ""}
                onChange={e => setField(f.key, e.target.value)}
                placeholder={f.placeholder}
                disabled={!canEdit || saving}
                spellCheck={false}
                className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none transition-colors ${
                  errors[f.key]
                    ? "border-red-500"
                    : "border-border focus:border-primary"
                } disabled:opacity-60`}
              />
              {errors[f.key] ? (
                <p className="text-xs text-red-400 mt-1">{errors[f.key]}</p>
              ) : f.help ? (
                <p className="text-xs text-text-muted mt-1">{f.help}</p>
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="text-sm">
            {dirty ? (
              <span className="text-amber-400">Unsaved changes</span>
            ) : (
              <span className="text-text-muted">All changes saved</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={reset}
              disabled={!canEdit || !dirty || saving}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-40"
            >
              <RotateCcw className="w-4 h-4" /> Discard
            </button>
            <button
              type="submit"
              disabled={!canEdit || !dirty || saving}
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