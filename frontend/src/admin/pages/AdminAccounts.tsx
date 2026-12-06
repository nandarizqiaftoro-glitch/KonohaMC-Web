import { useEffect, useState } from "react";
import {
  Plus, Trash2, Pencil, X, AlertCircle, UserCog, Shield, Info,
  KeyRound, Copy, Check, Eye, EyeOff,
} from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { useAdmin } from "../AdminContext";
import { usePfpMap } from "../../lib/usePfpMap";

interface Account {
  id: string;
  minecraftUuid: string;
  username: string | null;
  role: string;
  createdAt: string;
  updatedAt: string;
  _count?: { sessions: number };
}

const ROLES = ["OWNER", "DEV", "ADMIN"] as const;
type Role = typeof ROLES[number];

const ROLE_COLORS: Record<string, string> = {
  OWNER: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  DEV: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  ADMIN: "text-blue-400 bg-blue-400/10 border-blue-400/20",
};

function initials(u: Account) {
  const s = u.username || u.minecraftUuid;
  return s.slice(0, 2).toUpperCase();
}

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function Avatar({ acc, pfpUrl }: { acc: Account; pfpUrl: string | undefined }) {
  if (pfpUrl) {
    return (
      <img
        src={pfpUrl}
        alt=""
        className="w-9 h-9 rounded-lg object-cover border border-border shrink-0"
      />
    );
  }
  return (
    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-background text-xs shrink-0">
      {initials(acc)}
    </div>
  );
}

