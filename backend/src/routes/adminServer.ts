import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";
import { getServerStatus } from "../services/serverStatus";

const router = Router();
router.use(requireAuth);

const KEYS = [
  "serverIp", "serverPort", "bedrockPort", "serverVersion", "maxPlayers",
  "javaEnabled", "bedrockEnabled", "siteTimezone", "showLiveClock",
] as const;

async function readInfo() {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: [...KEYS] } } });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    serverIp: map.serverIp || "play.konohamc.net",
    serverPort: map.serverPort || "25565",
    bedrockPort: map.bedrockPort || "19132",
    serverVersion: map.serverVersion || "1.21",
    maxPlayers: map.maxPlayers || "100",
    javaEnabled: map.javaEnabled !== "false",
    bedrockEnabled: map.bedrockEnabled !== "false",
    siteTimezone: map.siteTimezone || "auto",
    showLiveClock: map.showLiveClock !== "false",
  };
}

router.get("/server-info", async (_req, res) => {
  const info = await readInfo();
  const javaPort = Number(info.serverPort) || 25565;
  const java = info.javaEnabled ? await getServerStatus(info.serverIp, javaPort, false) : null;
  res.json({ info, java });
});
const UpdateSchema = z.object({
  serverIp: z.string().min(1).max(253),
  serverPort: z.string().regex(/^\d{1,5}$/, "Must be a port number"),
  bedrockPort: z.string().regex(/^\d{1,5}$/, "Must be a port number"),
  serverVersion: z.string().min(1).max(32),
  maxPlayers: z.string().regex(/^\d{1,5}$/, "Must be a number"),
  javaEnabled: z.boolean(),
  bedrockEnabled: z.boolean(),
  siteTimezone: z.string().min(1).max(64),
  showLiveClock: z.boolean(),
});

router.put("/server-info", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", fields: parsed.error.flatten().fieldErrors });
  }
  const d = parsed.data;
  const updates: Record<string, string> = {
    serverIp: d.serverIp,
    serverPort: d.serverPort,
    bedrockPort: d.bedrockPort,
    serverVersion: d.serverVersion,
    maxPlayers: d.maxPlayers,
    javaEnabled: String(d.javaEnabled),
    bedrockEnabled: String(d.bedrockEnabled),
    siteTimezone: d.siteTimezone,
    showLiveClock: String(d.showLiveClock),
  };
  const keys = Object.keys(updates);
  const previous = await prisma.siteSetting.findMany({ where: { key: { in: keys } } });
  const prevMap: Record<string, string> = {};
  for (const p of previous) prevMap[p.key] = p.value;
  await prisma.$transaction(keys.map(key => prisma.siteSetting.upsert({
    where: { key }, update: { value: updates[key] }, create: { key, value: updates[key] },
  })));
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "SERVER_INFO_UPDATE", resource: "server_info",
      previousValue: JSON.stringify(prevMap), newValue: JSON.stringify(updates), success: true,
    },
  });
  res.json({ ok: true });
});

export default router;