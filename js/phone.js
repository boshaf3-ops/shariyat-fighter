/* المعهد فايتر — ربط جوالين كأيادي تحكم (الجهة اللي على الشاشة).
   الجوال يمسح رمز QR ويرتبط مباشرة (WebRTC)، واللعبة تقرأه مثل أي يد تحكم. */
(function (SH) {
'use strict';
const ME = document.currentScript ? document.currentScript.src : '', VER = (ME.split('?v=')[1] || '');
const PAD = ME ? new URL('../pad/', ME).href : '', SITE = 'https://boshaf3-ops.github.io/shariyat-fighter/pad/';
const N = 2, PRE = 'almahad-pad-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', COL = ['#ff3b3b', '#2f8bff'], WHO = ['اللاعب الأول', 'اللاعب الثاني'];

/* ---------- قراءة أزرار الجوال ----------
   كل تغيير بالأزرار أو بالاتجاه ينحط بالدور وينقرأ بخطوة لحاله، فالنقرتين السريعتين والكومبو ما يضيعون لو تجمّعت الرسايل. */
const num = v => Math.max(-1, Math.min(1, +v || 0));
function mk(b, x, y, was) {             // الاتجاه ما ينفلت إلا لو رجع الإصبع عن الحد بوضوح، عشان ما يحسب نقرتين بالغلط
  const on = n => b >> n & 1, past = (v, a, o, held) => v > (held ? o : a) ? 1 : 0;
  const h = { left: past(-x, 0.4, 0.28, was.left), right: past(x, 0.4, 0.28, was.right), up: past(-y, 0.6, 0.35, was.up), down: past(y, 0.6, 0.45, was.down), k: on(0) || on(1) ? 1 : 0, l: on(2), s: on(3) };
  if (Math.abs(x) > 0.15) h.lean = Math.sign(x);
  return { b, h, sig: b | h.left << 20 | h.right << 21 | h.up << 22 | h.down << 23 };
}
const rest = () => ({ cur: mk(0, 0, 0, {}), q: [], opt: 0 });
function feed(s, b, x, y) {
  b = b & 0x20f; const last = s.q.length ? s.q[s.q.length - 1] : s.cur, e = mk(b, num(x), num(y), last.h), fresh = b & ~last.b;
  if (fresh >> 9 & 1) s.opt = 1;
  if (e.sig === last.sig) { last.h = e.h; return 0; }
  if (s.q.length < 12) s.q.push(e); else s.q[s.q.length - 1] = e;
  return fresh;
}
function shift(s) { if (s.q.length) s.cur = s.q.shift(); return s.cur; }

/* ---------- الاتصال ---------- */
const slots = Array(N).fill(null), keep = new Map(), on = { change: [], press: [], drop: [], join: [] };
const fire = (k, ...a) => on[k].forEach(f => f(...a));
let peer = null, ready = false, err = '', loading = null, timer = 0;
const newCode = () => Array.from({ length: 5 }, () => ABC[Math.random() * ABC.length | 0]).join('');
let code = ''; try { code = sessionStorage.getItem('shariyat.pad') || ''; } catch (e) { /* تصفح خاص */ }
const saved = !!code; if (!code) code = newCode();
const load = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = PAD + f; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const say = (conn, m) => { try { conn.send(m); } catch (e) { /* انقطع */ } };

function drop(i, why) {
  const s = slots[i]; if (!s) return; slots[i] = null;
  if (why === 'kick') { keep.delete(s.id); say(s.conn, { t: 'kick' }); setTimeout(() => { try { s.conn.close(); } catch (e) { /* راح */ } }, 300); } else { try { s.conn.close(); } catch (e) { /* راح */ } }
  fire('change'); if (why !== 'kick') fire('drop', i);
}
function seat(conn, id) {          // نفس الجوال يرجع لمكانه
  let i = slots.findIndex(s => s && s.id === id); if (i >= 0) { const s = slots[i]; s.conn = conn; s.seen = performance.now(); s.told = ''; return i; }
  i = keep.has(id) && !slots[keep.get(id)] ? keep.get(id) : slots.findIndex((s, k) => !s && ![...keep.values()].includes(k));
  if (i < 0) i = slots.findIndex(s => !s); if (i < 0) return -1;
  for (const [k, v] of keep) if (v === i) keep.delete(k);
  keep.set(id, i); slots[i] = Object.assign(rest(), { id, conn, seen: performance.now(), told: '' });
  return i;
}
function accept(conn) {
  let me = -1; const mine = () => me >= 0 && slots[me] && slots[me].conn === conn ? slots[me] : null;
  conn.on('data', m => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hi') {
      const id = String(m.id).slice(0, 40), fresh = !slots.some(s => s && s.id === id); me = seat(conn, id);
      if (me < 0) { say(conn, { t: 'full' }); return; }
      say(conn, { t: 'welcome', n: me + 1, who: WHO[me], color: COL[me] }); fire('change'); if (fresh) fire('join', me); return;
    }
    const s = mine(); if (!s) return;
    if (m.t === 'p') { s.seen = performance.now(); say(conn, { t: 'p' }); return; }      // الجوال يتأكد إن الشاشة تسمعه
    if (m.t === 'bye') { gone(); return; }
    if (m.t !== 's') return;
    s.seen = performance.now(); const fresh = feed(s, m.b | 0, m.x, m.y); if (fresh) fire('press', me);
  });
  function gone() { const s = mine(); if (!s) return; feed(s, 0, 0, 0); setTimeout(() => { if (slots[me] === s && s.conn === conn) drop(me); }, 1500); }      // مهلة قصيرة: يمكن يرجع بلحظتها
  conn.on('close', gone); conn.on('error', gone);
}
/* جوال انقفل أو طلع من الصفحة */
if (ME) {
  let tick = performance.now();          // لو الشاشة نفسها علّقت، ما نحسبها على الجوال
  setInterval(() => { const now = performance.now(), late = now - tick > 2000; tick = now; if (late) slots.forEach(s => { if (s) s.seen = now; }); else if (!document.hidden) slots.forEach((s, i) => { if (!s) return; if (now - s.seen > 5000) drop(i); else if (now - s.seen > 1300) feed(s, 0, 0, 0); }); }, 500);      // سكت الجوال: ما يظل المقاتل يمشي
  document.addEventListener('visibilitychange', () => { if (!document.hidden) slots.forEach(s => { if (s) s.seen = performance.now(); }); });
  addEventListener('pagehide', () => slots.forEach(s => { if (s) say(s.conn, { t: 'wait' }); }));
}
const NOPE = 'ما قدرنا نجهّز الربط. تأكد من الإنترنت.';
function fail() { clearTimeout(timer); err = NOPE; ready = false; if (peer) { const p = peer; peer = null; p.destroy(); } fire('change'); }
function start() {
  if (peer || loading) return loading || Promise.resolve();
  err = ''; fire('change');
  loading = Promise.all([window.Peer || load('lib/peerjs.min.js'), window.qrcode || load('lib/qrcode.js')]).then(() => {
    try { sessionStorage.setItem('shariyat.pad', code); } catch (e) { /* تصفح خاص */ }
    const p = peer = new window.Peer(PRE + code); clearTimeout(timer); timer = setTimeout(() => { if (p === peer && !ready) fail(); }, 15000);
    p.on('open', () => { if (p !== peer) return; clearTimeout(timer); ready = true; err = ''; fire('change'); });
    p.on('connection', accept);
    p.on('disconnected', () => setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); }, 1500));
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'unavailable-id') { peer = null; ready = false; p.destroy(); setTimeout(() => { if (!peer) { code = newCode(); start(); } }, 700); }      // الرمز محجوز من تبويب ثاني
      else if (!ready) fail();
    });
  }).catch(fail).finally(() => { loading = null; });
  return loading;
}
const local = () => /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === 'file:';
const url = () => (local() ? SITE : PAD) + '?r=' + code + (VER ? '&v=' + VER : '');
function tell(i, o) { const s = slots[i]; if (!s) return; const k = JSON.stringify(o); if (s.told === k) return; s.told = k; say(s.conn, Object.assign({ t: 'st' }, o)); }

