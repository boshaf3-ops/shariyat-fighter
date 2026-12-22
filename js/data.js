/* الشرعيات فايتر — البيانات: الشخصيات والحركات الخاصة والساحات.
   كل الرسومات من ملف V4 (17 شخصية × 10 تحريكات × 16 فريم). الفريمات هنا مرقّمة من 1 إلى 16 مثل الملف.
   الفيزياء وسرعة الضرب والكومبو مأخوذة من آلية لعبة المجلس فايتر (محرك جديد مستقل). */
window.SH = window.SH || {};
(function (SH) {
  SH.C = {
    W: 1280, H: 720, WORLD: 1664, FLOOR: 620, S: 1.5,           // S = تكبير رسمة الخلية (384×256)
    EDGE: 140, MAX_GAP: 1000, LEFT: 100, RIGHT: 1564,
    ROUND_TIME: 99, ROUNDS: 2, SUPER_COST: 75, KD_HITS: 5,
    BASE_SPEED: 1.5,         // سرعة تشغيل البوكس والرفسة مقارنةً بفريمات الملف
    SPECIAL_SPEED: 1.25,     // سرعة الكومبو والسوبر
    TAP_REF: 0.34, TAP_MAX: 2.5, TAP_GAP: 0.5,   // سرعة الضغط (من لعبة المجلس): كل ما ضغطت أسرع صارت الضربة أسرع
    COMBO_WINDOW: 0.8
  };

  /* الشخصيات (الترتيب = ترتيب الملف) */
  const mk = (id, ar, en, acc, voice, pitch) => ({ id, ar, en, acc, voice, pitch });
  SH.CHARS = [
    mk('01', 'مشعل', 'Mishaal', '#46c8ff', 'flash', 1.11),
    mk('02', 'دكتور عامر', 'Dr. Amer', '#9be15d', 'flash', 0.83),
    mk('03', 'خالد الحامر', 'Khalid Al-Hamer', '#ff6b6b', 'pixl', 1.09),
    mk('04', 'شيخ سرور', 'Sheikh Sorour', '#e9a23b', 'gale', 0.72),
    mk('05', 'البردولي', 'Al-Bardouli', '#ff8a3d', 'boku', 1),
    mk('06', 'أحمد إبليس', 'Ahmed Iblis', '#d94a4a', 'pixl', 1.17),
    mk('07', 'الشيخ عبدالله الحسيني', 'Sh. Abdullah Al-Husseini', '#b57bff', 'osama', 1),
    mk('08', 'هاني هنو', 'Hani Hanu', '#4fc3f7', 'ammar', 0.88),
    mk('09', 'عبدالقادر جودة', 'Abdulqader Jouda', '#4f8fff', 'alba', 1.15),
    mk('10', 'عبدالله عدنان', 'Abdullah Adnan', '#d9b36b', 'gale', 0.89),
    mk('11', 'رشيد', 'Rasheed', '#c9c9c9', 'ai', 0.98),
    mk('12', 'جدي', 'Jadi', '#ffd23f', 'flash', 1.04),
    mk('13', 'إبراهيم طارق', 'Ibrahim Tariq', '#58d1ff', 'flash', 1.02),
    mk('14', 'شيخ صالح نور', 'Sh. Saleh Noor', '#fff3a6', 'solar', 0.64),
    mk('15', 'محمد بوجيري', 'Mohammed Bujairi', '#ff4d4d', 'ammar', 0.88),
    mk('16', 'أحمد موسى', 'Ahmed Musa', '#f5f5f5', 'osama', 1.1),
    mk('17', 'ناصر الحمادي', 'Nasser Al-Hammadi', '#b07a4a', 'gamer', 0.72),
    mk('18', 'علي غريب', 'Ali Ghareeb', '#a66bff', 'gale', 0.95)
  ];
  SH.byId = {}; SH.CHARS.forEach(c => SH.byId[c.id] = c);
  SH.STAGE_DY = { pillar_hall: 26 };     // نزول المقاتلين (بكسل) على أرضية الساحة

  /* الساحات (1664×720، الأرض عند 620) */
  SH.STAGES = [
    { id: 'primary_religious_institute', ar: 'المعهد الديني الابتدائي' },
    { id: 'institute_entrance', ar: 'مدخل المعهد' },
    { id: 'pillar_hall', ar: 'ردهة العمود المزخرف' },
    { id: 'majlis_lounge', ar: 'المجلس' },
    { id: 'outdoor_courtyard', ar: 'الفناء الخارجي' },
    { id: 'elevator_corridor', ar: 'ممر المصعد' },
    { id: 'expo_hall', ar: 'قاعة المعرض' }
  ];

  /* ---------- الضربات العادية ----------
     f: فريمات الإصابة (1-16). الأضرار والدفع والتوقف من لعبة المجلس. */
  SH.BASIC = {
    light: { sheet: 'punch',     f: [8, 10], dmg: 6,  reach: 150, stun: 0.30, push: 24, gain: 8,  speed: 1,    sfx: 'light' },
    heavy: { sheet: 'low_punch', f: [8, 10], dmg: 11, reach: 165, stun: 0.42, push: 52, gain: 10, speed: 0.85, sfx: 'heavy', low: true },
    kick:  { sheet: 'kick',      f: [8, 10], dmg: 9,  reach: 175, stun: 0.36, push: 40, gain: 9,  speed: 1,    sfx: 'heavy' },
    low:   { sheet: 'low_punch', f: [8, 10], dmg: 8,  reach: 175, stun: 0.36, push: 34, gain: 9,  speed: 1.1,  sfx: 'light', low: true }
  };

  /* ---------- الحركات الخاصة ----------
     name: اسم الحركة. shots: مقذوفات تنطلق عند فريم معين. hits: إصابات قريبة (تتبع رسم الملف نفسه).
     spr.w: عرض الرسمة على الشاشة بالبكسل. mz: نقطة الإطلاق (نسبةً لقدمي اللاعب في خلية الملف). اللي مو مذكور ينحسب من طبقة FX. */
  const T = (cell, w, o) => Object.assign({ kind: 'tools', cell, w }, o || {});
  const SP = {};

  SP['01'] = {
    combo: { name: 'رمي ماوس الكمبيوتر', dmg: 17, shots: [{ f: 9, spr: T(0, 96, { spin: 9 }), speed: 1150, dmg: 17, hit: 'big', fx: 'zap_fire', h: 40 }] },
    super: { name: 'شاشة الفقاعات', shots: [10, 10, 11, 11, 12, 12].map((f, i) => ({ f, spr: { kind: 'img', src: 'img/fx/01_bubbles.png', w: 78 - i * 3, bob: 1 }, speed: 740 + i * 45, dmg: 5, hit: 'light', fx: 'pair', h: 64, pop: 1, y: [16, -22, 30, -30, 8, -8][i], kd: i === 5, last: i === 5 })) }
  };
  SP['02'] = {
    combo: { name: 'الركلة الممتدة', hits: [{ f: 9, dmg: 20, reachFx: true, push: 70, stun: 0.45, kd: false, sfx: 'big' }] },
    super: { name: 'قفزة الابتلاع الكرتونية', special: 'grab', slow: { 7: 4, 8: 4, 9: 4, 10: 4, 11: 4, 12: 4, 14: 2.4 } }
  };
  SP['03'] = {
    combo: { name: 'رشة العطر', hits: [9, 11, 13].map(f => ({ f, dmg: 6, reachFx: true, push: 14, stun: 0.28, sfx: 'light', mist: 1 })), burst: [8, 13] },
    super: { name: 'ضربة الخشم الطويل', special: 'nose', dmg: 32 }
  };
  SP['04'] = {
    combo: { name: 'رمية دلة الكرك', shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/04_dallah_projectile.png', w: 78, spin: 14 }, speed: 820, vy: -260, g: 1500, dmg: 20, hit: 'big', fx: 'iron_throw', drip: 1, h: 60, mz: [48, -126] }] },
    super: { name: 'نافورة الكرك', hits: [10, 12, 14].map(f => ({ f, dmg: 11, reachFx: true, push: 26, stun: 0.34, sfx: 'flame', hot: 1, kd: f === 14 })), pour: [10, 14], shake: [4, 8] }
  };
  SP['05'] = {
    combo: { name: 'كرة النار', shots: [{ f: 8, spr: T(7, 132, { fire: 1 }), speed: 1300, dmg: 20, hit: 'big', fx: 'flame', burn: 1, h: 54 }] },
    super: { name: 'لاند كروزر: القحص والاندفاع', special: 'vehicle', sheet: '05_super_fx', hide: [4, 14], run: [6, 12], dmg: 35, speed: 1500 }
  };
  SP['06'] = {
    combo: { name: 'صفعات متتالية', hits: [5, 7, 9, 11].map((f, i) => ({ f, dmg: 5, reachFx: true, push: 12, stun: 0.25, sfx: 'light', kd: i === 3 })) },
    super: { name: 'الأيادي العشر والقبضات العملاقة', hits: [9, 11, 13].map((f, i) => ({ f, dmg: 12, reachFx: true, wide: true, push: 40, stun: 0.4, sfx: 'big', kd: i === 2, shake: 8 })), wide: true }
  };
  SP['07'] = {
    combo: { name: 'طاقة بنفسجية', shots: [{ f: 8, spr: T(8, 150, { fire: 1 }), speed: 1200, dmg: 19, hit: 'big', fx: 'kame_fire', h: 54, glow: '#c47bff' }] },
    super: { name: 'كرة الكتب', shots: [{ f: 9, spr: T(9, 176, { spin: 5 }), speed: 800, dmg: 34, hit: 'big', fx: 'kame_charge', h: 120, kd: true, mz: [60, -150], big: 1 }] }
  };
  SP['08'] = {
    combo: { name: 'حبة دواء خيالية', shots: [{ f: 10, spr: T(10, 92, { spin: 12 }), speed: 1100, dmg: 18, hit: 'big', fx: 'iron_throw', h: 40 }] },
    super: { name: 'وابل الحبوب', hits: [9, 11, 13].map((f, i) => ({ f, dmg: 11, reachFx: true, push: 24, stun: 0.3, sfx: 'light', kd: i === 2, pills: 1 })), pills: [8, 14] }
  };
  SP['09'] = {
    combo: { name: 'اللهب الأزرق', shots: [{ f: 8, spr: T(12, 150, { fire: 1 }), speed: 1350, dmg: 20, hit: 'big', fx: 'flame', burn: 1, h: 54, glow: '#4fa8ff' }] },
    super: { name: 'قنينة المهياوه العملاقة', shots: [{ f: 8, spr: T(13, 200, { wobble: 1 }), speed: 920, dmg: 36, hit: 'big', fx: 'iron_slam', h: 200, kd: true, floor: true, mz: [-50, -2], pierce: 0, ground: 1 }] }
  };
  SP['10'] = {
    combo: { name: 'قضم الظفر', shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/10_fingernail.png', w: 84, spin: 16 }, speed: 1500, dmg: 14, hit: 'light', fx: 'swing', h: 26 }] },
    super: { name: 'رمية النعال', shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/10_sandal_sheet.png', w: 120, spin: 11 }, speed: 1300, dmg: 30, hit: 'big', fx: 'iron_throw', h: 46, mz: [60, -130], kd: true }] }
  };
  SP['11'] = {
    combo: { name: 'عضة الدراكولا', special: 'bite', run: [5, 7, 650], hits: [{ f: 8, dmg: 18, reachFx: true, push: 40, stun: 0.5, sfx: 'big', bite: 1 }, { f: 10, dmg: 4, reachFx: true, push: 6, stun: 0.3, sfx: 'light', bite: 1 }] },
    super: { name: 'الهيكل العظمي', special: 'skeleton', dmg: 36 }
  };
  SP['12'] = {
    combo: { name: 'لقاح النخيل', shots: [{ f: 9, spr: T(15, 126, { spin: 7 }), speed: 1000, dmg: 18, hit: 'light', fx: 'swing', h: 50, dust: 1 }] },
    super: { name: 'العصا الذهبية', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/12_gold_arc.png', w: 200 }, speed: 1250, dmg: 30, hit: 'big', fx: 'sword_hit', h: 120, kd: true, glow: '#ffd23f', mz: [112, -116], big: 1 }] }
  };
  SP['13'] = {
    combo: { name: 'زر الثوب الأحمر', shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/13_red_button.png', w: 96, spin: 9 }, speed: 1250, dmg: 18, hit: 'big', fx: 'pair', h: 40, mz: [50, -107] }] },
    super: { name: 'المسدسان الكرتونيان', shots: [7, 8, 9, 10, 11, 12].map((f, i) => ({ f, spr: { kind: 'img', src: 'img/fx/13_arcade_shot.png', w: 120 }, speed: 1750, dmg: 7, hit: 'light', fx: 'zap_fire', h: 28, mz: [i % 2 ? 22 : 64, i % 2 ? -114 : -124], muz: 1, kd: i === 5 }))
    }
  };
  SP['14'] = {
    combo: { name: 'هالة النور', hits: [{ f: 9, dmg: 17, aura: 190, push: 70, stun: 0.45, sfx: 'big', kd: false }, { f: 11, dmg: 4, aura: 190, push: 10, stun: 0.3, sfx: 'light' }] },
    super: { name: 'الانفجار النوري القاضي', special: 'ko', aura: 300 },
    last: { name: 'الضربة الأخيرة: الانفجار النوري الشامل', special: 'ko', sheet: 'super', aura: 4000, last: true }   // تنطلق تلقائياً قبل ما يُهزم، وتغطي الشاشة كاملة
  };
  SP['15'] = {
    combo: { name: 'الشوتة النارية', layer: [1, 7], shots: [{ f: 8, spr: { kind: 'img', src: 'img/fx/15_flaming_ball.png', w: 150, spin: 0 }, speed: 1500, dmg: 20, hit: 'big', fx: 'flame', burn: 1, h: 46, mz: [170, -94], ball: 1, trail: { start: 110, grow: 0.9, max: 720, h: 86 } }] },
    super: { name: 'الذئاب الخمسة', special: 'wolves', dmg: 7 }
  };
  SP['16'] = {
    combo: { name: 'أربع لفات طائرة', run: [5, 12, 330], hits: [6, 8, 10, 12].map((f, i) => ({ f, dmg: i === 3 ? 6 : 5, reachFx: true, push: i === 3 ? 60 : 10, stun: 0.3, sfx: 'heavy', kd: i === 3, spin: 1 })) },
    super: { name: 'الصاعدة التفجيرية', inv: [5, 12], run: [6, 9, 420], hits: [{ f: 9, dmg: 34, reachFx: true, push: 90, stun: 0.5, sfx: 'big', kd: true, launch: 1.5, uppercut: 1 }] }
  };
  SP['17'] = {
    combo: { name: 'رمية تكية السيارة', layer: [4, 8], shots: [{ f: 9, spr: { kind: 'cells', src: 'img/fx/17_cushion_spin.png', key: '@17_cushion_spin', n: 8, rate: 16, w: 150 }, speed: 1100, dmg: 18, hit: 'big', fx: 'iron_throw', h: 70 }] },
    super: { name: 'الموتورسيكل', special: 'vehicle', sheet: '17_super_fx', hide: [4, 14], run: [6, 12], dmg: 35, speed: 1700, bike: 1 }
  };
  SP['18'] = {
    // صاعقة من السويتش: تنطلق من الجهاز وتمتد لين توصل الخصم (mz: مكان الجهاز بالنسبة لقدمه، range: أقصى طول)
    combo: { name: 'صاعقة السويتش', special: 'bolt', dmg: 19, on: [9, 12], mz: [72, -146], range: 780, slow: { 9: 1.7, 10: 1.7, 11: 1.7, 12: 1.7 } },
    // خمس نيازك بنفسجية: تنزل حول مكان الخصم لحظة الضغط (spread: بُعد كل نيزك عن هذا المكان)
    super: { name: 'نيازك ستيم ديك', special: 'meteors', from: 6, spread: [-170, 50, -80, 165, 0], gap: 0.12, dmg: 11, speed: 1250, radius: 105, slow: { 9: 1.6, 10: 1.8, 11: 1.8, 12: 1.6 } }
  };
  /* كومبو رشيد الإضافي: ✕ ثم □ — يمسك الخصم ويحضنه ويعضه في رقبته ثم يرميه */
  SP['11'].combo2 = { name: 'فزعنا النائم', sheet: 'hug', special: 'hug', bites: [6, 7, 8], biteDmg: 4, dmg: 14, slow: { 5: 1.5, 6: 2, 7: 2, 8: 2, 9: 1.3, 12: 1.4 } };
  SH.SPEC = SP;
})(window.SH);
