/**
 * Builddy SaaS Scaffold — Generic API Routes
 * CRUD endpoints with pagination, filtering, sorting.
 */

import { Router } from "express";
import { getDb, getById, create, update, deleteRow, getProblemsByUserId, getProblemStats, getDiagnosticHistory, searchProblems } from "../db.js";
import { requireAuth } from "../middleware.js";

const router = Router();

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

export function createCrudRoutes(tableName, options = {}) {
  const { allowedFilters = [], allowedSorts = ["id", "created_at"], userScoped = true, userCol = "user_id" } = options;
  const crudRouter = Router({ mergeParams: true });

  crudRouter.get("/", requireAuth, (req, res) => {
    try {
      const db = getDb();
      const { page, limit, offset } = parsePagination(req.query);
      const sortCol = allowedSorts.includes(req.query.sort_by) ? req.query.sort_by : "id";
      const sortDir = req.query.sort_dir === "desc" ? "DESC" : "ASC";
      const whereParts = []; const params = [];
      if (userScoped) { whereParts.push(`${userCol} = ?`); params.push(req.user.userId); }
      for (const key of allowedFilters) { if (req.query[key]) { whereParts.push(`${key} = ?`); params.push(req.query[key]); } }
      const where = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";
      const total = db.prepare(`SELECT COUNT(*) as count FROM ${tableName} ${where}`).get(...params);
      const rows = db.prepare(`SELECT * FROM ${tableName} ${where} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`).all(...params, limit, offset);
      res.json({ success: true, data: rows, pagination: { page, limit, total: total.count, pages: Math.ceil(total.count / limit) } });
    } catch (err) { res.status(500).json({ success: false, error: err.message }); }
  });

  crudRouter.get("/:id", requireAuth, (req, res) => {
    try { const item = getById(tableName, req.params.id); if (!item || (userScoped && item[userCol] !== req.user.userId)) return res.status(404).json({ success: false, error: "Not found" }); res.json({ success: true, data: item }); }
    catch (err) { res.status(500).json({ success: false, error: err.message }); }
  });

  crudRouter.post("/", requireAuth, (req, res) => {
    try { const data = { ...req.body }; if (userScoped) data[userCol] = req.user.userId; const item = create(tableName, data); res.status(201).json({ success: true, data: item }); }
    catch (err) { res.status(400).json({ success: false, error: err.message }); }
  });

  crudRouter.put("/:id", requireAuth, (req, res) => {
    try { const existing = getById(tableName, req.params.id); if (!existing || (userScoped && existing[userCol] !== req.user.userId)) return res.status(404).json({ success: false, error: "Not found" }); const safeData = { ...req.body }; if (userScoped) delete safeData[userCol]; const item = update(tableName, req.params.id, safeData); res.json({ success: true, data: item }); }
    catch (err) { res.status(400).json({ success: false, error: err.message }); }
  });

  crudRouter.delete("/:id", requireAuth, (req, res) => {
    try { const existing = getById(tableName, req.params.id); if (!existing || (userScoped && existing[userCol] !== req.user.userId)) return res.status(404).json({ success: false, error: "Not found" }); deleteRow(tableName, req.params.id); res.json({ success: true, message: "Deleted" }); }
    catch (err) { res.status(500).json({ success: false, error: err.message }); }
  });

  return crudRouter;
}

router.use("/items", createCrudRoutes("items", { allowedFilters: ["name"], allowedSorts: ["id", "name", "created_at"] }));

// ─── Problems Routes ────────────────────────────────────────────────────────

const VALID_CATEGORIES = ["تقنية", "برمجية", "أجهزة", "شبكات"];
const VALID_STATUSES = ["جديد", "قيد التشخيص", "تم التشخيص", "تم الحل", "مغلق"];

