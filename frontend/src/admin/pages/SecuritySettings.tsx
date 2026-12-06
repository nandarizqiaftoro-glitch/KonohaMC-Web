import { useEffect, useState } from "react";
import {
  Shield, KeyRound, Monitor, LogOut, Clock, AlertCircle,
  CheckCircle2, XCircle, RefreshCw, Eye, EyeOff, Info,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { useAdmin } from "../AdminContext";

interface Overview {
  user: { id: string; username: string | null; role: string; createdAt: string };
  currentSession: { id: string; createdAt: string; expiresAt: string } | null;
  lastLogin: string | null;
}

interface Session {
  id: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
  user: { id: string; username: string | null; minecraftUuid: string; role: string };
}

interface LoginEntry {
  id: string;
  action: string;
  success: boolean;
  createdAt: string;
  user: { username: string | null; minecraftUuid: string; role: string } | null;
}

const ROLE_LABEL: Record<string, string> = {
  OWNER: "text-amber-400",
  DEV: "text-amber-400",
  ADMIN: "text-blue-400",
};

function rel(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function abs(iso: string) {
  return new Date(iso).toLocaleString();
}

function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h >= 1) return `${h}h ${m}m left`;
  return `${m}m left`;
}

export default function SecuritySettings() {
  const { user, logout } = useAdmin();
  const isPrivileged = user?.role === "OWNER" || user?.role === "DEV";

  const [overview, setOverview] = useState<Overview | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [logins, setLogins] = useState<LoginEntry[]>([]);
  const [loginScope, setLoginScope] = useState<"all" | "self">("self");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const [o, h] = await Promise.all([
        api<Overview>("/admin/security/overview"),
        api<{ items: LoginEntry[]; scope: "all" | "self" }>("/admin/security/login-history?limit=15"),
      ]);
      setOverview(o);
      setLogins(h.items);
      setLoginScope(h.scope);

      if (isPrivileged) {
        const s = await api<{ items: Session[] }>("/admin/security/sessions");
        setSessions(s.items);
      }
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-line */ }, []);

  const revokeSession = async (s: Session) => {
    if (s.isCurrent) {
      if (!confirm("This is your current session. Revoking will log you out. Continue?")) return;
    }
    try {
      await api(`/admin/security/sessions/${s.id}`, { method: "DELETE" });
      showToast("success", "Session revoked");
      if (s.isCurrent) {
        await logout();
      } else {
        load(true);
      }
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to revoke");
    }
  };

  const revokeAllForUser = async (userId: string, username: string) => {
    if (!confirm(`Revoke ALL sessions for ${username}? They'll be signed out everywhere.`)) return;
    try {
      const r = await api<{ revoked: number }>(`/admin/security/sessions/user/${userId}`, { method: "DELETE" });
      showToast("success", `${r.revoked} session(s) revoked`);
      load(true);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to revoke");
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl space-y-4">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-32 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" /> Security Settings
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Password, active sessions and login activity.
          </p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {overview && (
        <div className="glass rounded-2xl p-5">
          <h3 className="font-semibold mb-3">Account summary</h3>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div>
              <div className="text-xs text-text-muted">Signed in as</div>
              <div className="font-medium">{overview.user.username || "(no username)"}</div>
              <div className={`text-xs font-semibold ${ROLE_LABEL[overview.user.role] || ""}`}>
                {overview.user.role}
              </div>
            </div>
            <div>
              <div className="text-xs text-text-muted">Last login</div>
              <div>{overview.lastLogin ? rel(overview.lastLogin) : "—"}</div>
              {overview.lastLogin && (
                <div className="text-xs text-text-muted">{abs(overview.lastLogin)}</div>
              )}
            </div>
            {overview.currentSession && (
              <div>
                <div className="text-xs text-text-muted">Current session expires</div>
                <div>{timeLeft(overview.currentSession.expiresAt)}</div>
                <div className="text-xs text-text-muted">{abs(overview.currentSession.expiresAt)}</div>
              </div>
            )}
          </div>
        </div>
      )}

      <ChangePasswordCard />

      {isPrivileged && (
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Monitor className="w-4 h-4 text-primary" /> Active sessions
              <span className="text-xs text-text-muted font-normal">({sessions.length})</span>
            </h3>
          </div>

          {sessions.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No active sessions.</p>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-sm">
                <thead className="text-xs text-text-muted uppercase">
                  <tr className="border-b border-border">
                    <th className="text-left px-2 py-2 font-medium">User</th>
                    <th className="text-left px-2 py-2 font-medium hidden sm:table-cell">Started</th>
                    <th className="text-left px-2 py-2 font-medium">Expires</th>
                    <th className="text-right px-2 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map(s => (
                    <tr key={s.id} className="border-b border-border/50">
                      <td className="px-2 py-2">
                        <div className="font-medium">
                          {s.user.username || s.user.minecraftUuid.slice(0, 8)}
                          {s.isCurrent && (
                            <span className="ml-2 text-xs text-primary">(this session)</span>
                          )}
                        </div>
                        <div className="text-xs text-text-muted">{s.user.role}</div>
                      </td>
                      <td className="px-2 py-2 hidden sm:table-cell text-xs text-text-muted">
                        {rel(s.createdAt)}
                      </td>
                      <td className="px-2 py-2 text-xs">
                        <div>{timeLeft(s.expiresAt)}</div>
                        <div className="text-text-muted">{abs(s.expiresAt)}</div>
                      </td>
                      <td className="px-2 py-2 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => revokeSession(s)}
                            className="p-1.5 rounded hover:bg-red-500/10 hover:text-red-400"
                            title="Revoke this session"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                          {!s.isCurrent && (
                            <button
                              onClick={() => revokeAllForUser(s.user.id, s.user.username || s.user.minecraftUuid)}
                              className="p-1.5 rounded hover:bg-red-500/10 hover:text-red-400"
                              title={`Revoke ALL sessions for ${s.user.username || "this user"}`}
                            >
                              <LogOut className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <h3 className="font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" /> Recent login activity
          </h3>
          <div className="text-xs text-text-muted">
            {loginScope === "all" ? "Showing all users" : "Showing your activity"}
          </div>
        </div>

        {logins.length === 0 ? (
          <p className="text-sm text-text-muted py-4 text-center">No login activity yet.</p>
        ) : (
          <div className="space-y-1">
            {logins.map(l => (
              <div
                key={l.id}
                className="flex items-center gap-3 p-2 rounded-md hover:bg-surface-2/40 text-sm"
              >
                {l.success ? (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="truncate">
                    <span className="font-medium">{l.user?.username || "(system)"}</span>
                    <span className="text-text-muted ml-2 text-xs">
                      {l.success ? "signed in" : "failed login"}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-text-muted whitespace-nowrap">
                  {rel(l.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-5">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Info className="w-4 h-4 text-primary" /> Security policy
        </h3>
        <ul className="space-y-2 text-sm text-text-muted">
          <li className="flex items-start gap-2">
            <span className="text-primary shrink-0 mt-0.5">•</span>
            Passwords are hashed with <strong className="text-text">Argon2id</strong> (industry-standard, memory-hard). Never stored or logged in plaintext.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary shrink-0 mt-0.5">•</span>
            Sessions expire after <strong className="text-text">8 hours</strong> and use HttpOnly, SameSite=Lax cookies.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary shrink-0 mt-0.5">•</span>
            Login attempts are limited to <strong className="text-text">10 per 15 minutes</strong> per IP.
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary shrink-0 mt-0.5">•</span>
            <span><strong className="text-text">OWNER</strong> and <strong className="text-text">DEV</strong> have identical full access. <strong className="text-text">ADMIN</strong> has content-only access.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary shrink-0 mt-0.5">•</span>
            The website <strong className="text-text">never touches server control</strong> — all game-server operations stay in Pterodactyl.
          </li>
        </ul>
      </div>
    </div>
  );
}

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const strength = (() => {
    const p = newPassword;
    if (!p) return { score: 0, label: "", color: "" };
    let s = 0;
    if (p.length >= 12) s++;
    if (p.length >= 16) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[a-z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    if (s <= 2) return { score: s, label: "Weak", color: "bg-red-500" };
    if (s <= 4) return { score: s, label: "Fair", color: "bg-amber-500" };
    return { score: s, label: "Strong", color: "bg-primary" };
  })();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setErrors({});
    if (!currentPassword) return setError("Current password is required");
    if (newPassword.length < 12) return setError("New password must be at least 12 characters");
    if (newPassword !== confirmPassword) return setError("New passwords don't match");
    if (newPassword === currentPassword) return setError("New password must differ from current");

    setSubmitting(true);
    try {
      await api("/admin/security/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      showToast("success", "Password changed — other sessions signed out");
    } catch (err: any) {
      if (err?.fields) setErrors(err.fields);
      setError(err?.message || "Failed to change password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="font-semibold mb-3 flex items-center gap-2">
        <KeyRound className="w-4 h-4 text-primary" /> Change password
      </h3>

      <form onSubmit={submit} className="space-y-3 max-w-md">
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1.5">Current password</label>
          <div className="relative">
            <input
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              disabled={submitting}
              autoComplete="current-password"
              className="w-full px-3 py-2 pr-10 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => setShowCurrent(s => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-surface text-text-muted"
            >
              {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">New password (min 12 chars)</label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              disabled={submitting}
              autoComplete="new-password"
              className="w-full px-3 py-2 pr-10 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => setShowNew(s => !s)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-surface text-text-muted"
            >
              {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          {newPassword && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden">
                <div className={`h-full ${strength.color} transition-all`} style={{ width: `${(strength.score / 6) * 100}%` }} />
              </div>
              <span className="text-xs text-text-muted">{strength.label}</span>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">Confirm new password</label>
          <input
            type={showNew ? "text" : "password"}
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            disabled={submitting}
            autoComplete="new-password"
            className={`w-full px-3 py-2 rounded-lg bg-surface-2 border font-mono text-sm focus:outline-none ${
              confirmPassword && confirmPassword !== newPassword ? "border-red-500" : "border-border focus:border-primary"
            }`}
          />
          {confirmPassword && confirmPassword !== newPassword && (
            <p className="text-xs text-red-400 mt-1">Passwords do not match</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || !currentPassword || newPassword.length < 12 || newPassword !== confirmPassword}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-40"
        >
          <KeyRound className="w-4 h-4" />
          {submitting ? "Updating..." : "Change password"}
        </button>
      </form>
    </div>
  );
}