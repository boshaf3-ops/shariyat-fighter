/* شاشات الدوري: العدد، اختيار المقاتلين، الجدول، اختر جهتك، والتتويج. المنطق نفسه في cup.js */
(function (SH) {
'use strict';
const Cup = SH.Cup, KEY = 'shariyat.cup', RED = '#ff3b3b', BLUE = '#2f8bff';
SH.CupUI = function (X) {
  const { G, $, A, SHORT, show, titleMenu, startVS, isTouch, KEYMAP, pads, renderSel, startSelect, sel, navFocus } = X;
  const N = SH.CHARS.length, ALL = SH.CHARS.map(c => c.id), wait = ms => new Promise(r => setTimeout(r, ms)), rnd = n => Math.floor(Math.random() * n);
  let cup = null, run = 0, fast = false, busy = false;
  const save = () => { try { if (cup && !cup.champ) localStorage.setItem(KEY, JSON.stringify(cup)); else localStorage.removeItem(KEY); } catch (e) {} };
  const load = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return Cup.valid(c) && !c.champ ? c : null; } catch (e) { return null; } };
  const nm = id => SHORT[id] || SH.byId[id].ar;

  const ppl = n => n + (n > 10 ? ' لاعب' : ' لاعبين'), kindTxt = c => c.kind === 'solo' ? 'فردي: ' + nm(c.humans[0]) : (c.kind === 'private' ? 'دوري خاص: ' : 'دوري كامل: ') + ppl(c.humans.length);

  /* ---------- قائمة الدوري ---------- */
  function menu() {
    const c = load(), b = $('cupResume'); b.hidden = !c;
    if (c) { const q = Cup.next(c); b.querySelector('small').textContent = kindTxt(c) + (q ? ' ، ' + Cup.name(c, q.r) : ''); }
    titleMenu('tCup');
  }
  function solo() { G.mode = 'cup'; pick = { kind: 'solo', n: 1, list: [] }; startSelect(); }
  function resume() { const c = load(); if (!c) return menu(); G.mode = 'cup'; cup = c; open(); }

  /* ---------- جماعي: كم لاعب ---------- */
  let pick = { kind: 'solo', n: 1, list: [] }, cnt = 2, gk = 'group'; const MIN = 2;       // gk: group = دوري كامل (الباقي كمبيوتر)، private = دوري خاص (المختارين بس)
  function group(k) { G.mode = 'cup'; gk = k || gk; cnt = Math.max(MIN, Math.min(N, cnt)); drawCount(); A.music('select'); show('count'); navFocus($('cntGo')); }
  function drawCount() {
    $('cntN').textContent = cnt; $('cntH').textContent = cnt; $('cntC').textContent = N - cnt; $('cntUp').disabled = cnt >= N; $('cntDn').disabled = cnt <= MIN;
    const pr = gk === 'private', gm = cnt - 1; $('cntTitle').textContent = (pr ? 'دوري خاص' : 'دوري كامل') + ': كم لاعب بيلعب؟'; $('cntCpu').hidden = pr; $('cntM').hidden = !pr; $('cntM').querySelector('b').textContent = gm; $('cntM').querySelector('span').textContent = gm > 2 && gm < 11 ? 'مباريات على الكأس' : 'مباراة على الكأس';
    $('cntTxt').textContent = pr ? (cnt === 2 ? 'لاعبين اثنين، ومباراة وحدة على الكأس' : 'بس الـ' + cnt + ' اللي تختارونهم يلعبون ضد بعض، بدون كمبيوتر') : cnt === N ? 'الكل يلعب: كل المباريات لاعب ضد لاعب' : 'تختارون ' + cnt + (cnt > 10 ? ' مقاتل' : ' مقاتلين') + '، والباقي يلعب فيهم الكمبيوتر';
    $('cntGo').textContent = cnt === N ? 'ابدأ القرعة' : 'اختيار المقاتلين';
  }
  function count(d) { const v = Math.max(MIN, Math.min(N, cnt + d)); if (v === cnt) return; cnt = v; A.play('move'); const n = $('cntN'); n.classList.remove('up', 'dn'); void n.offsetWidth; n.classList.add(d > 0 ? 'up' : 'dn'); drawCount(); }
  [['cntUp', 1], ['cntDn', -1]].forEach(([id, d]) => {       // ضغطة = واحد، ومع الاستمرار يركض العدّاد
    const b = $(id); let t = 0; const stop = () => { clearTimeout(t); t = 0; };
    b.addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); count(d); const rep = ms => { t = setTimeout(() => { count(d); rep(70); }, ms); }; stop(); rep(420); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop)); b.addEventListener('click', e => { if (e.detail === 0) count(d); });      // detail = 0: ضغطة من الكيبورد أو اليد
  });
  $('cntGo').addEventListener('click', () => { A.play('select'); if (cnt === N) { start(gk, ALL); return; } pick = { kind: gk, n: cnt, list: [] }; startSelect(); });

  /* ---------- اختيار المقاتلين ---------- */
  const full = () => pick.list.length >= pick.n;
  function drawPicks() {
    const g = pick.kind !== 'solo', box = $('cupPicks'); box.hidden = false; box.classList.toggle('solo', !g); $('prevR').hidden = true; $('s-select').classList.add('cup');
    $('selTitle').textContent = !g ? 'اختر مقاتلك في الدوري' : full() ? 'جاهزين! ابدأ القرعة' : 'اختر المقاتل ' + (pick.list.length + 1) + ' من ' + pick.n;
    $('selGo').textContent = g ? (full() ? 'ابدأ القرعة' : 'اختيار') : 'ادخل الدوري'; $('selGo').classList.toggle('hot', g && full());
    $('charGrid').querySelectorAll('.tile').forEach(t => { const c = SH.CHARS[+t.dataset.i], k = c ? pick.list.indexOf(c.id) : -1; t.classList.toggle('p1', k >= 0); if (k >= 0) t.dataset.n = k + 1; else delete t.dataset.n; });
    if (!g) { box.querySelector('h3').textContent = 'كأس مقاتلي المعهد'; box.querySelector('.pk').innerHTML = '<img src="img/cup/cup.webp" alt=""><p>' + N + ' مقاتل، واللي يخسر يطلع</p>'; $('pkRand').hidden = true; return; }
    box.querySelector('h3').textContent = 'اللاعبين ' + pick.list.length + ' / ' + pick.n; box.classList.toggle('many', pick.n > 20); $('pkRand').hidden = full();
    box.querySelector('.pk').innerHTML = Array.from({ length: pick.n }, (_, i) => { const id = pick.list[i]; return id ? '<div class="on"><img src="' + SH.face(id) + '" alt=""><span>' + nm(id) + '</span></div>' : '<div>' + (i + 1) + '</div>'; }).join('');
  }
  const left = () => ALL.filter(id => !pick.list.includes(id));
  function confirm(id, src) {        // id = null: عشوائي. src: tile ضغطة على الوجه، btn الزر الأصفر، key كيبورد أو يد
    const has = id && pick.list.includes(id);
    if (full() && src !== 'tile') { go(); return; }
    if (has && src !== 'btn') { pick.list = pick.list.filter(x => x !== id); A.play('back'); renderSel(); return; }      // ضغطة ثانية تشيله
    if (has || full()) { A.play('noenergy'); return; }
    A.play('select');
    if (!id) { const L = left(); id = L[rnd(L.length)]; }
    pick.list.push(id); if (pick.kind === 'solo') go(); else renderSel();
  }
  function go() { A.play('select'); start(pick.kind, pick.list); }
  $('pkRand').addEventListener('click', () => { A.play('select'); while (!full()) { const L = left(); pick.list.push(L[rnd(L.length)]); } renderSel(); navFocus(null); });
  function selBack() { if (pick.kind === 'solo') return false; if (pick.list.length) { pick.list.pop(); renderSel(); } else group(); return true; }

  /* ---------- مباريات الكمبيوتر: تنحسب بالخلفية ---------- */
  let wk = null, wkBad = false; const jobs = {};
  const ver = (document.querySelector('script[src*="js/cup.js"]') || { src: '' }).src.split('?')[1] || '';
  function worker() {
    if (wk || wkBad) return wk;
    try { wk = new Worker('js/cupsim.js' + (ver ? '?' + ver : '')); wk.onmessage = e => { const j = jobs[e.data.key]; if (j) j.done(e.data); }; wk.onerror = () => { wkBad = true; wk = null; Object.values(jobs).forEach(j => { if (!j.ok) j.local(); }); }; } catch (e) { wkBad = true; }
    return wk;
  }
  function sim(m) {
    const key = cup.id + ':' + m.a + '-' + m.b; if (jobs[key]) return jobs[key].p;
    const j = jobs[key] = {}, q = { key, a: m.a, b: m.b, diff: G.diff, seed: rnd(2e9) };
    j.p = new Promise(res => { j.done = r => { j.ok = true; res(r); }; j.local = () => setTimeout(() => { if (!j.ok) j.done(Cup.sim(q.a, q.b, q.diff, q.seed)); }, 0); });
    const w = worker(); if (w) w.postMessage(q); else j.local();
    return j.p;
  }
  const ahead = () => cup.pre.concat(...cup.rounds).forEach(m => { if (m.a && m.b && !m.w && Cup.type(cup, m) === 'cc') sim(m); });

  /* ---------- الجدول ---------- */
  const TOP = 92, HT = 512, svgIcon = '<svg class="gp" viewBox="0 0 200 140"><use href="#gp"/></svg>';
  const fitName = (() => { const c = document.createElement('canvas').getContext('2d'); return (t, w, max) => { c.font = '800 20px Cairo'; return Math.min(max, 20 * w / c.measureText(t).width); }; })();
  /* الدور الأول (r = -1) له عمود خاص إذا الجدول فيه مكان، وإلا مباراته تطلع داخل خانة الفايز. وكل ما قل العدد كبرت الخانات */
  const off = () => cup.pre.length && cup.size <= 16 ? 1 : 0, slotsOf = r => r < 0 ? cup.size * 2 : cup.size >> r, matchOf = (r, j) => r < 0 ? cup.pre.find(q => q.to === j >> 1) : cup.rounds[r][j >> 1];
  const COLS = { 1: [230, 0], 2: [190, 36], 3: [148, 16] };
  function place(r0, j) {        // مكان الخانة j بالدور r0 (كل مباراة خانتين)
    const o = off(), r = r0 + o, R = cup.rounds.length + o, slots = slotsOf(r0), side = j < slots / 2 ? 0 : 1, k = side ? j - slots / 2 : j;
    if (R === 1) return { x: side ? 656 : 404, y: 490, w: 220, h: 74, side, fin: 1 };
    if (r === R - 1) return { x: side ? 648 : 516, y: 486, w: 116, h: 60, side, fin: 1 };
    if (COLS[R - 1]) {
      const [w, gap] = COLS[R - 1], cols = R - 1, n = slots / 2, H = Math.min(HT, 120 * (1 << cols)), sp = H / n, x = 500 - cols * w - (cols - 1) * gap + r * (w + gap);
      return { x: side ? 1280 - x - w : x, y: TOP + (HT - H) / 2 + (k + 0.5) * sp, w, h: n >= 8 ? 46 : n >= 4 ? 56 : 64, side };
    }
    const cols = R - 1, gap = 12, w = Math.min(130, (500 - gap * cols) / cols), n = slots / 2, sp = HT / n, h = Math.min([sp - 2, 42, 50, 58][Math.min(r, 3)], sp - 2), cy = TOP + (k + 0.5) * sp + (r ? 0 : (k % 2 ? -1.5 : 1.5)), x = gap + r * (w + gap);
    return { x: side ? 1280 - x - w : x, y: cy, w, h, side };
  }
  function chip(r, j, mark) {
    const m = matchOf(r, j); if (!m) return ''; const id = j % 2 ? m.b : m.a, p = place(r, j), st = 'left:' + p.x + 'px;top:' + (p.y - p.h / 2) + 'px;width:' + p.w + 'px;height:' + p.h + 'px;';
    let cls = 'ck' + (p.side ? ' r' : '') + (p.h >= 44 ? ' lg' : ''), body = '';
    if (id) {
      const fs = fitName(nm(id), p.w - p.h - 14 - (m.w ? 14 : 0), p.h >= 70 ? 26 : p.h >= 62 ? 23 : p.h >= 56 ? 19 : p.h >= 44 ? 17 : p.h > 34 ? 15 : 13.5);
      if (Cup.human(cup, id) && cup.humans.length < cup.size + cup.pre.length) cls += ' hum'; if (m.w) cls += m.w === id ? ' won' : ' out';
      body = '<img src="' + SH.face(id) + '" alt="" style="width:' + (p.h - 4) + 'px"><span style="font-size:' + fs.toFixed(1) + 'px">' + nm(id) + '</span>' + (m.w && m.s ? '<i>' + m.s[j % 2] + '</i>' : '');
    } else if (r === 0 && !off()) {      // ينتظر الفايز من التمهيدي
      const q = cup.pre.find(q => q.to === j); if (q) { cls += ' pre' + (Cup.type(cup, q) !== 'cc' ? ' hum' : ''); body = [q.a, q.b].map(i => '<img src="' + SH.face(i) + '" alt="" style="width:' + (p.h - 4) + 'px">').join('<em>×</em>'); }
    } else cls += ' nil';
    if (mark === r + ':' + (r < 0 ? cup.pre.indexOf(m) : j >> 1) || (mark && mark[0] === '-' && r === 0 && !off() && cup.pre[+mark.split(':')[1]].to === j)) cls += ' now';
    return '<div class="' + cls + '" data-s="' + r + ':' + j + '" style="' + st + '">' + body + '</div>';
  }
  function draw(mark, pop) {
    const R = cup.rounds.length, o = off(), few = R + o < 5, r1 = -o; let h = ''; const ln = ['', ''], top = place(r1, 0), ty = few ? Math.max(62, top.y - top.h / 2 - 40) : 66;
    for (let r = r1; r < R; r++) for (let j = 0; j < slotsOf(r); j++) h += chip(r, j, mark);
    for (let r = r1; r < R - 1; r++) [0, slotsOf(r) - 1].forEach((j, s) => { if (r < 0 && !cup.pre.some(q => (q.to >= cup.size / 2 ? 1 : 0) === s)) return; const p = place(r, j); h += '<u class="' + (few ? 'fw' : '') + '" style="top:' + ty + 'px;left:' + (p.x - 8) + 'px;width:' + (p.w + 16) + 'px">' + Cup.name(cup, r) + '</u>'; });
    h += '<u class="fin">النهائي</u>';
    for (let r = r1; r < R - 1; r++) for (let j = 0; j < slotsOf(r); j++) {
      const m = matchOf(r, j); if (!m) continue; const p = place(r, j), t = place(r + 1, j >> 1), on = m.w && m.w === (j % 2 ? m.b : m.a), s = p.side ? -1 : 1, x0 = p.side ? p.x : p.x + p.w, x1 = t.fin ? (p.side ? t.x + t.w : t.x) : p.side ? t.x + t.w : t.x, xm = x0 + s * 6;
      ln[on ? 1 : 0] += '<path class="' + (on ? 'on' : '') + '" d="M' + x0 + ' ' + p.y + 'H' + xm + 'V' + t.y + 'H' + x1 + '"/>';
    }
    $('bkLines').innerHTML = ln[0] + ln[1];       // الخطوط المضيئة فوق
    $('bkSlots').innerHTML = h;
    if (pop) { const el = $('bkSlots').querySelector('[data-s="' + pop + '"]'); if (el) el.classList.add('pop'); }
  }
  const face = (id, r) => '<div class="bf ' + (r ? 'r' : '') + (Cup.human(cup, id) ? ' hum' : '') + '"><img src="' + SH.face(id) + '" alt=""><div><b>' + nm(id) + '</b><small>' + (Cup.human(cup, id) ? (cup.kind === 'solo' ? 'أنت' : 'لاعب') : 'كمبيوتر') + '</small></div></div>';
  function bar(q, btns, note) {
    const b = $('cupBar'); b.innerHTML = '<div class="lbl"><b>' + (q ? Cup.name(cup, q.r) : '') + '</b><small>' + (note || '') + '</small></div>' + (q ? '<div class="vsr">' + face(q.m.a) + '<em>VS</em>' + face(q.m.b, 1) + '</div>' : '<div class="vsr"></div>') + '<div class="acts"></div>';
    btns.forEach(([t, fn, sm]) => { const x = document.createElement('button'); x.className = sm ? 'sm' : 'primary'; x.textContent = t; x.addEventListener('click', () => { A.play('select'); fn(); }); b.querySelector('.acts').appendChild(x); });
    const f = b.querySelector('.acts button'); if (f) navFocus(f);       // جاهز لزر ✕ أو Enter على طول
  }
  function head() { $('cupKind').textContent = kindTxt(cup); }
  function start(kind, list) {
    cup = Cup.create(kind === 'private' ? list : ALL, list, kind); cup.id = Date.now().toString(36); Object.keys(jobs).forEach(k => delete jobs[k]); save(); open(true);
  }
  async function open(fresh) {
    const me = ++run; fast = false; busy = false; $('cupPicks').hidden = true; A.music('select'); $('hud').hidden = true;
    show('cup'); head(); draw(); ahead(); SH.preload(['img/cup/cup.webp', 'img/cup/spin.webp']);
    if (fresh) {       // القرعة: الأسماء تنزل وحدة وحدة
      bar(null, [['تخطي', () => { fast = true; }, 1]]); $('cupBar').querySelector('.lbl').innerHTML = '<b>القرعة</b><small>الأسماء تنوزع عشوائي</small>';
      const S = [...$('bkSlots').querySelectorAll('[data-s^="0:"], [data-s^="-1:"]')].filter(e => e.querySelector('img')).sort(() => Math.random() - 0.5), gap = Math.max(75, Math.min(300, 1800 / S.length)); S.forEach(e => e.classList.add('hid'));
      await wait(350); for (let i = 0; i < S.length && me === run; i++) { S[i].classList.remove('hid'); S[i].classList.add('pop'); if (!fast) { if (i % 2 === 0 || gap > 120) A.play('move'); await wait(gap); } }
      if (me !== run) return; A.play('gong'); await wait(fast ? 100 : 700);
    }
    if (me === run) step();
  }
  /* يمشي بالدوري: مباريات الكمبيوتر تطلع نتايجها، ويوقف عند أول مباراة فيها لاعب */
  async function step() {
    const me = ++run; fast = false;
    for (;;) {
      if (me !== run || G.screen !== 'cup') return; const q = Cup.next(cup);
      if (!q) { crown(); return; }
      const type = Cup.type(cup, q.m), mk = q.r + ':' + q.i;
      if (type !== 'cc') { draw(mk); bar(q, [['ابدأ المباراة', () => play(q)]], cup.kind === 'private' ? 'المباراة ' + (cup.pre.concat(...cup.rounds).filter(m => m.w).length + 1) + ' من ' + (cup.humans.length - 1) : type === 'hh' ? 'لاعب ضد لاعب' : 'لاعب ضد الكمبيوتر'); return; }
      if (!Cup.aliveHumans(cup).length) {
        if (q.r === cup.rounds.length - 1) { draw(mk); bar(q, [['تفرّج على النهائي', () => play(q)], ['النتيجة على طول', () => cpu(q, me).then(() => { if (me === run) step(); }), 1]], 'كمبيوتر ضد كمبيوتر'); return; }
        if (!cup.seen) { draw(); cup.seen = 1; save(); bar(null, [['كمّل الدوري', step], ['دوري جديد', again, 1]]); $('cupBar').querySelector('.lbl').innerHTML = '<b>' + (cup.kind === 'solo' ? 'طلعت من الدوري' : 'طلعوا كل اللاعبين') + '</b><small>الباقي كمبيوتر ضد كمبيوتر</small>'; return; }
      }
      await cpu(q, me);
    }
  }
  async function cpu(q, me) {
    const mk = q.r + ':' + q.i; if (!fast) { draw(mk); bar(q, [['تخطي', () => { fast = true; }, 1]], 'كمبيوتر ضد كمبيوتر'); }
    const [res] = await Promise.all([sim(q.m), fast ? 0 : wait(430)]); if (me !== run || q.m.w) return;
    finish(q, res.w, res.s); if (fast) { await wait(16); if (!Cup.next(cup) || Cup.type(cup, Cup.next(cup).m) !== 'cc') draw(); return; }
    A.play('light'); draw(null, to(q)); await wait(230);
  }
  const to = q => q.r < 0 ? '0:' + q.m.to : (q.r + 1) + ':' + q.i;
  function finish(q, w, s) { Cup.record(cup, q.r, q.i, w, s); save(); ahead(); }
  function again() { run++; X.toTitle(); menu(); }
  $('cupQuit').addEventListener('click', () => { A.play('back'); quit(); });
  function quit() { run++; save(); X.toTitle(); menu(); }

  /* ---------- بداية المباراة ---------- */
  let cur = null;
  const stage = () => SH.STAGES[rnd(SH.STAGES.length)].id;
  function play(q) {
    run++; cur = q; G.stage = stage(); G.cupRound = Cup.name(cup, q.r); const type = Cup.type(cup, q.m);
    if (type === 'hh') { G.picks = [q.m.a, q.m.b]; openSide(); return; }
    if (type === 'hc') { const h = Cup.human(cup, q.m.a) ? q.m.a : q.m.b; G.picks = [h, h === q.m.a ? q.m.b : q.m.a]; G.cupCtl = [{ map: KEYMAP.single[0], pads: [0, 1], touch: true, tag: cup.kind === 'solo' ? 'أنت' : 'لاعب' }, null]; }
    else { G.picks = [q.m.a, q.m.b]; G.cupCtl = [null, null]; }
    startVS();
  }
  /* نهاية المباراة: w = 0 أو 1 حسب مكان المقاتل بالشاشة */
  function result(w, score) {
    const q = cur, id = G.picks[w], s = q.m.a === G.picks[0] ? score.slice() : [score[1], score[0]], type = Cup.type(cup, q.m); finish(q, id, s); const lost = G.picks[1 - w];
    if (cup.champ) { crown(); return null; }
    const next = Cup.name(cup, q.r + 1), won = Cup.human(cup, id);
    return { id, win: type === 'cc' || won, tag: type === 'hc' && !won ? (cup.kind === 'solo' ? 'خسرت وطلعت من الدوري' : nm(lost) + ' طلع من الدوري') : type === 'hc' && cup.kind === 'solo' ? 'مبروك! تأهلت' : 'مبروك! تأهل', sub: (type === 'hc' && !won ? 'تأهل إلى ' : 'إلى ') + next };
  }

  /* ---------- اختر جهتك ---------- */
  const side = [0, 0];       // -1 يسار، 0 بالنص، 1 يمين
  function openSide() {
    side[0] = side[1] = 0; const el = $('s-side'); el.classList.remove('go');
    ['l', 'r'].forEach((k, i) => { const c = SH.byId[G.picks[i]]; el.querySelector('.sbg.' + k).src = 'img/portrait/' + c.id + '_vs.webp'; el.querySelector('.sdf.' + k + ' b').textContent = c.ar; el.querySelector('.sdf.' + k + ' i').textContent = c.en; });
    $('sideRound').textContent = G.cupRound; A.play('vs'); show('side'); drawSide();
  }
  const ready = () => side[0] && side[1] && side[0] !== side[1];
  function drawSide() {
    document.querySelectorAll('#s-side .lane').forEach((l, p) => { l.querySelector('.ctl').style.transform = 'translateX(' + side[p] * 392 + 'px)'; l.classList.toggle('set', !!side[p]); l.querySelectorAll('.mv').forEach(b => b.disabled = +b.dataset.d === side[p]); });
    const same = side[0] && side[0] === side[1]; $('sideTxt').textContent = ready() ? 'جاهزين!' : same ? 'كل واحد يختار جهة مختلفة' : 'حرّك يدك لجهة المقاتل اللي تبيه'; $('sideTxt').classList.toggle('bad', !!same); $('sideGo').hidden = !ready();
  }
  function padInfo() { document.querySelectorAll('#s-side .lane small').forEach((s, p) => { const t = pads[p].phone ? 'الجوال' : pads[p].on ? '' : isTouch ? (p ? 'وصّل يد تحكم ثانية' : 'اللمس') : p ? 'الكيبورد: ← و →' : 'الكيبورد: A و D'; if (s.textContent !== t) s.textContent = t; }); }
  function moveSide(p, d) { const v = Math.max(-1, Math.min(1, side[p] + d)); if (v === side[p] || G.screen !== 'side') return; side[p] = v; A.play(v ? 'pair' : 'move'); drawSide(); }
  function sideGo() {
    if (G.screen !== 'side') return; if (!ready()) { A.play('noenergy'); return; } if (busy) return; busy = true; A.play('clash'); $('s-side').classList.add('go');
    const red = side[0] < 0 ? 0 : 1; G.cupCtl = []; G.cupCtl[red] = { map: KEYMAP.duo[0], pads: [0], touch: true, tag: 'اليد الحمراء', col: RED }; G.cupCtl[1 - red] = { map: KEYMAP.duo[1], pads: [1], tag: 'اليد الزرقاء', col: BLUE };
    setTimeout(() => { busy = false; if (G.screen === 'side') startVS(); }, 420);
  }
  document.querySelectorAll('#s-side .mv').forEach(b => b.addEventListener('click', () => { const p = +b.closest('.lane').dataset.p, d = +b.dataset.d; moveSide(p, side[p] && side[p] !== d ? 2 * d : d); }));
  $('sideGo').addEventListener('click', sideGo);
  function sidePad(p, cmd) { if (cmd === 'left') moveSide(p, -1); else if (cmd === 'right') moveSide(p, 1); else if (cmd === 'ok') sideGo(); else if (cmd === 'back') sideBack(); }
  function sideKey(e) {
    const c = e.code; if (c === 'KeyA') moveSide(0, -1); else if (c === 'KeyD') moveSide(0, 1); else if (c === 'ArrowLeft') moveSide(1, -1); else if (c === 'ArrowRight') moveSide(1, 1);
    else if (['Enter', 'Space', 'KeyF', 'KeyJ'].includes(c)) { e.preventDefault(); sideGo(); } else if (c === 'Escape' || c === 'Backspace') sideBack();
  }
  function sideBack() { A.play('back'); show('cup'); step(); }

  /* ---------- التتويج ---------- */
  let cer = null;
  function crown() {
    run++; const id = cup.champ, hum = Cup.human(cup, id); save(); G.playing = false; $('touch').hidden = true; A.music('result'); SH.preload(['img/cup/spin.webp', SH.portrait(id)]);
    $('chTag').textContent = hum && cup.kind === 'solo' ? 'مبروك! أنت بطل الكأس' : 'بطل الكأس'; $('chName').textContent = SH.byId[id].ar; $('chImg').src = SH.portrait(id);
    cer = { t: 0, fw: 0.9, P: [], conf: Array.from({ length: 130 }, () => ({ x: Math.random() * 1280, y: -Math.random() * 900, v: 90 + Math.random() * 130, s: 6 + Math.random() * 8, a: Math.random() * 6, w: 2 + Math.random() * 5, c: ['#ffe14d', '#ffc61a', '#1fb043', '#5dff7e', '#ffffff', '#ff5a2e'][rnd(6)] })) };
    const el = $('s-champ'); show('champ'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    A.play('crowd_rise'); A.play('gong'); setTimeout(() => { if (G.screen === 'champ') { A.play('siu_land'); A.play(hum ? 'you_win' : 'winner'); } }, 900);
  }
  $('chNew').addEventListener('click', () => { A.play('select'); again(); });
  $('chMenu').addEventListener('click', () => { A.play('select'); X.quitToMenu(); });
  let rays = null;
  function mkRays() { const c = document.createElement('canvas'); c.width = c.height = 1100; const x = c.getContext('2d'); x.translate(550, 550); for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); const g = x.createLinearGradient(0, 0, 0, -550); g.addColorStop(0, 'rgba(255,225,110,.55)'); g.addColorStop(1, 'rgba(255,225,110,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-48, -550); x.lineTo(48, -550); x.fill(); } return c; }
  function frame(dt) {
    if (G.screen === 'side') padInfo(); if (G.screen !== 'champ' || !cer) return;
    const c = $('champCv').getContext('2d'), Z = cer, t = Z.t += dt, cx = 400, by = 610;
    let g = c.createRadialGradient(cx, 330, 40, cx, 330, 900); g.addColorStop(0, '#1d8a3a'); g.addColorStop(0.45, '#0a4a1c'); g.addColorStop(1, '#021207'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    rays = rays || mkRays(); c.save(); c.translate(cx, 330); c.rotate(t * 0.16); c.globalAlpha = Math.min(1, t * 1.4) * 0.8; c.drawImage(rays, -650, -650, 1300, 1300); c.restore();
    // المنصة
    g = c.createLinearGradient(0, by - 14, 0, 720); g.addColorStop(0, '#14802d'); g.addColorStop(1, '#03200c'); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 210, by); c.lineTo(cx + 210, by); c.lineTo(cx + 246, 720); c.lineTo(cx - 246, 720); c.fill();
    c.fillStyle = '#1fb043'; c.beginPath(); c.ellipse(cx, by, 210, 24, 0, 0, 7); c.fill(); c.strokeStyle = '#ffe14d'; c.lineWidth = 5; c.stroke();
    // الكأس: ينزل ويرتد، وبعدها يدور
    const k = Math.min(1, t / 0.85), drop = k < 1 ? Math.pow(1 - k, 2) * 760 : Math.max(0, Math.sin((t - 0.85) * 16) * -14 * Math.exp(-(t - 0.85) * 6)), W = 420, H = W * 503 / 400;
    const spin = SH.img('img/cup/spin.webp'); if (spin.complete && spin.naturalWidth) { const f = Math.floor((t < 0.85 ? t * 40 : 34 + (t - 0.85) * 10)) % 40; c.drawImage(spin, (f % 8) * 400, Math.floor(f / 8) * 503, 400, 503, cx - W / 2, by + 16 - H - drop, W, H); }
    if (t > 0.85 && t < 1.25) { c.fillStyle = 'rgba(255,255,230,' + (1.25 - t) * 2 + ')'; c.fillRect(0, 0, 1280, 720); }
    // ألعاب نارية
    if ((Z.fw -= dt) < 0 && t < 14) { Z.fw = 0.55 + Math.random() * 0.7; const x = 90 + Math.random() * 1100, y = 70 + Math.random() * 190, col = ['#ffe14d', '#5dff7e', '#ff7a4a', '#ffffff'][rnd(4)]; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, v = 130 + Math.random() * 190; Z.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, col }); } if (t < 8) A.play('fw_pop'); }
    c.globalCompositeOperation = 'lighter'; Z.P = Z.P.filter(p => (p.l -= dt * 0.95) > 0); Z.P.forEach(p => { p.vy += 150 * dt; p.vx *= 1 - dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = p.l; c.fillStyle = p.col; c.fillRect(p.x - 2.5, p.y - 2.5, 5, 5); }); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (t > 0.8) Z.conf.forEach(q => { q.y += q.v * dt; q.a += q.w * dt; if (q.y > 730) { q.y = -20; q.x = Math.random() * 1280; } c.save(); c.translate(q.x + Math.sin(q.a) * 14, q.y); c.rotate(q.a * 0.6); c.fillStyle = q.c; c.fillRect(-q.s / 2, -q.s / 2 * Math.abs(Math.cos(q.a)), q.s, q.s * Math.abs(Math.cos(q.a)) + 1); c.restore(); });
  }

  return { menu, solo, group, resume, count, picks: drawPicks, confirm, selBack, result, sideKey, sidePad, sideBack, quit, frame, open: () => open(), get cup() { return cup; }, side, step, play };
};
})(window.SH);
