import { MessageCircle } from "lucide-react";

interface Props {
  url: string;
}

export default function DiscordCTA({ url }: Props) {
  return (
    <section className="py-20 sm:py-24" data-reveal>
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div
          className="relative glass rounded-3xl p-8 sm:p-12 text-center overflow-hidden"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, rgba(88,101,242,0.15), transparent 60%), rgba(19,24,38,0.6)",
          }}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#5865F2] flex items-center justify-center mx-auto mb-5">
            <MessageCircle className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">Join our community</h2>
          <p className="text-text-muted max-w-md mx-auto mb-6">
            Stay up to date, join events, and meet other players on our Discord.
          </p>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#5865F2] text-white font-semibold hover:brightness-110 transition"
          >
            <MessageCircle className="w-5 h-5" /> Open Discord
          </a>
        </div>
      </div>
    </section>
  );
}