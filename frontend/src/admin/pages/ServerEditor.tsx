import { useEffect, useMemo, useState } from "react";
import {
  Server, Save, RotateCcw, RefreshCw, Users, Wifi, WifiOff, Gamepad2, Clock,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface ServerInfo {
  serverIp: string;
  serverPort: string;
  bedrockPort: string;
  serverVersion: string;
  maxPlayers: string;
  javaEnabled: boolean;
  bedrockEnabled: boolean;
  siteTimezone: string;
  showLiveClock: boolean;
}

interface StatusData {
  online: boolean;
  players: { online: number; max: number };
  version: unknown;
  lastUpdated: string | null;
  stale: boolean;
}

interface Response { info: ServerInfo; java: StatusData | null; }

const DEFAULTS: ServerInfo = {
  serverIp: "play.konohamc.net",
  serverPort: "25565",
  bedrockPort: "19132",
  serverVersion: "1.21",
  maxPlayers: "100",
  javaEnabled: true,
  bedrockEnabled: true,
  siteTimezone: "auto",
  showLiveClock: true,
};

const TIMEZONES: string[] = (() => {
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
    return intl.supportedValuesOf?.("timeZone") ?? [];
  } catch {
    return [];
  }
})();
function fmtVersion(v: unknown): string {
  if (!v) return "—";
  if (typeof v === "object" && v !== null && "name" in v) return String((v as { name: string }).name);
  return String(v);
}

