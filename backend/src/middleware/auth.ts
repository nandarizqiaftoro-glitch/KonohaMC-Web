import { Request, Response, NextFunction } from "express";
import { prisma } from "../db";

const COOKIE = "kmc_session";

export interface AuthedRequest extends Request {
  user?: { id: string; minecraftUuid: string; username: string | null; role: string };
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: "Not authenticated" });

  const session = await prisma.adminSession.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
    }
    return res.status(401).json({ error: "Not authenticated" });
  }

  req.user = {
    id: session.user.id,
    minecraftUuid: session.user.minecraftUuid,
    username: session.user.username,
    role: session.user.role,
  };
  next();
}

export function requireRole(roles: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}