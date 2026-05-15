/**
 * Musaeid — AI Diagnostic Engine Route
 * OpenAI-compatible API proxy with diagnostic questioning flow, streaming SSE,
 * token counting, and per-user rate limiting.
 */

import { Router } from "express";
import { getOneWhere, trackUsage, getUsage, getDb } from "../db.js";
import { requireAuth } from "../middleware.js";

const router = Router();

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const API_BASE_URL = process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1";
const API_KEY = process.env.OPENAI_API_KEY || "";
const DEFAULT_MODEL = "gpt-4o-mini";
const MAX_TOKENS_PER_USER_DAILY = 100_000;
const AI_RATE_LIMIT_PER_MIN = 20;

const aiRateLimits = new Map();

// ---------------------------------------------------------------------------
// Diagnostic System Prompts
// ---------------------------------------------------------------------------

const DIAGNOSTIC_FIRST_PROMPT = `أنت مساعد تقني ذكي. حلل المشكلة واطرح سؤالاً تشخيصياً واحداً مع 2-4 خيارات. أجب بصيغة JSON فقط بدون أي نص إضافي:
{"question":"السؤال","options":["خيار 1","خيار 2","خيار 3"],"category":"تصنيف المشكلة","severity_guess":"low|medium|high"}`;

const DIAGNOSTIC_FOLLOWUP_PROMPT = `أنت مساعد تقني ذكي. بناءً على إجابات المستخدم، إما اطرح سؤالاً تشخيصياً واحداً إضافياً أو قدّم الحل النهائي.
أجب بصيغة JSON فقط:
- لمتابعة الأسئلة: {"type":"question","question":"السؤال","options":["خيار 1","خيار 2"]}
- للحل النهائي: {"type":"solution","diagnosed_issue":"المشكلة المحددة","steps":["خطوة 1","خطوة 2"],"summary":"ملخص","preventive_tip":"نصيحة وقائية","severity":"low|medium|high|critical"}
لا تتجاوز 5 أسئلة. إذا كنت متأكداً من التشخيص، قدم الحل مباشرة.`;

// ---------------------------------------------------------------------------
// Token Counting
// ---------------------------------------------------------------------------

function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

function countMessagesTokens(messages) {
  return messages.reduce((total, msg) => total + estimateTokens(msg.content) + 4, 0);
}

// ---------------------------------------------------------------------------
// Per-User AI Rate Limiting
// ---------------------------------------------------------------------------

function checkAiRateLimit(userId) {
  const now = Date.now();
  if (!aiRateLimits.has(userId)) aiRateLimits.set(userId, { timestamps: [] });
  const entry = aiRateLimits.get(userId);
  entry.timestamps = entry.timestamps.filter((t) => now - t < 60_000);
  if (entry.timestamps.length >= AI_RATE_LIMIT_PER_MIN) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: AI_RATE_LIMIT_PER_MIN - entry.timestamps.length - 1 };
}

function getApiKey(userId) {
  if (!userId) return API_KEY;
  try {
    const user = getOneWhere("users", { id: userId });
    if (user?.ai_api_key) return user.ai_api_key;
  } catch {}
  return API_KEY;
}

