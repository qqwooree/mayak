// ===================== ENGINE: рендер, сценарий, интерфейс, мини-игры =====================
const $id = id => document.getElementById(id);
const APP = $id('app'), STAGE = $id('stage'), CV = $id('cv'), CX = CV.getContext('2d');
const [LO, LX] = mk(PW, PH), [WB, WX] = mk(PW, PH);
const KEY = 'mayak_px_v2';
const ABORT = { abort: 1 };
const ST = { music: 70, sfx: 90, speed: 1, shake: true, vib: true, big: false, fx: true };
let SAVE = { seg: null, G: null, unlocked: [0], photos: {}, done: false, st: ST };
let G = { flags: {}, trust: 0, inf: 0 };
const T = { now: 0, real: 0 };
let paused = false, MODE = 'menu';

function loadSave() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { Object.assign(SAVE, s); Object.assign(ST, s.st || {}); } } catch (e) { } SAVE.st = ST; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) { try { for (const k in SAVE.photos) SAVE.photos[k].img = ''; localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e2) { } } }
const clone = o => JSON.parse(JSON.stringify(o));
function vib(ms) { if (ST.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }

// ---------------- асинхронный сценарий ----------------
let RUN = 0; const waits = [];
function until(fn) { const r = RUN; return new Promise((res, rej) => waits.push({ fn, res, rej, r })); }
function wait(s) { const t = T.now + s; return until(() => T.now >= t); }
function checkWaits() { for (let i = waits.length - 1; i >= 0; i--) { const w = waits[i]; if (w.r !== RUN) { waits.splice(i, 1); w.rej(ABORT); continue; } let v = false; try { v = w.fn(); } catch (e) { console.error(e); } if (v) { waits.splice(i, 1); w.res(v); } } }
function abortRun() { FAILW = null; AU.unhush(); RUN++; checkWaits(); S.mg = null; S.comic = null; DLG = null; hideBox(); clearChoices(); caps(); setHint(null); $id('timer').classList.add('hidden'); $id('title').className = 'hidden'; }

// ---------------- состояние сцены ----------------
const S = { id: 'black', e: {}, cache: null, cam: 0, camT: 0, follow: null, actors: {}, snow: 0, rain: 0, shake: 0, flash: 0, flashC: '#ffffff', fade: 1, fadeT: 1, fadeSp: 1.5, mg: null, comic: null, marks: [], decals: [], parts: [] };
function scene(id, e = {}, o = {}) {
  S.id = id; S.e = e; buildCache();
  if (!o.keep) S.actors = {};
  S.decals = []; S.marks = []; S.dark = null; S.flick = 0; S.glitch = 0; S.tens = 0; S.mem = null; clearMur();
  const B = BGS[id]; S.cam = S.camT = clamp(o.cam != null ? o.cam : (B.w - PW) / 2, 0, Math.max(0, B.w - PW)); S.follow = o.follow || null;
  S.snow = o.snow || 0; S.rain = o.rain || 0;
}
function buildCache() { const B = BGS[S.id]; const [c, x] = mk(B.w, PH); use(x); B.draw.call(B, S.e); S.cache = c; }
function sceneE(patch, rebuild) { Object.assign(S.e, patch); if (rebuild) buildCache(); }
function camTo(x, instant) { const B = BGS[S.id]; S.follow = null; S.camT = clamp(x - PW / 2, 0, Math.max(0, B.w - PW)); if (instant) S.cam = S.camT; }
function act(id, o = {}) {
  let a = S.actors[id];
  if (!a) { a = S.actors[id] = { id, ch: id, x: 160, yo: 0, dir: 1, pose: 'stand', era: 'after', vis: true, seed: [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 6, walkTo: null, dist: 0, talk: 0, z: 0, alpha: 1 }; }
  Object.assign(a, o); return a;
}
function hide(id) { delete S.actors[id]; }
function walk(id, x, o = {}) { const a = S.actors[id]; if (!a) return Promise.resolve(); a.walkTo = { x, sp: o.speed || (o.run ? 70 : 34), pose: o.run ? 'run' : 'walk', end: o.end || 'stand', face: o.face }; return o.nowait ? Promise.resolve() : until(() => !a.walkTo); }
function face(id, dir) { const a = S.actors[id]; if (a) a.dir = typeof dir === 'string' ? (S.actors[dir].x > a.x ? 1 : -1) : dir; }
function shake(a = 4) { if (ST.shake) S.shake = Math.max(S.shake, a); vib(Math.min(200, a * 25)); }
function flash(c = '#ffffff', a = 1) { S.flashC = c; S.flash = a; }
function fade(to, sp = 1.5) { S.fadeT = to; S.fadeSp = sp; return until(() => Math.abs(S.fade - to) < 0.01); }
function fadeIn(sp) { return fade(0, sp); } function fadeOut(sp) { return fade(1, sp); }

// ---------------- рендер ----------------
let layoutMode = '';
function layout() {
  const W = innerWidth, H = innerHeight, land = W > H * 1.05;
  const full = MODE === 'menu' || MODE === 'screen';
  APP.classList.toggle('full', full); APP.classList.toggle('land', !full && land);
  if (full) STAGE.style.height = ''; else if (land) STAGE.style.height = Math.round(H - Math.min(118, Math.max(92, H * 0.24))) + 'px'; else STAGE.style.height = Math.round(Math.min(W * 9 / 16, H * 0.56)) + 'px';
  const sw = STAGE.clientWidth, sh = STAGE.clientHeight;
  const menu = MODE === 'menu';
  const sc = menu ? (land ? Math.max(sw / PW, sh / PH) : Math.max(sw / PW, sh * 0.66 / PH)) : Math.min(sw / PW, sh / PH);
  const cw = Math.round(PW * sc), ch = Math.round(PH * sc), dpr = Math.min(3, devicePixelRatio || 1);
  const left = menu ? Math.round(clamp(sw / 2 - cw * (land ? 0.5 : 0.64), sw - cw, 0)) : Math.round((sw - cw) / 2);
  const top = menu ? (land ? Math.round((sh - ch) * 0.7) : 0) : Math.round((sh - ch) / 2);
  CV.style.width = cw + 'px'; CV.style.height = ch + 'px'; CV.style.left = left + 'px'; CV.style.top = top + 'px';
  CV.width = Math.round(cw * dpr); CV.height = Math.round(ch * dpr); CX.imageSmoothingEnabled = false;
  APP.style.setProperty('--stageH', STAGE.clientHeight + 'px'); APP.style.setProperty('--scS', Math.max(1, Math.min(1.8, H / ch))); APP.style.setProperty('--scY', Math.round(H / 2 - ch / 2 - top) + 'px');
  $id('mur').style.cssText = $id('caps').style.cssText = `left:${CV.style.left};top:${CV.style.top};width:${cw}px;height:${ch}px`;
  
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 200));

function drawWorld(ctx, t) {
  const B = BGS[S.id], cam = Math.round(S.cam);
  ctx.save(); ctx.translate(-cam, 0); use(ctx);
  ctx.drawImage(S.cache, 0, 0);
  if (B.anim) B.anim.call(B, t, S.e);
  for (const d of S.decals) R(d.x, d.y, d.w, d.h, d.c);
  // актёры
  const list = Object.values(S.actors).filter(a => a.vis).sort((a, b) => (a.z - b.z) || (a.yo - b.yo));
  for (const a of list) {
    const fy = B.floor + a.yo;
    ctx.globalAlpha = 0.45 * a.alpha; ctx.fillStyle = '#05040a'; ctx.beginPath(); ctx.ellipse(Math.round(a.x), fy, 11, 2.5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = a.alpha;
    let pose = a.pose, fr = 0;
    if (a.walkTo) { pose = a.walkTo.pose; fr = Math.floor(a.dist / (pose === 'run' ? 6 : 5)) % 4; }
    else if (a.ch === 'z') { pose = a.pose === 'stand' ? 'walk' : a.pose; fr = Math.floor(t * 2 + a.seed) % 4; if (a.pose === 'stand') fr = fr % 2 ? 1 : 3; }
    else if (pose === 'stand') fr = Math.floor(t * 1.1 + a.seed * 0.37) % 2;
    const sp = sprite(a.ch, pose, fr, a.era, { prop: a.prop, blood: a.blood, bandage: a.bandage, limp: a.limp, sick: a.sick, seed: a.seed, look: a.look });
    const bob = a.talk && Math.floor(t * 7) % 2 ? -1 : 0;
    ctx.drawImage(a.dir > 0 ? sp.r : sp.l, Math.round(a.x) - 24, fy - 78 + bob);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function drawEmit(ctx, t) {
  const B = BGS[S.id], cam = Math.round(S.cam);
  ctx.save(); ctx.translate(-cam, 0); use(ctx);
  if (B.emit) B.emit.call(B, t, S.e, ctx);
  for (const a of Object.values(S.actors)) if (a.vis && a.ch === 'z' && a.pose !== 'lie' && !a.noeyes) { // светящиеся глаза заражённых
    const fr = Math.floor(t * 2 + a.seed) % 4; const ey = zEyes(a.seed, a.walkTo ? Math.floor(a.dist / 5) % 4 : fr);
    for (const [ex, eyy] of ey) { const xx = Math.round(a.x) + (a.dir > 0 ? ex : -ex - 1), yy = B.floor + a.yo + eyy; R(xx, yy, 1, 1, '#d8f0ff'); glowAdd(ctx, xx, yy, S.dark != null ? 6 : 4, S.dark != null ? '#c0e4ff' : '#a0d0ff', S.dark != null ? 0.95 : 0.5); }
  }
  // маркеры интерактива
  for (const m of S.marks) { const p = Math.floor(t * 3) % 2; const y = m.y - 6 - p; use(ctx); R(m.x - 1, y - 6, 3, 5, m.c || '#ffd070'); R(m.x - 1, y, 3, 2, m.c || '#ffd070'); glowAdd(ctx, m.x, y - 3, 7, '#ffc060', 0.35); }
  if (DLG && DLG.who && S.actors[DLG.who] && S.actors[DLG.who].vis && !DLG.o.noMark) { const a = S.actors[DLG.who], h = (CH[a.ch] || { h: 60 }).h; const y = B.floor + a.yo - h - 10 + (Math.floor(t * 4) % 2); R(Math.round(a.x) - 3, y, 7, 1, '#f4f0e8'); R(Math.round(a.x) - 2, y + 1, 5, 1, '#f4f0e8'); R(Math.round(a.x) - 1, y + 2, 3, 1, '#f4f0e8'); P(Math.round(a.x), y + 3, '#f4f0e8'); }
  if (B.fg) B.fg.call(B, t, S.e);
  ctx.restore();
}
function render() {
  const t = T.now, B = BGS[S.id];
  LX.globalAlpha = 1; LX.globalCompositeOperation = 'source-over';
  if (S.comic) { drawComic(LX, t); }
  else {
    LX.fillStyle = '#000'; LX.fillRect(0, 0, PW, PH);
    drawWorld(LX, t);
    const cam = Math.round(S.cam);
    let lights = (B.lights ? B.lights.call(B, t, S.e) : []).concat(S.e.extraLights || []).map(l => Object.assign({}, l, { x: l.x - cam }));
    if (T.now < (S.flick || 0) && Math.random() < 0.55) lights = lights.map(l => Object.assign(l, { i: l.i * 0.06 }));
    if (S.dark) lights = lights.map(l => Object.assign(l, { i: l.i * S.dark }));
    lightPass(LX, S.dark != null && S.dark < 0.3 ? '#05060c' : (S.e.amb || B.amb), lights);
    drawEmit(LX, t);
    drawParticles(LX, t);
    vignette(LX, 0.5);
  }
  if (S.mg && S.mg.draw) { use(LX); S.mg.draw(LX, t); }
  // инфекция
  if (G.inf > 0.05 && MODE === 'game') {
    WX.clearRect(0, 0, PW, PH); WX.drawImage(LO, 0, 0); LX.fillStyle = '#000'; LX.fillRect(0, 0, PW, PH);
    const amp = G.inf * 2.2;
    for (let y = 0; y < PH; y += 2) { const o = Math.round(Math.sin(y * 0.09 + t * 2.4) * amp); LX.drawImage(WB, 0, y, PW, 2, o, y, PW, 2); }
    const pulse = (Math.sin(t * 5.2) * 0.5 + 0.5) * G.inf; vignette(LX, 0.35 + pulse * 0.4, '90,0,10');
  }
  if (T.now < (S.glitch || 0)) { // помехи
    WX.clearRect(0, 0, PW, PH); WX.drawImage(LO, 0, 0);
    for (let y = 0; y < PH; y += 3 + Math.floor(Math.random() * 6)) { const h = 1 + Math.floor(Math.random() * 5), o = Math.round((Math.random() - 0.5) * 30); LX.drawImage(WB, 0, y, PW, h, o, y, PW, h); }
    use(LX); for (let i = 0; i < 40; i++) R(Math.random() * PW, Math.random() * PH, 1 + Math.random() * 12, 1, Math.random() < 0.5 ? '#ffffff' : '#000000');
  }
  if (S.mem && S.mem.a > 0.01) { LX.globalAlpha = S.mem.a; LX.fillStyle = '#f2efe6'; LX.fillRect(84, 14, 152, 98); LX.drawImage(S.mem.img, 90, 20, 140, 79); LX.globalAlpha = 1; }
  if (S.beat > 0.03) vignette(LX, S.beat * 0.55, '60,0,8');
  const scared = drawScare(LX, T.now, ST.fx); APP.classList.toggle('scare', !!scared);
  if (S.flash > 0.01) { LX.globalAlpha = S.flash; LX.fillStyle = S.flashC; LX.fillRect(0, 0, PW, PH); LX.globalAlpha = 1; }
  if (S.fade > 0.005 && !scared) { use(LX); if (S.fade > 0.98) { LX.fillStyle = '#000'; LX.fillRect(0, 0, PW, PH); } else D(0, 0, PW, PH, '#000000', S.fade * 16); }
  // на экран
  CX.setTransform(1, 0, 0, 1, 0, 0); CX.fillStyle = '#000'; CX.fillRect(0, 0, CV.width, CV.height);
  const k = CV.width / PW; let ox = 0, oy = 0;
  tickMur();
  if (S.shake > 0.2) { ox = Math.round((Math.random() - 0.5) * S.shake) * Math.round(k); oy = Math.round((Math.random() - 0.5) * S.shake) * Math.round(k); }
  CX.imageSmoothingEnabled = false; CX.drawImage(LO, 0, 0, PW, PH, ox, oy, CV.width, CV.height);
}
function drawParticles(ctx, t) {
  use(ctx);
  while (S.parts.length < S.snow) S.parts.push({ x: Math.random() * PW, y: Math.random() * PH, s: 0.4 + Math.random() * 0.8, k: Math.random() });
  if (S.parts.length > S.snow) S.parts.length = S.snow;
  for (const p of S.parts) { p.y += p.s * 0.35; p.x += Math.sin(t + p.k * 9) * 0.12 - 0.08; if (p.y > PH) { p.y = -2; p.x = Math.random() * PW; } if (p.x < 0) p.x += PW; R(p.x, p.y, p.k > 0.8 ? 2 : 1, p.k > 0.8 ? 2 : 1, p.k > 0.5 ? '#e8eef8' : '#9aa8c0'); }
  if (S.rain) for (let i = 0; i < S.rain; i++) { const x = (i * 97 + t * 160) % PW, y = (i * 53 + t * 320) % PH; L(x, y, x - 1, y + 4, '#5a6a8a'); }
}

// ---------------- обновление ----------------
let heartT = 0, lastMuf = -1;
addEventListener('unhandledrejection', e => { if (e.reason === ABORT || (e.reason && e.reason.death)) e.preventDefault(); });
function update(dt) {
  const B = BGS[S.id];
  for (const a of Object.values(S.actors)) if (a.walkTo) {
    const w = a.walkTo, d = w.x - a.x, st = Math.sign(d) * Math.min(Math.abs(d), w.sp * dt);
    a.x += st; a.dist += Math.abs(st); if (st) a.dir = Math.sign(st);
    if (Math.abs(w.x - a.x) < 0.5) { a.x = w.x; a.pose = w.end; a.walkTo = null; if (w.face) a.dir = w.face; }
  }
  if (S.follow && S.actors[S.follow]) S.camT = clamp(S.actors[S.follow].x - PW / 2, 0, Math.max(0, B.w - PW));
  S.cam += (S.camT - S.cam) * Math.min(1, dt * 3.5);
  S.shake *= Math.pow(0.02, dt); S.flash *= Math.pow(0.03, dt);
  if (S.fade !== S.fadeT) { const d = S.fadeT - S.fade, st = Math.sign(d) * dt * S.fadeSp; S.fade = Math.abs(st) >= Math.abs(d) ? S.fadeT : S.fade + st; }
  if (S.mg && S.mg.update) S.mg.update(dt);
  updateDialog(dt);
  if (MODE === 'game' && Math.abs(G.inf - lastMuf) > 0.02) { lastMuf = G.inf; AU.setMuffle(G.inf * 0.45); }
  if (G.inf > 0.3 && MODE === 'game') { heartT -= dt; if (heartT <= 0) { heartT = 1.3 - G.inf * 0.5; if (AU.ten < 0.27) AU.sfx('heart'); } }
  S.beat = (S.beat || 0) * Math.pow(0.02, dt);
  if (MODE === 'game') { // музыка слышит, насколько близко опасность
    let d = S.mg && S.mg.danger ? S.mg.danger() : 0; const me = S.actors.maxim;
    if (me) for (const a of Object.values(S.actors)) if (a.ch === 'z' && a.vis && a.pose !== 'lie') d = Math.max(d, 0.55 * (1 - Math.abs(a.x - me.x) / 180));
    AU.tension(clamp(Math.max(d, S.dark != null ? 0.5 : 0, G.inf * 0.25, S.tens || 0), 0, 1));
  } else AU.tension(0);
  checkWaits();
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * (window.TSCALE || 1); last = now; T.real += dt;
  if (!paused) { T.now += dt; update(dt); }
  render(); if (WARM.length && !(S.mg && S.mg.update)) { const w = WARM.shift(); w[1] === -1 ? torsoCv(w[0]) : w[1] === -2 ? handCv(w[0]) : faceCv(w[0], w[1]); }
  requestAnimationFrame(frame);
}

// ---------------- диалоги ----------------
const BOX = $id('box'), FACE = $id('face'), FX = FACE.getContext('2d'), NAME = BOX.querySelector('.name'), TXT = BOX.querySelector('.txt');
FACE.width = FACE.height = 64;
let DLG = null;
const SPEEDS = [24, 42, 90];
function say(who, text, o = {}) {
  clearChoices();
  const sp = CH[who];
  BOX.classList.remove('hidden', 'nar', 'radio', 'done', 'voice'); if (who === 'voice') { BOX.classList.add('voice'); AU.sfx('mutter', 0.05, o.pan || 0); } else if (sp) AU.line(o.emo);
  if (!sp && who !== 'radio') BOX.classList.add('nar');
  if (who === 'radio') BOX.classList.add('radio');
  NAME.textContent = o.name || (sp ? sp.name : who === 'radio' ? 'Рация' : '');
  NAME.style.color = sp ? sp.color : who === 'radio' ? '#7affa0' : who === 'voice' ? '#b0484c' : '#a39aa3';
  DLG = { t0: T.now, who, text, n: 0, acc: 0, done: false, ok: false, o, bt: 0 };
  TXT.textContent = '';
  const a = S.actors[who]; if (a) { a.talk = 1; if (o.cam !== false && !S.follow) { const B = BGS[S.id]; if (a.x - S.cam < 50 || a.x - S.cam > PW - 50) camTo(a.x); } }
  drawFace(0);
  return until(() => DLG && DLG.ok).then(() => { if (a) a.talk = 0; DLG = null; });
}
// короткие обёртки
const nar = (t, o) => say(null, t, o);
function drawFace(t) {
  if (!DLG) return; FX.clearRect(0, 0, 64, 64);
  const who = DLG.who, sp = CH[who];
  if (sp) {
    const talking = !DLG.done ? [1, 0, 2, 0][Math.floor(t * 12) % 4] : 0;
    const blink = (T.now + (sp.h % 7)) % 4.2 < 0.12;
    const a = S.actors[who] || {};
    const p = portrait(who, Object.assign({ era: a.era || 'after', sick: a.sick, blood: a.blood, bandage: a.bandage }, DLG.o, { emo: DLG.o.emo || 'neutral', talk: talking, blink }));
    FX.drawImage(p, 0, 0); const tt = T.now - DLG.t0; if (DLG.o.turn && (tt > 0.7 && tt < 0.86 || tt > 0.98 && tt < 1.03)) corruptPortrait(FX);
  } else if (who === 'radio') { use(FX); FX.fillStyle = '#0c1410'; FX.fillRect(0, 0, 64, 64); R(16, 14, 32, 44, '#2e2e36'); R(20, 18, 24, 14, '#1e3a2a'); D(20, 18, 24, 14, '#7affa0', DLG.done ? 3 : 4 + Math.floor(Math.random() * 6)); for (let i = 0; i < 4; i++) R(20, 36 + i * 4, 24, 2, '#1a1a20'); R(40, 2, 2, 12, '#6a6a72'); }
}
function updateDialog(dt) {
  if (!DLG) return;
  if (!DLG.done) {
    const cps = SPEEDS[ST.speed] * (DLG.o.slow || DLG.who === 'voice' ? 0.5 : 1);
    DLG.acc += dt * cps;
    while (DLG.acc >= 1 && DLG.n < DLG.text.length) {
      DLG.acc -= 1; DLG.n++;
      const ch = DLG.text[DLG.n - 1];
      if ('.!?…'.includes(ch)) DLG.acc -= cps * 0.22; else if (ch === ',' || ch === '—') DLG.acc -= cps * 0.08;
      if (ch !== ' ' && DLG.n % 2 === 0) { const sp = CH[DLG.who]; if (DLG.who !== 'voice') AU.blip(sp ? sp.voice : DLG.who === 'radio' ? RADIO_VOICE : { f: 90, type: 'triangle', lp: 600, g: 0.025, j: 0.05 }); }
    }
    TXT.textContent = DLG.text.slice(0, DLG.n);
    if (DLG.n >= DLG.text.length) { DLG.done = true; BOX.classList.add('done'); }
  } else if (DLG.o.auto != null) { DLG.bt += dt; if (DLG.bt >= DLG.o.auto) DLG.ok = true; }
  drawFace(T.now);
}
function advance() {
  if (!DLG) return false;
  if (!DLG.done) { DLG.n = DLG.text.length; TXT.textContent = DLG.text; DLG.done = true; BOX.classList.add('done'); }
  else { DLG.ok = true; AU.sfx('tap'); }
  return true;
}
function hideBox() { BOX.classList.add('hidden'); }

// ---------------- выбор ----------------
const CHO = $id('choices'), TIMER = $id('timer'), TBAR = TIMER.querySelector('i');
function clearChoices() { CHO.innerHTML = ''; }
function choose(opts, o = {}) {
  opts = opts.map(x => typeof x === 'string' ? { t: x } : x).map((x, i) => Object.assign({ v: i }, x));
  clearChoices(); let picked = null;
  opts.forEach((op, i) => {
    const b = document.createElement('button'); b.className = 'ch' + (op.go ? ' go' : ''); b.innerHTML = '';
    b.appendChild(document.createTextNode(op.t)); if (op.sub) { const s = document.createElement('span'); s.className = 'sub'; s.textContent = op.sub; b.appendChild(s); }
    b.onclick = ev => { ev.stopPropagation(); if (picked) return; picked = op; b.classList.add('sel'); AU.sfx('choice'); vib(15); };
    CHO.appendChild(b);
  });
  let left = 0, total = 0;
  if (o.time) { total = left = o.time * (1 - G.inf * 0.35); TIMER.classList.remove('hidden'); }
  const start = T.now;
  return until(() => {
    if (o.cancel && o.cancel()) return { cancelled: 1 };
    if (o.time && !picked) { left = total - (T.now - start); TBAR.style.width = Math.max(0, left / total * 100) + '%'; if (left <= 0) picked = opts[o.def != null ? o.def : opts.length - 1]; }
    return picked;
  }).then(op => {
    TIMER.classList.add('hidden'); clearChoices();
    if (op.cancelled) return null;
    if (op.trust) G.trust += op.trust;
    if (op.mem) toast(op.mem, 'mem');
    if (op.flag) G.flags[op.flag] = op.fv != null ? op.fv : true;
    return op.v;
  });
}

// ---------------- подписи, подсказки, тосты, титры ----------------
function caps(list) { const c = $id('caps'); c.innerHTML = ''; if (!list) return; for (const it of [].concat(list)) { if (!it) continue; const d = document.createElement('div'); d.className = 'cap' + (it.dark ? ' dark' : ''); d.textContent = it.t; const st = d.style; st.left = (it.x != null ? it.x : 2) + '%'; st.top = (it.y != null ? it.y : 3) + '%'; if (it.w) st.maxWidth = it.w + '%'; c.appendChild(d); } }
function cap(t, o = {}) { caps(t ? [Object.assign({ t }, o)] : null); }
function setHint(t) { const h = $id('hint'); if (!t) { h.classList.add('hidden'); return; } h.textContent = t; h.classList.remove('hidden'); }
function toast(t, cls) { const d = document.createElement('div'); d.textContent = t; if (cls) d.className = cls; $id('toast').appendChild(d); setTimeout(() => d.remove(), 3300); if (cls === 'mem') AU.sfx('remember'); }
function title(a, b, dur = 4.6) { const el = $id('title'); el.querySelector('.t1').textContent = a; el.querySelector('.t2').textContent = b || ''; el.className = ''; void el.offsetWidth; el.className = 'on'; AU.sfx('swell'); return wait(dur).then(() => { el.className = 'hidden'; }); }

// ---------------- комикс-страница ----------------
// panels: [{x,y,w,h, draw:(pw,ph,t,o)=>..., o, cap, capPos}], показываются по очереди
function comic(panels, o = {}) {
  hideBox(); S.comic = { panels: panels.map(p => Object.assign({ shown: false, t0: 0 }, p)), bg: o.bg || '#0a080c' };
  return (async () => {
    for (const p of S.comic.panels) {
      p.shown = true; p.t0 = T.now; AU.sfx('page');
      if (p.cap) caps(S.comic.panels.filter(q => q.shown && q.cap).map(q => ({ t: q.cap, x: (q.x + 3) / PW * 100, y: (q.capY != null ? q.capY : q.y + 3) / PH * 100, w: Math.min(62, (q.w - 6) / PW * 100), dark: q.dark })));
      await (p.wait != null ? wait(p.wait) : tapWait(p.hold || 0.6));
    }
    if (!o.keep) { S.comic = null; caps(); }
  })();
}
function closeComic() { S.comic = null; caps(); }
function drawComic(ctx, t) {
  ctx.fillStyle = S.comic.bg; ctx.fillRect(0, 0, PW, PH);
  for (const p of S.comic.panels) {
    if (!p.shown) continue;
    const k = clamp((T.now - p.t0) / 0.25, 0, 1), off = Math.round((1 - k) * 8);
    if (!p.cv) { [p.cv, p.cx] = mk(p.w, p.h); }
    use(p.cx); p.cx.clearRect(0, 0, p.w, p.h); p.draw(p.w, p.h, t, p.o || {});
    use(ctx); R(p.x - 2, p.y - 2 + off, p.w + 4, p.h + 4, '#f4f0e8'); R(p.x - 1, p.y - 1 + off, p.w + 2, p.h + 2, '#0a080c');
    ctx.drawImage(p.cv, p.x, p.y + off);
  }
}
// панель-портрет: крупный план лица
function portPanel(id, o = {}) { return (pw, ph, t) => { VG(0, 0, pw, ph, o.bg1 || '#1e2640', o.bg2 || '#06080e'); const sc = Math.max(1, Math.floor(Math.min(pw, ph * 1.1) / 64)); const blink = (t % 4) < 0.12; const p = portrait(id, Object.assign({}, o, { blink: o.blink || blink })); $.drawImage(p, Math.round((pw - 64 * sc) / 2) + (o.dx || 0), ph - 64 * sc + (o.dy || 0), 64 * sc, 64 * sc); }; }
// панель-кадр текущей сцены (с освещением): центр (cx,cy) в мировых координатах, zoom
function scenePanel(cx, cy, zoom = 1) { return (pw, ph, t) => { const pc = $; const [c, x] = SNAP, B = BGS[S.id]; x.fillStyle = '#000'; x.fillRect(0, 0, PW, PH); const sv = S.cam; const cam = clamp(Math.round(cx - PW / 2), 0, Math.max(0, B.w - PW)); S.cam = cam; drawWorld(x, t); lightPass(x, S.e.amb || B.amb, (B.lights ? B.lights.call(B, t, S.e) : []).concat(S.e.extraLights || []).map(l => Object.assign({}, l, { x: l.x - cam }))); drawEmit(x, t); S.cam = sv; const sw = Math.round(pw / zoom), sh = Math.round(ph / zoom); const sx = clamp(Math.round(cx - cam - sw / 2), 0, PW - sw), sy = clamp(Math.round(cy - sh / 2), 0, PH - sh); use(pc); $.drawImage(c, sx, sy, sw, sh, 0, 0, pw, ph); }; }
const SNAP = mk(PW, PH);

// ---------------- ввод ----------------
const PTR = { down: false, x: 0, y: 0, px: 0, py: 0 };
function toLo(e) { const r = CV.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * PW, y: (e.clientY - r.top) / r.height * PH }; }
let tapFlag = 0;
function tapWait(min = 0) { const t0 = T.now, f0 = tapFlag; return until(() => T.now - t0 >= min && tapFlag !== f0); }
function onDown(e) {
  AU.unlock(); if (paused || MODE !== 'game') return;
  const p = toLo(e); PTR.down = true; PTR.x = PTR.px = p.x; PTR.y = PTR.py = p.y;
  if (S.mg && S.mg.down) { S.mg.down(p); return; }
  if (DLG) { advance(); return; }
  tapFlag++;
}
function onMove(e) { if (!PTR.down || paused) return; const p = toLo(e); const dx = p.x - PTR.px, dy = p.y - PTR.py; PTR.px = p.x; PTR.py = p.y; PTR.x = p.x; PTR.y = p.y; if (S.mg && S.mg.move) S.mg.move(p, dx, dy); }
function onUp(e) { if (!PTR.down) return; PTR.down = false; if (paused) return; const p = toLo(e); if (S.mg && S.mg.up) S.mg.up(p); }
STAGE.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
$id('dock').addEventListener('pointerdown', e => { AU.unlock(); if (paused || MODE !== 'game') return; if (e.target.closest('.ch')) return; if (S.mg && S.mg.dockOk && !DLG) { S.mg.down({ x: e.clientX / innerWidth * PW, y: PH / 2, dock: 1 }); PTR.down = true; PTR.px = PTR.x = PW / 2; PTR.py = PTR.y = PH / 2; return; } if (DLG) advance(); else if (!S.mg) tapFlag++; });
const KEYS = {};
addEventListener('keydown', e => { KEYS[e.key] = true; if (MODE !== 'game') return; if (e.key === 'Escape') { togglePause(); return; } if (paused) return;
  if (e.key === ' ' || e.key === 'Enter') { if (S.mg && S.mg.key) S.mg.key(e.key); else if (DLG) advance(); else tapFlag++; e.preventDefault(); }
  const n = parseInt(e.key); if (n >= 1 && n <= 9) { const b = CHO.querySelectorAll('.ch')[n - 1]; if (b) b.click(); } });
addEventListener('keyup', e => { KEYS[e.key] = false; });
for (const e of ['touchend', 'click']) document.addEventListener(e, () => { if (MODE !== 'boot') AU.unlock(); }, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { AU.sleep(document.hidden); if (document.hidden && MODE === 'game' && !paused) togglePause(); });

// ---------------- мини-игры ----------------
function runMG(mg) { mg.res = null; if (mg.dockOk == null) mg.dockOk = true; S.mg = mg; setHint(mg.hint); return until(() => mg.res !== null).then(() => { if (S.mg === mg) S.mg = null; setHint(null); return mg.res; }); }
const hard = () => 1 + G.inf * 0.6;
function bar(x, y, w, h, v, col = '#ffc060', bg = '#14121a') { R(x - 1, y - 1, w + 2, h + 2, '#f4f0e8'); R(x, y, w, h, bg); R(x, y, Math.round(w * clamp(v, 0, 1)), h, col); }

// 1) жми быстро
function mash(o = {}) { const need = o.need || 18, time = (o.time || 5) / hard(); let v = 0, t = 0;
  return runMG({ danger: () => clamp(0.5 + t / time * 0.6 - v * 0.35, 0.3, 1), hint: o.hint || 'Жми быстро!', down() { v += 1 / need; AU.sfx('hit'); shake(2); vib(10); if (o.onTap) o.onTap(v); },
    update(dt) { t += dt; v = Math.max(0, v - dt * (o.decay || 0.12) * hard()); if (v >= 1) this.res = true; else if (t >= time) this.res = false; },
    draw() { bar(60, 160, 200, 8, v); bar(60, 171, 200, 2, 1 - t / time, '#d4313c'); const s = 2 + (Math.floor(T.now * 8) % 2); R(160 - s, 140 - s, s * 2, s * 2, '#ffd070'); } }); }
// 2) кольцо: нажать вовремя
function rings(o = {}) { const n = o.n || 3, allow = o.allow != null ? o.allow : 1; let i = 0, hits = 0, miss = 0, t = 0, cur = null; const dur = (o.dur || 1.15) / hard();
  const spawn = () => { cur = { x: 90 + Math.random() * 140, y: 50 + Math.random() * 70, t: 0 }; };
  spawn();
  return runMG({ danger: () => 0.7 + miss * 0.2, hint: o.hint || 'Нажми, когда круг сожмётся!',
    down() { if (!cur) return; const k = cur.t / dur; if (Math.abs(k - 0.8) < 0.14) { hits++; AU.sfx(o.sfx || 'hit'); flash('#ffffff', 0.25); shake(3); } else { miss++; AU.sfx('whoosh'); } next(); },
    update(dt) { if (!cur) return; cur.t += dt; if (cur.t > dur) { miss++; next(); } },
    draw() { if (!cur) return; use(LX); const k = cur.t / dur, r = Math.round(36 * (1 - k) + 6); RING(cur.x, cur.y, 9, '#f4f0e8'); RING(cur.x, cur.y, 8, '#f4f0e8'); RING(cur.x, cur.y, r, Math.abs(k - 0.8) < 0.14 ? '#ffd070' : '#d4313c'); for (let j = 0; j < n; j++) R(140 + j * 8, 170, 6, 4, j < hits ? '#ffd070' : j < hits + miss ? '#d4313c' : '#3a3640'); } });
  function next() { i++; cur = null; if (miss > allow) { S.mg.res = false; return; } if (hits >= n) { S.mg.res = true; return; } setTimeout(() => { if (S.mg) spawn(); }, 250); }
}
// 3) равновесие
function balance(o = {}) { const time = o.time || 7; let v = 0, vel = 0, t = 0, push = 0;
  return runMG({ danger: () => 0.15 + Math.abs(v) * 0.85, hint: o.hint || 'Держи равновесие: касайся слева или справа', down(p) { push = p.x < PW / 2 ? -1 : 1; }, up() { push = 0; },
    update(dt) { t += dt; const dr = (o.drift || 1) * hard(); vel += (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.1 + 1) * 0.5 + (Math.random() - 0.5) * 2) * dr * dt + v * dt * 1.2; vel += push * dt * 2.4; if (KEYS.ArrowLeft) vel -= dt * 2.4; if (KEYS.ArrowRight) vel += dt * 2.4; vel *= Math.pow(0.15, dt); v += vel * dt; if (o.onV) o.onV(v); if (Math.abs(v) >= 1) this.res = false; else if (t >= time) this.res = true; },
    draw() { use(LX); const cx = 160, w = 110; R(cx - w - 1, 160, w * 2 + 2, 8, '#f4f0e8'); R(cx - w, 161, w * 2, 6, '#14121a'); R(cx - w * 0.35, 161, w * 0.7, 6, '#2e4a34'); const x = cx + v * w; R(x - 2, 156, 4, 14, Math.abs(v) > 0.65 ? '#d4313c' : '#ffd070'); bar(cx - w, 172, w * 2, 2, t / time, '#7affa0'); } }); }
// 4) уклонение в рамке
function dodge(o = {}) {
  const time = o.time || 10, kinds = o.kinds || ['hands'], bx = 100, by = 34, bw = 120, bh = 86; let hp = o.hp || 3, inv = 0, t = 0, sp = 0;
  const pl = { x: bx + bw / 2, y: by + bh / 2 }, hz = [];
  const add = k => {
    const lvl = (o.lvl || 1) * hard();
    if (k === 'hands') { const left = Math.random() < 0.5, y = by + 6 + Math.random() * (bh - 16); hz.push({ k, x: left ? bx : bx + bw, y, h: 7, len: 0, max: 40 + Math.random() * 50, dir: left ? 1 : -1, warn: 0.55 / lvl, t: 0 }); }
    if (k === 'debris') hz.push({ k, x: bx + 4 + Math.random() * (bw - 12), y: by - 8, w: 6 + Math.random() * 6, h: 5 + Math.random() * 5, vy: (40 + Math.random() * 40) * lvl, warn: 0.35, t: 0 });
    if (k === 'teeth') { const x = bx + 10 + Math.random() * (bw - 30); hz.push({ k, x, w: 18, gap: 0, warn: 0.6 / lvl, t: 0 }); }
    if (k === 'horde') { const gapY = by + 6 + Math.random() * (bh - 38); const left = Math.random() < 0.5; hz.push({ k, x: left ? bx - 10 : bx + bw + 2, gapY, dir: left ? 1 : -1, vx: (34 + Math.random() * 16) * lvl, t: 0 }); }
    if (k === 'glass') { hz.push({ k, x: bx + Math.random() * bw, y: by, vx: (Math.random() - 0.5) * 80, vy: 60 * lvl, t: 0 }); }
  };
  return runMG({ danger: () => clamp(0.55 + (1 - hp / (o.hp || 3)) * 0.45 + (inv > 0 ? 0.2 : 0), 0, 1), hint: o.hint || 'Веди огонёк пальцем — уклоняйся!',
    down() { }, move(p, dx, dy) { pl.x = clamp(pl.x + dx * 1.25, bx + 3, bx + bw - 4); pl.y = clamp(pl.y + dy * 1.25, by + 3, by + bh - 4); },
    update(dt) {
      t += dt; inv -= dt; sp -= dt;
      const kb = 70 * dt; if (KEYS.ArrowLeft) pl.x -= kb; if (KEYS.ArrowRight) pl.x += kb; if (KEYS.ArrowUp) pl.y -= kb; if (KEYS.ArrowDown) pl.y += kb; pl.x = clamp(pl.x, bx + 3, bx + bw - 4); pl.y = clamp(pl.y, by + 3, by + bh - 4);
      if (sp <= 0 && t < time - 0.6) { add(kinds[Math.floor(Math.random() * kinds.length)]); sp = (o.rate || 0.8) / ((o.lvl || 1) * hard()); }
      for (let i = hz.length - 1; i >= 0; i--) { const h = hz[i]; h.t += dt; let hit = false;
        if (h.k === 'hands') { if (h.t > h.warn) { const ph2 = h.t - h.warn; h.len = ph2 < 0.35 ? h.max * ph2 / 0.35 : ph2 < 0.6 ? h.max : Math.max(0, h.max * (1 - (ph2 - 0.6) / 0.3)); if (ph2 > 0.95) hz.splice(i, 1);
          const x0 = h.dir > 0 ? h.x : h.x - h.len, x1 = h.dir > 0 ? h.x + h.len : h.x; hit = pl.x > x0 && pl.x < x1 && pl.y > h.y - 1 && pl.y < h.y + h.h + 1; } }
        if (h.k === 'debris' && h.t > h.warn) { h.y += h.vy * dt; if (h.y > by + bh) hz.splice(i, 1); hit = pl.x > h.x - 1 && pl.x < h.x + h.w + 1 && pl.y > h.y - 1 && pl.y < h.y + h.h + 1; }
        if (h.k === 'teeth' && h.t > h.warn) { const ph2 = h.t - h.warn; h.gap = ph2 < 0.18 ? ph2 / 0.18 : ph2 < 0.45 ? 1 : Math.max(0, 1 - (ph2 - 0.45) / 0.2); if (ph2 > 0.7) hz.splice(i, 1); hit = h.gap > 0.6 && pl.x > h.x - 1 && pl.x < h.x + h.w + 1; }
        if (h.k === 'horde') { h.x += h.dir * h.vx * dt; if (h.x < bx - 20 || h.x > bx + bw + 20) hz.splice(i, 1); hit = Math.abs(pl.x - h.x) < 5 && !(pl.y > h.gapY && pl.y < h.gapY + 28); }
        if (h.k === 'glass') { h.x += h.vx * dt; h.y += h.vy * dt; if (h.y > by + bh) hz.splice(i, 1); hit = Math.abs(pl.x - h.x) < 3 && Math.abs(pl.y - h.y) < 3; }
        if (hit && inv <= 0) { hp--; inv = 1.0; AU.sfx('hurt'); shake(6); flash('#b0242c', 0.5); vib(120); if (hp <= 0) this.res = false; }
      }
      if (t >= time && this.res === null) this.res = true;
    },
    draw() {
      use(LX); LX.globalAlpha = 0.72; LX.fillStyle = '#05040a'; LX.fillRect(0, 0, PW, PH); LX.globalAlpha = 1;
      R(bx - 2, by - 2, bw + 4, bh + 4, '#f4f0e8'); R(bx, by, bw, bh, '#000');
      LX.save(); LX.beginPath(); LX.rect(bx, by, bw, bh); LX.clip();
      for (const h of hz) {
        if (h.k === 'hands') { if (h.t < h.warn) { if (Math.floor(h.t * 12) % 2) R(bx, h.y + 3, bw, 1, '#d4313c'); } else { const x0 = h.dir > 0 ? h.x : h.x - h.len; R(x0, h.y, h.len, h.h, '#9a9e86'); R(x0, h.y, h.len, 2, '#b8bca4'); const fx = h.dir > 0 ? h.x + h.len : h.x - h.len; R(fx - 3, h.y - 2, 6, h.h + 4, '#b8bca4'); for (let k = 0; k < 3; k++) R(fx + h.dir * 3, h.y - 1 + k * 3, 3 * h.dir, 2, '#b8bca4'); } }
        if (h.k === 'debris') { if (h.t < h.warn) { if (Math.floor(h.t * 12) % 2) R(h.x, by, h.w, 2, '#d4313c'); } else { R(h.x, h.y, h.w, h.h, '#7a6e64'); R(h.x, h.y, h.w, 1, '#a89a8c'); } }
        if (h.k === 'teeth') { if (h.t < h.warn) { if (Math.floor(h.t * 12) % 2) R(h.x, by, h.w, bh, 'rgba(212,49,60,0.25)'); } else { const g = h.gap * bh / 2; R(h.x, by, h.w, g, '#e8e0d0'); R(h.x, by + bh - g, h.w, g, '#e8e0d0'); for (let k = 0; k < h.w; k += 4) { R(h.x + k, by + g, 3, 3, '#e8e0d0'); R(h.x + k, by + bh - g - 3, 3, 3, '#e8e0d0'); } } }
        if (h.k === 'horde') { for (let y = by; y < by + bh; y += 9) { if (y > h.gapY - 6 && y < h.gapY + 28) continue; R(h.x - 3, y, 7, 8, '#6a6e5c'); P(h.x - 1, y + 3, '#d8f0ff'); P(h.x + 2, y + 3, '#d8f0ff'); } }
        if (h.k === 'glass') { L(h.x - 2, h.y - 2, h.x + 2, h.y + 2, '#c8e0f0'); }
      }
      LX.restore();
      if (inv <= 0 || Math.floor(T.now * 14) % 2) { R(pl.x - 2, pl.y - 1, 5, 3, '#ffd070'); R(pl.x - 1, pl.y - 2, 3, 5, '#ffd070'); P(pl.x, pl.y, '#ffffff'); glowAdd(LX, pl.x, pl.y, 8, '#ffb040', 0.5); }
      for (let i = 0; i < (o.hp || 3); i++) R(bx + i * 8, by - 9, 6, 5, i < hp ? '#d4313c' : '#3a3640');
      bar(bx + bw - 50, by - 8, 50, 3, 1 - t / time, '#f4f0e8');
    } });
}
// 5) стрельба из лука
function aim(o = {}) { // o.targets: id актёров-заражённых, идут к o.goal
  let cx = 160, cy = 90, t = 0, hold = 0, hits = 0, shots = o.ammo || 8;
  const tg = (o.targets || []).map(id => S.actors[id]).filter(Boolean), cans = (o.cans || []).map(c => Object.assign({ hit: 0, vy: 0, dx: 0 }, c));
  for (const a of tg) walk(a.id, o.goal, { speed: (o.speed || 10) * hard(), nowait: true });
  const need = tg.length + cans.length;
  return runMG({ danger: () => { let d = 0; for (const a of tg) if (a.vis) d = Math.max(d, 1 - Math.abs(a.x - o.goal) / 120); return tg.length ? 0.35 + d * 0.65 : 0; }, hint: o.hint || 'Веди прицел, отпусти — выстрел', pos: () => [cx, cy],
    down() { hold = 0.01; }, move(p, dx, dy) { cx = clamp(cx + dx * 1.1, 4, PW - 4); cy = clamp(cy + dy * 1.1, 4, PH - 4); },
    up() { if (!hold) return; const B = BGS[S.id], sx = cx + Math.sin(t * 2.3) * sw(), sy = cy + Math.cos(t * 1.7) * sw() * 0.7; hold = 0; shots--; AU.sfx('release');
      for (const c of cans) { if (c.hit) continue; const cx2 = c.x - Math.round(S.cam); if (Math.abs(sx - cx2) < 5 && Math.abs(sy - c.y) < 6) { c.hit = 1; c.vy = -60; c.dx = (Math.random() - 0.5) * 40; hits++; AU.sfx('metal'); break; } }
      for (const a of tg) { if (!a.vis || a.pose === 'lie') continue; const ax = a.x - Math.round(S.cam), fy = B.floor + a.yo; if (Math.abs(sx - ax) < 9 && sy > fy - 58 && sy < fy) { a.pose = 'lie'; a.walkTo = null; a.vis = false; hits++; AU.sfx('thunk'); flash('#ffffff', 0.2); S.decals.push({ x: a.x - 6, y: fy - 1, w: 12, h: 2, c: '#5a1418' }); break; } }
      if (hits >= need) setTimeout(() => { if (S.mg === this) this.res = true; }, 350); else if (shots <= 0) this.res = false; },
    update(dt) { t += dt; if (hold) hold += dt; for (const c of cans) if (c.hit) { c.vy += 200 * dt; c.y += c.vy * dt; c.x += c.dx * dt; } for (const a of tg) if (a.vis && Math.abs(a.x - o.goal) < 2) this.res = false; },
    draw() { use(LX); for (const c of cans) { const x = c.x - Math.round(S.cam); if (c.y < PH) { R(x - 2, c.y - 3, 5, 7, c.hit ? '#7a7a80' : '#c8ccd4'); R(x - 2, c.y - 1, 5, 2, '#c03030'); } } const s = sw(), sx = cx + Math.sin(t * 2.3) * s, sy = cy + Math.cos(t * 1.7) * s * 0.7; RING(sx, sy, 7, '#f4f0e8'); R(sx - 10, sy, 6, 1, '#f4f0e8'); R(sx + 5, sy, 6, 1, '#f4f0e8'); R(sx, sy - 10, 1, 6, '#f4f0e8'); R(sx, sy + 5, 1, 6, '#f4f0e8'); P(sx, sy, '#d4313c'); for (let i = 0; i < shots; i++) R(8 + i * 4, 170, 2, 6, '#d8d0c0'); } });
  function sw() { return (o.sway || 7) * hard() * (hold ? Math.max(0.25, 1 - hold * 0.7) : 1); }
}
// 6) ворот: крутить по кругу
function crank(o = {}) { const cx = o.cx || 250, cy = o.cy || 110, r = 26; let ang = null, prog = 0, t = 0, ev = 0; const need = (o.turns || 5) * Math.PI * 2, time = o.time || 0;
  let vp = null;
  return runMG({ hint: o.hint || 'Крути по кругу!', down(p) { vp = p.dock || Math.hypot(p.x - cx, p.y - cy) > 70 ? { x: cx + r, y: cy } : { x: p.x, y: p.y }; ang = Math.atan2(vp.y - cy, vp.x - cx); }, up() { ang = null; },
    move(p, dx, dy) { if (ang == null) return; vp.x += dx; vp.y += dy; const dd = Math.hypot(vp.x - cx, vp.y - cy); if (dd > 60) { vp.x = cx + (vp.x - cx) / dd * 60; vp.y = cy + (vp.y - cy) / dd * 60; } const a2 = Math.atan2(vp.y - cy, vp.x - cx); let d = a2 - ang; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; ang = a2; if (d > 0) { const old = prog; prog += d / hard(); if (Math.floor(old / 1.6) !== Math.floor(prog / 1.6)) AU.sfx('crank'); if (o.onP) o.onP(prog / need); } },
    key() { prog += 0.6; AU.sfx('crank'); if (o.onP) o.onP(prog / need); },
    update(dt) { t += dt; if (o.events) while (ev < o.events.length && prog / need >= o.events[ev].at) { o.events[ev].fn(); ev++; } if (prog >= need) this.res = true; else if (time && t > time) this.res = false; },
    draw() { use(LX); E(cx, cy, r + 3, r + 3, '#14121a'); RING(cx, cy, r + 3, '#f4f0e8'); const a = prog * 0.9; for (let i = 0; i < 4; i++) L(cx, cy, cx + Math.cos(a + i * 1.57) * r, cy + Math.sin(a + i * 1.57) * r, '#8a8e94'); E(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, 4, '#ffd070'); E(cx, cy, 4, 4, '#5a5a60');
      const da = Math.floor(T.now * 3) % 4; for (let i = 0; i < 3; i++) { const aa = -1.2 + (da + i) * 0.5; P(cx + Math.cos(aa) * (r + 8), cy + Math.sin(aa) * (r + 8), '#ffd070'); }
      bar(cx - 30, cy + r + 10, 60, 4, prog / need); if (time) bar(cx - 30, cy + r + 17, 60, 2, 1 - t / time, '#d4313c'); } }); }
// 7) скрытность: держи, чтобы идти; замри, когда смотрят
function stealth(o = {}) { const me = S.actors[o.who || 'maxim'], fol = o.follow ? S.actors[o.follow] : null; const W = o.watchers.map(id => ({ a: S.actors[id], st: 'away', t: 1.5 + Math.random() * 2 })); let moving = false, caught = 0;
  for (const w of W) w.a.dir = 1;
  S.follow = me.id; me.pose = 'crouch';
  return runMG({ danger: () => { let d = 0.1; for (const w of W) { const n = clamp(1 - Math.abs(w.a.x - me.x) / 200, 0, 1); d = Math.max(d, n * (w.st === 'look' ? 1 : w.st === 'turn' ? 0.75 : 0.4)); } return d; }, hint: o.hint || 'Держи — идти. Отпусти, когда обернутся!', down() { moving = true; }, up() { moving = false; },
    update(dt) {
      const go = moving || KEYS.ArrowRight; const sp = (o.speed || 26) * dt;
      if (go) { me.x += sp; me.dist += sp; me.walkTo = null; me.pose = 'walk'; me.dir = 1; if (fol) { fol.x = me.x - 16; fol.dist += sp; fol.pose = 'walk'; fol.dir = 1; } } else { me.pose = 'crouch'; if (fol) fol.pose = 'crouch'; }
      for (const w of W) { w.t -= dt * hard(); if (w.t <= 0) { if (w.st === 'away') { w.st = 'turn'; w.t = 0.75; AU.sfx('growl'); } else if (w.st === 'turn') { w.st = 'look'; w.t = 1.6 + Math.random() * 1.2; } else { w.st = 'away'; w.t = 1.6 + Math.random() * 2.4; } }
        const toward = me.x < w.a.x ? -1 : 1; w.a.dir = w.st === 'look' ? toward : -toward;
        if (w.st === 'look' && go && Math.abs(w.a.x - me.x) < 190) { caught += dt; if (caught > 0.15) this.res = false; } }
      if (me.x >= o.to) { me.pose = 'stand'; if (fol) fol.pose = 'stand'; this.res = true; }
    },
    draw() { use(LX); const cam = Math.round(S.cam), B = BGS[S.id]; for (const w of W) { const x = Math.round(w.a.x) - cam, y = B.floor - 74; if (w.st === 'turn') { R(x - 1, y - 6, 3, 5, '#ffd070'); R(x - 1, y, 3, 2, '#ffd070'); } if (w.st === 'look') { R(x - 2, y - 7, 4, 6, '#d4313c'); R(x - 2, y + 1, 4, 2, '#d4313c'); } }
      bar(60, 172, 200, 3, (me.x - o.from) / (o.to - o.from), '#7affa0'); } }); }
// 8) поиск с фонарём
function search(o = {}) { let lx_ = o.sx || 160, ly = o.sy || 100; const found = new Set(); const B = BGS[S.id];
  const upd = () => { const me = S.actors.maxim; const hx = me ? me.x - Math.round(S.cam) + me.dir * 6 : 160, hy = B.floor - 40; S.e.torch = { x: hx + Math.round(S.cam), y: hy, r: 150, c: '#eef4ff', i: 1, cone: { a: Math.atan2(ly - hy, lx_ - hx), s: 0.32 } }; if (me) me.dir = lx_ > hx ? 1 : -1; };
  upd();
  return runMG({ hint: o.hint || 'Веди фонарём. Нажми на предмет в луче.',
    down(p) { if (!p.dock) { lx_ = p.x; ly = p.y; upd(); } this.tap = p; this.mv = 0; }, move(p, dx, dy) { if (this.tap && this.tap.dock || p.x < 0 || p.x > PW || p.y < 0 || p.y > PH) { lx_ = clamp(lx_ + dx * 1.3, 0, PW); ly = clamp(ly + dy * 1.3, 0, PH); } else { lx_ = p.x; ly = p.y; } this.mv += Math.abs(dx) + Math.abs(dy); upd(); },
    up(p) { if (!this.tap || this.mv > 6) return; const q = this.tap.dock ? { x: lx_, y: ly } : p; const wx = q.x + Math.round(S.cam);
      for (const it of o.items) { if (Math.abs(wx - it.x) < 14 && Math.abs(q.y - it.y) < 14) { AU.sfx('pick'); if (it.good) { this.res = it.id || true; } else if (!found.has(it)) { found.add(it); toast(it.label); } return; } } },
    update(dt) { if (o.limit && (this.tt = (this.tt || 0) + dt) > o.limit) this.res = false; },
    draw() { use(LX); const cam = Math.round(S.cam); for (const it of o.items) { const x = it.x - cam, d = Math.hypot(x - lx_, it.y - ly); if (d < 34 && !found.has(it)) { const p = Math.floor(T.now * 4) % 2; P(x, it.y - 6 - p, '#ffffff'); P(x - 1, it.y - 5 - p, '#ffffff'); P(x + 1, it.y - 5 - p, '#ffffff'); } } } }); }
// 9) настройка радио
function tune(o = {}) { let f = 0.12, hold = 0, t = 0, stat = 0; const tg = o.target || 0.68;
  return runMG({ hint: o.hint || 'Веди пальцем влево-вправо — ищи голос в шуме', down() { }, move(p, dx) { f = clamp(f + dx / 220, 0, 1); },
    update(dt) { t += dt; if (KEYS.ArrowLeft) f -= dt * 0.25; if (KEYS.ArrowRight) f += dt * 0.25; f = clamp(f, 0, 1); const d = Math.abs(f - tg); stat -= dt; if (stat <= 0) { stat = 0.12 + d; if (d > 0.04) AU.sfx('static'); else AU.blip(RADIO_VOICE); } if (d < 0.035) { hold += dt; if (hold > 1.4) this.res = true; } else hold = Math.max(0, hold - dt * 2); if (o.onF) o.onF(d); },
    draw() { use(LX); const x0 = 40, w = 240, y = 132; R(x0 - 6, y - 10, w + 12, 42, '#1a1a20'); R(x0 - 6, y - 10, w + 12, 1, '#4a4a54'); R(x0, y, w, 12, '#2a3a2e'); for (let i = 0; i <= 24; i++) R(x0 + i * 10, y + (i % 4 ? 8 : 4), 1, i % 4 ? 4 : 8, '#7aa07a');
      const d = Math.abs(f - tg); for (let i = 0; i < w; i += 2) { const a = (d < 0.035 ? 2 : 2 + Math.random() * 10 * Math.min(1, d * 6)) * Math.sin(i * 0.3 + T.now * 20); P(x0 + i, y + 22 + a, d < 0.035 ? '#7affa0' : '#4a8a5a'); }
      R(x0 + f * w - 1, y - 6, 3, 22, '#d4313c'); bar(x0 + w - 40, y - 8, 40, 2, hold / 1.4, '#7affa0'); } }); }
// 10) удержание
function hold(o = {}) { let v = 0, h = false; const time = o.time || 2;
  return runMG({ hint: o.hint || 'Удерживай', down() { h = true; }, up() { h = false; }, key() { v += 0.2; },
    update(dt) { if (h || KEYS[' ']) v += dt / time; else v = Math.max(0, v - dt / time * (o.decay || 1.5)); if (o.onV) o.onV(v, h); if (v >= 1) this.res = true; },
    draw() { use(LX); const cx = o.x || 160, cy = o.y || 90; RING(cx, cy, 14, '#f4f0e8'); for (let i = 0; i < 40 * v; i++) { const a = -Math.PI / 2 + i / 40 * Math.PI * 2; R(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 2, 2, '#ffd070'); } } }); }
// 11) нажать на точку в мире
function tapAt(o) { const B = BGS[S.id]; const m = { x: o.x, y: o.y != null ? o.y : B.floor - 70 }; S.marks.push(m);
  return runMG({ hint: o.hint, dockOk: true, down(p) { const wx = p.x + Math.round(S.cam); if (Math.abs(wx - m.x) < 26 && Math.abs(p.y - m.y) < 40 || p.dock) { AU.sfx('pick'); this.res = true; } }, key() { this.res = true; } }).then(r => { S.marks = S.marks.filter(q => q !== m); return r; }); }
// 12) идти, удерживая
function walkHold(o) { const me = S.actors[o.who || 'maxim']; let h = false; S.follow = me.id;
  return runMG({ hint: o.hint != null ? o.hint : 'Удерживай, чтобы идти', down() { h = true; }, up() { h = false; },
    update(dt) { const go = h || KEYS.ArrowRight || KEYS[' ']; if (go) { const sp = (o.speed || 18) * dt * o.dir; me.x += sp; me.dist += Math.abs(sp); me.pose = 'walk'; me.dir = o.dir; me.walkTo = null; } else me.pose = 'stand'; if (o.onX) o.onX(me.x, go); if ((o.dir > 0 && me.x >= o.to) || (o.dir < 0 && me.x <= o.to)) { me.pose = 'stand'; this.res = true; } } }); }

// ---------------- исследование ----------------
// hot: [{id, x, label, kind:'talk'|'look'|'go', fn:async()=>{}, once, need:[ids], hidden:()=>bool}]
async function explore(o) {
  const me = act(o.who || 'maxim'); const done = new Set(o.done || []);
  while (true) {
    S.follow = me.id;
    const avail = o.hot.filter(h => !(h.hidden && h.hidden()) && !(h.once && done.has(h.id)) && (!h.need || h.need.every(n => done.has(n))));
    S.marks = avail.filter(h => !done.has(h.id) && h.kind !== 'go').map(h => ({ x: h.x, y: BGS[S.id].floor - (h.my || (S.actors[h.id] ? (CH[S.actors[h.id].ch] || { h: 60 }).h + 8 : 60)), c: h.kind === 'talk' ? '#ffffff' : '#ffd070' }));
    hideBox(); setHint(o.hint || 'Касайся людей и предметов — или выбери ниже');
    let picked = null;
    const btns = avail.map(h => ({ t: (h.kind === 'talk' ? 'Поговорить: ' : h.kind === 'go' ? '→ ' : 'Осмотреть: ') + h.label, v: h.id, go: h.kind === 'go', sub: done.has(h.id) && h.kind !== 'go' ? 'уже было' : '' }));
    S.mg = { res: null, down(p) { const wx = p.x + Math.round(S.cam); let best = null, bd = 26; for (const h of avail) { const d = Math.abs(h.x - wx); if (d < bd) { bd = d; best = h; } } if (best) { picked = best.id; AU.sfx('choice'); } else walk(me.id, clamp(wx, 12, BGS[S.id].w - 12), { nowait: true }); } };
    const v = await choose(btns, { cancel: () => picked != null });
    if (v != null) picked = v;
    S.mg = null; setHint(null); S.marks = [];
    const h = o.hot.find(q => q.id === picked); if (!h) continue;
    if (h.kind !== 'go' || h.walk) { const side = me.x < h.x ? -1 : 1, tx = h.x + side * (h.gap || 20); await walk(me.id, clamp(tx, 10, BGS[S.id].w - 10)); me.dir = h.x > me.x ? 1 : -1; const other = S.actors[h.id]; if (other && h.kind === 'talk' && !h.noFace) other.dir = me.x > other.x ? 1 : -1; }
    S.follow = null; camTo((me.x + h.x) / 2);
    const r = h.fn ? await h.fn() : null; done.add(h.id); hideBox();
    if (h.kind === 'go' || r === 'exit') return done;
  }
}

// ---------------- фото ----------------
function photo(id, t) {
  AU.sfx('shutter'); flash('#ffffff', 0.9);
  try { const [c, x] = mk(PW, PH); x.drawImage(LO, 0, 0); SAVE.photos[id] = { t, img: c.toDataURL('image/png') }; persist(); } catch (e) { }
  toast('Фото: ' + t, 'ph'); return wait(0.8);
}

// ---------------- смерть ----------------
// Проигрыш: удар — темнота — три последних удара сердца — и голос в рации, которому некому ответить.
// Повтор — с того же места.
let FAILW = null, LOSSES = 0;
const LAST_TIM = ['Макс! Рацию! Щёлкни, если слышишь. Два раза!', 'Макс?.. Все в машине. Тебя нет. Где ты?', 'Я не уеду без тебя. Слышишь? Щёлкни.'];
const LAST_SASHA = ['Макс?.. Макс, приём.', 'Я тебя не вижу. Щёлкни. Два раза. Просто чтобы я знала.', 'Ты сказал — без героизма. Ты обещал.', 'Я подожду. Я умею ждать. Только ответь.', 'Тут твои очки. Макс, почему тут твои очки?', 'Не оставляй меня считать дни одну.', 'Третий канал. Я на третьем канале. Я никуда не уйду.'];
async function fail(why, o = {}) {
  setHint(null); hideBox();
  if (o.kind !== null) await scare({ kind: o.kind || 'walker', how: o.how, d: 0.8 }); else { AU.sfx('boom'); shake(9); }
  S.fade = S.fadeT = 1; AU.hush(60, 0); AU.sfx('lastbeats', 0.25); await wait(1.5);
  const L_ = o.last ? [o.last] : CUR < 2 ? LAST_TIM : LAST_SASHA; AU.sfx('static'); showDeath(why, L_[LOSSES++ % L_.length], CUR < 2 ? 'Тимофей' : 'Саша');
  let go = false; FAILW = () => { go = true; };
  await until(() => go);
  FAILW = null; AU.sfx('ptt'); AU.sfx('ptt', 0.35); AU.unhush(); MODE = 'game'; screens(null); $id('pauseBtn').classList.remove('hidden');
  S.flash = 0; await fade(0, 2.2);
}
// ---------------- страх ----------------
function scare(o = {}) { // o.kind — кто, o.how — lunge | drop | side
  AU.unhush(); AU.sfx('shriek'); AU.stun(o.stun || 3.2); AU.bump(0.6); SCARE.t = T.now; SCARE.d = o.d || 1.0; SCARE.kind = o.kind || 'maw'; SCARE.how = o.how || 'lunge'; S.glitch = T.now + SCARE.d + 0.15; shake(12); vib([0, 90, 30, 260]); return wait(SCARE.d);
}
function dread(sec) { AU.hush(sec + 0.3, 0); return wait(sec); } // тишина перед ударом
function sting() { AU.sfx('stinger'); AU.bump(0.4); S.glitch = T.now + 0.18; shake(5); }
function glitch(d = 0.3) { S.glitch = T.now + d; AU.sfx('static'); }
function flicker(d = 1.4) { S.flick = T.now + d; AU.sfx('buzz'); AU.sfx('buzz', 0.35); AU.sfx('buzz', 0.8); }
// бормотание над заражёнными
const MUR = []; function clearMur() { for (const m of MUR) m.el.remove(); MUR.length = 0; }
function murmur(id, text, dur = 4) { const el = document.createElement('div'); el.className = 'mur'; el.textContent = text; $id('mur').appendChild(el); const a = S.actors[id]; MUR.push({ id, el, t1: T.now + dur }); if (a) AU.sfx('mutter', 0, clamp((a.x - S.cam - 160) / 180, -0.9, 0.9)); }
function tickMur() { for (let i = MUR.length - 1; i >= 0; i--) { const m = MUR[i], a = S.actors[m.id]; if (!a || T.now > m.t1) { m.el.remove(); MUR.splice(i, 1); continue; } m.el.style.left = clamp((a.x - S.cam) / PW * 100, 4, 96) + '%'; m.el.style.top = (BGS[S.id].floor + a.yo - 82) / PH * 100 + '%'; m.el.style.opacity = Math.min(1, (m.t1 - T.now) * 1.5); } }
// щелчки рации: два раза — «я здесь»
function clicks(o = {}) {
  const need = o.n || 2; let n = 0, led = 0, tt = 0; const pn = mk(96, 100);
  return runMG({ hint: o.hint != null ? o.hint : 'Нажми два раза — «я здесь»', down() { if (n >= need) return; n++; led = 0.22; AU.sfx('ptt'); vib(18); }, key() { this.down(); },
    update(dt) { led -= dt; if (n >= need) { tt += dt; if (tt > 0.55) this.res = true; } }, danger: () => 0,
    draw(ctx, t) { ctx.fillStyle = 'rgba(0,0,0,.62)'; ctx.fillRect(0, 0, PW, PH); use(pn[1]); CU.radioHand(96, 100, t, { on: led > 0, sleeve: o.sleeve }); use(ctx); R(110, 38, 100, 104, '#f4f0e8'); R(111, 39, 98, 102, '#0a080c'); ctx.drawImage(pn[0], 112, 40); if (led > 0) glowAdd(ctx, 160, 80, 44, '#7affa0', 0.4); for (let i = 0; i < need; i++) { R(152 + i * 12, 148, 6, 6, '#f4f0e8'); R(153 + i * 12, 149, 4, 4, i < n ? '#7affa0' : '#14121a'); } } });
}
// задержать дыхание: прижать палец и не отпускать, пока оно рядом
function breath(o = {}) {
  let h = false, t = 0, off = 0, st = 0, sn = 0; const time = o.time || 7, kind = o.kind || 'maw';
  const X = () => t < 1.6 ? lerp(-90, 118, sst(0, 1.6, t)) : t < 2.6 ? 118 : t < time - 2.6 ? lerp(118, 176, sst(2.6, 3.8, t)) : lerp(176, 440, sst(time - 2.4, time, t));
  return runMG({ hint: o.hint || 'Не дыши! Прижми палец и держи', dockOk: true, down() { h = true; }, up() { h = false; }, key() { h = true; }, danger: () => st ? 0.85 : 0.5,
    update(dt) { if (KEYS[' ']) h = true; if (!st) { if (h) { st = 1; setHint('Не дыши.'); AU.sfx('breath'); } return; } t += dt; if (!h) { off += dt; if (off > 0.4) { this.res = false; return; } } else off = Math.max(0, off - dt * 0.5);
      if (sn === 0 && t > 1.3) { sn = 1; AU.sfx('mutter', 0, -0.6); } if (sn === 1 && t > 2.9) { sn = 2; AU.sfx('sniff'); } if (sn === 2 && t > 4.1) { sn = 3; AU.sfx('breathclose'); if (o.onNear) o.onNear(); } if (t >= time) this.res = true; },
    draw(ctx, T_) { ctx.fillStyle = 'rgba(1,1,4,.93)'; ctx.fillRect(0, 0, PW, PH);
      if (st) { const x = X(), lean = sst(2.6, 4.2, t) * (1 - sst(time - 2.6, time - 1.6, t)); drawFaceBig(ctx, kind, x, 70 + Math.sin(T_ * 1.6) * 2, 0.86 + lean * 0.26, 0.12 + Math.max(0, Math.sin(T_ * 2.3)) * 0.13, { rot: -0.12 + lean * 0.3 + Math.sin(T_ * 0.9) * 0.03, body: 1 }); ctx.fillStyle = `rgba(1,1,5,${0.62 - lean * 0.3 + Math.random() * 0.05})`; ctx.fillRect(0, 0, PW, PH); }
      vignette(ctx, 0.75 + 0.2 * (t / time), '0,0,2'); use(ctx); const r = 11 - 7 * clamp(t / time, 0, 1); RING(160, 164, 12, h ? '#f4f0e8' : '#d4313c'); E(160, 164, Math.round(r), Math.round(r), h ? '#8fb4c8' : '#d4313c'); } });
}
// глазок: удерживать, чтобы смотреть
function peep(o = {}) {
  let h = false, p = 0, stage = 'door', prev = ''; const seq = [[0, 'on'], [2.0, 'off'], [2.5, 'far'], [3.9, 'off'], [4.5, 'mid'], [5.8, 'off'], [6.5, 'on'], [8.3, 'off'], [8.8, 'eye'], [10, 'end']];
  return runMG({ hint: o.hint || 'Удерживай — смотри в глазок', down() { h = true; }, up() { h = false; }, key() { p += 1; h = true; }, danger: () => stage === 'eye' ? 1 : stage === 'mid' ? 0.75 : stage === 'far' ? 0.55 : 0.3,
    update(dt) { if (KEYS[' ']) h = true; if (h) p += dt; let s = 'on'; for (const [a, b] of seq) if (p >= a) s = b; if (s === 'end') { this.res = true; return; } stage = s; if (s !== prev) { prev = s; if (s === 'off' || s === 'on') AU.sfx('buzz'); if (s === 'far') AU.sfx('stinger', 0, 0); if (s === 'mid') { AU.sfx('mutter'); } if (s === 'off' && p > 8) AU.hush(1.6, 0); if (s === 'eye') AU.sfx('breathclose'); } },
    draw(ctx, t) { drawPeep(ctx, h ? stage : 'door', t); if (!h) { use(ctx); RING(160, 88, 9, '#4a4238'); E(160, 88, 6, 6, '#17130f'); P(158, 86, '#8a7a5a'); } } });
}
// ---------------- музыка/эмбиент ----------------
const MOOD = { warm: 'warm', horror: 'dread', chase: 'panic', action: 'hunt', sad: 'grief', snow: 'quiet', stalk: 'uneasy', chip: 'menu' };
function mus(n, f) { AU.music(n ? MOOD[n] || n : null, f); } function amb(l) { AU.ambSet(l); } function sfx(n, d) { AU.sfx(n, d); }

// ---------------- запуск сегментов ----------------
let CUR = 0;
async function playFrom(i) {
  abortRun(); const my = RUN; MODE = 'game'; layout(); screens(null); $id('pauseBtn').classList.remove('hidden');
  for (let k = i; k < SEG.length; k++) {
    if (RUN !== my) return;
    CUR = k; SAVE.seg = k; SAVE.G = clone(G); const ch = SEG[k].ch; if (!SAVE.unlocked.includes(ch)) SAVE.unlocked.push(ch); persist();
    try { await SEG[k].fn(); }
    catch (e) { if (e === ABORT) return; if (e && e.death) { if (RUN === my) showDeath(e.why); return; } console.error(e); }
  }
}
function newGame(fromSeg = 0) { G = { flags: {}, trust: 0, inf: 0 }; if (fromSeg && SEG[fromSeg].pre) SEG[fromSeg].pre(); S.fade = 1; S.fadeT = 1; playFrom(fromSeg); }
function retry() { G = clone(SAVE.G || { flags: {}, trust: 0, inf: 0 }); S.fade = 1; S.fadeT = 1; playFrom(SAVE.seg || 0); }

// ---------------- экраны и меню ----------------
const SCREENS = ['menu', 'settings', 'chapters', 'gallery', 'photoView', 'pause', 'dead', 'ending', 'tapstart'];
let backTo = 'menu';
function screens(id) { for (const s of SCREENS) $id(s).classList.toggle('on', s === id); }
function menuScene() { scene('menu', {}, {}); S.snow = 50; act('sasha', { x: 176, dir: 1, pose: 'sit' }); act('maxim', { x: 197, dir: 1, pose: 'sit' }); }
function toMenu() { abortRun(); MODE = 'menu'; paused = false; $id('pauseBtn').classList.add('hidden'); G.inf = 0; menuScene(); S.fade = 1; S.fadeT = 0; layout(); screens('menu'); refreshMenu(); AU.unhush(); AU.music('menu'); AU.ambSet(['wind']); AU.setMuffle(0); }
function refreshMenu() { const c = $id('btnCont'); c.style.display = SAVE.seg != null && !SAVE.done ? '' : 'none'; let chp = CHAPTERS[0]; for (const q of CHAPTERS) if (q.seg <= (SAVE.seg || 0)) chp = q; $id('contSub').textContent = chp.t; const n = document.querySelector('#menu [data-a=new]'); n.textContent = 'Новая игра'; n.dataset.confirm = ''; }
function togglePause() { if (MODE !== 'game') return; paused = !paused; screens(paused ? 'pause' : null); AU.setMuffle(paused ? 0.6 : (G.inf || 0) * 0.5); }
function showDeath(why, last, who) { $id('deadLast').textContent = last ? '«' + last + '»' : ''; $id('deadWho').textContent = last ? who + ' · третий канал' : ''; $id('pauseBtn').classList.add('hidden'); $id('deadWhy').textContent = why || ''; screens('dead'); MODE = 'dead'; }
function openSettings(from) { backTo = from; screens('settings'); syncSettings(); }
function syncSettings() {
  $id('sMusic').value = ST.music; $id('sSfx').value = ST.sfx;
  document.querySelectorAll('#sSpeed button').forEach(b => b.classList.toggle('on', +b.dataset.v === ST.speed));
  $id('sShake').classList.toggle('on', ST.shake); $id('sVib').classList.toggle('on', ST.vib); $id('sBig').classList.toggle('on', ST.big); $id('sFx').classList.toggle('on', ST.fx);
  document.body.classList.toggle('big', ST.big); AU.setVolumes(ST.music / 100, ST.sfx / 100);
}
function openChapters() {
  const l = $id('chList'); l.innerHTML = '';
  CHAPTERS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'pbtn'; const ok = SAVE.unlocked.includes(i); b.disabled = !ok; b.innerHTML = ''; b.appendChild(document.createTextNode(ok ? c.t : '— закрыто —')); const s = document.createElement('small'); s.textContent = ok ? c.s : 'дойдите до этой главы'; b.appendChild(s);
    b.onclick = () => { AU.sfx('choice'); newGame(c.seg); }; l.appendChild(b); });
  screens('chapters');
}
function openGallery(from) {
  backTo = from; const g = $id('gal'); g.innerHTML = '';
  PHOTOS.forEach(([id, t], i) => { const p = SAVE.photos[id], d = document.createElement('div'); d.className = 'pol' + (p ? '' : ' lock'); d.style.setProperty('--r', ((i * 37) % 7 - 3) + 'deg');
    const im = document.createElement('img'); if (p && p.img) im.src = p.img; d.appendChild(im); const s = document.createElement('span'); s.textContent = p ? t : '???'; d.appendChild(s);
    if (p) d.onclick = () => { $id('pvImg').src = p.img || ''; $id('pvT').textContent = t; screens('photoView'); }; g.appendChild(d); });
  screens('gallery');
}
APP.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; AU.unlock(); AU.sfx('choice'); const a = b.dataset.a;
  if (a === 'continue') retry();
  if (a === 'new') { if (SAVE.seg != null && !SAVE.done && !b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Стереть прогресс? Ещё раз'; return; } SAVE.seg = null; SAVE.done = false; persist(); newGame(0); }
  if (a === 'chapters') openChapters();
  if (a === 'gallery') openGallery(MODE === 'game' || MODE === 'end' ? 'ending' : 'menu');
  if (a === 'settings') openSettings(paused ? 'pause' : 'menu');
  if (a === 'back') { if (backTo === 'pause') screens('pause'); else if (backTo === 'ending') screens('ending'); else screens('menu'); persist(); }
  if (a === 'resume') togglePause();
  if (a === 'restartSeg') { paused = false; retry(); }
  if (a === 'restartGame') { paused = false; newGame(0); }
  if (a === 'toMenu') toMenu();
  if (a === 'retry') { if (FAILW) FAILW(); else retry(); }
  if (a === 'wipe') { if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = 'Точно стереть? Ещё раз'; return; } localStorage.removeItem(KEY); SAVE = { seg: null, G: null, unlocked: [0], photos: {}, done: false, st: ST }; b.dataset.confirm = ''; b.textContent = 'Стереть сохранения'; toast('Сохранения стёрты'); }
});
$id('photoView').addEventListener('click', () => screens('gallery'));
$id('sMusic').oninput = e => { ST.music = +e.target.value; syncSettings(); };
$id('sSfx').oninput = e => { ST.sfx = +e.target.value; syncSettings(); AU.sfx('tap'); };
document.querySelectorAll('#sSpeed button').forEach(b => b.onclick = () => { ST.speed = +b.dataset.v; syncSettings(); });
$id('sShake').onclick = () => { ST.shake = !ST.shake; syncSettings(); };
$id('sVib').onclick = () => { ST.vib = !ST.vib; syncSettings(); vib(30); };
$id('sFx').onclick = () => { ST.fx = !ST.fx; syncSettings(); };
$id('sBig').onclick = () => { ST.big = !ST.big; syncSettings(); };
$id('pauseBtn').onclick = e => { e.stopPropagation(); togglePause(); };
$id('pauseBtn').addEventListener('pointerdown', e => e.stopPropagation());
$id('tapstart').addEventListener('click', () => { AU.unlock(); syncSettings(); toMenu(); });

// ---------------- финал ----------------
function showEnding(fates, stats) {
  MODE = 'end'; $id('pauseBtn').classList.add('hidden'); SAVE.done = true; persist();
  const f = $id('fates'); f.innerHTML = '';
  for (const [id, name, txt, emo] of fates) { const d = document.createElement('div'); d.className = 'fate'; const c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').drawImage(portrait(id, { emo: emo || 'neutral' }), 0, 0); d.appendChild(c); const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = name; const s = document.createElement('span'); s.textContent = txt; t.appendChild(b); t.appendChild(s); d.appendChild(t); f.appendChild(d); }
  $id('endStats').textContent = stats; screens('ending');
}

function boot() {
  AU.onHeart = v => { if (MODE === 'game') S.beat = v; }; warm('maw', 'neighbor');
  loadSave(); MODE = 'menu'; layout(); menuScene(); S.fade = 0;
  screens('tapstart'); requestAnimationFrame(frame);
  if (location.hash.startsWith('#seg')) { const n = parseInt(location.hash.slice(4)) || 0; AU.unlock(); syncSettings(); newGame(n); }
}
