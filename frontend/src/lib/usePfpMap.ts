import { useEffect, useState } from "react";
import { api } from "./api";

export function usePfpMap(): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    api<{ items: { assignedUuid: string | null; url: string }[] }>("/admin/pfp")
      .then(d => {
        if (!alive) return;
        const m: Record<string, string> = {};
        for (const p of d.items) if (p.assignedUuid) m[p.assignedUuid] = p.url;
        setMap(m);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return map;
}