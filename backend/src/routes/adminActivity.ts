import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const QuerySchema = z.object({
  q: z.string().max(200).optional().default(""),
  action: z.string().max(64).optional().default(""),
  success: z.enum(["", "true", "false"]).optional().default(""),
  page: z.coerce.number().int().min(1).max(10_000).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).optional().default(25),
});

router.get("/activity-logs", requireRole(["OWNER", "DEV", "ADMIN"]), async (req, res) => {
  const parsed = QuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid query", fields: parsed.error.flatten().fieldErrors });
  }
  const { q, action, success, page, pageSize } = parsed.data;

  const where: any = {};
  if (action) where.action = action;
  if (success === "true") where.success = true;
  else if (success === "false") where.success = false;
  if (q) {
    where.OR = [
      { action: { contains: q } },
      { resource: { contains: q } },
      { user: { username: { contains: q } } },
      { user: { minecraftUuid: { contains: q } } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { minecraftUuid: true, username: true, role: true } },
      },
    }),
  ]);

  res.json({
    items: items.map(a => ({
      id: a.id,
      action: a.action,
      resource: a.resource,
      previousValue: a.previousValue,
      newValue: a.newValue,
      success: a.success,
      createdAt: a.createdAt,
      user: a.user
        ? { minecraftUuid: a.user.minecraftUuid, username: a.user.username, role: a.user.role }
        : null,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

router.get("/activity-logs/actions", requireRole(["OWNER", "DEV", "ADMIN"]), async (_req, res) => {
  const rows = await prisma.activityLog.findMany({
    select: { action: true },
    distinct: ["action"],
    orderBy: { action: "asc" },
  });
  res.json({ actions: rows.map(r => r.action) });
});

export default router;