import { useEffect, useState } from "react";
import {
  Server, Users, Globe, Activity, Megaphone, Clock, RefreshCw,
} from "lucide-react";
import { api } from "../../lib/api";

interface DashboardData {
  user: { id: string; minecraftUuid: string; username: string | null; role: string };
  site: { title: string; description: string };
  server: {
    online: boolean;
    players: { online: number; max: number };
    version: unknown;
    lastUpdated: string | null;
    stale?: boolean;
  };
  latestAnnouncements: Array<{
    id: string;
    title: string;
    createdAt: string;
    published: boolean;
    pinned: boolean;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    resource: string | null;
    success: boolean;
    createdAt: string;
    user: { minecraftUuid: string; role: string } | null;
  }>;
  lastSync: string | null;
}

function StatCard({
  icon: Icon, label, value, hint, accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  hint?: string;
  accent?: "green" | "amber" | "blue" | "red";
}) {
  const color =
    accent === "amber" ? "text-amber-400 bg-amber-400/10 border-amber-400/20"
    : accent === "blue" ? "text-blue-400 bg-blue-400/10 border-blue-400/20"
    : accent === "red" ? "text-red-400 bg-red-400/10 border-red-400/20"
    : "text-primary bg-primary/10 border-primary/20";

  return (
    <div className="glass rounded-2xl p-5">
      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold tabular-nums mb-0.5">{value}</div>
      <div className="text-sm text-text-muted">{label}</div>
      {hint && <div className="text-xs text-text-muted mt-1">{hint}</div>}
    </div>
  );
}

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function Overview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const d = await api<DashboardData>("/admin/dashboard");
      setData(d);
    } catch {
      /* keep last */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="glass rounded-2xl p-5 h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass rounded-2xl p-8 text-center max-w-3xl">
        <p className="text-text-muted mb-3">Could not load dashboard.</p>
        <button onClick={() => load(true)} className="text-primary hover:underline text-sm">
          Retry
        </button>
      </div>
    );
  }

  const version =
    typeof data.server.version === "object" && data.server.version
      ? (data.server.version as { name?: string }).name || "—"
      : (data.server.version as string | null) || "—";

  const username = data.user.username || data.user.minecraftUuid;
  const heading = data.user.username
    ? `${data.user.role} ${data.user.username}`
    : data.user.minecraftUuid;

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold">Welcome back, {heading}</h2>
          <p className="text-sm text-text-muted">
            Signed in as <span className="font-medium text-text">{username}</span> ({data.user.role})
          </p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Server}
          label="Server status"
          value={data.server.online ? "Online" : "Offline"}
          accent={data.server.online ? "green" : "red"}
          hint={data.server.stale ? "Cached (stale)" : "Live"}
        />
        <StatCard
          icon={Users}
          label="Players online"
          value={`${data.server.players.online} / ${data.server.players.max || "—"}`}
        />
        <StatCard icon={Globe} label="Version" value={String(version)} accent="blue" />
        <StatCard
          icon={Clock}
          label="Last sync"
          value={data.lastSync ? relTime(data.lastSync) : "—"}
          hint={data.server.stale ? "Data may be outdated" : undefined}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Latest announcements</h3>
          </div>
          {data.latestAnnouncements.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No announcements yet.</p>
          ) : (
            <div className="space-y-1">
              {data.latestAnnouncements.map(a => (
                <div key={a.id} className="p-2.5 rounded-lg hover:bg-surface-2/40 transition-colors">
                  <div className="text-sm font-medium truncate">{a.title}</div>
                  <div className="text-xs text-text-muted">
                    {relTime(a.createdAt)}
                    {!a.published && <span className="ml-2 text-amber-400">(draft)</span>}
                    {a.pinned && <span className="ml-2 text-primary">(pinned)</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-primary" />
            <h3 className="font-semibold">Recent activity</h3>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No activity yet.</p>
          ) : (
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {data.recentActivity.map(a => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-surface-2/40 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        a.success ? "bg-primary" : "bg-red-500"
                      }`}
                    />
                    <span className="truncate">{a.action}</span>
                  </div>
                  <span className="text-xs text-text-muted shrink-0">
                    {relTime(a.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}