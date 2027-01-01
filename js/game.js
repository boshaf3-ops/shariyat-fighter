/* المعهد فايتر (ALMAHAD FIGHTER) — الواجهة، التحكم، الصوت، ومقدمة التحريك */
(function (SH) {
'use strict';
const C = SH.C, $ = id => document.getElementById(id), A = window.SHAudio;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SHORT = { '01': 'مشعل', '02': 'د. عامر', '03': 'الحمري', '04': 'سرور', '05': 'البردولي', '06': 'إبليس', '07': 'الحسيني', '08': 'هنو', '09': 'عبدالقادر', '10': 'عدنان', '11': 'رشيد', '12': 'جدي', '13': 'إبراهيم', '14': 'صالح نور', '15': 'بوجيري', '16': 'موسى', '17': 'الحمادي', '18': 'غريب', '19': 'أ. الحمادي', '20': 'بابا جابر', '21': 'السليطي', '22': 'سلمان', '23': 'جاسم', '24': 'أبو حمزة', '25': 'ياسين', '26': 'علي رمضان', '27': 'عبدالستار', '28': 'نضال', '29': 'سيد ربيع', '30': 'مروان', '31': 'خالد السيد', '32': 'بوشافع', '33': 'القوتي', '34': 'الشرقي' };
const cv = $('cv'), R = new SH.Renderer(cv), cvTop = $('cvTop'), R2 = new SH.Renderer(cvTop);
const G = SH.game = { screen: 'title', mode: 'single', picks: [null, null], stage: null, match: null, playing: false, paused: false, intro: null, trainStage: 'primary_religious_institute', diff: localStorage.getItem('shariyat.diff') || 'normal' };

/* ---------- حجم الشاشة ---------- */
function fit() { const s = Math.min(innerWidth / 1280, innerHeight / 720); $('app').style.transform = 'scale(' + s + ')'; G.scale = s; }
addEventListener('resize', fit); fit();
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

/* ---------- الشاشات ---------- */
const SCREENS = ['title', 'select', 'stage', 'vs', 'result', 'pause', 'moves', 'help', 'settings', 'count', 'cup', 'side', 'champ', 'phone'];
const stack = [];
function show(name, push) {
  if (push) stack.push(G.screen);
  G.screen = name; G.navLock = performance.now() + 450;      // ضغطات المباراة ما تتعدى على أزرار الشاشة الجديدة
  SCREENS.forEach(n => { const el = $('s-' + n); if (el) el.hidden = n !== name; });
  $('hud').hidden = !(G.playing && (name === 'fight' || name === 'pause'));
  if (name === 'pause') $('hud').hidden = false;
}
function back() { const p = stack.pop() || 'title'; show(p); if (p === 'title') titleMenu('tMenu'); }
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { A.play('back'); goBack(); }));
function goBack() {
  if (G.screen === 'phone') { PHU.back(); return; }
  if (G.mode === 'cup') { if (G.screen === 'select') { if (!CUP.selBack()) { toTitle(); CUP.menu(); } return; } if (G.screen === 'count') { toTitle(); titleMenu('tCupG'); return; } if (G.screen === 'side') { CUP.sideBack(); return; } if (G.screen === 'cup') { CUP.quit(); return; } if (G.screen === 'champ') { quitToMenu(); return; } }
  if (G.screen === 'select') { if (sel.step === 1) { sel.step = 0; G.picks[0] = null; renderSel(); return; } show('title'); titleMenu(G.mode === 'duo' ? 'tDuo' : 'tMode'); stack.length = 0; return; }
  if (G.screen === 'stage') { show('select'); sel.step = 1; G.picks[1] = null; renderSel(); return; }
  if (G.screen === 'settings' || G.screen === 'moves' || G.screen === 'help') { const p = stack.pop() || 'title'; show(p); if (p === 'title') titleMenu('tMenu'); if (p === 'pause') $('hud').hidden = false; return; }
}
function toTitle() { show('title'); stack.length = 0; if (!G.burst) enterTitlePage(); A.music('title'); }
function titleMenu(id) { ['tMenu', 'tMode', 'tDuo', 'tCup', 'tCupG'].forEach(n => $(n).hidden = n !== id); }

/* ---------- التحميل ---------- */
function loadProg(done, total) { $('loadFill').style.width = (done / total * 100) + '%'; $('loadTxt').textContent = 'جاري التحميل… ' + Math.round(done / total * 100) + '%'; }
const idle = id => [SH.sheetPath(id + '_idle')];
const INTRO_IDS = ['03', '06'], INTRO_SHEETS = ['idle', 'punch', 'kick', 'low_punch', 'walk_forward', 'walk_backward', 'defeat', 'victory', 'jump', 'crouch', 'combo', 'combo_fx', 'super', 'super_fx'];
async function boot() {
  // المقدمة تحتاج بس الأربع شخصيات وبعض صحائفهم؛ الباقي يتحمل بالخلفية عشان يبدأ الضغط فوراً
  const introAssets = [].concat(...INTRO_IDS.map(id => INTRO_SHEETS.map(n => id + '_' + n).filter(k => window.SH_BB[k]).map(SH.sheetPath)), SH.COMMON, [SH.stageImg('primary_religious_institute').src]);
  await SH.preload(introAssets, loadProg);
  $('loadBox').hidden = true; $('pressAny').hidden = false;
  G.ready = true; G.screen = 'title';
  startAttract();
  const faces = SH.CHARS.map(c => SH.face(c.id)).concat(SH.CHARS.map(c => SH.portrait(c.id))), idles = SH.CHARS.map(c => SH.sheetPath(c.id + '_idle'));
  SH.preload(faces.concat(idles));
  const q = new URLSearchParams(location.search);
  if (q.get('fight')) { const [a, b] = q.get('fight').split(','); G.mode = q.get('mode') || 'training'; G.picks = [a, b || '02']; G.stage = (SH.STAGES.some(s => s.id === q.get('stage')) ? q.get('stage') : '') || 'primary_religious_institute'; startMatch(); }
  else if (G.pendingStart) { G.pendingStart = false; startIntro(); }
}

