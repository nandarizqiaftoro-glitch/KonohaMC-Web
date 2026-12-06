import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, LogIn, Box } from "lucide-react";

interface Props {
  siteTitle: string;
}

const LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Gallery", href: "#gallery" },
  { label: "Rules", href: "#rules" },
  { label: "Staff", href: "#staff" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar({ siteTitle }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all ${
        scrolled ? "glass border-b border-border" : ""
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <Box className="w-6 h-6 text-primary group-hover:rotate-12 transition-transform" />
          <span className="font-bold tracking-tight text-lg">{siteTitle}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map(l => (
            <a
              key={l.href}
              href={l.href}
              className="px-3 py-2 text-sm text-text-muted hover:text-text rounded-lg hover:bg-surface-2/60 transition-colors"
            >
              {l.label}
            </a>
          ))}
          <Link
            to="/admin"
            className="ml-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-sm hover:brightness-110 transition"
          >
            <LogIn className="w-4 h-4" /> Login
          </Link>
        </nav>

        <button
          onClick={() => setOpen(v => !v)}
          className="md:hidden p-2 rounded-lg hover:bg-surface-2/60"
          aria-label="Toggle menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      {open && (
        <div className="md:hidden glass border-t border-border">
          <div className="px-4 py-3 flex flex-col gap-1">
            {LINKS.map(l => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-lg text-text-muted hover:bg-surface-2/60"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/admin"
              className="mt-2 px-4 py-2 rounded-lg bg-primary text-background font-semibold text-center"
            >
              Admin Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}