import { Router } from "express";
import { prisma } from "../db";
import { getServerStatus } from "../services/serverStatus";

const router = Router();

const SITE_DEFAULTS: Record<string, string> = {
  siteTitle: "KonohaMC",
  siteDescription: "A cozy, crossplay Minecraft server.",
  heroTitle: "Welcome to KonohaMC",
  heroSubtitle: "Join a thriving world of survival, economy, and events.",
  serverIp: "play.konohamc.net",
  serverPort: "25565",
  bedrockPort: "19132",
  serverVersion: "1.21",
  maxPlayers: "100",
  discordUrl: "https://discord.gg/konohamc",
  footerText: "Â© KonohaMC. Not affiliated with Mojang.",
  javaEnabled: "true",
  bedrockEnabled: "true",
  siteTimezone: "auto",
  showLiveClock: "true",
};

const BRANDING_KEYS = ["brandPrimary", "brandSecondary", "brandAccent", "brandBackground",
  "brandSurface", "brandText", "brandBorder", "brandRadius", "brandFont"];
const SEO_KEYS = ["seoTitle", "seoDescription", "seoKeywords", "seoOgImage", "seoTwitterHandle"];

async function readSettings(): Promise<Record<string, string>> {
  const rows = await prisma.siteSetting.findMany();
  const map: Record<string, string> = { ...SITE_DEFAULTS };
  for (const r of rows) map[r.key] = r.value;
  return map;
}

router.get("/site", async (_req, res) => {
  const settings = await readSettings();
  const socials = await prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } });
  res.json({ settings, socials });
});

router.get("/branding", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: BRANDING_KEYS } } });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json({ branding: map });
});

router.get("/seo", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: SEO_KEYS } } });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json({ seo: map });
});

router.get("/server-status", async (_req, res) => {
  const settings = await readSettings();
  const host = settings.serverIp || SITE_DEFAULTS.serverIp;
  const javaPort = settings.serverPort ? Number(settings.serverPort) : 25565;
  const bedrockPort = settings.bedrockPort ? Number(settings.bedrockPort) : 19132;
  const javaEnabled = settings.javaEnabled !== "false";
  const bedrockEnabled = settings.bedrockEnabled !== "false";
  const java = javaEnabled
    ? await getServerStatus(host, javaPort, false)
    : { online: false, players: { online: 0, max: 0 }, version: null, motd: [], icon: null, lastUpdated: null, stale: true, cached: false };
  res.json({
    host, javaPort, bedrockPort, javaEnabled, bedrockEnabled,
    siteTimezone: settings.siteTimezone || "auto",
    showLiveClock: settings.showLiveClock !== "false",
    java,
  });
});

router.get("/staff", async (_req, res) => {
  const members = await prisma.staffMember.findMany({ orderBy: { sortOrder: "asc" } });
  const uuids = members.map(m => m.uuid).filter(Boolean) as string[];
  const pfps = uuids.length
    ? await prisma.mediaAsset.findMany({
        where: { assignedUuid: { in: uuids } },
        select: { assignedUuid: true, url: true },
      })
    : [];
  const pfpMap = new Map(pfps.map(p => [p.assignedUuid!, p.url]));
  res.json({
    items: members.map(m => ({
      ...m,
      pfpUrl: m.uuid ? pfpMap.get(m.uuid) || null : null,
    })),
  });
});

router.get("/announcements", async (_req, res) => {
  res.json({ items: await prisma.announcement.findMany({
    where: { published: true },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 20,
    select: { id: true, title: true, body: true, pinned: true, createdAt: true },
  }) });
});

router.get("/features", async (_req, res) => {
  res.json({ items: await prisma.feature.findMany({
    where: { published: true }, orderBy: { sortOrder: "asc" },
  }) });
});

router.get("/rules", async (_req, res) => {
  res.json({ items: await prisma.serverRule.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.get("/faq", async (_req, res) => {
  res.json({ items: await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.get("/gallery", async (_req, res) => {
  res.json({ items: await prisma.mediaAsset.findMany({
    where: { assignedUuid: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, url: true, mimeType: true, createdAt: true },
  }) });
});

export default router;