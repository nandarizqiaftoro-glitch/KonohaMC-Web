import { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Image as ImageIcon, AlertCircle, UserCircle } from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";

interface Pfp {
  id: string;
  url: string;
  assignedUuid: string | null;
  createdAt: string;
}

interface StaffMember {
  id: string;
  name: string;
  uuid: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PfpManager() {
  const [items, setItems] = useState<Pfp[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Pfp | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uuid, setUuid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const [p, s] = await Promise.all([
        api<{ items: Pfp[] }>("/admin/pfp"),
        api<{ items: StaffMember[] }>("/admin/staff"),
      ]);
      setItems(p.items);
      setStaff(s.items.filter(x => x.uuid));
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  const clearForm = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null); setPreview(null); setUuid(""); setError(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const checkSquare = (f: File): Promise<{ w: number; h: number }> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.width, h: img.height });
      img.onerror = () => reject(new Error("Could not read image"));
      img.src = URL.createObjectURL(f);
    });

  const onPickFile = async (f: File) => {
    setError(null);
    if (!/^image\/(png|jpeg|gif|webp)$/.test(f.type)) {
      setError("Only PNG, JPG, GIF, or WebP images");
      return;
    }
    if (f.size > 2 * 1024 * 1024) { setError("Image must be under 2 MB"); return; }
    try {
      const { w, h } = await checkSquare(f);
      if (w !== h) { setError(`Image must be square (1:1). Yours is ${w}Ã—${h}.`); return; }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid image");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!file) return setError("Pick an image first");
    const trimmed = uuid.trim().toLowerCase();
    if (!UUID_RE.test(trimmed)) return setError("UUID must be 8-4-4-4-12 format");

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("uuid", trimmed);
      const res = await fetch("/api/admin/pfp", { method: "POST", body: form, credentials: "include" });
      if (!res.ok) {
        let msg = `Upload failed (HTTP ${res.status})`;
        try {
          const text = await res.text();
          try {
            const j = JSON.parse(text);
            msg = j.error || j.message || msg;
          } catch {
            if (text) msg = `Upload failed: ${text.slice(0, 200)}`;
          }
        } catch { /* ignore */ }
        throw new Error(msg);
      }
      showToast("success", "Profile picture saved");
      clearForm();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    try {
      await api(`/admin/pfp/${deleting.id}`, { method: "DELETE" });
      showToast("success", "Profile picture removed");
      setItems(list => list.filter(i => i.id !== deleting.id));
      setDeleting(null);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const findStaffName = (u: string | null) => {
    if (!u) return null;
    return staff.find(s => s.uuid === u)?.name || null;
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
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <UserCircle className="w-5 h-5 text-primary" /> Profile Pictures
        </h2>
        <p className="text-sm text-text-muted mt-1">
          Upload square images and assign to a Minecraft UUID.
        </p>
      </div>

      <form onSubmit={onSubmit} className="glass rounded-2xl p-5 mb-4 space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1.5">Picture (1:1 only)</label>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => fileRef.current?.click()}
              className="w-24 h-24 rounded-xl border-2 border-dashed border-border hover:border-primary/50 flex items-center justify-center overflow-hidden bg-surface-2">
              {preview ? (
                <img src={preview} alt="" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-8 h-8 text-text-muted" />
              )}
            </button>
            <div className="flex-1 text-sm">
              <button type="button" onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">
                <Upload className="w-4 h-4" /> {preview ? "Change image" : "Pick image"}
              </button>
              {preview && (
                <button type="button" onClick={clearForm} className="ml-2 text-xs text-text-muted hover:text-text">Clear</button>
              )}
              <p className="text-xs text-text-muted mt-2">PNG / JPG / GIF / WebP Â· square only Â· max 2 MB</p>
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden"
              onChange={e => { if (e.target.files?.[0]) onPickFile(e.target.files[0]); }} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1.5">UUID (target)</label>
          <input list="staff-uuids" value={uuid} onChange={e => setUuid(e.target.value)}
            placeholder="Pick a staff member or paste a UUID" disabled={uploading}
            className="w-full px-3 py-2 rounded-lg bg-surface-2 border border-border focus:border-primary focus:outline-none font-mono text-sm" />
          <datalist id="staff-uuids">
            {staff.map(s => <option key={s.id} value={s.uuid!}>{s.name}</option>)}
          </datalist>
          <p className="text-xs text-text-muted mt-1">
            Start typing a staff name or UUID â€” suggestions show staff with a UUID.
          </p>
        </div>

        <button type="submit" disabled={!file || uploading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm disabled:opacity-40">
          <Upload className="w-4 h-4" /> {uploading ? "Uploading..." : "Save profile picture"}
        </button>
      </form>

      <div className="glass rounded-2xl p-5">
        <h3 className="font-semibold mb-3">Assigned profile pictures ({items.length})</h3>
        {items.length === 0 ? (
          <p className="text-sm text-text-muted py-4 text-center">No profile pictures yet.</p>
        ) : (
          <div className="space-y-2">
            {items.map(p => (
              <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-2/40">
                <img src={p.url} alt="" className="w-10 h-10 rounded-lg object-cover border border-border shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{findStaffName(p.assignedUuid) || "(unknown staff)"}</div>
                  <div className="text-xs text-text-muted font-mono truncate">{p.assignedUuid}</div>
                </div>
                <button onClick={() => setDeleting(p)}
                  className="p-1.5 rounded hover:bg-red-500/10 hover:text-red-400" title="Remove">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setDeleting(null)}>
          <div onClick={e => e.stopPropagation()} className="glass rounded-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-bold text-red-400">Remove profile picture?</h3>
            <p className="text-sm text-text-muted">
              Will be deleted from disk and removed from <span className="font-mono">{deleting.assignedUuid}</span>.
            </p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleting(null)} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
              <button onClick={doDelete} className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold text-sm hover:brightness-110">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}