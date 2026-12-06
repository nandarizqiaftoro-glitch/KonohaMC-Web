import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; message: string };

export function showToast(kind: ToastKind, message: string) {
  window.dispatchEvent(new CustomEvent("app:toast", { detail: { kind, message } }));
}

export function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<{ kind: ToastKind; message: string }>).detail;
      const id = Date.now() + Math.random();
      setToasts(t => [...t, { id, ...d }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
    };
    window.addEventListener("app:toast", handler);
    return () => window.removeEventListener("app:toast", handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const Icon = t.kind === "success" ? CheckCircle2 : t.kind === "error" ? AlertCircle : Info;
        const cls =
          t.kind === "success" ? "text-primary border-primary/40"
          : t.kind === "error" ? "text-red-300 border-red-500/40"
          : "text-blue-300 border-blue-500/40";
        return (
          <div
            key={t.id}
            className={`glass rounded-xl px-4 py-3 flex items-center gap-2 shadow-xl text-sm min-w-[220px] ${cls}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}