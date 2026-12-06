interface CacheEntry { data: any; ts: number; }
const cache = new Map<string, CacheEntry>();
const TTL_MS = 30_000;

export async function getServerStatus(host: string, port?: number, bedrock = false) {
  const key = `${host}:${port ?? ""}:${bedrock ? "B" : "J"}`;
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < TTL_MS) {
    return { ...entry.data, cached: true };
  }

  const url = bedrock
    ? `https://api.mcsrvstat.us/bedrock/3/${host}${port ? ":" + port : ""}`
    : `https://api.mcsrvstat.us/3/${host}${port ? ":" + port : ""}`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": "KonohaMC-Web/1.0" } });
    if (!res.ok) throw new Error(`Upstream ${res.status}`);
    const json: any = await res.json();
    const payload = {
      online: Boolean(json.online),
      players: { online: json.players?.online ?? 0, max: json.players?.max ?? 0 },
      version: json.version ?? null,
      motd: json.motd?.clean ?? [],
      icon: json.icon ?? null,
      lastUpdated: new Date().toISOString(),
      stale: false,
    };
    cache.set(key, { data: payload, ts: Date.now() });
    return { ...payload, cached: false };
  } catch {
    if (entry) {
      return { ...entry.data, stale: true, lastUpdated: new Date(entry.ts).toISOString(), cached: true };
    }
    return {
      online: false, players: { online: 0, max: 0 }, version: null, motd: [], icon: null,
      lastUpdated: null, stale: true, cached: false, error: "Server status unavailable",
    };
  }
}

export function clearStatusCache() { cache.clear(); }