async function callOpenAI(messages, apiKey, shouldStream = false) {
  return fetch(`${API_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: DEFAULT_MODEL, messages, temperature: 0.5, max_tokens: 2048, stream: shouldStream }),
  });
}

// ---------------------------------------------------------------------------
// POST /start — Begin diagnostic session
// ---------------------------------------------------------------------------

router.post("/start", requireAuth, async (req, res) => {
  try {
    const { description } = req.body;
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, error: "يرجى وصف المشكلة للمتابعة" });
    }

    const rateCheck = checkAiRateLimit(req.user.userId);
    if (!rateCheck.allowed) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({ success: false, error: "تم تجاوز حد الطلبات. حاول بعد دقيقة." });
    }

    const usageRows = getUsage(req.user.userId, "ai_tokens", 1);
    const todayUsage = usageRows.length > 0 ? usageRows[0].total : 0;
    if (todayUsage > MAX_TOKENS_PER_USER_DAILY) {
      return res.status(429).json({ success: false, error: `تم تجاوز الحد اليومي (${MAX_TOKENS_PER_USER_DAILY} رمز)` });
    }

    const apiKey = getApiKey(req.user.userId);
    if (!apiKey) return res.status(500).json({ success: false, error: "مفتاح AI غير مُعدّ" });

    const messages = [
      { role: "system", content: DIAGNOSTIC_FIRST_PROMPT },
      { role: "user", content: description.trim() },
    ];

    aiRateLimits.get(req.user.userId).timestamps.push(Date.now());
    const response = await callOpenAI(messages, apiKey);

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[ai] API error ${response.status}: ${errText}`);
      return res.status(response.status).json({ success: false, error: `خطأ AI: ${response.status}` });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    trackUsage(req.user.userId, "ai_tokens", countMessagesTokens(messages) + estimateTokens(content));

    let parsed;
    try {
      parsed = JSON.parse(content.replace(/```json\n?|```/g, "").trim());
    } catch {
      parsed = { question: content, options: ["نعم", "لا", "غير متأكد"], category: "عام", severity_guess: "medium" };
    }

    res.json({ success: true, data: { question: parsed.question, options: parsed.options || [], category: parsed.category, severity_guess: parsed.severity_guess } });
  } catch (err) {
    console.error("[ai] start error:", err);
    if (!res.headersSent) res.status(500).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /answer — Submit answer, get next question or solution
// ---------------------------------------------------------------------------

router.post("/answer", requireAuth, async (req, res) => {
  try {
    const { problem_id, answer_history, stream } = req.body;
    if (!problem_id || !Array.isArray(answer_history) || answer_history.length === 0) {
      return res.status(400).json({ success: false, error: "بيانات غير مكتملة" });
    }

    const rateCheck = checkAiRateLimit(req.user.userId);
    if (!rateCheck.allowed) {
      res.setHeader("Retry-After", "60");
      return res.status(429).json({ success: false, error: "تم تجاوز حد الطلبات" });
    }

    const apiKey = getApiKey(req.user.userId);
    if (!apiKey) return res.status(500).json({ success: false, error: "مفتاح AI غير مُعدّ" });

    const messages = [{ role: "system", content: DIAGNOSTIC_FOLLOWUP_PROMPT }];
    for (const entry of answer_history) {
      messages.push({ role: "user", content: entry.question || "" });
      messages.push({ role: "assistant", content: typeof entry.answer === "string" ? entry.answer : JSON.stringify(entry.answer) });
    }

    aiRateLimits.get(req.user.userId).timestamps.push(Date.now());
    const shouldStream = stream !== false;

    const response = await callOpenAI(messages, apiKey, shouldStream);

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ success: false, error: `خطأ AI: ${response.status}` });
    }

    trackUsage(req.user.userId, "ai_tokens", countMessagesTokens(messages));

    if (shouldStream && response.body) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split("\n")) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") { res.write("data: [DONE]\n\n"); break; }
              try { fullContent += JSON.parse(data).choices?.[0]?.delta?.content || ""; } catch {}
              res.write(`${line}\n\n`);
            }
          }
        }
        trackUsage(req.user.userId, "ai_tokens", estimateTokens(fullContent));
      } catch (err) {
        console.error("[ai] stream error:", err);
      } finally {
        res.end();
      }
    } else {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      trackUsage(req.user.userId, "ai_tokens", estimateTokens(content));

      let parsed;
      try {
        parsed = JSON.parse(content.replace(/```json\n?|```/g, "").trim());
      } catch {
        parsed = { type: "question", question: content, options: ["نعم", "لا"] };
      }

      res.json({ success: true, data: parsed });
    }
  } catch (err) {
    console.error("[ai] answer error:", err);
    if (!res.headersSent) res.status(500).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /solution-feedback — Rate a solution
// ---------------------------------------------------------------------------

router.post("/solution-feedback", requireAuth, (req, res) => {
  try {
    const { problem_id, feedback } = req.body;
    if (!problem_id || !feedback) {
      return res.status(400).json({ success: false, error: "بيانات غير مكتملة" });
    }
    const db = getDb();
    const existing = db.prepare("SELECT id FROM solutions WHERE problem_id = ?").get(problem_id);
    if (existing) {
      db.prepare("UPDATE solutions SET feedback = ? WHERE problem_id = ?").run(feedback, problem_id);
    } else {
      db.prepare("INSERT INTO solutions (problem_id, feedback, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)").run(problem_id, feedback);
    }
    trackUsage(req.user.userId, "ai_requests", 1);
    res.json({ success: true, data: { problem_id, feedback } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// GET /models — List available models
// ---------------------------------------------------------------------------

router.get("/models", requireAuth, async (_req, res) => {
  try {
    const apiKey = getApiKey(_req.user.userId);
    if (!apiKey) return res.status(500).json({ success: false, error: "مفتاح AI غير مُعدّ" });
    const response = await fetch(`${API_BASE_URL}/models`, { headers: { Authorization: `Bearer ${apiKey}` } });
    if (!response.ok) return res.status(response.status).json({ success: false, error: `API error: ${response.status}` });
    const data = await response.json();
    res.json({ success: true, data: data.data || [] });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// ---------------------------------------------------------------------------
// GET /usage — Get AI usage stats
// ---------------------------------------------------------------------------

router.get("/usage", requireAuth, (req, res) => {
  try {
    const tokens = getUsage(req.user.userId, "ai_tokens", 30);
    const requests = getUsage(req.user.userId, "ai_requests", 30);
    res.json({ success: true, data: { tokens, requests, dailyLimit: MAX_TOKENS_PER_USER_DAILY } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

export default router;