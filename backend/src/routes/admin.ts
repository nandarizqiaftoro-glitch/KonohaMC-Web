import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";
import { getServerStatus } from "../services/serverStatus";

const router = Router();
router.use(requireAuth);

router.get("/dashboard", async (req: AuthedRequest, res) => {
  const settings = await prisma.siteSetting.findMany();
  const map: Record<string, string> = {};
  for (const s of settings) map[s.key] = s.value;
  const host = map.serverIp || "play.konohamc.net";
  const port = map.serverPort ? Number(map.serverPort) : undefined;
  const [java, latestAnnouncements, recentActivity] = await Promise.all([
    getServerStatus(host, port, false),
    prisma.announcement.findMany({
      orderBy: { createdAt: "desc" }, take: 5,
      select: { id: true, title: true, createdAt: true, published: true, pinned: true },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" }, take: 10,
      include: { user: { select: { minecraftUuid: true, role: true } } },
    }),
  ]);
  res.json({
    user: req.user,
    site: { title: map.siteTitle || "KonohaMC", description: map.siteDescription || "" },
    server: java,
    latestAnnouncements,
    recentActivity: recentActivity.map(a => ({
      id: a.id, action: a.action, resource: a.resource, success: a.success, createdAt: a.createdAt,
      user: a.user ? { minecraftUuid: a.user.minecraftUuid, role: a.user.role } : null,
    })),
    lastSync: java.lastUpdated,
  });
});

const SettingsSchema = z.object({
  siteTitle: z.string().min(1).max(64),
  siteDescription: z.string().max(280),
  heroTitle: z.string().min(1).max(120),
  heroSubtitle: z.string().max(280),
  serverIp: z.string().min(1).max(253),
  serverPort: z.string().regex(/^\d{1,5}$/, "Port must be 1-65535"),
  serverVersion: z.string().min(1).max(32),
  maxPlayers: z.string().regex(/^\d{1,5}$/, "Must be a number"),
  discordUrl: z.string().url("Must be a valid URL"),
  footerText: z.string().max(200),
}).partial();

router.get("/settings", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany();
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json({ settings: map });
});

router.put("/settings", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = SettingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const updates = parsed.data as Record<string, string>;
  const keys = Object.keys(updates);
  if (keys.length === 0) return res.json({ ok: true, updated: 0 });
  const previous = await prisma.siteSetting.findMany({ where: { key: { in: keys } } });
  const prevMap: Record<string, string> = {};
  for (const p of previous) prevMap[p.key] = p.value;
  await prisma.$transaction(keys.map(key => prisma.siteSetting.upsert({
    where: { key }, update: { value: updates[key] }, create: { key, value: updates[key] },
  })));
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "SETTINGS_UPDATE", resource: "site_settings",
      previousValue: JSON.stringify(prevMap), newValue: JSON.stringify(updates), success: true },
  });
  res.json({ ok: true, updated: keys.length });
});

const BRANDING_KEYS = ["brandPrimary", "brandSecondary", "brandAccent", "brandBackground",
  "brandSurface", "brandText", "brandBorder", "brandRadius", "brandFont"] as const;

const BrandingSchema = z.object({
  brandPrimary: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandSecondary: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandBackground: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandSurface: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandText: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandBorder: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be #rrggbb"),
  brandRadius: z.string().regex(/^\d{1,2}$/, "Must be 0-32"),
  brandFont: z.enum(["Inter", "Poppins", "Space Grotesk", "system-ui"]),
}).partial();

router.get("/branding", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: [...BRANDING_KEYS] } } });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json({ branding: map });
});

router.put("/branding", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = BrandingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const updates = parsed.data as Record<string, string>;
  const keys = Object.keys(updates);
  if (keys.length === 0) return res.json({ ok: true, updated: 0 });
  const previous = await prisma.siteSetting.findMany({ where: { key: { in: keys } } });
  const prevMap: Record<string, string> = {};
  for (const p of previous) prevMap[p.key] = p.value;
  await prisma.$transaction(keys.map(key => prisma.siteSetting.upsert({
    where: { key }, update: { value: updates[key] }, create: { key, value: updates[key] },
  })));
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "BRANDING_UPDATE", resource: "branding",
      previousValue: JSON.stringify(prevMap), newValue: JSON.stringify(updates), success: true },
  });
  res.json({ ok: true });
});

