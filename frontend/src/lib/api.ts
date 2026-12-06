const BASE = "/api";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    let msg = res.statusText;
    let fields: Record<string, string> | undefined;
    try {
      const j = await res.json();
      msg = j.error || msg;
      if (j.fields && typeof j.fields === "object") {
        fields = {};
        for (const k of Object.keys(j.fields)) {
          const v = (j.fields as Record<string, unknown>)[k];
          if (Array.isArray(v) && v.length) fields[k] = String(v[0]);
          else if (typeof v === "string") fields[k] = v;
        }
      }
    } catch { /* ignore */ }
    throw new ApiError(res.status, msg, fields);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}