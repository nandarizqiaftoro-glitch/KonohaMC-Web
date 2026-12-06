import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface Props {
  timezone: string;
}

export default function LiveClock({ timezone }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const tz = timezone === "auto" ? undefined : timezone;

  let timeStr = "--:--:--";
  let tzLabel = timezone === "auto" ? "Local" : timezone;

  try {
    timeStr = now.toLocaleTimeString(undefined, {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    if (timezone === "auto") {
      const full = Intl.DateTimeFormat().resolvedOptions().timeZone;
      tzLabel = full.split("/").pop()?.replace(/_/g, " ") || "Local";
    } else {
      tzLabel = timezone.split("/").pop()?.replace(/_/g, " ") || timezone;
    }
  } catch {
    timeStr = "--:--:--";
    tzLabel = `${timezone} (invalid)`;
  }

  return (
    <div className="flex items-center justify-between text-xs text-text-muted">
      <div className="flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5" /> Server time
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono tabular-nums text-text">{timeStr}</span>
        <span className="text-[10px] opacity-70">{tzLabel}</span>
      </div>
    </div>
  );
}