const FeatureSchema = z.object({
  title: z.string().min(1).max(64),
  description: z.string().min(1).max(280),
  icon: z.string().min(1).max(32),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

router.get("/features", async (_req, res) => {
  res.json({ items: await prisma.feature.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.post("/features", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = FeatureSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const max = await prisma.feature.aggregate({ _max: { sortOrder: true } });
  const next = (max._max.sortOrder ?? -1) + 1;
  const created = await prisma.feature.create({ data: {
    title: parsed.data.title, description: parsed.data.description, icon: parsed.data.icon,
    published: parsed.data.published ?? true, sortOrder: parsed.data.sortOrder ?? next,
  }});
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FEATURE_CREATE", resource: `feature:${created.id}`,
      newValue: JSON.stringify({ title: created.title }), success: true },
  });
  res.status(201).json({ item: created });
});

router.patch("/features/reorder", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  await prisma.$transaction(parsed.data.ids.map((id, idx) => prisma.feature.update({ where: { id }, data: { sortOrder: idx } })));
  await prisma.activityLog.create({ data: { userId: req.user!.id, action: "FEATURE_REORDER", resource: "features", success: true } });
  res.json({ ok: true });
});

router.put("/features/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = FeatureSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.feature.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.feature.update({ where: { id: String(req.params.id) }, data: parsed.data });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FEATURE_UPDATE", resource: `feature:${updated.id}`,
      previousValue: JSON.stringify({ title: existing.title }),
      newValue: JSON.stringify({ title: updated.title }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/features/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.feature.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.feature.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FEATURE_DELETE", resource: `feature:${existing.id}`,
      previousValue: JSON.stringify({ title: existing.title }), success: true },
  });
  res.json({ ok: true });
});

const RuleSchema = z.object({ title: z.string().min(1).max(64), body: z.string().min(1).max(500) });

router.get("/rules", async (_req, res) => {
  res.json({ items: await prisma.serverRule.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.post("/rules", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = RuleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const max = await prisma.serverRule.aggregate({ _max: { sortOrder: true } });
  const next = (max._max.sortOrder ?? -1) + 1;
  const created = await prisma.serverRule.create({ data: { title: parsed.data.title, body: parsed.data.body, sortOrder: next } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "RULE_CREATE", resource: `rule:${created.id}`,
      newValue: JSON.stringify({ title: created.title }), success: true },
  });
  res.status(201).json({ item: created });
});

router.patch("/rules/reorder", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  await prisma.$transaction(parsed.data.ids.map((id, idx) => prisma.serverRule.update({ where: { id }, data: { sortOrder: idx } })));
  await prisma.activityLog.create({ data: { userId: req.user!.id, action: "RULE_REORDER", resource: "rules", success: true } });
  res.json({ ok: true });
});

router.put("/rules/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = RuleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.serverRule.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.serverRule.update({ where: { id: String(req.params.id) }, data: parsed.data });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "RULE_UPDATE", resource: `rule:${updated.id}`,
      previousValue: JSON.stringify({ title: existing.title }),
      newValue: JSON.stringify({ title: updated.title }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/rules/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.serverRule.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.serverRule.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "RULE_DELETE", resource: `rule:${existing.id}`,
      previousValue: JSON.stringify({ title: existing.title }), success: true },
  });
  res.json({ ok: true });
});

const FaqSchema = z.object({ question: z.string().min(1).max(200), answer: z.string().min(1).max(1000) });

router.get("/faq", async (_req, res) => {
  res.json({ items: await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.post("/faq", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = FaqSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const max = await prisma.faq.aggregate({ _max: { sortOrder: true } });
  const next = (max._max.sortOrder ?? -1) + 1;
  const created = await prisma.faq.create({ data: { question: parsed.data.question, answer: parsed.data.answer, sortOrder: next } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FAQ_CREATE", resource: `faq:${created.id}`,
      newValue: JSON.stringify({ question: created.question }), success: true },
  });
  res.status(201).json({ item: created });
});

router.patch("/faq/reorder", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  await prisma.$transaction(parsed.data.ids.map((id, idx) => prisma.faq.update({ where: { id }, data: { sortOrder: idx } })));
  await prisma.activityLog.create({ data: { userId: req.user!.id, action: "FAQ_REORDER", resource: "faq", success: true } });
  res.json({ ok: true });
});

router.put("/faq/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = FaqSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.faq.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.faq.update({ where: { id: String(req.params.id) }, data: parsed.data });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FAQ_UPDATE", resource: `faq:${updated.id}`,
      previousValue: JSON.stringify({ question: existing.question }),
      newValue: JSON.stringify({ question: updated.question }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/faq/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.faq.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.faq.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "FAQ_DELETE", resource: `faq:${existing.id}`,
      previousValue: JSON.stringify({ question: existing.question }), success: true },
  });
  res.json({ ok: true });
});

const AnnouncementSchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(5000),
  published: z.boolean().optional(),
  pinned: z.boolean().optional(),
});

router.get("/announcements", async (_req, res) => {
  res.json({ items: await prisma.announcement.findMany({
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    include: { author: { select: { username: true } } },
  }) });
});

router.post("/announcements", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = AnnouncementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const created = await prisma.announcement.create({
    data: {
      title: parsed.data.title, body: parsed.data.body,
      published: parsed.data.published ?? true, pinned: parsed.data.pinned ?? false,
      authorId: req.user!.id,
    },
    include: { author: { select: { username: true } } },
  });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "ANNOUNCEMENT_CREATE", resource: `announcement:${created.id}`,
      newValue: JSON.stringify({ title: created.title }), success: true },
  });
  res.status(201).json({ item: created });
});

