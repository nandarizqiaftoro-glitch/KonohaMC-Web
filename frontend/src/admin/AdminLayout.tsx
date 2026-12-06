import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Settings2, Home, Palette, Server, Megaphone,
  Users, Sparkles, ShieldCheck, HelpCircle, Link as LinkIcon,
  Search, Image as ImageIcon, UserCircle, UserCog, Activity, Shield,
  Menu, X, LogOut, Box,
} from "lucide-react";
import { useAdmin } from "./AdminContext";

const NAV = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/site", label: "Website Editor", icon: Settings2 },
  { to: "/admin/homepage", label: "Homepage Editor", icon: Home },
  { to: "/admin/branding", label: "Branding & Appearance", icon: Palette },
  { to: "/admin/server", label: "Server Information", icon: Server },
  { to: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { to: "/admin/staff", label: "Staff Management", icon: Users },
  { to: "/admin/pfp", label: "Profile Pictures", icon: UserCircle },
  { to: "/admin/features", label: "Features Management", icon: Sparkles },
  { to: "/admin/rules", label: "Rules Editor", icon: ShieldCheck },
  { to: "/admin/faq", label: "FAQ Management", icon: HelpCircle },
  { to: "/admin/social", label: "Social Links", icon: LinkIcon },
  { to: "/admin/seo", label: "SEO Settings", icon: Search },
  { to: "/admin/media", label: "Media Library", icon: ImageIcon },
  { to: "/admin/accounts", label: "Admin Accounts", icon: UserCog },
  { to: "/admin/activity", label: "Activity Logs", icon: Activity },
  { to: "/admin/security", label: "Security Settings", icon: Shield },
];

export default function AdminLayout() {
  const { user, logout } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const current = NAV.find(n => location.pathname === n.to);
  const displayName = user?.username || user?.minecraftUuid?.slice(0, 13) + "…" || "—";

  return (
    <div className="min-h-screen flex bg-background">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`fixed md:sticky top-0 h-screen w-64 bg-surface border-r border-border flex flex-col z-40 transition-transform ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      }`}>
        <div className="h-16 flex items-center gap-2 px-4 border-b border-border shrink-0">
          <Box className="w-6 h-6 text-primary" />
          <span className="font-bold">KonohaMC Admin</span>
          <button onClick={() => setSidebarOpen(false)}
            className="md:hidden ml-auto p-1.5 rounded-md hover:bg-surface-2" aria-label="Close sidebar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {NAV.map(item => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors border ${
                    isActive
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "text-text-muted hover:bg-surface-2 hover:text-text border-transparent"
                  }`
                }>
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border shrink-0">
          <div className="text-sm font-semibold truncate mb-0.5">{displayName}</div>
          <div className="text-xs text-primary font-medium mb-2">{user?.role}</div>
          <button onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-surface-2 hover:bg-red-500/10 hover:text-red-400 text-sm transition-colors">
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-surface/60 backdrop-blur flex items-center gap-4 px-4 md:px-6 sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-surface-2" aria-label="Open sidebar">
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="font-semibold truncate">{current?.label || "Admin"}</h1>
          <div className="ml-auto flex items-center gap-3 text-xs text-text-muted">
            <span className="hidden sm:inline">
              Signed in as <span className="text-text font-medium">{displayName}</span>
            </span>
            <Link to="/" className="hover:text-text">← Back to site</Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}