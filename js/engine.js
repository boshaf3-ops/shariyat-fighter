/* المعهد فايتر (ALMAHAD FIGHTER) — محرك القتال (بدون واجهة؛ يعمل في المتصفح وفي Node للاختبار).
   الخطوة الثابتة 1/60 ثانية. آلية الحركة (مشي، ركض، نطّة ورا، قفز بجاذبية، انحناء ودفاع، طيحة بعد 5 ضربات،
   سرعة الضرب على سرعة الضغط، كومبو □ ثم ✕، السوبر بالطاقة) مأخوذة من لعبة المجلس فايتر. المحرك نفسه جديد. */
(function (root) {
'use strict';
const SH = root.SH, C = SH.C, S = C.S, BB = root.SH_BB || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HALF = 38, H_STAND = 285, H_CROUCH = 175;
const GRAV = 4100, JUMP_VY = 1290, JUMP_RATE = 1.05, JUMP_H = 340;     // قفزة: تدوم 0.83 ثانية وأعلى نقطة ~200
const NOSE_LEN = [0, 0, 0, 0.04, 0.12, 0.28, 0.48, 0.72, 0.9, 1, 1, 0.75, 0.45, 0.16, 0, 0];
const IN0 = { left: 0, right: 0, up: 0, down: 0, pup: 0, pl: 0, pk: 0, ps: 0, pleft: 0, pright: 0, run: 0, analog: 0, lean: 0 };
const bbAt = (key, frame) => { const b = BB[key]; return b && b.bb[clamp(frame, 1, 16) - 1]; };
// زلزال الاحتفال: متى يصير كل شي (بالثواني)
const SIU = { kick: 0.14, arrive: 1.28, look: 1.42, smile: 1.62, front: 2.44, crouch: 2.56, jump: 2.74, land: 3.52, free: 4.35, stand: 4.62, end: 5.1 };
const jumpDir = inp => inp.lean || (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

class Fighter {
  constructor(slot, id, human) {
    this.slot = slot; this.id = id; this.human = human;
    this.reset(0, 1);
  }
  reset(x, face) {
    this.x = x; this.y = 0; this.vx = 0; this.face = face;
    this.maxHp = C.LAYER * C.LAYERS; this.hp = this.maxHp; this.energy = 0; this.supers = 0; this.hurtAt = -99; this.state = 'idle'; this.t = 0; this.animT = 0;
    this.action = null; this.stun = 0; this.guard = false; this.low = false; this.invuln = 0; this.flash = 0;
    this.buffer = null; this.pending = null; this.hits = 0; this.hitTimer = 0; this.chain = 0;
    this.tapAt = -9; this.tapRate = 1; this.tapDir = 0; this.tapT = -9; this.walkDir = 0;
    this.ball = null; this.jumpT = 0; this.jumpVx = 0; this.airAtk = null; this.airUsed = false; this.held = null; this.burn = 0; this.hot = 0; this.zap = 0; this.hurtT = 0; this.fallDir = 1; this.kdPow = 1;
  }
  get air() { return this.y > 2; }
  get h() { return this.state === 'crouch' || (this.action && this.action.r && this.action.r.low) || this.guard && this.low ? H_CROUCH : H_STAND; }
}

class Match {
  /* opts: {p1:{id,human}, p2:{id,human}, stage, training, difficulty, rounds, time, rand} */
  constructor(o) {
    this.rand = o.rand || Math.random; this.training = !!o.training; this.difficulty = o.difficulty || 'normal';
    this.winsNeeded = o.rounds || C.ROUNDS; this.roundTime = o.time || C.ROUND_TIME;
    this.f = [new Fighter(0, o.p1.id, !!o.p1.human), new Fighter(1, o.p2.id, !!o.p2.human)];
    this.score = [0, 0]; this.round = 0; this.winner = -1;
    this.ev = []; this.fx = []; this.proj = []; this.ents = [];
    this.now = 0; this.hitstop = 0; this.freeze = 0; this.shake = 0; this.cut = null; this.dim = 0; this.punch = null; this.glare = null; this.lvl = 0; this.th = null; this.cam = (C.WORLD - C.W) / 2;
    this.ai = [{ t: 0, hold: 0, guard: 0, plan: null }, { t: 0, hold: 0, guard: 0, plan: null }];
    this.phase = 'ready'; this.pt = 0; this.timer = this.roundTime; this.superBy = -1; this.superName = '';
    this.noAI = !!o.noAI; this.noRevive = !!o.noRevive; 
    // الدوري: الشيخ صالح ينهزم عادي من الكل إلا من مروان (30). برّه الدوري ما ينهزم من أحد
    this.duel = !!o.cup && [o.p1.id, o.p2.id].sort().join() === '14,30'; this.lastOn = !o.cup || this.duel; this.stage = o.stage || 'primary_religious_institute';
    this.startRound();
  }
  emit(n, d) { this.ev.push(Object.assign({}, d || {}, { n })); }
  players() { return this.f; }

  startRound() {
    this.round++; this.f[0].reset(480, 1); this.f[1].reset(1184, -1);
    this.proj.length = 0; this.ents.length = 0; this.fx.length = 0;
    this.phase = 'ready'; this.pt = 0; this.timer = this.roundTime; this.hitstop = 0; this.freeze = 0; this.cut = null; this.punch = null; this.glare = null; this.focus = null;
    this.emit('round', { num: this.round, last: this.score[0] === this.winsNeeded - 1 && this.score[1] === this.winsNeeded - 1 });
  }
  busy(f) { return ['attack', 'hit', 'block', 'fall', 'down', 'getup', 'ko', 'land', 'win', 'backdash', 'held'].includes(f.state); }
  rateOf(f) { return this.now - f.tapAt < C.TAP_GAP ? f.tapRate : 1; }
  tap(f) {
    f.tapRate = f.human ? clamp(C.TAP_REF / Math.max(0.01, this.now - f.tapAt), 1, C.TAP_MAX) : 1; f.tapAt = this.now;
    if (f.state === 'attack' && f.action && f.action.kind === 'basic') f.action.rate = f.tapRate;
  }

  /* ---------- بدء الضربات ---------- */
  begin(f, name, force) {
    if (this.phase !== 'fight' && !this.training) return false;
    if (f.hp <= 0 || f.air || f.state === 'jump') return false;
    if (!force && this.busy(f)) return false;
    const o = this.f[1 - f.slot];
    let a;
    if (SH.BASIC[name]) {
      const r = SH.BASIC[name];
      a = { name, kind: 'basic', r, key: f.id + '_' + r.sheet, fps: 18, spd: C.BASE_SPEED * r.speed, rate: this.rateOf(f), t: 0, frame: 1, done: {}, face: f.face };
    } else {
      const spec = SH.SPEC[f.id][name]; if (!spec) return false;
      if (name === 'super' || name === 'last') {
        if (name === 'super') { if (f.energy < C.SUPER_COST) { if (f.human) this.emit('noenergy'); return false; } f.energy = 0; f.supers++; }
        this.freeze = C.CUT; this.cut = { slot: f.slot, id: f.id, name: spec.name, t: 0 }; this.superBy = f.slot; this.superName = spec.name; this.emit('super', { slot: f.slot, name: spec.name });
      } else this.emit('combo', { slot: f.slot });
      a = { name, kind: 'special', spec, r: spec, key: f.id + '_' + (spec.sheet || name), fps: 16, spd: C.SPECIAL_SPEED, rate: 1, t: 0, frame: 1, done: {}, face: f.face, ev: {} };
      if (name === 'last') a.name = 'super';      // الضربة الأخيرة تتصرف مثل السوبر في بقية القواعد
      if (spec.inv) a.inv = spec.inv;
      if (spec.shout) this.emit('shout', { slot: f.slot, text: spec.shout });
    }
    f.state = 'attack'; f.t = 0; f.vx = 0; f.guard = false; f.buffer = null; f.action = a;
    this.emit('swing', { slot: f.slot, name: a.kind === 'basic' ? 'basic' : a.name, id: f.id });
    return true;
  }
  jump(f, dir) {
    if (this.busy(f) || f.air || (f.state === 'jump' && f.jumpT < 13 / 16)) return false;      // بدا النطة: أي ضغطة مكررة ما ترجعه لبدايتها
    return this.leap(f, dir, 0);
  }
  leap(f, dir, t0) {
    f.upLock = true; f.state = 'jump'; f.t = 0; f.jumpT = t0; f.again = t0 > 0; f.y = 0; f.airAtk = null; f.airUsed = false; f.jumpVx = dir * (f.runJump ? 450 : 330); f.runJump = false; f.guard = false; f.buffer = null;
    this.emit('jump', { slot: f.slot });
    return true;
  }
  handlePress(f, inp) {
    if (this.freeze > 0) return;
    const a = f.state === 'attack' && f.action;
    if (a && a.kind === 'special') { f.pending = null; return; }     // الكومبو والسوبر إذا انطلقوا يكملون للآخر
    if (f.state === 'jump' && (inp.pl || inp.pk) && !f.airAtk && !f.airUsed && f.jumpT > 0.1 && f.jumpT < 0.85) {      // ضربة هوائية: بوكس أو رفسة وأنت فوق
      f.airUsed = true; f.airAtk = { kind: inp.pk ? 'kick' : 'light', t: 0, frame: 5, hit: false };
      this.tap(f); this.emit('swing', { slot: f.slot, name: 'basic', id: f.id }); return;
    }
    if (inp.ps) { this.begin(f, 'super', true); return; }
    if (inp.pup) { const dir = jumpDir(inp); if (!this.jump(f, dir) && this.busy(f)) f.buffer = { name: 'jump', t: f.human ? 0.3 : 0.18, dir }; }
    const press = move => { if (!this.begin(f, move)) { if (this.busy(f) || f.air || (f.human && f.state === 'jump')) f.buffer = { name: move, t: f.human ? 0.3 : 0.18 }; } };
    if (inp.pl || inp.pk) this.tap(f);
    const sp2 = SH.SPEC[f.id] && SH.SPEC[f.id].combo2;
    if (sp2 && inp.pc2 && !f.air) { f.pending = null; f.pendingK = null; this.begin(f, 'combo2', true); return; }
    if (inp.pk) f.pendingK = this.now;
    if (sp2 && inp.pl && f.pendingK != null && this.now - f.pendingK <= C.COMBO_WINDOW && this.now - f.pendingK > 0.001 && !f.air) { f.pending = null; f.pendingK = null; this.begin(f, 'combo2', true); return; }
    if (inp.pl) f.pending = this.now;
    if (inp.pk && f.pending != null) {
      const ok = this.now - f.pending <= C.COMBO_WINDOW && !f.air; f.pending = null;
      if (ok) { f.pendingK = null; this.begin(f, 'combo', true); return; }
    }
    if (inp.pl) press(inp.down ? 'heavy' : 'light');
    if (inp.pk) press(inp.down ? 'low' : 'kick');
  }
  runBuffer(f) {
    if (!f.buffer) return;
    const b = f.buffer; f.buffer = null;
    if (b.name === 'jump') this.jump(f, b.dir); else this.begin(f, b.name);
  }

  /* ---------- الإصابات ---------- */
  front(a, b, face) { const d = b.x - a.x; return (d === 0 ? 1 : Math.sign(d)) === face; }
  blocking(t) { return t.guard && !t.air && t.state !== 'attack' && t.state !== 'hit' && t.state !== 'fall' && t.state !== 'held'; }
  vulnerable(t) { return t.hp > 0 && t.invuln <= 0 && !['fall', 'down', 'getup', 'ko', 'held', 'win'].includes(t.state); }
  /* r: {dmg, push, stun, kd, launch, sfx, special, unblockable, gain, hot, burn, hit pos} */
  /* السوبر ينشحن بالضربات بس وعلى قد ضررها، وبحد أقصى 3 مرات في الجولة */
  charge(f, v) { if (this.training || f.supers < C.SUPER_MAX) f.energy = clamp(f.energy + v, 0, 100); }
  strike(att, tgt, r) {
    if (!this.vulnerable(tgt)) return false;
    const dir = Math.sign(tgt.x - att.x) || att.face;
    const blocked = this.blocking(tgt) && !r.unblockable;
    let dmg = r.dmg; if (blocked) dmg = Math.max(1, Math.round(dmg * 0.25));
    const real = Math.min(dmg, tgt.hp);
    if (this.duel && att.id === '14' && !blocked) dmg = Math.max(dmg, tgt.hp <= C.DUEL_END ? tgt.hp : Math.ceil(tgt.hp / 2));       // كل ضربة من الشيخ صالح تاكل نص دم مروان، والرابعة تقضي عليه
    if (this.duel && att.id === '30') { att.hp = Math.max(1, att.hp - Math.ceil(real * C.DUEL_BACK)); att.flash = 0.10; att.hurtAt = this.now; }      // ومروان كل ما ضربه ينقص من دمه هو بعد شوية
    tgt.hp = Math.max(0, tgt.hp - dmg); tgt.flash = 0.10; tgt.hurtAt = this.now;
    if (tgt.hp <= 0 && tgt.id === '14' && !r.noLast && this.lastStandOK(tgt, att)) { this.lastStand(tgt, att); return true; }   // الشيخ صالح ما ينهزم (إلا بالدوري من غير مروان)
    if (!(r.special && this.lvl === 2 || att.action && att.action.name === 'super')) this.charge(att, real * C.EN_HIT);       // ضربات السوبر نفسه ما تشحن
    this.charge(tgt, Math.min(real, 40) * C.EN_HURT);
    const hy = r.hy != null ? r.hy : (tgt.y + (tgt.h * 0.62));
    const hx = tgt.x - dir * 16;
    if (blocked) {
      tgt.chain = 0; tgt.state = 'block'; tgt.t = 0; tgt.stun = r.special ? 0.3 : 0.18; tgt.vx = dir * (r.push || 24) * 5; tgt.action = null; if (tgt.state !== 'fall') tgt.vy = 0;
      this.emit('block', { slot: tgt.slot, x: hx, y: hy });
      this.addFx('spark', hx, hy, { life: 0.22, sc: 0.8, col: '#9bd8ff' });
      this.hitstop = Math.max(this.hitstop, 0.03);
      return true;
    }
    tgt.hits++; tgt.hitTimer = 1.2; if (tgt.hits >= 2) this.emit('hits', { slot: att.slot, cnt: tgt.hits });
    const low = att.action && att.action.r && att.action.r.low;
    tgt.action = null; tgt.buffer = null; tgt.pending = null;
    let kd;
    if (!r.special) { tgt.chain++; kd = tgt.chain >= C.KD_HITS || tgt.air; } else kd = !!r.kd;
    if (tgt.hp <= 0) kd = true;
    this.emit('hit', { slot: tgt.slot, by: att.slot, x: hx, y: hy, dmg, sfx: r.sfx || 'light', heavy: dmg >= 9 || kd, id: tgt.id });
    this.addFx('spark', hx, hy, { life: 0.28, sc: clamp(0.7 + dmg / 20, 0.8, 1.9), col: r.col || '#fff3a6' });
    if (r.hot) { tgt.hot = 1.4; }
    if (r.burn) { tgt.burn = 1.6; }
    this.hitstop = Math.max(this.hitstop, r.hs || (kd ? 0.09 : dmg >= 9 ? 0.06 : 0.035));
    if (r.shake) this.shake = Math.max(this.shake, r.shake);
    if (r.special && this.lvl) this.impact(hx, hy, this.lvl === 2 && kd ? 3 : this.lvl, dir, this.th);
    if (SH.SPEC[att.id].candy && !r.special) this.candyHit(att, hx, att.air ? tgt.y + tgt.h * 0.9 : tgt.y + (low ? 126 : 203), dmg >= 9 ? 1 : 0);
    if (SH.SPEC[att.id].digi) this.digiHit(att, hx, r.special ? hy : att.air ? tgt.y + tgt.h * 0.9 : tgt.y + (low ? 126 : 203), r.special ? 2 : dmg >= 9 ? 1 : 0);      // نفس ارتفاع القبضة أو القدم
    if (kd) this.knockdown(tgt, dir, r.launch || (tgt.hp <= 0 ? 1.2 : 1), r.push);
    else { tgt.state = 'hit'; tgt.t = 0; tgt.stun = r.stun || 0.3; tgt.vx = dir * (r.push || 24) * 5; tgt.y = Math.max(0, tgt.y); tgt.vy = 0; tgt.hurtT = 0; }
    return true;
  }
  lastStandOK(f, o) { return this.lastOn && !!(SH.SPEC[f.id] && SH.SPEC[f.id].last) && (this.phase === 'fight' || this.training) && o && o.hp > 0; }
  // الشيخ صالح نور: لما يوصل للهزيمة يطلق ضربة شاملة تغطي الشاشة وتقضي على الخصم مهما كانت صحته
  lastStand(f, att) {
    f.hp = 1; f.lastRound = this.round; f.energy = 100;
    f.state = 'idle'; f.stun = 0; f.y = 0; f.vy = 0; f.vx = 0; f.chain = 0; f.hits = 0; f.guard = false; f.held = null; f.buffer = null; f.pending = null; f.action = null; f.burn = 0; f.hot = 0; f.zap = 0; f.invuln = 6;
    if (att && att.state === 'attack') { att.state = 'idle'; att.action = null; att.vx = 0; }
    this.ents.forEach(e => { if (e.song) this.emit('sfxstop', { s: e.song }); });
    this.proj.length = 0; this.ents.length = 0; this.hitstop = 0;
    this.begin(f, 'last', true);
  }
  knockdown(t, dir, power, push) {
    t.state = 'fall'; t.t = 0; t.stun = 0; t.guard = false; t.chain = 0; t.action = null; t.held = null;
    t.vy = 430 * power; t.vx = dir * (270 + (push || 0) * 1.2) * power; t.y = Math.max(t.y, 1); t.fallDir = dir; t.face = -dir; t.kdPow = power;
    this.shake = Math.max(this.shake, 4);
  }
  /* ---------- قوة الضربات الخاصة: وهج وشرار وانفجار وهزة ----------
     lv: 1 كومبو، 2 ضربة من السوبر، 3 الضربة الأخيرة من السوبر. th: نوع ولون الطاقة (SH.themeOf) */
  sparks(x, y, n, sp, th, up) {
    for (let i = 0; i < n; i++) { const a = this.rand() * 6.283, v = sp * (0.35 + this.rand() * 0.8); this.addFx('spk', x, y, { life: 0.26 + this.rand() * 0.34, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + (up || 90), g: 1300, w: 3 + this.rand() * 4, th }); }
  }
  impact(x, y, lv, dir, th) {
    th = th || SH.themeOf('14');
    this.sparks(x, y, [0, 12, 12, 34][lv], [0, 560, 620, 980][lv], th);
    if (lv === 3) this.addFx('pow', x, y, { life: 0.66, sc: 1.9, th, seed: this.rand() * 99, bk: 1 });          // الكبير ورا المقاتلين، والوميض الصغير قدامهم
    this.addFx('pow', x, y, { life: [0, 0.38, 0.36, 0.16][lv], sc: [0, 1.05, 0.95, 1.1][lv], th, seed: this.rand() * 99, star: lv === 3 ? 1 : 0 });
    this.addFx('ring', x, y, { life: 0.3, sc: lv === 3 ? 2.2 : 1.05, col: th.l });
    this.hitstop = Math.max(this.hitstop, [0, 0.07, 0.06, 0.17][lv]);
    this.shake = Math.max(this.shake, [0, 9, 11, 24][lv]);
    if (lv < 3) return;
    this.addFx('rays', x, y, { life: 0.5, sc: 1.2, th, seed: this.rand() * 99, bk: 1 });
    this.addFx('gwave', x, 0, { life: 0.6, sc: 1, th, bk: 1 });
    for (let i = 0; i < 8; i++) this.addFx('rock', x, 10, { life: 0.8, vx: (this.rand() - 0.5) * 620, vy: 260 + this.rand() * 420, g: 1700, w: 7 + this.rand() * 9, spin: (this.rand() - 0.5) * 14 });
    this.punch = { x, y, t: 0, life: 0.34, a: 0.09 }; this.glare = { t: 0, life: 0.2, a: 0.5, col: th.l };
  }
  /* إصابة بوشافع: دائرة إلكترونية تنفجر من مكان الضربة (lv: 0 خفيفة، 1 ثقيلة، 2 من الكومبو أو السوبر) */
  digiHit(f, x, y, lv) {
    const th = SH.themeOf(f.id, lv === 2 && this.lvl === 2);
    this.addFx('digi', x, y, { life: [0.36, 0.42, 0.46][lv], sc: [0.8, 1.05, 1.2][lv], lv, th, seed: this.rand() * 999 });
    if (lv === 2) return;
    this.sparks(x, y, lv ? 18 : 11, lv ? 720 : 540, th); this.addFx('ring', x, y, { life: 0.26, sc: lv ? 1.1 : 0.8, col: th.l });
    this.hitstop = Math.max(this.hitstop, lv ? 0.075 : 0.05); this.shake = Math.max(this.shake, lv ? 9 : 5);
  }
  /* إصابة القوتي: فرقعة حلاوة ونجوم من مكان الضربة */
  candyHit(f, x, y, lv) {
    const th = SH.themeOf(f.id, true); this.addFx('bonpop', x, y, { life: lv ? 0.42 : 0.34, sc: lv ? 1.15 : 0.85, th, seed: this.rand() * 999 });
    this.candies(x, y, lv ? 9 : 6, lv ? 460 : 340); this.emit('sfx', { s: 'bon_pop', slot: f.slot });
    this.hitstop = Math.max(this.hitstop, lv ? 0.07 : 0.045); this.shake = Math.max(this.shake, lv ? 8 : 4);
  }
  /* حلاوة تتطاير: مصاص، بونبون مغلف، نجمة، كرة علك (c: النوع واللون) */
  candies(x, y, n, sp, up, o) { for (let i = 0; i < n; i++) { const a = this.rand() * 6.283, v = sp * (0.35 + this.rand() * 0.8); this.addFx('candy', x, y, Object.assign({ life: 0.6 + this.rand() * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + (up == null ? 160 : up), g: 1100, w: 11 + this.rand() * 9, c: Math.floor(this.rand() * 24), rot: this.rand() * 6.283, spin: (this.rand() - 0.5) * 18 }, o || {})); } }
  /* نزلة على الأرض: انفجار وموجة أرضية وشقوق وصخور */
  quake(x, th, sc) {
    // الانفجار الكبير ورا الشخصية عشان تبقى واضحة، وانفجارات أصغر قدام على الأطراف
    [[0, 120, 1.9, 0, 1], [-150, 80, 1.25, 0.05, 1], [155, 85, 1.3, 0.08, 1], [0, 250, 1.2, 0.13, 1], [-175, 24, 0.62, 0.03, 0], [180, 26, 0.66, 0.07, 0], [-70, 330, 0.7, 0.2, 1], [85, 300, 0.75, 0.17, 1]].forEach(([dx, y, s, d, bk]) => this.addFx('pow', x + dx * sc, y, { t: -d, life: 0.7, sc: s * sc, th, seed: this.rand() * 99, fire: 1, bk }));
    this.addFx('rays', x, 60, { life: 0.5, sc: 1.4 * sc, th, seed: this.rand() * 99, bk: 1 });
    this.addFx('gwave', x, 0, { life: 0.7, sc: 1.25 * sc, th, bk: 1 }); this.addFx('gwave', x, 0, { t: -0.12, life: 0.7, sc: 0.8 * sc, th, bk: 1 });
    this.addFx('crack', x, 0, { life: 1.7, sc, th, bk: 1, seed: Math.floor(this.rand() * 9999) });
    for (let i = 0; i < 18; i++) this.addFx('rock', x + (this.rand() - 0.5) * 120, 8, { life: 0.95, vx: (this.rand() - 0.5) * 900, vy: 320 + this.rand() * 560, g: 1750, w: 7 + this.rand() * 13, spin: (this.rand() - 0.5) * 16 });
    for (let i = 0; i < 8; i++) this.addFx('dust', x + (i - 3.5) * 46, 6, { life: 0.7, sc: 1.5, vx: (i - 3.5) * 90 });
    this.sparks(x, 30, 34, 900, th, 260);
    this.hitstop = Math.max(this.hitstop, 0.13); this.shake = Math.max(this.shake, 30);
    this.punch = { x, y: 40, t: 0, life: 0.42, a: 0.12 }; this.glare = { t: 0, life: 0.22, a: 0.6, col: th.l };
  }
  /* لحظة رجوع الشاشة بعد لقطة الوجه: وهج يطلع من الشخصية */
  ignite(f) {
    const th = SH.themeOf(f.id, true);
    this.addFx('ring', f.x, 150, { life: 0.4, sc: 2.2, col: th.l }); this.addFx('gwave', f.x, 0, { life: 0.5, sc: 0.7, th, bk: 1 });
    for (let i = 0; i < 22; i++) this.addFx('spk', f.x + (this.rand() - 0.5) * 130, this.rand() * 60, { life: 0.35 + this.rand() * 0.35, vx: (this.rand() - 0.5) * 200, vy: 380 + this.rand() * 560, g: 300, w: 3 + this.rand() * 4, th });
    this.shake = Math.max(this.shake, 12);
  }
  addFx(k, x, y, o) { this.fx.push(Object.assign({ k, x, y, t: 0, life: 0.4 }, o || {})); }

  /* ضرب قريب: كل الحركات القريبة تقيس المدى من رسم الملف نفسه (أقصى امتداد لليد أو الرجل أو طبقة المؤثر في فريم الإصابة) */
  reachOf(f, a, frame, wide) {
    let m = 0;
    const p = bbAt(a.key, frame), x = bbAt(a.key + '_fx', frame);
    if (p) m = Math.max(m, p[2]); if (x) m = Math.max(m, x[2]);
    if (wide) { const w = bbAt(a.key + '_fx', frame); if (w) m = Math.max(m, w[2]); }
    return Math.max(110, m * S);
  }
  meleeTest(att, tgt, reach, opt) {
    opt = opt || {};
    if (!this.vulnerable(tgt)) return false;
    const dx = (tgt.x - att.x) * att.face, ady = Math.abs(tgt.x - att.x);
    if (opt.aura) { if (ady > opt.aura + HALF) return false; }
    else if (dx < -26 || dx > reach + HALF) return false;
    const dy = tgt.y - att.y;
    if (opt.low && tgt.y > 90) return false;
    if (opt.high && tgt.h < 200 && tgt.y < 40) return false;
    if (Math.abs(dy) > 190) return false;
    return true;
  }

  /* ---------- المقذوفات ---------- */
  spawnProj(f, sh, a) {
    const spec = sh;
    let mx, my;
    if (spec.mz) { mx = spec.mz[0]; my = spec.mz[1]; }
    else { const b = bbAt(a.key + '_fx', spec.f) || bbAt(a.key + '_fx', spec.f + 1); if (b) { mx = (b[0] + b[2]) / 2; my = (b[1] + b[3]) / 2; } else { mx = 80; my = -120; } }
    const face = f.face;
    const p = {
      owner: f.slot, id: f.id, x: f.x + face * mx * S, y: -my * S + (spec.y || 0), vx: face * spec.speed, vy: spec.vy ? -spec.vy : 0, g: spec.g || 0,
      face, spr: spec.spr, dmg: spec.dmg, hit: spec.hit, h: spec.h || 50, w: Math.max(36, (spec.spr.w || 80) * 0.5), kd: !!spec.kd, age: 0, life: 3,
      x0: f.x + face * mx * S, trail: spec.trail, pierce: !!spec.pierce, burn: !!spec.burn, ground: !!spec.ground, floor: !!spec.floor, pop: !!spec.pop, drip: !!spec.drip, glow: spec.glow, hearts: !!spec.hearts,
      big: !!spec.big, ball: !!spec.ball, dust: !!spec.dust, fxn: spec.fx, hitSet: {}, sp: spec.spr, seed: this.rand() * 6.28,
      lv: a.name === 'super' ? 2 : 1, th: SH.themeOf(f.id, a.name === 'super')
    };
    if (p.floor) { p.y = (p.h) / 2 + 4; }
    if (spec.range) p.limit = f.x + face * spec.range;
    if (spec.push) p.push = spec.push; if (spec.candy) p.candy = spec.candy;
    // الخصم ملاصق: المقذوف يطلع من عنده بدل ما يعدّيه (الشخصيات 19–30)
    if (+f.id >= 19) { const o = this.f[1 - f.slot], d = (o.x - f.x) * face; if (d > -20 && d < mx * S) p.x = o.x; }
    this.proj.push(p);
    if (spec.muz) this.addFx('img', p.x, p.y, { src: 'img/fx/13_muzzle_flash.png', w: 96, life: 0.12, face, fade: 1 });
    if (spec.fx) this.emit('sfx', { s: spec.fx, slot: f.slot });
    if (spec.last || spec.f) this.emit('shot', { slot: f.slot, id: f.id });
  }
  updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i]; if (!p) continue; p.age += dt; if (p.tor) { if (this.updateTorrent(p, dt)) this.proj.splice(i, 1); continue; }     // الضربة الأخيرة للشيخ صالح تمسح المقذوفات أثناء اللفة
      p.x += p.vx * dt;
      if (p.g) { p.vy += p.g * dt; p.y -= p.vy * dt; }
      let dead = p.age > p.life || p.x < -200 || p.x > C.WORLD + 200 || p.limit != null && (p.x - p.limit) * p.face > 0;
      if (p.g && p.y <= 6) { dead = true; this.addFx('dust', p.x, 4, { life: 0.4, sc: 1 }); }
      if (p.burn && this.rand() < 0.9) this.addFx('ember', p.x - p.face * 30, p.y + (this.rand() - 0.5) * 30, { life: 0.5, vx: -p.face * (60 + this.rand() * 120), vy: 40 + this.rand() * 90, col: p.glow || (this.rand() < 0.5 ? '#ffb02e' : '#ff5a1e') });
      if (p.sp.kind !== 'dwave' && this.rand() < 0.3 + p.lv * 0.2) this.addFx('spk', p.x - p.face * 20, p.y + (this.rand() - 0.5) * Math.min(90, p.h), { life: 0.3, vx: -p.face * (60 + this.rand() * 260), vy: (this.rand() - 0.4) * 240, g: 500, w: 3 + this.rand() * 3, th: p.th });
      if (p.drip && this.rand() < 0.7) this.addFx('drop', p.x, p.y + 10, { life: 0.5, vx: (this.rand() - 0.5) * 80, vy: 20, col: '#d08a3a' });
      if (p.hearts && this.rand() < 0.3) this.addFx('heart', p.x, p.y + 20, { life: 0.6, vx: 0, vy: 60 });
      if (!dead) {
        const t = this.f[1 - p.owner], att = this.f[p.owner];
        if (this.vulnerable(t) && !p.hitSet[t.slot]) {
          const lo = t.y, hi = t.y + t.h;
          const ok = Math.abs(p.x - t.x) < HALF + p.w * 0.5 && p.y + p.h * 0.4 > lo && p.y - p.h * 0.4 < hi && !(p.ground && t.y > 130);
          if (ok) {
            p.hitSet[t.slot] = true; this.lvl = p.lv; this.th = p.th;
            const r = { dmg: p.dmg, push: p.push || (p.big ? 60 : 36), stun: 0.4, kd: p.kd, special: true, sfx: p.hit === 'big' ? 'big' : 'light', burn: p.burn, hy: p.y, col: p.glow };
            this.strike(att, t, r);
            if (p.burn) { for (let k = 0; k < 14; k++) this.addFx('ember', p.x, p.y, { life: 0.7, vx: (this.rand() - 0.5) * 360, vy: 120 + this.rand() * 260, col: p.glow || (this.rand() < 0.5 ? '#ffd23f' : '#ff5a1e') }); this.addFx('ring', p.x, p.y, { life: 0.4, sc: 1.4, col: p.glow || '#ff8a3d' }); this.emit('sfx', { s: 'boom', slot: att.slot }); }
            if (p.candy) { this.candies(p.x, p.y, p.candy, 420); this.addFx('bonpop', p.x, p.y, { life: 0.4, sc: p.candy > 6 ? 1.2 : 0.85, th: p.th, seed: p.seed * 99 }); this.emit('sfx', { s: 'bon_pop', slot: att.slot }); }
            if (p.ball) this.addFx('ballboom', p.x, p.y, { life: 0.35, sc: 1 });
            if (p.pop) { this.addFx('img', p.x, p.y, { src: 'img/fx/01_bubble_burst.png', w: 130, life: 0.32, noflip: 1, grow: 0.5 }); this.addFx('ring', p.x, p.y, { life: 0.28, sc: 0.9, col: '#6ec8ff' }); }
            if (!p.pierce) dead = true;
          }
        }
      }
      if (dead) this.proj.splice(i, 1);
    }
  }

  /* ضربة هوائية: تستعمل فريمات البوكس والرفسة الموجودة وهو فوق */
  runAirAttack(f, o, dt) {
    const A = f.airAtk, r = SH.BASIC[A.kind === 'kick' ? 'kick' : 'light'];
    A.t += dt; A.frame = clamp(5 + Math.floor(A.t / 0.26 * 7), 5, 12);
    if (!A.hit && A.frame >= 8 && A.frame <= 10 && this.vulnerable(o)) {
      const dx = (o.x - f.x) * f.face;
      if (dx > -26 && dx < r.reach + 20 + HALF && f.y < o.y + o.h * 1.12 && f.y > o.y - 90) {
        A.hit = true; this.strike(f, o, { dmg: r.dmg, push: r.push, stun: r.stun, sfx: r.sfx, gain: r.gain });
      }
    }
    if (A.t > 0.3) f.airAtk = null;
  }

  /* ---------- حدث الحركة الخاصة (كل فريم) ---------- */
  runAction(f, o, a, dt) {
    const spec = a.spec, r = a.r;
    // ---- التقدم بالزمن ----
    let adv = dt * a.rate * a.spd;
    if (spec && spec.slow && spec.slow[a.frame]) adv /= spec.slow[a.frame];
    if (a.hold) adv = 0;
    a.t += adv;
    const frame = clamp(Math.floor(a.t * a.fps) + 1, 1, 16);
    if (a.special === 'skeleton' && a.frame <= 10 && frame > 10 && !a.skelDone) { a.t = 10 * (1 / a.fps) - 0.0001; a.hold = true; a.holdT = 0; }
    a.frame = a.hold ? 10 : frame;
    if (a.hold) { a.holdT += dt; f.invuln = Math.max(f.invuln, 0.1); if (a.skelDone || a.holdT > 2.2) { a.hold = false; a.t = 10 / a.fps; } }
    const fr = a.frame;
    if (a.inv && fr >= a.inv[0] && fr <= a.inv[1]) f.invuln = Math.max(f.invuln, 0.08);

    if (a.kind === 'basic') {
      if (!a.done.h && fr >= r.f[0] && fr <= r.f[1]) {
        const reach = Math.min(this.reachOf(f, a, fr), r.reach + 40) ;
        if (this.meleeTest(f, o, Math.max(reach, r.reach * 0.8), { low: false })) { a.done.h = true; this.strike(f, o, { dmg: r.dmg, push: r.push, stun: r.stun, sfx: r.sfx, gain: r.gain, hs: undefined }); }
        else if (fr >= r.f[1]) a.done.h = 'miss';
      }
      if (!a.whiffed && fr > r.f[1] && !a.done.h) { a.whiffed = true; this.emit('whiff', { slot: f.slot }); }
    } else {
      this.runSpecial(f, o, a, fr, dt);
    }
    if (a.t * a.fps >= 16) { this.endAction(f); return; }
    if (a.kind === 'basic' && a.t * a.fps > 16 * 0.62 && f.buffer && f.buffer.name !== 'jump') { f.state = 'idle'; f.action = null; const b = f.buffer; f.buffer = null; this.begin(f, b.name); }
  }
  endAction(f) {
    f.state = 'idle'; f.action = null; f.animT = 0; this.runBuffer(f);
  }

  runSpecial(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face, sup = a.name === 'super';
    this.lvl = sup ? 2 : 1; this.th = SH.themeOf(f.id, sup);
    if (!a.flying && fr < 15 && !(spec.special === 'vehicle' && fr >= spec.hide[0]) && this.rand() < (sup ? 0.75 : 0.35))          // وهج يصعد من حوله وهو يضرب
      this.addFx('mote', f.x + (this.rand() - 0.5) * 170, this.rand() * 200, { life: 0.45 + this.rand() * 0.3, vx: (this.rand() - 0.5) * 50, vy: 150 + this.rand() * 230, w: sup ? 9 : 6, th: this.th, bk: this.rand() < 0.6 ? 1 : 0 });
    if (spec.cry && fr >= spec.cry[0] && !a.ev.cry) {                      // صرخة لحظة ما يفتح فمه
      a.ev.cry = 1; this.emit('sfx', { s: spec.cry[1], slot: f.slot }); this.shake = Math.max(this.shake, sup ? 16 : 7);
      this.addFx('rays', f.x + face * 26 * S, 172 * S, { life: 0.4, sc: sup ? 1 : 0.5, th: this.th, seed: 7 });
    }
    if (spec.roar && fr >= spec.roar[0] && fr <= spec.roar[1]) {            // الصرخة مستمرة: حلقات صوت من الفم واهتزاز
      this.shake = Math.max(this.shake, 6); a.roarT = (a.roarT || 0) - dt;
      if (a.roarT <= 0) { a.roarT = 0.13; this.addFx('sonic', f.x + face * 30 * S, 172 * S, { life: 0.55, sc: 1, face, th: this.th }); this.addFx('dust', f.x + (this.rand() - 0.5) * 200, 4, { life: 0.5, sc: 1, vx: (this.rand() - 0.5) * 260 }); }
    }
    // أول فريم: تهيئة
    if (spec.special && !a.init) {
      a.init = true; a.special = spec.special;
      if (spec.special === 'vehicle') a.veh = { off: 0, stopped: false, hit: false };
      if (spec.special === 'wolves') a.wolves = 0;
      if (spec.special === 'skeleton') { a.skel = null; }
    }
    // حركة أمامية (ركض داخل الحركة)
    if (spec.run && spec.special !== 'vehicle') {
      const [r0, r1, v] = spec.run;
      if (fr >= r0 && fr <= r1 && (v < 0 || Math.abs(o.x - f.x) > 90)) f.x = clamp(f.x + face * v * dt, C.LEFT, C.RIGHT);
    }
    // مقذوفات
    if (spec.shots) spec.shots.forEach((sh, i) => { if (!a.ev['s' + i] && fr >= sh.f) { a.ev['s' + i] = 1; this.spawnProj(f, sh, a); } });
    // إصابات قريبة
    if (spec.hits) spec.hits.forEach((h, i) => {
      if (a.ev['h' + i] || fr < h.f) return;
      if (fr > h.f + 1) { a.ev['h' + i] = 1; return; }
      a.ev['h' + i] = 1;
      let ok, reach = h.reachFx ? this.reachOf(f, a, fr, h.wide) : (h.reach || 200);
      if (h.aura) ok = this.meleeTest(f, o, 0, { aura: h.aura }); else ok = this.meleeTest(f, o, reach, {});
      if (ok) {
        const hy = f.y + 170;
        const kd = !!h.kd;
        this.strike(f, o, { dmg: h.dmg, push: h.push, stun: h.stun, kd, special: true, sfx: h.sfx, hot: h.hot, launch: h.launch, shake: h.shake, hy: o.y + 150 });
        if (h.bite) this.addFx('fang', o.x - face * 20, o.y + 200, { life: 0.4 });
        if (h.mist || h.pills || h.slash) this.addFx('ring', o.x, o.y + 160, { life: 0.3, sc: 1, col: '#ffffff' });
        if (h.uppercut) { o.vy = 700; o.y = 2; this.addFx('boom', o.x, o.y + 100, { life: 0.5, sc: 1.4 }); }
      }
    });
    // نقاط ثابتة بالتأثيرات
    this.specialFx(f, o, a, fr, dt);
    // ---- الحركات الخاصة ----
    switch (spec.special) {
      case 'nose': this.runNose(f, o, a, fr, dt); break;
      case 'grab': this.runGrab(f, o, a, fr, dt); break;
      case 'hug': this.runHug(f, o, a, fr, dt); break;
      case 'vehicle': this.runVehicle(f, o, a, fr, dt); break;
      case 'skeleton': this.runSkeleton(f, o, a, fr, dt); break;
      case 'wolves': this.runWolves(f, o, a, fr, dt); break;
      case 'ko': this.runKO(f, o, a, fr, dt); break;
      case 'bolt': this.runBolt(f, o, a, fr, dt); break;
      case 'torrent': this.runTorrent(f, a, fr); break;
      case 'meteors': this.runMeteors(f, o, a, fr, dt); break;
      case 'summon': this.runSummon(f, o, a, fr, dt); break;
      case 'butt': this.runButt(f, o, a, fr, dt); break;
      case 'laugh': this.runLaugh(f, o, a, dt); break;
      case 'gate': this.runGate(f, o, a, fr, dt); break;
      case 'quantum': this.runQuantum(f, o, a, fr, dt); break;
      case 'cart': this.runCart(f, o, a, fr, dt); break;
      case 'planet': this.runPlanet(f, o, a, fr, dt); break;
      case 'bicycle': this.runBicycle(f, o, a, dt); break;
      case 'siu': this.runSiu(f, o, a, dt); break;
    }
  }
  specialFx(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face;
    if (spec.pour && fr >= spec.pour[0] && fr <= spec.pour[1]) {            // شاي كرك: ينكت الماي ويطلع بخار
      const b = bbAt(a.key + '_fx', fr);
      if (b) {
        const sx = f.x + face * 40 * S, sy = 148 * S * 0.9;
        const ex = f.x + face * Math.max(150, b[2] * S);
        for (let k = 0; k < 3; k++) this.addFx('drop', sx + face * this.rand() * (ex - sx) * face, sy - this.rand() * 90, { life: 0.7, vx: face * (180 + this.rand() * 260), vy: 60 + this.rand() * 160, col: this.rand() < 0.5 ? '#b8691f' : '#e0a24a', g: 1500 });
        if (this.rand() < 0.8) this.addFx('steam', sx + face * this.rand() * (ex - sx) * face, sy + 20, { life: 0.9, vy: 90 + this.rand() * 60, vx: (this.rand() - 0.5) * 30 });
        if (this.rand() < 0.35) this.addFx('puddle', f.x + face * (b[2] * S) * (0.6 + this.rand() * 0.4), 2, { life: 0.7 });
      }
    }
    if (spec.burst && fr >= spec.burst[0] && fr <= spec.burst[1] && this.rand() < 0.5) this.addFx('mist', f.x + face * (80 + this.rand() * 220), 180 + this.rand() * 50, { life: 0.6, vx: face * 100 });
    if (spec.beam === 'amer' || (spec.hits && spec.hits[0] && spec.hits[0].beam)) { }
    if (a.name === 'combo' && f.id === '15' && fr >= 7 && fr <= 8 && !a.ev.kick) { a.ev.kick = 1; this.addFx('ring', f.x + face * 90, 40, { life: 0.3, sc: 1, col: '#ffffff' }); this.emit('sfx', { s: 'whiff', slot: f.slot }); }
    if (f.id === '16' && a.name === 'combo' && fr >= 5 && fr <= 12 && this.rand() < 0.6) this.addFx('ring', f.x, 120 + this.rand() * 100, { life: 0.25, sc: 0.8, col: '#ffffff', arc: 1 });
    if (a.name === 'super' && f.id === '16' && fr >= 5 && fr <= 13 && !a.ev['sp' + fr]) {      // شرر ذهبي وأزرق من القبضة ينزل للأسفل بإحداثيات العالم
      a.ev['sp' + fr] = 1; const b = bbAt(a.key + '_fx', fr);
      if (b) for (let k = 0; k < 2; k++) this.addFx('img', f.x + face * ((b[0] + b[2]) / 2 + (this.rand() - 0.5) * 16) * S, -((b[1] + b[3]) / 2) * S + (this.rand() - 0.5) * 30, { src: 'img/fx/16_blue_gold_sparks.png', w: 120, life: 0.75, vy: -(160 + this.rand() * 220), g: 500, face: this.rand() < 0.5 ? 1 : -1, noflip: 0, fade: 1, spin: (this.rand() - 0.5) * 3 });
    }
    if (a.name === 'super' && f.id === '16' && fr >= 8 && fr <= 10) { if (this.rand() < 0.7) this.addFx('ember', f.x + face * 30, 120, { life: 0.6, vx: (this.rand() - 0.5) * 260, vy: 200 + this.rand() * 300, col: this.rand() < 0.5 ? '#ffd23f' : '#fff' }); }
    if (f.id === '12' && a.name === 'super' && fr >= 8 && fr <= 14 && this.rand() < 0.6) this.addFx('ember', f.x + face * (100 + this.rand() * 200), 120 + this.rand() * 140, { life: 0.5, vx: face * 100, vy: 40, col: '#ffe27a' });
    if (f.id === '14' && fr >= 4 && fr <= 15 && this.rand() < 0.7) this.addFx('ember', f.x + (this.rand() - 0.5) * 200, 40 + this.rand() * 220, { life: 0.8, vx: 0, vy: 80 + this.rand() * 80, col: '#fff3a6' });
    if (f.id === '01' && a.name === 'super' && fr === 15 && !a.ev.mon) a.ev.mon = 1;
  }

  /* خشم خالد الحمري: يطول لآخر الساحة */
  runNose(f, o, a, fr, dt) {
    const face = a.face, t0 = (fr - 1 + ((a.t * a.fps) % 1)) ;
    const i = Math.min(15, Math.floor(a.t * a.fps)), j = Math.min(15, i + 1), k = (a.t * a.fps) - i;
    const ratio = NOSE_LEN[i] + (NOSE_LEN[j] - NOSE_LEN[i]) * k;
    const edge = face > 0 ? C.RIGHT - f.x : f.x - C.LEFT;
    const lmax = clamp(edge + 160, 520, 1500);
    const x0 = f.x + face * 16 * S, h0 = 170 * S;
    a.nose = { len: lmax * ratio, x0, h0, face };
    if (!a.ev.nose && ratio >= 0.12) { a.ev.nose = 1; this.emit('sfx', { s: 'swing', slot: f.slot }); }
    if (!a.done.hit && fr >= 7 && fr <= 12) {
      const tip = x0 + face * a.nose.len;
      const t = o;
      if (this.vulnerable(t) && (t.x - x0) * face > -20 && (tip - t.x) * face > -HALF + 8) {
        const th = t.h;
        if (t.y <= h0 + 10 && t.y + th >= h0 - 20) {
          a.done.hit = true;
          this.strike(f, t, { dmg: spec32(a), push: 90, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.15, shake: 7, hy: h0 });
          this.emit('sfx', { s: 'iron_slam', slot: f.slot });
        }
      }
    }
    if (fr >= 11 && !a.done.hit) a.done.hit = 'miss';
  }
  /* ابتلاع دكتور عامر */
  runGrab(f, o, a, fr, dt) {
    const face = a.face;
    if (fr >= 3 && fr <= 4 && !a.ev.test) {
      if (fr === 4) a.ev.test = 1;
      if (this.vulnerable(o) && !o.air && (o.x - f.x) * face > -40 && (o.x - f.x) * face < 330 && !a.grab) {
        a.grab = true; a.ev.test = 1; o.state = 'held'; o.held = { by: f.slot, t: 0 }; o.action = null; o.guard = false; o.vx = 0;
        this.emit('sfx', { s: 'iron_lift', slot: f.slot });
      }
    }
    if (fr >= 5 && !a.grab && !a.ev.fail) {                 // فشل القبض: يلغي الباقي ويقوم
      a.ev.fail = 1; a.t = Math.max(a.t, 16 / a.fps); this.emit('sfx', { s: 'whiff', slot: f.slot });
    }
    if (a.grab && o.held) {
      o.held.t += dt;
      if (fr >= 5 && fr <= 8 && !a.ev.lift) { a.ev.lift = 1; }
      if (fr >= 14 && !a.ev.burp) { a.ev.burp = 1; this.emit('sfx', { s: 'khaldan_super', slot: f.slot }); this.addFx('ring', f.x + face * 60, 150, { life: 0.4, sc: 1.2, col: '#d7ff9a' }); this.shake = Math.max(this.shake, 5); }
      if (fr >= 9 && fr <= 13 && !a.ev.belly) { a.ev.belly = 1; this.emit('sfx', { s: 'robot', slot: f.slot }); }
      if (fr >= 15 && !a.ev.out) {
        a.ev.out = 1; o.held = null; o.state = 'idle'; o.invuln = 0;
        o.x = clamp(f.x + face * 90, C.LEFT, C.RIGHT);
        this.strike(f, o, { dmg: 36, push: 90, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.5, shake: 8, hy: 150 });
      }
    }
  }
  /* رشيد: يمسك الخصم ويحضنه ويعضه في رقبته ثم يرميه */
  runHug(f, o, a, fr, dt) {
    const face = a.face, spec = a.spec;
    if (fr >= 4 && !a.ev.test) {
      a.ev.test = 1; const dx = (o.x - f.x) * face;
      if (this.vulnerable(o) && !o.air && dx > -30 && dx < 300) {
        a.grab = true; o.state = 'held'; o.held = { by: f.slot, t: 0 }; o.action = null; o.guard = false; o.vx = 0; o.face = -face;
        this.emit('sfx', { s: 'iron_lift', slot: f.slot });
      } else this.emit('sfx', { s: 'whiff', slot: f.slot });
    }
    if (!a.grab || !o.held) return;
    o.held.t += dt; o.y = 0; o.face = -face;
    const px = fr <= 5 ? 80 : fr === 6 ? 58 : 42;
    o.x = clamp(f.x + face * px * S, C.LEFT, C.RIGHT);
    spec.bites.forEach(bf => {
      if (fr >= bf && !a.ev['b' + bf]) {
        a.ev['b' + bf] = 1;
        o.hp = Math.max(1, o.hp - spec.biteDmg); o.flash = 0.1; o.hurtAt = this.now; if (a.name !== 'super') this.charge(f, spec.biteDmg * C.EN_HIT); this.charge(o, spec.biteDmg * C.EN_HURT);
        this.emit('hit', { slot: o.slot, by: f.slot, x: o.x, y: 235, dmg: spec.biteDmg, sfx: 'light', heavy: true, id: o.id });
        this.addFx('fang', o.x - face * 14, 238, { life: 0.45 }); this.addFx('spark', o.x - face * 10, 236, { life: 0.25, sc: 0.8, col: '#ff6b6b' });
        this.hitstop = Math.max(this.hitstop, 0.04); this.shake = Math.max(this.shake, 2);
      }
    });
    if (fr >= 12 && !a.ev.out) {
      a.ev.out = 1; o.held = null; o.state = 'idle'; o.invuln = 0; o.x = clamp(f.x + face * 90, C.LEFT, C.RIGHT);
      this.strike(f, o, { dmg: spec.dmg, push: 90, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.3, shake: 6, hy: 150 });
    }
  }
  /* سيارة / دراجة */
  runVehicle(f, o, a, fr, dt) {
    const spec = a.spec, V = a.veh, face = a.face;
    if (fr >= spec.hide[0] && fr <= spec.hide[1]) f.invuln = Math.max(f.invuln, 0.08);
    if (fr >= spec.run[0] && fr <= spec.run[1] && !V.stopped) {
      const b = bbAt(spec.sheet, fr), front = (b ? b[2] : 280) * S;
      const gap = (o.x - f.x) * face - front;
      if (!V.hit && !o.air && o.y < 120 && this.vulnerable(o) && gap <= HALF && gap > -300) {
        V.hit = true; V.stopped = true;
        this.strike(f, o, { dmg: spec.dmg, push: 110, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.4, shake: 9, hy: 120 });
        this.emit('sfx', { s: spec.bike ? 'bike_hit' : 'iron_hit', slot: f.slot });
        this.addFx('boom', o.x, 120, { life: 0.5, sc: 1.2 });
      } else {
        f.x = clamp(f.x + face * spec.speed * dt, C.LEFT, C.RIGHT);
        if (this.rand() < 0.8) this.addFx('dust', f.x - face * 190, 6, { life: 0.5, sc: 0.8, vx: -face * 100 });
        this.addFx('gfire', f.x - face * (150 + this.rand() * 60), 0, { life: 0.5, sc: 0.8 + this.rand() * 0.5, th: this.th, bk: 1 }); this.addFx('spk', f.x - face * 150, 12, { life: 0.35, vx: -face * (200 + this.rand() * 500), vy: 80 + this.rand() * 320, g: 900, w: 4, th: this.th });
        if (!a.ev.engine) { a.ev.engine = 1; this.emit('sfx', { s: spec.bike ? 'bike_dash' : 'ship_wake', slot: f.slot }); this.shake = Math.max(this.shake, 3); }
      }
    }
    if (fr === 4 && !a.ev.in) { a.ev.in = 1; this.emit('sfx', { s: spec.bike ? 'bike_bell' : 'ship_horn', slot: f.slot }); }
  }
  /* هيكل رشيد */
  runSkeleton(f, o, a, fr, dt) {
    const face = a.face;
    if (fr >= 3 && !a.ev.spawn) {
      a.ev.spawn = 1; this.emit('sfx', { s: 'robot', slot: f.slot });
      const e = { type: 'skel', owner: f.slot, x: f.x + face * 40, face, st: 'exit', t: 0, parent: a, speed: 820, hit: false };
      this.ents.push(e); a.skel = e;
    }
    if (a.skel && a.skel.st === 'gone') a.skelDone = true;
  }
  /* ذئاب بوجيري */
  runWolves(f, o, a, fr, dt) {
    const face = a.face;
    if (fr >= 5 && fr <= 9 && a.wolves < fr - 4) {
      a.wolves++;
      this.ents.push({ type: 'wolf', owner: f.slot, x: f.x + face * 60, face, st: 'run', t: 0, speed: 880 + a.wolves * 24, hit: false, last: a.wolves === 5, jit: this.rand() * 6 });
      this.emit('sfx', { s: 'zap', slot: f.slot });
    }
  }
  /* انفجار الشيخ صالح */
  runKO(f, o, a, fr, dt) {
    const L = !!a.spec.last;
    if (fr >= 8 && fr <= 12 && !a.ev.ko) {
      if (fr >= 9) a.ev.ko = 1;
      if (L || (this.vulnerable(o) && Math.abs(o.x - f.x) <= a.spec.aura + HALF && o.y < 200)) {
        a.ev.ko = 1;
        if (L) { if (['fall', 'down', 'getup', 'held', 'ko', 'win'].includes(o.state)) { o.state = 'idle'; o.held = null; o.y = 0; o.vy = 0; } o.invuln = 0; }
        if (L) o.hp = 1;                       // الضربة الأخيرة تقضي مهما كان الدم، والسوبر العادي ياكل طبقة كاملة
        this.strike(f, o, { dmg: L ? 999 : C.LAYER, push: 120, stun: 0.6, kd: true, special: true, sfx: 'big', launch: 1.6, shake: L ? 20 : 12, unblockable: true, hy: 160, noLast: true });
        this.addFx('flash', o.x, 160, { life: 0.6 });
      }
    }
    if (fr === 8 && !a.ev.boom) {
      a.ev.boom = 1; this.emit('sfx', { s: 'boom_big', slot: f.slot }); this.addFx('flash', f.x, 160, { life: 0.5 }); this.shake = Math.max(this.shake, L ? 22 : 10);
      if (L) for (let x = this.cam; x <= this.cam + C.W + 200; x += 240) { this.addFx('flash', x, 120 + (x % 3) * 60, { life: 0.8, sc: 2 }); this.addFx('flash', x + 120, 300, { life: 0.6, sc: 2 }); }
    }
  }
  /* صاعقة علي غريب (سويتش) */
  runBolt(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face;
    if (fr < spec.on[0] || fr > spec.on[1]) { a.bolt = null; return; }
    if (a.boltT == null) { a.boltT = 0; this.emit('sfx', { s: 'zap', slot: f.slot }); this.shake = Math.max(this.shake, 3); }
    a.boltT += dt;
    const x0 = f.x + face * spec.mz[0] * S, h0 = -spec.mz[1] * S;
    const edge = face > 0 ? C.RIGHT + 120 - x0 : x0 - (C.LEFT - 120);
    let len = Math.max(0, Math.min(spec.range, edge)) * Math.min(1, a.boltT / 0.1);
    const dist = (o.x - x0) * face;
    if (!a.done.hit && this.vulnerable(o) && (o.x - f.x) * face > -20 && dist - HALF <= len && o.y <= h0 + 10 && o.y + o.h >= h0 - 20) {
      a.done.hit = true;
      this.strike(f, o, { dmg: spec.dmg, push: 70, stun: 0.5, kd: !!spec.kd, special: true, sfx: 'big', shake: 5, hy: h0 });
      this.addFx('spark', o.x - face * 10, h0, { life: 0.3, sc: 1.2, col: spec.style && spec.style !== 'ki' ? '#ff5a5a' : '#7fd4ff' });
    }
    if (a.done.hit && (!spec.style || spec.stop)) len = Math.max(0, (o.x - x0) * face);
    a.bolt = { x0, h0, len, face, style: spec.style };
  }
  /* وابل الحبوب (هاني): يشحن عند فمه، وبعدها طاقة خضرا لولبية تمشي لآخر الشاشة.
     تعدّي فوق اللي نازل وتحت اللي قافز، والصد وهو واقف ما يفيد. */
  runTorrent(f, a, fr) {
    const spec = a.spec, face = a.face, x0 = f.x + face * spec.mz[0] * S, y0 = -spec.mz[1] * S;
    if (fr >= 4 && fr < spec.f && this.rand() < 0.8) { const q = this.rand() * 6.283, d = 70 + this.rand() * 90; this.addFx('spk', x0 + Math.cos(q) * d, y0 + Math.sin(q) * d, { life: 0.22, vx: -Math.cos(q) * d * 4.4, vy: -Math.sin(q) * d * 4.4, w: 4 + this.rand() * 4, th: this.th }); }
    a.charge = fr >= 4 && fr <= spec.f ? { x: x0, y: y0 } : null;
    if (fr < spec.f || a.ev.tor) return;
    a.ev.tor = 1; this.emit('sfx', { s: 'kame_fire', slot: f.slot }); this.shake = Math.max(this.shake, 14); this.addFx('rays', x0, y0, { life: 0.35, sc: 0.8, th: this.th, seed: 3, bk: 1 });
    this.proj.push({ tor: true, owner: f.slot, id: f.id, x: x0, x0, y: y0, face, sp: { kind: 'torrent', w: 90 }, w: 90, h: 84, len: spec.len, spd: spec.speed, dmg: spec.dmg, n: 0, tk: 0, d: 0, tail: 0, age: 0, seed: this.rand() * 6.28, lv: 2, th: this.th, hitSet: {}, vx: face * spec.speed });
  }
  updateTorrent(p, dt) {
    p.d += p.spd * dt; p.tail = Math.max(0, p.d - p.len); p.tk -= dt; p.x = p.x0 + p.face * p.d;
    const tx = p.x0 + p.face * p.tail, t = this.f[1 - p.owner], u = (t.x - p.x0) * p.face;
    if (this.rand() < 0.9) this.addFx('spk', p.x0 + p.face * (p.tail + this.rand() * (p.d - p.tail)), p.y + (this.rand() < 0.5 ? 1 : -1) * 50, { life: 0.35, vx: p.face * (200 + this.rand() * 500), vy: (this.rand() - 0.5) * 420, g: 300, w: 3 + this.rand() * 4, th: p.th });
    this.shake = Math.max(this.shake, 4);
    const from = p.n ? p.tail : Math.max(p.tail, p.d - 110), hw = t.air ? HALF * 0.6 : HALF;      // راس الطاقة هو اللي يصيد، فاللي ينقز فوقه أو ينزل تحته ينجو
    if (p.n < 3 && p.tk <= 0 && this.vulnerable(t) && u > from - hw && u < p.d + hw && t.y < p.y + (t.air ? -22 : 42) && p.y - 42 < t.y + t.h) {
      const last = p.n === 2; this.lvl = 2; this.th = p.th;
      this.strike(this.f[p.owner], t, { dmg: p.dmg[p.n], push: last ? 120 : 26, stun: 0.4, kd: last, special: true, unblockable: true, sfx: last ? 'big' : 'heavy', hy: p.y, col: p.th.l, shake: last ? 16 : 8 });
      p.n++; p.tk = 0.09;
    }
    return tx < this.cam - 260 || tx > this.cam + C.W + 260;       // آخرها يطلع من الشاشة
  }
  /* ضحكة القهوة (نضال): يرجع قفزة، يصب ويشرب، يضحك ويهتز، وموجات ظلامية مكهربة تطلع مع الضحكة.
     الفريمات تمشي بساعة خاصة: 1-4 قفزة، 5-7 صب، 8-9 شرب، 10-15 دورة الضحك، 16 رجوع. */
  runLaugh(f, o, a, dt) {
    const face = a.face, POUR = 0.45, DRINK = 1.25, LAUGH = 1.8, STOP = 4.45, END = 4.65, BEAT = 0.216;   // BEAT = إيقاع «ها» بملف الضحكة
    a.lt = (a.lt || 0) + dt; const t = a.lt;
    if (t < POUR) f.x = clamp(f.x - face * 760 * dt, C.LEFT, C.RIGHT);
    if (t < LAUGH + 1.7) f.invuln = Math.max(f.invuln, 0.08);       // ما ينقطع عليه لين تطلع آخر موجة
    let fr;
    if (t < POUR) fr = 1 + Math.min(3, Math.floor(t / POUR * 4));
    else if (t < DRINK) fr = 5 + Math.floor((t - POUR) / 0.12) % 3;
    else if (t < LAUGH) fr = t < DRINK + 0.27 ? 8 : 9;
    else if (t < STOP) fr = 10 + Math.floor(((t - LAUGH - 0.04) / BEAT + 0.5) * 6 + 6) % 6;   // أقصى انثناءة مع كل «ها»
    else fr = 16;
    a.frame = fr; a.t = t >= END ? 16 / a.fps + 0.001 : (fr - 0.5) / a.fps;
    if (t >= POUR && t < DRINK && this.rand() < 0.25) this.addFx('ember', f.x + face * 46 * S, 92 * S + this.rand() * 20, { life: 0.6, vx: (this.rand() - 0.5) * 30, vy: 70 + this.rand() * 50, col: '#f4e6d4' });   // بخار القهوة
    if (t >= LAUGH && !a.ev.laugh) { a.ev.laugh = 1; this.emit('sfx', { s: 'evil_laugh', slot: f.slot }); }
    if (t >= LAUGH && t < STOP) {
      const n = Math.floor((t - LAUGH) / (BEAT * 2));
      if (a.ev.ha !== n) { a.ev.ha = n; this.addFx('haha', f.x + face * (18 + (n % 3) * 26), 215 * S * 0.9 + (n % 2) * 34, { life: 0.85, vx: face * (30 + (n % 3) * 18), vy: 85, rot: (n % 2 ? 0.14 : -0.14), sc: 1 + (n % 3) * 0.12 }); this.shake = Math.max(this.shake, 2); }
      this.shake = Math.max(this.shake, 1);
    }
    a.spec.waves.forEach(([at, w], i) => {
      if (a.ev['w' + i] || t < LAUGH + at) return;
      a.ev['w' + i] = 1; this.spawnProj(f, w, a); this.shake = Math.max(this.shake, 9);
      this.addFx('ring', f.x + face * 40 * S, 148 * S, { life: 0.35, sc: 1.2, col: '#9b5cff' });
    });
  }
  /* بوابة الشريحة الرقمية (بوشافع): تنفتح البوابة، وبعدها نبضة يمشي راسها لين توصل الخصم وتضربه ثلاث مرات */
  runGate(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face;
    if (fr < spec.open || fr > spec.on[1] + 2) { a.gate = null; return; }
    const g = a.gate || (a.gate = { face, t: 0, len: 0, on: false, shut: 0, hit: false });
    g.t += dt; g.x = clamp(f.x + face * spec.mz[0] * S, C.LEFT - 60, C.RIGHT + 60); g.h = -spec.mz[1] * S;
    if (!a.ev.open) { a.ev.open = 1; this.emit('sfx', { s: 'zap', slot: f.slot }); this.addFx('ring', g.x, g.h, { life: 0.3, sc: 1.3, col: this.th.l }); this.shake = Math.max(this.shake, 5); }
    if (fr < spec.on[0]) {                       // شحن: خطوط ضوء تنسحب لمركز البوابة
      if (this.rand() < 0.9) { const q = this.rand() * 6.283, d = 90 + this.rand() * 110; this.addFx('spk', g.x + Math.cos(q) * d, g.h + Math.sin(q) * d, { life: 0.2, vx: -Math.cos(q) * d * 4.6, vy: -Math.sin(q) * d * 4.6, w: 3 + this.rand() * 4, th: this.th }); }
      return;
    }
    if (fr > spec.on[1]) { g.on = false; g.shut += dt; return; }
    if (!g.on) {
      g.on = true; a.n = 0; a.tk = 0; this.emit('sfx', { s: 'kame_fire', slot: f.slot }); this.shake = Math.max(this.shake, 13);
      this.addFx('rays', g.x, g.h, { life: 0.35, sc: 0.75, th: this.th, seed: 5, bk: 1 }); this.addFx('ring', g.x, g.h, { life: 0.3, sc: 2, col: '#ffffff' }); this.sparks(g.x, g.h, 18, 760, this.th);
    }
    this.shake = Math.max(this.shake, 3);
    const edge = face > 0 ? C.RIGHT + 160 - g.x : g.x - (C.LEFT - 160), dist = (o.x - g.x) * face; a.tk -= dt;
    g.len = Math.max(0, Math.min(g.len + spec.speed * dt, spec.range, edge));
    const on = (o.x - f.x) * face > -20 && dist - HALF <= g.len && o.y <= g.h + 10 && o.y + o.h >= g.h - 24;
    g.hit = on && !['fall', 'down', 'getup', 'ko'].includes(o.state);
    if (g.hit) g.len = Math.max(0, dist);        // النبضة توقف عند الخصم وتنفجر عليه
    if (g.hit && a.n < spec.dmg.length && a.tk <= 0 && this.vulnerable(o)) {
      const last = a.n === spec.dmg.length - 1;
      this.strike(f, o, { dmg: spec.dmg[a.n], push: last ? 85 : 10, stun: 0.5, special: true, sfx: last ? 'big' : 'heavy', shake: last ? 13 : 8, hy: g.h, col: this.th.l });
      a.n++; a.tk = 0.1;
    }
    if (this.rand() < 0.8) this.addFx('spk', g.x + face * this.rand() * g.len, g.h + (this.rand() < 0.5 ? 1 : -1) * 34, { life: 0.3, vx: face * (300 + this.rand() * 600), vy: (this.rand() - 0.5) * 380, g: 200, w: 3 + this.rand() * 3, th: this.rand() < 0.5 ? this.th : SH.themeOf(f.id, true) });
  }
  /* الاختراق الكمّي (بوشافع): يصعد على حلقتين، يضغط الشاشة، وثلاثة أعمدة تطلع تحت مكان الخصم */
  runQuantum(f, o, a, fr, dt) {
    const spec = a.spec, t = a.t * a.fps;
    if (fr < spec.up) { if (this.rand() < 0.9) this.addFx('spk', f.x + (this.rand() - 0.5) * 200, this.rand() * 24, { life: 0.3, vx: 0, vy: 300 + this.rand() * 420, w: 3 + this.rand() * 4, th: this.th }); return; }
    a.qt = (a.qt || 0) + dt;
    if (!a.ev.up) { a.ev.up = 1; this.emit('sfx', { s: 'kame_charge', slot: f.slot }); this.addFx('gwave', f.x, 0, { life: 0.5, sc: 0.8, th: this.th, bk: 1 }); this.sparks(f.x, 20, 22, 700, this.th, 240); this.shake = Math.max(this.shake, 12); }
    const p = clamp((t - (spec.up - 1)) / 2.6, 0, 1), d = clamp((t - 13) / 1.7, 0, 1), up = 1 - Math.pow(1 - p, 2.6);
    a.flying = true; a.lift = Math.max(0, spec.lift * up * (1 - d * d) + (p >= 1 && !d ? Math.sin(a.qt * 6) * 5 : 0));
    a.rings = { k: Math.min(1, p * 1.6) * (1 - d), t: a.qt };
    if (d >= 1 && !a.ev.down) { a.ev.down = 1; this.shake = Math.max(this.shake, 8); for (let i = 0; i < 6; i++) this.addFx('dust', f.x + (i - 2.5) * 36, 4, { life: 0.5, sc: 1.1, vx: (i - 2.5) * 80 }); }
    if (fr >= spec.press && !a.ev.press) {
      a.ev.press = 1; const tx = clamp(o.x, C.LEFT + 10, C.RIGHT - 10);
      this.emit('sfx', { s: 'zap', slot: f.slot }); this.shake = Math.max(this.shake, 9);
      this.addFx('ring', f.x + a.face * 56, a.lift + 190, { life: 0.35, sc: 1.6, col: this.th.l }); this.addFx('digi', f.x + a.face * 56, a.lift + 190, { life: 0.4, sc: 0.9, th: this.th, seed: 11 });
      spec.cols.forEach(([dx, wait], i) => this.ents.push({ type: 'pillar', owner: f.slot, face: a.face, x: tx + dx * a.face, y: 0, t: 0, st: 'warn', wait, dmg: spec.dmg[i], r: spec.reach, last: i === spec.cols.length - 1, hit: false, seed: 3 + i * 17 }));
    }
  }
  updatePillar(e, i, att, tgt, dt) {
    if (e.st === 'warn') {
      if (this.rand() < 0.5) this.addFx('mote', e.x + (this.rand() - 0.5) * 150, this.rand() * 20, { life: 0.4, vx: 0, vy: 200 + this.rand() * 260, w: 7, th: this.th, bk: 1 });
      if (e.t < e.wait) return;
      e.st = 'up'; e.t = 0; this.emit('sfx', { s: e.last ? 'boom_big' : 'boom', slot: e.owner }); this.emit('sfx', { s: 'zap_fire', slot: e.owner });
      if (e.last) this.quake(e.x, this.th, 0.8);
      else {
        this.addFx('gwave', e.x, 0, { life: 0.5, sc: 0.75, th: this.th, bk: 1 }); this.addFx('rays', e.x, 60, { life: 0.4, sc: 0.8, th: this.th, seed: e.seed, bk: 1 }); this.sparks(e.x, 30, 24, 860, this.th, 420);
        for (let k = 0; k < 7; k++) this.addFx('rock', e.x + (this.rand() - 0.5) * 70, 8, { life: 0.85, vx: (this.rand() - 0.5) * 560, vy: 300 + this.rand() * 480, g: 1700, w: 7 + this.rand() * 9, spin: (this.rand() - 0.5) * 14 });
        this.shake = Math.max(this.shake, 17);
      }
      return;
    }
    if (e.t < 0.5 && this.rand() < 0.55) this.addFx('spk', e.x + (this.rand() - 0.5) * 110, this.rand() * 300, { life: 0.35, vx: (this.rand() - 0.5) * 160, vy: 500 + this.rand() * 700, w: 3 + this.rand() * 4, th: this.th });
    if (!e.hit && e.t > 0.05 && e.t < 0.28 && this.vulnerable(tgt) && Math.abs(tgt.x - e.x) < e.r) {
      e.hit = true;
      this.strike(att, tgt, { dmg: e.dmg, push: e.last ? 60 : 3, stun: 0.6, kd: e.last, special: true, sfx: e.last ? 'big' : 'heavy', launch: 1.5, shake: e.last ? 26 : 14, hy: tgt.y + 140, col: this.th.l });
    }
    if (e.t > (e.last ? 0.75 : 0.6)) this.ents.splice(i, 1);
  }
  /* عربة الأدوات والإبرة (القوتي): العربة تنط قدامه، يسحب الإبرة، يرميها، ووراها أقلام ملونة */
  runCart(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face, t = a.t * a.fps, x = f.x + face * spec.cx * S;
    if (fr < spec.cart[0]) return;
    const k = clamp((t - (spec.cart[0] - 1)) / 1.7, 0, 1), out = clamp((t - (spec.cart[1] - 1)) / 1.5, 0, 1);
    const c = a.cart || (a.cart = { face, x, kick: 0, t: 0 }); c.t += dt; c.x = x; c.k = k; c.out = out; c.kick = Math.max(0, c.kick - dt * 5.5);
    if (!a.ev.cart) { a.ev.cart = 1; this.emit('sfx', { s: 'cart_in', slot: f.slot }); for (let i = 0; i < 6; i++) this.addFx('dust', x + (i - 2.5) * 22, 4, { life: 0.45, sc: 0.9, vx: (i - 2.5) * 70 }); this.addFx('gwave', x, 0, { life: 0.4, sc: 0.42, th: this.th, bk: 1 }); }
    if (k >= 1 && !a.ev.set) { a.ev.set = 1; this.shake = Math.max(this.shake, 6); this.addFx('bonpop', x, 215, { life: 0.4, sc: 0.9, th: this.th, seed: 5 }); this.sparks(x, 200, 14, 420, this.th, 200); }
    // الإبرة: تطلع من العربة ليده، ترجع معه ورا، ثم تنطلق
    if (fr >= 5 && fr < spec.volley[0][0]) {
      const u = clamp((t - 4) / 1.5, 0, 1), v = clamp((t - 5.6) / 1.2, 0, 1), e = 1 - (1 - u) * (1 - u);
      a.held = { x: f.x + face * (92 + (62 - 92) * e + (-42 - 62) * v) * S, y: (118 + 52 * e + 34 * v) * S, rot: -1.25 * e - 0.55 * v, k: Math.min(1, u * 1.6) };
      if (!a.ev.pull) { a.ev.pull = 1; this.emit('sfx', { s: 'needle_up', slot: f.slot }); this.addFx('ring', a.held.x, a.held.y, { life: 0.3, sc: 0.8, col: this.th.l }); }
      if (this.rand() < 0.6) this.addFx('mote', a.held.x + (this.rand() - 0.5) * 60, a.held.y + (this.rand() - 0.5) * 40, { life: 0.35, vx: 0, vy: 60, w: 5, th: this.th });
    } else a.held = null;
    spec.volley.forEach(([at, what, speed, dy], i) => {
      if (a.ev['v' + i] || fr < at) return; a.ev['v' + i] = 1; const pen = what === 'pencils'; c.kick = pen ? 1 : 0.5;
      this.spawnProj(f, { f: at, spr: { kind: what, w: pen ? 104 : 168, seed: i }, speed, dmg: spec.dmg[i], hit: pen ? 'light' : 'big', fx: pen ? 'pencil_shot' : 'needle_shot', h: 60, mz: pen ? [spec.cx + 14, -132] : [122, -134], y: dy, push: i === spec.volley.length - 1 ? 70 : 8, candy: pen ? 5 : 9 }, a);
      this.shake = Math.max(this.shake, pen ? 6 : 10); this.sparks(this.proj[this.proj.length - 1].x, 200, pen ? 8 : 14, 520, this.th);
    });
    if (out >= 1 && !a.ev.gone) { a.ev.gone = 1; this.addFx('bonpop', x, 90, { life: 0.35, sc: 0.8, th: this.th, seed: 9 }); this.candies(x, 80, 6, 280); this.emit('sfx', { s: 'bon_pop', slot: f.slot }); a.cart = null; }
    if (out >= 1) a.cart = null;
  }
  /* كوكب بون بون (القوتي): الكوكب يتجمع فوق يديه مع الصوت، ثم يرميه */
  runPlanet(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face, t = a.t * a.fps, [f0, f1] = spec.form;
    if (fr < f0) return;
    if (fr < spec.toss) {
      const p = a.planet || (a.planet = { t: 0, k: 0, n: 0, r: spec.r }), back = clamp((t - (f1 + 0.1)) / 0.9, 0, 1);
      p.t += dt; p.k = clamp((t - (f0 - 1)) / (f1 - f0 + 0.7), 0, 1); p.back = back;
      p.x = f.x + face * (4 - 34 * back) * S; p.y = 352 + 92 * Math.min(1, p.k * 3) + Math.sin(p.t * 5) * 3 + 6 * back;
      if (!a.ev.song) { a.ev.song = 1; this.emit('sfx', { s: spec.song, slot: f.slot }); this.addFx('gwave', f.x, 0, { life: 0.5, sc: 0.8, th: this.th, bk: 1 }); this.shake = Math.max(this.shake, 8); }
      const step = Math.floor(p.k * 9); if (step > p.n) { p.n = step; this.emit('sfx', { s: 'bon_pop', slot: f.slot }); this.addFx('ring', p.x, p.y, { life: 0.35, sc: 0.8 + p.k * 0.9, col: step % 2 ? this.th.l : '#fff3a6' }); this.shake = Math.max(this.shake, 3 + p.k * 5); }
      if (this.rand() < 0.75) { const q = this.rand() * 6.283, d = 190 + this.rand() * 150; this.addFx('spk', p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, { life: 0.24, vx: -Math.cos(q) * d * 3.6, vy: -Math.sin(q) * d * 3.6, w: 3 + this.rand() * 4, th: this.th, bk: 1 }); }
      if (p.k >= 1 && !a.ev.full) { a.ev.full = 1; this.emit('sfx', { s: 'bon_full', slot: f.slot }); this.addFx('rays', p.x, p.y, { life: 0.6, sc: 0.9, th: this.th, seed: 4, bk: 1 }); this.addFx('ring', p.x, p.y, { life: 0.4, sc: 2.2, col: '#ffffff' }); this.candies(p.x, p.y, 10, 420, 40); this.shake = Math.max(this.shake, 14); this.glare = { t: 0, life: 0.16, a: 0.28, col: this.th.l }; }
      return;
    }
    if (a.ev.toss) return;
    a.ev.toss = 1; const p = a.planet || { x: f.x, y: 440, t: 0 }; a.planet = null;
    const x0 = p.x + face * 40, d = Math.max(0, (o.x - x0) * face);
    this.emit('sfx', { s: 'planet_throw', slot: f.slot }); this.shake = Math.max(this.shake, 15); this.addFx('ring', x0, p.y, { life: 0.3, sc: 2, col: this.th.l }); this.sparks(x0, p.y - 60, 20, 760, this.th);
    this.ents.push({ type: 'planet', owner: f.slot, face, x: x0, y: p.y, x0, y0: p.y, tx: x0 + face * d, T: Math.max(0.3, d / spec.speed), t: 0, st: 'fly', r: spec.r, dmg: spec.dmg, n: 0, rot: p.t * 0.5, song: spec.song });
  }
  /* الكرة المرافقة (إبراهيم الشرقي): كرة لها فيزياء حقيقية (جاذبية، ارتداد، دحرجة) تنطط يمه وهو واقف ويمشي قدام وورا ويركض وينط.
     شكل فقط: ما تضرب ولا تنضرب. y = ارتفاع مركزها عن الأرض. وقت الطيحة تفلت منه وتتدحرج، ولما يقوم ترجع له */
  updateBall(f, dt, gap) {
    const q = SH.SPEC[f.id].ball, R = q.d / 2, G = 2500, dir = f.face, st = f.state;
    let b = f.ball; if (!b) b = f.ball = { x: f.x + dir * q.x, y: R, r: 0, vx: 0, vy: 0, rot: 0, sq: 0, px: f.x, off: false };
    const vf = (f.x - b.px) / dt, loose = ['fall', 'down', 'ko', 'held'].includes(st) || f.hp <= 0; b.px = f.x;
    if (st === 'attack' && f.action && f.action.ball) return;            // الكومبو والسوبر يحركونها بنفسهم
    if (b.ctl) { b.ctl = false; b.el = 0; b.r = Math.max(0, b.y - R); b.vx = 0; b.vy = Math.min(0, b.vy); }
    if (b.off) { if (this.ents.some(e => e.type === 'zball' && e.owner === f.slot)) return; b.off = false; b.el = 0; b.x = f.x + dir * q.x; b.r = 900; b.vx = 0; b.vy = -400; }        // ترجع له من فوق
    const fwd = Math.abs(vf) > 30 && (st === 'walk' || st === 'run') ? Math.sign(vf) * dir : 0;          // 1 لقدام، -1 لورا
    const H = st === 'win' ? 170 : st === 'run' ? 62 : st === 'crouch' || (f.guard && f.low) ? 52 : f.y > 2 ? 44 : fwd ? 88 : 104;       // ارتفاع النطة حسب حركته
    const base = f.y > 2 && !loose ? f.y * 0.55 : 0;                    // وهو طاير الكرة ترتفع مع رجله (r: ارتفاعها عن مستوى رجله)
    if (loose) b.r = Math.max(0, b.y - R);
    if (!loose) {
      const far = q.x + (st === 'run' ? 46 : fwd > 0 ? 20 : fwd < 0 ? -4 : 0), tx = f.x + dir * Math.min(far, Math.max(48, gap - 92)), w = b.back ? 6.5 : st === 'run' ? 15 : 12; if (b.back && Math.abs(tx - b.x) < 24) b.back = false;
      b.vx += ((tx - b.x) * w * w - (b.vx - vf) * 2 * w) * dt;
    } else if (b.r <= 1) b.vx *= Math.exp(-1.6 * dt);
    b.vy -= G * dt; b.x += b.vx * dt; b.r += b.vy * dt;
    if (b.x < 60 || b.x > C.WORLD - 60) { b.x = clamp(b.x, 60, C.WORLD - 60); if (loose) b.vx *= -0.6; }
    if (b.r <= 0) {
      b.r = 0; const hit = -b.vy;
      if (loose) b.vy = hit > 120 ? hit * 0.62 : 0; else b.vy = Math.sqrt(2 * G * H);
      if (hit > 120) { b.sq = Math.min(1, hit / 700); b.hits = (b.hits || 0) + 1; }
    }
    b.y = R + base + b.r; b.sq = Math.max(0, b.sq - dt * 9);
    b.rot = (b.rot + (b.vx / R * 0.8 + (loose ? 0 : dir * 2.2)) * dt) % (Math.PI * 2);
  }
  /* الدبل كيك البرقي (إبراهيم الشرقي): يرفع الكرة برجله، ينط للسما وراها، يميل على ظهره ويضربها فوق، ثم يتشقلب وينزل */
  runBicycle(f, o, a, dt) {
    const sp = a.spec, face = a.face, [U, J, K, D, E] = sp.at, t = a.k = (a.k || 0) + dt, b = f.ball, th = this.th, ez = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    const u = clamp((t - J) / (D - J), 0, 1); a.flying = t >= J && t < D; a.lift = a.flying ? sp.lift * (1 - Math.pow(Math.abs(2 * u - 1), 2.3)) : 0;
    // مقصّية مقلوبة: يلف وظهره للخصم، يرجع بجسمه لين يصير راسه تحت وصوب الخصم ورجله فوق، يضربها من فوق راسه، ويكمّل الشقلبة وينزل مواجه الخصم
    const lean = t < J ? 0 : 0.82 * ez((t - J) / 0.26) + 0.5 * ez((t - K + 0.07) / 0.07) + 0.35 * ez((t - K) / 0.12) + (6.283 - 1.67) * ez((t - K - 0.12) / (D - K - 0.18));
    a.flip = t >= J - 0.05 && lean < 3.7; a.pv = [8, 78]; a.rot = t < J || t >= D - 0.06 ? 0 : a.flip ? -lean : lean;
    const fr = t < 0.05 ? 1 : t < 0.11 ? 2 : t < 0.17 ? 3 : t < U ? 4 : t < U + 0.09 ? 5 : t < J - 0.05 ? 6 : t < J ? 14 : t < J + 0.1 ? 7 : t < J + 0.22 ? 8 : t < K - 0.04 ? 9 : t < K + 0.1 ? 10 : t < K + 0.15 ? 11 : t < D - 0.09 ? 7 : t < D ? 13 : t < D + 0.12 ? 14 : t < E - 0.05 ? 15 : 16;
    a.frame = Math.min(fr, 14); a.pk = '34_combo'; a.pf = fr; a.t = t >= E ? 16 / a.fps + 0.001 : 4 / a.fps; a.air = a.flying;
    if (a.flying && t > J + 0.12) f.invuln = Math.max(f.invuln, 0.05);
    const at = (x, y) => [f.x + face * x, y], kick = [52, 288 + sp.lift];                       // مكان الكرة لحظة الضربة: فوق راسه عند طرف رجله
    if (t < K) {
      a.ball = true; b.ctl = true; const bx = b.x, by = b.y; let q;
      if (!a.b0) a.b0 = [(b.x - f.x) * face, b.y];
      const mix = (p, r, k) => at(p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k), low = [106, 34], hi = [126, 136];
      if (t < 0.12) q = mix(a.b0, low, ez(t / 0.12)); else if (t < U) q = mix(low, hi, Math.pow((t - 0.12) / (U - 0.12), 2));
      else { const T = K - U, G = 3000, s = t - U, v = (kick[1] - hi[1] + 0.5 * G * T * T) / T; q = at(hi[0] + (kick[0] - hi[0]) * s / T, hi[1] + v * s - 0.5 * G * s * s); }
      b.x = q[0]; b.y = q[1]; b.vx = (b.x - bx) / dt; b.vy = (b.y - by) / dt; b.rot += face * dt * (t < U ? 6 : 17); b.sq = 0; b.el = clamp((t - J) / (K - J), 0, 1);
    }
    if (t >= U && !a.ev.up) { a.ev.up = 1; this.emit('sfx', { s: 'ball_kick', slot: f.slot }); this.addFx('ring', b.x, b.y, { life: 0.28, sc: 0.8, col: '#ffffff' }); this.sparks(b.x, b.y, 9, 420, th, 260); }
    if (t >= J && !a.ev.jump) { a.ev.jump = 1; this.emit('jump', { slot: f.slot }); this.emit('sfx', { s: 'kame_charge', slot: f.slot }); this.shake = Math.max(this.shake, 6); this.addFx('gwave', f.x, 0, { life: 0.4, sc: 0.5, th, bk: 1 }); for (let i = 0; i < 6; i++) this.addFx('dust', f.x + (i - 2.5) * 22, 4, { life: 0.5, sc: 1, vx: (i - 2.5) * 80 }); }
    if (t > J && t < K && this.rand() < 0.9) { const g = this.rand() * 6.283, d = 80 + this.rand() * 110; this.addFx('spk', b.x + Math.cos(g) * d, b.y + Math.sin(g) * d, { life: 0.18, vx: -Math.cos(g) * d * 5, vy: -Math.sin(g) * d * 5, w: 3 + this.rand() * 4, th }); }       // كهرباء تتجمع على الكرة
    if (t > J && t < K && this.rand() < 0.6) this.addFx('spk', f.x + (this.rand() - 0.5) * 110, a.lift + this.rand() * 60, { life: 0.25, vx: 0, vy: -300 - this.rand() * 300, w: 3 + this.rand() * 3, th });
    if (t >= K && !a.ev.kick) {
      a.ev.kick = 1; a.ball = false; const [x, y] = at(kick[0], kick[1]); b.x = x; b.y = y; b.off = true; b.el = 0;
      const dx = o.x - x, dy = 140 - y, L = Math.hypot(dx, dy) || 1;
      this.ents.push({ type: 'zball', owner: f.slot, face, x, y, x0: x, y0: y, vx: dx / L * sp.speed, vy: dy / L * sp.speed, t: 0, st: 'fly', n: 0, rot: b.rot, dmg: sp.dmg, seed: Math.floor(this.rand() * 999) });
      this.emit('sfx', { s: 'zap_kick', slot: f.slot }); this.hitstop = Math.max(this.hitstop, 0.1); this.shake = Math.max(this.shake, 16);
      this.addFx('pow', x, y, { life: 0.34, sc: 1.15, th, seed: this.rand() * 99 }); this.addFx('rays', x, y, { life: 0.4, sc: 0.8, th, seed: 6, bk: 1 }); this.addFx('ring', x, y, { life: 0.3, sc: 2, col: '#ffffff' }); this.sparks(x, y, 22, 900, th);
      this.punch = { x, y, t: 0, life: 0.3, a: 0.07 }; this.glare = { t: 0, life: 0.14, a: 0.3, col: th.l };
    }
    if (t >= D && !a.ev.land) { a.ev.land = 1; this.emit('land', { slot: f.slot }); this.shake = Math.max(this.shake, 5); for (let i = 0; i < 6; i++) this.addFx('dust', f.x + (i - 2.5) * 26, 4, { life: 0.45, sc: 1, vx: (i - 2.5) * 80 }); }
  }
  /* الكرة وهي صاعقة: تنزل بالميل على الخصم، تلصق فيه وتكهربه، وبعدها ترتد وترجع لإبراهيم */
  updateZball(e, i, att, tgt, dt) {
    this.lvl = 1; const th = this.th = SH.themeOf(att.id), R = SH.SPEC[att.id].ball.d / 2, b = att.ball, alive = () => this.ents.indexOf(e) >= 0; e.rot += dt * e.face * 26;
    const back = (vx, vy) => { const k = this.ents.indexOf(e); if (k >= 0) this.ents.splice(k, 1); if (!b) return; b.off = false; b.ctl = false; b.back = true; b.x = e.x; b.y = e.y; b.r = Math.max(0, e.y - R); b.vx = vx; b.vy = vy; b.px = att.x; };
    if (e.st === 'fly') {
      const lim = 240 * dt, end = e.x + e.vx * Math.max(0, (e.y - 140) / Math.max(1, -e.vy)); e.x += clamp(tgt.x - end, -lim, lim);        // يتبع الخصم على خفيف
      e.x += e.vx * dt; e.y += e.vy * dt;
      for (let k = 0; k < 2; k++) this.addFx('spk', e.x - e.vx * dt * this.rand(), e.y - e.vy * dt * this.rand(), { life: 0.28, vx: (this.rand() - 0.5) * 420, vy: (this.rand() - 0.3) * 420, w: 3 + this.rand() * 4, th });
      if (Math.abs(tgt.x - e.x) < HALF + R + 14 && e.y < tgt.y + tgt.h + R && e.y > tgt.y - R && this.vulnerable(tgt)) { e.st = 'shock'; e.t = 0; this.emit('sfx', { s: 'shock', slot: att.slot }); this.addFx('rays', e.x, e.y, { life: 0.4, sc: 0.8, th, seed: 3, bk: 1 }); }
      else if (e.y <= R || e.x < -200 || e.x > C.WORLD + 200) {                    // ما صابت: تنفجر على الأرض وترتد
        e.y = R; this.emit('sfx', { s: 'boom', slot: att.slot }); this.emit('sfx', { s: 'zap', slot: att.slot }); this.shake = Math.max(this.shake, 14);
        this.addFx('pow', e.x, 40, { life: 0.4, sc: 1.1, th, seed: this.rand() * 99, bk: 1 }); this.addFx('gwave', e.x, 0, { life: 0.5, sc: 0.7, th, bk: 1 }); this.addFx('crack', e.x, 0, { life: 1.1, sc: 0.6, th, bk: 1, seed: Math.floor(this.rand() * 9999) }); this.sparks(e.x, 30, 20, 760, th, 260);
        if (Math.abs(tgt.x - e.x) < 135 && tgt.y < 70 && this.vulnerable(tgt)) { tgt.zap = 0.5; this.strike(att, tgt, { dmg: 10, push: 50, stun: 0.4, kd: true, special: true, sfx: 'big', hy: tgt.y + 90, col: th.l }); }
        back(-e.face * 120, 900);
      }
      return;
    }
    // تكهرب: أربع ضربات والكرة لاصقة في صدره تلف
    const dir = Math.sign(tgt.x - att.x) || e.face; e.x += (tgt.x - dir * 34 - e.x) * Math.min(1, dt * 16); e.y += (tgt.y + tgt.h * 0.56 - e.y) * Math.min(1, dt * 16); this.shake = Math.max(this.shake, 5);
    if (this.rand() < 0.8) this.sparks(tgt.x + (this.rand() - 0.5) * 70, tgt.y + 40 + this.rand() * 210, 2, 460, th);
    if (e.n < e.dmg.length && e.t >= e.n * 0.15) {
      const last = ++e.n === e.dmg.length, hit = this.vulnerable(tgt) && !this.blocking(tgt); if (hit) tgt.zap = last ? 0.75 : 0.4; this.lvl = last || e.n === 1 ? 1 : 0; if (!this.lvl) this.sparks(tgt.x, tgt.y + 150, 14, 620, th);        // الضربات اللي بالنص بدون انفجار عشان يبين وهو يتكهرب
      this.strike(att, tgt, { dmg: e.dmg[e.n - 1], push: last ? 70 : 1, stun: 0.6, kd: last, special: true, sfx: last ? 'big' : 'heavy', shake: last ? 15 : 8, launch: 1.2, hy: tgt.y + tgt.h * 0.56, col: th.l }); if (!alive()) return;
      if (last) { this.addFx('gwave', tgt.x, 0, { life: 0.5, sc: 0.7, th, bk: 1 }); this.emit('sfx', { s: 'zap_fire', slot: att.slot }); back(-dir * 200, 780); }
    }
  }
  /* زلزال الاحتفال (إبراهيم الشرقي ورونالدو): الجدول الزمني كله بالثواني */
  runSiu(f, o, a, dt) {
    const sp = a.spec, face = a.face, b = f.ball, t = a.k = (a.k || 0) + dt, th = this.th, Q = SIU, edge = face > 0 ? f.x - this.cam : this.cam + C.W - f.x; let step = false;
    const u = clamp((t - Q.jump) / (Q.land - Q.jump), 0, 1); a.flying = t >= Q.jump && t < Q.land; a.lift = a.flying ? sp.lift * (1 - Math.pow(Math.abs(2 * u - 1), 2.2)) : 0;
    if (t < Q.free) f.invuln = Math.max(f.invuln, 0.1);
    if (t > 0.45 && t < Q.look && edge < sp.gap + 90) { step = true; f.x = clamp(f.x + face * Math.min(sp.gap + 90 - edge, 330 * dt), C.LEFT, C.RIGHT); }        // لو وراه الجدار يتقدم عشان يكون لرونالدو مكان
    const fr = t < 0.1 ? 1 : t < 0.44 ? 2 : t < Q.look ? 0 : t < Q.look + 0.1 ? 3 : t < Q.smile ? 4 : t < Q.front ? 5 : t < Q.crouch ? 6 : t < Q.jump ? 7 : t < Q.land ? (u < 0.22 ? 8 : u < 0.44 ? 9 : u < 0.55 ? 10 : u < 0.7 ? 11 : u < 0.83 ? 12 : 13) : t < Q.stand ? 14 : t < Q.stand + 0.3 ? 15 : 16;
    a.pf = fr || (step ? Math.floor(t * 20) : Math.floor(t * 12)) % 16 + 1; a.pk = fr ? '34_super' : step ? '34_walk_forward' : '34_idle'; a.fr = fr;
    a.frame = t < Q.stand ? 8 : 15; a.t = t >= Q.end ? 16 / a.fps + 0.001 : (t < Q.stand ? 1.5 : 15) / a.fps; a.air = a.flying;
    const mid = f.x - face * sp.gap / 2;
    // الكرة: شوتة لفوق لين تختفي، وترجع بعد الزلزال
    if (t < Q.free && !b.off) {
      a.ball = true; b.ctl = true; if (!a.b0) a.b0 = [(b.x - f.x) * face, b.y];
      if (t < Q.kick) { const k = t / Q.kick; b.x = f.x + face * (a.b0[0] + (112 - a.b0[0]) * k); b.y = a.b0[1] + (150 - a.b0[1]) * k * k; b.vy = 0; b.rot += face * dt * 8; }
      else { b.y += 2500 * dt; b.x += face * 60 * dt; b.rot += face * dt * 22; for (let i = 0; i < 2; i++) this.addFx('spk', b.x + (this.rand() - 0.5) * 30, b.y - 30, { life: 0.3, vx: (this.rand() - 0.5) * 80, vy: -200 - this.rand() * 400, w: 4 + this.rand() * 4, th }); if (b.y > 900) b.off = true; }
    }
    if (t >= Q.kick && !a.ev.kick) { a.ev.kick = 1; this.emit('sfx', { s: 'ball_kick', slot: f.slot }); this.emit('sfx', { s: 'ball_up', slot: f.slot }); this.shake = Math.max(this.shake, 9); this.addFx('ring', b.x, b.y, { life: 0.3, sc: 1.4, col: '#ffffff' }); this.addFx('rays', b.x, b.y, { life: 0.35, sc: 0.6, th, seed: 2, bk: 1 }); this.sparks(b.x, b.y, 16, 620, th, 320); }
    if (t >= 0.38 && !a.ev.guest) {
      a.ev.guest = 1; const x = face > 0 ? Math.min(f.x - 560, this.cam - 130) : Math.max(f.x + 560, this.cam + C.W + 130);
      this.ents.push({ type: 'guest', owner: f.slot, face, dir: face, x, y: 0, t: 0, st: 'run', fr: 1, key: sp.guest, song: 'crowd_rise' }); this.emit('sfx', { s: 'crowd_rise', slot: f.slot });
    }
    if (t > Q.look - 0.15 && t < Q.jump + 0.1) { const q = this.focus || (this.focus = { k: 0 }); q.x = mid; q.y = 215; q.z = 1.34; q.until = this.now + 0.05; }      // تقريب على الابتسامة
    [[Q.smile + 0.18, -face * (sp.gap - 24), 240], [Q.smile + 0.4, -face * 24, 241]].forEach(([at, dx, y], i) => { if (t < at || a.ev['g' + i]) return; a.ev['g' + i] = 1; this.addFx('glint', f.x + dx, y, { life: 0.42, sc: 0.62 }); this.emit('sfx', { s: 'glint', slot: f.slot }); });
    if (t >= Q.jump && !a.ev.jump) { a.ev.jump = 1; this.emit('sfx', { s: 'siu_jump', slot: f.slot }); this.shake = Math.max(this.shake, 8); [f.x, f.x - face * sp.gap].forEach(x => { this.addFx('gwave', x, 0, { life: 0.4, sc: 0.45, th, bk: 1 }); for (let i = 0; i < 6; i++) this.addFx('dust', x + (i - 2.5) * 22, 4, { life: 0.5, sc: 1, vx: (i - 2.5) * 90 }); }); }
    if (a.flying && this.rand() < 0.9) { const x = this.rand() < 0.5 ? f.x : f.x - face * sp.gap; this.addFx('spk', x + (this.rand() - 0.5) * 120, a.lift + this.rand() * 180, { life: 0.3, vx: 0, vy: (u < 0.5 ? -1 : 1) * (260 + this.rand() * 360), w: 3 + this.rand() * 4, th }); }
    if (t >= Q.land && !a.ev.land) {
      a.ev.land = 1; this.emit('sfx', { s: 'siu', slot: f.slot }); this.emit('sfx', { s: 'siu_land', slot: f.slot }); this.quake(mid, th, 0.8);
      [f.x, f.x - face * sp.gap].forEach((x, i) => { this.addFx('crack', x, 0, { life: 1.9, sc: 0.8, th, bk: 1, seed: Math.floor(this.rand() * 9999) }); this.addFx('gwave', x, 0, { t: -0.05 * i, life: 0.6, sc: 0.8, th, bk: 1 }); });
      this.addFx('siu', mid, 430, { life: 1.35, th, bk: 0 });
      const dir = o.x >= f.x ? 1 : -1; this.ents.push({ type: 'siuwave', owner: f.slot, face: dir, x: f.x + dir * 40, y: 0, t: -0.26, st: 'go', go: 70, n: 0, v: sp.speed, dmg: sp.dmg });
    }
    if (t > Q.land && t < Q.stand - 0.25) {                                    // حلقات الصيحة من فمهم، وفلاشات الجمهور
      a.roarT = (a.roarT || 0) - dt; if (a.roarT <= 0) { a.roarT = 0.14; [f.x + face * 30, f.x - face * (sp.gap - 30)].forEach(x => this.addFx('sonic', x, 208, { life: 0.5, sc: 0.8, face, th })); }
      if (this.rand() < 0.35) this.addFx('glint', this.cam + this.rand() * C.W, 330 + this.rand() * 230, { life: 0.3, sc: 0.5 + this.rand() * 0.5, bk: 1 });
      this.shake = Math.max(this.shake, 5);
    }
    if (t >= Q.free && !a.ev.back) { a.ev.back = 1; a.ball = false; b.ctl = false; b.off = false; b.el = 0; b.x = f.x + face * SH.SPEC[f.id].ball.x; b.r = 980; b.vx = 0; b.vy = -500; }
  }
  /* رونالدو: يركض من ورا، يوقف، يبتسم، ينط وينزل مع إبراهيم بنفس اللحظة، ثم يرجع من وين ما جا */
  updateGuest(e, i, att, dt) {
    const a = att.state === 'attack' && att.action && att.action.spec && att.action.spec.special === 'siu' ? att.action : null, t = a ? a.k : 0, Q = SIU, run = () => 1 + Math.floor(e.t * 8.5) % 2;
    if (e.st !== 'leave' && (!a || t >= Q.stand + 0.22)) { e.st = 'leave'; e.t = 0; e.v = 120; }
    if (e.st === 'leave') {
      e.dir = -e.face; e.v = Math.min(980, e.v + 2600 * dt); e.x += e.dir * e.v * dt; e.y = Math.abs(Math.sin(e.t * 8.5 * 3.14)) * 9; e.fr = run();
      if (e.x < this.cam - 170 || e.x > this.cam + C.W + 170) this.ents.splice(this.ents.indexOf(e), 1); return;
    }
    const gx = att.x - e.face * a.spec.gap;
    if (t < Q.arrive) {
      e.x += (gx - e.x) * Math.min(1, dt / Math.max(dt, Q.arrive - t)); e.y = Math.abs(Math.sin(e.t * 8.5 * 3.14)) * 9; e.fr = run();
      if (this.rand() < 0.4) this.addFx('dust', e.x - e.face * 30, 4, { life: 0.4, sc: 0.7, vx: -e.face * 120 }); return;
    }
    if (!e.stop) { e.stop = 1; this.shake = Math.max(this.shake, 4); for (let k = 0; k < 7; k++) this.addFx('dust', gx + e.face * (20 + k * 9), 4, { life: 0.5, sc: 1, vx: e.face * (60 + k * 40) }); }
    e.x = gx + e.face * 16 * Math.max(0, 1 - (t - Q.arrive) / 0.16) * (t - Q.arrive < 0.16 ? 1 : 0); e.y = a.lift || 0;
    e.fr = t < Q.look + 0.02 ? 3 : t < Q.smile ? 4 : t < Q.front ? 5 : t < Q.crouch ? 6 : t < Q.stand ? a.fr : 15;
  }
  /* الزلزال: انفجارات تطلع من الأرض وحدة ورا وحدة لين الخصم، وهناك الانفجار الكبير */
  updateSiuwave(e, i, att, tgt, dt) {
    const th = this.th, alive = () => this.ents.indexOf(e) >= 0;
    if (e.st === 'go') {
      if (e.t < 0) { this.shake = Math.max(this.shake, 14); return; }             // الصيحة تنسمع أول، وبعدها الانفجار يمشي للخصم
      const d = e.v * dt; e.x += e.face * d; e.go += d; this.shake = Math.max(this.shake, 10);
      if (e.go >= 92) {
        e.go -= 92; e.n++; const h = 1 + 0.35 * (e.n % 2);
        this.addFx('pow', e.x, 62 * h, { life: 0.55, sc: 0.95 * h, th, seed: this.rand() * 99, fire: 1, bk: 1 }); this.addFx('gfire', e.x + (this.rand() - 0.5) * 30, 0, { life: 0.5, sc: 1.7 * h, th, bk: 1 }); this.addFx('crack', e.x, 0, { life: 1.3, sc: 0.5, th, bk: 1, seed: Math.floor(this.rand() * 9999) });
        for (let k = 0; k < 4; k++) this.addFx('rock', e.x + (this.rand() - 0.5) * 60, 8, { life: 0.8, vx: (this.rand() - 0.5) * 420, vy: 320 + this.rand() * 420, g: 1700, w: 7 + this.rand() * 9, spin: (this.rand() - 0.5) * 14 }); this.sparks(e.x, 30, 8, 640, th, 360);
        if (e.n % 2) this.emit('sfx', { s: 'siu_roll', slot: att.slot });
      }
      const k = (tgt.x - e.x) * e.face;
      if (k < 36 && k > -110 && tgt.y < 130 && this.vulnerable(tgt)) { e.st = 'burst'; e.t = 0; e.n = 0; return; }
      if (e.x < C.LEFT - 160 || e.x > C.RIGHT + 160) this.ents.splice(i, 1); return;
    }
    this.shake = Math.max(this.shake, 9); if (this.rand() < 0.7) this.addFx('gfire', tgt.x + (this.rand() - 0.5) * 130, 0, { life: 0.4, sc: 1.4 + this.rand(), th, bk: this.rand() < 0.6 ? 1 : 0 });
    if (e.n < e.dmg.length && e.t >= [0, 0.17, 0.38][e.n]) {
      const last = ++e.n === e.dmg.length, x = tgt.x;
      this.strike(att, tgt, { dmg: e.dmg[e.n - 1], push: last ? 70 : 3, stun: 0.6, kd: last, special: true, sfx: last ? 'big' : 'heavy', shake: last ? 30 : 14, launch: 1.55, burn: last, hy: tgt.y + 120, col: th.l }); if (!alive()) return;
      this.emit('sfx', { s: last ? 'boom_big' : 'boom', slot: att.slot }); if (last) { this.quake(x, th, 0.95); this.ents.splice(this.ents.indexOf(e), 1); } else this.addFx('pow', x, 70, { life: 0.5, sc: 1.2, th, seed: this.rand() * 99, fire: 1, bk: 1 });
    }
  }
  updatePlanet(e, i, att, tgt, dt) {
    e.rot += dt * e.face * (e.st === 'grind' ? 15 : 7);
    const free = () => this.ents.indexOf(e) >= 0, near = () => Math.abs(tgt.x - e.x) < e.r + HALF * 0.5 && tgt.y < 150;
    if (e.st === 'fly') {                         // يتبع الخصم على خفيف: المشي ما يفلت منه، والقفز بوقته يفلت
      const k = clamp(e.t / e.T, 0, 1), lim = 300 * dt; e.tx = clamp(e.tx + clamp(tgt.x - e.tx, -lim, lim), C.LEFT - 60, C.RIGHT + 60); if ((e.tx - e.x0) * e.face < 0) e.tx = e.x0;
      e.x = e.x0 + (e.tx - e.x0) * k; e.y = e.y0 + (138 - e.y0) * k * k + Math.sin(k * 3.14) * 34;
      if (this.rand() < 0.8) this.addFx('candy', e.x - e.face * e.r * 0.7, e.y + (this.rand() - 0.5) * e.r * 1.3, { life: 0.7, vx: -e.face * (80 + this.rand() * 260), vy: 60 + this.rand() * 160, g: 700, w: 12 + this.rand() * 9, c: Math.floor(this.rand() * 24), rot: this.rand() * 6, spin: (this.rand() - 0.5) * 14 });
      if (this.rand() < 0.7) this.addFx('spk', e.x - e.face * e.r * 0.8, e.y + (this.rand() - 0.5) * e.r * 1.6, { life: 0.3, vx: -e.face * (260 + this.rand() * 420), vy: (this.rand() - 0.4) * 200, w: 4 + this.rand() * 4, th: this.th });
      if (k < 1) return;
      e.t = 0; if (near() && this.vulnerable(tgt)) { e.st = 'grind'; e.hit = true; } else this.planetBoom(e, i, att, tgt);
      return;
    }
    // وصل: يلف على الخصم ثم ينفجر
    e.x += (tgt.x - e.face * 26 - e.x) * Math.min(1, dt * 10); this.shake = Math.max(this.shake, 9);
    if (this.rand() < 0.9) this.sparks(tgt.x - e.face * 30, 80 + this.rand() * 170, 2, 700, this.th, 160);
    if (e.n < 2 && e.t >= e.n * 0.17) {
      e.n++; this.lvl = 2; this.strike(att, tgt, { dmg: e.dmg[e.n - 1], push: 4, stun: 0.6, special: true, sfx: 'heavy', shake: 12, hy: 170, col: this.th.l }); if (!free()) return;
      this.candies(tgt.x - e.face * 40, 170, 7, 480); this.emit('sfx', { s: 'bon_pop', slot: att.slot });
    }
    if (e.t >= 0.4) this.planetBoom(e, i, att, tgt);
  }
  planetBoom(e, i, att, tgt) {
    const ok = Math.abs(tgt.x - e.x) < e.r + 60 && tgt.y < 170 && this.vulnerable(tgt);
    this.emit('sfxstop', { s: e.song }); this.emit('sfx', { s: 'boom_big', slot: att.slot }); this.emit('sfx', { s: 'planet_boom', slot: att.slot });
    if (ok) { this.lvl = 2; this.strike(att, tgt, { dmg: e.hit ? e.dmg[2] : e.dmg[2] + 8, push: 70, stun: 0.6, kd: true, special: true, sfx: 'big', launch: 1.55, shake: 30, hy: tgt.y + 140, col: this.th.l }); if (this.ents.indexOf(e) < 0) return; }
    this.quake(e.x, this.th, 0.92);
    for (let k = 0; k < 26; k++) { const q = this.rand() * 6.283, v = 300 + this.rand() * 760; this.addFx('shard', e.x + Math.cos(q) * 60, Math.max(20, e.y + Math.sin(q) * 60), { life: 0.9 + this.rand() * 0.6, vx: Math.cos(q) * v, vy: Math.sin(q) * v * 0.7 + 380, g: 1500, n: k, w: e.r, rot: q, spin: (this.rand() - 0.5) * 16 }); }
    this.candies(e.x, e.y, 22, 820, 420); this.ents.splice(this.ents.indexOf(e), 1);
    if (ok || e.hit) this.fireworks(e.x, att.slot, 11);
  }
  /* ألعاب نارية في السما: صواريخ تطلع وتنفجر بأشكال وألوان، والختام ثلاثة مع بعض */
  fireworks(x, slot, n) {
    const L = []; for (let k = 0; k < n; k++) { const end = n > 6 && k >= n - 3; L.push({ end, at: end ? 0.3 + (n - 3) * 0.2 + 0.22 : 0.12 + k * 0.2, dx: end ? (k - n + 2) * 300 : [-150, 170, -330, 340, 0, -230, 240, -420][k % 8] + (this.rand() - 0.5) * 60, y: end ? 430 + (k - n + 2 ? 0 : 45) : 345 + this.rand() * 125, c: end ? [2, 0, 1][k - n + 3] : (k * 5 + Math.floor(this.rand() * 3)) % 7, s: end ? 1.3 : 0.85 + this.rand() * 0.3, f: end ? [0, 3, 0][k - n + 3] : k % 4 }); }
    this.ents.push({ type: 'show', owner: slot, face: 1, x: -9999, y: 0, sx: x, t: 0, L });
  }
  updateShow(e, i) {
    const UP = 0.34; let left = 0;
    e.L.forEach(q => {
      if (q.done) return; left++; const x = clamp((q.end ? this.cam + C.W / 2 : e.sx) + q.dx, this.cam + 120, this.cam + C.W - 120);
      if (!q.up && e.t >= q.at) { q.up = 1; q.x = x; this.addFx('rocket', x, 40, { life: UP, vy: (q.y - 40) / UP, y0: 40, c: q.c }); this.emit('sfx', { s: 'fw_up', slot: e.owner }); }
      if (q.up && e.t >= q.at + UP) { q.done = 1; this.addFx('fw', q.x, q.y, { life: 1.25, sc: q.s, c: q.c, f: q.f, seed: this.rand() * 999 }); this.emit('sfx', { s: 'fw_pop', slot: e.owner }); }
    });
    if (!left && e.t > e.L[e.L.length - 1].at + UP + 0.65) this.ents.splice(i, 1);
  }
  /* كتارا كاتيروكي (خالد السيد): قفزة فوق الخصم ونزلة عليه */
  runButt(f, o, a, fr, dt) {
    const spec = a.spec, [up, down] = spec.at;
    const t = a.t * a.fps;                       // الفريم الحالي بالكسور
    if (fr < up) return;
    if (a.x0 == null) {                          // لحظة الإقلاع: يحدد مكان الخصم
      const d = clamp((o.x - f.x) * a.face, 0, spec.jump);
      a.x0 = f.x; a.tx = clamp(f.x + a.face * d, C.LEFT, C.RIGHT);
      this.emit('sfx', { s: 'swing', slot: f.slot });
    }
    if (fr < down) {
      if (t > (up + down) / 2 && this.rand() < 0.8) this.addFx('spk', f.x + (this.rand() - 0.5) * 80, 260 + this.rand() * 120, { life: 0.35, vx: 0, vy: 200 + this.rand() * 200, g: 0, w: 5, th: this.th });   // خطوط النزلة
      const p = clamp((t - (up - 1)) / (down - up), 0, 1);
      a.flying = true; f.x = a.x0 + (a.tx - a.x0) * p; a.lift = Math.sin(p * Math.PI) * spec.lift;
      return;
    }
    a.flying = false; a.lift = 0;
    if (!a.ev.land) {
      a.ev.land = 1; f.x = a.tx;
      this.emit('sfx', { s: 'boom_big', slot: f.slot }); this.emit('sfx', { s: 'iron_slam', slot: f.slot }); this.quake(f.x, this.th, 1);
      for (let k = 0; k < 14; k++) this.addFx('ember', f.x + (this.rand() - 0.5) * 90, 14, { life: 0.6, vx: (this.rand() - 0.5) * 620, vy: 60 + this.rand() * 240, col: this.rand() < 0.5 ? '#ffd23f' : '#e9ddc4' });
    }
    if (!a.done.hit && fr <= down + 1 && this.vulnerable(o) && Math.abs(o.x - f.x) < spec.reach && o.y < 150) {
      a.done.hit = true;
      this.strike(f, o, { dmg: spec.dmg, push: 100, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.35, shake: 9, hy: o.y + 120 });
    }
  }
  /* استدعاء: مساعد أحمد الحمادي (المرحوم) وروبوت بابا جابر */
  runSummon(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face;
    if (a.ev.sum || fr < spec.at) return;
    a.ev.sum = 1;
    this.ents.push({ type: 'summon', owner: f.slot, face, x: clamp(f.x - face * 30, C.LEFT - 80, C.RIGHT + 80), x0: f.x, y: 0, t: 0, st: 'run', cfg: spec.summon, hits: 0 });
    this.emit('sfx', { s: spec.summon.kind === 'robot' ? 'robot' : 'swing', slot: f.slot });
  }
  updateSummon(e, i, att, tgt, dt) {
    const c = e.cfg, dist = (tgt.x - e.x) * e.face;
    const gone = () => this.ents.splice(i, 1);
    if (e.st === 'run') {
      e.x += e.face * c.speed * dt;
      const off = e.x < C.LEFT - 140 || e.x > C.RIGHT + 140;
      const touch = !e.hits && this.vulnerable(tgt) && tgt.y < 130 && dist <= c.reach && dist > -60;
      if (touch) { e.st = c.kind === 'robot' ? 'bash' : 'jump'; e.t = 0; e.jx = e.x; }
      else if (c.kind === 'robot' && (off || (e.x - e.x0) * e.face > 1000)) { e.st = 'parts'; e.t = 0; e.x = clamp(e.x, C.LEFT, C.RIGHT); }
      else if (off) gone();
    } else if (e.st === 'bash') {          // صدمة الكتف ثم يتفكك
      if (!e.hits) {
        e.hits = 1;
        this.strike(att, tgt, { dmg: c.dmg[0], push: 110, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.45, shake: 9, hy: 150 });
        this.emit('sfx', { s: 'iron_hit', slot: e.owner }); this.addFx('boom', e.x + e.face * 90, 140, { life: 0.45, sc: 1.2 });
      }
      if (e.t > 0.28) { e.st = 'parts'; e.t = 0; this.emit('sfx', { s: 'iron_slam', slot: e.owner }); }
    } else if (e.st === 'parts') {
      if (e.t > 0.55) gone();
    } else if (e.st === 'jump') {          // قفزة قصيرة لين يوصل الخصم
      const k = Math.min(1, e.t / 0.22), to = tgt.x - e.face * 100;
      e.x = e.jx + (to - e.jx) * k; e.y = Math.sin(k * Math.PI) * 60;
      if (k >= 1) { e.st = 'punch'; e.t = 0; e.y = 0; }
    } else if (e.st === 'punch') {         // بوكسين
      const n = e.t < 0.24 ? 1 : 2;
      if (e.hits < n) {
        e.hits = n;
        this.strike(att, tgt, { dmg: c.dmg[n - 1], push: n === 2 ? 90 : 14, stun: 0.45, kd: n === 2, special: true, sfx: n === 2 ? 'big' : 'light', shake: 4, hy: 190 });
      }
      if (e.t < 0.24) e.x += (tgt.x - e.face * 100 - e.x) * Math.min(1, dt * 14);
      if (e.t > 0.5) { e.st = 'run'; e.t = 0; }
    }
  }
  /* نيازك علي غريب (ستيم ديك) */
  runMeteors(f, o, a, fr, dt) {
    const spec = a.spec, face = a.face;
    if (fr < spec.from) return;
    if (a.aim == null) { a.aim = clamp((o.x - f.x) * face, 190, 850); a.met = 0; a.metT = 0; this.emit('sfx', { s: 'robot', slot: f.slot }); }
    a.metT -= dt;
    if (a.met < spec.spread.length && a.metT <= 0) {
      const tx = clamp(f.x + face * Math.max(90, a.aim + spec.spread[a.met]), C.LEFT - 60, C.RIGHT + 60);
      a.met++; a.metT = spec.gap;
      this.ents.push({ type: 'meteor', owner: f.slot, face, tx, x: tx - face * 213, y: 760, t: 0, st: 'fall', hit: false, last: a.met === spec.spread.length, dmg: spec.dmg, speed: spec.speed, radius: spec.radius });
    }
  }
  meteorStrike(e, att, tgt) {
    e.hit = true;
    this.strike(att, tgt, { dmg: e.dmg, push: e.last ? 90 : 14, stun: 0.45, kd: e.last, special: true, sfx: e.last ? 'big' : 'light', burn: 1, shake: 4, hy: Math.max(80, e.y) });
  }
  updateEnts(dt) {
    this.lvl = 2;
    for (let i = this.ents.length - 1; i >= 0; i--) {
      const e = this.ents[i]; if (!e) continue; const att = this.f[e.owner], tgt = this.f[1 - e.owner]; e.t += dt; this.th = SH.themeOf(att.id, true);
      if ((e.type === 'wolf' || e.type === 'skel' || e.type === 'summon') && /run|leap|jump/.test(e.st) && this.rand() < 0.7) this.addFx('gfire', e.x - e.face * (30 + this.rand() * 40), Math.max(0, e.y || 0) * 0.6, { life: 0.35, sc: 0.55 + this.rand() * 0.3, th: this.th, bk: 1 });
      if (e.type === 'summon') this.updateSummon(e, i, att, tgt, dt);
      else if (e.type === 'pillar') this.updatePillar(e, i, att, tgt, dt);
      else if (e.type === 'planet') this.updatePlanet(e, i, att, tgt, dt);
      else if (e.type === 'show') this.updateShow(e, i);
      else if (e.type === 'zball') this.updateZball(e, i, att, tgt, dt);
      else if (e.type === 'guest') this.updateGuest(e, i, att, dt);
      else if (e.type === 'siuwave') this.updateSiuwave(e, i, att, tgt, dt);
      else if (e.type === 'meteor') {
        if (e.st === 'fall') {
          e.y -= e.speed * dt; e.x = e.tx - e.face * Math.max(0, e.y) * 0.28;
          if (e.y <= 0) {
            e.y = 0; e.st = 'boom'; e.t = 0;
            if (!e.hit && this.vulnerable(tgt) && Math.abs(tgt.x - e.x) < e.radius && tgt.y < 120) this.meteorStrike(e, att, tgt);
            this.emit('sfx', { s: e.last ? 'boom_big' : 'iron_slam', slot: e.owner }); this.shake = Math.max(this.shake, e.last ? 8 : 4);
            this.addFx('ring', e.x, 10, { life: 0.3, sc: 0.9, col: '#c58bff' });
            for (let k = 0; k < 8; k++) this.addFx('ember', e.x, 20, { life: 0.6, vx: (this.rand() - 0.5) * 380, vy: 100 + this.rand() * 260, col: this.rand() < 0.5 ? '#a66bff' : '#e6c8ff' });
          } else if (!e.hit && e.y < 250 && this.vulnerable(tgt) && Math.abs(tgt.x - e.x) < HALF + 34 && tgt.y < e.y + 50 && tgt.y + tgt.h > e.y - 40) this.meteorStrike(e, att, tgt);
        } else if (e.t > 0.35) this.ents.splice(i, 1);
      } else if (e.type === 'skel') {
        const dist = (tgt.x - e.x) * e.face;
        if (e.st === 'exit') { if (e.t > 0.25) { e.st = 'run'; e.t = 0; } }
        else if (e.st === 'run') {
          e.x = clamp(e.x + e.face * e.speed * dt, C.LEFT - 60, C.RIGHT + 60);
          if (dist < 230 || e.t > 2.2) { e.st = 'prep'; e.t = 0; }
        } else if (e.st === 'prep') { if (e.t > 0.12) { e.st = 'leap'; e.t = 0; e.lx0 = e.x; e.ltx = clamp(tgt.x - e.face * 30, C.LEFT, C.RIGHT); } }
        else if (e.st === 'leap') {
          const k = Math.min(1, e.t / 0.3); e.x = e.lx0 + (e.ltx - e.lx0) * k; e.y = Math.sin(k * Math.PI) * 120;
          if (k >= 1) { e.st = 'boom'; e.t = 0; this.emit('sfx', { s: 'boom_big', slot: e.owner }); this.shake = Math.max(this.shake, 8);
            if (this.vulnerable(tgt) && Math.abs(tgt.x - e.x) < 170 && tgt.y < 130) this.strike(att, tgt, { dmg: 36, push: 90, stun: 0.5, kd: true, special: true, sfx: 'big', launch: 1.35, hy: 120 });
            for (let k2 = 0; k2 < 14; k2++) this.addFx('ember', e.x, 80, { life: 0.7, vx: (this.rand() - 0.5) * 420, vy: 120 + this.rand() * 300, col: this.rand() < 0.5 ? '#ffb02e' : '#e8e0c8' }); }
        } else if (e.st === 'boom') { if (e.t > 0.3) { e.st = 'smoke'; e.t = 0; } }
        else if (e.st === 'smoke') { if (e.t > 0.45) { e.st = 'gone'; } }
        if (e.st === 'gone') { this.ents.splice(i, 1); }
      } else if (e.type === 'wolf') {
        if (e.st === 'run') {
          e.x += e.face * e.speed * dt;
          const dist = (tgt.x - e.x) * e.face;
          if (dist < 200 && dist > -60 && !e.leaped) { e.leaped = true; e.st = 'leap'; e.t = 0; }
          if (e.x < C.LEFT - 100 || e.x > C.RIGHT + 100) this.ents.splice(i, 1);
        } else if (e.st === 'leap') {
          e.x += e.face * (e.speed * 0.9) * dt; e.y = Math.sin(Math.min(1, e.t / 0.38) * Math.PI) * 90;
          if (!e.hit && this.vulnerable(tgt) && Math.abs(tgt.x - e.x) < HALF + 55 && tgt.y < 150 + e.y * 0.2) {
            e.hit = true; const kd = e.last;
            this.strike(att, tgt, { dmg: att.action && att.action.spec ? att.action.spec.dmg : 7, push: 34, stun: 0.3, kd, special: true, sfx: 'light', hy: 100 });
            this.addFx('puff', e.x, 80, { life: 0.4 }); this.ents.splice(i, 1); continue;
          }
          if (e.t > 0.55) { e.st = 'run'; e.t = 0; e.y = 0; }
        }
      }
    }
  }

  /* ---------- كل مقاتل كل خطوة ---------- */
  updateFighter(f, o, inp, dt) {
    if (!inp.up || f.human) f.upLock = false;     // اللاعب: دام زر فوق مضغوط ينط من جديد كل ما ينزل. الكمبيوتر لازم يفلت
    f.flash = Math.max(0, f.flash - dt); f.invuln = Math.max(0, f.invuln - dt);
    f.animT += dt; f.t += dt; f.hurtT += dt;
    if (f.hot > 0) f.hot -= dt; if (f.burn > 0) f.burn -= dt; if (f.zap > 0) f.zap -= dt;
    if (f.hitTimer > 0) { f.hitTimer -= dt; if (f.hitTimer <= 0 && f.state !== 'hit') { f.hits = 0; f.chain = 0; } }
    if (f.buffer) { f.buffer.t -= dt; if (f.buffer.t <= 0) f.buffer = null; }
    // أمان: أي مقاتل مرفوع عن الأرض وهو مو بحالة قفز/سقوط/ممسوك لازم ينزل (ما يعلق بالهوا)
    if (f.y > 0 && f.state !== 'jump' && f.state !== 'fall' && f.state !== 'held') {
      f.vy = (f.vy || 0) - 2200 * dt; f.y += f.vy * dt;
      if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.state === 'hit' || f.state === 'block') this.emit('land', { slot: f.slot }); }
    } else if (f.y <= 0 && f.state !== 'fall') f.vy = 0;
    if (f.state === 'held') {       // لو الماسك انقطعت حركته يتحرر الممسوك
      const hb = this.f[1 - f.slot];
      if (!(hb.state === 'attack' && hb.action && hb.action.spec && (hb.action.spec.special === 'grab' || hb.action.spec.special === 'hug'))) { f.state = 'idle'; f.held = null; f.animT = 0; }
      return;
    }
    if (f.state === 'ko' || f.state === 'win') { f.guard = false; this.applyVx(f, dt, 9); return; }
    if (f.hp <= 0 && f.id === '14' && f.state !== 'ko' && f.state !== 'down' && this.lastStandOK(f, o)) { this.lastStand(f, o); return; }
    if (f.hp <= 0 && f.state !== 'fall' && f.state !== 'ko' && f.state !== 'down') this.knockdown(f, -f.face, 1.2);

    const away = f.face === 1 ? inp.left : inp.right;
    const threat = o.state === 'attack' && Math.abs(o.x - f.x) < 360 || this.proj.some(p => p.owner !== f.slot && Math.abs(p.x - f.x) < 420 && (p.vx * (f.x - p.x)) > 0) || this.ents.some(e => e.owner !== f.slot && e.type !== 'guest' && Math.abs(e.x - f.x) < 400);
    const canGuard = !this.busy(f) && !f.air && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch');
    f.guard = canGuard && (!!inp.down || (!!away && threat));
    f.low = f.guard && !!inp.down;

    switch (f.state) {
      case 'idle': case 'walk': case 'crouch': case 'run': {
        f.face = o.x >= f.x ? 1 : -1;
        if (inp.pleft || inp.pright) {
          const d = inp.pright ? 1 : -1;
          if (f.tapDir === d && this.now - f.tapT < 0.28 && !inp.down && (this.phase === 'fight' || this.training)) {
            f.tapDir = 0;
            if (d === f.face) { f.state = 'run'; f.animT = 0; }
            else if (!inp.analog) { f.state = 'backdash'; f.t = 0; f.invuln = 0.16; f.guard = false; this.emit('dash', { slot: f.slot }); break; }
          } else { f.tapDir = d; f.tapT = this.now; }
        }
        if (this.freeze <= 0) this.handlePress(f, inp);
        if (this.freeze <= 0 && inp.up && !f.upLock && !inp.down && f.state !== 'attack' && f.state !== 'jump') { f.runJump = f.state === 'run'; this.jump(f, jumpDir(inp)); }
        if (f.state === 'attack' || f.state === 'jump') break;
        const dx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        if (inp.run && f.state !== 'run' && dx === f.face) { f.state = 'run'; f.animT = 0; }
        if (inp.down) { if (f.state !== 'crouch') { f.animT = 0; } f.state = 'crouch'; f.walkDir = 0; this.applyVx(f, dt, 18); }
        else if (f.state === 'run' && dx === f.face) { if (Math.abs(o.x - f.x) > 100) f.x = clamp(f.x + dx * 560 * dt, C.LEFT, C.RIGHT); else { f.state = 'idle'; f.animT = 0; } }
        else if (dx) {
          const fwd = dx === f.face, sp = fwd ? 370 : 310;
          const nx = clamp(f.x + dx * sp * dt, C.LEFT, C.RIGHT);
          if (Math.abs(nx - o.x) <= C.MAX_GAP || Math.abs(nx - o.x) < Math.abs(f.x - o.x)) f.x = nx;
          if (f.state !== 'walk' || f.walkDir !== (fwd ? 1 : -1)) f.animT = 0; f.state = 'walk'; f.walkDir = fwd ? 1 : -1;
        } else { if (f.state !== 'idle') f.animT = 0; f.state = 'idle'; f.walkDir = 0; this.applyVx(f, dt, 18); }
        break;
      }
      case 'backdash': {
        if (f.t < 0.40) { const nx = clamp(f.x - f.face * 520 * dt, C.LEFT, C.RIGHT); if (Math.abs(nx - o.x) <= C.MAX_GAP) f.x = nx; }
        if (f.t >= 0.52) { f.state = 'idle'; f.animT = 0; }
        break;
      }
      case 'attack': {
        if (this.freeze <= 0) this.handlePress(f, inp);
        if (f.state !== 'attack') break;
        this.runAction(f, o, f.action, dt);
        this.applyVx(f, dt, 14);
        break;
      }
      case 'jump': {
        // الرسمة فيها القفز كامل (إزاحة داخل الخلية)، فهنا نحسب الارتفاع المنطقي بس للتصادم
        f.jumpT += dt * JUMP_RATE;
        const t = f.jumpT, t0 = 3 / 16, t1 = 13 / 16;
        if (t > t0 && t < t1) { const k = (t - t0) / (t1 - t0); f.y = 4 * JUMP_H * k * (1 - k); } else f.y = 0;
        if (f.human && inp.up && t <= t0) { const d = jumpDir(inp); if (d && Math.sign(f.jumpVx) !== d) f.jumpVx = d * 330; }      // لف وهو يستعد للنطة: يروح بالاتجاه الجديد
        if (f.jumpT > t0 + 0.02) f.x = clamp(f.x + f.jumpVx * dt, C.LEFT, C.RIGHT);
        if (Math.abs(f.x - o.x) > C.MAX_GAP && Math.abs(f.x - o.x) > Math.abs(f.x - dt * f.jumpVx - o.x)) f.x -= f.jumpVx * dt;
        if (f.airAtk) this.runAirAttack(f, o, dt);
        if (this.freeze <= 0) this.handlePress(f, inp);
        if (f.human && inp.up && inp.ps) { if (f.energy < C.SUPER_COST) this.emit('noenergy'); else f.buffer = { name: 'super', t: (1 - t) / JUMP_RATE + 0.15 }; }      // سوبر وهو ينط: ينطلق أول ما ينزل
        if (f.human && inp.up && !inp.down && t >= 14.2 / 16 && !f.airAtk && this.freeze <= 0 && (!f.buffer || f.buffer.name === 'jump')) {      // نزل والزر لسا مضغوط: نطة ثانية على طول
          const d = jumpDir(inp); f.runJump = Math.abs(f.jumpVx) > 400 && Math.sign(f.jumpVx) === d; f.face = o.x >= f.x ? 1 : -1;
          this.emit('land', { slot: f.slot }); this.leap(f, d, 1.2 / 16); break;
        }
        if (f.jumpT >= 1) { f.y = 0; f.airAtk = null; f.state = 'land'; f.t = 0; this.emit('land', { slot: f.slot }); }
        break;
      }
      case 'land': {
        if (f.t >= 0.06) { f.state = 'idle'; f.animT = 0; this.runBuffer(f); }
        this.applyVx(f, dt, 20); f.face = o.x >= f.x ? 1 : -1;
        if (this.freeze <= 0) this.handlePress(f, inp);
        break;
      }
      case 'hit': case 'block': {
        f.stun -= dt; this.applyVx(f, dt, 10);
        if (f.state === 'block' && inp.down) f.guard = true;
        if (f.human && f.state === 'hit') { const b = inp.pup ? 'jump' : inp.pk ? (inp.down ? 'low' : 'kick') : inp.pl ? (inp.down ? 'heavy' : 'light') : null; if (b) f.buffer = { name: b, t: 0.25, dir: jumpDir(inp) }; }
        if (f.stun <= 0) { f.state = 'idle'; f.animT = 0; this.runBuffer(f); }
        break;
      }
      case 'fall': {
        f.vy -= 2200 * dt; f.y += f.vy * dt; f.x = clamp(f.x + f.vx * dt, C.LEFT, C.RIGHT);
        if (f.y <= 0 && f.vy < 0) { f.y = 0; f.vy = 0; f.vx *= 0.3; f.state = f.hp <= 0 ? 'ko' : 'down'; f.t = 0; this.shake = Math.max(this.shake, 6); this.emit('thud', { slot: f.slot }); this.addFx('dust', f.x, 4, { life: 0.5, sc: 1.2 }); }
        break;
      }
      case 'down': {
        this.applyVx(f, dt, 12);
        if (f.t >= 0.7) { f.state = 'getup'; f.t = 0; f.invuln = 0.45; }
        break;
      }
      case 'getup': {
        if (f.t >= 0.42) { f.state = 'idle'; f.animT = 0; f.hits = 0; f.chain = 0; }
        break;
      }
    }
  }
  applyVx(f, dt, damp) {
    if (!f.vx) return;
    f.x = clamp(f.x + f.vx * dt, C.LEFT, C.RIGHT);
    f.vx *= Math.exp(-damp * dt); if (Math.abs(f.vx) < 8) f.vx = 0;
  }
  keepApart(dt) {
    const a = this.f[0], b = this.f[1];
    if (a.state === 'held' || b.state === 'held') return;
    const d = b.x - a.x;
    if (Math.abs(d) < 56 && a.y < 40 && b.y < 40 && !(a.action && (a.action.veh || a.action.flying)) && !(b.action && (b.action.veh || b.action.flying))) {
      const push = (56 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1);
      a.x = clamp(a.x - push, C.LEFT, C.RIGHT); b.x = clamp(b.x + push, C.LEFT, C.RIGHT);
    }
  }

  /* ---------- الكمبيوتر (مبني على منطق لعبة المجلس) ---------- */
  specRange(id, name) {
    const s = SH.SPEC[id][name];
    if (s.ai) return s.ai;
    if (s.special === 'nose') return 900; if (s.special === 'vehicle') return 650; if (s.special === 'wolves') return 700; if (s.special === 'grab') return 300;
    if (s.special === 'skeleton') return 800; if (s.special === 'bolt') return 720; if (s.special === 'meteors') return 850; if (s.special === 'hug') return 240; if (s.special === 'ko') return s.aura; if (s.special === 'bite') return 330;
    if (s.shots) return name === 'super' ? 800 : 650;
    if (s.hits && s.hits.some(h => h.aura)) return 200;
    if (s.hits && s.hits.every(h => h.reachFx) && s.hits.length === 1) return 200;
    return 260;
  }
  aiInput(f, o, st, dt) {
    const D = { easy: { react: 0.55, aggr: 0.45, block: 0.28, comboP: 0.15, superP: 0.35 }, normal: { react: 0.32, aggr: 0.7, block: 0.5, comboP: 0.26, superP: 0.6 }, hard: { react: 0.16, aggr: 0.95, block: 0.72, comboP: 0.34, superP: 0.85 } }[this.difficulty] || {};
    const inp = Object.assign({}, IN0);
    if (this.training || this.noAI) return inp;
    const dist = Math.abs(o.x - f.x), dir = o.x >= f.x ? 1 : -1;
    const walk = d => { if (d > 0) inp.right = 1; else inp.left = 1; };
    st.t -= dt; st.guard -= dt;
    if (st.guard <= 0 && o.state === 'attack' && dist < 330 && this.rand() < D.block * dt * 6) st.guard = 0.35 + this.rand() * 0.3;
    const lowShot = this.proj.some(p => p.owner !== f.slot && (p.ground || p.h > 90 && p.y < 130 || p.floor) && Math.abs(p.x - f.x) < 330 && p.vx * (f.x - p.x) > 0);
    if (st.guard <= 0 && this.proj.some(p => p.tor && p.owner !== f.slot && (f.x - p.x) * p.face > 0 && (f.x - p.x) * p.face < 620) && this.rand() < D.block * dt * 6) st.guard = 0.75;      // ينزل تحت وابل الحبوب
    if (lowShot && !f.air && !this.busy(f) && this.rand() < D.block * dt * 12) { inp.up = 1; inp.pup = 1; return inp; }
    if (this.ents.some(e => e.owner !== f.slot && e.type !== 'guest' && Math.abs(e.x - f.x) < 260) && !f.air && !this.busy(f) && this.rand() < D.block * dt * 6) { inp.up = 1; inp.pup = 1; return inp; }
    if (st.guard > 0 && !f.air) { inp.down = 1; return inp; }
    if (this.busy(f) || f.air) return inp;
    if (st.hold > 0) { st.hold -= dt; if (st.plan === 'run') { walk(dir); inp.run = 1; if (dist < 200) st.hold = 0; } else if (st.plan === 'in') walk(dir); else if (st.plan === 'out') walk(-dir); return inp; }
    if (st.t > 0) return inp;
    st.t = D.react * (0.6 + this.rand() * 0.8);
    const r = this.rand();
    if (f.energy >= C.SUPER_COST && dist < this.specRange(f.id, 'super') * 0.9 && this.rand() < D.superP) { inp.ps = 1; return inp; }
    if (SH.SPEC[f.id].combo2 && dist < 230 && dist > 90 && this.rand() < D.comboP * 0.7) { inp.pc2 = 1; return inp; }
    const cr = this.specRange(f.id, 'combo');
    if (dist < cr && dist > (cr > 400 ? 260 : 120) && r < D.comboP) { inp.pl = 1; inp.pk = 1; return inp; }
    if (dist < 175) {
      if (r < D.aggr * 0.75) { const v = this.rand(); if (v < 0.4) inp.pl = 1; else if (v < 0.62) inp.pk = 1; else if (v < 0.76) { inp.down = 1; inp.pk = 1; } else { inp.down = 1; inp.pl = 1; } }
      else if (r < 0.9) { st.plan = 'out'; st.hold = 0.25 + this.rand() * 0.3; }
      else { inp.up = 1; inp.pup = 1; if (this.rand() < 0.5) inp.right = 1; }
      return inp;
    }
    if (dist > 520 && this.rand() < 0.5) { st.plan = 'run'; st.hold = 0.5 + this.rand() * 0.4; return inp; }
    st.plan = this.rand() < D.aggr ? 'in' : 'out'; st.hold = 0.3 + this.rand() * 0.5;
    return inp;
  }

  /* ---------- الخطوة الرئيسية ---------- */
  step(dt, inputs) {
    this.now += dt; this.pt += dt;
    this.updateFx(dt); this.updatePower(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    if (this.freeze > 0) {
      this.freeze -= dt; const c = this.cut;
      if (c) { c.t += dt; if (!c.said && c.t >= 0.32) { c.said = 1; this.emit('cutname'); } if (!c.out && c.t >= C.CUT - 0.2) { c.out = 1; this.emit('cutend'); } }
      if (this.freeze > 0) return;
      if (c) { this.cut = null; this.ignite(this.f[c.slot]); }
    }
    // مراحل الجولة
    if (this.phase === 'ready') { if (this.pt >= 1.7) { this.phase = 'go'; this.pt = 0; this.emit('fight'); } }
    else if (this.phase === 'go') { if (this.pt >= 0.7) { this.phase = 'fight'; this.pt = 0; } }
    const fighting = this.phase === 'fight' || this.phase === 'go' || this.training;
    const inp = [0, 1].map(i => {
      const f = this.f[i];
      if (!fighting) return IN0;
      if (f.human) return inputs[i] || IN0;
      return this.aiInput(f, this.f[1 - i], this.ai[i], dt);
    });
    this.f.forEach((f, i) => this.updateFighter(f, this.f[1 - i], inp[i], dt));
    this.keepApart(dt);
    this.f.forEach(f => { if (SH.SPEC[f.id].ball) this.updateBall(f, dt, Math.abs(this.f[1 - f.slot].x - f.x)); });
    this.updateProj(dt); this.updateEnts(dt);
    // تدريب: يعيد الصحة
    if (this.training && !this.noRevive) { this.f.forEach(f => { if (f.hp > 0 && f.hp < f.maxHp && this.now - f.hurtAt > 5) f.hp = Math.min(f.maxHp, f.hp + 150 * dt); if (f.state === 'ko' || f.hp <= 0 && f.state === 'down') { f.hp = f.maxHp; f.state = 'idle'; } }); }
    // الكاميرا
    const mid = (this.f[0].x + this.f[1].x) / 2;
    const tc = clamp(mid - C.W / 2, 0, C.WORLD - C.W);
    this.cam += (tc - this.cam) * Math.min(1, dt * 9);
    // قيود الشاشة
    const lo = this.cam + C.EDGE, hi = this.cam + C.W - C.EDGE;
    this.f.forEach(f => { if (f.state !== 'held' && !(f.action && f.action.spec && f.action.spec.special === 'vehicle')) f.x = clamp(f.x, Math.max(C.LEFT, lo - 40), Math.min(C.RIGHT, hi + 40)); });
    // نهاية الجولة
    if (this.phase === 'fight' && !this.training) {
      this.timer -= dt;
      const dead = this.f.findIndex(f => f.hp <= 0);
      if (dead < 0 && this.timer <= 0) {       // انتهى الوقت والشيخ صالح متأخر: ما ينهزم بالوقت بعد
        const k = this.f.findIndex(f => f.id === '14' && f.hp > 0 && f.hp < this.f[1 - f.slot].hp && f.lastRound !== this.round);
        if (k >= 0 && this.lastStandOK(this.f[k], this.f[1 - k])) { this.lastStand(this.f[k], null); this.timer = 6; }
      }
      if (dead >= 0 || this.timer <= 0) this.endRound(dead);
    } else if (this.phase === 'roundover') {
      if (this.pt >= 3.2) { if (this.winner >= 0) { this.phase = 'over'; this.pt = 0; this.emit('over', { winner: this.winner }); } else this.startRound(); }
    }
  }
  endRound(dead) {
    let w = -1;
    if (dead >= 0) w = 1 - dead;
    if (dead >= 0 && this.f[0].hp <= 0 && this.f[1].hp <= 0) w = -1;
    if (dead < 0) { const a = this.f[0].hp, b = this.f[1].hp; w = a === b ? -1 : a > b ? 0 : 1; }
    this.phase = 'roundover'; this.pt = 0; this.roundWinner = w;
    if (w >= 0) { this.score[w]++; this.f[w].perfect = this.f[w].hp >= this.f[w].maxHp; }
    this.emit('ko', { winner: w, time: dead < 0 });
    if (w >= 0 && SH.SPEC[this.f[w].id].candy && !this.ents.some(e => e.type === 'show')) this.fireworks(this.f[w].x, w, 5);      // القوتي يحتفل بألعاب نارية
    if (w >= 0 && this.score[w] >= this.winsNeeded) this.winner = w;
    this.f.forEach((f, i) => { if (i === w && f.hp > 0) { f.action = null; f.state = 'win'; f.t = 0; } });
  }
  /* تعتيم الساحة وقت السوبر، وتقريب الشاشة والوميض لحظة الضربة */
  updatePower(dt) {
    const on = this.f.some(f => f.state === 'attack' && f.action && f.action.name === 'super' && f.action.frame < 15) || this.proj.some(p => p.lv === 2) || this.ents.some(e => e.type === 'show' ? e.L.length > 6 : e.type !== 'zball' && e.st !== 'leave');
    const mid = !on && (this.f.some(f => f.state === 'attack' && f.action && f.action.kind === 'special' && f.action.frame < 15) || this.proj.length > 0 || this.ents.length > 0), to = on ? 1 : mid ? 0.62 : 0;
    this.dim += (to - this.dim) * Math.min(1, dt * (to > this.dim ? 14 : 5));
    if (this.hitstop > 0) this.f.forEach(f => { f.flash = Math.max(0, f.flash - dt); });        // الوميض الأبيض ما يطول مع التوقف
    if (this.focus) { const q = this.focus, on = this.now < q.until; q.k += ((on ? 1 : 0) - q.k) * Math.min(1, dt * (on ? 5 : 8)); if (!on && q.k < 0.01) this.focus = null; }
    ['punch', 'glare'].forEach(k => { const p = this[k]; if (p && (p.t += dt) >= p.life) this[k] = null; });
  }
  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const e = this.fx[i]; e.t += dt;
      if (e.vx) e.x += e.vx * dt; if (e.vy) { e.y += e.vy * dt; if (e.g) e.vy -= e.g * dt; }
      if (e.t >= e.life) this.fx.splice(i, 1);
    }
    // حرارة وحرق على المصاب
    this.f.forEach(f => {
      if (f.burn > 0 && this.rand() < 0.6) this.addFx('ember', f.x + (this.rand() - 0.5) * 60, f.y + 80 + this.rand() * 180, { life: 0.5, vx: (this.rand() - 0.5) * 40, vy: 80 + this.rand() * 100, col: this.rand() < 0.5 ? '#ffb02e' : '#ff5a1e' });
      if (f.hot > 0 && this.rand() < 0.5) this.addFx('steam', f.x + (this.rand() - 0.5) * 50, f.y + 200 + this.rand() * 60, { life: 0.8, vy: 70, vx: (this.rand() - 0.5) * 20 });
    });
  }
}
function spec32(a) { return a.spec.dmg || 32; }

root.SH.Match = Match; root.SH.Fighter = Fighter; root.SH.NOSE_LEN = NOSE_LEN; root.SH.IN0 = IN0;
root.SH.HALF = HALF;
if (typeof module !== 'undefined') module.exports = root.SH;
})(typeof window !== 'undefined' ? window : globalThis);
