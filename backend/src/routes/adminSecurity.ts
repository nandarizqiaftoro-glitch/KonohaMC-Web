import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const SESSION_COOKIE = "kmc_session";

router.get("/security/overview", async (req: AuthedRequest, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  const session = token ? await prisma.adminSession.findUnique({ where: { token } }) : null;

  const user = await prisma.adminUser.findUnique({
    where: { id: req.user!.id },
    select: { id: true, username: true, role: true, createdAt: true },
  });

  const lastLogin = await prisma.activityLog.findFirst({
    where: { userId: req.user!.id, action: "LOGIN_SUCCESS" },
    orderBy: { createdAt: "desc" },
  });

  res.json({
    user,
    currentSession: session ? {
      id: session.id,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    } : null,
    lastLogin: lastLogin?.createdAt || null,
  });
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12, "New password must be at least 12 characters").max(200),
});

router.post("/security/change-password", async (req: AuthedRequest, res) => {
  const parsed = ChangePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  }

  const user = await prisma.adminUser.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: "User not found" });

  const ok = await argon2.verify(user.passwordHash, parsed.data.currentPassword);
  if (!ok) return res.status(401).json({ error: "Current password is incorrect" });

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return res.status(400).json({ error: "New password must be different from current" });
  }

  const newHash = await argon2.hash(parsed.data.newPassword, { type: argon2.argon2id });
  await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash: newHash } });

  const token = req.cookies?.[SESSION_COOKIE];
  if (token) {
    await prisma.adminSession.deleteMany({
      where: { userId: user.id, token: { not: token } },
    });
  }

  await prisma.activityLog.create({
    data: { userId: user.id, action: "PASSWORD_CHANGE", resource: `user:${user.id}`, success: true },
  });

  res.json({ ok: true });
});

router.get("/security/sessions", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  await prisma.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const token = req.cookies?.[SESSION_COOKIE];
  const sessions = await prisma.adminSession.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, username: true, minecraftUuid: true, role: true } },
    },
  });

  res.json({
    items: sessions.map(s => ({
      id: s.id,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.token === token,
      user: s.user,
    })),
  });
});

router.delete("/security/sessions/:id", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  const session = await prisma.adminSession.findUnique({ where: { id: String(req.params.id) } });
  if (!session) return res.status(404).json({ error: "Session not found" });

  await prisma.adminSession.delete({ where: { id: session.id } });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "SESSION_REVOKE",
      resource: `session:${session.id}`, success: true,
    },
  });

  res.json({ ok: true });
});

router.delete("/security/sessions/user/:userId", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  const target = await prisma.adminUser.findUnique({ where: { id: String(req.params.userId) } });
  if (!target) return res.status(404).json({ error: "User not found" });

  if (target.id === req.user!.id) {
    return res.status(400).json({ error: "Use Log out to end your own sessions" });
  }

  const result = await prisma.adminSession.deleteMany({ where: { userId: target.id } });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "SESSION_REVOKE_ALL",
      resource: `user:${target.id}`,
      newValue: JSON.stringify({ count: result.count }), success: true,
    },
  });

  res.json({ ok: true, revoked: result.count });
});

router.get("/security/login-history", async (req: AuthedRequest, res) => {
  const isPrivileged = req.user!.role === "OWNER" || req.user!.role === "DEV";
  const take = Math.min(50, Number(req.query.limit) || 20);

  const where = isPrivileged
    ? { action: { in: ["LOGIN_SUCCESS", "LOGIN_FAILED"] } }
    : { action: { in: ["LOGIN_SUCCESS", "LOGIN_FAILED"] }, userId: req.user!.id };

  const items = await prisma.activityLog.findMany({
    where, orderBy: { createdAt: "desc" }, take,
    include: { user: { select: { username: true, minecraftUuid: true, role: true } } },
  });

  res.json({
    items: items.map(i => ({
      id: i.id, action: i.action, success: i.success, createdAt: i.createdAt,
      user: i.user ? { username: i.user.username, minecraftUuid: i.user.minecraftUuid, role: i.user.role } : null,
    })),
    scope: isPrivileged ? "all" : "self",
  });
});

export default router;