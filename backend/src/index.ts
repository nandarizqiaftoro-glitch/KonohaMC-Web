import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import path from "path";
import authRouter from "./auth";
import publicRouter from "./routes/public";
import adminRouter from "./routes/admin";
import adminSeoRouter from "./routes/adminSeo";
import adminActivityRouter from "./routes/adminActivity";
import adminAccountsRouter from "./routes/adminAccounts";
import adminSecurityRouter from "./routes/adminSecurity";
import adminHomepageRouter from "./routes/adminHomepage";
import adminMediaRouter from "./routes/adminMedia";
import adminServerRouter from "./routes/adminServer";
import adminPfpRouter from "./routes/adminPfp";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "KonohaMC-Web Backend", ts: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/public", publicRouter);
app.use("/api/admin", adminSeoRouter);
app.use("/api/admin", adminActivityRouter);
app.use("/api/admin", adminAccountsRouter);
app.use("/api/admin", adminSecurityRouter);
app.use("/api/admin", adminHomepageRouter);
app.use("/api/admin", adminMediaRouter);
app.use("/api/admin", adminServerRouter);
app.use("/api/admin", adminPfpRouter);
app.use("/api/admin", adminRouter);

// Serve the React frontend in production (Railway)
if (process.env.NODE_ENV === "production") {
  const frontendPath = path.join(process.cwd(), "..", "frontend", "dist");
  app.use(express.static(frontendPath));
  
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});