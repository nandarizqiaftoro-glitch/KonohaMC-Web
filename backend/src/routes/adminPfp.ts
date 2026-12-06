import { Router, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/webp"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    cb(null, `pfp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});

function multerWrap(req: AuthedRequest, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (err: any) => {
    if (err) {
      return res.status(400).json({ error: err.message || "File upload rejected" });
    }
    next();
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.get("/pfp", async (_req, res) => {
  const items = await prisma.mediaAsset.findMany({
    where: { assignedUuid: { not: null } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ items });
});

router.post("/pfp",
  requireRole(["OWNER", "DEV", "ADMIN"]),
  multerWrap,
  async (req: AuthedRequest, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      const uuid = String(req.body.uuid || "").toLowerCase().trim();
      if (!UUID_RE.test(uuid)) {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
        return res.status(400).json({ error: "UUID must be 8-4-4-4-12 format" });
      }

      const existing = await prisma.mediaAsset.findUnique({ where: { assignedUuid: uuid } });
      if (existing) {
        const oldFile = path.join(UPLOAD_DIR, existing.url.replace(/^\/uploads\//, ""));
        if (fs.existsSync(oldFile)) {
          try { fs.unlinkSync(oldFile); } catch { /* ignore */ }
        }
        await prisma.mediaAsset.delete({ where: { id: existing.id } });
      }

      const url = `/uploads/${req.file.filename}`;
      const asset = await prisma.mediaAsset.create({
        data: { url, mimeType: req.file.mimetype, size: req.file.size, assignedUuid: uuid },
      });
      await prisma.activityLog.create({
        data: {
          userId: req.user!.id, action: "PFP_ASSIGN", resource: `pfp:${uuid}`,
          newValue: JSON.stringify({ url }), success: true,
        },
      });
      res.status(201).json({ item: asset });
    } catch (e: any) {
      console.error("PFP upload error:", e);
      if (req.file) {
        try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
      }
      res.status(500).json({ error: e?.message || "Server error during upload" });
    }
  }
);

router.delete("/pfp/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  try {
    const asset = await prisma.mediaAsset.findUnique({ where: { id: String(req.params.id) } });
    if (!asset) return res.status(404).json({ error: "Not found" });
    const oldFile = path.join(UPLOAD_DIR, asset.url.replace(/^\/uploads\//, ""));
    if (fs.existsSync(oldFile)) {
      try { fs.unlinkSync(oldFile); } catch { /* ignore */ }
    }
    await prisma.mediaAsset.delete({ where: { id: asset.id } });
    await prisma.activityLog.create({
      data: { userId: req.user!.id, action: "PFP_REMOVE", resource: `pfp:${asset.assignedUuid}`, success: true },
    });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "Failed to delete" });
  }
});

export default router;