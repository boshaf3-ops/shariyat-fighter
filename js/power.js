/* المعهد فايتر (ALMAHAD FIGHTER) — قوة الضربات: وهج، شرار، إشعاع، حريق، كهرباء، انفجارات بالبيكسل، ولقطة الوجه الكبير قبل السوبر.
   الأنواع والألوان من SH.FXT في js/data.js. الشخصيات نفسها ما تتغير: كل شي هنا طبقات حولها. */
(function (SH) {
'use strict';
const C = SH.C, S = C.S, BB = window.SH_BB || {}, P = SH.Renderer.prototype;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rng = seed => { let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1; for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const mkCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- رسومات تتجهز مرة وحدة لكل لون: وهج، انفجار، لهب ---------- */
const glows = {}, booms = {}, flames = {};
function glowSpr(col) {
  if (glows[col]) return glows[col];
  const c = mkCv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64), [r, gr, b] = hex(col);
  g.addColorStop(0, `rgba(${r},${gr},${b},1)`); g.addColorStop(0.35, `rgba(${r},${gr},${b},.5)`); g.addColorStop(1, `rgba(${r},${gr},${b},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return glows[col] = c;
}
const ramp = th => [[255, 255, 255], hex(th.l), hex(th.c), hex(th.d)];
/* انفجار بيكسل: 12 لقطة 96×96. كرة نار متعرجة (ضوضاء ناعمة) تتمدد، تبرد من الأبيض للون الضربة، وتتقطع لدخان */
const BN = 12, BS = 96;
const NZ = (() => { const R = rng(4242), g = new Float32Array(64 * 64); for (let i = 0; i < g.length; i++) g[i] = R(); return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), at = (i, j) => g[((yi + j) & 63) * 64 + ((xi + i) & 63)]; return (at(0, 0) * (1 - su) + at(1, 0) * su) * (1 - sv) + (at(0, 1) * (1 - su) + at(1, 1) * su) * sv; }; })();
const fbm = (x, y) => NZ(x, y) * 0.55 + NZ(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + NZ(x * 4.3 + 21, y * 4.3 + 13) * 0.15;
function boomSpr(th) {
  if (booms[th.c]) return booms[th.c];
  const c = mkCv(BS * BN, BS), x = c.getContext('2d'), im = x.createImageData(BS * BN, BS), cols = ramp(th), H2 = BS / 2;
  for (let k = 0; k < BN; k++) {
    const t = k / (BN - 1), rad = 12 + 32 * (1 - Math.pow(1 - t, 3)), out = t * 2.2;
    for (let y = 0; y < BS; y++) for (let q = 0; q < BS; q++) {
      const dx = q - H2 + 0.5, dy = y - H2 + 0.5 + t * 5, r = Math.hypot(dx, dy) + 0.01, nx = dx / r, ny = dy / r;
      const lobe = fbm(20 + nx * 2.3, 20 + ny * 2.3), n = fbm(30 + dx * 0.085 - nx * out, 30 + dy * 0.085 - ny * out + t);      // فصوص الأطراف، وتموّج يتحرك للخارج
      const den = 1 - r / (rad * (0.62 + lobe * 0.8)) + (n - 0.5) * 0.9 - Math.pow(t, 1.8) * 0.95; if (den <= 0) continue;
      const heat = den * 1.15 + (n - 0.5) * 1.5 + 0.62 - t * 1.25; let col, al = 255;
      if (heat > 1.12) col = cols[0]; else if (heat > 0.78) col = cols[1]; else if (heat > 0.36) col = cols[2]; else if (heat > 0.04) col = cols[3]; else { col = n > 0.5 ? [74, 64, 66] : [46, 40, 44]; al = 205 * (1 - t * 0.6); }
      const o = (y * BS * BN + k * BS + q) * 4; im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = al;
    }
  }
  x.putImageData(im, 0, 0); return booms[th.c] = c;
}
SH.boomSpr = boomSpr; SH.flameSpr = flameSpr;
/* لهب بيكسل: 8 لقطات 28×44 تتكرر */
const FN = 8, FW = 28, FH = 44;
function flameSpr(th) {
  if (flames[th.c]) return flames[th.c];
  const c = mkCv(FW * FN, FH), x = c.getContext('2d'), im = x.createImageData(FW * FN, FH), cols = ramp(th);
  for (let k = 0; k < FN; k++) {
    const p = k / FN * 6.283;
    for (let y = 0; y < FH; y++) for (let q = 0; q < FW; q++) {
      const v = 1 - y / FH, sway = Math.sin(v * 5 - p) * 3.4 * v + Math.sin(v * 11 - p * 2) * 1.8 * v, u = Math.abs(q - FW / 2 + 0.5 - sway) / (FW / 2);
      const w = (0.86 - v * 0.8) * (1 + 0.18 * Math.sin(v * 9 - p * 2 + 1)), h = (w - u) * 1.5 + (Math.sin(q * 1.3 + p) + Math.sin(y * 0.7 - p * 2)) * 0.05 - v * 0.12;
      let col = h > 0.72 ? cols[0] : h > 0.44 ? cols[1] : h > 0.14 ? cols[2] : h > 0 ? cols[3] : null; if (!col) continue;
      const o = (y * FW * FN + k * FW + q) * 4; im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0); return flames[th.c] = c;
}
SH.warmPower = ids => ids.forEach(id => [false, true].forEach(s => { const th = SH.themeOf(id, s); boomSpr(th); flameSpr(th); glowSpr(th.c); glowSpr(th.l); if (id === '33') { planetParts(); for (let i = 0; i < 24; i++) candySpr(i); FWC.forEach(q => glowSpr(q[0])); } }));

/* ---------- أدوات ---------- */
P.gl = function (x, y, w, h, col, a) { const c = this.ctx; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a, 0, 1); c.imageSmoothingEnabled = true; c.drawImage(glowSpr(col), x - w / 2, y - h / 2, w, h); c.restore(); };
P.flame = function (x, y, h, th, ph, a, rot) {          // قاعدة اللهب عند (x,y)
  const c = this.ctx, k = Math.floor(this.t * 15 + ph * 8) % FN, w = h * FW / FH; c.save(); c.globalAlpha = clamp(a, 0, 1); c.translate(x, y); if (rot) c.rotate(rot);
  c.imageSmoothingEnabled = false; c.drawImage(flameSpr(th), k * FW, 0, FW, FH, -w / 2, -h, w, h); c.restore();
};
P.bolt2 = function (pts, th, w) { const c = this.ctx; [[w * 2.6, th.d, 0.7], [w * 1.3, th.c, 1], [w * 0.5, '#ffffff', 1]].forEach(([lw, col, a]) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }); c.globalAlpha = 1; };
const zig = (x, y, a, len, R) => { const n = Math.max(3, Math.round(len / 26)), pts = [[x, y]]; for (let i = 1; i <= n; i++) { const d = len * i / n, j = (R() - 0.5) * 34 * (i < n ? 1 : 0.4); pts.push([x + Math.cos(a) * d - Math.sin(a) * j, y + Math.sin(a) * d + Math.cos(a) * j]); } return pts; };

/* ---------- المؤثرات (ترجع true إذا رسمتها) ---------- */
P.powerFx = function (m, e, cam) {
  const c = this.ctx, X = e.x - cam, Y = C.FLOOR - e.y, k = clamp(e.t / e.life, 0, 1), sc = e.sc || 1, th = e.th;
  switch (e.k) {
    case 'spk': {                                        // شرارة: خط قصير بإتجاه حركتها
      const L = 0.034 * (1 - k * 0.5), w = e.w * (1 - k * 0.8); c.lineCap = 'square';
      c.strokeStyle = th.c; c.lineWidth = w * 1.9; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - e.vx * L, Y + e.vy * L); c.stroke();
      c.strokeStyle = k < 0.35 ? '#ffffff' : th.l; c.lineWidth = w * 0.9; c.globalAlpha = 1; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - e.vx * L * 0.7, Y + e.vy * L * 0.7); c.stroke(); c.lineCap = 'butt'; return true;
    }
    case 'mote': { const w = e.w * (1 - k * 0.7); c.globalAlpha = 1 - k * 0.6; c.fillStyle = th.c; c.fillRect(X - w / 2 - 2, Y - w / 2 - 2, w + 4, w + 4); c.fillStyle = th.l; c.fillRect(X - w / 2, Y - w / 2, w, w); c.globalAlpha = 1; return true; }
    case 'gfire': this.flame(X, Y + 6, 96 * sc * (1 - k * 0.55), th, e.x * 0.013, 1 - k * k); return true;
    case 'rock': { c.save(); c.translate(X, Math.min(Y, C.FLOOR + 6)); c.rotate(e.spin * e.t); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; const w = e.w * 0.62, poly = (s, col, oy) => { c.fillStyle = col; c.beginPath(); [[-1, -0.35], [-0.2, -1], [0.85, -0.6], [1, 0.45], [0.1, 1], [-0.8, 0.6]].forEach(q => c.lineTo(q[0] * w * s, q[1] * w * s + oy)); c.closePath(); c.fill(); }; poly(1.25, '#241b18', 0); poly(0.95, '#6b5648', 0); poly(0.5, '#a58a72', -w * 0.25); c.restore(); return true; }
    case 'sonic': {                                      // حلقة صوت من الفم
      const r = 26 + k * 230 * sc; c.save(); c.translate(X + e.face * k * 190, Y); c.globalAlpha = 1 - k;
      [[13, th.c], [5, '#ffffff']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w * (1 - k * 0.6); c.beginPath(); c.ellipse(0, 0, r * 0.5, r, 0, 0, 6.3); c.stroke(); }); c.restore(); return true;
    }
    case 'pow': this.drawPow(X, Y, k, sc, th, e); return true;
    case 'digi': this.drawDigi(X, Y, k, sc, th, e); return true;
    case 'bonpop': this.drawBonpop(X, Y, k, sc, th, e); return true;
    case 'fw': this.drawFw(X, Y, k, e); return true;
    case 'candy': { const w = e.w * 2.1 * (k > 0.75 ? (1 - k) / 0.25 : 1), y = Math.min(Y, C.FLOOR + 8); if (w < 1) return true; c.save(); c.translate(X, y); c.rotate(e.rot + e.spin * e.t); c.drawImage(candySpr(e.c), -w / 2, -w / 2, w, w); c.restore(); return true; }
    case 'shard': { const L = planetParts(); if (!L) return true; const q = L[e.n * 7 % L.length], z = q.b * e.w * 2 * (k > 0.6 ? (1 - k) / 0.4 : 1); c.save(); c.translate(X, Math.min(Y, C.FLOOR + 8)); c.rotate(e.rot + e.spin * e.t); c.imageSmoothingEnabled = true; c.drawImage(q.c, -z / 2, -z / 2, z, z); c.restore(); return true; }
    case 'glint': { const r = 46 * sc * Math.sin(Math.min(1, k * 1.15) * 3.14), q = 0.4 + k * 0.8; if (r < 1) return true; this.gl(X, Y, r * 3, r * 3, '#ffffff', 0.55); c.save(); c.translate(X, Y); c.rotate(q); c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, d = i % 2 ? r * 0.13 : r; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.fill(); c.restore(); return true; }
    case 'siu': this.drawSiu(X, Y, k, e, th); return true;
    case 'rocket': { const col = FWC[e.c], y1 = C.FLOOR - e.y0, L = Math.min(150, y1 - Y); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, Y, 0, Y + L + 1), [r, q, b] = hex(col[0]); g.addColorStop(0, `rgba(${r},${q},${b},1)`); g.addColorStop(1, `rgba(${r},${q},${b},0)`); c.fillStyle = g; c.fillRect(X - 4, Y, 8, L); c.fillStyle = '#ffffff'; c.fillRect(X - 3, Y - 6, 6, 16); c.restore(); this.gl(X, Y, 80, 80, col[0], 0.9); return true; }
    case 'rays': {
      const R = rng(e.seed * 131 + 5), g = c.createRadialGradient(X, Y, 0, X, Y, 430 * sc), [r1, g1, b1] = hex(th.l), ez = 1 - Math.pow(1 - k, 3);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - k)})`); g.addColorStop(0.35, `rgba(${r1},${g1},${b1},${0.6 * (1 - k)})`); g.addColorStop(1, `rgba(${r1},${g1},${b1},0)`);
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + R() * 0.3 + k * 0.25, w = 0.02 + R() * 0.07, L = 430 * sc * (0.35 + 0.65 * ez) * (0.5 + R() * 0.5); c.moveTo(X, Y); c.lineTo(X + Math.cos(a - w) * L, Y + Math.sin(a - w) * L); c.lineTo(X + Math.cos(a + w) * L, Y + Math.sin(a + w) * L); c.closePath(); }
      c.fill(); c.restore(); return true;
    }
    case 'gwave': {                                      // موجة على الأرض: حلقة تتمدد وجدار من نوع الضربة عند أطرافها
      const rx = (50 + (1 - Math.pow(1 - k, 2)) * 470) * sc, y0 = C.FLOOR + 6; c.save(); c.globalAlpha = 1 - k;
      [[20, th.d], [11, th.c], [4, '#ffffff']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w * (1 - k * 0.6); c.beginPath(); c.ellipse(X, y0, rx, rx * 0.12, 0, 0, 6.3); c.stroke(); }); c.restore();
      this.gl(X, y0 - 10, rx * 2.2, 130 * sc, th.c, 0.6 * (1 - k));
      const R = rng(e.x + 3); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, d = rx * (1 - (i >> 1) * 0.2), h = 120 * sc * (1 - k) * (1 - (i >> 1) * 0.22); if (h < 8) continue; if (th.k === 'fire' || th.k === 'dark') this.flame(X + s * d, y0 + 4, h, th, i * 0.37, 1); else if (th.k === 'zap') { const z = zig(X + s * d, y0, -1.57 + s * 0.25, h, rng(i * 91 + Math.floor(this.t * 24) * 7)); c.save(); this.bolt2(z, th, 5); c.restore(); } else this.gl(X + s * d, y0 - h * 0.45, 46 * sc, h * 1.5, th.l, 0.8 * (1 - k)); R(); }
      return true;
    }
    case 'crack': {
      const R = rng(e.seed + 11), a = k > 0.6 ? (1 - k) / 0.4 : 1, gr = Math.min(1, e.t / 0.09); c.save(); c.globalAlpha = a; c.lineJoin = 'miter';
      const y0 = C.FLOOR + 12, seg = (x1, y1, x2, y2, w1, w2, col) => { const an = Math.atan2(y2 - y1, x2 - x1) + 1.5708, u = Math.cos(an), v = Math.sin(an); c.fillStyle = col; c.beginPath(); c.moveTo(x1 + u * w1, y1 + v * w1); c.lineTo(x2 + u * w2, y2 + v * w2); c.lineTo(x2 - u * w2, y2 - v * w2); c.lineTo(x1 - u * w1, y1 - v * w1); c.closePath(); c.fill(); };
      for (let i = 0; i < 11; i++) {                       // شقوق تضيق كل ما ابتعدت، مع فرع جانبي
        const dir = i / 11 * 6.283 + R() * 0.4, L = (70 + R() * 130) * sc * gr; let px = X, py = y0, w = 5;
        for (let j = 1; j <= 5; j++) { const nx = X + Math.cos(dir) * L * j / 5 + (R() - 0.5) * 22, ny = y0 + Math.sin(dir) * L * j / 5 * 0.24 + (R() - 0.5) * 7, w2 = 5 * (1 - j / 5); seg(px, py, nx, ny, w, w2, '#120c0b'); if (k < 0.55) seg(px, py, nx, ny, w * 0.4, w2 * 0.4, th.c); if (j === 3) seg(nx, ny, nx + (R() - 0.5) * 60, ny + (R() - 0.5) * 16, w2, 0, '#120c0b'); px = nx; py = ny; w = w2; }
      }
      c.fillStyle = '#120c0b'; c.beginPath(); for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283, r = (30 + R() * 26) * sc * gr; c.lineTo(X + Math.cos(q) * r, y0 + Math.sin(q) * r * 0.24); } c.closePath(); c.fill(); c.restore(); this.gl(X, C.FLOOR + 6, 260 * sc, 70 * sc, th.c, 0.7 * (1 - k)); return true;
    }
  }
  return false;
};
/* الانفجار نفسه: شكله حسب نوع الطاقة */
P.drawPow = function (X, Y, k, sc, th, e) {
  const c = this.ctx, R = rng(e.seed * 977 + Math.floor(e.t * 26) * 31), ez = 1 - Math.pow(1 - k, 2.5), kind = e.star ? 'ray' : e.fire ? 'fire' : th.k;
  this.gl(X, Y, 420 * sc, 420 * sc, th.c, 0.85 * (1 - k));
  if (kind === 'fire' || kind === 'dark') {
    const f = Math.min(BN - 1, Math.floor(k * BN)), w = 330 * sc; c.save(); c.imageSmoothingEnabled = false; c.translate(X, Y); c.rotate((e.seed % 4 | 0) * 1.5708 * (e.fire ? 0 : 1)); c.drawImage(boomSpr(th), f * BS, 0, BS, BS, -w / 2, -w / 2, w, w); c.restore();
  } else if (kind === 'wave') {
    c.save(); for (let i = 0; i < 3; i++) { const q = clamp(k * 1.25 - i * 0.13, 0, 1); if (!q) continue; c.globalAlpha = 1 - q; [[16, th.c], [6, '#ffffff']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w * (1 - q * 0.6); c.beginPath(); c.arc(X, Y, 160 * sc * q + 8, 0, 6.3); c.stroke(); }); } c.restore();
  } else {
    c.globalAlpha = 1 - k; this.star(X, Y, 130 * sc * (0.4 + ez * 0.7), th.c, e.seed + k * 0.6, 9); this.star(X, Y, 84 * sc * (0.4 + ez * 0.7), th.l, -e.seed - k, 8); this.star(X, Y, 46 * sc * (1.1 - k * 0.6), '#ffffff', k, 7); c.globalAlpha = 1;
  }
  if (kind === 'zap' || kind === 'dark') { c.save(); c.lineJoin = 'miter'; const n = sc > 1.2 ? 9 : 5; for (let i = 0; i < n; i++) this.bolt2(zig(X, Y, i / n * 6.283 + R() * 0.6, (90 + R() * 120) * sc * (0.5 + ez * 0.6) * (1 - k * 0.35), R), th, 5.5 * (1 - k * 0.7)); c.restore(); }
  if (k < 0.18) this.gl(X, Y, 230 * sc, 230 * sc, '#ffffff', 0.9 * (1 - k / 0.18));
};

