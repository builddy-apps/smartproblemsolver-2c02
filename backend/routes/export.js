<!DOCTYPE html>
<html lang="ar" dir="rtl" class="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>تصدير التقارير - مُساعد</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
<script>tailwind.config={darkMode:'class',theme:{extend:{fontFamily:{sans:['IBM Plex Sans Arabic','sans-serif']},colors:{primary:{50:'#eef4ff',500:'#336ffd',600:'#1b52f5',700:'#1440e1',950:'#0c1a4a'},accent:{400:'#38b2a3',500:'#1a9590',600:'#0e7778'},surface:{light:'#ffffff',dark:'#162032'},surfaceAlt:{light:'#f1f5f9',dark:'#1a2740'},border:{light:'#e2e8f0',dark:'#2a3a52'}}}}}</script>
<style>:root{--bg:#0c1222;--surface:#162032;--text:#f1f5f9;--muted:#8899b0}.light-mode{--bg:#f8fafc;--surface:#ffffff;--text:#0f172a;--muted:#64748b}body{background:var(--bg);color:var(--text);transition:background .3s,color .3s}.card{background:var(--surface);border:1px solid rgba(42,58,82,.5);transition:transform .2s,box-shadow .2s}.card:hover{transform:translateY(-2px);box-shadow:0 8px 30px rgba(27,82,245,.15)}.btn-export{position:relative;overflow:hidden}.btn-export::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.1) 50%,transparent 70%);transform:translateX(-100%);transition:transform .5s}.btn-export:hover::after{transform:translateX(100%)}@keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}.fade-up{animation:fadeUp .5s ease forwards}.fade-up-d1{animation-delay:.1s;opacity:0}.fade-up-d2{animation-delay:.2s;opacity:0}.fade-up-d3{animation-delay:.3s;opacity:0}.toast{position:fixed;bottom:2rem;left:50%;transform:translateX(-50%) translateY(100px);opacity:0;transition:all .4s ease;z-index:999}.toast.show{transform:translateX(-50%) translateY(0);opacity:1}</style>
</head>
<body class="font-sans min-h-screen">
<!-- Header -->
<header class="sticky top-0 z-50 backdrop-blur-xl border-b border-border-dark" style="background:rgba(12,18,34,.85)">
<div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
<a href="index.html" class="flex items-center gap-2 group"><div class="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center text-white font-bold text-sm">م</div><span class="text-lg font-bold text-white group-hover:text-primary-400 transition-colors">مُساعد</span></a>
<nav class="flex items-center gap-3">
<button id="themeToggle" class="w-9 h-9 rounded-lg border border-border-dark flex items-center justify-center text-gray-400 hover:text-white hover:border-primary-500 transition-all"><i class="fas fa-moon text-sm"></i></button>
<a href="index.html" class="text-sm text-gray-400 hover:text-primary-400 transition-colors flex items-center gap-1"><i class="fas fa-arrow-right text-xs"></i>الرئيسية</a>
</nav>
</div>
</header>

<main class="max-w-5xl mx-auto px-4 py-10">
<!-- Page Title -->
<div class="text-center mb-12 fade-up">
<div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-600/10 border border-primary-600/20 text-primary-400 text-sm mb-4"><i class="fas fa-file-export"></i><span>تصدير التقارير</span></div>
<h1 class="text-3xl md:text-4xl font-bold mb-3" style="color:var(--text)">صدّر تقارير المشكلات</h1>
<p class="text-base max-w-lg mx-auto" style="color:var(--muted)">اختر المشكلة ونوع التصدير — PDF منسق أو CSV للبيانات الخام</p>
</div>

<!-- Problem Selector -->
<div class="mb-8 fade-up fade-up-d1">
<label class="block text-sm font-medium mb-2" style="color:var(--muted)"><i class="fas fa-search ml-1"></i>اختر المشكلة</label>
<div class="relative">
<select id="problemSelect" class="w-full px-4 py-3.5 rounded-xl border border-border-dark bg-surface-dark text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all appearance-none text-base cursor-pointer" style="color:var(--text);background:var(--surface)">
<option value="">— اختر مشكلة من السجل —</option>
</select>
<i class="fas fa-chevron-down absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"></i>
</div>
</div>

<!-- Export Cards -->
<div class="grid md:grid-cols-3 gap-5 mb-10">
<!-- PDF Card -->
<div class="card rounded-2xl p-6 fade-up fade-up-d1">
<div class="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mb-4"><i class="fas fa-file-pdf text-2xl text-red-400"></i></div>
<h3 class="text-lg font-bold mb-2" style="color:var(--text)">تقرير PDF</h3>
<p class="text-sm mb-5 leading-relaxed" style="color:var(--muted)">تقرير منسق بالعربية يتضمن وصف المشكلة، أسئلة التشخيص، خطوات الحل والنصائح الوقائية</p>
<button onclick="exportFile('pdf')" class="btn-export w-full py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 font-medium text-sm hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"><i class="fas fa-download"></i>تصدير PDF</button>
</div>
<!-- CSV Card -->
<div class="card rounded-2xl p-6 fade-up fade-up-d2">
<div class="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-4"><i class="fas fa-file-csv text-2xl text-emerald-400"></i></div>
<h3 class="text-lg font-bold mb-2" style="color:var(--text)">بيانات CSV</h3>
<p class="text-sm mb-5 leading-relaxed" style="color:var(--muted)">بيانات جلسة التشخيص الخام بتنسيق CSV — مثالي للتحليل والإدماج مع أدوات أخرى</p>
<button onclick="exportFile('csv')" class="btn-export w-full py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-medium text-sm hover:bg-emerald-500/20 transition-all flex items-center justify-center gap-2"><i class="fas fa-download"></i>تصدير CSV</button>
</div>
<!-- All CSV Card -->
<div class="card rounded-2xl p-6 fade-up fade-up-d3">
<div class="w-14 h-14 rounded-2xl bg-primary-600/10 flex items-center justify-center mb-4"><i class="fas fa-file-arrow-down text-2xl text-primary-400"></i></div>
<h3 class="text-lg font-bold mb-2" style="color:var(--text)">كل المشكلات CSV</h3>
<p class="text-sm mb-5 leading-relaxed" style="color:var(--muted)">تصدير جميع مشكلاتك المحفوظة في ملف CSV واحد مع التصنيف والحالة والتواريخ</p>
<button onclick="exportAll()" class="btn-export w-full py-3 rounded-xl bg-primary-600/10 border border-primary-600/20 text-primary-400 font-medium text-sm hover:bg-primary-600/20 transition-all flex items-center justify-center gap-2"><i class="fas fa-download"></i>تصدير الكل</button>
</div>
</div>

<!-- Recent Exports -->
<div class="card rounded-2xl p-6 fade-up fade-up-d3">
<h3 class="text-base font-bold mb-4 flex items-center gap-2" style="color:var(--text)"><i class="fas fa-clock-rotate-left text-accent-400"></i>عمليات التصدير الأخيرة</h3>
<div id="exportLog" class="space-y-2">
<div class="text-sm text-center py-6" style="color:var(--muted)">لا توجد عمليات تصدير حديثة</div>
</div>
</div>
</main>

<!-- Toast -->
<div id="toast" class="toast px-5 py-3 rounded-xl text-sm font-medium shadow-2xl border" style="background:var(--surface);border-color:rgba(42,58,82,.5)">
<span id="toastMsg"></span>
</div>

<script>
const API=window.location.origin;
let problems=[];
const sel=document.getElementById('problemSelect');
const logEl=document.getElementById('exportLog');
const exports=[];

async function loadProblems(){
  try{
    const r=await fetch(`${API}/api/problems`,{headers:{'Authorization':'Bearer '+localStorage.getItem('token')}});
    if(!r.ok)throw new Error();
    problems=await r.json();
    sel.innerHTML='<option value="">— اختر مشكلة من السجل —</option>'+problems.map(p=>`<option value="${p.id}">${p.title||p.description?.slice(0,60)||'مشكلة #'+p.id}</option>`).join('');
  }catch{sel.innerHTML='<option value="">لا توجد مشكلات محفوظة</option>';}
}

function showToast(msg,ok=true){
  const t=document.getElementById('toast');
  document.getElementById('toastMsg').textContent=msg;
  t.style.borderColor=ok?'#22c55e':'#ef4444';
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),3000);
}

