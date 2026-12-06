import type { StaffMember } from "../types";

interface StaffMemberWithPfp extends StaffMember {
  pfpUrl?: string | null;
}

interface Props {
  items: StaffMemberWithPfp[];
}

function initials(name: string) {
  return name.split(" ").map(p => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

export default function Staff({ items }: Props) {
  return (
    <section id="staff" className="py-20 sm:py-24 bg-surface/40" data-reveal>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">Meet the Team</h2>
          <p className="text-text-muted">The people running the show.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.length === 0 && (
            <div className="col-span-full text-center text-text-muted py-8">No staff configured.</div>
          )}
          {items.map(s => {
            const avatar = s.pfpUrl || s.avatarUrl;
            return (
              <div key={s.id} className="glass rounded-2xl p-5 flex gap-4 items-start">
                {avatar ? (
                  <img src={avatar} alt={s.name}
                    className="w-12 h-12 rounded-xl object-cover border border-border shrink-0"
                    onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center font-bold text-background shrink-0">
                    {initials(s.name) || "?"}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{s.name}</h3>
                  <p className="text-primary text-sm">{s.role}</p>
                  {s.bio && <p className="text-sm text-text-muted mt-1">{s.bio}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}