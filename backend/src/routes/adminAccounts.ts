import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const ROLES = ["OWNER", "DEV", "ADMIN"] as const;
type Role = typeof ROLES[number];
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// OWNER and DEV are identical in power. Both are "privileged" roles.
function isPrivileged(role: string): boolean {
  return role === "OWNER" || role === "DEV";
}

// Ensure at least one privileged account (OWNER or DEV) survives any destructive op.
async function wouldLeaveNoPrivileged(excludingUserId: string): Promise<boolean> {
  const remaining = await prisma.adminUser.count({
    where: {
      id: { not: excludingUserId },
      role: { in: ["OWNER", "DEV"] },
    },
  });
  return remaining === 0;
}

router.get("/accounts", requireRole(["OWNER", "DEV"]), async (_req, res) => {
  const users = await prisma.adminUser.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true, minecraftUuid: true, username: true, role: true,
      createdAt: true, updatedAt: true,
      _count: { select: { sessions: true } },
    },
  });
  res.json({ items: users });
});

const CreateSchema = z.object({
  minecraftUuid: z.string().regex(uuidRegex, "Must be 8-4-4-4-12 hex UUID"),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_.-]+$/, "Letters, numbers, _, ., - only"),
  password: z.string().min(12, "Password must be at least 12 characters").max(200),
  role: z.enum(ROLES),
});

router.post("/accounts", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  const parsed = CreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  }
  const { minecraftUuid, username, password, role } = parsed.data;

  // Both OWNER and DEV can create any role â€” no restrictions.
  if (!isPrivileged(req.user!.role)) {
    return res.status(403).json({ error: "Your role cannot create accounts" });
  }

  const uuid = minecraftUuid.toLowerCase();
  const existing = await prisma.adminUser.findUnique({ where: { minecraftUuid: uuid } });
  if (existing) return res.status(409).json({ error: "An account with this Minecraft UUID already exists" });

  const usernameTaken = await prisma.adminUser.findFirst({
    where: { username: { equals: username } },
  });
  if (usernameTaken) return res.status(409).json({ error: "Username already in use" });

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const created = await prisma.adminUser.create({
    data: { minecraftUuid: uuid, username, passwordHash, role },
    select: { id: true, minecraftUuid: true, username: true, role: true, createdAt: true, updatedAt: true },
  });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "ACCOUNT_CREATE", resource: `account:${created.id}`,
      newValue: JSON.stringify({ username: created.username, role: created.role }), success: true,
    },
  });

  res.status(201).json({ item: created });
});

const UpdateSchema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_.-]+$/).optional(),
  role: z.enum(ROLES).optional(),
  password: z.string().min(12, "Password must be at least 12 characters").max(200).optional().or(z.literal("")),
});

router.put("/accounts/:id", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  }

  const target = await prisma.adminUser.findUnique({ where: { id: String(req.params.id) } });
  if (!target) return res.status(404).json({ error: "Account not found" });

  const actor = req.user!;
  const isSelf = actor.id === target.id;

  // Both OWNER and DEV can manage everyone equally.
  if (!isPrivileged(actor.role)) {
    return res.status(403).json({ error: "Your role cannot manage accounts" });
  }

  const data: any = {};

  if (parsed.data.username && parsed.data.username !== target.username) {
    const taken = await prisma.adminUser.findFirst({
      where: { username: { equals: parsed.data.username }, id: { not: target.id } },
    });
    if (taken) return res.status(409).json({ error: "Username already in use" });
    data.username = parsed.data.username;
  }

  if (parsed.data.role && parsed.data.role !== target.role) {
    if (isSelf) return res.status(400).json({ error: "You cannot change your own role" });

    // Only prevent the specific case of demoting a privileged role when
    // it would leave ZERO privileged accounts. OWNER and DEV are equal.
    if (isPrivileged(target.role) && !isPrivileged(parsed.data.role)) {
      if (await wouldLeaveNoPrivileged(target.id)) {
        return res.status(400).json({
          error: "Cannot demote the last OWNER/DEV account â€” the site needs at least one privileged admin",
        });
      }
    }
    data.role = parsed.data.role;
  }

  let passwordChanged = false;
  if (parsed.data.password && parsed.data.password.length > 0) {
    data.passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    passwordChanged = true;
  }

  if (Object.keys(data).length === 0) return res.json({ ok: true, item: target });

  const updated = await prisma.adminUser.update({
    where: { id: target.id },
    data,
    select: { id: true, minecraftUuid: true, username: true, role: true, createdAt: true, updatedAt: true },
  });

  if (passwordChanged) {
    const currentToken = req.cookies?.["kmc_session"];
    if (isSelf && currentToken) {
      await prisma.adminSession.deleteMany({ where: { userId: target.id, token: { not: currentToken } } });
    } else {
      await prisma.adminSession.deleteMany({ where: { userId: target.id } });
    }
  }

  await prisma.activityLog.create({
    data: {
      userId: actor.id, action: "ACCOUNT_UPDATE", resource: `account:${updated.id}`,
      previousValue: JSON.stringify({ username: target.username, role: target.role }),
      newValue: JSON.stringify({ username: updated.username, role: updated.role, passwordChanged }),
      success: true,
    },
  });

  res.json({ item: updated });
});

router.delete("/accounts/:id", requireRole(["OWNER", "DEV"]), async (req: AuthedRequest, res) => {
  const target = await prisma.adminUser.findUnique({ where: { id: String(req.params.id) } });
  if (!target) return res.status(404).json({ error: "Account not found" });

  if (req.user!.id === target.id) {
    return res.status(400).json({ error: "You cannot delete your own account" });
  }
  if (!isPrivileged(req.user!.role)) {
    return res.status(403).json({ error: "Your role cannot manage accounts" });
  }

  // Same "last privileged" rule â€” OWNER and DEV are interchangeable.
  if (isPrivileged(target.role) && (await wouldLeaveNoPrivileged(target.id))) {
    return res.status(400).json({
      error: "Cannot delete the last OWNER/DEV account â€” the site needs at least one privileged admin",
    });
  }

  await prisma.adminUser.delete({ where: { id: target.id } });

  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "ACCOUNT_DELETE", resource: `account:${target.id}`,
      previousValue: JSON.stringify({ username: target.username, role: target.role }), success: true,
    },
  });

  res.json({ ok: true });
});

export default router;