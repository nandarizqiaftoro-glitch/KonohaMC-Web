export interface SeoConfig {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoOgImage: string;
  seoTwitterHandle: string;
}

export const DEFAULT_SEO: SeoConfig = {
  seoTitle: "KonohaMC - Minecraft Server",
  seoDescription: "A cozy, crossplay Minecraft server built around community, economy, and events.",
  seoKeywords: "minecraft, server, crossplay, java, bedrock, economy, survival",
  seoOgImage: "",
  seoTwitterHandle: "",
};

function setOrCreate(selector: string, attr: string, value: string, tag = "meta") {
  if (!value) {
    const el = document.head.querySelector(selector);
    if (el) el.remove();
    return;
  }
  let el = document.head.querySelector(selector) as HTMLElement | null;
  if (!el) {
    el = document.createElement(tag);
    const attrMatch = selector.match(/\[([^=]+)="([^"]+)"\]/);
    if (attrMatch) el.setAttribute(attrMatch[1], attrMatch[2]);
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

export function applySeo(input: Partial<SeoConfig>) {
  try {
    const s: SeoConfig = { ...DEFAULT_SEO, ...input };

    if (s.seoTitle) document.title = s.seoTitle;

    const setMeta = (name: string, content: string, prop = false) => {
      if (!content) return;
      let el = document.head.querySelector(
        prop ? `meta[property="${name}"]` : `meta[name="${name}"]`
      ) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(prop ? "property" : "name", name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    setMeta("description", s.seoDescription);
    setMeta("keywords", s.seoKeywords);
    setMeta("og:title", s.seoTitle, true);
    setMeta("og:description", s.seoDescription, true);
    if (s.seoOgImage) setMeta("og:image", s.seoOgImage, true);
    setMeta("og:type", "website", true);
    setMeta("twitter:card", s.seoOgImage ? "summary_large_image" : "summary");
    setMeta("twitter:title", s.seoTitle);
    setMeta("twitter:description", s.seoDescription);
    if (s.seoOgImage) setMeta("twitter:image", s.seoOgImage);
    if (s.seoTwitterHandle) {
      const handle = s.seoTwitterHandle.startsWith("@") ? s.seoTwitterHandle : `@${s.seoTwitterHandle}`;
      setMeta("twitter:site", handle);
    }
  } catch (err) {
    console.warn("applySeo failed", err);
  }
}

export async function fetchAndApplySeo() {
  try {
    const r = await fetch("/api/public/seo");
    if (!r.ok) {
      applySeo(DEFAULT_SEO);
      return;
    }
    const d = await r.json();
    applySeo(d.seo || {});
  } catch {
    applySeo(DEFAULT_SEO);
  }
}