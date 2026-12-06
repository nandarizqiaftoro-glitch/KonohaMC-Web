import { useEffect, useRef, useState } from "react";
import { Upload, Trash2, Copy, Check, Image as ImageIcon, X, AlertCircle } from "lucide-react";
import { api } from "../../lib/api";
import { showToast } from "../../lib/toast";
import { useAdmin } from "../AdminContext";

interface MediaAsset {
  id: string;
  url: string;
  mimeType: string | null;
  size: number | null;
  createdAt: string;
}

function fmtSize(bytes: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
export default function MediaLibrary() {
  const { user } = useAdmin();
  const canDelete = user?.role === "OWNER" || user?.role === "DEV" || user?.role === "ADMIN";

  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<MediaAsset | null>(null);
  const [deleting, setDeleting] = useState<MediaAsset | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const d = await api<{ items: MediaAsset[] }>("/admin/media");
      setItems(d.items);
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const uploadFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    const arr = Array.from(files);
    if (arr.length === 0) return;
    setUploading(true);
    let ok = 0;
    let fail = 0;
    for (const file of arr) {
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/admin/media", { method: "POST", body: form, credentials: "include" });
        if (!res.ok) {
          const j = await res.json().catch(() => ({ error: "Upload failed" }));
          throw new Error(j.error || "Upload failed");
        }
        ok++;
      } catch (e) {
        fail++;
        setUploadError(e instanceof Error ? e.message : "Upload failed");
      }
    }
    setUploading(false);
    if (ok > 0) showToast("success", `${ok} file${ok > 1 ? "s" : ""} uploaded`);
    if (fail > 0) showToast("error", `${fail} file${fail > 1 ? "s" : ""} failed`);
    load();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files) uploadFiles(e.dataTransfer.files);
  };

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      showToast("error", "Copy failed");
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    try {
      await api(`/admin/media/${deleting.id}`, { method: "DELETE" });
      setItems(list => list.filter(i => i.id !== deleting.id));
      setDeleting(null);
      showToast("success", "Image deleted");
    } catch (e) {
      showToast("error", e instanceof Error ? e.message : "Failed to delete");
    }
  };
  if (loading) {
    return (
      <div className="max-w-6xl grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => <div key={i} className="glass rounded-2xl h-48 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="max-w-6xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-primary" /> Media Library
        </h2>
        <p className="text-sm text-text-muted mt-1">
          Upload images for staff avatars, announcement banners, OG images, and more.
        </p>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`glass rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors mb-6 ${
          dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        }`}
      >
        <Upload className={`w-8 h-8 mx-auto mb-3 ${dragging ? "text-primary" : "text-text-muted"}`} />
        <div className="font-semibold mb-1">
          {uploading ? "Uploading..." : "Drop images here or click to browse"}
        </div>
        <div className="text-xs text-text-muted">PNG, JPG, GIF, WebP, SVG · max 5 MB each</div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={e => { if (e.target.files) uploadFiles(e.target.files); e.target.value = ""; }}
        />
      </div>

      {uploadError && (
        <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {uploadError}
        </div>
      )}

      {items.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <ImageIcon className="w-10 h-10 text-primary/40 mx-auto mb-3" />
          <p className="text-text-muted">No images yet. Upload your first one above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map(asset => (
            <div key={asset.id} className="glass rounded-xl overflow-hidden group">
              <div className="aspect-video bg-surface-2 cursor-pointer overflow-hidden flex items-center justify-center"
                onClick={() => setPreview(asset)}>
                <img src={asset.url} alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
              </div>
              <div className="p-2.5">
                <div className="text-xs truncate font-mono" title={asset.url}>{asset.url.split("/").pop()}</div>
                <div className="flex items-center justify-between mt-1.5">
                  <div className="text-xs text-text-muted">{fmtSize(asset.size)} · {relTime(asset.createdAt)}</div>
                  <div className="flex gap-0.5">
                    <button onClick={() => copyUrl(asset)} className="p-1 rounded hover:bg-surface-2" title="Copy URL">
                      {copiedId === asset.id ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    {canDelete && (
                      <button onClick={() => setDeleting(asset)} className="p-1 rounded hover:bg-red-500/10 hover:text-red-400" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="max-w-3xl w-full max-h-[90vh] relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setPreview(null)} className="absolute top-2 right-2 z-10 p-2 rounded-lg bg-black/60 hover:bg-black/80 text-white">
              <X className="w-5 h-5" />
            </button>
            <img src={preview.url} alt="" className="w-full h-auto max-h-[85vh] object-contain rounded-xl" />
            <div className="text-center text-xs text-text-muted mt-2 font-mono">{preview.url}</div>
          </div>
        </div>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setDeleting(null)}>
          <div onClick={e => e.stopPropagation()} className="glass rounded-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-bold text-red-400">Delete this image?</h3>
            <p className="text-sm text-text-muted">
              <span className="font-mono break-all">{deleting.url}</span> will be permanently deleted from disk. Any page using it will show a broken image.
            </p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleting(null)} className="px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface text-sm">Cancel</button>
              <button onClick={doDelete} className="px-4 py-2 rounded-lg bg-red-500 text-white font-semibold text-sm hover:brightness-110">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}