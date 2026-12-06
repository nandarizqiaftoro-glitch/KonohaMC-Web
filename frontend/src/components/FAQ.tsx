import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Faq } from "../types";

interface Props {
  items: Faq[];
}

export default function FAQ({ items }: Props) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section id="faq" className="py-20 sm:py-24" data-reveal>
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Frequently Asked</h2>
          <p className="text-text-muted">Common questions about joining and playing.</p>
        </div>

        <div className="grid gap-2">
          {items.length === 0 && (
            <div className="text-center text-text-muted py-8">No FAQ entries.</div>
          )}
          {items.map(f => {
            const isOpen = open === f.id;
            return (
              <div key={f.id} className="glass rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : f.id)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface-2/40 transition-colors"
                  aria-expanded={isOpen}
                >
                  <span className="font-medium">{f.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-text-muted transition-transform shrink-0 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden">
                    <p className="px-5 pb-4 text-sm text-text-muted">{f.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}