router.put("/announcements/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const parsed = AnnouncementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.announcement.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.announcement.update({
    where: { id: String(req.params.id) }, data: parsed.data,
    include: { author: { select: { username: true } } },
  });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "ANNOUNCEMENT_UPDATE", resource: `announcement:${updated.id}`,
      previousValue: JSON.stringify({ title: existing.title }),
      newValue: JSON.stringify({ title: updated.title }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/announcements/:id", requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.announcement.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.announcement.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "ANNOUNCEMENT_DELETE", resource: `announcement:${existing.id}`,
      previousValue: JSON.stringify({ title: existing.title }), success: true },
  });
  res.json({ ok: true });
});

const StaffSchema = z.object({
  name: z.string().min(1).max(64),
  role: z.string().min(1).max(64),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().url("Must be a valid URL").max(500).optional().nullable(),
  uuid: z.string().max(64).optional().nullable(),
});

router.get("/staff", async (_req, res) => {
  res.json({ items: await prisma.staffMember.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.post("/staff", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = StaffSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const max = await prisma.staffMember.aggregate({ _max: { sortOrder: true } });
  const next = (max._max.sortOrder ?? -1) + 1;
  const created = await prisma.staffMember.create({ data: {
    name: parsed.data.name, role: parsed.data.role,
    bio: parsed.data.bio || null, avatarUrl: parsed.data.avatarUrl || null,
    uuid: parsed.data.uuid || null, sortOrder: next,
  }});
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "STAFF_CREATE", resource: `staff:${created.id}`,
      newValue: JSON.stringify({ name: created.name }), success: true },
  });
  res.status(201).json({ item: created });
});

router.patch("/staff/reorder", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  await prisma.$transaction(parsed.data.ids.map((id, idx) => prisma.staffMember.update({ where: { id }, data: { sortOrder: idx } })));
  await prisma.activityLog.create({ data: { userId: req.user!.id, action: "STAFF_REORDER", resource: "staff", success: true } });
  res.json({ ok: true });
});

router.put("/staff/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = StaffSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.staffMember.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.staffMember.update({ where: { id: String(req.params.id) }, data: {
    name: parsed.data.name, role: parsed.data.role,
    bio: parsed.data.bio || null, avatarUrl: parsed.data.avatarUrl || null, uuid: parsed.data.uuid || null,
  }});
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "STAFF_UPDATE", resource: `staff:${updated.id}`,
      previousValue: JSON.stringify({ name: existing.name }),
      newValue: JSON.stringify({ name: updated.name }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/staff/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.staffMember.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.staffMember.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "STAFF_DELETE", resource: `staff:${existing.id}`,
      previousValue: JSON.stringify({ name: existing.name }), success: true },
  });
  res.json({ ok: true });
});

const SocialSchema = z.object({
  label: z.string().min(1).max(64),
  url: z.string().url("Must be a valid URL").max(500),
  icon: z.string().max(64).optional().nullable(),
});

router.get("/social", async (_req, res) => {
  res.json({ items: await prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }) });
});

router.post("/social", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = SocialSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const max = await prisma.socialLink.aggregate({ _max: { sortOrder: true } });
  const next = (max._max.sortOrder ?? -1) + 1;
  const created = await prisma.socialLink.create({ data: {
    label: parsed.data.label, url: parsed.data.url,
    icon: parsed.data.icon || null, sortOrder: next,
  }});
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "SOCIAL_CREATE", resource: `social:${created.id}`,
      newValue: JSON.stringify({ label: created.label }), success: true },
  });
  res.status(201).json({ item: created });
});

router.patch("/social/reorder", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = z.object({ ids: z.array(z.string().min(1)).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  await prisma.$transaction(parsed.data.ids.map((id, idx) => prisma.socialLink.update({ where: { id }, data: { sortOrder: idx } })));
  await prisma.activityLog.create({ data: { userId: req.user!.id, action: "SOCIAL_REORDER", resource: "social", success: true } });
  res.json({ ok: true });
});

router.put("/social/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = SocialSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  const existing = await prisma.socialLink.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  const updated = await prisma.socialLink.update({ where: { id: String(req.params.id) }, data: {
    label: parsed.data.label, url: parsed.data.url, icon: parsed.data.icon || null,
  }});
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "SOCIAL_UPDATE", resource: `social:${updated.id}`,
      previousValue: JSON.stringify({ label: existing.label }),
      newValue: JSON.stringify({ label: updated.label }), success: true },
  });
  res.json({ item: updated });
});

router.delete("/social/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const existing = await prisma.socialLink.findUnique({ where: { id: String(req.params.id) } });
  if (!existing) return res.status(404).json({ error: "Not found" });
  await prisma.socialLink.delete({ where: { id: String(req.params.id) } });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "SOCIAL_DELETE", resource: `social:${existing.id}`,
      previousValue: JSON.stringify({ label: existing.label }), success: true },
  });
  res.json({ ok: true });
});

router.get("/activity-logs", requireRole(["OWNER", "DEV", "ADMIN"]), async (_req, res) => {
  res.json({ items: await prisma.activityLog.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    include: { user: { select: { minecraftUuid: true, role: true } } },
  }) });
});

export default router;