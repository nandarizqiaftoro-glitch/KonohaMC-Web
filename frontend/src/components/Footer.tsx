import { Box, ExternalLink } from "lucide-react";
import type { SiteSettings, SocialLink } from "../types";

interface Props {
  settings: SiteSettings | null;
  socials: SocialLink[];
}

export default function Footer({ settings, socials }: Props) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-border mt-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Box className="w-5 h-5 text-primary" />
            <span className="font-bold">{settings?.siteTitle || "KonohaMC"}</span>
          </div>
          <p className="text-sm text-text-muted max-w-xs">
            {settings?.siteDescription || "A cozy, crossplay Minecraft server."}
          </p>
        </div>

        <div>
          <h4 className="font-semibold mb-3 text-sm">Links</h4>
          <div className="flex flex-col gap-2 text-sm text-text-muted">
            <a href="#features" className="hover:text-text">Features</a>
            <a href="#rules" className="hover:text-text">Rules</a>
            <a href="#faq" className="hover:text-text">FAQ</a>
            <a href="/admin" className="hover:text-text">Admin</a>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-3 text-sm">Social</h4>
          <div className="flex flex-col gap-2 text-sm text-text-muted">
            {socials.length === 0 && <span>No links yet</span>}
            {socials.map(s => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-text"
              >
                <ExternalLink className="w-3.5 h-3.5" /> {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-text-muted flex flex-col sm:flex-row justify-between gap-2">
          <span>{settings?.footerText || `© ${year} KonohaMC. Not affiliated with Mojang.`}</span>
          <span>Built with care · {year}</span>
        </div>
      </div>
    </footer>
  );
}