import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const SEO_KEYS = ["seoTitle", "seoDescription", "seoKeywords", "seoOgImage", "seoTwitterHandle"] as const;

const SeoSchema = z.object({
  seoTitle: z.string().max(120),
  seoDescription: z.string().max(300),
  seoKeywords: z.string().max(300),
  seoOgImage: z.string().max(500).refine(
    v => v === "" || /^https?:\/\//.test(v),
    "Must be a URL starting with http:// or https://"
  ),
  seoTwitterHandle: z.string().max(64).refine(
    v => v === "" || /^@?[a-zA-Z0-9_]{1,15}$/.test(v),
    "Must be @handle or handle (letters/numbers/underscore, max 15)"
  ),
}).partial();

router.get("/seo", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: [...SEO_KEYS] } } });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  res.json({ seo: map });
});

router.put("/seo", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = SeoSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  }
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
    data: { userId: req.user!.id, action: "SEO_UPDATE", resource: "seo",
      previousValue: JSON.stringify(prevMap), newValue: JSON.stringify(updates), success: true },
  });

  res.json({ ok: true, updated: keys.length });
});

export default router;