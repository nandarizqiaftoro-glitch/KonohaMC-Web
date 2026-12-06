import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { prisma } from "../db";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".bin";
    const rand = Math.random().toString(36).slice(2, 10);
    cb(null, `${Date.now()}-${rand}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      cb(new Error("Only PNG, JPG, GIF, WebP, or SVG images are allowed"));
      return;
    }
    cb(null, true);
  },
});

router.get("/media", async (_req, res) => {
  const items = await prisma.mediaAsset.findMany({ where: { assignedUuid: null }, orderBy: { createdAt: "desc" } });
  res.json({ items });
});

router.post(
  "/media",
  requireRole(["OWNER", "DEV", "ADMIN", "EDITOR"]),
  upload.single("file"),
  async (req: AuthedRequest, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const url = `/uploads/${req.file.filename}`;
    const asset = await prisma.mediaAsset.create({
      data: { url, mimeType: req.file.mimetype, size: req.file.size },
    });
    await prisma.activityLog.create({
      data: {
        userId: req.user!.id, action: "MEDIA_UPLOAD", resource: `media:${asset.id}`,
        newValue: JSON.stringify({ url, size: asset.size }), success: true,
      },
    });
    res.status(201).json({ item: asset });
  }
);
router.delete("/media/:id", requireRole(["OWNER", "DEV", "ADMIN"]), async (req: AuthedRequest, res) => {
  const asset = await prisma.mediaAsset.findUnique({ where: { id: String(req.params.id) } });
  if (!asset) return res.status(404).json({ error: "Not found" });

  const filename = asset.url.replace(/^\/uploads\//, "");
  const diskPath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(diskPath)) {
    try { fs.unlinkSync(diskPath); } catch { /* ignore */ }
  }

  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  await prisma.activityLog.create({
    data: {
      userId: req.user!.id, action: "MEDIA_DELETE", resource: `media:${asset.id}`,
      previousValue: JSON.stringify({ url: asset.url }), success: true,
    },
  });
  res.json({ ok: true });
});

export default router;