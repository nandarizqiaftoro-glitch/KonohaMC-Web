import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const DEFAULT_SECTIONS = [
  "hero", "announcements", "features", "gallery", "rules", "staff", "faq", "discord",
];

const SectionSchema = z.object({
  sections: z.array(z.object({
    id: z.string().min(1).max(32),
    visible: z.boolean(),
  })),
});

router.get("/homepage", async (_req, res) => {
  const row = await prisma.siteSetting.findUnique({ where: { key: "homepageSections" } });
  if (!row) return res.json({ sections: DEFAULT_SECTIONS.map(id => ({ id, visible: true })) });
  try {
    const parsed = SectionSchema.safeParse(JSON.parse(row.value));
    if (parsed.success) return res.json(parsed.data);
  } catch { /* fall through */ }
  res.json({ sections: DEFAULT_SECTIONS.map(id => ({ id, visible: true })) });
});

router.put("/homepage", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = SectionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });
  const value = JSON.stringify(parsed.data);
  await prisma.siteSetting.upsert({
    where: { key: "homepageSections" },
    update: { value },
    create: { key: "homepageSections", value },
  });
  await prisma.activityLog.create({
    data: { userId: req.user!.id, action: "HOMEPAGE_UPDATE", resource: "homepage", success: true, newValue: value },
  });
  res.json({ ok: true });
});

export default router;