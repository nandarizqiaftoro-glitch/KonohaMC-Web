import { ShieldCheck } from "lucide-react";
import type { Rule } from "../types";

interface Props {
  items: Rule[];
}

export default function Rules({ items }: Props) {
  return (
    <section id="rules" className="py-20 sm:py-24 bg-surface/40" data-reveal>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Server Rules</h2>
          <p className="text-text-muted">Follow these to keep the community safe and fun.</p>
        </div>

        <div className="grid gap-3">
          {items.length === 0 && (
            <div className="text-center text-text-muted py-8">No rules configured.</div>
          )}
          {items.map((r, i) => (
            <div key={r.id} className="glass rounded-xl p-4 flex gap-4 items-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-bold text-primary">
                {i + 1}
              </div>
              <div>
                <h3 className="font-semibold mb-0.5 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" /> {r.title}
                </h3>
                <p className="text-sm text-text-muted">{r.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}