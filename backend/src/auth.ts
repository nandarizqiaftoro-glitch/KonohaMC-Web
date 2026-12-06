import { Router } from "express";
import argon2 from "argon2";
import { randomBytes } from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "./db";

const router = Router();
const SESSION_COOKIE = "kmc_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 10,
  standardHeaders: true, legacyHeaders: false,
  message: { error: "Too many login attempts. Try again later." },
});

const loginSchema = z.object({
  uuid: z.string().regex(uuidRegex),
  username: z.string().min(3).max(32),
  password: z.string().min(8),
});

router.post("/login", loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  const uuid = parsed.data.uuid.toLowerCase();
  const username = parsed.data.username.trim();

  // The DB AdminUser table IS the source of truth for who can log in.
  const user = await prisma.adminUser.findUnique({ where: { minecraftUuid: uuid } });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  if (!user.username || user.username.toLowerCase() !== username.toLowerCase()) {
    await prisma.activityLog.create({
      data: { userId: user.id, action: "LOGIN_FAILED", success: false },
    });
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const ok = await argon2.verify(user.passwordHash, parsed.data.password);
  if (!ok) {
    await prisma.activityLog.create({
      data: { userId: user.id, action: "LOGIN_FAILED", success: false },
    });
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.adminSession.create({ data: { token, userId: user.id, expiresAt } });
  await prisma.activityLog.create({
    data: { userId: user.id, action: "LOGIN_SUCCESS", success: true },
  });

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_MS,
    path: "/",
  });

  res.json({
    ok: true,
    user: {
      id: user.id,
      minecraftUuid: user.minecraftUuid,
      username: user.username,
      role: user.role,
    },
  });
});

router.post("/logout", async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) await prisma.adminSession.deleteMany({ where: { token } });
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.json({ ok: true });
});

router.get("/session", async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return res.status(401).json({ error: "Not authenticated" });

  const session = await prisma.adminSession.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) await prisma.adminSession.delete({ where: { id: session.id } });
    return res.status(401).json({ error: "Not authenticated" });
  }

  res.json({
    user: {
      id: session.user.id,
      minecraftUuid: session.user.minecraftUuid,
      username: session.user.username,
      role: session.user.role,
    },
  });
});

export default router;