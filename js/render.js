/* المعهد فايتر (ALMAHAD FIGHTER) — الرسم: الساحة، المقاتلين (شبكة 4×4 لكل تحريكة)، المقذوفات، والمؤثرات بالبيكسل. */
(function (SH) {
'use strict';
const C = SH.C, S = C.S, BB = window.SH_BB || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cache = {};
function img(path) {
  if (!cache[path]) { const i = new Image(); i.src = path; cache[path] = i; i.ready = new Promise(res => { i.onload = () => res(i); i.onerror = () => res(i); }); }
  return cache[path];
}
SH.img = img;
SH.sheetPath = key => 'img/chars/' + key + (BB[key] && BB[key].hd ? '.webp' : '.png');   // hd: رسمة الملف أكبر من الخلية المنطقية
/* كل ملفات المقاتل (التحريكات وطبقات المؤثرات) */
SH.pathsFor = id => Object.keys(BB).filter(k => k.startsWith(id + '_')).map(SH.sheetPath).concat(SH.fxFor(id));
SH.fxFor = id => id === '08' ? ['img/fx/08_pills.png'] : +id < 19 ? [] : [...new Set(JSON.stringify(SH.SPEC[id]).match(/img\/fx\/[\w]+\.png/g) || [])];
SH.COMMON = ['img/fx/tools_sheet.png', 'img/fx/11_skeleton_sheet.png', 'img/fx/15_ball_wolf_sprites.png', 'img/fx/10_sandal_sheet.png', 'img/fx/04_dallah_projectile.png', 'img/fx/03_nose_shaft.png', 'img/fx/03_nose_tip.png',
  'img/fx/18_meteor.png', 'img/fx/18_impact.png', 'img/fx/01_bubbles.png', 'img/fx/01_bubble_burst.png', 'img/fx/10_fingernail.png', 'img/fx/13_red_button.png', 'img/fx/13_muzzle_flash.png', 'img/fx/13_arcade_shot.png', 'img/fx/12_gold_arc.png', 'img/fx/15_flaming_ball.png', 'img/fx/15_fire_spiral_segment.png', 'img/fx/16_blue_gold_sparks.png', 'img/fx/17_cushion_spin.png'];
SH.preload = function (paths, onprog) {
  const list = paths.map(img); let done = 0;
  return Promise.all(list.map(i => i.ready.then(() => { done++; if (onprog) onprog(done, list.length); })));
};
SH.stageImg = id => img('img/stages/' + id + '.webp');

const tmp = document.createElement('canvas'); tmp.width = 768; tmp.height = 320; const tctx = tmp.getContext('2d');

class Renderer {
  constructor(cv) { this.cv = cv; this.ctx = cv.getContext('2d'); this.debug = /[?&]debug/.test(location.search); this.t = 0; }

  /* تحديد الرسمة لكل حالة (فريم 1-16) */
  pose(m, f) {
    const id = f.id; let key = id + '_idle', fr = 1, dx = 0, dy = 0, rot = 0, alpha = 1, sc = 1, face = f.face;
    const a = f.action;
    switch (f.state) {
      case 'idle': fr = Math.floor(f.animT * 12) % 16 + 1; break;
      case 'walk': key = id + (f.walkDir < 0 ? '_walk_backward' : '_walk_forward'); fr = Math.floor(f.animT * 20) % 16 + 1; break;
      case 'run': key = id + '_run_forward'; fr = Math.floor(f.animT * 24) % 16 + 1; break;
      case 'backdash': key = id + '_backdash_hop'; fr = clamp(Math.floor(f.t / 0.52 * 16) + 1, 1, 16); break;
      case 'crouch': key = id + '_crouch'; fr = Math.min(9, Math.floor(f.animT * 16) + 1); break;
      case 'block': if (f.low) { key = id + '_crouch'; fr = 9; } else { fr = 4; } dx = -f.face * 4; break;
      case 'jump': key = id + '_jump'; fr = f.again && f.jumpT < 3 / 16 ? 14 : clamp(Math.floor(f.jumpT * 16) + 1, 1, 16);      // نطة ورا نطة: يظل نازل ثم ينطلق
        if (f.airAtk) { const b = BB[key] && BB[key].bb[fr - 1], lift = b ? Math.max(0, -b[3]) : 0; key = id + (f.airAtk.kind === 'kick' ? '_kick' : '_punch'); fr = f.airAtk.frame; dy = -lift * S; }
        break;
      case 'land': if (BB[id + '_land']) { key = id + '_land'; fr = 8; } else { key = id + '_jump'; fr = 16; } break;
      case 'attack': key = a.pk || a.key; fr = a.pf || a.frame; if (a.lift) dy = -a.lift; if (a.flip) face = -f.face;
        if (a.rot) { rot = a.rot; const q = rot * face, px = face * a.pv[0] * S, py = -a.pv[1] * S; dx = px - (Math.cos(q) * px - Math.sin(q) * py); dy += py - (Math.sin(q) * px + Math.cos(q) * py); }      // يلف حول وسط جسمه
        break;
      case 'hit': if (BB[id + '_hit']) { key = id + '_hit'; fr = clamp(3 + Math.floor(f.t * 18), 3, 8); dx = -f.face * 4 + Math.sin(f.hurtT * 70) * 3; break; }
        fr = 2; rot = -0.12 + Math.sin(f.hurtT * 50) * 0.03; dx = -f.face * 8 + Math.sin(f.hurtT * 70) * 4; break;
      case 'fall': key = id + '_defeat'; fr = 1 + Math.min(8, Math.floor(f.t / 0.5 * 9)); break;
      case 'down': key = id + '_defeat'; fr = 10; break;
      case 'getup': key = id + '_crouch'; fr = 12 + Math.min(4, Math.floor(f.t / 0.42 * 5)); break;
      case 'ko': key = id + '_defeat'; fr = Math.min(16, 1 + Math.floor(f.t * 12)); break;
      case 'win': key = id + '_victory'; { const n = Math.floor(f.t * 12); fr = n < 16 ? n + 1 : 9 + (n - 16) % 8; } break;
      case 'held': return null;
    }
    return { key, fr, dx, dy, rot, alpha, sc, face };
  }

  /* يرسم خلية من شبكة 4×4 (النقطة المرجعية على الأرض عند قدمي الشخصية) */
  cell(key, fr, x, y, face, o) {
    const meta = BB[key]; if (!meta) return;
    const im = cache[SH.sheetPath(key)] || img(SH.sheetPath(key)); if (!im.complete || !im.naturalWidth) return;
    o = o || {};
    const cw = meta.cw, ch = meta.ch, hd = meta.hd || 1, sw = cw * hd, sh = ch * hd, i = fr - 1, sx = (i % 4) * sw, sy = Math.floor(i / 4) * sh;
    const ctx = this.ctx, sc = S * (o.sc || 1), smooth = hd > 1 && Math.abs(sc - hd) > 0.01;
    ctx.save(); ctx.translate(x + (o.dx || 0), y + (o.dy || 0)); if (o.rot) ctx.rotate(o.rot * face); ctx.scale(face * sc, sc);
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (smooth) ctx.imageSmoothingEnabled = true;
    if (o.tint) {
      tmp.width = sw; tmp.height = sh; tctx.clearRect(0, 0, sw, sh); tctx.imageSmoothingEnabled = false;
      tctx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = o.tint; tctx.fillRect(0, 0, sw, sh); tctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(im, sx, sy, sw, sh, -meta.px, -meta.py, cw, ch);
      ctx.drawImage(tmp, 0, 0, sw, sh, -meta.px, -meta.py, cw, ch);
    } else ctx.drawImage(im, sx, sy, sw, sh, -meta.px, -meta.py, cw, ch);
    ctx.restore();
  }
  /* يقص صندوق الحدود من خلية ويرسمه في المنتصف (للمقذوفات) */
  crop(path, bb, x, y, w, face, rot, noflip, alpha) {
    const im = cache[path] || img(path); if (!im.complete || !im.naturalWidth || !bb) return;
    const bw = bb[2] - bb[0], bh = bb[3] - bb[1], sc = w / bw, ctx = this.ctx;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale((noflip ? 1 : face) * sc, sc); if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(im, bb[0], bb[1], bw, bh, -bw / 2, -bh / 2, bw, bh); ctx.restore();
  }
  sprCrop(spr, p, x, y) {
    const t = p.age, face = p.face;
    let rot = spr.spin ? t * spr.spin * face : 0;
    if (spr.wobble) rot = Math.sin(t * 10) * 0.08;
    if (spr.kind === 'tools') { const b = BB['@tools_sheet'].bb[spr.cell], i = spr.cell; const org = [(i % 4) * 384, Math.floor(i / 4) * 256]; this.crop('img/fx/tools_sheet.png', [b[0] + org[0], b[1] + org[1], b[2] + org[0], b[3] + org[1]], x, y, spr.w, face, rot, false); }
    else if (spr.kind === 'cells') { const meta = BB[spr.key], c = Math.floor(t * spr.rate) % spr.n, b = meta.bb[c]; if (!b) return; const org = [(c % 4) * 384, Math.floor(c / 4) * 256]; this.crop(spr.src, [b[0] + org[0], b[1] + org[1], b[2] + org[0], b[3] + org[1]], x, y, spr.w, face, 0, true); }
    else if (spr.kind === 'dwave') this.drawDWave(p, x, y, spr);
    else if (spr.kind === 'syringe') this.drawSyringe(x, y, spr.w, face, Math.sin(t * 26) * 0.05);
    else if (spr.kind === 'pencils') this.drawPencils(x, y, face, spr.seed, t);
    else if (spr.kind === 'img') {
      const im = img(spr.src); let w = spr.w;
      if (spr.grow) w *= spr.grow[0] + (spr.grow[1] - spr.grow[0]) * Math.min(1, Math.abs(p.x - p.x0) / spr.grow[2]);
      if (spr.orbit) { const a = t * spr.orbit[1] + spr.orbit[2]; x += Math.cos(a) * spr.orbit[0] * face; y += Math.sin(a) * spr.orbit[0]; }
      this.crop(spr.src, [0, 0, im.naturalWidth || 1, im.naturalHeight || 1], x, y, w, face, rot, false);
    }
    else if (spr.kind === 'fx') {
      const meta = BB[spr.key], k = spr.frames[Math.floor(t * 14) % spr.frames.length], b = meta.bb[k - 1] || meta.bb[spr.frames[0] - 1]; if (!b) return;
      const i = k - 1, org = [(i % 4) * meta.cw, Math.floor(i / 4) * meta.ch], hd = meta.hd || 1;
      this.crop(SH.sheetPath(spr.key), [b[0] + meta.px + org[0], b[1] + meta.py + org[1], b[2] + meta.px + org[0], b[3] + meta.py + org[1]].map(v => v * hd), x, y, spr.w, face, rot, spr.noflip);
    } else if (spr.kind === 'ball') {
      const c = spr.cells[Math.floor(t * 12) % spr.cells.length], b = BB['@15_ball_wolf_sprites'].bb[c], org = [(c % 4) * 384, Math.floor(c / 4) * 256];
      this.crop('img/fx/15_ball_wolf_sprites.png', [b[0] + org[0], b[1] + org[1], b[2] + org[0], b[3] + org[1]], x, y, spr.w, face, rot, false);
    }
  }
  /* الموجة الظلامية المكهربة (ضحكة نضال): أهلّة سودا وبنفسجية، صواعق ترتعش، وتحتها ترددات الصوت البرتقالية */
  drawDWave(p, x, y, spr) {
    const ctx = this.ctx, grow = 0.72 + 0.5 * Math.min(1, Math.abs(p.x - p.x0) / 650), H = 118 * grow, W = spr.w * grow * 0.5;
    let s = Math.floor(p.age * 22) * 7919 + Math.floor(p.seed * 997) + 17;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    ctx.save(); ctx.translate(x, y); ctx.scale(p.face, 1); ctx.lineJoin = 'miter';
    // عتمة حول الموجة
    ctx.save(); ctx.scale(0.62, 1.12); const g = ctx.createRadialGradient(0, 0, 8, 0, 0, H * 1.15);
    g.addColorStop(0, 'rgba(16,2,34,.85)'); g.addColorStop(0.6, 'rgba(46,8,92,.5)'); g.addColorStop(1, 'rgba(46,8,92,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, H * 1.15, 0, 6.3); ctx.fill(); ctx.restore();
    // ترددات الصوت البرتقالية بالمقدمة
    ctx.strokeStyle = '#ffb648'; ctx.lineWidth = 5; ctx.setLineDash([9, 9]);
    for (let k = 0; k < 2; k++) { ctx.globalAlpha = 0.85 - k * 0.3; ctx.beginPath(); ctx.ellipse(W * 0.2 + k * 26, 0, W * 0.8, H * (0.82 - k * 0.14), 0, -1.05, 1.05); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    // ثلاثة أهلّة ظلامية
    const moon = (ox, h, thick, core) => {
      ctx.beginPath(); ctx.moveTo(ox - W * 0.45, -h); ctx.quadraticCurveTo(ox + W * 1.05, 0, ox - W * 0.45, h);
      ctx.quadraticCurveTo(ox + W * 1.05 - thick * 2.1, 0, ox - W * 0.45, -h); ctx.closePath();
      ctx.fillStyle = core; ctx.fill(); ctx.strokeStyle = '#8a3cff'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#d9b8ff'; ctx.lineWidth = 2; ctx.stroke();
    };
    moon(-W * 0.95, H * 0.62, W * 0.22, 'rgba(24,6,46,.8)'); moon(-W * 0.45, H * 0.82, W * 0.34, '#160428'); moon(W * 0.1, H, W * 0.5, '#0b0116');
    // الكهرباء
    const bolt = (pts) => [[11, 'rgba(137,66,255,.55)'], [5, '#7fe3ff'], [2, '#ffffff']].forEach(([w, c]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
    const front = t => { const u = 1 - t, ax = W * 0.1 - W * 0.45, cx = W * 1.15; return [u * u * ax + 2 * u * t * cx + t * t * ax, -H * u * u + H * t * t]; };
    for (let k = 0; k < 3; k++) {
      const a = k / 3 + rnd() * 0.08, pts = [];
      for (let i = 0; i <= 5; i++) { const q = front(a + i / 5 * 0.3); pts.push([q[0] + (rnd() - 0.5) * 30, q[1] + (rnd() - 0.5) * 18]); }
      bolt(pts);
    }
    for (let k = 0; k < 3; k++) {                                   // فروع تطلع من الموجة
      let [px, py] = front(0.15 + rnd() * 0.7); const dir = rnd() < 0.5 ? -1 : 1, pts = [[px, py]];
      for (let i = 0; i < 3; i++) { px += dir * (12 + rnd() * 22); py += (rnd() - 0.5) * 46; pts.push([px, py]); }
      bolt(pts);
    }
    // شرارات ظلامية تتطاير وراها
    for (let k = 0; k < 14; k++) { const sz = 4 + Math.floor(rnd() * 7); ctx.fillStyle = k % 3 === 0 ? '#c79bff' : k % 3 === 1 ? '#3a0d6e' : '#12021f'; ctx.fillRect(-W * (0.6 + rnd() * 1.5), (rnd() - 0.5) * H * 1.7, sz, sz); }
    ctx.restore();
  }
  sheetCell(file, key, c, x, yBottom, h, face, alpha) {
    const b = BB[key].bb[c]; if (!b) return; const org = [(c % 4) * 384, Math.floor(c / 4) * 256], bh = b[3] - b[1], sc = h / bh;
    this.crop(file, [b[0] + org[0], b[1] + org[1], b[2] + org[0], b[3] + org[1]], x, yBottom - h / 2, (b[2] - b[0]) * sc, face, 0, false, alpha);
  }

  glow(x, y, r, col, a) {
    const ctx = this.ctx, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.restore();
  }
  star(x, y, r, col, rot, pts) {
    const ctx = this.ctx; ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) { const rr = i % 2 ? r * 0.38 : r, an = i * Math.PI / pts; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  drawFx(m, e, cam) {
    if (e.t < 0) return;                    // انفجار مؤجل
    if (this.powerFx && this.powerFx(m, e, cam)) return;
    const ctx = this.ctx, X = e.x - cam, Y = C.FLOOR - e.y, k = e.t / e.life, sc = (e.sc || 1);
    switch (e.k) {
      case 'spark': { const r = 46 * sc * (0.5 + k * 0.7); ctx.globalAlpha = 1 - k; this.star(X, Y, r, e.col || '#fff3a6', k * 1.2, 8); this.star(X, Y, r * 0.55, '#fff', -k, 6); this.glow(X, Y, r * 1.3, e.col || '#ffd23f', 0.5 * (1 - k)); ctx.globalAlpha = 1; break; }
      case 'ring': { ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.col || '#fff'; ctx.lineWidth = 8 * (1 - k) + 2; ctx.beginPath(); ctx.arc(X, Y, 20 + k * 110 * sc, 0, 6.3); ctx.stroke(); ctx.restore(); break; }
      case 'haha': {                                              // «ها ها» تطلع من فمه وهو يضحك
        const pop = Math.min(1, e.t / 0.1);
        ctx.save(); ctx.translate(X, Y); ctx.rotate(e.rot || 0); ctx.scale(sc * (0.6 + 0.4 * pop), sc * (0.6 + 0.4 * pop)); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2);
        ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '1000 46px Cairo, sans-serif'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1a0433'; ctx.lineWidth = 11; ctx.strokeText('ها ها', 0, 0); ctx.strokeStyle = '#8a3cff'; ctx.lineWidth = 4; ctx.strokeText('ها ها', 0, 0); ctx.fillStyle = '#ffe27a'; ctx.fillText('ها ها', 0, 0);
        ctx.restore(); break;
      }
      case 'ember': case 'pill': { const s = e.k === 'pill' ? 11 : (5 * (1 - k) + 2); ctx.globalAlpha = 1 - k * 0.8; ctx.fillStyle = e.col || '#ffb02e'; ctx.fillRect(X - s / 2, Y - s / 2, s, s); if (e.k === 'ember') this.glow(X, Y, 14, e.col || '#ff8a3d', 0.35 * (1 - k)); ctx.globalAlpha = 1; break; }
      case 'drop': { ctx.globalAlpha = 1 - k * 0.6; ctx.fillStyle = e.col || '#c9822f'; ctx.fillRect(X - 3, Y - 4, 6, 9); ctx.globalAlpha = 1; break; }
      case 'steam': { ctx.globalAlpha = 0.45 * (1 - k); ctx.fillStyle = '#fff'; const r = 10 + k * 28; ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'mist': { ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#e9c8ff'; ctx.beginPath(); ctx.arc(X, Y, 16 + k * 40, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'puddle': { ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = '#a15a1a'; ctx.beginPath(); ctx.ellipse(X, Y, 26 + k * 22, 7, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'dust': { ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#e8dcc2'; const r = 16 + k * 34 * sc; ctx.beginPath(); ctx.arc(X, Y - 8 - k * 16, r, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'puff': { ctx.globalAlpha = 0.7 * (1 - k); ctx.fillStyle = '#d7d7d7'; ctx.beginPath(); ctx.arc(X, Y, 20 + k * 40, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; break; }
      case 'heart': { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff4d79'; const s = 9; ctx.fillRect(X - s, Y - s, s, s); ctx.fillRect(X, Y - s, s, s); ctx.fillRect(X - s, Y, s * 2, s); ctx.fillRect(X - s / 2, Y + s, s, s); ctx.globalAlpha = 1; break; }
      case 'boom': { const r = 80 * sc * (0.4 + k); ctx.globalAlpha = 1 - k; this.star(X, Y, r, '#ffb02e', k, 10); this.star(X, Y, r * 0.6, '#fff3a6', -k, 8); this.glow(X, Y, r * 1.6, '#ff8a3d', 0.7 * (1 - k)); ctx.globalAlpha = 1; break; }
      case 'flash': { ctx.globalAlpha = (1 - k) * 0.9; this.glow(X, Y, 360 * (0.4 + k), '#fff6c0', 1); ctx.globalAlpha = 1; break; }
      case 'beam': { // ضربة شعاعية: خط طاقة يمتد من القدم لآخر المدى
        const len = e.len * Math.min(1, k * 4), th = 30 * (1 - k), x0 = X, f = e.face;
        ctx.save(); ctx.globalAlpha = 1 - k;
        const g = ctx.createLinearGradient(x0, 0, x0 + f * len, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, e.col || '#8dffcf'); g.addColorStop(1, 'rgba(141,255,207,0)');
        ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x0 + f * len), Y - th / 2, Math.abs(len), th);
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.min(x0, x0 + f * len), Y - th / 6, Math.abs(len), th / 3);
        this.glow(x0 + f * len * 0.5, Y, 150, e.col || '#8dffcf', 0.5); ctx.restore(); break; }
      case 'img': { const im = img(e.src); if (!im.complete || !im.naturalWidth) break; ctx.globalAlpha = Math.max(0, 1 - k * (e.fade == null ? 1 : e.fade)); this.crop(e.src, [0, 0, im.naturalWidth, im.naturalHeight], X, Y, e.w * (1 + (e.grow || 0) * k), e.face || 1, (e.rot || 0) + (e.spin || 0) * e.t, e.noflip); ctx.globalAlpha = 1; break; }
      case 'fang': { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff'; for (let i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(X + i * 10, Y - 18); ctx.lineTo(X + i * 18, Y - 18); ctx.lineTo(X + i * 14, Y + 8); ctx.fill(); } ctx.globalAlpha = 1; break; }
      case 'ballboom': { const b = BB['@15_ball_wolf_sprites'].bb[3], org = [3 * 384, 0]; ctx.globalAlpha = 1 - k * 0.6; this.crop('img/fx/15_ball_wolf_sprites.png', [b[0] + org[0], b[1] + org[1], b[2] + org[0], b[3] + org[1]], X, Y, 150 * (0.7 + k * 0.5), 1, 0, true); ctx.globalAlpha = 1; break; }
    }
  }

  draw(m, o) {
    o = o || {};
    const ctx = this.ctx, cam = m.cam, W = C.W, H = C.H; this.t += 1 / 60;
    ctx.imageSmoothingEnabled = false;
    const sh = m.shake > 0 ? [(Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake] : [0, 0];
    ctx.save(); ctx.translate(sh[0], sh[1]);
    // الهزة: تكبير بسيط يغطي أطراف الشاشة. وتقريب سريع على مكان الضربة
    if (m.shake > 0) { const z = 1 + m.shake * 0.0022; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
    if (m.focus) { const q = m.focus, z = 1 + (q.z - 1) * q.k, px = clamp(q.x - cam, 200, W - 200), py = C.FLOOR - q.y; ctx.translate(px, py); ctx.scale(z, z); ctx.translate(-px, -py); }
    if (m.punch) { const q = m.punch, z = 1 + q.a * Math.pow(1 - q.t / q.life, 2), px = clamp(q.x - cam, 200, W - 200), py = C.FLOOR - q.y; ctx.translate(px, py); ctx.scale(z, z); ctx.translate(-px, -py); }
    // الخلفية
    const bg = SH.stageImg(m.stage);
    if (o.noBg) { } else if (bg.complete && bg.naturalWidth) ctx.drawImage(bg, -cam, 0, C.WORLD, H); else { ctx.fillStyle = '#0b3d1e'; ctx.fillRect(0, 0, W, H); }
    if (o.bgOnly) { ctx.restore(); return; }
    if (m.dim > 0.01) this.drawDim(m, cam);
    // إنزال المقاتلين على أرضية بعض الساحات (الأرضية في الصورة أوطأ من خط 620)
    const fdy = (SH.STAGE_DY && SH.STAGE_DY[m.stage]) || 0; ctx.save(); if (fdy) ctx.translate(0, fdy);
    // ظلال
    m.f.forEach(f => { if (f.state === 'held') return; const X = f.x - cam, k = 1 - Math.min(1, f.y / 300) * 0.6; ctx.fillStyle = 'rgba(0,0,0,' + 0.32 * k + ')'; ctx.beginPath(); ctx.ellipse(X, C.FLOOR + 4, 70 * k, 14 * k, 0, 0, 6.3); ctx.fill(); });
    m.f.forEach(f => { const b = f.ball; if (!b || b.off || f.state === 'held') return; const r = SH.SPEC[f.id].ball.d / 2, k = 1 - Math.min(1, (b.y - r) / 260) * 0.65; ctx.fillStyle = 'rgba(0,0,0,' + 0.34 * k + ')'; ctx.beginPath(); ctx.ellipse(b.x - cam, C.FLOOR + 5, r * 1.02 * k, 7 * k, 0, 0, 6.3); ctx.fill(); });
    if (!o.noBk) m.fx.forEach(e => { if (e.bk) this.drawFx(m, e, cam); });          // موجات الأرض والشقوق تحت المقاتلين
    // الهياكل والذئاب
    m.ents.forEach(e => this.drawEnt(m, e, cam));
    // الخطوط الخلفية للمقاتلين: اللي يهاجم يترسم فوق
    const order = m.f.slice().sort((a, b) => (a.state === 'attack' ? 1 : 0) - (b.state === 'attack' ? 1 : 0) || a.slot - b.slot);
    order.forEach(f => this.drawFighter(m, f, cam));
    m.ents.forEach(e => { if (e.type === 'zball') this.drawZball(e, cam, SH.themeOf(m.f[e.owner].id), SH.SPEC[m.f[e.owner].id].ball); });
    m.ents.forEach(e => { if (e.type === 'planet') this.drawPlanetFly(e, e.x - cam, C.FLOOR - e.y, SH.themeOf(m.f[e.owner].id, true)); });          // الكوكب فوق المقاتلين
    // المقذوفات
    m.proj.forEach(p => {
      const X = p.x - cam, Y = C.FLOOR - p.y; if (p.tor) { this.drawTorrent(p, X, Y); return; }
      if (p.glow || p.burn) this.glow(X, Y, 80, p.glow || '#ff8a3d', 0.55);
      this.projPower(p, X, Y);
      if (p.floor) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(X, C.FLOOR + 4, 60, 10, 0, 0, 6.3); ctx.fill(); ctx.restore(); }
      if (p.trail && p.trail.h) { const im = img('img/fx/15_fire_spiral_segment.png'); if (im.complete && im.naturalWidth) { const d = Math.abs(p.x - p.x0), L = Math.min(p.trail.max, p.trail.start + d * p.trail.grow), th = p.trail.h, bh = (p.sp.w || 150) * 0.28; ctx.save(); ctx.translate(X, Y); ctx.scale(p.face, 1); ctx.globalAlpha = 0.96; ctx.drawImage(im, -L - bh, -th / 2, L, th); ctx.restore(); } }
      let yy = Y; if (p.sp.bob) yy += Math.sin(p.age * 14 + p.seed) * 10;
      this.sprCrop(p.sp, p, X, yy);
    });
    m.fx.forEach(e => { if (!e.bk) this.drawFx(m, e, cam); });
    // ضربات الأنف
    m.f.forEach(f => { const a = f.action; if (a && a.nose && f.state === 'attack') this.drawNose(f, a, cam); });
    if (this.debug) this.drawDebug(m, cam);
    ctx.restore();
    ctx.restore();
    if (m.glare) { const q = m.glare; ctx.save(); ctx.globalAlpha = q.a * (1 - q.t / q.life); ctx.fillStyle = q.col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    if (m.cut && m.freeze > 0) this.drawCut(m.cut);
  }

  /* خلفية صفحة العنوان: أبيض بخطوط سوداء وحمراء مشعّة (على طريقة المجلس فايتر) */
  drawBurst(t) {
    const ctx = this.ctx, W = C.W, H = C.H, cx = W / 2, cy = H * 0.52, R = Math.hypot(W, H), n = 56, rot = t * 0.05;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, a0 = rot + i / n * 6.2832, w = (0.18 + r1 * 0.55) * (6.2832 / n) * (1 + 0.25 * Math.sin(t * 2.4 + i));
      const col = i % 7 === 0 ? '#d8141b' : i % 3 === 0 ? '#111' : null; if (!col) continue;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); ctx.lineTo(cx + Math.cos(a0 + w) * R, cy + Math.sin(a0 + w) * R); ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.55)';
    for (let i = 0; i < 40; i++) { const a = -rot * 1.4 + i / 40 * 6.2832 + Math.sin(i * 3.1) * 0.05; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 520); g.addColorStop(0, 'rgba(255,255,255,.96)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(cx, cy, 380, cx, cy, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    // أرضية: شريط أسود بحافة حمراء تحت المقاتلين
    ctx.fillStyle = '#d8141b'; ctx.fillRect(0, C.FLOOR + 2, W, 6); ctx.fillStyle = '#111'; ctx.fillRect(0, C.FLOOR + 8, W, H);
  }
  /* تأثيرات المقدمة فوق المشهد: وميض، خطوط سرعة، موجة صدمة، K.O.، ستارة الانتقال */
  drawIntroFx(I) {
    const ctx = this.ctx, W = C.W, H = C.H, cx = W / 2, cy = H * 0.5, R = Math.hypot(W, H);
    const lines = (a, seed, r0) => {
      const k = Math.floor(this.t * 24) + seed; ctx.save(); ctx.globalAlpha = Math.min(1, a);
      for (let i = 0; i < 64; i++) {
        const r = Math.abs(Math.sin((i + 1) * 91.7 + k * 7.3) * 43758.5453) % 1, an = i / 64 * 6.2832 + r * 0.05, w = 0.012 + r * 0.03;
        ctx.fillStyle = i % 3 === 0 ? '#e0161d' : '#000'; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (r0 + r * 140), cy + Math.sin(an) * (r0 + r * 140)); ctx.lineTo(cx + Math.cos(an - w) * R, cy + Math.sin(an - w) * R); ctx.lineTo(cx + Math.cos(an + w) * R, cy + Math.sin(an + w) * R); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };
    if (I.lines > 0) lines(I.lines, 0, 240 + (1 - I.lines) * 300);
    if (I.klines > 0) lines(I.klines, 50, 180);
    // موجة صدمة بداية
    if (I.ring != null && I.ring < 1) { ctx.save(); ctx.globalAlpha = 1 - I.ring; ctx.lineWidth = 26 * (1 - I.ring) + 3; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy + 60, 40 + I.ring * 760, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 10 * (1 - I.ring) + 1; ctx.strokeStyle = '#e0161d'; ctx.beginPath(); ctx.arc(cx, cy + 60, 30 + I.ring * 700, 0, 6.2832); ctx.stroke(); ctx.restore(); }
    // انفجار قوي من النص: نواة ضوء بيضاء تتمدد، وأشعة ضوء بنفس خطوط الخلفية، وحلقات صدمة
    if (I.phase === 'blast' && I.bt < 1.4) {
      const t = I.bt, e = 1 - Math.pow(1 - Math.min(1, t / 0.5), 3), fade = Math.max(0, 1 - t / 1.1), bx = cx, by = H * 0.52;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const rad = 90 + 1700 * e, g = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      g.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, 1.2 * fade + 0.1) + ')'); g.addColorStop(0.28, 'rgba(255,244,170,' + 0.95 * fade + ')'); g.addColorStop(0.6, 'rgba(255,140,40,' + 0.55 * fade + ')'); g.addColorStop(1, 'rgba(255,40,20,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 36; i++) {
        const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, an = i / 36 * 6.2832 + r1 * 0.12 + t * 0.15, w = 0.01 + r1 * 0.035, len = R * (0.35 + e * 0.9);
        const lg = ctx.createLinearGradient(bx, by, bx + Math.cos(an) * len, by + Math.sin(an) * len);
        lg.addColorStop(0, 'rgba(255,255,255,' + 0.95 * fade + ')'); lg.addColorStop(0.5, (i % 3 === 0 ? 'rgba(255,70,50,' : 'rgba(255,235,150,') + 0.6 * fade + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an - w) * len, by + Math.sin(an - w) * len); ctx.lineTo(bx + Math.cos(an + w) * len, by + Math.sin(an + w) * len); ctx.closePath(); ctx.fill();
      }
      for (let k = 0; k < 2; k++) { const rr = (t * (1500 - k * 450)) % 1900; ctx.globalAlpha = Math.max(0, 1 - rr / 1700) * fade; ctx.lineWidth = 34 - k * 14; ctx.strokeStyle = k ? '#ff5a3c' : '#fff6c0'; ctx.beginPath(); ctx.arc(bx, by, rr, 0, 6.2832); ctx.stroke(); }
      ctx.restore();
    }
    if (I.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, I.flash) + ')'; ctx.fillRect(0, 0, W, H); }
    // نص ضربة قاضية
    if (I.koT != null && I.koT < 1.9) {
      const t = I.koT, pop = t < 0.18 ? 3 - (t / 0.18) * 2 : 1 + Math.max(0, 0.25 - (t - 0.18)) * 0.6, a = t > 1.6 ? Math.max(0, 1 - (t - 1.6) / 0.3) : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, H * 0.4); ctx.rotate(-0.08); ctx.scale(pop, pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.direction = 'ltr';
      ctx.font = '1000 250px Cairo, sans-serif'; ctx.lineWidth = 34; ctx.strokeStyle = '#000'; ctx.strokeText('K.O.', 8, 10); ctx.lineWidth = 14; ctx.strokeStyle = '#fff'; ctx.strokeText('K.O.', 0, 0);
      const g = ctx.createLinearGradient(0, -110, 0, 110); g.addColorStop(0, '#ff5a3c'); g.addColorStop(1, '#c4000c'); ctx.fillStyle = g; ctx.fillText('K.O.', 0, 0);
      ctx.direction = 'rtl'; ctx.font = '1000 74px Cairo, sans-serif'; ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.strokeText('ضربة قاضية', 0, 150); ctx.fillStyle = '#ffd62e'; ctx.fillText('ضربة قاضية', 0, 150);
      ctx.restore();
    }
    // ستارة الانتقال: شرائح مائلة حمراء/سوداء/بيضاء
    if (I.wipe != null && I.wipe > 0 && I.wipe < 2) {
      const N = 9, cw = (W + 300) / N, cols = ['#d8141b', '#111', '#fff'];
      for (let i = 0; i < N; i++) {
        const st = i * 0.06, ph = I.wipe < 1 ? Math.max(0, Math.min(1, (I.wipe - st) / 0.5)) : 1 - Math.max(0, Math.min(1, (I.wipe - 1 - st) / 0.5));
        if (ph <= 0) continue; const x = i * cw - 150, hh = ph * (H + 60);
        ctx.fillStyle = cols[i % 3]; ctx.beginPath();
        if (I.wipe < 1) { ctx.moveTo(x + 150, -10); ctx.lineTo(x + cw + 150, -10); ctx.lineTo(x + cw, hh); ctx.lineTo(x, hh); }
        else { ctx.moveTo(x, H - hh + 0); ctx.lineTo(x + cw, H - hh); ctx.lineTo(x + cw + 150, H + 10); ctx.lineTo(x + 150, H + 10); }
        ctx.closePath(); ctx.fill();
      }
    }
  }
  drawNose(f, a, cam) {
    const n = a.nose; if (n.len < 4) return; const ctx = this.ctx, th = 8 * S * 2.2;
    const x0 = n.x0 - cam, y = C.FLOOR - n.h0 - th / 2, f1 = n.face, sh = img('img/fx/03_nose_shaft.png'), tp = img('img/fx/03_nose_tip.png');
    if (!sh.complete || !tp.complete) return;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    const tipW = 9 * S * 2.2, bodyLen = Math.max(0, n.len - tipW);
    ctx.save(); ctx.translate(x0, y); ctx.scale(f1, 1);
    ctx.drawImage(sh, 0, 0, 8, 8, 0, 0, bodyLen, th); ctx.drawImage(tp, 0, 0, 9, 8, bodyLen, 0, tipW, th);
    ctx.restore(); this.glow(x0 + f1 * n.len, y + th / 2, 60, '#ffb48a', 0.35); ctx.restore();
  }

  drawEnt(m, e, cam) {
    const X = e.x - cam, Yb = C.FLOOR - (e.y || 0);
    if (e.type === 'planet' || e.type === 'show' || e.type === 'zball' || e.type === 'siuwave') return;
    if (e.type === 'guest') { const ctx = this.ctx, k = 1 - Math.min(1, e.y / 300) * 0.6; ctx.fillStyle = 'rgba(0,0,0,' + 0.32 * k + ')'; ctx.beginPath(); ctx.ellipse(X, C.FLOOR + 4, 70 * k, 14 * k, 0, 0, 6.3); ctx.fill(); if (e.fr < 3) for (let i = 1; i <= 2; i++) this.cell(e.key, e.fr, X - e.dir * i * 24, C.FLOOR - e.y, e.dir, { alpha: 0.2 / i }); this.cell(e.key, e.fr, X, C.FLOOR - e.y, e.dir, {}); return; }
    if (e.type === 'summon') return this.drawSummon(e, cam);
    if (e.type === 'pillar') return this.drawPillar(e, X, SH.themeOf(m.f[e.owner].id), SH.themeOf(m.f[e.owner].id, true));
    if (e.type === 'meteor') {
      const X = e.x - cam, Y = C.FLOOR - e.y;
      if (e.st === 'fall') {
        this.glow(X, Y - 40, 110, '#9b4dff', 0.55);
        const im = img('img/fx/18_meteor.png'); if (im.complete && im.naturalWidth) this.crop('img/fx/18_meteor.png', [0, 0, im.naturalWidth, im.naturalHeight], X, Y - 55, 124, 1, -e.face * 0.27);
      } else {
        const k = Math.min(1, e.t / 0.35), im = img('img/fx/18_impact.png');
        this.glow(X, Y - 20, 150 * (0.5 + k), '#b566ff', 0.8 * (1 - k));
        if (im.complete && im.naturalWidth) this.crop('img/fx/18_impact.png', [0, 0, im.naturalWidth, im.naturalHeight], X, Y - 50 - 20 * k, 150 + 90 * k, 1, 0, false, 1 - k);
      }
    } else if (e.type === 'skel') {
      const c = { exit: 0, run: 1 + Math.floor(e.t * 12) % 3, prep: 4, leap: 5, boom: 6, smoke: 7 }[e.st];
      this.sheetCell('img/fx/11_skeleton_sheet.png', '@11_skeleton_sheet', c, X, Yb + (e.st === 'boom' || e.st === 'smoke' ? 60 : 0), e.st === 'boom' ? 280 : e.st === 'smoke' ? 220 : 240, e.face, e.st === 'smoke' ? 0.8 : 1);
    } else if (e.type === 'wolf') {
      const c = e.st === 'leap' ? 6 : 4 + Math.floor(e.t * 14 + e.jit) % 2;
      this.sheetCell('img/fx/15_ball_wolf_sprites.png', '@15_ball_wolf_sprites', c, X, Yb, 130, e.face, 1);
    }
  }

  drawFighter(m, f, cam) {
    const ctx = this.ctx, X = f.x - cam, Y = C.FLOOR - (f.state === 'jump' ? f.y * 0.36 : f.y), a = f.action;
    const p = this.pose(m, f);
    if (f.state === 'held') return;
    if (!p) return;
    // نقطة الاحتفاظ: عامر يبتلع الخصم
    const o = m.f[1 - f.slot];
    if (o.state === 'held' && o.held && o.held.by === f.slot && a && a.kind === 'special' && a.spec.special === 'hug') {
      const fr = a.frame;
      if (fr >= 5 && fr <= 11) {       // الحضن ثم الرفع قبل الرمية
        const px = fr <= 5 ? 80 : fr === 6 ? 58 : 42, k = fr >= 9 ? (fr - 8) / 3 : 0;
        this.cell(o.id + '_idle', 1, X + f.face * px * S, Y - k * 60, -f.face, { sc: 0.98, rot: 0.14 + k * 0.9, tint: 'rgba(255,70,70,0.10)' });
      }
    } else if (o.state === 'held' && o.held && o.held.by === f.slot && a && a.kind === 'special') {
      const fr = a.frame;
      if (fr >= 4 && fr <= 12) {       // الخصم يُرفع للفم ثم يُبتلع على ثلاث مراحل
        const mouth = [12, -168], hand = [58, -150], k = clamp((fr - 4) / 2, 0, 1);
        const px = hand[0] + (mouth[0] - hand[0]) * k, py = hand[1] + (mouth[1] - hand[1]) * k;
        const sz = fr <= 6 ? 1 : fr === 7 ? 0.78 : fr === 8 ? 0.66 : fr === 9 ? 0.52 : fr === 10 ? 0.42 : fr === 11 ? 0.26 : 0.12;
        const r = fr <= 6 ? 0.9 : 1.3, cx = Math.sin(r) * 95 * sz * S * f.face, cy = -Math.cos(r) * 95 * sz * S;
        this.cell(o.id + '_idle', 3, X + f.face * px * S - cx, Y + py * S - cy, -f.face, { sc: sz, rot: -r, tint: 'rgba(120,255,120,0.16)' });
      }
    }
    let tint = null;
    if (f.zap > 0) { tint = Math.floor(this.t * 26) % 2 ? 'rgba(8,18,64,0.78)' : 'rgba(176,236,255,0.72)'; p.dx += Math.sin(this.t * 95) * 4; } else if (f.flash > 0) tint = 'rgba(255,255,255,0.75)'; else if (f.hot > 0) tint = 'rgba(255,60,40,' + (0.22 + Math.sin(this.t * 14) * 0.1) + ')'; else if (f.burn > 0) tint = 'rgba(255,140,30,' + (0.25 + Math.sin(this.t * 20) * 0.1) + ')';
    const spec = a && a.spec, vehicle = spec && spec.special === 'vehicle';
    const hidePlayer = vehicle && a.frame >= spec.hide[0] && a.frame <= spec.hide[1];
    // طبقة المركبة تحت اللاعب
    if (vehicle) this.cell(spec.sheet.replace('_fx', '') + '_fx', a.frame, X, Y, f.face, {});
    if (a && f.state === 'attack' && a.kind === 'special' && !hidePlayer) this.drawAura(m, f, p, X, Y);
    if (!hidePlayer) {
      const alpha = f.invuln > 0 && f.state === 'down' ? 1 : 1;
      if (f.state === 'run' || f.state === 'backdash') { for (let i = 1; i <= 3; i++) this.cell(p.key, p.fr, X - f.face * i * 26, Y + p.dy, f.face, { rot: p.rot, alpha: 0.22 / i, dx: p.dx }); }
      const digi = (SH.SPEC[f.id].digi || SH.SPEC[f.id].candy) && this.limbTip(f, a);          // ذيل ضوء للقبضة أو الرجل (بوشافع والقوتي)
      if (digi) this.limbFx(f, digi, X, Y + p.dy, false);
      if (a && f.state === 'attack' && a.rings) this.drawRings(X, Y + p.dy, a.rings, SH.themeOf(f.id), SH.themeOf(f.id, true), false);
      if (a && f.state === 'attack' && a.planet) this.drawPlanetForm(a.planet, a.planet.x - cam, C.FLOOR - a.planet.y, SH.themeOf(f.id, true));          // ورا الكفين كأنه شايله
      this.cell(p.key, p.fr, X, Y, p.face, { dx: p.dx, dy: p.dy, rot: p.rot, tint, alpha });
      if (a && f.state === 'attack' && a.rings) this.drawRings(X, Y + p.dy, a.rings, SH.themeOf(f.id), SH.themeOf(f.id, true), true);
      if (digi) this.limbFx(f, digi, X, Y + p.dy, true);
      if (a && f.state === 'attack' && a.cart) this.drawCart(a.cart, a.cart.x - cam, SH.themeOf(f.id));
      if (a && f.state === 'attack' && a.held) this.drawSyringe(a.held.x - cam, C.FLOOR - a.held.y, 150 * a.held.k, f.face, a.held.rot);
    }
    // طبقة المؤثر المتزامنة (للحركات القريبة فقط؛ المقذوفات كائنات مستقلة)
    if (a && f.state === 'attack' && a.kind === 'special' && (spec.layer ? (a.frame >= spec.layer[0] && a.frame <= spec.layer[1]) : (spec.hits || spec.special === 'grab' || spec.special === 'bite'))) {
      this.cell(a.key + '_fx', a.frame, X, Y, f.face, {});
    }
    if (f.zap > 0) this.drawShock(X + p.dx, Y + p.dy, f);
    if (f.ball && f.ball.el > 0 && !f.ball.off) this.drawCharge(f.ball.x - cam, C.FLOOR - f.ball.y, f.ball.el, SH.themeOf(f.id));
    if (f.ball && !f.ball.off) this.drawBall(SH.SPEC[f.id].ball, f.ball.x - cam, C.FLOOR - f.ball.y, f.ball.rot, f.ball.sq);
    if (a && f.state === 'attack' && a.bolt) this.drawBolt(a.bolt, cam);
    if (a && f.state === 'attack' && a.gate) this.drawGate(a.gate, cam, SH.themeOf(f.id), SH.themeOf(f.id, true));
    if (a && f.state === 'attack' && a.charge) this.drawVortex(a.charge.x - cam, C.FLOOR - a.charge.y, 62, SH.themeOf(f.id, true), -1);
    // هالة الحماية
    if (f.guard && !f.low && f.state !== 'attack') { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(this.t * 10) * 0.1; ctx.strokeStyle = '#9bd8ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(X + f.face * 22, Y - 140, 120, -1.1 + (f.face < 0 ? Math.PI : 0), 1.1 + (f.face < 0 ? Math.PI : 0)); ctx.stroke(); ctx.restore(); }
    if (f.state === 'ko' && f.hp <= 0 && m.phase === 'roundover') { }
  }

  /* الكرة المرافقة: تدور وتنضغط شوي لحظة ما تلمس الأرض */
  drawBall(q, X, Y, rot, sq) {
    const ctx = this.ctx, im = img(q.src); if (!im.complete || !im.naturalWidth) return;
    const D = q.d * im.naturalWidth / 106, k = sq || 0;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(X, Y + k * q.d * 0.09); ctx.scale(1 + 0.13 * k, 1 - 0.18 * k); ctx.rotate(rot); ctx.drawImage(im, -D / 2, -D / 2, D, D); ctx.restore();
  }

  /* صاعقة كهربائية متعرجة تتغير كل لحظة، طولها حسب بُعد الخصم */
  drawBolt(b, cam) {
    const ctx = this.ctx, X = b.x0 - cam, Y = C.FLOOR - b.h0, f = b.face, len = b.len;
    if (len < 8) return;
    if (b.style === 'ki') return this.drawKi(b, X, Y);
    if (b.style) return this.drawRay(b, X, Y);
    let s = Math.floor(this.t * 24) * 7919 + 13;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const n = Math.max(2, Math.round(len / 34)), pts = [[X, Y]];
    for (let i = 1; i < n; i++) pts.push([X + f * len * i / n, Y + (i % 2 ? -1 : 1) * (6 + rnd() * 20)]);
    pts.push([X + f * len, Y]);
    const path = list => { ctx.beginPath(); list.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); };
    const branches = pts.filter((q, i) => i && i % 3 === 0).map(q => [q, [q[0] + f * (14 + rnd() * 22), q[1] + (rnd() < 0.5 ? -1 : 1) * (18 + rnd() * 24)]]);
    this.glow(X, Y, 70, '#5aa8ff', 0.8); this.glow(X + f * len, Y, 90, '#7fd4ff', 0.9);
    ctx.save(); ctx.lineJoin = 'miter';
    [[14, '#2f5fe8'], [8, '#7fd4ff'], [3, '#ffffff']].forEach(([w, col]) => { ctx.strokeStyle = col; ctx.lineWidth = w; path(pts); ctx.lineWidth = w * 0.5; branches.forEach(path); });
    ctx.restore();
  }

  /* ليزر أحمر متموّج (بطاقة علي رمضان) وشعاع القناع (مروان) */
  drawRay(b, X, Y) {
    const ctx = this.ctx, f = b.face, len = b.len, thick = b.style === 'visor' ? 1.5 : 1;
    this.glow(X, Y, 60 * thick, '#ff2a2a', 0.85); this.glow(X + f * len, Y, 80 * thick, '#ff5a5a', 0.9);
    ctx.save(); ctx.lineCap = 'round';
    [[16, 'rgba(255,30,30,.45)'], [8, '#ff2b2b'], [3, '#ffe3e3']].forEach(([w, col]) => {
      ctx.strokeStyle = col; ctx.lineWidth = w * thick; ctx.beginPath();
      for (let d = 0; d <= len; d += 8) { const yy = Y + Math.sin(d * 0.085 - this.t * 38) * 5 * thick; d ? ctx.lineTo(X + f * d, yy) : ctx.moveTo(X, yy); }
      ctx.stroke();
    });
    ctx.restore();
  }

  /* شعاع الطاقة الأزرق: طبقات بكسل متموجة مع كرة عند الكفين وكرة في الرأس */
  drawKi(b, X, Y) {
    const ctx = this.ctx, f = b.face, len = b.len, t = this.t;
    this.glow(X, Y, 95, '#2f8fff', 0.85); this.glow(X + f * len, Y, 110, '#5ac8ff', 0.95);
    const P = 6, snap = v => Math.round(v / P) * P;
    ctx.save();
    [[30, '#0b3f9e'], [23, '#1479e6'], [16, '#35b4ff'], [10, '#a8ecff'], [4, '#ffffff']].forEach(([h, col], k) => {
      ctx.fillStyle = col;
      for (let d = 0; d < len; d += P) {
        const wave = Math.sin(d * 0.05 - t * 30) * (k < 3 ? 4 : 2), hh = snap(h + Math.sin(d * 0.11 - t * 47 + k) * 3);
        ctx.fillRect(X + f * d - (f < 0 ? P : 0), snap(Y + wave) - hh, P, hh * 2 || P);
      }
    });
    const ball = (cx, r) => [[1, '#0b3f9e'], [0.82, '#1479e6'], [0.64, '#35b4ff'], [0.46, '#a8ecff'], [0.28, '#ffffff']].forEach(([m, col]) => {
      ctx.fillStyle = col; const q = r * m;
      for (let yy = -q; yy < q; yy += P) { const w = snap(Math.sqrt(Math.max(0, q * q - (yy + P / 2) * (yy + P / 2)))); if (w) ctx.fillRect(snap(cx) - w, snap(Y + yy), w * 2, P); }
    });
    const pulse = Math.sin(t * 40) * 3;
    ball(X, 30 + pulse); ball(X + f * len, 44 - pulse);
    let s = Math.floor(t * 30) * 7919 + 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 3 ? '#7fd4ff' : '#ffffff'; ctx.fillRect(snap(X + f * rnd() * (len + 30)), snap(Y + (rnd() < 0.5 ? -1 : 1) * (34 + rnd() * 24)), P * 2, P / 2); }
    ctx.restore();
  }

  /* مساعد/روبوت مستدعى: رسمة مقصوصة من لوح السوبر */
  drawSummon(e, cam) {
    const c = e.cfg;
    let s = c.run[Math.floor(e.t * (c.kind === 'robot' ? 9 : 11)) % c.run.length], a = 1, y = e.y || 0;
    if (e.st === 'bash') s = c.bash;
    else if (e.st === 'jump') s = c.jump;
    else if (e.st === 'punch') s = c.punch[e.t < 0.24 ? 0 : 1];
    else if (e.st === 'parts') { s = c.parts[Math.min(2, Math.floor(e.t / 0.16))]; a = e.t > 0.4 ? Math.max(0, 1 - (e.t - 0.4) / 0.15) : 1; y = Math.max(0, 80 - e.t * 260); }
    const im = img(s[0]); if (!im.complete || !im.naturalWidth) return;
    this.crop(s[0], [0, 0, im.naturalWidth, im.naturalHeight], e.x - cam, C.FLOOR - y - s[2] / 2, s[1], e.face, 0, false, a);
  }

  drawDebug(m, cam) {
    const ctx = this.ctx; ctx.save(); ctx.lineWidth = 2;
    m.f.forEach(f => { const X = f.x - cam, top = C.FLOOR - f.y - f.h; ctx.strokeStyle = '#0f0'; ctx.strokeRect(X - SH.HALF, top, SH.HALF * 2, f.h); ctx.fillStyle = '#ff0'; ctx.font = '14px monospace'; ctx.fillText(f.state + ' ' + (f.action ? f.action.frame : ''), X - 40, top - 6); });
    m.proj.forEach(p => { ctx.strokeStyle = '#f0f'; ctx.strokeRect(p.x - cam - p.w / 2, C.FLOOR - p.y - p.h / 2, p.w, p.h); });
    ctx.restore();
  }
}
SH.Renderer = Renderer;

/* وجه الشخصية (بورتريه) */
SH.face = id => 'img/face/' + id + '.png?v=2';
SH.portrait = id => 'img/portrait/' + id + '.webp';
})(window.SH);