/* ---------- إبراهيم الشرقي: الكرة الكهربائية، التكهرب، وصيحة «سي» ---------- */
P.drawCharge = function (X, Y, k, th) {                 // كهرباء تتجمع على الكرة وهي طالعة
  const c = this.ctx, R = rng(Math.floor(this.t * 26) * 53 + 7); this.gl(X, Y, 90 + 130 * k, 90 + 130 * k, th.c, 0.35 + 0.55 * k); c.save(); c.lineJoin = 'miter';
  for (let i = 0; i < Math.ceil(k * 5); i++) this.bolt2(zig(X, Y, R() * 6.283, 26 + R() * 40 * k, R), th, 2.6 * k + 1); c.restore();
};
P.drawZball = function (e, cam, th, q) {
  const c = this.ctx, X = e.x - cam, Y = C.FLOOR - e.y, X0 = e.x0 - cam, Y0 = C.FLOOR - e.y0, R = rng(Math.floor(this.t * 26) * 71 + e.seed), fly = e.st === 'fly', a = fly ? 1 : Math.max(0, 1 - e.t / 0.42), L = Math.hypot(X - X0, Y - Y0), an = Math.atan2(Y - Y0, X - X0);
  if (a > 0.02 && L > 20) {                              // الشعاع الكهربائي من مكان الضربة لين الكرة
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X0, Y0); c.rotate(an); const g = c.createLinearGradient(0, 0, L, 0), [r1, g1, b1] = hex(th.c); g.addColorStop(0, `rgba(${r1},${g1},${b1},0)`); g.addColorStop(1, `rgba(${r1},${g1},${b1},${0.6 * a})`); c.fillStyle = g; c.beginPath(); c.moveTo(0, -5); c.lineTo(L, -30); c.lineTo(L, 30); c.lineTo(0, 5); c.closePath(); c.fill(); c.restore();
    c.save(); c.lineJoin = 'miter'; for (let i = 0; i < 3; i++) this.bolt2(zig(X0, Y0, an, L, R), th, (i ? 3 : 7) * (0.35 + 0.65 * a)); c.restore();
  }
  this.gl(X, Y, 250, 250, th.c, 0.9); this.gl(X, Y, 130, 130, '#ffffff', 0.7); this.drawBall(q, X, Y, e.rot, 0);
  c.save(); c.lineJoin = 'miter'; for (let i = 0; i < 6; i++) this.bolt2(zig(X, Y, i * 1.047 + R(), 36 + R() * (fly ? 44 : 100), R), th, 3.2); c.globalAlpha = 0.9; c.strokeStyle = th.l; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, q.d * 0.66 + R() * 5, 0, 6.3); c.stroke(); c.restore();
};
P.drawShock = function (X, Y, f) {                        // الخصم متكهرب: صواعق تلف جسمه
  const c = this.ctx, th = SH.themeOf('34'), R = rng(Math.floor(this.t * 28) * 91 + 5), low = f.state === 'fall' || f.state === 'down', h = low ? 110 : 270; this.gl(X, Y - h / 2, 330, h * 1.5, th.c, 0.55); c.save(); c.lineJoin = 'miter';
  for (let i = 0; i < 7; i++) this.bolt2(zig(X + (R() - 0.5) * 90, Y - h * (0.05 + 0.9 * R()), R() * 6.283, 50 + R() * 80, R), th, 2 + R() * 2.6); c.restore();
};
P.drawSiu = function (X, Y, k, e, th) {                   // الصيحة مكتوبة: تنفجر كبيرة، تهتز، وتختفي
  const c = this.ctx, p = Math.min(1, e.t / 0.16), s = (0.3 + 0.95 * p - 0.25 * Math.max(0, p - 0.7) / 0.3 * 0.8) * (1 + 0.05 * k), jig = (1 - k) * 5, W2 = 420; X = clamp(X, W2, C.W - W2);
  c.save(); c.globalAlpha = k > 0.78 ? (1 - k) / 0.22 : 1; c.translate(X + Math.sin(this.t * 71) * jig, Y + Math.cos(this.t * 83) * jig); c.rotate(-0.05); c.scale(s, s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineJoin = 'round'; c.font = '900 128px Cairo, sans-serif';
  const T = 'سـيـيـيـي!'; c.lineWidth = 30; c.strokeStyle = '#1b1140'; c.strokeText(T, 0, 8); c.lineWidth = 14; c.strokeStyle = '#c2410c'; c.strokeText(T, 0, 2); const g = c.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd83a'); g.addColorStop(1, '#ff9d1c'); c.fillStyle = g; c.fillText(T, 0, 0); c.restore();
};

/* تعتيم الساحة خلف المقاتلين وقت السوبر: الضربة تبرز */
P.drawDim = function (m, cam) {
  const c = this.ctx; c.save(); c.fillStyle = 'rgba(4,5,18,' + 0.56 * m.dim + ')'; c.fillRect(-40, -40, C.W + 80, C.H + 80); c.restore();
  const f = m.f.find(f => f.state === 'attack' && f.action && f.action.name === 'super' && f.action.frame < 15); if (f) this.gl(f.x - cam, C.FLOOR - 120, 900, 620, SH.themeOf(f.id, true).c, 0.34 * m.dim);
};

/* هالة المقاتل وقت الكومبو والسوبر: ترسم خلفه، والشخصية نفسها ما تتغير */
const mk = mkCv(576, 384), mx = mk.getContext('2d');
P.drawAura = function (m, f, p, X, Y) {
  const a = f.action, sup = a.name === 'super', th = SH.themeOf(f.id, sup), c = this.ctx, fr = a.t * a.fps, k = clamp(fr / 2, 0, 1) * clamp((16.4 - fr) / 2.5, 0, 1); if (k <= 0) return;
  const pu = 0.85 + 0.15 * Math.sin(this.t * 26), y = Y + p.dy, b = BB[p.key] && BB[p.key].bb[p.fr - 1], cy = y - (b ? -(b[1] + b[3]) / 2 * S : 130), cx = X + f.face * (b ? (b[0] + b[2]) / 2 * S : 0);
  this.gl(cx, cy, (sup ? 520 : 340) * pu, (sup ? 560 : 400) * pu, th.c, (sup ? 0.7 : 0.45) * k);
  const R = rng(Math.floor(this.t * 20) * 13 + f.slot * 5 + 1);
  if (a.air) { /* طاير: ما فيه لهب تحت رجله */ } else if (th.k === 'fire' || th.k === 'dark') { const n = sup ? 9 : 7, w = sup ? 118 : 104; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; this.flame(X + u * w, y + 6, (sup ? 235 : 165) * (1.05 - Math.abs(u) * 0.5) * k * (0.9 + 0.2 * Math.sin(this.t * 17 + i * 2.4)), th, i * 0.31, 0.9); } }
  else if (th.k === 'ray') { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (sup ? 9 : 5); i++) { const u = (i / (sup ? 8 : 4) * 2 - 1), h = (sup ? 340 : 260) * (1 - Math.abs(u) * 0.45) * (0.8 + 0.3 * Math.sin(this.t * 11 + i * 1.9)); this.gl(X + u * (sup ? 118 : 100), y - h * 0.4, sup ? 42 : 34, h * 1.35, i % 2 ? th.l : th.c, 0.62 * k); } c.restore(); }
  else if (th.k === 'wave') { c.save(); for (let i = 0; i < 3; i++) { const q = (this.t * 1.7 + i / 3) % 1; c.globalAlpha = (1 - q) * 0.7 * k; c.strokeStyle = i % 2 ? th.l : th.c; c.lineWidth = 7 * (1 - q) + 1; c.beginPath(); c.ellipse(X, y - 130, 60 + q * (sup ? 170 : 90), 120 + q * (sup ? 110 : 60), 0, 0, 6.3); c.stroke(); } c.restore(); }
  if (th.k === 'zap' || (th.k === 'dark' && sup)) { c.save(); c.lineJoin = 'miter'; for (let i = 0; i < (sup ? 6 : 3); i++) { const s = R() < 0.5 ? -1 : 1; this.bolt2(zig(X + s * (34 + R() * 30), y - 20 - R() * 220, s > 0 ? -1.2 + R() * 1.4 : 4.3 - R() * 1.4, (sup ? 100 : 60) * (0.6 + R() * 0.7) * k, R), th, sup ? 4.5 : 3); } c.restore(); }
  // حدود متوهجة على شكل الشخصية نفسها
  const meta = BB[p.key]; if (!meta) return; const im = SH.img(SH.sheetPath(p.key)); if (!im.complete || !im.naturalWidth) return;
  const hd = meta.hd || 1, sw = meta.cw * hd, sh = meta.ch * hd, i = p.fr - 1; if (mk.width !== sw || mk.height !== sh) { mk.width = sw; mk.height = sh; }
  mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, sw, sh); mx.drawImage(im, (i % 4) * sw, Math.floor(i / 4) * sh, sw, sh, 0, 0, sw, sh); mx.globalCompositeOperation = 'source-in';
  const ring = (col, r, al) => { mx.fillStyle = col; mx.fillRect(0, 0, sw, sh); c.globalAlpha = al * k; for (let q = 0; q < 8; q++) c.drawImage(mk, 0, 0, sw, sh, -meta.px + Math.cos(q * 0.7854) * r, -meta.py + Math.sin(q * 0.7854) * r, meta.cw, meta.ch); };
  c.save(); c.translate(X + p.dx, y); if (p.rot) c.rotate(p.rot * p.face); c.scale(p.face * S, S); c.imageSmoothingEnabled = false;
  ring(th.c, (sup ? 5.4 : 3.6) * pu, sup ? 0.34 : 0.26); ring(th.l, sup ? 2.4 : 1.7, 0.85); c.restore();
};