export default function AdminAccounts() {
  const { user } = useAdmin();
  const pfpMap = usePfpMap();
  const [items, setItems] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);

  const isPrivileged = user?.role === "OWNER" || user?.role === "DEV";

  const load = async () => {
    try {
      const d = await api<{ items: Account[] }>("/admin/accounts");
      setItems(d.items);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (!isPrivileged) {
    return (
      <div className="max-w-3xl">
        <div className="glass rounded-2xl p-8 text-center">
          <Shield className="w-8 h-8 text-red-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold mb-1">Access Denied</h3>
          <p className="text-sm text-text-muted">
            Admin account management is only available to OWNER and DEV roles.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="glass rounded-2xl h-20 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <UserCog className="w-5 h-5 text-primary" /> Admin Accounts
          </h2>
          <p className="text-sm text-text-muted mt-1">Manage who can access the admin panel.</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110">
          <Plus className="w-4 h-4" /> New Account
        </button>
      </div>

      <div className="glass rounded-xl p-3 mb-4 flex items-start gap-2 text-xs text-text-muted">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div>
          <strong className="text-text">OWNER and DEV have identical permissions.</strong> Both can manage all
          accounts, settings, and content. Use whichever label fits the person.
          <strong className="text-text"> ADMIN</strong> has content access only (no account management).
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-text-muted uppercase">
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 font-medium">User</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">UUID</th>
                <th className="text-center px-4 py-3 font-medium">Role</th>
                <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Created</th>
                <th className="text-center px-4 py-3 font-medium hidden lg:table-cell">Sessions</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(acc => {
                const isSelf = acc.id === user?.id;
                return (
                  <tr key={acc.id} className="border-b border-border/50 hover:bg-surface-2/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar acc={acc} pfpUrl={pfpMap[acc.minecraftUuid]} />
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            {acc.username || "(no username)"}
                            {isSelf && <span className="ml-2 text-xs text-primary">(you)</span>}
                          </div>
                          <div className="text-xs text-text-muted md:hidden font-mono break-all">
                            {acc.minecraftUuid}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell font-mono text-xs text-text-muted">
                      <div className="break-all max-w-[280px]">{acc.minecraftUuid}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-md border text-xs font-semibold ${ROLE_COLORS[acc.role] || ""}`}>
                        {acc.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-text-muted">
                      {relTime(acc.createdAt)}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-center text-xs text-text-muted">
                      {acc._count?.sessions ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setEditing(acc)}
                          className="p-1.5 rounded-md hover:bg-surface-2" title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleting(acc)} disabled={isSelf}
                          className="p-1.5 rounded-md hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"
                          title={isSelf ? "Cannot delete yourself" : "Delete"}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && <CreateModal onCancel={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />}
      {editing && <EditModal account={editing} isSelf={editing.id === user!.id} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      {deleting && <DeleteModal account={deleting} onCancel={() => setDeleting(null)} onDeleted={() => { setDeleting(null); load(); }} />}
    </div>
  );
}
function CreateModal({
  onCancel, onCreated,
}: { onCancel: () => void; onCreated: () => void; }) {
  const [uuid, setUuid] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("ADMIN");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCancel]);

  const genPassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let s = "";
    for (let i = 0; i < 20; i++) s += chars[Math.floor(Math.random() * chars.length)];
    setPassword(s); setShowPw(true);
  };

  const copyPw = async () => {
    try { await navigator.clipboard.writeText(password); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { /* ignore */ }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setErrors({});
    if (!uuid.trim()) return setError("UUID required");
    if (!username.trim()) return setError("Username required");
    if (password.length < 12) return setError("Password must be at least 12 characters");
    setSubmitting(true);
    try {
      await api("/admin/accounts", {
        method: "POST",
        body: JSON.stringify({
          minecraftUuid: uuid.trim().toLowerCase(),
          username: username.trim(),
          password, role,
        }),
      });
      showToast("success", `Account created: ${username}`);
      onCreated();
    } catch (err: any) {
      if (err?.fields) setErrors(err.fields);
      setError(err?.message || "Failed to create");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><UserCog className="w-4 h-4 text-primary" /> New Admin Account</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium mb-1.5">Minecraft UUID</label>
          <input value={uuid} onChange={e => setUuid(e.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            disabled={submitting}
            className={`w-full px-3 py-2 rounded-lg bg-surface-2 border font-mono text-sm focus:outline-none ${errors.minecraftUuid ? "border-red-500" : "border-border focus:border-primary"}`} />
          {errors.minecraftUuid && <p className="text-xs text-red-400 mt-1">{errors.minecraftUuid}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Username</label>
          <input value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. cacalya"
            disabled={submitting}
            className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${errors.username ? "border-red-500" : "border-border focus:border-primary"}`} />
          {errors.username && <p className="text-xs text-red-400 mt-1">{errors.username}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5 flex items-center justify-between">
            <span>Password (min 12 chars)</span>
            <button type="button" onClick={genPassword} disabled={submitting} className="text-xs text-primary hover:underline">Generate</button>
          </label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Strong password" disabled={submitting}
              className={`w-full px-3 py-2 pr-20 rounded-lg bg-surface-2 border font-mono text-sm focus:outline-none ${errors.password ? "border-red-500" : "border-border focus:border-primary"}`} />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-0.5">
              <button type="button" onClick={() => setShowPw(s => !s)} className="p-1.5 rounded hover:bg-surface text-text-muted">
                {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button type="button" onClick={copyPw} className="p-1.5 rounded hover:bg-surface text-text-muted">
                {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Role</label>
          <select value={role} onChange={e => setRole(e.target.value as Role)} disabled={submitting}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none">
            <option value="OWNER">OWNER (full access)</option>
            <option value="DEV">DEV (full access, same as OWNER)</option>
            <option value="ADMIN">ADMIN (content only)</option>
          </select>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Creating..." : "Create Account"}
          </button>
        </div>
      </form>
    </div>
  );
}

function EditModal({
  account, isSelf, onCancel, onSaved,
}: { account: Account; isSelf: boolean; onCancel: () => void; onSaved: () => void; }) {
  const [username, setUsername] = useState(account.username || "");
  const [role, setRole] = useState(account.role);
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onCancel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setErrors({});
    if (password && password.length < 12) return setError("Password must be at least 12 characters");
    const body: any = {};
    if (username.trim() !== (account.username || "")) body.username = username.trim();
    if (role !== account.role) body.role = role;
    if (password) body.password = password;
    if (Object.keys(body).length === 0) { onCancel(); return; }
    setSubmitting(true);
    try {
      await api(`/admin/accounts/${account.id}`, { method: "PUT", body: JSON.stringify(body) });
      showToast("success", body.password ? "Password reset, user must re-login" : "Account updated");
      onSaved();
    } catch (err: any) {
      if (err?.fields) setErrors(err.fields);
      setError(err?.message || "Failed to save");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit} className="glass rounded-2xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2"><Pencil className="w-4 h-4 text-primary" /> Edit Account</h3>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <div className="text-xs text-text-muted font-mono bg-surface-2 rounded px-2 py-1.5 break-all">{account.minecraftUuid}</div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Username</label>
          <input value={username} onChange={e => setUsername(e.target.value)} disabled={submitting}
            className={`w-full px-3 py-2 rounded-lg bg-surface-2 border focus:outline-none ${errors.username ? "border-red-500" : "border-border focus:border-primary"}`} />
          {errors.username && <p className="text-xs text-red-400 mt-1">{errors.username}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Role {isSelf && <span className="text-xs text-text-muted font-normal">(cannot change own role)</span>}</label>
          <select value={role} onChange={e => setRole(e.target.value)} disabled={submitting || isSelf}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none disabled:opacity-50">
            {isSelf ? (
              <option value={account.role}>{account.role}</option>
            ) : (
              <>
                <option value="OWNER">OWNER (full access)</option>
                <option value="DEV">DEV (full access, same as OWNER)</option>
                <option value="ADMIN">ADMIN (content only)</option>
              </>
            )}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" /> Reset password <span className="text-xs text-text-muted font-normal">(optional, signs out all sessions)</span>
          </label>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Leave empty to keep current" disabled={submitting}
              className={`w-full px-3 py-2 pr-10 rounded-lg bg-surface-2 border font-mono text-sm focus:outline-none ${errors.password ? "border-red-500" : "border-border focus:border-primary"}`} />
            <button type="button" onClick={() => setShowPw(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-surface text-text-muted">
              {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 disabled:opacity-50">
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function DeleteModal({
  account, onCancel, onDeleted,
}: { account: Account; onCancel: () => void; onDeleted: () => void; }) {
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null); setSubmitting(true);
    try {
      await api(`/admin/accounts/${account.id}`, { method: "DELETE" });
      showToast("success", "Account deleted");
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
    } finally { setSubmitting(false); }
  };

  const target = account.username || account.minecraftUuid.slice(0, 8);
  const matches = confirm === target;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onCancel}>
      <div onClick={e => e.stopPropagation()} className="glass rounded-2xl p-6 w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2 text-red-400"><Trash2 className="w-4 h-4" /> Delete Account</h3>
          <button onClick={onCancel} className="p-1 rounded hover:bg-surface-2"><X className="w-4 h-4" /></button>
        </div>
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <p className="text-sm">
          Permanently delete <strong>{target}</strong> ({account.role}). All sessions invalidated.
        </p>
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Type <span className="font-mono text-red-400">{target}</span> to confirm:
          </label>
          <input value={confirm} onChange={e => setConfirm(e.target.value)} placeholder={target}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-red-500 focus:outline-none font-mono text-sm" />
        </div>
        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} disabled={submitting} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
          <button onClick={submit} disabled={!matches || submitting}
            className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold text-sm hover:brightness-110 disabled:opacity-40">
            {submitting ? "Deleting..." : "Delete Account"}
          </button>
        </div>
      </div>
    </div>
  );
}