<!DOCTYPE html>
<html lang="ar" dir="rtl" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>النصائح الوقائية | مُساعد</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
  <script>tailwind.config={darkMode:'class',theme:{extend:{fontFamily:{sans:['IBM Plex Sans Arabic','sans-serif']},colors:{primary:{50:'#eef4ff',500:'#336ffd',600:'#1b52f5',700:'#1440e1',900:'#19308f',950:'#0c1a4a'},accent:{400:'#38b2a3',500:'#1a9590',600:'#0e7778'},surface:{light:'#ffffff',dark:'#162032'},surface_alt:{light:'#f1f5f9',dark:'#1a2740'}}}}}</script>
  <style>::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#2a3a52;border-radius:3px}body{background:#0c1222}.tip-card{transition:transform .2s,box-shadow .2s}.tip-card:hover{transform:translateY(-2px);box-shadow:0 8px 25px rgba(0,0,0,.3)}.fade-in{animation:fadeIn .4s ease}@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}</style>
</head>
<body class="bg-[#0c1222] text-[#f1f5f9] font-sans min-h-screen">
  <nav class="sticky top-0 z-50 bg-[#162032]/90 backdrop-blur-lg border-b border-[#2a3a52]">
    <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
      <a href="/index.html" class="flex items-center gap-2 text-lg font-bold text-primary-500 hover:text-primary-400 transition"><i class="fas fa-arrow-right text-sm"></i><span>مُساعد</span></a>
      <h1 class="text-base font-semibold text-[#a3b3c8]">النصائح الوقائية</h1>
      <div id="userInfo" class="flex items-center gap-2"><span class="w-8 h-8 rounded-full bg-accent-600 flex items-center justify-center text-xs font-bold text-white"><i class="fas fa-user"></i></span></div>
    </div>
  </nav>

  <main class="max-w-6xl mx-auto px-4 py-8">
    <header class="mb-8 fade-in">
      <h2 class="text-2xl font-bold mb-2">نصائح وقائية لحماية أجهزتك</h2>
      <p class="text-[#8899b0] text-sm">تصفح النصائح حسب التصنيف لتجنب المشكلات التقنية قبل حدوثها</p>
    </header>

    <div class="flex flex-wrap gap-2 mb-6 fade-in" id="catFilters">
      <button onclick="filterCat('all')" data-cat="all" class="cat-btn active px-4 py-2 rounded-full text-sm font-medium bg-primary-600 text-white transition">الكل</button>
      <button onclick="filterCat('تقنية')" data-cat="تقنية" class="cat-btn px-4 py-2 rounded-full text-sm font-medium bg-[#1a2740] text-[#a3b3c8] hover:bg-[#2a3a52] transition"><i class="fas fa-laptop ml-1"></i>تقنية</button>
      <button onclick="filterCat('برمجية')" data-cat="برمجية" class="cat-btn px-4 py-2 rounded-full text-sm font-medium bg-[#1a2740] text-[#a3b3c8] hover:bg-[#2a3a52] transition"><i class="fas fa-code ml-1"></i>برمجية</button>
      <button onclick="filterCat('أجهزة')" data-cat="أجهزة" class="cat-btn px-4 py-2 rounded-full text-sm font-medium bg-[#1a2740] text-[#a3b3c8] hover:bg-[#2a3a52] transition"><i class="fas fa-memory ml-1"></i>أجهزة</button>
      <button onclick="filterCat('شبكات')" data-cat="شبكات" class="cat-btn px-4 py-2 rounded-full text-sm font-medium bg-[#1a2740] text-[#a3b3c8] hover:bg-[#2a3a52] transition"><i class="fas fa-wifi ml-1"></i>شبكات</button>
    </div>

    <div id="adminBar" class="hidden mb-6 fade-in">
      <button onclick="toggleForm()" id="addBtn" class="px-5 py-2.5 bg-accent-600 hover:bg-accent-500 text-white rounded-lg text-sm font-semibold transition flex items-center gap-2"><i class="fas fa-plus"></i>إضافة نصيحة جديدة</button>
    </div>

    <div id="addForm" class="hidden mb-8 bg-[#162032] border border-[#2a3a52] rounded-xl p-6 fade-in">
      <h3 class="text-lg font-bold mb-4">نصيحة وقائية جديدة</h3>
      <div class="grid md:grid-cols-2 gap-4 mb-4">
        <div><label class="block text-sm text-[#8899b0] mb-1">التصنيف</label><select id="fCat" class="w-full bg-[#1a2740] border border-[#2a3a52] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500"><option>تقنية</option><option>برمجية</option><option>أجهزة</option><option>شبكات</option></select></div>
        <div><label class="block text-sm text-[#8899b0] mb-1">العنوان</label><input id="fTitle" maxlength="120" placeholder="عنوان النصيحة" class="w-full bg-[#1a2740] border border-[#2a3a52] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500"></div>
      </div>
      <label class="block text-sm text-[#8899b0] mb-1">المحتوى</label>
      <textarea id="fBody" rows="3" maxlength="500" placeholder="اكتب النصيحة هنا..." class="w-full bg-[#1a2740] border border-[#2a3a52] rounded-lg px-3 py-2.5 text-sm mb-4 focus:outline-none focus:border-primary-500 resize-none"></textarea>
      <div class="flex gap-3">
        <button onclick="submitTip()" class="px-6 py-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-sm font-semibold transition">حفظ</button>
        <button onclick="toggleForm()" class="px-5 py-2.5 bg-[#1a2740] hover:bg-[#2a3a52] text-[#a3b3c8] rounded-lg text-sm transition">إلغاء</button>
      </div>
    </div>

    <div id="tipsGrid" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
    <div id="emptyState" class="hidden text-center py-16 fade-in">
      <i class="fas fa-lightbulb text-4xl text-[#2a3a52] mb-4"></i>
      <p class="text-[#5a6d87]">لا توجد نصائح في هذا التصنيف بعد</p>
    </div>
    <div id="loading" class="text-center py-16"><i class="fas fa-spinner fa-spin text-2xl text-primary-500"></i></div>
  </main>

  <div id="toast" class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-accent-600 text-white px-5 py-3 rounded-lg text-sm font-medium shadow-xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none z-50"></div>

  <script>
    let allTips=[], currentCat='all', isAdmin=false;
    const catIcons={تقنية:'fa-laptop',برمجية:'fa-code',أجهزة:'fa-memory',شبكات:'fa-wifi'};
    const catColors={تقنية:'bg-[#eef4ff]/10 text-[#5996ff]',برمجية:'bg-[#f0fdf4]/10 text-[#22c55e]',أجهزة:'bg-[#fef3c7]/10 text-[#f59e0b]',شبكات:'bg-[#eef2ff]/10 text-[#8b5cf6]'};

    function toast(msg,type='success'){
      const t=document.getElementById('toast');
      t.textContent=msg;t.className=`fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-lg text-sm font-medium shadow-xl transition-all duration-300 z-50 ${type==='error'?'bg-red-600':'bg-accent-600'} text-white`;
      t.classList.remove('opacity-0','translate-y-4','pointer-events-none');
      setTimeout(()=>t.classList.add('opacity-0','translate-y-4','pointer-events-none'),3000);
    }

    async function loadTips(){
      document.getElementById('loading').classList.remove('hidden');
      try{
        const r=await fetch('/api/tips');
        if(!r.ok)throw new Error();
        allTips=await r.json();
        renderTips();
      }catch(e){toast('فشل تحميل النصائح','error');}
      document.getElementById('loading').classList.add('hidden');
    }

    function renderTips(){
      const grid=document.getElementById('tipsGrid'),empty=document.getElementById('emptyState');
      const filtered=currentCat==='all'?allTips:allTips.filter(t=>t.category===currentCat);
      if(!filtered.length){grid.innerHTML='';empty.classList.remove('hidden');return;}
      empty.classList.add('hidden');
      grid.innerHTML=filtered.map((t,i)=>`
        <div class="tip-card fade-in bg-[#162032] border border-[#2a3a52] rounded-xl p-5 flex flex-col gap-3" style="animation-delay:${i*60}ms">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${catColors[t.category]||'bg-[#1a2740] text-[#8899b0]'}">
              <i class="fas ${catIcons[t.category]||'fa-tag'} text-[10px]"></i>${t.category}
            </span>
            ${isAdmin?`<button onclick="deleteTip(${t.id})" class="text-[#5a6d87] hover:text-red-400 transition text-xs"><i class="fas fa-trash-alt"></i></button>`:''}
          </div>
          <h4 class="font-bold text-base leading-relaxed">${t.title}</h4>
          <p class="text-[#8899b0] text-sm leading-relaxed flex-1">${t.body}</p>
        </div>`).join('');
    }

    function filterCat(cat){
      currentCat=cat;
      document.querySelectorAll('.cat-btn').forEach(b=>{
        const active=b.dataset.cat===cat;
        b.className=`cat-btn px-4 py-2 rounded-full text-sm font-medium transition ${active?'bg-primary-600 text-white':'bg-[#1a2740] text-[#a3b3c8] hover:bg-[#2a3a52]'}`;
      });
      renderTips();
    }

    function toggleForm(){
      const f=document.getElementById('addForm');
      f.classList.toggle('hidden');
    }

    async function submitTip(){
      const title=document.getElementById('fTitle').value.trim();
      const body=document.getElementById('fBody').value.trim();
      const category=document.getElementById('fCat').value;
      if(!title||!body){toast('يرجى ملء جميع الحقول','error');return;}
      try{
        const r=await fetch('/api/tips',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,body,category})});
        if(!r.ok)throw new Error();
        document.getElementById('fTitle').value='';document.getElementById('fBody').value='';
        toggleForm();toast('تمت إضافة النصيحة بنجاح');loadTips();
      }catch(e){toast('فشل إضافة النصيحة','error');}
    }

    async function deleteTip(id){
      if(!confirm('هل تريد حذف هذه النصيحة؟'))return;
      try{
        const r=await fetch(`/api/tips/${id}`,{method:'DELETE'});
        if(!r.ok)throw new Error();
        toast('تم حذف النصيحة');loadTips();
      }catch(e){toast('فشل حذف النصيحة','error');}
    }

    async function checkAuth(){
      try{
        const r=await fetch('/api/auth/me',{credentials:'include'});
        if(r.ok){const u=await r.json();isAdmin=u.role==='admin';if(isAdmin)document.getElementById('adminBar').classList.remove('hidden');}
      }catch(e){}
    }

    checkAuth();loadTips();
  </script>
</body>
</html>
```

**ملخص التنفيذ:**

- **الصفحة تعرض النصائح الوقائية** مصنّفة إلى (تقنية، برمجية، أجهزة، شبكات) مع فلتر تفاعلي بالأعلى
- **كل نصيحة تُعرض في بطاقة** تحتوي التصنيف بلون مميز والعنوان والمحتوى مع تأثير hover
- **لوحة الإدارة** تظهر فقط للمستخدمين بصلاحية `admin` وتتضمن نموذج إضافة نصيحة جديدة (عنوان + محتوى + تصنيف)
- **حذف النصائح** متاح للمشرفين عبر أيقونة سلة المحذوفات على كل بطاقة
- **الرسائل الفورية (Toast)** تُظهر حالة العمليات بدلاً من `alert()`
- **التصميم** يتبع نظام الألوان المعتمَد مع دعم RTL الكامل والوضع الداكن