/* وهج وذيل المقذوفات */
P.projPower = function (p, X, Y) {
  const th = p.th; if (!th) return; const c = this.ctx, sup = p.lv === 2, w = p.sp.w || 80, dw = p.sp.kind === 'dwave', d = Math.abs(p.x - p.x0), R = rng(Math.floor(this.t * 24) * 17 + p.seed * 100);
  this.gl(X, Y, (sup ? 2.7 : 2.2) * Math.max(80, w), (sup ? 2.4 : 2) * Math.max(80, Math.min(w, p.h * 1.8)), th.c, sup ? 0.85 : 0.65);
  if (dw) return;
  const L = Math.min(d, sup ? 280 : 190); if (L > 12 && !(p.trail && p.trail.h)) {
    const h = clamp(Math.min(w, p.h * 1.1) * 0.42, 12, 70), g = c.createLinearGradient(X, 0, X - p.face * L, 0), [r, q, b] = hex(th.c), [r2, q2, b2] = hex(th.l);
    g.addColorStop(0, `rgba(${r2},${q2},${b2},.9)`); g.addColorStop(0.3, `rgba(${r},${q},${b},.6)`); g.addColorStop(1, `rgba(${r},${q},${b},0)`);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.moveTo(X, Y - h); c.quadraticCurveTo(X - p.face * L * 0.5, Y - h * 0.7, X - p.face * L, Y); c.quadraticCurveTo(X - p.face * L * 0.5, Y + h * 0.7, X, Y + h); c.closePath(); c.fill(); c.restore();
    if (th.k === 'fire' || th.k === 'dark') for (let i = 0; i < 3; i++) this.flame(X - p.face * (i * w * 0.16), Y + (i - 1) * h * 0.6, Math.min(L, w * (sup ? 1.5 : 1.25)) * (1 - i * 0.12), th, i * 0.4 + p.seed, 0.92, -p.face * 1.5708);
  }
  if (th.k === 'zap') { c.save(); c.lineJoin = 'miter'; for (let i = 0; i < (sup ? 4 : 3); i++) this.bolt2(zig(X, Y, R() * 6.283, Math.max(46, w * 0.75) * (0.7 + R() * 0.5), R), th, 3.4); c.restore(); }
};