/* ---------- الصوت ---------- */
function ui(n) { A.play(n); }
const VO = id => SH.byId[id];
function voice(slot, id, kind) { const c = VO(id); if (c) A.voice(slot, c.voice, kind, c.pitch); }
function handleEvents(m, quiet) {
  const evs = m.ev; m.ev = [];
  for (const e of evs) {
    switch (e.n) {
      case 'round': if (!quiet) { banner(e.last ? 'الجولة الأخيرة' : 'الجولة ' + e.num, 'ROUND ' + e.num); ui(e.last ? 'final_round' : 'round' + Math.min(5, m.round)); } break;
      case 'fight': if (!quiet) { banner('قاتل!', 'FIGHT'); ui('fight'); } break;
      case 'swing':
        if (e.name === 'basic') { A.play('swing'); if (Math.random() < 0.45) voice(e.slot, e.id, 'atk'); }
        else { A.play('swing'); const sp = SH.SPEC[e.id][e.name]; if (!(sp && sp.cry && e.name === 'combo')) voice(e.slot, e.id, e.name === 'super' && !(sp && sp.cry) ? 'big' : 'atk'); }   // اللي عنده صرخة خاصة تطلع لحظة ما يفتح فمه
        break;
      case 'whiff': A.play('whiff'); break;
      case 'hit': A.play(e.sfx || 'light'); if (e.heavy) voice(e.slot, m.f[e.slot].id, 'hurt'); break;
      case 'block': A.play('block'); break;
      case 'thud': A.play('thud'); break;
      case 'jump': A.play('jump'); break;
      case 'land': A.play('land'); break;
      case 'dash': A.play('whiff'); break;
      case 'sfx': A.play(e.s); break;
      case 'sfxstop': A.stop(e.s); break;
      case 'shout': speak(e.text); break;
      case 'noenergy': A.play('noenergy'); break;
      case 'super': A.play('super'); break;                       // لقطة الوجه واسم الضربة يرسمها js/power.js
      case 'cutname': A.play('iron_slam'); break;
      case 'cutend': A.play('sword_big'); break;
      case 'hits': { const el = $('hits' + (e.slot + 1)); el.textContent = e.cnt + ' ضربات متتالية!'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); if (e.cnt === 3) A.play('combo_v'); break; }
      case 'ko':
        if (quiet) break;
        banner(e.time ? 'انتهى الوقت' : 'K.O.', e.time ? 'TIME' : ''); ui(e.time ? 'time' : 'ko');
        { const l = m.f.find(f => f.hp <= 0); if (l) voice(l.slot, l.id, 'die'); }
        flash();
        break;
      case 'over': if (!quiet) setTimeout(() => { if (G.match === m) showResult(e.winner); }, 1800); break;
    }
  }
}
let bTimer = 0;
function speak(text) {   // صيحة الحركة بصوت رجّال غليظ (صوت المتصفح العربي إن وُجد)
  if (A.muted || !window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; const v = speechSynthesis.getVoices().find(v => /^ar/i.test(v.lang)); if (v) u.voice = v; u.pitch = 0.2; u.rate = 0.8; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}
function banner(txt, small) { const b = $('banner'); b.innerHTML = (small ? '<small>' + small + '</small>' : '') + txt; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
function flash() { const f = $('flashOv'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

/* ---------- التحكم ---------- */
const KEYMAP = {
  single: [{ left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], k: ['KeyZ', 'KeyJ'], k2: ['KeyX', 'KeyK'], l: ['KeyA', 'KeyL'], s: ['KeyS', 'KeyI'] }],
  duo: [{ left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], k: ['KeyF'], k2: ['KeyG'], l: ['KeyH'], s: ['KeyT'] },
        { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], k: ['KeyJ'], k2: ['KeyK'], l: ['KeyL'], s: ['KeyI'] }]
};
const keys = new Set();
const pads = [{ h: {}, e: {} }, { h: {}, e: {} }];
const pend = [{}, {}];     // ضغطات تنتظر الخطوة القادمة (للأزرار بس تتنظف بعد ما تنقرأ)
const touchHeld = { left: 0, right: 0, up: 0, down: 0, lean: 0, l: 0, k: 0, s: 0 };
/* مين يتحكم بكل مقاتل: {map أزرار الكيبورد، pads أي يد، touch اللمس}. بالكأس يتحدد من شاشة اختيار الجهة */
function ctlOf(slot) {
  if (G.mode === 'cup') return (G.cupCtl || [])[slot] || null;
  const duo = G.mode === 'duo'; return slot && !duo ? null : { map: KEYMAP[duo ? 'duo' : 'single'][slot], pads: [slot], touch: slot === 0 };
}
function heldOf(slot) {
  const ctl = ctlOf(slot), map = ctl.map;
  const h = {}; const any = list => list.some(k => keys.has(k));
  h.left = any(map.left) ? 1 : 0; h.right = any(map.right) ? 1 : 0; h.up = any(map.up) ? 1 : 0; h.down = any(map.down) ? 1 : 0;
  h.l = any(map.l) ? 1 : 0; h.k = (any(map.k) || any(map.k2)) ? 1 : 0; h.s = any(map.s) ? 1 : 0;
  ctl.pads.forEach(i => { const pad = pads[i]; if (!pad.h) return; for (const k of ['left', 'right', 'up', 'down', 'l', 'k', 's']) if (pad.h[k]) h[k] = 1; if (pad.h.lean) h.lean = pad.h.lean; if (pad.h.analog) h.analog = pad.h.analog; });
  if (ctl.touch && isTouch) { for (const k of ['left', 'right', 'up', 'down', 'l', 'k', 's']) if (touchHeld[k]) h[k] = 1; if (touchHeld.lean) { h.lean = touchHeld.lean; h.analog = 1; } }
  return h;
}
const prevHeld = [{}, {}];
/* ---------- الجوالات: كل خطوة لعب تقرأ تغيير واحد بالترتيب ---------- */
const PH = SH.Phone, slotOf = i => [0, 1].find(s => { const c = ctlOf(s); return c && c.pads.includes(i); });
function stepPhones() { pads.forEach((pd, i) => { if (pd.phone && PH.has(i)) pd.h = PH.shift(i).h; }); }
function phoneTurn(i, cmd) {          // بالثنائي كل جوال يختار مقاتله هو، وشاشة الربط ما تبدأ إلا والاثنين متصلين
  if (G.screen === 'select' && G.mode === 'duo' && pads[0].on && pads[1].on) return i === sel.step;
  return !(G.screen === 'phone' && cmd === 'ok' && PH.count() < PH.N);
}
function phoneInfo(i) {               // اللي ينكتب على شاشة الجوال
  if (G.playing && G.match) {
    const s = slotOf(i); if (s === undefined) return { m: 'هذي المباراة للاعب الأول بس' }; const c = SH.byId[G.picks[s]], sp = SH.SPEC[c.id], mv = [['□ ثم ✕', sp.combo.name]];
    if (sp.combo2) mv.push(['✕ ثم □', sp.combo2.name]); mv.push(['△', sp.super.name]); return { m: G.paused ? 'إيقاف مؤقت' : '', id: c.id, n: c.ar, face: SH.face(c.id).replace(/^img\//, ''), mv };
  }
  if (G.screen === 'select') return { m: G.mode === 'duo' && pads[0].on && pads[1].on && i !== sel.step ? 'انتظر، ' + PH.WHO[sel.step] + ' يختار' : 'اختر مقاتلك: ✕ موافق، ○ رجوع' };
  return { m: G.screen === 'side' ? 'حرّك العصا لجهة مقاتلك' : 'متصل. ✕ موافق، ○ رجوع' };
}
let phT = 0;
function framePhones(dt) {
  if (isTouch && G.playing) $('touch').hidden = PH.count() > 0;
  if ((phT += dt) < 0.15) return; phT = 0; pads.forEach((pd, i) => { if (PH.has(i)) PH.tell(i, phoneInfo(i)); });
}
function readInput(slot) {
  const h = heldOf(slot), p = prevHeld[slot], pe = pend[slot];
  const inp = { left: h.left, right: h.right, up: h.up, down: h.down, lean: h.lean || 0, analog: h.analog || 0, pl: 0, pk: 0, ps: 0, pup: 0, pleft: 0, pright: 0, run: 0 };
  inp.pl = (h.l && !p.l) || pe.l ? 1 : 0; inp.pk = (h.k && !p.k) || pe.k ? 1 : 0; inp.ps = (h.s && !p.s) || pe.s ? 1 : 0;
  inp.pup = (h.up && !p.up) || pe.up ? 1 : 0; inp.pleft = (h.left && !p.left) ? 1 : 0; inp.pright = (h.right && !p.right) ? 1 : 0;
  prevHeld[slot] = h; pend[slot] = {};
  return inp;
}
function pollPads() {
  const gps = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; let n = 0;
  pads.forEach((pd, i) => {
    const ph = pd.phone = PH.has(i), g = ph ? null : gps[n++], wasUp = pd.h && pd.h.up; pd.h = {}; pd.on = !!(ph || g); if (!pd.on) return;      // الجوال ياخذ رقمه، والأيادي العادية تكمّل الباقي
    if (ph) {
      const c = !G.playing || G.paused ? PH.shift(i) : PH.cur(i); pd.h = c.h;
      if (!G.playing || G.paused) padNav(pd, i, c.h, n => c.b >> n & 1); else pd.nav = { ok: 1, back: 1, start: 1 };
      if (PH.opt(i) && G.playing) togglePause(); return;
    }
    const b = n => g.buttons[n] && g.buttons[n].pressed, ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    const h = {};
    h.left = b(14) || ax < -0.4; h.right = b(15) || ax > 0.4; h.up = b(12) || ay < (wasUp ? -0.35 : -0.6); h.down = b(13) || ay > 0.6;
    h.k = b(0) || b(1); h.l = b(2); h.s = b(3);
    if (Math.abs(ax) > 0.15 && !b(14) && !b(15)) { h.lean = Math.sign(ax); h.analog = 1; }
    pd.h = h;
    if (!G.playing || G.paused) padNav(pd, i, h, b); else pd.nav = { ok: 1, back: 1, start: 1 };
    if (b(9) && !pd.start) { pd.start = true; if (G.playing) togglePause(); } if (!b(9)) pd.start = false;
  });
}

/* ---------- التنقل بالقوائم باليد أو بالأسهم ---------- */
const NAV = ['title', 'result', 'pause', 'moves', 'help', 'settings', 'count', 'cup', 'champ', 'phone'];
function padNav(pd, i, h, b) {          // اتجاهات مع تكرار لو ضليت ضاغط، و✕ موافق، و○ رجوع
  const n = pd.nav || (pd.nav = {}), now = performance.now();
  for (const d of ['left', 'right', 'up', 'down']) { if (!h[d]) { n[d] = 0; continue; } if (!n[d] || now > n[d]) { n[d] = now + (n[d] ? 110 : 360); menuCmd(d, i); } }
  [['ok', b(0)], ['back', b(1)], ['start', b(9)]].forEach(([k, on]) => { if (on && !n[k]) { n[k] = 1; if (!(k === 'start' && G.playing)) menuCmd(k === 'start' ? 'ok' : k, i); } else if (!on) n[k] = 0; });
}
const CMDKEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', ok: 'Enter', back: 'Escape' };
function menuCmd(cmd, pad) {
  if (!G.ready) return; if (G.intro) { if (cmd === 'ok') skipIntro(); return; }
  if (G.screen === 'title' && !$('pressAny').hidden) { startIntro(); return; }
  if (cmd === 'ok' && performance.now() < G.navLock) return; document.body.classList.add('navon');
  if (pads[pad].phone && !phoneTurn(pad, cmd)) return;
  if (G.screen === 'select') selKey({ code: CMDKEY[cmd] }); else if (G.screen === 'stage') stageKey({ code: CMDKEY[cmd] }); else if (G.screen === 'side') CUP.sidePad(pad, cmd);
  else if (NAV.includes(G.screen)) {
    if (cmd === 'back') { if (G.screen === 'pause') togglePause(); else if (G.screen === 'title') { const b = navItems().find(b => /back$/.test(b.dataset.act || '')); if (b) b.click(); } else { A.play('back'); goBack(); } }
    else if (cmd === 'ok') { const L = navItems(), a = document.activeElement; if (L.includes(a)) a.click(); else navFocus(null); }
    else navMove(cmd);
  }
}
const navItems = () => [...$('s-' + G.screen).querySelectorAll('button, input[type=range]')].filter(b => b.offsetParent && !b.disabled && !b.closest('[hidden]'));
function navFocus(b) { const L = navItems(); b = b && L.includes(b) ? b : L.find(x => x.matches('.big, .primary, .menu button')) || L[0]; if (b) b.focus(); }
function navMove(dir) {
  document.body.classList.add('navon'); const L = navItems(), a = document.activeElement; if (!L.includes(a)) { navFocus(null); return; }
  if (G.screen === 'count' && (dir === 'up' || dir === 'down')) { CUP.count(dir === 'up' ? 1 : -1); return; }
  if (a.type === 'range' && (dir === 'left' || dir === 'right')) { a.value = +a.value + (dir === 'right' ? 1 : -1) * (getComputedStyle(a).direction === 'rtl' ? -1 : 1); a.dispatchEvent(new Event('input')); return; }
  const c = r => [r.left + r.width / 2, r.top + r.height / 2], [x, y] = c(a.getBoundingClientRect()); let best = null, bs = 1e9;
  L.forEach(b => { if (b === a) return; const [bx, by] = c(b.getBoundingClientRect()), dx = bx - x, dy = by - y, al = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy, cr = Math.abs(dir === 'left' || dir === 'right' ? dy : dx); if (al < 4) return; const s = al + cr * 2.2; if (s < bs) { bs = s; best = b; } });
  if (best) { best.focus(); A.play('move'); }
}
['pointerdown', 'pointermove'].forEach(n => addEventListener(n, () => document.body.classList.remove('navon')));
addEventListener('keydown', e => {
  if (e.repeat) { if (G.playing) { keys.add(e.code); e.preventDefault(); } return; }      // الزر لسا مضغوط: لو الصفحة فقدت التركيز لحظة يرجع يشتغل بدون ما تشيل إصبعك
  keys.add(e.code);
  if (G.screen === 'title' && !G.intro && G.ready && !$('pressAny').hidden) { startIntro(); return; }
  if (G.screen === 'title' && !G.ready) { G.pendingStart = true; return; }
  if (G.intro) { skipIntro(); return; }
  if (G.screen === 'select') { selKey(e); }
  else if (G.screen === 'stage') { stageKey(e); }
  else if (G.screen === 'side') { CUP.sideKey(e); }
  else if ((!G.playing || G.paused) && NAV.includes(G.screen) && /^Arrow/.test(e.code) && !(document.activeElement.type === 'range' && /Left|Right/.test(e.code))) navMove(e.code.slice(5).toLowerCase());
  else if (G.playing) {
    if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
    if (e.code === 'KeyR' && G.mode === 'training') resetTraining();
  } else if (e.code === 'Escape') { if (G.screen === 'pause') togglePause(); else if (G.screen !== 'title') { A.play('back'); goBack(); } }
  if (e.code === 'KeyF' && !G.playing && G.screen !== 'select') { }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
// الضغطات القصيرة بين خطوتين
(function () {
  const wrap = e => { if (!G.playing) return; for (let s = 0; s < 2; s++) { const ctl = ctlOf(s); if (!ctl) continue; const map = ctl.map; if (map.l.includes(e.code)) pend[s].l = 1; if (map.k.includes(e.code) || map.k2.includes(e.code)) pend[s].k = 1; if (map.s.includes(e.code)) pend[s].s = 1; if (map.up.includes(e.code) && !e.repeat) pend[s].up = 1; } };
  addEventListener('keydown', wrap);
})();
document.addEventListener('pointerdown', () => { if (A) A.unlock(); });
document.addEventListener('pointerdown', e => {
  if (G.screen === 'title' && G.ready && !$('pressAny').hidden && !G.intro && !(e.target.closest && e.target.closest('button'))) startIntro();
  else if (G.screen === 'title' && !G.ready) G.pendingStart = true;
  else if (G.intro) skipIntro();
});

/* ---------- لمس ---------- */
(function () {
  if (!isTouch) return;
  const st = $('stick'), knob = st.querySelector('i'); let sid = null;
  function mv(e) {
    const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    knob.style.transform = 'translate(' + dx * R * 0.6 + 'px,' + dy * R * 0.6 + 'px)';
    touchHeld.left = dx < -0.3 ? 1 : 0; touchHeld.right = dx > 0.3 ? 1 : 0; touchHeld.up = dy < (touchHeld.up ? -0.3 : -0.5) ? 1 : 0; touchHeld.down = dy > 0.5 ? 1 : 0;
    touchHeld.lean = Math.abs(dx) > 0.2 ? Math.sign(dx) : 0;
  }
  st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); e.preventDefault(); });
  st.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
  const up = e => { if (e.pointerId === sid) { sid = null; knob.style.transform = ''; touchHeld.left = touchHeld.right = touchHeld.up = touchHeld.down = touchHeld.lean = 0; } };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  document.querySelectorAll('#tbtns button').forEach(b => {
    const k = b.dataset.k === 'k2' ? 'k' : b.dataset.k;
    b.addEventListener('pointerdown', e => { b.classList.add('down'); touchHeld[k] = 1; pend[0][k] = 1; e.preventDefault(); });
    const off = () => { b.classList.remove('down'); touchHeld[k] = 0; };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
})();

/* ---------- القوائم الرئيسية ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; if (A) A.unlock();
  const act = b.dataset.act; A.play('select');
  switch (act) {
    case 'new': titleMenu('tMode'); break;
    case 'tback': titleMenu('tMenu'); break;
    case 'cup': CUP.menu(); break;
    case 'cupback': titleMenu('tMode'); break;
    case 'cupsolo': CUP.solo(); break;
    case 'cupgroup': titleMenu('tCupG'); break;
    case 'cupfull': CUP.group('group'); break;
    case 'cuppriv': CUP.group('private'); break;
    case 'cupgback': CUP.menu(); break;
    case 'cupresume': CUP.resume(); break;
    case 'single': G.mode = act; startSelect(); break;
    case 'duo': titleMenu('tDuo'); break;
    case 'duoback': titleMenu('tMode'); break;
    case 'duoplay': G.mode = 'duo'; startSelect(); break;
    case 'duophone': PHU.open('duo'); break;
    case 'cupphone': PHU.open('cup'); break;
    case 'pausephone': PHU.open('pause'); break;
    case 'training': G.mode = 'training'; startSelect(); break;
    case 'help': buildHelp(); show('help', true); break;
    case 'settings': buildSettings(); show('settings', true); break;
    case 'full': fullscreen(); break;
    case 'resume': togglePause(); break;
    case 'restart': restartMatch(); break;
    case 'moves': buildMoves(); show('moves', true); break;
    case 'quit': if (G.mode === 'cup' && CUP.cup) { leaveMatch(); CUP.open(); } else quitToMenu(); break;
  }
});
function fullscreen() { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }

/* ---------- اختيار المقاتل ---------- */
const sel = { step: 0, cur: 0 }, N_TILES = SH.CHARS.length + 1, RND = SH.CHARS.length, SEL_COLS = 7;     // آخر خانة: عشوائي
function movesText(id) { const sp = SH.SPEC[id]; return '<b>كومبو (□ ثم ✕):</b> ' + sp.combo.name + (sp.combo2 ? '<br><b>كومبو ثاني (✕ ثم □):</b> ' + sp.combo2.name : '') + '<br><b>سوبر (△):</b> ' + sp.super.name; }
function startSelect() {
  G.picks = [null, null]; sel.step = 0; sel.cur = 0; A.music('select');
  const g = $('charGrid'); g.innerHTML = '';
  SH.CHARS.forEach((c, i) => { const t = document.createElement('button'); t.className = 'tile'; t.dataset.i = i; t.innerHTML = '<img src="' + SH.face(c.id) + '" alt=""><span>' + SHORT[c.id] + '</span>'; g.appendChild(t); });
  const r = document.createElement('button'); r.className = 'tile rnd'; r.dataset.i = RND; r.textContent = '؟'; g.appendChild(r);
  g.querySelectorAll('.tile').forEach(t => {
    t.addEventListener('mouseenter', () => { if (!isTouch) { sel.cur = +t.dataset.i; renderSel(); } });
    t.addEventListener('click', () => { const i = +t.dataset.i; if (!isTouch || sel.cur === i) { sel.cur = i; confirmSel('tile'); } else { sel.cur = i; renderSel(); A.play('move'); } });
  });
  show('select', false); stack.length = 0; stack.push('title'); renderSel();
}
const pv = { L: { id: null, t: 0 }, R: { id: null, t: 0 } };
function renderSel() {
  const cupm = G.mode === 'cup'; $('s-select').classList.toggle('cup', cupm); $('cupPicks').hidden = $('prevR').hidden = false; $('cupPicks').hidden = !cupm; $('selGo').classList.remove('hot');
  const duo = G.mode === 'duo', tr = G.mode === 'training';
  $('selTitle').textContent = sel.step === 0 ? (duo ? 'اللاعب الأول: اختر مقاتلك' : 'اختر مقاتلك') : (duo ? 'اللاعب الثاني: اختر مقاتلك' : tr ? 'اختر الخصم' : 'اختر خصمك');
  $('charGrid').querySelectorAll('.tile').forEach(t => { const i = +t.dataset.i; t.classList.toggle('cur', i === sel.cur); t.classList.toggle('p1', G.picks[0] === (SH.CHARS[i] && SH.CHARS[i].id)); });
  const hov = sel.cur < RND ? SH.CHARS[sel.cur].id : null;
  const setSide = (side, id, who, isRand) => {
    const el = $(side === 'L' ? 'prevL' : 'prevR'); pv[side].id = id;
    const c = id && SH.byId[id]; el.querySelector('.bust').classList.toggle('rand', !c);
    const pic = el.querySelector('.pic'); pic.classList.toggle('rand', !c); if (c) pic.querySelector('img').src = SH.portrait(c.id); else pic.querySelector('img').removeAttribute('src');
    el.querySelector('.nm').textContent = c ? c.ar : (isRand ? 'عشوائي' : '—'); el.querySelector('.en').textContent = c ? c.en : '';
    el.querySelector('.mv').innerHTML = c ? movesText(c.id) : (isRand ? 'يختار لك مقاتل عشوائي' : '&nbsp;');
    el.querySelector('.who').textContent = who;
  };
  const p2label = duo ? 'P2' : 'CPU';
  if (sel.step === 0) { setSide('L', hov, 'P1', sel.cur === RND); setSide('R', null, p2label, false); }
  else { setSide('L', G.picks[0], 'P1', false); setSide('R', hov, p2label, sel.cur === RND); }
  $('selGo').textContent = 'اختيار'; if (cupm) CUP.picks();
}
function selKey(e) {
  const c = e.code; let i = sel.cur;
  if (['ArrowRight', 'KeyD'].includes(c)) i = (i + 1) % N_TILES; else if (['ArrowLeft', 'KeyA'].includes(c)) i = (i + N_TILES - 1) % N_TILES;
  else if (['ArrowDown', 'KeyS'].includes(c)) i = i === RND ? RND % SEL_COLS : Math.min(i + SEL_COLS, RND); else if (['ArrowUp', 'KeyW'].includes(c)) i = i === RND ? RND - SEL_COLS : i - SEL_COLS >= 0 ? i - SEL_COLS : RND;
  else if (['Enter', 'Space', 'KeyJ', 'KeyZ', 'KeyL', 'KeyF', 'KeyH'].includes(c)) { confirmSel('key'); return; }
  else if (c === 'Escape' || c === 'Backspace') { A.play('back'); goBack(); return; }
  else return;
  sel.cur = i; A.play('move'); renderSel();
}
$('selGo').addEventListener('click', () => confirmSel('btn'));
function confirmSel(src) {
  if (G.mode === 'cup') { CUP.confirm(sel.cur < RND ? SH.CHARS[sel.cur].id : null, src); return; }
  A.play('select');
  const id = sel.cur < RND ? SH.CHARS[sel.cur].id : SH.CHARS[Math.floor(Math.random() * RND)].id;
  if (sel.step === 0) { G.picks[0] = id; sel.step = 1; sel.cur = Math.min(sel.cur, RND - 1); renderSel(); return; }
  G.picks[1] = id; startStageSelect();
}
$('s-select').addEventListener('click', () => {});

/* ---------- اختيار الساحة ---------- */
const stg = { cur: 0 };
function startStageSelect() {
  if (SH.STAGES.length === 1) { G.stage = SH.STAGES[0].id; startVS(); return; }     // ساحة وحدة: ما نحتاج شاشة اختيار
  const g = $('stageGrid'); g.innerHTML = '';
  SH.STAGES.forEach((s, i) => { const t = document.createElement('button'); t.className = 'stile'; t.dataset.i = i; t.innerHTML = '<img src="img/stages/' + s.id + '_thumb.webp" alt=""><span>' + s.ar + '</span>'; g.appendChild(t); });
  const r = document.createElement('button'); r.className = 'stile rnd'; r.dataset.i = SH.STAGES.length; r.textContent = '؟'; g.appendChild(r);
  g.querySelectorAll('.stile').forEach(t => { t.addEventListener('mouseenter', () => { if (!isTouch) { stg.cur = +t.dataset.i; markStage(); } }); t.addEventListener('click', () => { stg.cur = +t.dataset.i; confirmStage(); }); });
  stg.cur = 0; markStage(); show('stage');
}
function markStage() { $('stageGrid').querySelectorAll('.stile').forEach(t => t.classList.toggle('cur', +t.dataset.i === stg.cur)); }
function stageKey(e) {
  const n = SH.STAGES.length + 1, c = e.code; let i = stg.cur;
  if (c === 'ArrowRight' || c === 'KeyD') i = (i + n - 1) % n; else if (c === 'ArrowLeft' || c === 'KeyA') i = (i + 1) % n;
  else if (c === 'ArrowDown' || c === 'KeyS') i = (i + 5) % n; else if (c === 'ArrowUp' || c === 'KeyW') i = (i + n - 5) % n;
  else if (['Enter', 'Space', 'KeyJ', 'KeyZ', 'KeyL', 'KeyF', 'KeyH'].includes(c)) { confirmStage(); return; }
  else if (c === 'Escape' || c === 'Backspace') { A.play('back'); goBack(); return; } else return;
  stg.cur = i; A.play('move'); markStage();
}
function confirmStage() { A.play('select'); G.stage = stg.cur < SH.STAGES.length ? SH.STAGES[stg.cur].id : SH.STAGES[Math.floor(Math.random() * SH.STAGES.length)].id; startVS(); }

/* ---------- VS ---------- */
async function startVS() {
  const [a, b] = G.picks.map(id => SH.byId[id]); show('vs'); A.music(null); A.play('vs');
  const sides = document.querySelectorAll('.vside');
  [[sides[0], a], [sides[1], b]].forEach(([el, c]) => { el.querySelector('b').textContent = c.ar; el.querySelector('i').textContent = c.en; });
  pv.L.id = a.id; pv.R.id = b.id; pv.vs = true;
  $('s-vs').querySelector('.vsbg.l').src = 'img/portrait/' + a.id + '_vs.webp'; $('s-vs').querySelector('.vsbg.r').src = 'img/portrait/' + b.id + '_vs.webp';
  $('vsStage').textContent = (G.mode === 'cup' ? G.cupRound + ' ، ' : '') + SH.STAGES.find(s => s.id === G.stage).ar; $('vsLoad').textContent = 'جاري التحميل…';
  const paths = SH.pathsFor(a.id).concat(SH.pathsFor(b.id), SH.COMMON, [SH.stageImg(G.stage).src, 'img/portrait/' + a.id + '_vs.webp', 'img/portrait/' + b.id + '_vs.webp']);
  const t0 = performance.now();
  await SH.preload(paths, (d, t) => { $('vsLoad').textContent = 'جاري التحميل… ' + Math.round(d / t * 100) + '%'; });
  const wait = Math.max(0, 2600 - (performance.now() - t0)); await new Promise(r => setTimeout(r, wait));
  pv.vs = false; startMatch();
}

/* ---------- المباراة ---------- */
const musicPool = ['round1', 'round1b', 'round1c', 'round1d', 'round2', 'round2b', 'round2c', 'round2d', 'round3', 'round3b', 'round3c'];
function startMatch() {
  const mode = G.mode, tr = mode === 'training';
  G.intro = null; stack.length = 0;
  const cc = mode === 'cup' ? G.cupCtl : null;
  const m = new SH.Match({ p1: { id: G.picks[0], human: cc ? !!cc[0] : true }, p2: { id: G.picks[1], human: cc ? !!cc[1] : mode === 'duo' }, stage: G.stage, training: tr, difficulty: G.diff, cup: !!cc });
  SH.warmPower && SH.warmPower(G.picks); G.picks.forEach((id, i) => SH.warmCut(id, i));
  m.stage = G.stage; G.match = m; G.playing = true; G.paused = false;
  const [c1, c2] = G.picks.map(id => SH.byId[id]);
  $('face1').src = SH.face(c1.id); $('face2').src = SH.face(c2.id); $('name1').textContent = c1.ar; $('name2').textContent = c2.ar;
  $('tag1').textContent = 'P1'; $('tag2').textContent = mode === 'duo' ? 'P2' : 'CPU';
  [0, 1].forEach(i => { const t = $('tag' + (i + 1)), c = cc && cc[i]; if (cc) t.textContent = c ? c.tag : 'CPU'; t.style.background = c && c.col || ''; t.style.color = c && c.col ? '#fff' : ''; });
  document.querySelector('#pauseMenu [data-act="restart"]').hidden = !!cc; document.querySelector('#pauseMenu [data-act="quit"] b').textContent = cc ? 'الخروج من المباراة' : 'القائمة الرئيسية';
  $('trainInfo').hidden = !tr; $('timer').hidden = tr; $('hud').hidden = false;
  $('touch').hidden = !isTouch;
  updatePips(m); show('fight');
  $('banner').classList.remove('show');
  A.music(tr ? 'select' : cc && CUP.cup && CUP.cup.rounds[CUP.cup.rounds.length - 1][0].b && CUP.cup.rounds[CUP.cup.rounds.length - 1][0].a ? 'boss_final1' : musicPool[Math.floor(Math.random() * musicPool.length)]);
  prevHeld[0] = {}; prevHeld[1] = {};
}
function restartMatch() { togglePause(true); startMatch(); }
function leaveMatch() { A.stop(); G.playing = false; G.match = null; G.paused = false; G.intro = null; stack.length = 0; $('touch').hidden = true; }
function quitToMenu() {
  leaveMatch();
  ['banner', 'flashOv'].forEach(n => { const el = $(n); if (el) el.classList.remove('show'); });
  prevHeld[0] = {}; prevHeld[1] = {};
  show('title'); A.music('title'); startAttract(); enterTitlePage();
}
$('pauseBtn').addEventListener('click', e => { e.currentTarget.blur(); A.unlock(); A.play('select'); togglePause(); });
function resetTraining() { const m = G.match; if (!m) return; m.f[0].reset(480, 1); m.f[1].reset(1184, -1); m.proj.length = 0; m.ents.length = 0; m.f.forEach(f => f.energy = 100); }
function togglePause(force) {
  if (!G.playing) return; const to = force === true ? false : !G.paused; G.paused = to;
  if (to) { A.stop(); show('pause'); $('hud').hidden = false; } else { show('fight'); $('hud').hidden = false; }
}
function updatePips(m) { for (let s = 0; s < 2; s++) { const el = $('pips' + (s + 1)); el.innerHTML = ''; for (let i = 0; i < m.winsNeeded; i++) { const d = document.createElement('i'); if (i < m.score[s]) d.className = 'on'; el.appendChild(d); } } }
let lastScore = '';
function updateHud(m) {
  const cut = !!(m.cut && m.freeze > 0); if (cut !== G.cutOn) { G.cutOn = cut; $('hud').classList.toggle('cut', cut); $('touch').classList.toggle('cut', cut); }
  const tr = G.mode === 'training';
  for (let s = 0; s < 2; s++) {
    const f = m.f[s], n = s + 1;
    // الدم 3 طبقات فوق بعض: يخلص الأخضر يبان الأصفر تحته، وبعده الأحمر وهو الأخير
    const hp = $('hp' + n), gh = $('hpghost' + n), box = hp.parentNode, lay = Math.max(1, Math.ceil(f.hp / C.LAYER)), w = (f.hp - (lay - 1) * C.LAYER) / C.LAYER * 100 + '%', key = m.round + ':' + lay;
    if (box.dataset.k !== key) {
      const down = +box.dataset.l > lay && (box.dataset.k || '').split(':')[0] === String(m.round); box.dataset.k = key; box.dataset.l = lay;
      hp.style.transition = gh.style.transition = 'none'; hp.style.width = w; gh.style.width = down ? '100%' : w; void box.offsetWidth; hp.style.transition = gh.style.transition = '';
      box.classList.remove('brk'); if (down) { void box.offsetWidth; box.classList.add('brk'); }
    }
    hp.style.width = gh.style.width = w; box.classList.toggle('low', f.hp < 28);
    const en = $('en' + n); en.style.width = f.energy + '%'; en.parentNode.classList.toggle('full', f.energy >= C.SUPER_COST);
    const left = tr ? C.SUPER_MAX : Math.max(0, C.SUPER_MAX - f.supers); if (en.dataset.left !== String(left)) { en.dataset.left = left; en.parentNode.classList.toggle('done', !left); $('sup' + n).textContent = left ? 'سوبر' + (tr ? '' : ' ' + '●'.repeat(left)) : 'خلص السوبر'; }
  }
  if (!tr) { const s = Math.max(0, Math.ceil(m.timer)); $('timer').textContent = s; $('timer').classList.toggle('wide', s > 99); }
  const sc = m.score.join(','); if (sc !== lastScore) { lastScore = sc; updatePips(m); }
}
function showResult(w) {
  G.playing = false; G.resWinner = w; $('touch').hidden = true;
  if (G.mode === 'cup') {
    const r = CUP.result(w, G.match.score); if (!r) return; const c = SH.byId[r.id]; show('result');
    $('resTag').textContent = r.tag; $('resName').textContent = c.ar; $('resSub').textContent = r.sub;
    const menu = $('resMenu'); menu.innerHTML = '<button>كمّل الدوري</button>'; menu.firstChild.addEventListener('click', () => { A.play('select'); CUP.open(); }); navFocus(null);
    A.music('result'); A.play(r.win ? 'you_win' : 'you_lose'); pv.res = { id: c.id, t: 0 }; return;
  }
  const c = SH.byId[G.picks[w]]; show('result');
  const single = G.mode === 'single', human = w === 0;
  $('resTag').textContent = G.mode === 'duo' ? 'فاز اللاعب ' + (w + 1) : (human ? 'مبروك! فزت' : 'خسرت المباراة');
  $('resName').textContent = c.ar; $('resSub').textContent = SH.CHARS.length ? SH.byId[G.picks[w]].en : '';
  const menu = $('resMenu'); menu.innerHTML = '<button data-r="again">إعادة المباراة</button><button data-r="chars">اختيار مقاتلين</button><button data-r="menu">القائمة الرئيسية</button>';
  menu.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { A.play('select'); const r = b.dataset.r; if (r === 'again') startMatch(); else if (r === 'chars') { startSelect(); } else quitToMenu(); }));
  A.music('result'); A.play(human || G.mode === 'duo' ? 'you_win' : 'you_lose');
  pv.res = { id: c.id, t: 0 };
}

/* ---------- المقدمة (تحريك على غرار لعبة المجلس: مقاتلان يتضاربان ثم الشعار) ---------- */
function mkPair(a, b, xa, xb, hpB) {
  const m = new SH.Match({ p1: { id: a, human: true }, p2: { id: b, human: true }, stage: 'primary_religious_institute', training: true, noAI: true, noRevive: true });
  m.stage = 'primary_religious_institute'; m.ev.length = 0; m.f[0].energy = 100; m.f[0].hp = 100; m.f[1].hp = hpB; m.cam = 192;
  m.f[0].x = xa; m.f[1].x = xb; return m;
}
const mkAttract = () => { const m = mkPair('03', '06', 440, 1264, 100); m.f[1].hp = 100; m.f[0].face = 1; m.f[1].face = -1; return m; };   // الحمري ضد إبليس
const TITLE_X = [528, 1136];       // مكان المقاتلين في صفحة العنوان
const BACK_T = 5.0, BOOM_T = 5.42;  // لحظة القفز للخلف، ولحظة الانفجار (والمقاتلان في الهواء)
/* مقدمة: مقاتلان يهجمان على بعض ويتضاربون بضربات كثيرة، ثم يقفزان للخلف وينفجر المشهد من النص ويطلع الشعار */
const SCRIPT = [
  { t: 0.0, p: 0, hold: ['up', 'right'], d: 0.1 }, { t: 0.0, p: 1, hold: ['up', 'left'], d: 0.1 },
  { t: 1.0, p: 0, hold: ['right'], d: 0.30 }, { t: 1.0, p: 1, hold: ['left'], d: 0.30 },
  { t: 1.35, p: 0, press: 'pl' },                                                                   // ضربة
  { t: 2.0, p: 1, press: 'pl' }, { t: 2.5, p: 1, press: 'pl' },                                      // ضربتين
  { t: 3.1, p: 0, hold: ['right'], d: 0.16 }, { t: 3.3, p: 0, press: 'pl' }, { t: 3.65, p: 0, hold: ['right'], d: 0.1 },
  { t: 3.8, p: 0, press: 'pl' }, { t: 4.15, p: 0, hold: ['right'], d: 0.1 }, { t: 4.3, p: 0, press: 'pl' },   // ثلاث ضربات
  { t: BACK_T, p: 0, hold: ['up', 'left'], d: 0.1 }, { t: BACK_T, p: 1, hold: ['up', 'right'], d: 0.1 }   // يقفزان للخلف
];
function startAttract() { G.attract = mkAttract(); G.attract2 = null; G.attract.endShown = false; }
/* صفحة العنوان: المقاتلان متقابلان على خلفية بيضاء بخطوط سوداء وحمراء */
function mkBurst() { const m = mkPair('03', '06', TITLE_X[0], TITLE_X[1], 100); m.f[1].hp = 100; m.f[0].face = 1; m.f[1].face = -1; return m; }
function enterTitlePage() { G.burst = mkBurst(); $('s-title').classList.add('burst'); showLogo(); titleMenu('tMenu'); }
function startIntro() {
  A.unlock(); A.music('title'); $('pressAny').hidden = true;
  G.attract = mkAttract(); G.attract2 = null; G.burst = null; $('s-title').classList.add('burst');
  G.intro = { t: 0, phase: 'fight', fired: new Set(), flash: 0.8, lines: 0, klines: 0, ring: null, slow: 0, zoom: 1.4, hp: [100, 100], bt: 0 };
  A.play('super');
  $('logoBig').hidden = true; $('tMenu').hidden = true;
}
function skipIntro() { if (!G.intro) return; finishIntro(); }
function finishIntro() {
  if (!G.intro) return; G.intro = null;
  enterTitlePage(); A.play('select');
}
/* دخلة الشعار: كل قطعة تنزل ومعها صوت وهزة وانفجار من وراها (التوقيت نفسه في css: lgZ, lgL). آخر رقم: نص عرض الكلمة */
const LOGO_HITS = [[300, 640, 170, 'iron_slam', 28, '#ff4a2e', 1.7, 300], [800, 660, 385, 'boom_big', 36, '#ffc61a', 2, 230], [1360, 640, 46, 'sword_big', 18, '#fff3a6', 0.9, 260]];
let logoT = [];
function showLogo(d = 0) {      // d: تأخير بالثواني إلى أن يخف وميض الانفجار
  const l = $('logoBig'); logoT.forEach(clearTimeout); l.hidden = true; void l.offsetWidth; l.className = ''; l.style.setProperty('--d', d + 's'); l.hidden = false; $('pressAny').hidden = true;
  logoT = LOGO_HITS.map(([ms, x, y, snd, shake, col, sc, hw]) => setTimeout(() => {
    const m = G.burst; if (!m || G.playing || l.hidden || !$('s-title').offsetParent && G.screen !== 'title') return;
    A.play(snd); l.className = ''; void l.offsetWidth; l.className = shake > 26 ? 'q2' : 'q1'; m.shake = Math.max(m.shake, shake);
    const th = { k: 'fire', c: col, l: '#fff3a6', d: ms === 300 ? '#d8301c' : '#f09a12' }, wx = 192 + 640 + (x - 640) / 1.25, wy = (C.FLOOR - y) / 1.25;      // المشهد مقرّب 1.25 حول منتصف الأرض
    (hw ? [-1, -0.4, 0.3, 1] : [0]).forEach((k, i) => m.addFx('pow', wx + k * hw / 1.25, wy + (i % 2 ? 34 : -20), { life: 0.42 + i * 0.06, sc: sc * (i % 2 ? 0.62 : 0.8), th, seed: ms + i * 17, bk: 1 })); m.addFx('rays', wx, wy, { life: 0.6, sc: sc * 1.3, th, seed: ms, bk: 1 }); m.addFx('ring', wx, wy, { life: 0.45, sc: sc * 2, col, bk: 1 });
    m.sparks(wx, wy, Math.round(26 * sc), 1100, th, 200);
  }, ms + d * 1000));
}
function scriptInput(script, I, fired) {
  const inp = [Object.assign({}, SH.IN0), Object.assign({}, SH.IN0)];
  script.forEach((s, i) => {
    if (s.hold && I.t >= s.t && I.t < s.t + s.d) [].concat(s.hold).forEach(k => inp[s.p][k] = 1);
    if (s.press && I.t >= s.t && !fired.has(i)) { fired.add(i); inp[s.p][s.press] = 1; }
  });
  return inp;
}
function stepIntro(rdt) {
  const I = G.intro, m = G.attract; if (!I) return;
  I.flash = Math.max(0, I.flash - rdt * 2.4); I.lines = Math.max(0, I.lines - rdt * 1.5); I.klines = Math.max(0, I.klines - rdt * 1.6);
  if (I.ring != null && I.ring < 1) I.ring += rdt * 1.2;
  I.zoom += (1.25 - I.zoom) * Math.min(1, rdt * 5);
  if (I.phase === 'fight') {
    const dt = I.slow > 0 ? rdt * 0.35 : rdt; I.slow = Math.max(0, I.slow - rdt); I.t += dt;
    m.step(dt, scriptInput(SCRIPT, I, I.fired)); handleEvents(m, true); m.cam = 192;
    // كل ضربة تنزل: وميض وخطوط سرعة واهتزاز (انفجارات صغيرة)
    m.f.forEach((f, i) => { if (f.hp < I.hp[i]) { I.hp[i] = f.hp; I.flash = Math.max(I.flash, 0.28); I.lines = Math.max(I.lines, 0.55); m.shake = Math.max(m.shake, 13); m.addFx('flash', f.x, 170, { life: 0.35 }); } });
    if (I.t >= BOOM_T) {                                                                   // الانفجار من النص والمقاتلان في الهواء
      I.phase = 'blast'; I.bt = 0; I.flash = 1; I.klines = 1.2; I.ring = 0; I.zoom = 1.42; I.slow = 0.45;
      G.burst = m; m.shake = 36; m.hitstop = 0.09; A.play('ko'); A.play('boom_big'); showLogo(0.7);
      m.addFx('flash', (m.f[0].x + m.f[1].x) / 2, 200, { life: 0.7 });
    }
  } else if (I.phase === 'blast') {
    const dt = I.slow > 0 ? rdt * 0.35 : rdt; I.slow = Math.max(0, I.slow - rdt); I.bt += dt;
    G.burst.step(dt, []); G.burst.cam = 192;
    if (I.bt > 0.8) G.burst.f.forEach((f, i) => { if (!f.air) f.x += (TITLE_X[i] - f.x) * 0.25; });     // يستقرون على مكانهم بنعومة
    if (I.bt > 1.95) { G.burst.f.forEach((f, i) => { f.x = TITLE_X[i]; f.vx = 0; }); G.intro = null; titleMenu('tMenu'); A.play('select'); }
  }
}

/* ---------- المساعدة والإعدادات ---------- */
function buildHelp() {
  $('helpBody').innerHTML = `
  <h3>التحكم</h3>
  <table><tr><th></th><th>لاعب واحد</th><th>لاعب 1 (ثنائي)</th><th>لاعب 2</th></tr>
  <tr><td>حركة</td><td>← → ↓</td><td>A D S</td><td>الأسهم</td></tr>
  <tr><td>نط</td><td>↑</td><td>W</td><td>↑</td></tr>
  <tr><td>رفسة (✕ ○)</td><td>Z X أو J K</td><td>F G</td><td>J K</td></tr>
  <tr><td>بوكس □</td><td>A أو L</td><td>H</td><td>L</td></tr>
  <tr><td>سوبر △</td><td>S أو I</td><td>T</td><td>I</td></tr></table>
  <ul>
    <li><b>نقرتين للأمام = ركض</b>، <b>نقرتين للخلف = نطّة ورا</b>.</li>
    <li><b>لتحت</b> انحناء ودفاع. الرجوع للخلف وقت الهجوم = دفاع واقف.</li>
    <li><b>تحت + □</b> بوكس قوي أرضي، <b>تحت + ✕/○</b> ضربة أرضية سريعة.</li>
    <li><b>الكومبو</b>: □ وبعدها ✕. <b>السوبر △</b> ما ينترس بروحه: ينشحن بالضربات وعلى قد قوتها، وبحد أقصى 3 مرات في الجولة.</li>
    <li><b>الدم</b> 3 طبقات: أخضر، بعده أصفر، بعده أحمر وهو الأخير.</li>
    <li>كل ما ضغطت البوكس والرفسة أسرع صارت الضربات أسرع (لين مرتين ونص).</li>
    <li>5 ضربات عادية متتالية تطيّح الخصم. الضربة المصدودة ما تطيّح. الجولة 99 ثانية وأفضل من 3.</li>
    <li><b>رشيد</b> عنده كومبو ثاني «فزعنا النائم»: ✕ وبعدها □ — يمسك الخصم ويحضنه ويعضه في رقبته ثم يرميه (يفشل لو الخصم بعيد أو في الهواء).</li>
    <li>ضربة هوائية: اقفز واضغط بوكس أو رفسة وأنت فوق (مرة وحدة بالقفزة).</li>
    <li><b>الدوري (كأس مقاتلي المعهد)</b>: قرعة عشوائية، واللي يخسر يطلع. <b>فردي</b> تلعب بمقاتل واحد ضد الكمبيوتر. <b>جماعي</b> فيه <b>دوري كامل</b> يدخله كل المقاتلين والكمبيوتر يكمّل العدد، و<b>دوري خاص</b> يقتصر على اللاعبين اللي تختارونهم. لو تقابلوا لاعبين تطلع شاشة «اختر جهتك»: اليد الأولى حمراء والثانية زرقاء.</li>
    <li>القوائم تمشي بيد التحكم أو بالأسهم: ✕ موافق، ○ رجوع.</li>
    <li>Esc أو P إيقاف مؤقت. في التدريب R لإعادة المواقع.</li>
    <li>يد التحكم: ✕ ○ = رفسة، □ = بوكس، △ = سوبر، Options = إيقاف.</li>
    <li><b>ربط الجوال</b>: من «لعب ثنائي» أو «دوري جماعي» اضغط «ربط الجوال»، وامسح الرمز بكاميرا الجوال، ويصير جوالك يد تحكم. لجوالين بس، والضربات مكتوبة على الأزرار.</li>
    <li>اللعب من الجوال نفسه: عصا التحكم يسار والأزرار يمين، والأفضل بالعرض.</li>
  </ul>`;
}
function buildMoves() {
  const mv = SH.CHARS.map(c => `<div><b>${c.ar}</b> <i>${c.en}</i><br>كومبو: ${SH.SPEC[c.id].combo.name}${SH.SPEC[c.id].combo2 ? '<br>كومبو ثاني: ' + SH.SPEC[c.id].combo2.name : ''}<br>سوبر: ${SH.SPEC[c.id].super.name}</div>`).join('');
  $('movesBody').innerHTML = '<div class="mvgrid">' + mv + '</div>';
}
function buildSettings() {
  const mute = $('muteBtn'), upd = () => { mute.textContent = A.muted ? 'مطفي 🔇' : 'شغّال 🔊'; };
  upd(); mute.onclick = () => { A.setMuted(!A.muted); upd(); };
  [['volMaster', 'master'], ['volMusic', 'music'], ['volHits', 'hits'], ['volUi', 'ui']].forEach(([id, k]) => { const el = $(id); el.value = A.volume(k); el.oninput = () => A.setVolume(k, +el.value); });
  const d = $('diffBtn'), names = { easy: 'سهل', normal: 'عادي', hard: 'صعب' };
  const ud = () => { d.textContent = names[G.diff]; }; ud();
  d.onclick = () => { G.diff = G.diff === 'easy' ? 'normal' : G.diff === 'normal' ? 'hard' : 'easy'; localStorage.setItem('shariyat.diff', G.diff); ud(); };
}

/* ---------- معاينات الشخصيات (لوحات الاختيار وVS والنتيجة) ---------- */
function drawPreview(cvs, id, t, face) {
  const ctx = cvs.getContext('2d'); ctx.clearRect(0, 0, cvs.width, cvs.height); ctx.imageSmoothingEnabled = false;
  const key = id + '_idle', meta = window.SH_BB[key], im = SH.img(SH.sheetPath(key)); if (!im.complete || !im.naturalWidth) return;
  const hd = meta.hd || 1, fr = Math.floor(t * 12) % 16, sx = (fr % 4) * 384 * hd, sy = Math.floor(fr / 4) * 256 * hd, sc = cvs.height / 256 * 1.18;
  ctx.imageSmoothingEnabled = hd > 1;
  ctx.save(); ctx.translate(cvs.width / 2 + (face < 0 ? 50 : -50) * sc / 1.5, cvs.height - 14); ctx.scale(face * sc, sc); ctx.drawImage(im, sx, sy, 384 * hd, 256 * hd, -meta.px, -meta.py, 384, 256); ctx.restore();
}
function drawWin(cvs, id, t) {
  const ctx = cvs.getContext('2d'); ctx.clearRect(0, 0, cvs.width, cvs.height); ctx.imageSmoothingEnabled = false;
  const key = id + '_victory', meta = window.SH_BB[key], im = SH.img(SH.sheetPath(key)); if (!im.complete || !im.naturalWidth) { SH.preload([SH.sheetPath(key)]); return; }
  const hd = meta.hd || 1, n = Math.floor(t * 12), fr = n < 16 ? n : 8 + (n - 16) % 8, sx = (fr % 4) * 384 * hd, sy = Math.floor(fr / 4) * 256 * hd, sc = cvs.height / 256 * 1.18;
  ctx.imageSmoothingEnabled = hd > 1;
  ctx.save(); ctx.translate(cvs.width / 2 - 60, cvs.height - 14); ctx.scale(sc, sc); ctx.drawImage(im, sx, sy, 384 * hd, 256 * hd, -meta.px, -meta.py, 384, 256); ctx.restore();
}

/* ---------- الحلقة الرئيسية ---------- */
let last = performance.now(), acc = 0, T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; T += dt;
  pollPads(); framePhones(dt); CUP.frame(dt);
  if (G.topDirty && !(G.attract && (G.screen === 'title' || G.intro) && !G.playing)) { R2.ctx.clearRect(0, 0, C.W, C.H); G.topDirty = false; }
  if (G.playing && !G.paused && G.match) {
    acc += dt; const m = G.match; let n = 0;
    while (acc >= 1 / 60 && n < 5) {
      acc -= 1 / 60; n++; stepPhones();
      const inputs = [0, 1].map(s => ctlOf(s) ? readInput(s) : null);
      m.step(1 / 60, inputs); handleEvents(m);
    }
    if (n === 5) acc = 0;
    updateHud(m); R.draw(m);
  } else if (G.playing && G.paused && G.match) { R.draw(G.match); }
  else if (G.attract && (G.screen === 'title' || G.intro)) {
    const m = G.attract, I = G.intro; acc += dt; let n = 0;
    while (acc >= 1 / 60 && n < 5) { acc -= 1 / 60; n++;
      if (I) stepIntro(1 / 60);
      else if (G.burst) { G.burst.step(1 / 60, []); G.burst.cam = 192; }
      else { m.step(1 / 60, []); handleEvents(m, true); m.cam = 192; } }
    if (n === 5) acc = 0;
    const I2 = G.intro, fm = G.burst || m, z = I2 ? I2.zoom : 1.25, W = C.W, H = C.H, cx2 = R.ctx, cx3 = R2.ctx;
    const zoomed = (c, fn) => { c.save(); c.translate(W / 2, C.FLOOR); c.scale(z, z); c.translate(-W / 2, -C.FLOOR); fn(); c.restore(); };
    let under = false;
    // الطبقة السفلى: الخلفية (+ شظايا الخلفية القديمة وقت الانفجار)، ثم الشعار (عنصر HTML)، ثم المقاتلون في طبقة فوقه
    if (G.burst && (!I2 || (I2.phase === 'blast' && I2.bt > 0.1))) { R.drawBurst(R.t); R.t += 1 / 60; under = true; zoomed(cx2, () => G.burst.fx.forEach(e => { if (e.bk) R.drawFx(G.burst, e, G.burst.cam); })); }      // انفجارات الشعار تطلع من وراه
    else zoomed(cx2, () => R.draw(m, { bgOnly: true }));
    cx3.clearRect(0, 0, W, H); G.topDirty = true;
    zoomed(cx3, () => R2.draw(fm, { noBg: true, noBk: under }));
    if (I2) R2.drawIntroFx(I2);
  } else if (G.screen === 'select') {
    cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    ['L', 'R'].forEach(s => { const c = $(s === 'L' ? 'prevL' : 'prevR').querySelector('canvas'); if (pv[s].id) drawPreview(c, pv[s].id, T, s === 'L' ? 1 : -1); else c.getContext('2d').clearRect(0, 0, c.width, c.height); });
  } else if (G.screen === 'vs') {
    const cs = document.querySelectorAll('.vside canvas'); drawPreview(cs[0], pv.L.id, T, 1); drawPreview(cs[1], pv.R.id, T, -1);
  } else if (G.screen === 'result' && pv.res) {
    pv.res.t += dt; drawWin($('s-result').querySelector('canvas'), pv.res.id, pv.res.t);
  }
}
if (A) { /* الصوت جاهز بعد أول لمسة */ }
const CUP = G.CUP = SH.CupUI({ G, $, A, SHORT, show, titleMenu, startVS, isTouch, KEYMAP, pads, renderSel, startSelect, sel, navFocus, toTitle, quitToMenu });
const PHU = SH.PhoneUI({ G, $, A, show, titleMenu, startSelect, togglePause, navFocus, uses: i => slotOf(i) !== undefined });
boot();
requestAnimationFrame(frame);
})(window.SH);
