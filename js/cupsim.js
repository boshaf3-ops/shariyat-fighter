/* مباريات الكمبيوتر بالدوري تنلعب هنا بالخلفية عشان ما تبطّئ اللعبة */
self.window = self; const v = self.location.search || '';
importScripts('bb.js' + v, 'data.js' + v, 'engine.js' + v, 'cup.js' + v);
onmessage = e => { const q = e.data, r = SH.Cup.sim(q.a, q.b, q.diff, q.seed); postMessage({ key: q.key, w: r.w, s: r.s }); };