SH.Phone = {
  N, WHO, COL, mk, feed, take: shift, rest, start, tell, url,
  has: i => !!slots[i], count: () => slots.filter(Boolean).length, cur: i => slots[i].cur, shift: i => shift(slots[i]), opt: i => { const o = slots[i].opt; slots[i].opt = 0; return o; },
  kick: i => drop(i, 'kick'), when: (k, f) => on[k].push(f), get ready() { return ready; }, get err() { return err; }, get code() { return code; }
};
if (ME && saved) start();          // بعد تحديث الصفحة الجوالات ترجع من نفسها

/* ---------- شاشة الرمز ---------- */
SH.PhoneUI = X => {
  const { G, $, A, show, titleMenu, startSelect, togglePause, navFocus } = X, P = SH.Phone; let from = 'duo', tt = 0;
  const GO = { duo: 'ابدأ اللعب', cup: 'تم، كمّل', pause: 'كمّل المباراة' };
  function open(f) { from = f; if (f !== 'pause') G.mode = f; show('phone'); if (f === 'pause') $('hud').hidden = true; start(); draw(); }
  function back() {
    if (from === 'pause') { show('pause'); return; }
    show('title'); titleMenu(from === 'cup' ? 'tCupG' : 'tDuo');
  }
  function go() { if (from === 'pause') togglePause(); else if (from === 'cup') back(); else { G.mode = 'duo'; startSelect(); } }
  function draw() {
    if (G.screen !== 'phone') return; const n = P.count(), q = $('phQr'), key = P.ready ? url() : P.err || 'wait';
    if (q.dataset.k !== key) {
      q.dataset.k = key; q.classList.toggle('bad', !P.ready);
      if (P.ready) { const c = window.qrcode(0, 'M'); c.addData(key); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } else q.textContent = P.err || 'لحظة، نجهّز الرمز…';
    }
    $('phCode').textContent = P.ready ? P.code : '· · · · ·'; $('phRetry').hidden = !P.err;
    document.querySelectorAll('#s-phone .pcard').forEach((c, i) => { const o = P.has(i); c.classList.toggle('on', o); c.querySelector('small').textContent = o ? 'متصل ✓' : 'بانتظار الجوال…'; c.querySelector('button').hidden = !o; });
    $('phTxt').textContent = n === 2 ? 'الجوالين جاهزين! اضغطوا ✕ أو الزر الأصفر' : n === 1 && from !== 'pause' ? 'لو ما عندكم جوال ثاني، اللاعب الثاني يلعب باليد أو الكيبورد' : 'لجوالين بس، والأفضل يكونون على نفس واي فاي الشاشة';
    const g = $('phGo'), was = g.hidden; g.textContent = GO[from]; g.hidden = !n && from !== 'pause'; if (n === 2 && (was || document.activeElement !== g)) navFocus(g);
  }
  function toast(t, bad) { const e = $('phToast'); e.textContent = t; e.classList.toggle('bad', !!bad); e.classList.toggle('low', G.playing); e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 3200); }
  P.when('change', draw);
  P.when('press', i => { if (G.screen !== 'phone') return; const c = document.querySelectorAll('#s-phone .pcard')[i]; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); });
  P.when('join', i => { A.play('pair'); if (G.screen !== 'phone') toast('جوال ' + WHO[i] + ' متصل'); });
  P.when('drop', i => { if (G.playing && !G.paused && G.match && G.match.phase !== 'over' && X.uses(i)) togglePause(); if (G.screen !== 'phone') toast('انقطع جوال ' + WHO[i], true); });
  $('phGo').addEventListener('click', () => { A.play('select'); go(); });
  $('phRetry').addEventListener('click', () => { A.play('select'); start(); });
  document.querySelectorAll('#s-phone .pcard button').forEach((b, i) => b.addEventListener('click', () => { A.play('back'); P.kick(i); }));
  return { open, back, draw };
};
})(window.SH);