// GET /api/problems — list with pagination, filters for category/status/search, sort by date
router.get("/problems", requireAuth, (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const { category, status, search, sort_dir } = req.query;
    const filters = {};
    if (category) filters.category = category;
    if (status) filters.status = status;

    let rows;
    if (search && search.trim()) {
      rows = searchProblems(req.user.userId, search.trim());
    } else {
      rows = getProblemsByUserId(req.user.userId, filters);
    }

    const dir = sort_dir === "asc" ? 1 : -1;
    rows.sort((a, b) => dir * ((new Date(a.created_at || 0) - new Date(b.created_at || 0)) || (a.id - b.id)));

    const total = rows.length;
    const paged = rows.slice(offset, offset + limit);
    res.json({ success: true, data: paged, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/problems/stats — counts by category, status, resolution rate
router.get("/problems/stats", requireAuth, (req, res) => {
  try {
    const stats = getProblemStats(req.user.userId);
    res.json({ success: true, data: stats });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/problems/:id — single problem with diagnostic session and solution
router.get("/problems/:id", requireAuth, (req, res) => {
  try {
    const db = getDb();
    const problem = db.prepare("SELECT * FROM problems WHERE id = ? AND user_id = ?").get(req.params.id, req.user.userId);
    if (!problem) return res.status(404).json({ success: false, error: "المشكلة غير موجودة" });

    const session = db.prepare("SELECT * FROM diagnostic_sessions WHERE problem_id = ? ORDER BY created_at DESC LIMIT 1").get(problem.id);
    const solution = session ? db.prepare("SELECT * FROM solutions WHERE session_id = ? ORDER BY created_at DESC LIMIT 1").get(session.id) : null;
    const history = getDiagnosticHistory(problem.id);

    res.json({ success: true, data: { ...problem, diagnostic_session: session, solution, diagnostic_history: history } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// POST /api/problems — create new problem with description and category
router.post("/problems", requireAuth, (req, res) => {
  try {
    const { description, category } = req.body;
    if (!description || !description.trim()) return res.status(400).json({ success: false, error: "يرجى وصف المشكلة للمتابعة" });
    if (category && !VALID_CATEGORIES.includes(category)) return res.status(400).json({ success: false, error: "تصنيف غير صالح" });

    const problem = create("problems", {
      user_id: req.user.userId,
      description: description.trim().slice(0, 500),
      category: (category && VALID_CATEGORIES.includes(category)) ? category : "تقنية",
      status: "جديد"
    });
    res.status(201).json({ success: true, data: problem });
  } catch (err) { res.status(400).json({ success: false, error: err.message }); }
});

// PUT /api/problems/:id — update status
router.put("/problems/:id", requireAuth, (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare("SELECT * FROM problems WHERE id = ? AND user_id = ?").get(req.params.id, req.user.userId);
    if (!existing) return res.status(404).json({ success: false, error: "المشكلة غير موجودة" });

    const { status, description, category } = req.body;
    const updates = {};
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) return res.status(400).json({ success: false, error: "حالة غير صالحة" });
      updates.status = status;
    }
    if (description !== undefined) updates.description = description.trim().slice(0, 500);
    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) return res.status(400).json({ success: false, error: "تصنيف غير صالح" });
      updates.category = category;
    }

    const updated = update("problems", req.params.id, updates);
    res.json({ success: true, data: updated });
  } catch (err) { res.status(400).json({ success: false, error: err.message }); }
});

// DELETE /api/problems/:id — soft delete
router.delete("/problems/:id", requireAuth, (req, res) => {
  try {
    const db = getDb();
    const existing = db.prepare("SELECT * FROM problems WHERE id = ? AND user_id = ?").get(req.params.id, req.user.userId);
    if (!existing) return res.status(404).json({ success: false, error: "المشكلة غير موجودة" });

    update("problems", req.params.id, { status: "محذوف", deleted_at: new Date().toISOString() });
    res.json({ success: true, message: "تم حذف المشكلة بنجاح" });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

export default router;