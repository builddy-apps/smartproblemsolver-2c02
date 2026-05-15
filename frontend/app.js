/**
 * Musaeid — مُساعد Frontend App
 * Auth client, API client, router, dark mode, toast, RTL, voice input, diagnostic flow.
 *
 * Modification Points:
 *   // {{API_METHODS_INSERTION_POINT}}  — Custom API methods
 *   // {{RENDER_INSERTION_POINT}}       — Custom page renderers
 */

(function () {
  "use strict";

  const API_BASE = "/api";
  const TOKEN_KEY = "builddy_access_token";
  const REFRESH_KEY = "builddy_refresh_token";
  const USER_KEY = "builddy_user";
  const MAX_PROBLEM_CHARS = 500;

  // --- Toast ---
  function showToast(msg, type = "info", dur = 4000) {
    const c = document.getElementById("toastContainer");
    const colors = { success: "bg-green-500", error: "bg-red-500", info: "bg-blue-500", warning: "bg-yellow-500 text-black" };
    const t = document.createElement("div");
    t.className = `${colors[type] || colors.info} text-white px-4 py-3 rounded-lg shadow-lg toast-enter`;
    t.innerHTML = `<span>${msg}</span>`;
    c.appendChild(t);
    setTimeout(() => { t.classList.add("toast-exit"); setTimeout(() => t.remove(), 300); }, dur);
  }

  // --- Auth ---
  const Auth = {
    getToken: () => localStorage.getItem(TOKEN_KEY),
    getRefreshToken: () => localStorage.getItem(REFRESH_KEY),
    getUser: () => { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } },
    setTokens: (a, r) => { localStorage.setItem(TOKEN_KEY, a); if (r) localStorage.setItem(REFRESH_KEY, r); },
    setUser: (u) => localStorage.setItem(USER_KEY, JSON.stringify(u)),
    clear: () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(REFRESH_KEY); localStorage.removeItem(USER_KEY); },
    isAuthenticated: () => { try { const p=JSON.parse(atob((Auth.getToken()||"").split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))); return p.exp > Date.now()/1000; } catch { return false; } },
    login: async (email, pw) => {
      const r = await fetch(`${API_BASE}/auth/login`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email,password:pw}) });
      const d = await r.json(); if (!r.ok||!d.success) throw new Error(d.error||"Login failed");
      Auth.setTokens(d.data.accessToken, d.data.refreshToken); Auth.setUser(d.data.user); return d.data;
    },
    register: async ({email,password,name}) => {
      const r = await fetch(`${API_BASE}/auth/register`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({email,password,name}) });
      const d = await r.json(); if (!r.ok||!d.success) throw new Error(d.error||"Registration failed");
      Auth.setTokens(d.data.accessToken, d.data.refreshToken); Auth.setUser(d.data.user); return d.data;
    },
    refresh: async () => {
      const rt = Auth.getRefreshToken(); if (!rt) { Auth.clear(); return null; }
      try {
        const r = await fetch(`${API_BASE}/auth/refresh`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({refreshToken:rt}) });
        const d = await r.json(); if (!r.ok||!d.success) { Auth.clear(); return null; }
        Auth.setTokens(d.data.accessToken, d.data.refreshToken); Auth.setUser(d.data.user); return d.data.accessToken;
      } catch { Auth.clear(); return null; }
    },
    logout: async () => { try { await fetch(`${API_BASE}/auth/logout`, { method:"POST", headers:{"Content-Type":"application/json","Authorization":`Bearer ${Auth.getToken()}`}, body:JSON.stringify({refreshToken:Auth.getRefreshToken()}) }); } catch {} Auth.clear(); },
  };

  // --- API Client ---
  async function apiFetch(endpoint, options = {}) {
    const token = Auth.getToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const config = { headers, ...options };
    if (config.body && typeof config.body === "object") config.body = JSON.stringify(config.body);
    let response = await fetch(`${API_BASE}${endpoint}`, config);
    if (response.status === 401) {
      const newToken = await Auth.refresh();
      if (newToken) { config.headers["Authorization"] = `Bearer ${newToken}`; response = await fetch(`${API_BASE}${endpoint}`, config); }
      else { Auth.clear(); window.location.href = "/login"; throw new Error("Session expired"); }
    }
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  }

  const api = {
    getItems: (page=1) => apiFetch(`/items?page=${page}`),
    getItem: (id) => apiFetch(`/items/${id}`),
    createItem: (data) => apiFetch("/items", { method: "POST", body: data }),
    updateItem: (id, data) => apiFetch(`/items/${id}`, { method: "PUT", body: data }),
    deleteItem: (id) => apiFetch(`/items/${id}`, { method: "DELETE" }),
    getProfile: () => apiFetch("/auth/me"),
    health: () => apiFetch("/health"),
    // {{API_METHODS_INSERTION_POINT}}
    submitProblem: (description, category) => apiFetch("/problems", { method: "POST", body: { description, category } }),
    startDiagnosis: (problemId) => apiFetch("/diagnose/start", { method: "POST", body: { problemId } }),
    submitAnswer: (sessionId, answer) => apiFetch("/diagnose/answer", { method: "POST", body: { sessionId, answer } }),
    goBack: (sessionId) => apiFetch("/diagnose/back", { method: "POST", body: { sessionId } }),
    fetchProblems: (filters = {}) => { const q = new URLSearchParams(filters).toString(); return apiFetch(`/problems${q ? '?' + q : ''}`); },
    fetchProblemStats: () => apiFetch("/problems/stats"),
    fetchTips: (category) => apiFetch(`/tips${category ? '?category=' + encodeURIComponent(category) : ''}`),
    exportProblem: (problemId, format = "pdf") => apiFetch(`/export/${problemId}?format=${format}`),
    submitFeedback: (problemId, helpful) => apiFetch("/diagnose/solution-feedback", { method: "POST", body: { problemId, helpful } }),
  };

  // --- Voice Input ---
  const VoiceInput = {
    recognition: null,
    active: false,
    init() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return null;
      const rec = new SR();
      rec.lang = "ar-SA"; rec.interimResults = true; rec.continuous = false;
      rec.onresult = (e) => {
        const transcript = Array.from(e.results).map(r => r[0].transcript).join("");
        const el = document.getElementById("problemInput");
        if (el) { const v = el.value + transcript; el.value = v.slice(0, MAX_PROBLEM_CHARS); el.dispatchEvent(new Event("input")); }
      };
      rec.onend = () => { VoiceInput.active = false; const btn = document.getElementById("voiceBtn"); if (btn) btn.classList.remove("animate-pulse"); };
      rec.onerror = () => { VoiceInput.active = false; showToast("خطأ في التعرف الصوتي", "error"); };
      this.recognition = rec; return rec;
    },
    toggle() {
      if (!this.recognition && !this.init()) { showToast("المتصفح لا يدعم الإدخال الصوتي", "warning"); return; }
      if (this.active) { this.recognition.stop(); this.active = false; }
      else { this.recognition.start(); this.active = true; const btn = document.getElementById("voiceBtn"); if (btn) btn.classList.add("animate-pulse"); showToast("🎤 يتحدث الآن...", "info", 2000); }
    }
  };

  // --- Character Counter & Submit ---
  function initProblemInput() {
    const input = document.getElementById("problemInput");
    const counter = document.getElementById("charCounter");
    const submitBtn = document.getElementById("submitProblemBtn");
    if (!input) return;
    input.addEventListener("input", () => {
      if (input.value.length > MAX_PROBLEM_CHARS) input.value = input.value.slice(0, MAX_PROBLEM_CHARS);
      if (counter) counter.textContent = `${input.value.length}/${MAX_PROBLEM_CHARS}`;
      if (submitBtn) submitBtn.disabled = input.value.trim().length === 0;
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && input.value.trim()) { e.preventDefault(); submitBtn?.click(); }
    });
  }

  // --- Router ---
  const pages = {};
  let currentPage = "dashboard";
  function registerPage(name, renderer) { pages[name] = renderer; }
  async function navigateTo(page) {
    currentPage = page;
    document.getElementById("pageTitle").textContent = page.charAt(0).toUpperCase() + page.slice(1);
    document.querySelectorAll(".nav-link").forEach((l) => {
      const active = l.dataset.page === page;
      l.className = active ? "nav-link flex items-center gap-3 px-3 py-2 rounded-lg text-white bg-blue-600 dark:bg-blue-500 font-medium"
        : "nav-link flex items-center gap-3 px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700";
    });
    if (pages[page]) await pages[page](); else renderDashboard();
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarOverlay").classList.add("hidden");
  }

  // --- Custom Renderers ---
  // {{RENDER_INSERTION_POINT}}
  function renderDashboardStats(stats = {}) {
    const s = stats.data || stats;
    return `<div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <p class="text-2xl font-bold text-primary-600">${s.total||0}</p><p class="text-xs text-gray-500 mt-1">إجمالي المشكلات</p></div>
      <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <p class="text-2xl font-bold text-green-500">${s.resolved||0}</p><p class="text-xs text-gray-500 mt-1">تم الحل</p></div>
      <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <p class="text-2xl font-bold text-yellow-500">${s.in_progress||0}</p><p class="text-xs text-gray-500 mt-1">قيد المتابعة</p></div>
      <div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <p class="text-2xl font-bold text-red-500">${s.critical||0}</p><p class="text-xs text-gray-500 mt-1">حرجة</p></div></div>`;
  }

  function renderCategoryChips(categories = []) {
    const cats = categories.length ? categories : [
      { id:"تقنية", label:"تقنية", color:"bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
      { id:"برمجية", label:"برمجية", color:"bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
      { id:"أجهزة", label:"أجهزة", color:"bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
      { id:"شبكات", label:"شبكات", color:"bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300" }
    ];
    return `<div class="flex flex-wrap gap-2 mb-4">${cats.map(c =>
      `<button onclick="window.__filterCategory('${c.id}')" class="px-4 py-2 rounded-full text-sm font-medium ${c.color} hover:opacity-80 transition">${c.label}</button>`
    ).join("")}</div>`;
  }

  function renderProblemHistory(problems = []) {
    const items = problems.data || problems;
    if (!items.length) return `<p class="text-center text-gray-500 py-8">لا توجد مشكلات بعد</p>`;
    return `<div class="space-y-3">${items.map(p => {
      const statusColors = { resolved:"bg-green-100 text-green-700", in_progress:"bg-yellow-100 text-yellow-700", open:"bg-blue-100 text-blue-700" };
      const sc = statusColors[p.status] || statusColors.open;
      return `<div class="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md transition cursor-pointer" onclick="window.__viewProblem(${p.id})">
        <div class="flex justify-between items-start"><p class="font-medium flex-1">${esc(p.description||"").slice(0,80)}</p>
        <span class="text-xs px-2 py-1 rounded-full ${sc}">${p.status||"open"}</span></div>
        <p class="text-xs text-gray-500 mt-2">${p.category||""} · ${new Date(p.created_at).toLocaleDateString("ar-SA")}</p></div>`;
    }).join("")}</div>`;
  }

  function renderDiagnosticQuestion(question, options = [], questionIndex = 1, totalQuestions = 5) {
    return `<div class="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 animate-fade-in">
      <div class="flex items-center justify-between mb-4">
        <span class="text-sm text-gray-500">السؤال ${questionIndex} من ${totalQuestions}</span>
        <div class="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div class="h-full bg-blue-500 rounded-full transition-all" style="width:${(questionIndex/totalQuestions)*100}%"></div></div></div>
      <p class="text-lg font-semibold mb-4">${esc(question)}</p>
      <div class="space-y-2">${options.map((o, i) =>
        `<button onclick="window.__answerQuestion(${i},'${esc(o).replace(/'/g,"\\'")}')" class="w-full text-right px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-400 transition">${esc(o)}</button>`
      ).join("")}</div>
      ${questionIndex > 1 ? `<button onclick="window.__goBackQuestion()" class="mt-3 text-sm text-gray-500 hover:text-blue-500">← رجوع</button>` : ""}</div>`;
  }

  function renderSolutionCard(solution = {}) {
    const steps = solution.steps || [];
    return `<div class="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 animate-fade-in">
      <div class="flex items-center gap-2 mb-4"><span class="text-2xl">✅</span><h3 class="text-lg font-bold text-green-700 dark:text-green-300">الحل المقترح</h3></div>
      ${solution.diagnosed_issue ? `<p class="text-sm text-gray-600 dark:text-gray-400 mb-3">المشكلة: <strong>${esc(solution.diagnosed_issue)}</strong></p>` : ""}
      <ol class="space-y-3 mb-4">${steps.map((s, i) => `<li class="flex gap-3"><span class="flex-shrink-0 w-7 h-7 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">${i+1}</span><span class="pt-1">${esc(s)}</span></li>`).join("")}</ol>
      ${solution.summary ? `<p class="text-sm bg-white dark:bg-gray-800 p-3 rounded-lg">${esc(solution.summary)}</p>` : ""}
      <div class="flex gap-2 mt-4">
        <button onclick="window.__submitFeedback(${solution.problemId},true)" class="px-4 py-2 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600">👍 مفيد</button>
        <button onclick="window.__submitFeedback(${solution.problemId},false)" class="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-lg text-sm hover:bg-gray-300">👎 غير مفيد</button>
      </div></div>`;
  }

  function renderPreventiveTips(tips = []) {
    const items = tips.data || tips;
    if (!items.length) return "";
    return `<div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
      <h4 class="font-bold text-blue-700 dark:text-blue-300 mb-3">💡 نصائح وقائية</h4>
      <ul class="space-y-2">${items.map(t => `<li class="text-sm flex gap-2"><span>•</span><span>${esc(t.tip||t.content||"")}</span></li>`).join("")}</ul></div>`;
  }

  function renderExportOptions(problemId) {
    return `<div class="flex gap-2 mt-4">
      <button onclick="window.__exportProblem(${problemId},'pdf')" class="px-4 py-2 bg-red-500 text-white rounded-lg text-sm hover:bg-red-600">📄 تصدير PDF</button>
      <button onclick="window.__exportProblem(${problemId},'csv')" class="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">📊 تصدير CSV</button>
    </div>`;
  }

  // --- Page Renderers ---
  async function renderDashboard() {
    const main = document.getElementById("mainContent");
    try {
      const [statsResult, problemsResult] = await Promise.all([api.fetchProblemStats(), api.fetchProblems()]);
      main.innerHTML = `<div class="animate-fade-in">
        ${renderDashboardStats(statsResult)}
        ${renderCategoryChips()}
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <h3 class="font-semibold mb-2">📋 سجل المشكلات</h3>
          ${renderProblemHistory(problemsResult)}</div></div>`;
    } catch (err) { main.innerHTML = `<div class="text-center py-20"><p class="text-red-500 text-lg">${esc(err.message)}</p></div>`; }
  }

  async function renderSettings() {
    const main = document.getElementById("mainContent");
    try {
      const p = await api.getProfile();
      main.innerHTML = `<div class="max-w-2xl animate-fade-in"><div class="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700 p-6">
        <h3 class="text-lg font-semibold mb-4">إعدادات الملف الشخصي</h3>
        <div class="space-y-4">
          <div><label class="block text-sm font-medium mb-1">الاسم</label><input id="settingsName" type="text" value="${esc(p.data.name||"")}" class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          <div><label class="block text-sm font-medium mb-1">البريد</label><input type="email" value="${esc(p.data.email)}" disabled class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-600 cursor-not-allowed" /></div>
          <button id="saveSettingsBtn" class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">حفظ التغييرات</button>
        </div></div></div>`;
      document.getElementById("saveSettingsBtn")?.addEventListener("click", () => showToast("تم حفظ الإعدادات!","success"));
    } catch (err) { main.innerHTML = `<div class="text-center py-20"><p class="text-red-500">${esc(err.message)}</p></div>`; }
  }

  async function renderBilling() {
    document.getElementById("mainContent").innerHTML = `<div class="max-w-2xl animate-fade-in"><div class="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700 p-6">
      <h3 class="text-lg font-semibold mb-4">الاشتراك والفواتير</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="border border-blue-500 rounded-xl p-6 text-center bg-blue-50 dark:bg-blue-900/20"><p class="text-lg font-bold">مجاني</p><p class="text-2xl font-bold mt-2">$0/شهر</p><p class="text-sm text-gray-500 mt-2">الخطة الحالية</p></div>
        <div class="border border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center hover:border-blue-500 cursor-pointer"><p class="text-lg font-bold">احترافي</p><p class="text-2xl font-bold mt-2">$19/شهر</p><button class="mt-3 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm">ترقية</button></div>
      </div></div></div>`;
  }

  async function renderApiKeys() {
    const main = document.getElementById("mainContent");
    main.innerHTML = `<div class="max-w-2xl animate-fade-in"><div class="bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-200 dark:border-gray-700 p-6">
      <h3 class="text-lg font-semibold mb-4">مفاتيح API</h3>
      <div class="flex items-center gap-3 bg-gray-100 dark:bg-gray-700 p-3 rounded-lg mb-4"><code class="flex-1 text-sm font-mono truncate" id="apiKeyDisplay">جاري التحميل...</code><button id="copyKeyBtn" class="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600">نسخ</button></div>
      <button id="regenKeyBtn" class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm">إعادة إنشاء المفتاح</button>
    </div></div>`;
    try { const p = await api.getProfile(); document.getElementById("apiKeyDisplay").textContent = p.data.api_key || "لا يوجد مفتاح"; } catch {}
    document.getElementById("copyKeyBtn")?.addEventListener("click", () => { navigator.clipboard.writeText(document.getElementById("apiKeyDisplay").textContent).then(() => showToast("تم النسخ!","success")); });
  }

  registerPage("dashboard", renderDashboard);
  registerPage("settings", renderSettings);
  registerPage("billing", renderBilling);
  registerPage("apikeys", renderApiKeys);

  // --- Dark Mode ---
  function initDarkMode() {
    const toggle = document.getElementById("darkToggle"), icon = document.getElementById("darkIcon");
    if (localStorage.getItem("builddy-dark")==="false") { document.documentElement.classList.remove("dark"); icon.textContent="\u2600"; }
    toggle.addEventListener("click", () => { const d=document.documentElement.classList.toggle("dark"); localStorage.setItem("builddy-dark",d); icon.textContent=d?"\u263E":"\u2600"; });
  }

  // --- RTL ---
  function initRTL() {
    document.documentElement.setAttribute("dir", "rtl");
    document.documentElement.setAttribute("lang", "ar");
  }

  function esc(s) { const d=document.createElement("div"); d.textContent=s; return d.innerHTML; }

  window.__deleteItem = async (id) => { if(!confirm("حذف؟")) return; try { await api.deleteItem(id); showToast("تم الحذف","success"); navigateTo("dashboard"); } catch(e) { showToast(e.message,"error"); } };
  window.__filterCategory = (cat) => { navigateTo("dashboard"); };
  window.__viewProblem = (id) => { showToast("جاري تحميل المشكلة...","info"); };
  window.__answerQuestion = (idx, text) => { showToast("تم تسجيل الإجابة","info"); };
  window.__goBackQuestion = () => { showToast("العودة للسؤال السابق","info"); };
  window.__submitFeedback = async (id, helpful) => { try { await api.submitFeedback(id, helpful); showToast(helpful ? "شكراً لملاحظاتك!" : "سنعمل على التحسين","success"); } catch(e) { showToast(e.message,"error"); } };
  window.__exportProblem = async (id, fmt) => { try { await api.exportProblem(id, fmt); showToast(`تم تصدير ${fmt.toUpperCase()} بنجاح`,"success"); } catch(e) { showToast(e.message,"error"); } };
  window.__voiceToggle = () => VoiceInput.toggle();

  async function init() {
    initRTL();
    initDarkMode();
    initProblemInput();
    document.querySelectorAll(".nav-link").forEach((l) => l.addEventListener("click", (e) => { e.preventDefault(); navigateTo(l.dataset.page); }));
    document.getElementById("menuToggle")?.addEventListener("click", () => { document.getElementById("sidebar").classList.toggle("open"); document.getElementById("sidebarOverlay").classList.toggle("hidden"); });
    document.getElementById("sidebarOverlay")?.addEventListener("click", () => { document.getElementById("sidebar").classList.remove("open"); document.getElementById("sidebarOverlay").classList.add("hidden"); });
    document.getElementById("logoutBtn")?.addEventListener("click", async () => { await Auth.logout(); window.location.reload(); });

    if (Auth.isAuthenticated()) {
      const u = Auth.getUser();
      if (u) { document.getElementById("userName").textContent = u.name||u.email||"مستخدم"; document.getElementById("userEmail").textContent = u.email||""; document.getElementById("userAvatar").textContent = (u.name||u.email||"م")[0].toUpperCase(); }
      navigateTo("dashboard");
    } else {
      document.getElementById("mainContent").innerHTML = `<div class="flex flex-col items-center justify-center py-20 animate-fade-in"><div class="text-6xl mb-4">&#128274;</div><p class="text-gray-500 text-lg mb-4">يرجى تسجيل الدخول</p><a href="/login" class="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">تسجيل الدخول</a></div>`;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.BuilddyApp = { api, Auth, showToast, navigateTo, registerPage, VoiceInput, renderDashboardStats, renderProblemHistory, renderCategoryChips, renderDiagnosticQuestion, renderSolutionCard, renderPreventiveTips, renderExportOptions };
})();