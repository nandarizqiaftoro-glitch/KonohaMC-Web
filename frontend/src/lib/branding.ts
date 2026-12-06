export interface Branding {
  brandPrimary: string;
  brandSecondary: string;
  brandAccent: string;
  brandBackground: string;
  brandSurface: string;
  brandText: string;
  brandBorder: string;
  brandRadius: string;
  brandFont: string;
}

export const DEFAULT_BRANDING: Branding = {
  brandPrimary: "#22c55e",
  brandSecondary: "#10b981",
  brandAccent: "#f59e0b",
  brandBackground: "#0a0e17",
  brandSurface: "#131826",
  brandText: "#e5e7eb",
  brandBorder: "#263049",
  brandRadius: "16",
  brandFont: "Inter",
};

export function applyBranding(b: Branding) {
  const root = document.documentElement.style;
  root.setProperty("--color-primary", b.brandPrimary);
  root.setProperty("--color-secondary", b.brandSecondary);
  root.setProperty("--color-accent", b.brandAccent);
  root.setProperty("--color-background", b.brandBackground);
  root.setProperty("--color-surface", b.brandSurface);
  root.setProperty("--color-text", b.brandText);
  root.setProperty("--color-border", b.brandBorder);

  const r = parseInt(b.brandRadius, 10) || 16;
  root.setProperty("--radius-md", `${Math.round(r * 0.4)}px`);
  root.setProperty("--radius-lg", `${Math.round(r * 0.5)}px`);
  root.setProperty("--radius-xl", `${Math.round(r * 0.75)}px`);
  root.setProperty("--radius-2xl", `${r}px`);
  root.setProperty("--radius-3xl", `${Math.round(r * 1.25)}px`);
  root.setProperty("--radius-card", `${r}px`);

  const font = `"${b.brandFont}", ui-sans-serif, system-ui, sans-serif`;
  root.setProperty("--font-heading", font);
  root.setProperty("--font-body", font);
}

export async function fetchAndApplyBranding() {
  try {
    const r = await fetch("/api/public/branding");
    if (!r.ok) return;
    const d = await r.json();
    applyBranding({ ...DEFAULT_BRANDING, ...d.branding });
  } catch {
    /* ignore */
  }
}