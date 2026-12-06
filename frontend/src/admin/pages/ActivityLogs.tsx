import { useEffect, useState } from "react";
import {
  Search, Filter, ChevronLeft, ChevronRight, RefreshCw,
  CheckCircle2, XCircle, Activity, X, Copy, Download,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface LogUser {
  minecraftUuid: string;
  username: string | null;
  role: string;
}

interface ActivityLog {
  id: string;
  action: string;
  resource: string | null;
  previousValue: string | null;
  newValue: string | null;
  success: boolean;
  createdAt: string;
  user: LogUser | null;
}

interface LogsResponse {
  items: ActivityLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function absTime(iso: string) {
  return new Date(iso).toLocaleString();
}

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function userLabel(u: LogUser | null): string {
  if (!u) return "(system)";
  return u.username || u.minecraftUuid.slice(0, 8) + "…";
}

export default function ActivityLogs() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [action, setAction] = useState("");
  const [success, setSuccess] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [data, setData] = useState<LogsResponse | null>(null);
  const [actions, setActions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [detail, setDetail] = useState<ActivityLog | null>(null);

  // Debounce search 300ms
  useEffect(() => {
    const h = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(h);
  }, [q]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [debouncedQ, action, success, pageSize]);

  const buildQuery = (extra: Record<string, string | number> = {}) => {
    const p = new URLSearchParams();
    if (debouncedQ) p.set("q", debouncedQ);
    if (action) p.set("action", action);
    if (success) p.set("success", success);
    p.set("page", String(extra.page ?? page));
    p.set("pageSize", String(extra.pageSize ?? pageSize));
    return p.toString();
  };

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const d = await api<LogsResponse>(`/admin/activity-logs?${buildQuery()}`);
      setData(d);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load logs");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    api<{ actions: string[] }>("/admin/activity-logs/actions")
      .then(d => setActions(d.actions))
      .catch(() => { /* ignore */ });
  }, []);

  useEffect(() => { load(); /* eslint-disable-line */ }, [debouncedQ, action, success, page, pageSize]);

  const clearFilters = () => {
    setQ(""); setAction(""); setSuccess(""); setPage(1);
  };

  const hasFilters = Boolean(q || action || success);

  const copyJson = async (json: string | null) => {
    if (!json) return;
    try {
      const pretty = JSON.stringify(JSON.parse(json), null, 2);
      await navigator.clipboard.writeText(pretty);
      showToast("success", "Copied to clipboard");
    } catch {
      showToast("error", "Copy failed");
    }
  };

  const exportCsv = () => {
    if (!data?.items.length) return;
    const rows = [
      ["Time", "User", "Role", "Action", "Resource", "Success"],
      ...data.items.map(i => [
        new Date(i.createdAt).toISOString(),
        i.user?.username || i.user?.minecraftUuid || "system",
        i.user?.role || "",
        i.action,
        i.resource || "",
        i.success ? "yes" : "no",
      ]),
    ];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" /> Activity Logs
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Audit trail of every admin action. Search by action, resource, or user.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            onClick={exportCsv}
            disabled={!data?.items.length}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl p-4 mb-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search action, resource, user..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm"
            />
          </div>
          <select
            value={action}
            onChange={e => setAction(e.target.value)}
            className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm"
          >
            <option value="">All actions</option>
            {actions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select
            value={success}
            onChange={e => setSuccess(e.target.value as "" | "true" | "false")}
            className="px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none text-sm"
          >
            <option value="">All results</option>
            <option value="true">Success only</option>
            <option value="false">Failures only</option>
          </select>
        </div>
        {hasFilters && (
          <div className="flex items-center gap-2 mt-3 text-xs text-text-muted">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters active</span>
            <button onClick={clearFilters} className="text-primary hover:underline inline-flex items-center gap-1 ml-1">
              <X className="w-3 h-3" /> Clear
            </button>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-10 rounded bg-surface-2 animate-pulse" />)}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-12 text-center text-text-muted">
            <Activity className="w-8 h-8 text-primary/40 mx-auto mb-3" />
            {hasFilters ? "No logs match these filters." : "No activity yet."}
            {hasFilters && (
              <div className="mt-3">
                <button onClick={clearFilters} className="text-primary hover:underline text-sm">Clear filters</button>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-text-muted uppercase">
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 font-medium">Time</th>
                    <th className="text-left px-4 py-3 font-medium">User</th>
                    <th className="text-left px-4 py-3 font-medium">Action</th>
                    <th className="text-left px-4 py-3 font-medium">Resource</th>
                    <th className="text-center px-4 py-3 font-medium">Result</th>
                    <th className="text-right px-4 py-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map(item => (
                    <tr key={item.id} className="border-b border-border/50 hover:bg-surface-2/40 transition-colors">
                      <td className="px-4 py-2.5 whitespace-nowrap text-xs">
                        <div>{relTime(item.createdAt)}</div>
                        <div className="text-text-muted text-[10px]" title={absTime(item.createdAt)}>
                          {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="text-sm">{userLabel(item.user)}</div>
                        {item.user?.role && <div className="text-xs text-text-muted">{item.user.role}</div>}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <span className="inline-block px-1.5 py-0.5 rounded bg-surface-2 border border-border">
                          {item.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-muted truncate max-w-[160px]" title={item.resource || ""}>
                        {item.resource || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {item.success ? (
                          <CheckCircle2 className="w-4 h-4 text-primary mx-auto" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => setDetail(item)}
                          className="text-xs text-primary hover:underline"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-border">
              {data.items.map(item => (
                <button
                  key={item.id}
                  onClick={() => setDetail(item)}
                  className="w-full text-left p-3 hover:bg-surface-2/40"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-surface-2 border border-border">
                      {item.action}
                    </span>
                    {item.success ? (
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-400" />
                    )}
                  </div>
                  <div className="text-sm">{userLabel(item.user)}</div>
                  <div className="text-xs text-text-muted mt-0.5">
                    {relTime(item.createdAt)} · {item.resource || "—"}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {data && data.items.length > 0 && (
          <div className="border-t border-border p-3 flex items-center justify-between flex-wrap gap-2 text-sm">
            <div className="text-text-muted text-xs">
              {data.total} total · page {data.page} of {data.totalPages}
            </div>
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={e => setPageSize(Number(e.target.value))}
                className="px-2 py-1 rounded bg-surface-2 border border-border text-xs focus:outline-none"
              >
                {PAGE_SIZE_OPTIONS.map(n => <option key={n} value={n}>{n}/page</option>)}
              </select>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={data.page <= 1}
                className="p-1.5 rounded hover:bg-surface-2 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs tabular-nums">{data.page} / {data.totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                disabled={data.page >= data.totalPages}
                className="p-1.5 rounded hover:bg-surface-2 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {detail && (
        <DetailModal item={detail} onClose={() => setDetail(null)} onCopy={copyJson} />
      )}
    </div>
  );
}

function DetailModal({
  item, onClose, onCopy,
}: {
  item: ActivityLog;
  onClose: () => void;
  onCopy: (json: string | null) => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const fmt = (json: string | null) => {
    if (!json) return null;
    try { return JSON.stringify(JSON.parse(json), null, 2); }
    catch { return json; }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={e => e.stopPropagation()}
        className="glass rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Log Details</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs text-text-muted">Action</div>
            <div className="font-mono">{item.action}</div>
          </div>
          <div>
            <div className="text-xs text-text-muted">Result</div>
            <div className={item.success ? "text-primary" : "text-red-400"}>
              {item.success ? "Success" : "Failure"}
            </div>
          </div>
          <div>
            <div className="text-xs text-text-muted">User</div>
            <div>{userLabel(item.user)}</div>
            {item.user?.role && <div className="text-xs text-text-muted">{item.user.role}</div>}
          </div>
          <div>
            <div className="text-xs text-text-muted">Time</div>
            <div>{absTime(item.createdAt)}</div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-text-muted">Resource</div>
            <div className="font-mono text-xs break-all">{item.resource || "—"}</div>
          </div>
        </div>

        {item.previousValue && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-xs text-text-muted">Previous value</div>
              <button
                onClick={() => onCopy(item.previousValue)}
                className="text-xs text-primary hover:underline inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            <pre className="rounded-lg bg-surface-2 border border-border p-3 text-xs overflow-x-auto max-h-40">
{fmt(item.previousValue)}
            </pre>
          </div>
        )}

        {item.newValue && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-xs text-text-muted">New value</div>
              <button
                onClick={() => onCopy(item.newValue)}
                className="text-xs text-primary hover:underline inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            <pre className="rounded-lg bg-surface-2 border border-border p-3 text-xs overflow-x-auto max-h-40">
{fmt(item.newValue)}
            </pre>
          </div>
        )}

        <div className="text-xs text-text-muted">
          Log ID: <span className="font-mono">{item.id}</span>
        </div>
      </div>
    </div>
  );
}