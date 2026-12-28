/* كأس مقاتلي المعهد: القرعة وإخراج المغلوب (منطق بحت بدون شاشة، يشتغل نفسه بالاختبارات) */
(function (SH) {
'use strict';
const shuffle = (a, rand) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const NAMES = { 1: 'النهائي', 2: 'نصف النهائي', 4: 'ربع النهائي', 8: 'دور الـ16', 16: 'دور الـ32', 32: 'دور الـ64' };
const mk = (a, b) => ({ a: a || null, b: b || null, w: null, s: null });
const Cup = SH.Cup = {
  LAST: 1,      // الشيخ صالح: بالكأس له وقفة أخيرة وحدة بالمباراة، عشان الكأس ما يكون محسوم له من البداية
  /* كل المقاتلين يدخلون. إذا عددهم مو 32 (أو 16، 64) الزايدين يلعبون دور تمهيدي على آخر الأماكن */
  create(ids, humans, kind, rand) {
    rand = rand || Math.random; const n = ids.length; let size = 2; while (size * 2 <= n) size *= 2;
    const extra = n - size, deck = shuffle(ids, rand), slots = [], pre = [];
    for (let i = 0; i < size; i++) slots.push(null);
    // أماكن التمهيدي موزعة على جهتي الجدول
    const L = shuffle([...Array(size / 2).keys()], rand), Rr = shuffle([...Array(size / 2).keys()].map(i => i + size / 2), rand);
    for (let k = 0; k < extra; k++) { const pos = (k % 2 ? Rr : L)[k >> 1]; const m = mk(deck.pop(), deck.pop()); m.to = pos; pre.push(m); slots[pos] = { p: k }; }
    for (let i = 0; i < size; i++) if (!slots[i]) slots[i] = deck.pop();
    const rounds = []; for (let c = size / 2; c >= 1; c /= 2) rounds.push([...Array(c)].map(() => mk()));
    slots.forEach((s, i) => { rounds[0][i >> 1][i % 2 ? 'b' : 'a'] = typeof s === 'string' ? s : null; });
    return { v: 1, kind, humans: humans.slice(), size, pre, rounds, champ: null };
  },
  round(c, r) { return r < 0 ? c.pre : c.rounds[r]; },
  name(c, r) { return r < 0 ? 'الدور التمهيدي' : NAMES[c.rounds[r].length]; },
  /* المباراة القادمة بالترتيب: {r, i, m} أو null إذا خلص الدوري */
  next(c) {
    for (let r = c.pre.length ? -1 : 0; r < c.rounds.length; r++) { const L = Cup.round(c, r), i = L.findIndex(m => !m.w); if (i >= 0) return { r, i, m: L[i] }; }
    return null;
  },
  human(c, id) { return c.humans.includes(id); },
  type(c, m) { const n = (Cup.human(c, m.a) ? 1 : 0) + (Cup.human(c, m.b) ? 1 : 0); return n === 2 ? 'hh' : n ? 'hc' : 'cc'; },
  /* تسجيل النتيجة: الفايز يطلع للدور اللي بعده */
  record(c, r, i, w, s) {
    const m = Cup.round(c, r)[i]; if (m.w || (w !== m.a && w !== m.b)) return false; m.w = w; m.s = s || null;
    if (r < 0) { const t = c.rounds[0][m.to >> 1]; t[m.to % 2 ? 'b' : 'a'] = w; }
    else if (r === c.rounds.length - 1) c.champ = w;
    else c.rounds[r + 1][i >> 1][i % 2 ? 'b' : 'a'] = w;
    return true;
  },
  alive(c, id) { return !c.pre.concat(...c.rounds).some(m => m.w && m.w !== id && (m.a === id || m.b === id)); },
  aliveHumans(c) { return c.humans.filter(id => Cup.alive(c, id)); },
  /* آخر دور وصله المقاتل */
  reached(c, id) { let k = -1; c.rounds.forEach((L, r) => { if (L.some(m => m.a === id || m.b === id)) k = r; }); return k; },
  valid(c) { try { return c && c.v === 1 && c.rounds.length > 1 && c.humans.every(id => SH.byId[id]) && c.pre.concat(...c.rounds).every(m => (!m.a || SH.byId[m.a]) && (!m.b || SH.byId[m.b])); } catch (e) { return false; } },
  /* مباراة كمبيوتر ضد كمبيوتر: نفس محرك اللعبة ونفس الذكاء، بس بدون رسم */
  sim(a, b, diff, seed, lastMax) {
    let k = (seed || 1) % 2147483646 + 1; const rand = () => (k = (k * 16807) % 2147483647) / 2147483647;
    const m = new SH.Match({ p1: { id: a, human: false }, p2: { id: b, human: false }, difficulty: diff, lastMax: lastMax == null ? Cup.LAST : lastMax, rand });
    let n = 0; while (m.phase !== 'over' && n < 60 * 700) { m.step(1 / 60, []); m.ev.length = 0; n++; }
    const w = m.score[0] === m.score[1] ? (m.f[0].hp >= m.f[1].hp ? 0 : 1) : m.score[0] > m.score[1] ? 0 : 1;
    return { w: w ? b : a, s: m.score.slice(), n };
  }
};
})(window.SH);
