/* المعهد فايتر (ALMAHAD FIGHTER) — البيانات: الشخصيات والحركات الخاصة والساحات.
   كل الرسومات من ملف V4 (17 شخصية × 10 تحريكات × 16 فريم، ثم 18 علي غريب و19–30 من ملفاتهم). الفريمات هنا مرقّمة من 1 إلى 16 مثل الملف.
   الفيزياء وسرعة الضرب والكومبو مأخوذة من آلية لعبة المجلس فايتر (محرك جديد مستقل). */
window.SH = window.SH || {};
(function (SH) {
  SH.C = {
    W: 1280, H: 720, WORLD: 1664, FLOOR: 620, S: 1.5,           // S = تكبير رسمة الخلية (384×256)
    EDGE: 140, MAX_GAP: 1000, LEFT: 100, RIGHT: 1564,
    ROUND_TIME: 180, ROUNDS: 2, SUPER_COST: 100, SUPER_MAX: 3, KD_HITS: 5,
    BASE_SPEED: 1.5,         // سرعة تشغيل البوكس والرفسة مقارنةً بفريمات الملف
    SPECIAL_SPEED: 1.25,     // سرعة الكومبو والسوبر
    TAP_REF: 0.34, TAP_MAX: 2.5, TAP_GAP: 0.5,   // سرعة الضغط (من لعبة المجلس): كل ما ضغطت أسرع صارت الضربة أسرع
    COMBO_WINDOW: 0.8,
    DUEL_END: 40, DUEL_BACK: 0.35,   // الدوري، الشيخ صالح ضد مروان: الدم اللي تقضي عليه الضربة الجاية، ونسبة الضرر اللي يرجع على مروان
    LAYER: 100, LAYERS: 3,   // الدم 3 طبقات: أخضر ثم أصفر ثم أحمر
    EN_HIT: 0.8, EN_HURT: 0.28, // شحن السوبر لكل نقطة ضرر: للضارب وللمضروب (ما يشحن بروحه أبداً)
    CUT: 1.3                 // مدة لقطة الوجه قبل السوبر (ثانية)
  };

  /* الشخصيات (الترتيب = ترتيب الملف) */
  const mk = (id, ar, en, acc, voice, pitch) => ({ id, ar, en, acc, voice, pitch });
  SH.CHARS = [
    mk('01', 'مشعل', 'Mishaal', '#46c8ff', 'flash', 1.11),
    mk('02', 'دكتور عامر', 'Dr. Amer', '#9be15d', 'flash', 0.83),
    mk('03', 'خالد الحمري', 'Khalid Al-Hamri', '#ff6b6b', 'pixl', 1.09),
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
    mk('18', 'علي غريب', 'Ali Ghareeb', '#a66bff', 'gale', 0.95),
    mk('19', 'أحمد الحمادي', 'Ahmed Al-Hammadi', '#ff7ab0', 'ammar', 0.92),
    mk('20', 'بابا جابر', 'Baba Jaber', '#7fe3d4', 'gale', 0.8),
    mk('21', 'السليطي', 'Al-Sulaiti', '#ff9d3b', 'boku', 0.9),
    mk('22', 'سلمان', 'Salman', '#c8a26a', 'pixl', 0.82),
    mk('23', 'جاسم نقي', 'Jasim Naqi', '#6fb6ff', 'flash', 0.78),
    mk('24', 'أبو حمزة', 'Abu Hamza', '#ffcf3f', 'osama', 0.86),
    mk('25', 'ياسين', 'Yaseen', '#b7c4d6', 'flash', 0.94),
    mk('26', 'علي رمضان', 'Ali Ramadan', '#ff4343', 'alba', 1.04),
    mk('27', 'أحمد عبد الستار', 'Ahmed Abdulsattar', '#8fa8ff', 'osama', 0.95),
    mk('28', 'نضال', 'Nidal', '#3fd1d8', 'gale', 0.82),
    mk('29', 'سيد ربيع', 'Sayed Rabie', '#ffe3a1', 'ai', 0.88),
    mk('30', 'مروان', 'Marwan', '#e06a6a', 'ammar', 0.88),
    mk('31', 'خالد السيد', 'Khalid Al-Sayed', '#4fb7ff', 'gale', 0.78),
    mk('32', 'بوشافع', 'Bu Shafi', '#7a6bff', 'ammar', 0.78),
    mk('33', 'القوتي', 'Al-Qouti', '#ff5fb0', 'osama', 0.9),
    mk('34', 'إبراهيم الشرقي', 'Ibrahim Al-Sharqi', '#6fb4ff', 'flash', 1.06)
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
    super: { name: 'وابل الحبوب', special: 'torrent', f: 8, mz: [34, -148], speed: 1350, len: 520, dmg: [10, 10, 13], ai: 760, slow: { 4: 1.8, 5: 2.6, 6: 2.6, 7: 2.8, 8: 2, 9: 2, 10: 2, 11: 1.6 } }   // تفاديها: نزول أو قفز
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
  /* ---------- الـ12 الجدد (19–30): المقذوفات مقصوصة من ألواح الكومبو والسوبر ---------- */
  SP['19'] = {
    combo: { name: 'كيس الحمام الأسود', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/19_bag.png', w: 73, spin: 9 }, speed: 1100, dmg: 19, hit: 'big', fx: 'iron_throw', h: 56, mz: [134, -151] }] },
    super: { name: 'استدعاء المرحوم', special: 'summon', at: 5, ai: 850, summon: { kind: 'helper', speed: 620, reach: 170, dmg: [16, 18], run: [['img/fx/19_run1.png', 171, 225], ['img/fx/19_run2.png', 213, 225]], jump: ['img/fx/19_jump.png', 180, 204], punch: [['img/fx/19_punch1.png', 249, 219], ['img/fx/19_punch2.png', 249, 219]] } }
  };
  SP['20'] = {
    combo: { name: 'نفخة الهواء', shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/20_air.png', w: 141, grow: [0.8, 1.3, 600] }, speed: 900, dmg: 18, hit: 'big', fx: 'iron_throw', h: 60, mz: [151, -146], push: 80 }] },
    super: { name: 'روبوت قطع السيارات', special: 'summon', at: 6, ai: 850, run: [1, 4, -420], summon: { kind: 'robot', speed: 760, reach: 150, dmg: [36], run: [['img/fx/20_robot1.png', 231, 234], ['img/fx/20_robot2.png', 207, 231]], bash: ['img/fx/20_bash.png', 249, 213], parts: [['img/fx/20_parts1.png', 141, 84], ['img/fx/20_parts2.png', 186, 90], ['img/fx/20_parts3.png', 216, 87]] } }
  };
  SP['21'] = {
    combo: { name: 'ريد بول', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/21_can.png', w: 44, spin: 16 }, speed: 1350, dmg: 18, hit: 'big', fx: 'iron_throw', h: 40, mz: [129, -158] }] },
    super: { name: 'لكمة القفاز الأسود', ai: 520, slow: { 3: 1.4, 4: 1.4 }, inv: [6, 11], run: [6, 10, 1700], hits: [{ f: 11, dmg: 36, reach: 215, push: 110, stun: 0.5, sfx: 'big', kd: true, launch: 1.55, shake: 9 }] }
  };
  SP['22'] = {
    combo: { name: 'قمع V60', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/22_cone.png', w: 66, spin: 12 }, speed: 1300, dmg: 19, hit: 'big', fx: 'iron_throw', h: 40, mz: [140, -157] }] },
    super: { name: 'ثلاثة كتب مدرسية', shots: [{ f: 7, spr: { kind: 'img', src: 'img/fx/22_book1.png', w: 54, spin: 10, orbit: [46, 13, 0.00] }, speed: 900, dmg: 12, hit: 'light', fx: 'swing', h: 60, mz: [110, -125], kd: false }, { f: 8, spr: { kind: 'img', src: 'img/fx/22_book2.png', w: 39, spin: 10, orbit: [46, 13, 2.09] }, speed: 900, dmg: 12, hit: 'light', fx: 'swing', h: 60, mz: [110, -125], kd: false }, { f: 9, spr: { kind: 'img', src: 'img/fx/22_book3.png', w: 56, spin: 10, orbit: [46, 13, 4.18] }, speed: 900, dmg: 12, hit: 'light', fx: 'swing', h: 60, mz: [110, -125], kd: true }] }
  };
  SP['23'] = {
    combo: { name: 'صرخة الهاتف', cry: [6, 'jasim_shout'], slow: { 6: 1.5, 7: 1.5, 8: 1.5 }, shots: [{ f: 9, spr: { kind: 'img', src: 'img/fx/23_wave.png', w: 123, grow: [0.7, 1.15, 600] }, speed: 850, dmg: 18, hit: 'big', fx: 'iron_throw', h: 150, mz: [131, -143] }] },
    super: { name: 'الصرخة الكبرى', cry: [6, 'jasim_scream'], roar: [6, 13], inv: [5, 11], slow: { 4: 1.8, 5: 2.2, 6: 3.6, 7: 3.6, 8: 3.6, 9: 3.6, 10: 3.6, 11: 3.6, 12: 3.6, 13: 3.6 }, shots: [{ f: 7, spr: { kind: 'img', src: 'img/fx/23_bigwave.png', w: 180, grow: [0.7, 1.25, 700] }, speed: 950, dmg: 12, hit: 'big', fx: 'pair', h: 210, mz: [130, -143], push: 130, kd: false }, { f: 9, spr: { kind: 'img', src: 'img/fx/23_bigwave.png', w: 180, grow: [0.7, 1.25, 700] }, speed: 950, dmg: 12, hit: 'big', fx: 'pair', h: 210, mz: [130, -143], push: 130, kd: false }, { f: 11, spr: { kind: 'img', src: 'img/fx/23_bigwave.png', w: 180, grow: [0.7, 1.25, 700] }, speed: 950, dmg: 12, hit: 'big', fx: 'pair', h: 210, mz: [130, -143], push: 100, kd: true }] }
  };
  SP['24'] = {
    combo: { name: 'العملات الذهبية', shots: [{ f: 8, spr: { kind: 'img', src: 'img/fx/24_coins.png', w: 144, bob: 1 }, speed: 1050, dmg: 18, hit: 'big', fx: 'iron_throw', h: 110, mz: [180, -117] }] },
    super: { name: 'عاصفة النقود', shots: [{ f: 7, spr: { kind: 'img', src: 'img/fx/24_money.png', w: 129, orbit: [18, 9, 0.0] }, speed: 820, dmg: 9, hit: 'light', fx: 'swing', h: 150, mz: [150, -120], kd: false }, { f: 9, spr: { kind: 'img', src: 'img/fx/24_money.png', w: 129, orbit: [18, 9, 1.0] }, speed: 860, dmg: 9, hit: 'light', fx: 'swing', h: 150, mz: [150, -135], kd: false }, { f: 11, spr: { kind: 'img', src: 'img/fx/24_money.png', w: 129, orbit: [18, 9, 2.0] }, speed: 900, dmg: 9, hit: 'light', fx: 'swing', h: 150, mz: [150, -105], kd: false }, { f: 13, spr: { kind: 'img', src: 'img/fx/24_money.png', w: 129, orbit: [18, 9, 3.0] }, speed: 940, dmg: 9, hit: 'light', fx: 'swing', h: 150, mz: [150, -125], kd: true }] }
  };
  SP['25'] = {
    combo: { name: 'لوح الكتابة', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/25_board.png', w: 75, spin: 8 }, speed: 1150, dmg: 19, hit: 'big', fx: 'iron_throw', h: 52, mz: [139, -158] }] },
    super: { name: 'عاصفة الأوراق', inv: [4, 7], shots: [{ f: 7, spr: { kind: 'img', src: 'img/fx/25_papers.png', w: 129, orbit: [26, 11, 0.0] }, speed: 900, dmg: 7, hit: 'light', fx: 'swing', h: 160, mz: [150, -160], kd: false }, { f: 8, spr: { kind: 'img', src: 'img/fx/25_papers.png', w: 129, orbit: [26, 11, 1.7] }, speed: 930, dmg: 7, hit: 'light', fx: 'swing', h: 160, mz: [150, -135], kd: false }, { f: 10, spr: { kind: 'img', src: 'img/fx/25_papers.png', w: 129, orbit: [26, 11, 3.4] }, speed: 960, dmg: 7, hit: 'light', fx: 'swing', h: 160, mz: [150, -150], kd: false }, { f: 11, spr: { kind: 'img', src: 'img/fx/25_papers.png', w: 129, orbit: [26, 11, 5.1] }, speed: 990, dmg: 7, hit: 'light', fx: 'swing', h: 160, mz: [150, -125], kd: false }, { f: 13, spr: { kind: 'img', src: 'img/fx/25_papers.png', w: 129, orbit: [26, 11, 6.8] }, speed: 1020, dmg: 7, hit: 'light', fx: 'swing', h: 160, mz: [150, -145], kd: true }] }
  };
  SP['26'] = {
    combo: { name: 'البطاقة الحمراء', special: 'bolt', style: 'laser', dmg: 19, on: [9, 12], mz: [60, -158], range: 900, slow: { 8: 1.5, 9: 1.4, 10: 1.4 } },
    super: { name: 'صفارة الحكم', ai: 700, slow: { 5: 1.5, 6: 1.5 }, shots: [{ f: 8, spr: { kind: 'img', src: 'img/fx/26_whistle.png', w: 195, grow: [0.35, 1, 700] }, speed: 900, dmg: 12, hit: 'light', fx: 'pair', h: 200, mz: [70, -150], range: 900, kd: false }, { f: 10, spr: { kind: 'img', src: 'img/fx/26_whistle.png', w: 195, grow: [0.35, 1, 700] }, speed: 900, dmg: 12, hit: 'light', fx: 'pair', h: 200, mz: [70, -150], range: 900, kd: false }, { f: 12, spr: { kind: 'img', src: 'img/fx/26_whistle.png', w: 195, grow: [0.35, 1, 700] }, speed: 900, dmg: 12, hit: 'light', fx: 'pair', h: 200, mz: [70, -150], range: 900, kd: true }] }
  };
  SP['27'] = {
    combo: { name: 'سرب الحروف', shots: [{ f: 9, spr: { kind: 'img', src: 'img/fx/27_letters.png', w: 90, orbit: [14, 16, 0] }, speed: 950, dmg: 18, hit: 'big', fx: 'iron_throw', h: 80, mz: [168, -149] }] },
    super: { name: 'إعصار الحروف', slow: { 6: 1.6, 7: 1.6, 8: 1.6 }, shots: [{ f: 9, spr: { kind: 'img', src: 'img/fx/27_tornado.png', w: 114, orbit: [34, 14, 0.0], wobble: 1 }, speed: 820, dmg: 7, hit: 'light', fx: 'zap_fire', h: 150, mz: [130, -140], kd: false }, { f: 10, spr: { kind: 'img', src: 'img/fx/27_tornado.png', w: 114, orbit: [34, 14, 1.3], wobble: 1 }, speed: 855, dmg: 7, hit: 'light', fx: 'zap_fire', h: 150, mz: [130, -140], kd: false }, { f: 11, spr: { kind: 'img', src: 'img/fx/27_tornado.png', w: 114, orbit: [34, 14, 2.6], wobble: 1 }, speed: 890, dmg: 7, hit: 'light', fx: 'zap_fire', h: 150, mz: [130, -140], kd: false }, { f: 12, spr: { kind: 'img', src: 'img/fx/27_tornado.png', w: 114, orbit: [34, 14, 3.9], wobble: 1 }, speed: 925, dmg: 7, hit: 'light', fx: 'zap_fire', h: 150, mz: [130, -140], kd: false }, { f: 13, spr: { kind: 'img', src: 'img/fx/27_tornado.png', w: 114, orbit: [34, 14, 5.2], wobble: 1 }, speed: 960, dmg: 7, hit: 'light', fx: 'zap_fire', h: 150, mz: [130, -140], kd: true }] }
  };
  SP['28'] = {
    combo: { name: 'فنجان القهوة التركية', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/28_cup.png', w: 54, spin: 14 }, speed: 1250, dmg: 18, hit: 'big', fx: 'iron_throw', h: 36, mz: [136, -157] }] },
    super: { name: 'ضحكة القهوة', special: 'laugh', ai: 850,
      waves: [[0.3, { spr: { kind: 'dwave', w: 170 }, speed: 820, dmg: 12, hit: 'big', fx: 'zap_fire', h: 220, mz: [66, -148], push: 80, kd: false }],
              [0.95, { spr: { kind: 'dwave', w: 170 }, speed: 820, dmg: 12, hit: 'big', fx: 'zap_fire', h: 220, mz: [66, -148], push: 80, kd: false }],
              [1.6, { spr: { kind: 'dwave', w: 170 }, speed: 820, dmg: 12, hit: 'big', fx: 'zap_fire', h: 220, mz: [66, -148], push: 80, kd: true }]] }
  };
  SP['29'] = {
    combo: { name: 'قلم الشمع', shots: [{ f: 11, spr: { kind: 'img', src: 'img/fx/29_crayon.png', w: 69 }, speed: 1600, dmg: 17, hit: 'big', fx: 'iron_throw', h: 30, mz: [133, -157] }] },
    super: { name: 'رول أب بنر', slow: { 5: 1.5, 6: 1.5, 7: 1.5 }, shots: [{ f: 10, spr: { kind: 'img', src: 'img/fx/29_banner.png', w: 156, spin: 9 }, speed: 1000, dmg: 35, hit: 'big', fx: 'iron_throw', h: 110, mz: [110, -105], kd: true, big: 1 }] }
  };
  SP['30'] = {
    combo: { name: 'الرشاش الطويل بالمنظار', slow: { 6: 1.5 }, shots: [{ f: 7, spr: { kind: 'img', src: 'img/fx/30_bullet.png', w: 30 }, speed: 2400, dmg: 6, hit: 'light', fx: 'zap_fire', h: 26, mz: [126, -158], muz: 1, kd: false }, { f: 9, spr: { kind: 'img', src: 'img/fx/30_bullet.png', w: 30 }, speed: 2400, dmg: 6, hit: 'light', fx: 'zap_fire', h: 26, mz: [126, -158], muz: 1, kd: false }, { f: 11, spr: { kind: 'img', src: 'img/fx/30_bullet.png', w: 30 }, speed: 2400, dmg: 6, hit: 'light', fx: 'zap_fire', h: 26, mz: [126, -158], muz: 1, kd: true }] },
    super: { name: 'شعاع القناع البصري', special: 'bolt', style: 'visor', dmg: 34, kd: true, on: [8, 12], mz: [14, -156], range: 1500, slow: { 5: 1.6, 6: 1.6, 7: 1.6 } }
  };
  SP['31'] = {
    // شعاع أزرق من الكفين، يطول لين يوصل الخصم (mz: مكان الكفين بالنسبة لقدمه)
    combo: { name: 'شعاع الطاقة الأزرق', special: 'bolt', style: 'ki', stop: true, dmg: 19, on: [8, 13], mz: [104, -127], range: 900, slow: { 8: 1.4, 9: 1.5, 10: 1.6, 11: 1.6, 12: 1.5 } },
    // كتارا كاتيروكي: يقفز فوق الخصم وينزل عليه (at: من فريم الإقلاع لفريم النزول، jump: أبعد مسافة)
    super: { name: 'كتارا كاتيروكي', special: 'butt', dmg: 36, at: [4, 11], reach: 150, jump: 700, lift: 120, inv: [4, 10], ai: 620, slow: { 6: 1.4, 7: 1.6, 8: 1.6, 9: 1.3, 12: 1.5 } }
  };
  SP['32'] = {
    digi: true,      // ضرباته العادية معها شرار رقمي (دوائر إلكترونية) وذيل ضوء للقبضة والرجل
    // بوابة إلكترونية تنفتح قدام الآيباد وتطلق نبضة: ثلاث إصابات (mz: مركز البوابة، on: فريمات النبضة، speed: سرعة راس النبضة)
    combo: { name: 'بوابة الشريحة الرقمية', special: 'gate', dmg: [6, 6, 7], open: 4, on: [7, 13], mz: [120, -126], speed: 3600, range: 960, ai: 720, slow: { 4: 1.3, 5: 1.4, 6: 1.4, 8: 1.3, 9: 1.5, 10: 1.6, 11: 1.6, 12: 1.5 } },
    // يصعد فوق حلقتين تلفّان عكس بعض، يضغط الشاشة، وتطلع ثلاثة أعمدة طاقة تحت الخصم (cols: [البعد عن الخصم، التأخير بالثانية])
    super: { name: 'الاختراق الكمّي', special: 'quantum', dmg: [11, 11, 14], up: 4, press: 7, lift: 135, cols: [[-105, 0.42], [105, 0.68], [0, 0.98]], reach: 138, inv: [2, 14], ai: 900, slow: { 2: 1.3, 3: 1.4, 5: 1.5, 6: 1.6, 7: 2, 8: 4, 9: 4.5, 10: 5, 11: 5, 12: 5, 13: 4, 14: 1.6 } }
  };
  SP['33'] = {
    candy: true,     // ضرباته العادية تطلع حلاوة ونجوم، ومعها ذيل وردي للقبضة والرجل
    // عربة الأدوات تطلع قدامه، يسحب الإبرة ويرميها (الضربة الأولى)، ووراها دفعتين أقلام ملونة من العربة (volley: [الفريم، الضرر، النوع])
    combo: { name: 'عربة الأدوات والإبرة', special: 'cart', dmg: [9, 5, 5], cart: [2, 13], cx: 96, volley: [[8, 'syringe', 1500, 0], [10, 'pencils', 1700, 16], [11, 'pencils', 1700, -12]], ai: 720, slow: { 3: 1.2, 4: 1.4, 5: 2.3, 6: 1.8, 7: 1.4, 8: 1.4, 9: 1.5, 10: 1.4, 11: 1.4, 12: 1.1 }, art: ['img/fx/33_cart.png', 'img/fx/33_syringe.png'] },
    // يرفع يده ويتجمع كوكب الحلاوة قطعة قطعة (form)، يرميه على الخصم، يلف عليه وينفجر، وبعده ألعاب نارية
    super: { name: 'كوكب بون بون', special: 'planet', dmg: [8, 8, 20], form: [3, 8], toss: 10, song: 'bon_song', speed: 1150, r: 122, inv: [2, 12], ai: 900, slow: { 2: 1.4, 3: 3, 4: 6, 5: 7, 6: 7, 7: 7, 8: 8, 9: 3.4, 10: 1.6, 11: 1.8, 12: 1.6 }, art: ['img/fx/33_planet.png'] }
  };
  SP['34'] = {
    ball: { src: 'img/fx/34_ball.png', d: 50, x: 110 },     // الكرة تنطط يمه طول الوقت (d: قطرها، x: بُعدها عن قدمه)
    // يرفع الكرة برجله، ينط وظهره للخصم ويضربها دبل كيك مقلوب من فوق راسه، وتنزل على الخصم شعاع كهربائي ويتكهرب (at بالثواني: رفع الكرة، الإقلاع، الضربة، النزول، النهاية)
    combo: { name: 'الدبل كيك البرقي', special: 'bicycle', dmg: [7, 3, 3, 6], at: [0.24, 0.42, 0.82, 1.34, 1.58], lift: 205, speed: 2300, ai: 820 },
    // يشوت الكرة لفوق، يجيه رونالدو من وراه، يبتسمون لبعض، ينطون مع بعض وينزلون بصيحة «سي»، والزلزال يمشي لين الخصم (gap: المسافة بينهم)
    super: { name: 'زلزال الاحتفال', special: 'siu', dmg: [9, 9, 18], lift: 185, gap: 212, speed: 1150, guest: '34_guest', ai: 1000 }
  };
  /* كومبو رشيد الإضافي: ✕ ثم □ — يمسك الخصم ويحضنه ويعضه في رقبته ثم يرميه */
  SP['11'].combo2 = { name: 'فزعنا النائم', sheet: 'hug', special: 'hug', bites: [6, 7, 8], biteDmg: 4, dmg: 14, slow: { 5: 1.5, 6: 2, 7: 2, 8: 2, 9: 1.3, 12: 1.4 } };
  SH.SPEC = SP;

  /* ---------- طاقة الضربات ----------
     لكل شخصية نوع ولون للكومبو والسوبر: fire حريق، zap كهرباء، ray إشعاع، wave موجات صوت وهواء، dark ظلام.
     الرسم نفسه في js/power.js، ولحظات الانفجار والهزة في js/engine.js. */
  SH.FXT = {
    '01': [['zap', '#46c8ff'], ['zap', '#5ad1ff']],   '02': [['ray', '#b6ff5a'], ['ray', '#9be15d']],
    '03': [['ray', '#ff8ad0'], ['fire', '#ff5a3c']],  '04': [['fire', '#ff9a2e'], ['fire', '#ffab3d']],
    '05': [['fire', '#ff6a1f'], ['fire', '#ff5a1e']], '06': [['fire', '#ff4a2e'], ['fire', '#ff3b2e']],
    '07': [['zap', '#b56bff'], ['zap', '#a04dff']],   '08': [['ray', '#4fe0ff'], ['ray', '#7dff8a']],
    '09': [['fire', '#3f9bff'], ['fire', '#ff9f3d']], '10': [['ray', '#ffd27a'], ['fire', '#ffb02e']],
    '11': [['dark', '#ff2b3d'], ['dark', '#ff3b4d']], '12': [['ray', '#c6e36b'], ['ray', '#ffd23f']],
    '13': [['ray', '#ff4b4b'], ['fire', '#ffb02e']],  '14': [['ray', '#ffe98a'], ['ray', '#ffe98a']],
    '15': [['fire', '#ff6a1f'], ['fire', '#ff4d2e']], '16': [['ray', '#9fd8ff'], ['zap', '#ffd23f']],
    '17': [['fire', '#ff9a3d'], ['fire', '#ff6a1f']], '18': [['zap', '#7fb8ff'], ['fire', '#a66bff']],
    '19': [['ray', '#ff9cc6'], ['zap', '#8fd0ff']],   '20': [['wave', '#7fe3d4'], ['fire', '#ff8a3d']],
    '21': [['zap', '#5ab0ff'], ['fire', '#ff6a1f']],  '22': [['fire', '#e09a4a'], ['ray', '#ffcf7a']],
    '23': [['wave', '#6fb6ff'], ['wave', '#4aa0ff']], '24': [['ray', '#ffcf3f'], ['ray', '#ffcf3f']],
    '25': [['ray', '#cfe0ff'], ['zap', '#b7d4ff']],   '26': [['zap', '#ff3b3b'], ['wave', '#ff5a5a']],
    '27': [['zap', '#8fa8ff'], ['zap', '#6f8cff']],   '28': [['fire', '#c98a4a'], ['dark', '#8a3cff']],
    '29': [['ray', '#ffe3a1'], ['fire', '#ffcf5a']],  '30': [['fire', '#ffb02e'], ['zap', '#ff3b3b']],
    '31': [['zap', '#4fb7ff'], ['fire', '#ff8a2e']],  '32': [['zap', '#3f8cff'], ['zap', '#9a55ff']],
    '33': [['ray', '#3fd0ee'], ['ray', '#ff4fae']],   '34': [['zap', '#58c8ff'], ['fire', '#ffc52e']]
  };
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const themes = {};
  SH.themeOf = (id, sup) => {        // k: النوع، c: اللون، l: الفاتح، d: الغامق
    const key = id + (sup ? 's' : 'c'); if (themes[key]) return themes[key];
    const [k, c] = (SH.FXT[id] || [['ray', '#ffd23f'], ['ray', '#ffd23f']])[sup ? 1 : 0];
    return themes[key] = { k, c, l: mix(c, '#ffffff', 0.6), d: mix(c, '#140418', 0.62) };
  };
})(window.SH);
