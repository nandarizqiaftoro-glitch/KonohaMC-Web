import { Megaphone, Pin } from "lucide-react";

export interface PublicAnnouncement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
}

interface Props {
  items: PublicAnnouncement[];
}

function relTime(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function Announcements({ items }: Props) {
  if (items.length === 0) return null;

  return (
    <section id="announcements" className="py-20 sm:py-24 bg-surface/40" data-reveal>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Announcements</h2>
          <p className="text-text-muted">Latest news from the team.</p>
        </div>

        <div className="space-y-3">
          {items.map(a => (
            <article
              key={a.id}
              className={`glass rounded-2xl p-5 ${
                a.pinned ? "border-primary/40" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Megaphone className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-semibold text-lg">{a.title}</h3>
                    {a.pinned && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                        <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-text-muted mb-2">{relTime(a.createdAt)}</div>
                  <p className="text-sm text-text-muted whitespace-pre-wrap leading-relaxed">{a.body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}