import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';

// Create data directory if it doesn't exist
fs.mkdirSync('data', { recursive: true });

const db = new Database('./data/app.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Check if data already exists
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (userCount.count > 0) {
  console.log('Data already seeded, skipping...');
  db.close();
  process.exit(0);
}

// Helper function to hash passwords
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

// Helper function to generate dates within last 30 days
function randomDate(daysAgo) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString();
}

// Helper function to generate API key
function generateApiKey() {
  return 'mus_' + crypto.randomBytes(24).toString('hex');
}

const insertAll = db.transaction(() => {
  // ============================================
  // USERS
  // ============================================
  const insertUser = db.prepare(`
    INSERT INTO users (email, password, name, role, api_key, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const users = [
    {
      email: 'ahmed@musaeid.app',
      password: hashPassword('password123'),
      name: 'أحمد الخالدي',
      role: 'user',
      api_key: generateApiKey(),
      created_at: randomDate(25),
      updated_at: randomDate(2)
    },
    {
      email: 'sara@techsolutions.sa',
      password: hashPassword('password123'),
      name: 'سارة العتيبي',
      role: 'user',
      api_key: generateApiKey(),
      created_at: randomDate(20),
      updated_at: randomDate(1)
    },
    {
      email: 'omar@devhub.io',
      password: hashPassword('password123'),
      name: 'عمر الشمري',
      role: 'user',
      api_key: generateApiKey(),
      created_at: randomDate(15),
      updated_at: randomDate(3)
    }
  ];

  const insertedUsers = users.map(u => {
    const result = insertUser.run(u.email, u.password, u.name, u.role, u.api_key, u.created_at, u.updated_at);
    return { id: result.lastInsertRowid, ...u };
  });

  // ============================================
  // SUBSCRIPTIONS
  // ============================================
  const insertSubscription = db.prepare(`
    INSERT INTO subscriptions (user_id, plan, status, stripe_id, current_period_start, current_period_end, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertedUsers.forEach((user, index) => {
    const plans = ['free', 'pro', 'free'];
    insertSubscription.run(
      user.id,
      plans[index],
      'active',
      index === 1 ? 'sub_' + crypto.randomBytes(12).toString('hex') : null,
      randomDate(30),
      randomDate(-30),
      randomDate(25),
      randomDate(5)
    );
  });

  // ============================================
  // PROBLEMS
  // ============================================
  const insertProblem = db.prepare(`
    INSERT INTO problems (user_id, description, category, status, diagnosed_issue, severity, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const problemsData = [
    // User 1 - Ahmed's problems
    {
      user_id: 1,
      description: 'الكمبيوتر يبطئ جداً عند فتح عدة تطبيقات معاً. النظام يستغرق وقتاً طويلاً للإقلاع وأحياناً يتوقف عن الاستجابة.',
      category: 'hardware',
      status: 'resolved',
      diagnosed_issue: 'نقص في ذاكرة الوصول العشوائي (RAM) - الجهاز يحتوي على 4 جيجابايت فقط',
      severity: 'high',
      created_at: randomDate(22),
      updated_at: randomDate(18)
    },
    {
      user_id: 1,
      description: 'ظهور شاشة الموت الزرقاء بشكل متكرر عند استخدام برامج التصميم الثقيلة مثل Photoshop و Illustrator',
      category: 'software',
      status: 'resolved',
      diagnosed_issue: 'تعارض في تعريفات كرت الشاشة مع نظام التشغيل',
      severity: 'critical',
      created_at: randomDate(18),
      updated_at: randomDate(14)
    },
    {
      user_id: 1,
      description: 'لا يمكن الاتصال بشبكة الواي فاي في المكتب رغم أن الأجهزة الأخرى تعمل بشكل طبيعي',
      category: 'network',
      status: 'resolved',
      diagnosed_issue: 'مشكلة في محول الشبكة اللاسلكية - يحتاج إعادة تثبيت التعريف',
      severity: 'medium',
      created_at: randomDate(15),
      updated_at: randomDate(13)
    },
    {
      user_id: 1,
      description: 'خطأ في تجميع مشروع React - ظهور رسالة "Module not found" رغم تثبيت جميع الحزم',
      category: 'software',
      status: 'active',
      diagnosed_issue: null,
      severity: 'medium',
      created_at: randomDate(3),
      updated_at: randomDate(1)
    },
    {
      user_id: 1,
      description: 'الطابعة لا تستجيب للأوامر من الكمبيوتر المحمول عبر شبكة Wi-Fi',
      category: 'hardware',
      status: 'active',
      diagnosed_issue: null,
      severity: 'low',
      created_at: randomDate(2),
      updated_at: randomDate(2)
    },

    // User 2 - Sara's problems
    {
      user_id: 2,
      description: 'قاعدة البيانات MySQL ترفض الاتصال مع ظهور خطأ "Access denied for user". كنت أستطيع الدخول أمس بدون مشاكل.',
      category: 'software',
      status: 'resolved',
      diagnosed_issue: 'تم تغيير صلاحيات المستخدم عن طريق الخطأ أثناء تحديث النظام',
      severity: 'high',
      created_at: randomDate(20),
      updated_at: randomDate(19)
    },
    {
      user_id: 2,
      description: 'الشاشة تظهر خطوط أفقية متقطعة خاصة عند تحريك النوافذ بسرعة',
      category: 'hardware',
      status: 'resolved',
      diagnosed_issue: 'كابل الشاشة (HDMI) تالف أو غير مثبت بشكل صحيح',
      severity: 'medium',
      created_at: randomDate(16),
      updated_at: randomDate(15)
    },
    {
      user_id: 2,
      description: 'سرعة الإنترنت بطيئة جداً في غرفة المعيشة بينما تعمل بشكل ممتاز في الصالة',
      category: 'network',
      status: 'resolved',
      diagnosed_issue: 'ضعف إشارة الواي فاي بسبب المسافة والموانع - يحتاج مقوي إشارة (Range Extender)',
      severity: 'low',
      created_at: randomDate(12),
      updated_at: randomDate(10)
    },
    {
      user_id: 2,
      description: 'مشروع Node.js يتوقف فجأة مع ظهور خطأ "heap out of memory" في الإنتاج',
      category: 'software',
      status: 'active',
      diagnosed_issue: null,
      severity: 'critical',
      created_at: randomDate(5),
      updated_at: randomDate(4)
    },
    {
      user_id: 2,
      description: 'الماوس اللاسلكي يتوقف عن العمل كل بضع دقائق ويحتاج لإعادة الاتصال',
      category: 'hardware',
      status: 'active',
      diagnosed_issue: null,
      severity: 'low',
      created_at: randomDate(1),
      updated_at: randomDate(1)
    },

    // User 3 - Omar's problems
    {
      user_id: 3,
      description: 'Docker Desktop لا يعمل بعد تحديث Windows 11. يظهر خطأ "WSL 2 installation is incomplete"',
      category: 'software',
      status: 'resolved',
      diagnosed_issue: 'WSL 2 يحتاج تحديث بعد ترقية النظام - تثبيت حزمة تحديث kernel',
      severity: 'high',
      created_at: randomDate(19),
      updated_at: randomDate(17)
    },
    {
      user_id: 3,
      description: 'السماعة الخارجية لا تعمل مع وجود صوت من السماعات الداخلية فقط',
      category: 'hardware',
      status: 'resolved',
      diagnosed_issue: 'جهاز الصوت الافتراضي معين على السماعات الداخلية - تغيير الإعداد الافتراضي',
      severity: 'low',
      created_at: randomDate(14),
      updated_at: randomDate(13)
    },
    {
      user_id: 3,
      description: 'VPN يتصل لكن لا يمكن الوصول لمواقع الشركة الداخلية - خطأ "DNS_PROBE_POSSIBLE"',
      category: 'network',
      status: 'resolved',
      diagnosed_issue: 'إعدادات DNS للاتصال VPN غير صحيحة - إضافة DNS الخاص بالشركة',
      severity: 'medium',
      created_at: randomDate(10),
      updated_at: randomDate(8)
    },
    {
      user_id: 3,
      description: 'Git يرفض دفع التغييرات (push) مع ظهور خطأ "rejected - non-fast-forward"',
      category: 'software',
      status: 'active',
      diagnosed_issue: null,
      severity: 'medium',
      created_at: randomDate(4),
      updated_at: randomDate(3)
    },
    {
      user_id: 3,
      description: 'البطارية تفرغ بسرعة كبيرة - تدوم أقل من ساعتين بدلاً من 6 ساعات',
      category: 'hardware',
      status: 'active',
      diagnosed_issue: null,
      severity: 'high',
      created_at: randomDate(6),
      updated_at: randomDate(5)
    },
    {
      user_id: 3,
      description: 'لا يمكن الوصول لمشاركة الملفات (SMB) على الخادم المحلي - خطأ في المصادقة',
      category: 'network',
      status: 'active',
      diagnosed_issue: null,
      severity: 'medium',
      created_at: randomDate(2),
      updated_at: randomDate(2)
    }
  ];

  const insertedProblems = problemsData.map(p => {
    const result = insertProblem.run(
      p.user_id, p.description, p.category, p.status,
      p.diagnosed_issue, p.severity, p.created_at, p.updated_at
    );
    return { id: result.lastInsertRowid, ...p };
  });

  // ============================================
  // DIAGNOSTIC SESSIONS
  // ============================================
  const insertDiagnosticSession = db.prepare(`
    INSERT INTO diagnostic_sessions (problem_id, question_index, answers, is_complete, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  // Add diagnostic sessions for some resolved problems
  const resolvedProblems = insertedProblems.filter(p => p.status === 'resolved');
  
  resolvedProblems.forEach(problem => {
    const questionCount = Math.floor(Math.random() * 3) + 3; // 3-5 questions
    const answers = [];
    
    for (let i = 0; i < questionCount; i++) {
      const sampleAnswers = [
        'نعم، تحدث المشكلة بشكل مستمر',
        'لا، بدأت مؤخراً',
        'نعم، جربت إعادة التشغيل',
        'الجهاز يعمل ببطء شديد',
        'ظهور رسائل خطأ متكررة',
        'المشكلة تظهر عند الاستخدام المكثف'
      ];
      answers.push(sampleAnswers[i % sampleAnswers.length]);
    }
    
    insertDiagnosticSession.run(
      problem.id,
      questionCount,
      JSON.stringify(answers),
      1,
      problem.created_at
    );
  });

  // Add in-progress diagnostic for active problems
  const activeProblems = insertedProblems.filter(p => p.status === 'active');
  
  activeProblems.slice(0, 2).forEach(problem => {
    const answers = [
      'نعم، المشكلة بدأت اليوم',
      'النظام يعمل ببطء شديد'
    ];
    
    insertDiagnosticSession.run(
      problem.id,
      2,
      JSON.stringify(answers),
      0,
      problem.created_at
    );
  });

  // ============================================
  // SOLUTIONS
  // ============================================
  const insertSolution = db.prepare(`
    INSERT INTO solutions (problem_id, steps, summary, preventive_tip, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const solutionsData = [
    // Solution for Ahmed's RAM issue
    {
      problem_index: 0,
      steps: JSON.stringify([
        'إيقاف تشغيل الكمبيوتر وفتح الهيكل الخارجي',
        'تحديد منافذ RAM الفارغة على اللوحة الأم',
        'شراء وحدات RAM متوافقة (يُنصح بـ 16 جيجابايت DDR4)',
        'تركيب وحدات RAM الجديدة في المنافذ الفارغة',
        'تشغيل الجهاز والتحقق من الذاكرة في إعدادات النظام'
      ]),
      summary: 'ترقية ذاكرة الوصول العشوائي من 4 إلى 16 جيجابايت لحل مشكلة البطء',
      preventive_tip: 'راقب استخدام الذاكرة بانتظام عبر Task Manager وتجنب فتح برامج كثيرة معاً'
    },
    // Solution for Ahmed's BSOD issue
    {
      problem_index: 1,
      steps: JSON.stringify([
        'الدخول إلى Device Manager من قائمة Start',
        'البحث عن Display adapters وفتح القائمة',
        'النقر بزر الماوس الأيمن على كرت الشاشة واختيار Update driver',
        'اختيار "Search automatically for drivers"',
        'إعادة تشغيل الكمبيوتر بعد التحديث',
        'إذا استمرت المشكلة، تنزيل التعريف من موقع الشركة المصنعة'
      ]),
      summary: 'تحديث تعريفات كرت الشاشة لحل تعارض النظام',
      preventive_tip: 'فعّل التحديث التلقائي للتعريفات في Windows Update وتحقق من توافق التعريفات قبل التثبيت'
    },
    // Solution for Sara's MySQL issue
    {
      problem_index: 5,
      steps: JSON.stringify([
        'فتح terminal أو command prompt كمسؤول',
        'الاتصال بـ MySQL باستخدام حساب root: mysql -u root -p',
        'تنفيذ الأمر: GRANT ALL PRIVILEGES ON *.* TO \'username\'@\'localhost\';',
        'تحديث الصلاحيات: FLUSH PRIVILEGES;',
        'الخروج وإعادة محاولة الاتصال بالحساب العادي'
      ]),
      summary: 'إعادة تعيين صلاحيات المستخدم في MySQL',
      preventive_tip: 'احتفظ بنسخة احتياطية من إعدادات المستخدمين قبل أي تحديث للنظام'
    },
    // Solution for Omar's Docker issue
    {
      problem_index: 10,
      steps: JSON.stringify([
        'فتح PowerShell كمسؤول',
        'تنفيذ: wsl --update',
        'تنزيل حزمة تحديث Linux kernel من موقع Microsoft',
        'إعادة تشغيل الكمبيوتر',
        'التحقق من تثبيت WSL 2: wsl --list --verbose',
        'إعادة تشغيل Docker Desktop'
      ]),
      summary: 'تحديث WSL 2 و Linux kernel لتشغيل Docker Desktop',
      preventive_tip: 'تحقق من توافق Docker Desktop مع إصدار Windows قبل التحديث'
    },
    // Solution for Omar's audio issue
    {
      problem_index: 11,
      steps: JSON.stringify([
        'النقر بزر الماوس الأيمن على أيقونة الصوت في شريط المهام',
        'اختيار "Sound settings"',
        'الانتقال إلى قسم "Output" واختيار السماعة الخارجية',
        'النقر على "Device properties" والتأكد من تعيينها كجهاز افتراضي',
        'اختبار الصوت'
      ]),
      summary: 'تغيير جهاز الصوت الافتراضي إلى السماعة الخارجية',
      preventive_tip: 'تأكد من توصيل السماعة قبل تشغيل النظام للتعرف التلقائي عليها'
    }
  ];

  solutionsData.forEach(solution => {
    const problem = insertedProblems[solution.problem_index];
    if (problem) {
      insertSolution.run(
        problem.id,
        solution.steps,
        solution.summary,
        solution.preventive_tip,
        problem.updated_at
      );
    }
  });

  // ============================================
  // PREVENTIVE TIPS
  // ============================================
  const insertTip = db.prepare(`
    INSERT INTO preventive_tips (category, title, content, created_at)
    VALUES (?, ?, ?, ?)
  `);

  const tipsData = [
    // Software tips
    {
      category: 'software',
      title: 'تحديث البرامج بانتظام',
      content: 'احرص على تحديث نظام التشغيل والبرامج بشكل دوري. التحديثات تتضمن إصلاحات أمنية وحلول للمشاكل المعروفة. فعّل التحديث التلقائي لتوفير الوقت.',
      created_at: randomDate(28)
    },
    {
      category: 'software',
      title: 'إدارة التطبيقات عند بدء التشغيل',
      content: 'قم بتعطيل التطبيقات غير الضرورية من بدء التشغيل لتسريع إقلاع الجهاز. استخدم Task Manager > Startup في ويندوز لإدارة هذه التطبيقات.',
      created_at: randomDate(25)
    },
    {
      category: 'software',
      title: 'استخدام مضاد فيروسات محدث',
      content: 'تأكد من تثبيت برنامج حماية محدث وإجراء فحص دوري للنظام. تجنب تحميل البرامج من مصادر غير موثوقة.',
      created_at: randomDate(22)
    },
    {
      category: 'software',
      title: 'إنشاء نقاط استعادة النظام',
      content: 'أنشئ نقاط استعادة قبل تثبيت برامج جديدة أو تحديثات مهمة. هذا يتيح لك العودة لحالة مستقرة إذا حدثت مشاكل.',
      created_at: randomDate(18)
    },

    // Hardware tips
    {
      category: 'hardware',
      title: 'تنظيف الجهاز من الغبار',
      content: 'قم بتنظيف مروحات التبريد والفتحات كل 3-6 أشهر باستخدام هواء مضغوط. الغبار المتراكم يسبب ارتفاع الحرارة ويقلل أداء الجهاز.',
      created_at: randomDate(26)
    },
    {
      category: 'hardware',
      title: 'التحقق من حالة القرص الصلب',
      content: 'استخدم أدوات مثل CrystalDiskInfo لمراقبة صحة القرص الصلب بانتظام. لاحظ أي تحذيرات مبكرة لتجنب فقدان البيانات.',
      created_at: randomDate(23)
    },
    {
      category: 'hardware',
      title: 'إدارة كابلات الطاقة',
      content: 'تأكد من عدم تلف كابلات الطاقة واتصالها بشكل محكم. استخدم واقيات الكهرباء (surge protectors) لحماية الأجهزة من تقلبات الطاقة.',
      created_at: randomDate(19)
    },
    {
      category: 'hardware',
      title: 'مراقبة درجة حرارة المعالج',
      content: 'راقب درجة حرارة المعالج باستخدام برامج مثل HWMonitor. إذا تجاوزت 80 درجة مئوية، تحقق من نظام التبريد وأعد تطبيق المعجون الحراري إذا لزم الأمر.',
      created_at: randomDate(15)
    },

    // Network tips
    {
      category: 'network',
      title: 'تأمين شبكة الواي فاي',
      content: 'استخدم تشفير WPA3 أو WPA2 مع كلمة مرور قوية. غيّر اسم الشبكة الافتراضي وعطّل WPS لمنع الاختراق.',
      created_at: randomDate(27)
    },
    {
      category: 'network',
      title: 'وضع الراوتر في مكان مناسب',
      content: 'ضع الراوتر في موقع مركزي مرتفع وبعيد عن الجدران السميكة والأجهزة الإلكترونية الأخرى. هذا يحسن تغطية الشبكة بشكل كبير.',
      created_at: randomDate(24)
    },
    {
      category: 'network',
      title: 'تحديث firmware الراوتر',
      content: 'تحقق من تحديثات firmware للراوتر بشكل دوري. التحديثات تحسن الأداء وتصلح الثغرات الأمنية.',
      created_at: randomDate(20)
    },
    {
      category: 'network',
      title: 'استخدام كابل إيثرنت للأجهزة الثابتة',
      content: 'للأجهزة التي لا تتحرك مثل الأجهزة المكتبية، استخدم اتصال سلكي (Ethernet) للحصول على سرعة واستقرار أفضل.',
      created_at: randomDate(16)
    }
  ];

  tipsData.forEach(tip => {
    insertTip.run(tip.category, tip.title, tip.content, tip.created_at);
  });

  // ============================================
  // USAGE TRACKING
  // ============================================
  const insertUsage = db.prepare(`
    INSERT INTO usage_tracking (user_id, metric, value, date, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  // Add usage data for the last 30 days
  insertedUsers.forEach(user => {
    const metrics = ['diagnoses', 'problems_created', 'tips_viewed'];
    
    for (let day = 0; day < 30; day++) {
      const dateStr = new Date(Date.now() - day * 86400000).toISOString().slice(0, 10);
      
      metrics.forEach(metric => {
        // Random usage with some variation
        const baseValue = Math.floor(Math.random() * 5);
        if (baseValue > 0) {
          insertUsage.run(user.id, metric, baseValue, dateStr, dateStr + 'T10:00:00.000Z');
        }
      });
    }
  });

  // ============================================
  // REFRESH TOKENS
  // ============================================
  const insertRefreshToken = db.prepare(`
    INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `);

  // Add active refresh tokens for each user
  insertedUsers.forEach(user => {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString(); // 7 days from now
    insertRefreshToken.run(user.id, token, expiresAt, randomDate(1));
  });

});

// Execute the transaction
insertAll();

// Get final counts for summary
const finalCounts = {
  users: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
  subscriptions: db.prepare('SELECT COUNT(*) as count FROM subscriptions').get().count,
  problems: db.prepare('SELECT COUNT(*) as count FROM problems').get().count,
  diagnostic_sessions: db.prepare('SELECT COUNT(*) as count FROM diagnostic_sessions').get().count,
  solutions: db.prepare('SELECT COUNT(*) as count FROM solutions').get().count,
  preventive_tips: db.prepare('SELECT COUNT(*) as count FROM preventive_tips').get().count,
  usage_tracking: db.prepare('SELECT COUNT(*) as count FROM usage_tracking').get().count,
  refresh_tokens: db.prepare('SELECT COUNT(*) as count FROM refresh_tokens').get().count
};

db.close();

console.log('✅ Seed data inserted successfully!');
console.log('-----------------------------------');
console.log(`Users: ${finalCounts.users}`);
console.log(`Subscriptions: ${finalCounts.subscriptions}`);
console.log(`Problems: ${finalCounts.problems}`);
console.log(`Diagnostic Sessions: ${finalCounts.diagnostic_sessions}`);
console.log(`Solutions: ${finalCounts.solutions}`);
console.log(`Preventive Tips: ${finalCounts.preventive_tips}`);
console.log(`Usage Records: ${finalCounts.usage_tracking}`);
console.log(`Refresh Tokens: ${finalCounts.refresh_tokens}`);
console.log('-----------------------------------');
console.log('Demo users:');
console.log('  ahmed@musaeid.app / password123 (أحمد الخالدي)');
console.log('  sara@techsolutions.sa / password123 (سارة العتيبي)');
console.log('  omar@devhub.io / password123 (عمر الشمري)');