import { useEffect, useState } from "react";
import { Users, Wifi, WifiOff, RefreshCw, Gamepad2 } from "lucide-react";
import { api } from "../lib/api";
import LiveClock from "./LiveClock";

interface StatusData {
  online: boolean;
  players: { online: number; max: number };
  version: unknown;
  lastUpdated: string | null;
  stale: boolean;
}

interface Response {
  host: string;
  java: StatusData;
  bedrockEnabled: boolean;
  javaEnabled: boolean;
  siteTimezone: string;
  showLiveClock: boolean;
}

function fmtVersion(v: unknown): string {
  if (!v) return "—";
  if (typeof v === "object" && v !== null && "name" in v) return String((v as { name: string }).name);
  return String(v);
}

function fmtSync(iso: string | null): string {
  if (!iso) return "—";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}
export default function ServerStatus() {
  const [data, setData] = useState<Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    try { setData(await api<Response>("/public/server-status")); }
    catch { /* keep last */ }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => {
    load();
    const id = setInterval(() => load(), 30_000);
    return () => clearInterval(id);
  }, []);

  const online = data?.java.online ?? false;
  const players = data?.java.players ?? { online: 0, max: 0 };
  const version = fmtVersion(data?.java.version);

  return (
    <div className="glass rounded-2xl p-5 sm:p-6 w-full max-w-sm mx-auto lg:mx-0">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`relative w-2.5 h-2.5 rounded-full ${online ? "bg-primary" : "bg-red-500"}`}>
            {online && <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />}
          </div>
          <span className="text-sm font-semibold">
            {loading ? "Checking..." : online ? "Server online" : "Server offline"}
          </span>
        </div>
        <button onClick={() => load(true)} disabled={refreshing}
          className="p-1.5 rounded-md hover:bg-surface-2/60 text-text-muted disabled:opacity-50" aria-label="Refresh">
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="rounded-xl bg-surface-2/60 p-4 mb-3">
        <div className="flex items-center gap-1.5 text-xs text-text-muted mb-1">
          <Users className="w-3.5 h-3.5" /> Players online
        </div>
        <div className="font-bold text-3xl tabular-nums">
          {players.online}
          <span className="text-text-muted text-base"> / {players.max || "—"}</span>
        </div>
        {data?.bedrockEnabled && (
          <div className="text-xs text-text-muted mt-1 flex items-center gap-1">
            <Gamepad2 className="w-3 h-3" /> Includes Java + Bedrock
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-text-muted mb-2">
        <div className="flex items-center gap-1.5">
          {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
          {version}
        </div>
        <span title={data?.java.lastUpdated || ""}>Sync: {fmtSync(data?.java.lastUpdated ?? null)}</span>
      </div>

      {data?.showLiveClock && (
        <div className="pt-2 border-t border-border/50">
          <LiveClock timezone={data.siteTimezone} />
        </div>
      )}
    </div>
  );
}