/* ---------- وابل الحبوب: طاقة خضرا لولبية ---------- */
P.drawVortex = function (x, y, r, th, dir) {              // دوامة لولبية تلف
  const c = this.ctx, rot = this.t * 15 * (dir || 1); this.gl(x, y, r * 4, r * 4, th.c, 0.8);
  c.save(); c.translate(x, y); c.lineCap = 'round';
  [[9, th.d, 0.85], [5, th.c, 1], [2, '#ffffff', 0.95]].forEach(([w, col, al]) => { c.strokeStyle = col; c.globalAlpha = al; for (let k = 0; k < 4; k++) { c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14, a = rot + k * 1.5708 + q * 3.4, R = r * (0.1 + 0.9 * q); c.lineTo(Math.cos(a) * R * 0.72, Math.sin(a) * R); } c.stroke(); } });
  c.restore(); this.gl(x, y, r * 1.1, r * 1.1, '#ffffff', 0.9);
};
P.drawTorrent = function (p, X, Y) {
  const c = this.ctx, th = p.th, L = p.d - p.tail, tip = 96, t = p.age, out = p.tail > 0, N = Math.max(8, Math.ceil((L + tip) / 12)), rgb = h => hex(h).join(','), hot = p.th.l;
  // نص السماكة على طول الطاقة: مدببة عند المقدمة (رأس لولبي) وتضيق عند الذيل بعد ما تطلع
  const A = u => { const tail = out ? clamp((u + L) / 150, 0.12, 1) : clamp((u + L) / 60, 0.45, 1), nose = u > 0 ? Math.sqrt(Math.max(0, 1 - u / tip)) : 1; return 46 * tail * nose; };
  this.gl(X - p.face * L * 0.45, Y, L * 1.25 + 260, 330, th.c, 0.75); this.gl(X, Y, 330, 330, th.c, 0.8);
  c.save(); c.translate(X, Y); c.scale(p.face, 1);
  const strand = (ph, front, w, col, al) => {              // خيط لولبي: النص القدامي أو الخلفي بس
    c.globalAlpha = al; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); let pen = false;
    for (let i = 0; i <= N * 1.5; i++) { const u = -L + (L + tip) * i / (N * 1.5), a = u * 0.026 - t * 27 + ph; if (Math.cos(a) > 0 === front) { const y = Math.sin(a) * A(u) * 1.18; pen ? c.lineTo(u, y) : c.moveTo(u, y); pen = true; } else pen = false; } c.stroke();
  };
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = 0; k < 3; k++) { strand(k * 2.094, false, 13, th.d, 0.8); strand(k * 2.094, false, 6, th.c, 0.8); }
  // جسم الطاقة بحواف تتموّج
  const body = (s, fill, al) => { c.globalAlpha = al; c.fillStyle = fill; c.beginPath(); for (let i = 0; i <= N; i++) { const u = -L + (L + tip) * i / N; c.lineTo(u, -A(u) * s * (1 + 0.16 * Math.sin(u * 0.05 + t * 38))); } for (let i = N; i >= 0; i--) { const u = -L + (L + tip) * i / N; c.lineTo(u, A(u) * s * (1 + 0.16 * Math.sin(u * 0.047 - t * 34 + 2))); } c.closePath(); c.fill(); };
  body(1, `rgb(${rgb(th.d)})`, 0.72); body(0.78, `rgb(${rgb(th.c)})`, 0.85); body(0.46, `rgb(${rgb(hot)})`, 0.95); body(0.2, '#ffffff', 0.95);
  // الحبوب تلف مع اللولب
  const im = SH.img('img/fx/08_pills.png'), pills = []; for (let i = 0; i < 11; i++) { const u = 26 - i * 57 - (i % 3) * 9; if (u < -L + 24) break; const a = u * 0.026 - t * 13 + i * 2.4; pills.push([u, Math.sin(a) * A(u) * 0.92, Math.cos(a), i]); }
  if (im.complete && im.naturalWidth) { c.globalAlpha = 1; c.imageSmoothingEnabled = false; pills.sort((a, b) => a[2] - b[2]).forEach(([u, y, z, i]) => { const s = (1.5 + z * 0.35) * (i % 6 === 5 ? 1.35 : 1); c.save(); c.translate(u, y); c.rotate(Math.sin(t * 9 + i * 1.7) * 0.7); c.drawImage(im, (i % 6) * 44, 0, 44, 32, -22 * s, -16 * s, 44 * s, 32 * s); c.restore(); }); }
  for (let k = 0; k < 3; k++) { strand(k * 2.094, true, 12, th.d, 0.9); strand(k * 2.094, true, 7, th.c, 1); strand(k * 2.094, true, 2.6, '#ffffff', 1); }
  // حلقات لولبية مايلة حوالين الراس
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const u = -18 - i * 46 + ((t * 260) % 46), r = 62 + i * 9; if (u < -L) continue; c.globalAlpha = 0.75 - i * 0.2; c.strokeStyle = hot; c.lineWidth = 5 - i; c.beginPath(); c.ellipse(u, 0, r * 0.26, r, 0, 0, 6.3); c.stroke(); }
  c.restore();
  this.drawVortex(X - p.face * L, Y, out ? 46 : 60, th, p.face);      // دوامة بنهايتها
  this.gl(X + p.face * 40, Y, 150, 110, '#ffffff', 0.85);
};

