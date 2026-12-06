import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Box, ArrowRight, AlertCircle } from "lucide-react";
import { api, ApiError } from "../lib/api";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [uuid, setUuid] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<{ user: unknown }>("/auth/session")
      .then(() => navigate("/admin/dashboard", { replace: true }))
      .catch(() => { /* not logged in */ });
  }, [navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUuid = uuid.trim().toLowerCase();
    const trimmedUsername = username.trim();

    if (trimmedUsername.length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    if (!UUID_RE.test(trimmedUuid)) {
      setError("Minecraft UUID must be in 8-4-4-4-12 format");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          uuid: trimmedUuid,
          username: trimmedUsername,
          password,
        }),
      });
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Invalid credentials"
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background:
          "radial-gradient(circle at 50% 30%, rgba(34,197,94,0.12), transparent 50%), #0a0e17",
      }}
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <Box className="w-8 h-8 text-primary" />
            <span className="font-bold text-xl">KonohaMC</span>
          </div>
          <h1 className="text-2xl font-bold mb-1">Admin Access</h1>
          <p className="text-sm text-text-muted">
            Authorized staff only. Verify your identity.
          </p>
        </div>

        <form onSubmit={onSubmit} className="glass rounded-2xl p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1.5">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Your admin username"
              autoComplete="username"
              spellCheck={false}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Minecraft UUID
            </label>
            <input
              type="text"
              value={uuid}
              onChange={e => setUuid(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Your admin password"
              autoComplete="current-password"
              className="w-full px-3 py-2.5 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-background font-semibold hover:brightness-110 disabled:opacity-60 transition"
          >
            {loading ? "Signing in..." : "Sign In"}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/" className="text-xs text-text-muted hover:text-text">
            ← Back to homepage
          </Link>
        </div>
      </div>
    </div>
  );
}