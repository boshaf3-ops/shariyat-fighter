/* المعهد فايتر (ALMAHAD FIGHTER) — الصوت (WebAudio): من نفس مكتبة أصوات المجلس فايتر (js/sfx.js)، وأصوات اللاعبين بنبرة مختلفة لكل شخصية */
(function () {
  let ctx = null, master = null, muted = localStorage.getItem('shariyat.mute') === '1', bus = null, lastCombo = 0;
  const vol = { master: 8, music: 6, hits: 10, ui: 10 };                       // من 0 إلى 10
  try { Object.assign(vol, JSON.parse(localStorage.getItem('shariyat.vol') || '{}')); } catch (e) {}
  const buses = {}, SFX = window.SH_SFX || {}, clips = {};
  // أصوات القتال (تتبع «صوت الضربات» في الإعدادات) وقوة كل واحد
  const HITS = { swing: 0.35, whiff: 0.25, light: 0.6, heavy: 0.85, big: 1, block: 0.55, thud: 0.85, beam: 0.6, zap: 0.55, super: 0.9, jump: 0.3, land: 0.35,
    kame_charge: 0.6, kame_fire: 0.9, zap_fire: 0.7, boom: 1, boom_big: 1, flame: 0.8, iron_throw: 0.7, iron_hit: 0.9, iron_lift: 0.8, iron_slam: 1, glass_crack: 1, glass_break: 1, glass_chips: 0.85, robot: 0.45, khaldan_super: 1, evil_laugh: 1, jasim_scream: 1.15, jasim_shout: 0.95,
    sword_swing: 0.55, sword_hit: 0.9, sword_clash: 0.8, sword_draw: 0.6, sword_charge: 0.75, sword_big: 1, crescent: 0.9, bike_bell: 0.6, bike_dash: 0.85, bike_hit: 0.95, anchor_throw: 0.8, anchor_impact: 1, ship_horn: 0.9, ship_wake: 0.85,
    bon_song: 0.95, bon_pop: 0.42, bon_full: 0.6, cart_in: 0.8, needle_up: 0.5, needle_shot: 0.75, pencil_shot: 0.6, planet_throw: 0.9, planet_boom: 0.95, fw_up: 0.3, fw_pop: 0.75,
    ball_kick: 0.75, ball_up: 0.4, zap_kick: 0.8, shock: 0.45, crowd_rise: 0.6, glint: 0.35, siu_jump: 0.6, siu: 1, siu_land: 0.55, siu_roll: 0.45 };
  const ONE = { bon_song: 1, crowd_rise: 1 }, live = {};                                      // أصوات تنوقف بأمر (لحن الكوكب يوقف لحظة الانفجار)
  // أصوات القوائم والإعلان؛ اللي مو مذكور هنا (كلام المعلّق) قوته 0.9
  const UI = { move: 0.25, select: 0.5, back: 0.45, pair: 0.3, noenergy: 0.6, vs: 0.9, ko: 1, win: 0.7, clash: 1 };
  // صوت اللاعب: كل لاعب له صوت واحد بالمرة، فالجديد يقطع القديم
  const voices = [null, null], until = [0, 0];
  function voice(slot, who, kind, pitch) {
    const list = (clips['vo_' + who + '_' + kind] || []).filter(Boolean); if (!list.length || muted) return;
    const now = ctx.currentTime, weak = kind === 'atk' || kind === 'hurt';
    if (weak && now < until[slot]) return;                 // لا يتراكم ولا يقطع صرخة أقوى
    if (voices[slot]) try { voices[slot].stop(); } catch (e) {}
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = list[Math.floor(Math.random() * list.length)]; s.playbackRate.value = (pitch || 1) * (0.97 + Math.random() * 0.06);
    g.gain.value = kind === 'atk' ? 0.75 : 0.95; s.connect(g); g.connect(buses.hits); s.start();
    voices[slot] = s; until[slot] = now + (kind === 'atk' ? 0.24 : kind === 'hurt' ? 0.4 : s.buffer.duration);
  }
  function load() {
    for (const n in SFX) SFX[n].forEach((b64, i) => {
      const raw = atob(b64), bytes = new Uint8Array(raw.length); for (let k = 0; k < raw.length; k++) bytes[k] = raw.charCodeAt(k);
      const p = ctx.decodeAudioData(bytes.buffer, buf => { (clips[n] = clips[n] || [])[i] = buf; }, () => {});
      if (p && p.catch) p.catch(() => {});
    });
  }
  function sample(n, opt) {
    const list = (clips[n] || []).filter(Boolean); if (!list.length || muted) return;
    if (n === 'combo_v') { if (ctx.currentTime - lastCombo < 5) return; lastCombo = ctx.currentTime; }   // ما يكررها كل شوي
    const s = ctx.createBufferSource(), g = ctx.createGain(), hit = n in HITS, level = hit ? HITS[n] : n in UI ? UI[n] : 0.9;
    s.buffer = list[Math.floor(Math.random() * list.length)]; if (hit && n !== 'evil_laugh' && n !== 'jasim_scream' && n !== 'siu' && !ONE[n]) s.playbackRate.value = 0.94 + Math.random() * 0.12;   // تغيّر بسيط بالنبرة عشان ما تتكرر بنفس الشكل
    g.gain.value = level; s.connect(g); g.connect(bus);
    if (opt && opt.charge) {   // شحن: النبرة والقوة تطلع لين لحظة الإطلاق
      const t = ctx.currentTime, d = opt.charge; s.loop = true;
      s.playbackRate.setValueAtTime(0.8, t); s.playbackRate.linearRampToValueAtTime(1.9, t + d);
      g.gain.setValueAtTime(level * 0.35, t); g.gain.linearRampToValueAtTime(level, t + d * 0.9); g.gain.linearRampToValueAtTime(0.001, t + d + 0.08);
      s.start(t); s.stop(t + d + 0.1); return;
    }
    s.start(); if (ONE[n]) { stop(n); live[n] = { s, g }; }
  }
  function stop(n) { const q = live[n]; if (!q) return; delete live[n]; const t = ctx.currentTime; try { q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(0.0001, t + 0.09); q.s.stop(t + 0.1); } catch (e) {} }
  // الموسيقى: مشغّل واحد، مقطوعة وحدة بالمرة وتتكرر (ملفات music/*.m4a)
  let player = null, musicName = '', musicGain = null;
  function startMusic() {
    if (!player || !musicName || document.hidden) return;
    const p = player.play(); if (p && p.catch) p.catch(() => {});   // المتصفح يمنعها قبل أول لمسة، وتشتغل معها
  }
  // الموسيقى تشتغل مباشرة من عنصر الصوت (مو عبر WebAudio): بعض المتصفحات تكتم الموسيقى لو مرّت عبر createMediaElementSource
  function musicVol() { return muted ? 0 : Math.min(1, vol.master / 10 * vol.music / 10 * 0.9); }
  function music(name) {
    init();
    if (!name) { musicName = ''; if (player) player.pause(); return; }
    if (!player) { player = new Audio(); player.loop = true; player.preload = 'auto'; player.volume = musicVol(); }
    if (name !== musicName) { musicName = name; player.src = 'music/' + name + '.m4a'; }
    startMusic();
  }
  // أي لمسة أو ضغطة مفتاح تفتح الصوت (المتصفحات توقفه لين المستخدم يتفاعل) وتشغّل الموسيقى لو كانت متوقفة
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, () => {
    try { if (init() && ctx.state !== 'running') ctx.resume(); if (player && musicName && player.paused) startMusic(); } catch (e) {}
  }, true));
  document.addEventListener('visibilitychange', () => { if (!player) return; if (document.hidden) player.pause(); else startMusic(); });
  function levels() {
    if (player) player.volume = musicVol();
    if (!master) return;
    master.gain.value = muted ? 0 : 0.7 * vol.master / 8;
    musicGain.gain.value = vol.music / 10 * 0.55;   // أهدأ من الضربات والمعلّق
    buses.hits.gain.value = vol.hits / 10; buses.ui.gain.value = vol.ui / 10;
  }
  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
    for (const k of ['hits', 'ui']) { buses[k] = ctx.createGain(); buses[k].connect(master); }
    musicGain = ctx.createGain(); musicGain.connect(master);
    bus = buses.ui; levels(); load();
    return ctx;
  }
  window.SHAudio = {
    unlock() { if (init() && ctx.state === 'suspended') ctx.resume(); if (player && player.paused) startMusic(); },
    music(name) { try { music(name); } catch (e) {} },
    get musicName() { return musicName; },
    get musicTime() { return player && !player.paused && ctx.state === 'running' ? player.currentTime : -1; },
    voice(slot, who, kind, pitch) { try { if (init()) voice(slot, who, kind, pitch); } catch (e) {} },
    play(n, opt) { try { if (!init()) return; bus = n in HITS ? buses.hits : buses.ui; sample(n, opt); } catch (e) {} },
    stop(n) { try { if (n) stop(n); else Object.keys(live).forEach(stop); } catch (e) {} },
    volume(k) { return vol[k]; },
    setVolume(k, v) { vol[k] = Math.max(0, Math.min(10, Math.round(v))); localStorage.setItem('shariyat.vol', JSON.stringify(vol)); levels(); },
    get muted() { return muted; },
    setMuted(v) { muted = !!v; localStorage.setItem('shariyat.mute', muted ? '1' : '0'); levels(); }
  };
})();