/* ---------- تقنية بوشافع: دوائر إلكترونية، بوابة ونبضة، حلقتين، وأعمدة طاقة ---------- */
const easeB = t => { const q = clamp(t, 0, 1) - 1; return 1 + 2.6 * q * q * q + 1.6 * q * q; };
/* حلقة مقطّعة تلف: rx/ry نص القطر، n عدد القطع، half: ‎1‎ النص القدامي، ‎-1‎ الخلفي، 0 كاملة */
function segRing(c, rx, ry, n, rot, w, th, half) {
  for (let i = 0; i < n; i++) {
    const a = rot + i / n * 6.283, b = a + 6.283 / n * 0.78, mid = (a + b) / 2; if (half && Math.sin(mid) > 0 !== half > 0) continue;
    [[w * 1.9, '#0b0a2e'], [w * 1.25, th.c], [w * 0.42, th.l]].forEach(([lw, col]) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a, b); c.stroke(); });
    if (i % 2 === 0) { const s = w * 1.25; c.fillStyle = '#ffffff'; c.fillRect(Math.cos(mid) * rx - s / 2, Math.sin(mid) * ry - s / 2, s, s); }
  }
}
/* مسار دائرة إلكترونية: خط مستقيم، انكسار 45 درجة، وعقدة مربعة بآخره */
function trace(c, a, r0, r1, bend, w, th, al) {
  const m = r0 + (r1 - r0) * 0.52, x1 = Math.cos(a) * m, y1 = Math.sin(a) * m, L = (r1 - r0) * 0.55, x2 = x1 + Math.cos(a + bend) * L, y2 = y1 + Math.sin(a + bend) * L;
  [[w * 2.3, '#0b0a2e', 0.6], [w * 1.25, th.c, 1], [w * 0.5, '#ffffff', 1]].forEach(([lw, col, q]) => { c.globalAlpha = al * q; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke(); });
  c.globalAlpha = al; const s = w * 2.4; c.fillStyle = th.c; c.fillRect(x2 - s / 2 - 2, y2 - s / 2 - 2, s + 4, s + 4); c.fillStyle = '#ffffff'; c.fillRect(x2 - s / 2 + 1, y2 - s / 2 + 1, s - 2, s - 2);
}
P.drawDigi = function (X, Y, k, sc, th, e) {
  const c = this.ctx, R = rng(e.seed * 131 + 7), ez = 1 - Math.pow(1 - k, 3), al = 1 - k * k * k, off = R() * 6.283;
  if (e.lv !== 2) this.gl(X, Y, 300 * sc, 300 * sc, th.c, 0.95 * (1 - k));       // ضربات الكومبو والسوبر عندها وهج الانفجار أصلاً
  c.save(); c.translate(X, Y); c.lineJoin = 'miter'; c.lineCap = 'square';
  for (let i = 0; i < 8; i++) trace(c, off + i / 8 * 6.283 + (R() - 0.5) * 0.3, (12 + ez * 46) * sc, (40 + (70 + R() * 74) * ez) * sc, R() < 0.5 ? 0.785 : -0.785, 3.7 * sc * (1 - k * 0.5), th, al);
  c.globalAlpha = al * (1 - k) * 0.9; const r = (24 + ez * 66) * sc;       // إطار مربع يلف ويكبر
  c.globalAlpha = al; [[7, '#0b0a2e'], [4, th.c], [1.6, '#ffffff']].forEach(([w, col]) => { c.globalAlpha = al * (1 - k); c.strokeStyle = col; c.lineWidth = w * (1 - k * 0.6); c.save(); c.rotate(off + k * 1.3); c.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); c.restore(); });
  for (let i = 0; i < 12; i++) { const a = R() * 6.283, d = (30 + R() * 130) * ez * sc, s = (5 + R() * 8) * sc * (1 - k * 0.6); c.fillStyle = i % 3 ? th.l : '#ffffff'; c.fillRect(Math.cos(a) * d - s / 2, Math.sin(a) * d - s / 2, s, s); }
  c.restore(); if (k < 0.25 && e.lv !== 2) this.gl(X, Y, 200 * sc, 200 * sc, '#ffffff', 0.95 * (1 - k / 0.25));
};
/* طرف الضربة العادية: مكان القبضة أو القدم في الخلية، والفريمات اللي تكون فيها ممدودة */
const TIPS = { punch: [114, -136, 6], low_punch: [106, -84, 8], kick: [130, -134, 8] };
P.limbTip = function (f, a) {
  let s, fr; if (f.state === 'attack' && a && a.kind === 'basic') { s = a.r.sheet; fr = a.frame; } else if (f.state === 'jump' && f.airAtk) { s = f.airAtk.kind === 'kick' ? 'kick' : 'punch'; fr = f.airAtk.frame; } else return null;
  const q = TIPS[s]; if (!q || fr < q[2] || fr > 11) return null; return { x: q[0] * S, y: q[1] * S, s, k: clamp((fr - q[2]) / (12 - q[2]), 0, 1) };
};
P.limbFx = function (f, q, X, Y, front) {
  const c = this.ctx, th = SH.themeOf(f.id), tv = SH.themeOf(f.id, true), al = 1 - q.k * 0.85, x = X + f.face * q.x, y = Y + q.y;
  if (front && SH.SPEC[f.id].candy) { this.gl(x, y, 140, 140, tv.c, 0.9 * al); c.save(); c.globalAlpha = al; this.star(x, y, 34 * al + 8, tv.c, q.k * 3, 5); this.star(x, y, 20 * al + 5, '#ffffff', q.k * 3, 5); for (let i = 0; i < 3; i++) { const z = 26 * al, a = q.k * 4 + i * 2.1; c.drawImage(candySpr(i * 7 + 2), x + Math.cos(a) * 44 - z / 2, y + Math.sin(a) * 40 - z / 2, z, z); } c.restore(); return; }
  if (front) { this.gl(x, y, 150, 150, th.c, 0.95 * al); this.gl(x, y, 66, 66, '#ffffff', 0.9 * al); c.save(); c.translate(x, y); c.scale(f.face, 1); c.lineCap = 'square'; for (let i = -1; i <= 1; i++) trace(c, i * 0.6, 14, 62 + q.k * 40, i <= 0 ? -0.785 : 0.785, 3.4 * al + 0.6, i ? tv : th, al); c.restore(); return; }
  c.save(); c.translate(X, Y); c.scale(f.face, 1); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  if (q.s === 'kick') {                                    // قوس من الأرض لين القدم
    const cx = 24 * S, cy = -92 * S, r = Math.hypot(q.x - cx, q.y - cy), a1 = Math.atan2(q.y - cy, q.x - cx), a0 = a1 + 1.75 * (1 - q.k * 0.75);
    [[54, tv.c, 0.4], [32, th.c, 0.65], [12, '#ffffff', 0.85]].forEach(([w, col, o]) => { for (let i = 0; i < 9; i++) { const u = i / 9, v = (i + 1.15) / 9; c.globalAlpha = o * al * (1 - u); c.strokeStyle = col; c.lineWidth = w * (1 - u * 0.75); c.beginPath(); c.arc(cx, cy, r, a1 + (a0 - a1) * u, a1 + (a0 - a1) * v); c.stroke(); } });
  } else {                                                 // خطوط سرعة ورا القبضة
    const L = 210 * (1 - q.k * 0.6); [[-17, 7, tv.c], [0, 15, th.c], [17, 7, tv.c], [0, 5, '#ffffff'], [-34, 4, th.l], [33, 4, th.l]].forEach(([dy, w, col], i) => { const len = L * (1 - Math.abs(dy) / 90), g = c.createLinearGradient(q.x, 0, q.x - len, 0), [r, gr, b] = hex(col); g.addColorStop(0, `rgba(${r},${gr},${b},${al})`); g.addColorStop(1, `rgba(${r},${gr},${b},0)`); c.fillStyle = g; c.fillRect(q.x - len, q.y + dy - w / 2, len, w); });
  }
  c.restore();
};
P.drawGate = function (g, cam, th, tv) {
  const c = this.ctx, X = g.x - cam, Y = C.FLOOR - g.h, f = g.face, t = this.t, open = easeB(g.t / 0.26) * (1 - clamp(g.shut / 0.13, 0, 1)); if (open <= 0.02) return;
  const R = 96 * open * (1 + (g.on ? 0.05 * Math.sin(t * 46) : 0));
  if (g.on) this.drawPulse(X, Y, g, th, tv);
  this.gl(X, Y, R * 3.7, R * 3.7, th.c, 1);
  c.save(); c.translate(X, Y); c.scale(f * 0.82, 1); c.lineJoin = 'miter';
  c.globalAlpha = 0.72; c.fillStyle = '#0a0b3a'; c.beginPath(); c.arc(0, 0, R * 0.92, 0, 6.3); c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 8; i++) trace(c, i * 0.7854 + 0.2, R * 0.2, R * 0.66, i % 2 ? 0.785 : -0.785, 3, i % 2 ? tv : th, 1);
  segRing(c, R, R, 14, t * 4.2, 9, th, 0); segRing(c, R * 0.74, R * 0.74, 10, -t * 6, 7, tv, 0);
  c.strokeStyle = th.l; c.lineWidth = 2.5; c.setLineDash([9, 11]); c.lineDashOffset = -t * 150; c.beginPath(); c.arc(0, 0, R * 1.2, 0, 6.3); c.stroke(); c.setLineDash([]);
  const s = R * 0.3, pin = R * 0.1; c.fillStyle = '#ffffff'; for (let i = -1; i <= 1; i++) { c.fillRect(-s - pin, i * s * 0.55 - 2, (s + pin) * 2, 4); c.fillRect(i * s * 0.55 - 2, -s - pin, 4, (s + pin) * 2); }
  c.fillStyle = '#0b0a2e'; c.fillRect(-s, -s, s * 2, s * 2); c.fillStyle = th.c; c.fillRect(-s * 0.82, -s * 0.82, s * 1.64, s * 1.64); c.fillStyle = '#c8f3ff'; c.fillRect(-s * 0.5, -s * 0.5, s, s);
  c.restore(); this.gl(X, Y, R * 1.3, R * 1.3, '#ffffff', g.on ? 0.95 : 0.55 + 0.3 * Math.sin(t * 30));
  if (g.on) { c.save(); c.lineJoin = 'miter'; const Q = rng(Math.floor(t * 24) * 31 + 5); for (let i = 0; i < 3; i++) { const q = Q() * 6.283; this.bolt2(zig(X + Math.cos(q) * R * 0.8, Y + Math.sin(q) * R, q, R * (0.5 + Q() * 0.6), Q), i % 2 ? tv : th, 2.8); } c.restore(); }
};
/* النبضة نفسها: طبقات بنفسجي وأزرق وأبيض، خيطين يلتفّون حولها، وشظايا بيانات وأرقام */
P.drawPulse = function (X, Y, g, th, tv) {
  const c = this.ctx, f = g.face, L = g.len, t = this.t, H = X + f * L; if (L < 6) return;
  this.gl((X + H) / 2, Y, L * 1.2 + 120, 210, tv.c, 1);
  const strand = (ph, front, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let pen = false; for (let d = 0; d <= L; d += 14) { const a = d * 0.033 - t * 25 + ph; if (Math.cos(a) > 0 === front) { const x = X + f * d, y = Y + Math.sin(a) * 52; pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } else pen = false; } c.stroke(); };
  c.save(); c.lineCap = 'round';
  [0, 3.1416].forEach((ph, i) => { strand(ph, false, '#1b1160', 11); strand(ph, false, (i ? tv : th).c, 5); });
  [[40, '#1b1160'], [32, tv.c], [23, th.c], [14, '#7fe0ff'], [6, '#ffffff']].forEach(([h, col], k) => { c.fillStyle = col; c.beginPath(); for (let d = 0; d < L; d += 12) { const hh = Math.round((h + Math.sin(d * 0.09 - t * 44 + k) * (k < 3 ? 5 : 2.5)) / 4) * 4, y = Y + Math.round(Math.sin(d * 0.022 - t * 24) * 7 / 4) * 4; c.rect(X + f * d - (f < 0 ? 12 : 0), y - hh, 12, hh * 2); } c.fill(); });
  [0, 3.1416].forEach((ph, i) => { strand(ph, true, '#1b1160', 11); strand(ph, true, (i ? tv : th).c, 6); strand(ph, true, '#ffffff', 2); });
  const Q = rng(77); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 24px monospace';
  for (let i = 0; i < Math.ceil(L / 48); i++) {               // شظايا وأرقام تمشي مع النبضة
    const d = (Q() * L + t * (900 + Q() * 700)) % L, y = Y + (Q() < 0.5 ? -1 : 1) * (50 + Q() * 44), x = X + f * d, s = 6 + Q() * 9;
    if (i % 3 === 0) { c.lineWidth = 6; c.strokeStyle = '#1b1160'; c.fillStyle = '#d9f4ff'; const n = Q() < 0.5 ? '0' : '1'; c.strokeText(n, x, y); c.fillText(n, x, y); }
    else { c.fillStyle = i % 2 ? tv.c : th.c; c.beginPath(); c.moveTo(x + f * s * 1.7, y); c.lineTo(x, y - s); c.lineTo(x - f * s * 2.6, y); c.lineTo(x, y + s); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(x - s * 0.35, y - s * 0.35, s * 0.7, s * 0.7); }
  }
  // راس النبضة: معيّن يلمع
  const q = 58 + Math.sin(t * 50) * 7; [[1, '#1b1160'], [0.8, tv.c], [0.58, th.c], [0.34, '#ffffff']].forEach(([m, col]) => { c.fillStyle = col; c.beginPath(); c.moveTo(H + f * q * 1.25 * m, Y); c.lineTo(H, Y - q * m); c.lineTo(H - f * q * 1.1 * m, Y); c.lineTo(H, Y + q * m); c.closePath(); c.fill(); });
  c.restore(); this.gl(H, Y, 200, 200, '#ffffff', 0.9);
};
P.drawRings = function (X, Y, r, th, tv, front) {
  const c = this.ctx, k = clamp(r.k, 0, 1), t = this.t; if (k <= 0.02) return;
  if (!front) {
    this.gl(X, Y + 8, 380 * k, 130 * k, th.c, 1);
    const h = C.FLOOR - Y; if (h > 14) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, Y, 0, C.FLOOR + 8), [q, w, b] = hex(tv.c); g.addColorStop(0, `rgba(${q},${w},${b},${0.7 * k})`); g.addColorStop(1, `rgba(${q},${w},${b},0.06)`); c.fillStyle = g; c.beginPath(); c.moveTo(X - 88 * k, Y + 8); c.lineTo(X + 88 * k, Y + 8); c.lineTo(X + 132 * k, C.FLOOR + 8); c.lineTo(X - 132 * k, C.FLOOR + 8); c.closePath(); c.fill(); c.restore(); }
    c.save(); c.globalAlpha = 0.6 * k; c.fillStyle = '#0a0b3a'; c.beginPath(); c.ellipse(X, Y + 6, 120 * k, 30 * k, 0, 0, 6.3); c.fill(); c.restore();
  }
  c.save(); c.globalAlpha = k; c.translate(X, Y + 4); segRing(c, 138 * k, 34 * k, 16, t * 3.6, 7.5, th, front ? 1 : -1); c.translate(0, 9); segRing(c, 104 * k, 25 * k, 12, -t * 5, 6.5, tv, front ? 1 : -1); c.restore();
};
P.drawPillar = function (e, X, th, tv) {
  const c = this.ctx, t = this.t, y0 = C.FLOOR + 8, big = e.last ? 1.32 : 1, rx = 92 * big, ry = 23 * big, warn = e.st === 'warn', k = warn ? clamp(e.t / 0.16, 0, 1) : 1 - clamp((e.t - (e.last ? 0.5 : 0.36)) / 0.25, 0, 1); if (k <= 0) return;
  // شبكة رقمية على الأرض
  if (warn) this.gl(X, y0, rx * 2.8 * k, 110 * k, tv.c, 0.6 + 0.3 * Math.sin(t * 34));
  c.save(); c.translate(X, y0); c.globalAlpha = 0.75 * k; c.fillStyle = '#0a0b3a'; c.beginPath(); c.ellipse(0, 0, rx * k, ry * k, 0, 0, 6.3); c.fill();
  c.save(); c.clip(); c.globalAlpha = k; c.strokeStyle = th.c; c.lineWidth = 2; c.beginPath(); for (let i = -6; i <= 6; i++) { c.moveTo(i * 13 * big, -ry); c.lineTo(i * 22 * big, ry); if (Math.abs(i) < 4) { c.moveTo(-rx, i * 7); c.lineTo(rx, i * 7); } } c.stroke(); c.restore();
  c.globalAlpha = k; segRing(c, rx * k, ry * k, 14, (e.last ? -1 : 1) * t * 4.5, 6.5, e.last ? tv : th, 0); segRing(c, rx * 0.62 * k, ry * 0.62 * k, 10, (e.last ? 1 : -1) * t * 6, 4.5, e.last ? th : tv, 0); c.restore();
  if (warn) {                                              // خط تحذير يرتفع قبل العمود
    const u = clamp(e.t / e.wait, 0, 1), h = 60 + 420 * u * u; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.4 * u; c.fillStyle = tv.c; c.fillRect(X - 5 - 12 * u, y0 - h, 10 + 24 * u, h); c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.fillRect(X - 2, y0 - h, 4, h); c.restore(); return;
  }
  const gr = 1 - Math.pow(1 - clamp(e.t / 0.09, 0, 1), 2), H = 60 + (e.last ? 900 : 560) * gr, W = (e.last ? 88 : 62) * (0.25 + 0.75 * k) * (1 + 0.06 * Math.sin(t * 52 + e.seed));
  const vis = Math.min(H, y0 + 40); this.gl(X, y0 - vis * 0.45, W * 5, vis * 1.35, tv.c, k);
  c.save(); c.translate(X, y0); c.globalAlpha = Math.min(1, k * 1.6);
  // طبقات العمود: تتموّج أطرافها وتضيق لفوق مثل اللهب
  const wd = u => (u < 0.62 ? 1 : Math.pow(Math.max(0, 1 - (u - 0.62) / 0.38), 0.7)) * (1 + 0.55 * Math.pow(Math.max(0, 1 - u * 9), 2)), al = Math.min(1, k * 1.6);
  [[1.12, tv.d, 0.5], [0.9, tv.c, 0.9], [0.64, th.c, 1], [0.4, '#7fe0ff', 1], [0.2, '#ffffff', 1]].forEach(([m, col, o], j) => {
    c.globalAlpha = al * o; c.fillStyle = col; const tip = H * (1 - j * 0.045), N = 24, jag = (i, s) => (Math.sin(i * 2.1 - t * 42 + j * 1.3 + s) + Math.sin(i * 0.8 - t * 27 + s * 2)) * (4.6 - j * 0.8); c.beginPath();
    for (let i = 0; i <= N; i++) c.lineTo(-W * m * wd(i / N) + jag(i, 0) * (i < N ? 1 : 0), -tip * i / N); for (let i = N; i >= 0; i--) c.lineTo(W * m * wd(i / N) + jag(i, 2) * (i < N ? 1 : 0), -tip * i / N); c.closePath(); c.fill();
  });
  c.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const y = ((i * 97 + t * 900) % Math.max(1, H * 0.6)); c.globalAlpha = 0.75 * k; c.fillRect(-W * 1.08, -y, W * 2.16, 3); }      // خطوط مسح تصعد
  const Q = rng(e.seed * 91); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 26px monospace'; c.globalAlpha = k;
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = s * (W * 1.15 + Q() * 46), y = -((Q() * H + t * (500 + Q() * 500)) % Math.max(1, H)), z = 7 + Q() * 9; if (i % 4 === 0) { const n = Q() < 0.5 ? '0' : '1'; c.lineWidth = 6; c.strokeStyle = '#1b1160'; c.strokeText(n, x, y); c.fillText(n, x, y); } else { c.fillStyle = i % 3 ? th.c : tv.l; c.fillRect(x - z / 2, y - z / 2, z, z); c.fillStyle = '#ffffff'; } }
  c.restore();
  c.save(); c.lineJoin = 'miter'; const B = rng(Math.floor(t * 24) * 17 + e.seed); for (let i = 0; i < (e.last ? 5 : 3); i++) { const s = B() < 0.5 ? -1 : 1; this.bolt2(zig(X + s * W * 0.7, y0 - B() * H * 0.8, -1.57 + s * (0.3 + B() * 0.9), 90 + B() * 130, B), i % 2 ? th : tv, 5 * k); } c.restore();
  this.gl(X, y0 - 16, W * 3.6, 130, '#ffffff', 0.9 * k);
};

