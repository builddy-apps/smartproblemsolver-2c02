/**
 * Builddy SaaS Scaffold — Database Module
 * SQLite with users, subscriptions, usage_tracking tables, WAL mode, and CRUD helpers.
 *
 * Modification Points:
 *   // {{SCHEMA_INSERTION_POINT}}  — Add CREATE TABLE statements here
 */

import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, "app.db");
let _db = null;

export function getDb() {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    console.log(`[db] SQLite database opened at ${DB_PATH} (WAL mode)`);
  }
  return _db;
}

export function initSchema() {
  const db = getDb();

  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
    name TEXT DEFAULT '', role TEXT DEFAULT 'user', api_key TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_api_key ON users(api_key);`);

  db.exec(`CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, plan TEXT DEFAULT 'free',
    status TEXT DEFAULT 'active', stripe_id TEXT, current_period_start DATETIME,
    current_period_end DATETIME, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);`);

  db.exec(`CREATE TABLE IF NOT EXISTS usage_tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, metric TEXT NOT NULL,
    value INTEGER DEFAULT 1, date TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_usage_user_date ON usage_tracking(user_id, date);`);

  db.exec(`CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);`);

  db.exec(`CREATE TABLE IF NOT EXISTS problems (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, description TEXT NOT NULL,
    category TEXT DEFAULT 'tech', status TEXT DEFAULT 'active', diagnosed_issue TEXT,
    severity TEXT DEFAULT 'medium', created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_problems_user ON problems(user_id);`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_problems_status ON problems(user_id, status);`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_problems_category ON problems(user_id, category);`);

  db.exec(`CREATE TABLE IF NOT EXISTS diagnostic_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, problem_id INTEGER NOT NULL,
    question_index INTEGER DEFAULT 0, answers TEXT DEFAULT '[]',
    is_complete BOOLEAN DEFAULT 0, created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_diagnostic_problem ON diagnostic_sessions(problem_id);`);

  db.exec(`CREATE TABLE IF NOT EXISTS solutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, problem_id INTEGER NOT NULL,
    steps TEXT DEFAULT '[]', summary TEXT, preventive_tip TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_solutions_problem ON solutions(problem_id);`);

  db.exec(`CREATE TABLE IF NOT EXISTS preventive_tips (
    id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL,
    title TEXT NOT NULL, content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_tips_category ON preventive_tips(category);`);

  console.log("[db] Schema initialised.");
}

export function getAll(table, orderCol = "id") { return getDb().prepare(`SELECT * FROM ${table} ORDER BY ${orderCol}`).all(); }
export function getById(table, id) { return getDb().prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id); }
export function getWhere(table, filters, orderCol = "id") {
  const cols = Object.keys(filters); const vals = Object.values(filters);
  return getDb().prepare(`SELECT * FROM ${table} WHERE ${cols.map(c => `${c} = ?`).join(" AND ")} ORDER BY ${orderCol}`).all(...vals);
}
export function getOneWhere(table, filters) {
  const cols = Object.keys(filters); const vals = Object.values(filters);
  return getDb().prepare(`SELECT * FROM ${table} WHERE ${cols.map(c => `${c} = ?`).join(" AND ")} LIMIT 1`).get(...vals);
}
export function create(table, data) {
  const cols = Object.keys(data); const vals = Object.values(data);
  const info = getDb().prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).run(...vals);
  return getById(table, info.lastInsertRowid);
}
export function update(table, id, data) {
  const cols = Object.keys(data); const vals = Object.values(data);
  getDb().prepare(`UPDATE ${table} SET ${cols.map(c => `${c} = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...vals, id);
  return getById(table, id);
}
export function deleteRow(table, id) { return getDb().prepare(`DELETE FROM ${table} WHERE id = ?`).run(id).changes > 0; }

export function trackUsage(userId, metric, value = 1) {
  const db = getDb(); const today = new Date().toISOString().slice(0, 10);
  const existing = db.prepare(`SELECT * FROM usage_tracking WHERE user_id = ? AND metric = ? AND date = ?`).get(userId, metric, today);
  if (existing) db.prepare(`UPDATE usage_tracking SET value = value + ? WHERE id = ?`).run(value, existing.id);
  else db.prepare(`INSERT INTO usage_tracking (user_id, metric, value, date) VALUES (?, ?, ?, ?)`).run(userId, metric, value, today);
}

export function getUsage(userId, metric, days = 30) {
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  return getDb().prepare(`SELECT date, SUM(value) as total FROM usage_tracking WHERE user_id = ? AND metric = ? AND date >= ? GROUP BY date ORDER BY date`).all(userId, metric, since);
}

// --- Musaeid helper functions ---

export function getProblemsByUserId(userId, filters = {}) {
  const db = getDb();
  const whereParts = ["user_id = ?"]; const params = [userId];
  if (filters.status) { whereParts.push("status = ?"); params.push(filters.status); }
  if (filters.category) { whereParts.push("category = ?"); params.push(filters.category); }
  if (filters.severity) { whereParts.push("severity = ?"); params.push(filters.severity); }
  const orderCol = filters.sort_by === "updated_at" ? "updated_at" : "created_at";
  const dir = filters.sort_dir === "asc" ? "ASC" : "DESC";
  return db.prepare(`SELECT * FROM problems WHERE ${whereParts.join(" AND ")} ORDER BY ${orderCol} ${dir}`).all(...params);
}

export function getProblemStats(userId) {
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) as count FROM problems WHERE user_id = ?`).get(userId).count;
  const active = db.prepare(`SELECT COUNT(*) as count FROM problems WHERE user_id = ? AND status = 'active'`).get(userId).count;
  const resolved = db.prepare(`SELECT COUNT(*) as count FROM problems WHERE user_id = ? AND status = 'resolved'`).get(userId).count;
  const byCategory = db.prepare(`SELECT category, COUNT(*) as count FROM problems WHERE user_id = ? GROUP BY category`).all(userId);
  const bySeverity = db.prepare(`SELECT severity, COUNT(*) as count FROM problems WHERE user_id = ? GROUP BY severity`).all(userId);
  return { total, active, resolved, byCategory, bySeverity };
}

export function getDiagnosticHistory(problemId) {
  const db = getDb();
  const sessions = db.prepare(`SELECT * FROM diagnostic_sessions WHERE problem_id = ? ORDER BY created_at DESC`).all(problemId);
  const solutions = db.prepare(`SELECT * FROM solutions WHERE problem_id = ? ORDER BY created_at DESC`).all(problemId);
  return { sessions, solutions };
}

export function searchProblems(userId, query) {
  const db = getDb();
  const likeQuery = `%${query}%`;
  return db.prepare(
    `SELECT * FROM problems WHERE user_id = ? AND (description LIKE ? OR diagnosed_issue LIKE ? OR category LIKE ?) ORDER BY updated_at DESC`
  ).all(userId, likeQuery, likeQuery, likeQuery);
}

export function closeDb() { if (_db) { _db.close(); _db = null; console.log("[db] Database connection closed."); } }
process.on("SIGINT", () => { closeDb(); process.exit(0); });
process.on("SIGTERM", () => { closeDb(); process.exit(0); });