/**
 * Musaeid — مُساعد حل المشكلات الذكي
 * Express Server with problem CRUD, diagnostic AI flow, preventive tips, and report export.
 *
 * Modification Points:
 *   // {{MIDDLEWARE_INSERTION_POINT}}  — Add custom middleware here
 *   // {{ROUTE_INSERTION_POINT}}       — Add custom API routes here
 */

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { initSchema, closeDb } from "./db.js";
import { rateLimiter, requireAuth, requestLogger, corsMiddleware, sanitizeInput } from "./middleware.js";
import authRoutes from "./routes/auth.js";
import apiRoutes from "./routes/api.js";
import aiRoutes from "./routes/ai.js";
import tipsRouter from "./routes/tips.js";
import exportRouter from "./routes/export.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const STATIC_DIR = path.join(__dirname, "..", "frontend");
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").filter(Boolean);

const app = express();

// Arabic error messages map for consistent localized error responses
const ARABIC_ERRORS = {
  400: "طلب غير صالح. يرجى التحقق من البيانات المدخلة.",
  401: "يرجى تسجيل الدخول للمتابعة.",
  403: "ليس لديك صلاحية للوصول إلى هذا المورد.",
  404: "المورد المطلوب غير موجود.",
  409: "يوجد تعارض في البيانات. يرجى المحاولة مرة أخرى.",
  422: "بيانات غير صالحة. يرجى مراجعة المدخلات.",
  429: "طلبات كثيرة جداً. يرجى الانتظار قليلاً ثم المحاولة.",
  500: "حدث خطأ داخلي في الخادم. يرجى المحاولة لاحقاً.",
};

app.use((req, res, next) => {
  res.set("X-Arabic-Error-Support", "true");
  next();
});

// {{MIDDLEWARE_INSERTION_POINT}}

app.use(corsMiddleware(ALLOWED_ORIGINS));
app.use(requestLogger);
app.use(rateLimiter);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeInput);
app.use(express.static(STATIC_DIR));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString(), uptime: process.uptime(), auth: true, ai: true });
});

app.use("/api/auth", authRoutes);
app.use("/api", apiRoutes);
app.use("/api/ai", aiRoutes);

// {{ROUTE_INSERTION_POINT}}
app.use("/api/problems", problemsRouter);
app.use("/api/diagnose", diagnoseRouter);
app.use("/api/tips", tipsRouter);
app.use("/api/export", exportRouter);

app.get("*", (_req, res) => { res.sendFile(path.join(STATIC_DIR, "index.html")); });

app.use((err, _req, res, _next) => {
  console.error("[server] Unhandled error:", err);
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Invalid JSON", error_ar: ARABIC_ERRORS[400] });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
    error_ar: ARABIC_ERRORS[status] || ARABIC_ERRORS[500],
  });
});

let server = null;

function start() {
  initSchema();
  server = app.listen(PORT, () => {
    console.log(`[server] Running on http://localhost:${PORT}`);
    console.log(`[server] AI proxy enabled`);
  });
}

function gracefulShutdown(signal) {
  console.log(`\n[server] ${signal}. Shutting down...`);
  if (server) {
    server.close(() => { closeDb(); process.exit(0); });
    setTimeout(() => { closeDb(); process.exit(1); }, 10_000);
  } else { closeDb(); process.exit(0); }
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

if (process.argv[1] === __filename || process.argv[1]?.endsWith("server.js")) start();

export { app, start, ARABIC_ERRORS };