/* ---------- القوتي: العربة والإبرة والأقلام، كوكب الحلاوة، والألعاب النارية ---------- */
const CANDY = ['#ff5fb0', '#ffd23f', '#5fd8ff', '#8dff7a', '#ff7a5f', '#c08bff'], FWC = [['#ff4fae', '#ffd1ea'], ['#ffd23f', '#fff6c8'], ['#4fd8ff', '#dcf8ff'], ['#7dff6a', '#e6ffdf'], ['#ff6a3d', '#ffe0b0'], ['#b777ff', '#efdcff'], ['#ffffff', '#ffe98a']];
/* قطع الحلاوة تنرسم مرة وحدة لكل نوع ولون: مصاص، بونبون مغلف، نجمة، كرة */
const candySprs = [];
function candySpr(n) {
  n = n % 24; if (candySprs[n]) return candySprs[n]; const c = mkCv(48, 48), x = c.getContext('2d'), col = CANDY[n % 6], kind = n >> 2 & 3, ink = '#3a0a2a'; x.translate(24, 24); x.lineJoin = 'round'; x.lineWidth = 3; x.strokeStyle = ink;
  const disc = (r, y) => { x.beginPath(); x.arc(0, y, r, 0, 6.3); x.fillStyle = col; x.fill(); x.stroke(); };
  if (kind === 0) { x.fillStyle = '#ffffff'; x.fillRect(-2, 4, 4, 18); x.strokeRect(-2, 4, 4, 18); disc(12, -6); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i * 0.5, r = 1 + i * 0.42; x.lineTo(Math.cos(a) * r, -6 + Math.sin(a) * r); } x.stroke(); }
  else if (kind === 1) { x.fillStyle = col; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(s * 9, 0); x.lineTo(s * 21, -9); x.lineTo(s * 18, 0); x.lineTo(s * 21, 9); x.closePath(); x.fill(); x.stroke(); }); disc(11, 0); x.strokeStyle = '#ffffff'; x.lineWidth = 3; [-4, 3].forEach(d => { x.beginPath(); x.moveTo(d - 2, -7); x.quadraticCurveTo(d + 4, 0, d - 2, 7); x.stroke(); }); }
  else if (kind === 2) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 18, a = i * 0.6283 - 1.57; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }
  else { disc(12, 0); }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(-7, kind === 0 ? -13 : -7, 5, 4); return candySprs[n] = c;
}
/* قطع الكوكب: معيّنات على اتجاه حبّات الحلاوة في الرسمة الأصلية */
let shards = null;
function planetParts() {
  if (shards) return shards; const im = SH.img('img/fx/33_planet.png'); if (!im.complete || !im.naturalWidth) return null;
  const D = im.naturalWidth, N = 5, w = D * 1.02 / N, out = [], R = rng(331), cs = Math.SQRT1_2, B = Math.ceil(w * 1.5);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const px = (i - j) * w * cs, py = (i + j) * w * cs, d = Math.hypot(px, py); if (d > D * 0.5 + w * 0.6) continue;
    const c = mkCv(B, B), x = c.getContext('2d'); x.translate(B / 2, B / 2); x.beginPath(); const h = w * cs + 1; x.moveTo(0, -h); x.lineTo(h, 0); x.lineTo(0, h); x.lineTo(-h, 0); x.closePath(); x.clip(); x.drawImage(im, -D / 2 - px, -D / 2 - py);
    out.push({ c, px: px / D, py: py / D, b: B / D, at: clamp(d / (D * 0.62), 0, 1) * 0.72 + R() * 0.14, a: R() * 6.283, d: 0.9 + R() * 0.7, s: (R() - 0.5) * 9 });
  }
  return shards = out;
}
/* الكوكب وهو يتجمع (k من 0 إلى 1) */
P.drawPlanetForm = function (p, X, Y, th) {
  const c = this.ctx, L = planetParts(), r = p.r, D = r * 2, t = this.t, pu = 1 + 0.05 * Math.sin(t * 24); if (!L) return;
  this.gl(X, Y, (260 + 420 * p.k) * pu, (260 + 420 * p.k) * pu, th.c, 0.55 + 0.4 * p.k); this.gl(X, Y, (120 + 170 * p.k) * pu, (120 + 170 * p.k) * pu, '#ffffff', 0.55 * (1 - p.k * 0.5));
  c.save(); c.translate(X, Y); c.lineCap = 'round';
  for (let i = 0; i < 2; i++) { c.strokeStyle = i ? '#fff3a6' : th.l; c.globalAlpha = 0.75; c.lineWidth = 5 - i * 2; c.save(); c.rotate(t * (i ? -2.4 : 1.7)); c.scale(1, 0.34 + i * 0.12); c.setLineDash([26, 20]); c.beginPath(); c.arc(0, 0, r * (1.42 + i * 0.12), 0, 6.3); c.stroke(); c.restore(); }      // حلقتين مدار
  c.setLineDash([]); c.globalAlpha = 1; c.imageSmoothingEnabled = true; const sh = p.k >= 1 ? Math.sin(t * 46) * 2 : 0; c.translate(sh, 0); c.rotate(p.t * 0.5);
  if (p.k >= 1) c.drawImage(SH.img('img/fx/33_planet.png'), -r, -r, D, D);
  else L.forEach(q => {
    const u = clamp((p.k * 1.02 - q.at) / 0.14, 0, 1); if (u <= 0) return; const e = 1 - Math.pow(1 - u, 3), far = (1 - e) * r * 1.5 * q.d, z = q.b * D * (0.35 + 0.65 * e) * (1 + 0.25 * Math.sin(u * 3.14));
    c.save(); c.globalAlpha = Math.min(1, u * 3); c.translate(q.px * D + Math.cos(q.a) * far, q.py * D + Math.sin(q.a) * far); c.rotate((1 - e) * q.s); c.drawImage(q.c, -z / 2, -z / 2, z, z); c.restore();
  });
  c.restore();
  for (let i = 0; i < 7; i++) { const a = t * 2.1 + i * 0.898, z = (i % 2 ? 24 : 30) * Math.min(1, p.k * 4), R2 = r * (1.36 + 0.1 * Math.sin(t * 3 + i)); if (z < 2) continue; c.save(); c.translate(X + Math.cos(a) * R2, Y + Math.sin(a) * R2 * 0.92); c.rotate(a + t * 3); c.drawImage(candySpr(i * 5 + 3), -z / 2, -z / 2, z, z); c.restore(); }      // حلاوة تدور حوله
};
/* الكوكب طاير أو يلف على الخصم */
P.drawPlanetFly = function (e, X, Y, th) {
  const c = this.ctx, r = e.r, t = this.t, fly = e.st === 'fly', pu = 1 + 0.06 * Math.sin(t * 40), im = SH.img('img/fx/33_planet.png'); if (!im.complete || !im.naturalWidth) return;
  this.gl(X, Y, r * 5 * pu, r * 5 * pu, th.c, 0.9);
  if (fly) {                                               // ذيل: طبقات وردي وأصفر وأبيض
    const dx = e.x - e.x0, dy = e.y - e.y0, L = Math.min(Math.hypot(dx, dy), 330), a = Math.atan2(dy, -dx); if (L > 20) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X, Y); c.rotate(a); [[1, th.c, 0.55, 1], [0.7, '#ffd23f', 0.5, 0.82], [0.4, '#ffffff', 0.6, 0.6]].forEach(([w, col, al, l]) => { const g = c.createLinearGradient(0, 0, L * l + r, 0), [q, s, b] = hex(col); g.addColorStop(0, `rgba(${q},${s},${b},${al})`); g.addColorStop(1, `rgba(${q},${s},${b},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, -r * w); c.quadraticCurveTo(L * l * 0.6, -r * w * 0.8, L * l + r, 0); c.quadraticCurveTo(L * l * 0.6, r * w * 0.8, 0, r * w); c.closePath(); c.fill(); }); c.restore(); }
  }
  const sq = fly ? 1 : 1 + 0.05 * Math.sin(t * 60), z = fly ? 1 : 1 + clamp((e.t - 0.24) / 0.16, 0, 1) * 0.16;
  c.save(); c.translate(X, Y); c.scale(sq * z, z / sq); c.rotate(e.rot); c.imageSmoothingEnabled = true; c.drawImage(im, -r, -r, r * 2, r * 2); c.restore();
  if (!fly) { this.gl(X, Y, r * 2.6, r * 2.6, '#ffffff', clamp((e.t - 0.18) / 0.22, 0, 1) * 0.95); c.save(); c.strokeStyle = th.l; c.lineWidth = 6; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.8; c.beginPath(); const a = e.rot * 1.3 + i * 2.09; c.arc(X, Y, r * (1.1 + i * 0.07), a, a + 1.1); c.stroke(); } c.restore(); }
};
/* العربة: تنط من الأرض وترتج، وترجع تختفي */
P.drawCart = function (q, X, th) {
  const im = SH.img('img/fx/33_cart.png'); if (!im.complete || !im.naturalWidth) return; const c = this.ctx, k = easeB(q.k) * (1 - q.out), y0 = C.FLOOR + 6; if (k < 0.03) return;
  const H = 246, W = H * im.naturalWidth / im.naturalHeight, up = Math.sin(clamp(q.k, 0, 1) * 3.14) * 34 + q.kick * 8, wob = Math.sin(this.t * 38) * (0.05 * q.kick + (q.k < 1 ? 0.05 : 0));
  this.gl(X, y0 - H * 0.5, W * 2.6, H * 1.7, th.c, 0.5 * (1 - q.out));
  c.save(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, C.FLOOR + 6, W * 0.5 * k, 11 * k, 0, 0, 6.3); c.fill(); c.translate(X - q.face * q.kick * 9, y0 - up); c.rotate(wob); c.scale(q.face * k * (1 - 0.06 * q.kick), k * (1 + 0.07 * q.kick)); c.imageSmoothingEnabled = true; c.drawImage(im, -W / 2, -H, W, H); c.restore();
};
P.drawSyringe = function (x, y, w, face, rot, a) { const im = SH.img('img/fx/33_syringe.png'); if (!im.complete || !im.naturalWidth) return; const c = this.ctx, h = w * im.naturalHeight / im.naturalWidth; c.save(); c.globalAlpha = a == null ? 1 : a; c.translate(x, y); c.scale(face, 1); c.rotate(rot || 0); c.imageSmoothingEnabled = true; c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); };
/* ثلاثة أقلام ملونة مع بعض */
const PENS = [['#ff4b4b', '#ffd23f', '#3fa9ff'], ['#7ddc4a', '#c36bff', '#ff8a2e']];
P.drawPencils = function (x, y, face, seed, t) {
  const c = this.ctx, cols = PENS[seed % 2]; c.save(); c.translate(x, y); c.scale(face, 1); c.lineJoin = 'round';
  cols.forEach((col, i) => { c.save(); c.translate(i === 1 ? 20 : -8, (i - 1) * 21 + Math.sin(t * 30 + i * 2) * 3); c.rotate((i - 1) * 0.07); const L = 78, h = 7; c.lineWidth = 4; c.strokeStyle = '#23121c'; c.beginPath(); c.moveTo(-L / 2, -h); c.lineTo(L * 0.24, -h); c.lineTo(L / 2, 0); c.lineTo(L * 0.24, h); c.lineTo(-L / 2, h); c.closePath(); c.stroke(); c.fillStyle = '#f3cf9e'; c.fill(); c.fillStyle = col; c.fillRect(-L / 2 + 9, -h, L * 0.74 - 9, h * 2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-L / 2 + 9, -h + 2, L * 0.74 - 9, 3); c.fillStyle = '#ff9dc0'; c.fillRect(-L / 2, -h, 9, h * 2); c.fillStyle = col; c.beginPath(); c.moveTo(L / 2, 0); c.lineTo(L * 0.39, -3); c.lineTo(L * 0.39, 3); c.closePath(); c.fill(); c.restore(); });
  c.restore();
};
/* فرقعة الحلاوة: نجمة بيضا، حلقة نقط، وخطوط وردي وأصفر */
P.drawBonpop = function (X, Y, k, sc, th, e) {
  const c = this.ctx, R = rng(e.seed * 91 + 3), ez = 1 - Math.pow(1 - k, 3), off = R() * 6.283; this.gl(X, Y, 290 * sc, 290 * sc, th.c, 0.9 * (1 - k));
  c.save(); c.globalAlpha = 1 - k * k; this.star(X, Y, 74 * sc * (0.45 + ez * 0.6), th.c, off + k, 8); this.star(X, Y, 50 * sc * (0.45 + ez * 0.6), '#fff3a6', -off - k, 8); this.star(X, Y, 28 * sc * (1.1 - k * 0.5), '#ffffff', k, 6);
  for (let i = 0; i < 12; i++) { const a = off + i * 0.5236, r = (34 + 86 * ez) * sc, s = (i % 2 ? 9 : 6) * sc * (1 - k * 0.6); c.fillStyle = CANDY[i % 6]; c.beginPath(); c.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r, s, 0, 6.3); c.fill(); } c.restore();
};
/* انفجار الألعاب النارية (f: 0 كرة، 1 حلقتين، 2 نجمة، 3 قلب) */
P.drawFw = function (X, Y, k, e) {
  const c = this.ctx, [col, lt] = FWC[e.c], [c2, l2] = FWC[(e.c + 3) % 7], R = rng(e.seed * 53 + 1), n = 30, S1 = 205 * e.sc, ez = p => 1 - Math.pow(1 - p, 3.2), k0 = Math.max(0, k - 0.1 * (1 - k * 0.4)), fall = q => 52 * q * q, al = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
  if (k < 0.3) { this.gl(X, Y, 480 * e.sc, 480 * e.sc, col, 0.8 * (1 - k / 0.3)); this.gl(X, Y, 170 * e.sc, 170 * e.sc, '#ffffff', 0.9 * (1 - k / 0.3)); } else this.gl(X, Y, 560 * e.sc, 560 * e.sc, col, 0.42 * al);
  c.save(); c.lineCap = 'round';
  const draw = (a, r, C1, L1, w) => { const d0 = r * ez(k0), d1 = r * ez(k), x0 = X + Math.cos(a) * d0, y0 = Y + Math.sin(a) * d0 + fall(k0), x1 = X + Math.cos(a) * d1, y1 = Y + Math.sin(a) * d1 + fall(k); c.globalAlpha = al * 0.9; c.strokeStyle = C1; c.lineWidth = w * (1 - k * 0.5); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.globalAlpha = al; c.fillStyle = k > 0.5 && R() < 0.5 ? '#ffffff' : L1; const s = w * 1.15 * (1 - k * 0.45); c.fillRect(x1 - s / 2, y1 - s / 2, s, s); };
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + R() * 0.06; let r = S1;
    if (e.f === 2) r = S1 * (0.55 + 0.55 * Math.pow(Math.abs(Math.cos(a * 2.5 + 0.7854)), 2)); else if (e.f === 3) { const u = i / n * 6.283, hx = 16 * Math.pow(Math.sin(u), 3), hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)); draw(Math.atan2(hy, hx), Math.hypot(hx, hy) / 17 * S1, col, lt, 13); continue; } else r *= 0.86 + R() * 0.24;
    draw(a, r, col, lt, 11);
  }
  if (e.f !== 3) for (let i = 0; i < 16; i++) draw(i / 16 * 6.283 + 0.2, S1 * (e.f === 1 ? 0.52 : 0.4 + R() * 0.16), c2, l2, 9);
  c.restore();
};

/* ---------- لقطة الوجه قبل السوبر ----------
   (مكان منتصف الرأس، أعلاه، وأسفل الذقن أو اللحية) في صورة img/portrait/<id>_vs.webp بعرض 640 */
const HEAD = { '01': [98, 10, 72], '02': [100, 10, 80], '03': [96, 10, 68], '04': [96, 10, 88], '05': [100, 10, 68], '06': [98, 10, 80], '07': [97, 10, 72], '08': [99, 10, 68], '09': [100, 9, 68], '10': [98, 10, 64], '11': [101, 10, 68], '12': [100, 10, 66], '13': [93, 10, 76], '14': [97, 10, 90], '15': [100, 10, 64], '16': [103, 10, 58],
  '17': [99, 4, 72], '18': [105, 5, 75], '19': [99, 14, 110], '20': [99, 14, 108], '21': [100, 14, 108], '22': [98, 14, 108], '23': [100, 14, 118], '24': [96, 14, 122], '25': [99, 12, 82], '26': [99, 12, 82], '27': [99, 12, 82], '28': [100, 12, 82], '29': [100, 12, 84], '30': [96, 14, 90], '31': [100, 12, 108], '32': [96, 11, 108], '33': [91, 13, 108], '34': [98, 12, 92] };
/* الوجه مع حدوده البيضا وظله، والكتابة: ينرسمون مرة وحدة ويتخزنون (رسمهم كل لحظة ثقيل على الجوال) */
const busts = {}, texts = {}, BPAD = 60, TW = 760, TH2 = 460;
function silOf(col, im) { const c = mkCv(im.naturalWidth, im.naturalHeight), x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }
function bustOf(id, slot, th) {
  const key = id + slot; if (busts[key]) return busts[key]; const im = SH.img('img/portrait/' + id + '_vs.webp'); if (!im.complete || !im.naturalWidth) return null;
  const hd = HEAD[id] || [100, 12, 90], U = im.naturalWidth / 200, sc = 408 / ((hd[2] - hd[1]) * U), w = im.naturalWidth * sc, h = Math.min(im.naturalHeight * sc, 640), sh = h / sc, dir = slot ? -1 : 1;
  const c = mkCv(Math.ceil(w + BPAD * 2), Math.ceil(h + BPAD)), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; const W = silOf('#ffffff', im), put = (i, dx, dy) => x.drawImage(i, 0, 0, im.naturalWidth, sh, BPAD + dx, BPAD + dy, w, h);
  x.globalAlpha = 0.55; put(silOf(th.c, im), -dir * 34, 6); x.globalAlpha = 1; for (let q = 0; q < 8; q++) put(W, Math.cos(q * 0.7854) * 5, Math.sin(q * 0.7854) * 5); put(im, 0, 0);
  return busts[key] = { c, ax: BPAD + hd[0] * U * sc, ay: BPAD + hd[1] * U * sc };
}
function textOf(name, th) {
  const key = name + th.c; if (texts[key]) return texts[key]; const c = mkCv(TW, TH2), ctx = c.getContext('2d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl'; ctx.lineJoin = 'round';
  let px = 104, lines = wrap(ctx, name, px, 580); const wide = () => { ctx.font = '1000 ' + px + 'px Cairo, sans-serif'; return Math.max(...lines.map(l => ctx.measureText(l).width)); }; if (lines.length > 1) px = 88; while (px > 34 && wide() > 580) px -= 4;
  const lh = px * 1.08; ctx.font = '1000 ' + px + 'px Cairo, sans-serif'; ctx.translate(TW / 2, TH2 / 2 - (lines.length - 1) * lh / 2);
  lines.forEach((l, i) => { const y = i * lh; ctx.strokeStyle = '#000'; ctx.lineWidth = 24; ctx.strokeText(l, 5, y + 7); ctx.strokeStyle = th.c; ctx.lineWidth = 11; ctx.strokeText(l, 0, y); ctx.strokeStyle = '#1a0a05'; ctx.lineWidth = 4; ctx.strokeText(l, 0, y); const g = ctx.createLinearGradient(0, y - px * 0.5, 0, y + px * 0.5); g.addColorStop(0.2, '#ffffff'); g.addColorStop(0.8, '#ffe03a'); ctx.fillStyle = g; ctx.fillText(l, 0, y); });
  return texts[key] = c;
}
SH.warmCut = (id, slot) => { const th = SH.themeOf(id, true), sp = SH.SPEC[id]; return Promise.all([SH.img('img/portrait/' + id + '_vs.webp').ready, document.fonts ? document.fonts.load('1000 60px Cairo', 'سوبر') : 0]).then(() => { bustOf(id, slot, th); textOf(sp.super.name, th); if (sp.last) textOf(sp.last.name, th); }).catch(() => {}); };
const back = t => { const q = clamp(t, 0, 1) - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
function wrap(ctx, txt, px, max) {                       // سطر واحد إذا يكفي، وإلا سطرين
  ctx.font = '1000 ' + px + 'px Cairo, sans-serif'; if (ctx.measureText(txt).width <= max || !txt.includes(' ')) return [txt];
  const w = txt.split(' '); let best = null; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), v = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || v < best.v) best = { v, l: [a, b] }; } return best.l;
}
P.drawCut = function (cut) {
  const ctx = this.ctx, W = C.W, H = C.H, D = C.CUT, t = cut.t, th = SH.themeOf(cut.id, true), left = cut.slot === 0, dir = left ? 1 : -1, ch = SH.byId[cut.id];
  const inn = clamp(t / 0.14, 0, 1), out = clamp((t - (D - 0.2)) / 0.2, 0, 1), k = inn * (1 - out), fx = left ? 370 : W - 370, fy = 320, R = rng(Math.floor(t * 20) * 53 + 9);
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,14,' + 0.8 * k + ')'; ctx.fillRect(0, 0, W, H);
  // خطوط سرعة تتجمع على الوجه
  ctx.fillStyle = th.c; ctx.globalAlpha = 0.6 * k; ctx.beginPath();
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * 0.12, w = 0.006 + R() * 0.022, r0 = 330 + R() * 170; ctx.moveTo(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0); ctx.lineTo(fx + Math.cos(a - w) * 1500, fy + Math.sin(a - w) * 1500); ctx.lineTo(fx + Math.cos(a + w) * 1500, fy + Math.sin(a + w) * 1500); ctx.closePath(); } ctx.fill(); ctx.globalAlpha = 1;
  // الشريط المائل: ينفتح بسرعة ويتسكر على خط
  const cy = 356, hh = 218 * back(t / 0.2) * (1 - out * out), sk = 34 * dir;
  const band = (h, pad) => { ctx.beginPath(); ctx.moveTo(-20, cy - h + sk - pad); ctx.lineTo(W + 20, cy - h - sk - pad); ctx.lineTo(W + 20, cy + h - sk + pad); ctx.lineTo(-20, cy + h + sk + pad); ctx.closePath(); };
  if (hh > 1) {
    band(hh, 15); ctx.fillStyle = '#ffd62e'; ctx.fill(); band(hh, 7); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.save(); band(hh, 0); ctx.clip();
    const g = ctx.createLinearGradient(left ? 0 : W, 0, left ? W : 0, 0); g.addColorStop(0, th.d); g.addColorStop(0.3, th.c); g.addColorStop(0.62, th.d); g.addColorStop(1, '#07060f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const Q = rng(31); for (let i = 0; i < 44; i++) { const y = cy - 240 + Q() * 480, sp = 1500 + Q() * 2300, len = 160 + Q() * 420, x0 = ((Q() * 2200 + t * sp) % 2200) - 460, x = left ? x0 : W - x0 - len, hgt = 2 + Q() * 9; ctx.globalAlpha = 0.16 + Q() * 0.34; ctx.fillStyle = i % 3 ? th.l : '#ffffff'; ctx.save(); ctx.translate(0, (0.5 - x / W) * 2 * sk); ctx.fillRect(x, y, len, hgt); ctx.restore(); }
    ctx.globalAlpha = 1; ctx.restore();
    this.gl(fx, fy + 20, 860, 760, th.c, 0.75 * k); this.gl(fx, fy + 20, 520, 520, '#ffffff', 0.3 * k);
  }
  // الوجه: يدخل بقوة من جهته، يقرّب ببطء، ويطلع راسه فوق الشريط
  const bu = bustOf(cut.id, cut.slot, th);
  if (bu && hh > 1) {
    const sc = 1 + 0.07 * clamp((t - 0.15) / D, 0, 1), sx = -dir * 900 * (1 - back(t / 0.2)) + dir * (t * 16 + out * out * 1500);
    ctx.save(); ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(W + 20, -20); ctx.lineTo(W + 20, cy + hh - sk); ctx.lineTo(-20, cy + hh + sk); ctx.closePath(); ctx.clip();
    ctx.translate(fx + sx, 78); ctx.scale(sc, sc); ctx.imageSmoothingEnabled = true; ctx.drawImage(bu.c, -bu.ax, -bu.ay); ctx.restore();
  }
  // الكتابة
  const tx = left ? W - 352 : 352, tilt = -Math.atan2(2 * sk, W + 40); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl'; ctx.lineJoin = 'round';
  const slam = (t0, y, fn) => { const q = clamp((t - t0) / 0.12, 0, 1); if (q <= 0 || out >= 1) return; const z = 1 + (1 - q) * 1.7; ctx.save(); ctx.globalAlpha = q * (1 - out); ctx.translate(tx - dir * out * 500, y); ctx.rotate(tilt); ctx.scale(z, z); fn(); ctx.restore(); };
  slam(0.16, 228, () => { ctx.fillStyle = '#111'; ctx.fillRect(-172, -35, 352, 76); ctx.fillStyle = '#ffd62e'; ctx.fillRect(-180, -42, 352, 76); ctx.font = '1000 50px Cairo, sans-serif'; ctx.fillStyle = '#111'; ctx.fillText('سوبر كومبو', -4, -2); });
  slam(0.3, 372, () => { ctx.imageSmoothingEnabled = true; ctx.drawImage(textOf(cut.name, th), -TW / 2, -TH2 / 2); });
  slam(0.44, 508, () => { ctx.font = '900 38px Cairo, sans-serif'; ctx.strokeStyle = '#000'; ctx.lineWidth = 10; ctx.strokeText(ch.ar, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(ch.ar, 0, 0); });
  // وميض البداية، ولحظة نزول الاسم، والنهاية
  const fl = Math.max(clamp(1 - t / 0.1, 0, 1) * 0.9, t > 0.4 ? clamp(1 - (t - 0.4) / 0.12, 0, 1) * 0.32 : 0, out * out * 0.85); if (fl > 0) { ctx.globalAlpha = fl; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
};
})(window.SH);