export default function ServerEditor() {
  const [form, setForm] = useState<ServerInfo>(DEFAULTS);
  const [original, setOriginal] = useState<ServerInfo>(DEFAULTS);
  const [java, setJava] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const r = await api<Response>("/admin/server-info");
      setForm(r.info); setOriginal(r.info); setJava(r.java);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load server info");
    } finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(original), [form, original]);

  const setField = <K extends keyof ServerInfo>(key: K, value: ServerInfo[K]) => {
    setForm(f => ({ ...f, [key]: value }));
    if (errors[key as string]) {
      setErrors(er => { const n = { ...er }; delete n[key as string]; return n; });
    }
  };

  const save = async () => {
    setSaving(true); setErrors({});
    try {
      await api("/admin/server-info", { method: "PUT", body: JSON.stringify(form) });
      setOriginal(form);
      showToast("success", "Server info saved");
      load(true);
    } catch (e: any) {
      if (e?.fields) { setErrors(e.fields); showToast("error", "Please fix the highlighted fields"); }
      else showToast("error", e?.message || "Failed to save");
    } finally { setSaving(false); }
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
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Server className="w-5 h-5 text-primary" /> Server Information
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Join addresses, live status, and clock display.
          </p>
        </div>
        <button onClick={() => load(true)} disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh status
        </button>
      </div>

      <div className="glass rounded-2xl p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${!form.javaEnabled ? "bg-text-muted" : java?.online ? "bg-primary" : "bg-red-500"}`} />
            <span className="font-semibold text-sm">
              {!form.javaEnabled ? "Java disabled" : java?.online ? "Server online" : "Server offline"}
            </span>
          </div>
          <span className="text-xs text-text-muted">{java?.stale ? "Stale" : "Live"}</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-lg bg-surface-2 p-3">
            <div className="text-xs text-text-muted mb-1 flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Players online</div>
            <div className="font-bold text-2xl tabular-nums">
              {java?.players.online ?? 0}
              <span className="text-text-muted text-sm"> / {java?.players.max || form.maxPlayers}</span>
            </div>
            {form.bedrockEnabled && (
              <div className="text-xs text-text-muted mt-1 flex items-center gap-1">
                <Gamepad2 className="w-3 h-3" /> Java + Bedrock combined
              </div>
            )}
          </div>
          <div className="rounded-lg bg-surface-2 p-3">
            <div className="text-xs text-text-muted mb-1 flex items-center gap-1">
              {java?.online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />} Version
            </div>
            <div className="font-bold text-2xl">{fmtVersion(java?.version) !== "—" ? fmtVersion(java?.version) : form.serverVersion}</div>
          </div>
        </div>
      </div>
      <form onSubmit={e => { e.preventDefault(); if (dirty) save(); }} className="space-y-4">
        <div className="glass rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Server Host / IP</label>
            <input value={form.serverIp} onChange={e => setField("serverIp", e.target.value)}
              placeholder="konoha.mcindo.my.id" disabled={saving}
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none font-mono text-sm ${errors.serverIp ? "border-red-500" : "border-border focus:border-primary"}`} />
            {errors.serverIp && <p className="text-xs text-red-400 mt-1">{errors.serverIp}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Java Edition</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.javaEnabled} onChange={e => setField("javaEnabled", e.target.checked)}
                    disabled={saving} className="accent-primary" />
                  <span className="text-xs">Supported</span>
                </label>
              </div>
              <input value={form.serverPort} onChange={e => setField("serverPort", e.target.value)}
                placeholder="25565" disabled={saving || !form.javaEnabled}
                className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none font-mono text-sm ${errors.serverPort ? "border-red-500" : "border-border focus:border-primary"} disabled:opacity-50`} />
              {errors.serverPort && <p className="text-xs text-red-400">{errors.serverPort}</p>}
            </div>

            <div className="rounded-xl border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Bedrock Edition</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.bedrockEnabled} onChange={e => setField("bedrockEnabled", e.target.checked)}
                    disabled={saving} className="accent-primary" />
                  <span className="text-xs">Supported</span>
                </label>
              </div>
              <input value={form.bedrockPort} onChange={e => setField("bedrockPort", e.target.value)}
                placeholder="19132" disabled={saving || !form.bedrockEnabled}
                className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none font-mono text-sm ${errors.bedrockPort ? "border-red-500" : "border-border focus:border-primary"} disabled:opacity-50`} />
              {errors.bedrockPort && <p className="text-xs text-red-400">{errors.bedrockPort}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5">Fallback Version</label>
              <input value={form.serverVersion} onChange={e => setField("serverVersion", e.target.value)}
                placeholder="1.21" disabled={saving}
                className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${errors.serverVersion ? "border-red-500" : "border-border focus:border-primary"}`} />
              {errors.serverVersion && <p className="text-xs text-red-400 mt-1">{errors.serverVersion}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Fallback Max Players</label>
              <input value={form.maxPlayers} onChange={e => setField("maxPlayers", e.target.value)}
                placeholder="100" disabled={saving}
                className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${errors.maxPlayers ? "border-red-500" : "border-border focus:border-primary"}`} />
              {errors.maxPlayers && <p className="text-xs text-red-400 mt-1">{errors.maxPlayers}</p>}
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 space-y-3">
          <h3 className="font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Clock</h3>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={form.showLiveClock} onChange={e => setField("showLiveClock", e.target.checked)}
              disabled={saving} className="accent-primary" />
            <span className="text-sm">Show live clock on homepage</span>
          </label>

          <div>
            <label className="block text-sm font-medium mb-1.5">Server Timezone</label>
            <input
              list="tz-list"
              value={form.siteTimezone}
              onChange={e => setField("siteTimezone", e.target.value)}
              placeholder="auto, or e.g. Asia/Jakarta"
              disabled={saving || !form.showLiveClock}
              className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none font-mono text-sm ${errors.siteTimezone ? "border-red-500" : "border-border focus:border-primary"} disabled:opacity-50`}
            />
            <datalist id="tz-list">
              <option value="auto" />
              {TIMEZONES.map(tz => <option key={tz} value={tz} />)}
            </datalist>
            {errors.siteTimezone && <p className="text-xs text-red-400 mt-1">{errors.siteTimezone}</p>}
            <p className="text-xs text-text-muted mt-1">
              <strong>auto</strong> = visitor's local time. Type "jaka", "new_york", etc. to search {TIMEZONES.length} zones.
            </p>
          </div>
        </div>

        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="text-sm">
            {dirty ? <span className="text-amber-400">● Unsaved changes</span> : <span className="text-text-muted">All changes saved</span>}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setForm(original); setErrors({}); }} disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-40">
              <RotateCcw className="w-4 h-4" /> Discard
            </button>
            <button type="submit" disabled={!dirty || saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm disabled:opacity-40">
              <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}