function addLog(type,name){
  const d=new Date();
  const ts=d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'});
  exports.unshift({type,name,ts});
  renderLog();
}

function renderLog(){
  logEl.innerHTML=exports.slice(0,8).map(e=>{
    const icon=e.type==='pdf'?'fa-file-pdf text-red-400':'fa-file-csv text-emerald-400';
    return`<div class="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-white/5 transition-colors"><div class="flex items-center gap-3"><i class="fas ${icon}"></i><span class="text-sm" style="color:var(--text)">${e.name}</span></div><span class="text-xs" style="color:var(--muted)">${e.ts}</span></div>`;
  }).join('')||'<div class="text-sm text-center py-6" style="color:var(--muted)">لا توجد عمليات تصدير حديثة</div>';
}

async function exportFile(type){
  const id=sel.value;
  if(!id){showToast('يرجى اختيار مشكلة أولاً',false);return;}
  try{
    const r=await fetch(`${API}/api/export/${id}/${type}`,{headers:{'Authorization':'Bearer '+localStorage.getItem('token')}});
    if(!r.ok)throw new Error();
    const blob=await r.blob();
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=`problem-${id}.${type}`;a.click();
    URL.revokeObjectURL(url);
    const name=sel.options[sel.selectedIndex].text;
    addLog(type,name);
    showToast('تم التصدير بنجاح ✓');
  }catch{showToast('فشل التصدير — حاول مجدداً',false);}
}

async function exportAll(){
  try{
    const r=await fetch(`${API}/api/export/all`,{headers:{'Authorization':'Bearer '+localStorage.getItem('token')}});
    if(!r.ok)throw new Error();
    const blob=await r.blob();
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='all-problems.csv';a.click();
    URL.revokeObjectURL(url);
    addLog('csv','كل المشكلات');
    showToast('تم تصدير جميع المشكلات ✓');
  }catch{showToast('فشل التصدير — حاول مجدداً',false);}
}

// Theme toggle
const toggle=document.getElementById('themeToggle');
toggle.onclick=()=>{
  document.documentElement.classList.toggle('dark');
  const dark=document.documentElement.classList.contains('dark');
  document.body.classList.toggle('light-mode',!dark);
  toggle.innerHTML=dark?'<i class="fas fa-moon text-sm"></i>':'<i class="fas fa-sun text-sm"></i>';
};

// Auth check
if(!localStorage.getItem('token')){window.location.href='index.html';}
else{loadProblems();}
</script>
</body>
</html>