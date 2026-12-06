import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useFetch, useReducedMotion } from "../lib/hooks";
import type { SiteResponse, Feature, Rule, Faq, StaffMember } from "../types";
import type { PublicAnnouncement } from "../components/Announcements";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Announcements from "../components/Announcements";
import Features from "../components/Features";
import Gallery from "../components/Gallery";
import Rules from "../components/Rules";
import FAQ from "../components/FAQ";
import Staff from "../components/Staff";
import DiscordCTA from "../components/DiscordCTA";
import Footer from "../components/Footer";

gsap.registerPlugin(ScrollTrigger);

interface SectionCfg { id: string; visible: boolean; }
interface MediaAsset { id: string; url: string; mimeType: string | null; createdAt: string; }

const DEFAULT_ORDER: SectionCfg[] = [
  { id: "hero", visible: true },
  { id: "announcements", visible: true },
  { id: "features", visible: true },
  { id: "gallery", visible: true },
  { id: "rules", visible: true },
  { id: "staff", visible: true },
  { id: "faq", visible: true },
  { id: "discord", visible: true },
];

function parseSections(raw: unknown): SectionCfg[] {
  const saved: SectionCfg[] = [];
  if (typeof raw === "string" && raw) {
    try {
      const p = JSON.parse(raw);
      if (Array.isArray(p?.sections)) saved.push(...p.sections);
    } catch { /* ignore */ }
  }
  if (saved.length === 0) return DEFAULT_ORDER;
  const savedIds = new Set(saved.map(s => s.id));
  const missing = DEFAULT_ORDER.filter(d => !savedIds.has(d.id));
  return [...saved, ...missing];
}
export default function Home() {
  const reduced = useReducedMotion();
  const { data: site } = useFetch<SiteResponse>("/public/site");
  const { data: announcements } = useFetch<{ items: PublicAnnouncement[] }>("/public/announcements");
  const { data: features } = useFetch<{ items: Feature[] }>("/public/features");
  const { data: gallery } = useFetch<{ items: MediaAsset[] }>("/public/gallery");
  const { data: rules } = useFetch<{ items: Rule[] }>("/public/rules");
  const { data: faq } = useFetch<{ items: Faq[] }>("/public/faq");
  const { data: staff } = useFetch<{ items: StaffMember[] }>("/public/staff");

  const rawSettings = site?.settings as Record<string, unknown> | undefined;
  const sectionOrder = parseSections(rawSettings?.homepageSections);

  useEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
        gsap.fromTo(el,
          { y: 30, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.7, ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          }
        );
      });
    });
    return () => ctx.revert();
  }, [reduced, announcements, features, gallery, rules, faq, staff, site]);

  const RENDERERS: Record<string, () => JSX.Element | null> = {
    hero: () => <Hero settings={site?.settings || null} />,
    announcements: () => <Announcements items={announcements?.items || []} />,
    features: () => <Features items={features?.items || []} />,
    gallery: () => <Gallery items={gallery?.items || []} />,
    rules: () => <Rules items={rules?.items || []} />,
    staff: () => <Staff items={staff?.items || []} />,
    faq: () => <FAQ items={faq?.items || []} />,
    discord: () => <DiscordCTA url={site?.settings.discordUrl || "https://discord.gg/konohamc"} />,
  };

  return (
    <div className="min-h-screen">
      <Navbar siteTitle={site?.settings.siteTitle || "KonohaMC"} />
      {sectionOrder.filter(s => s.visible).map(s => {
        const render = RENDERERS[s.id];
        return render ? <div key={s.id}>{render()}</div> : null;
      })}
      <Footer settings={site?.settings || null} socials={site?.socials || []} />
    </div>
  );
}