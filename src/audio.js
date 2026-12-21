// ===================== AUDIO: синтез музыки, эмбиента и звуков =====================
const AU = (() => {
  let ctx = null, master, comp, limit, hot, mufA = 0, panTo = null, muffle, musicBus, sfxBus, ambBus, revIn, revOut, noiseBuf, brownBuf;
  const vol = { music: 0.7, sfx: 0.9 };
  const cache = {};
  let started = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.95;
    muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = 0.5;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.005; comp.release.value = 0.25;
    limit = ctx.createDynamicsCompressor(); limit.threshold.value = -4; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.12;
    master.connect(muffle); muffle.connect(comp); comp.connect(limit); limit.connect(ctx.destination);
    duckM = ctx.createGain(); duckM.connect(master); duckA = ctx.createGain(); duckA.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(duckM);
    sfxBus = ctx.createGain(); sfxBus.connect(master); hot = ctx.createGain(); hot.connect(limit); // hot — удары в обход компрессора
    ambBus = ctx.createGain(); ambBus.connect(duckA);
    // реверберация
    const conv = ctx.createConvolver(); conv.buffer = makeIR(3.4, 2.6);
    revIn = ctx.createGain(); revIn.gain.value = 1;
    revOut = ctx.createGain(); revOut.gain.value = 0.55;
    revIn.connect(conv); conv.connect(revOut); revOut.connect(master);
    noiseBuf = makeNoise(3, 'white');
    brownBuf = makeNoise(4, 'brown');
    applyVol();
    setInterval(tick, 40);
  }
  // iPhone: чтобы звук шёл и при выключенном звонке — сессия «воспроизведение» + неслышный зацикленный <audio> для старых iOS
  let quietEl = null;
  function keepAlive() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
    if (!quietEl) {
      const n = 4000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < 4; i++) b[o + i] = t.charCodeAt(i); };
      w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true);
      let t = ''; for (const c of b) t += String.fromCharCode(c); quietEl = new Audio('data:audio/wav;base64,' + btoa(t)); quietEl.loop = true;
    }
    if (quietEl.paused && !document.hidden) quietEl.play().catch(() => {});
  }
  function sleep(on) { if (!ctx) return; if (on) { if (quietEl) quietEl.pause(); ctx.suspend().catch(() => {}); } else unlock(); }
  function unlock() {
    init();
    if (!ctx) return;
    keepAlive(); if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); // 'suspended' и 'interrupted' (звонок, блокировка экрана)
    if (!started) { started = true; const b = ctx.createBuffer(1, 1, 22050); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); }
  }
  function applyVol() {
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(vol.music * 0.55, ctx.currentTime, 0.1);
    hot.gain.setTargetAtTime(vol.sfx * 0.85, ctx.currentTime, 0.1); sfxBus.gain.setTargetAtTime(vol.sfx, ctx.currentTime, 0.1);
    ambBus.gain.setTargetAtTime(vol.sfx * 0.7, ctx.currentTime, 0.1);
  }
  function setVolumes(m, s) { vol.music = m; vol.sfx = s; applyVol(); }
  function setMuffle(amount) { // 0 = чисто, 1 = глухо (инфекция)
    if (!ctx) return;
    mufA = amount; const f = 20000 * Math.pow(0.03, amount);
    muffle.frequency.setTargetAtTime(Math.max(400, f), ctx.currentTime, 0.4);
  }

  function makeIR(dur, decay) {
    const sr = ctx.sampleRate, len = Math.floor(sr * dur), b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < sr * 0.01 ? i / (sr * 0.01) : 1);
    }
    return b;
  }
  function makeNoise(dur, kind) {
    const sr = ctx.sampleRate, len = Math.floor(sr * dur), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function n2m(s) { const m = s.match(/^([A-G][#b]?)(-?\d)$/); return 12 * (parseInt(m[2]) + 1) + NOTE[m[1]]; }

  // ---------- базовые кирпичики ----------
  function out(dest, rev) {
    const g = ctx.createGain(); g.connect(dest || panTo || sfxBus);
    if (rev) { const s = ctx.createGain(); s.gain.value = rev; g.connect(s); s.connect(revIn); }
    return g;
  }
  function env(g, t, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold > 0) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function osc(type, f, t, dur, o = {}) {
    const os = ctx.createOscillator(); os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.detune) os.detune.value = o.detune;
    const g = ctx.createGain();
    env(g, t, o.a || 0.005, o.g || 0.3, o.h || 0, o.r || dur);
    let node = os;
    if (o.filter) { const f2 = ctx.createBiquadFilter(); f2.type = o.filter; f2.frequency.value = o.ff || 1000; f2.Q.value = o.q || 1; node.connect(f2); node = f2; }
    node.connect(g); g.connect(o.dest || out(null, o.rev));
    os.start(t); os.stop(t + (o.a || 0.005) + (o.h || 0) + (o.r || dur) + 0.05);
    return os;
  }
  function noise(t, dur, o = {}) {
    const s = ctx.createBufferSource(); s.buffer = o.brown ? brownBuf : noiseBuf;
    s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    const g = ctx.createGain(); env(g, t, o.a || 0.005, o.g || 0.3, o.h || 0, o.r || dur);
    s.connect(f); f.connect(g); g.connect(o.dest || out(null, o.rev));
    s.start(t, Math.random() * 2); s.stop(t + (o.a || 0.005) + (o.h || 0) + (o.r || dur) + 0.05);
    return s;
  }
  function buf(b, t, o = {}) {
    const s = ctx.createBufferSource(); s.buffer = b; if (o.rate) s.playbackRate.value = o.rate;
    const g = ctx.createGain(); g.gain.value = o.g || 0.3;
    let node = s;
    if (o.filter) { const f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.value = o.ff; node.connect(f); node = f; }
    if (o.pan !== undefined && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; node.connect(p); node = p; }
    node.connect(g); g.connect(o.dest || out(null, o.rev));
    s.start(t);
    return s;
  }
  // Карплус-Стронг: реалистичная гитарная струна
  function pluckBuf(midi, dur = 2.6, bright = 0.5) {
    const key = 'p' + midi + '_' + bright;
    if (cache[key]) return cache[key];
    const sr = ctx.sampleRate, len = Math.floor(sr * dur), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const N = Math.max(2, Math.round(sr / mtof(midi)));
    const ring = new Float32Array(N);
    for (let i = 0; i < N; i++) ring[i] = (Math.random() * 2 - 1) * (1 - bright * 0.5) + (i < N / 2 ? bright * 0.3 : -bright * 0.3);
    let idx = 0; const decay = 0.996 - (midi > 70 ? 0.003 : 0);
    for (let i = 0; i < len; i++) {
      const nx = (idx + 1) % N;
      const v = ring[idx];
      ring[idx] = decay * 0.5 * (ring[idx] + ring[nx]);
      d[i] = v * (i < 30 ? i / 30 : 1);
      idx = nx;
    }
    return cache[key] = b;
  }
  // фортепиано: аддитивный синтез с негармоничностью
  function pianoBuf(midi, dur = 3.2) {
    const key = 'pn' + midi;
    if (cache[key]) return cache[key];
    const sr = ctx.sampleRate, len = Math.floor(sr * dur), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const f = mtof(midi);
    const parts = [[1, 1, 1.0], [2, 0.45, 1.6], [3, 0.22, 2.4], [4, 0.12, 3.2], [5, 0.06, 4.5], [6, 0.03, 5.5]];
    const B = 0.0004;
    for (const [n, amp, dk] of parts) {
      const fn = f * n * Math.sqrt(1 + B * n * n);
      if (fn > sr / 2.2) continue;
      const w = 2 * Math.PI * fn / sr; const k = (1.2 + dk) / sr * (midi > 72 ? 1.6 : 1);
      for (let i = 0; i < len; i++) d[i] += amp * Math.sin(w * i) * Math.exp(-k * i * 2.2);
    }
    for (let i = 0; i < Math.min(len, 400); i++) d[i] *= i / 400 + (Math.random() - 0.5) * 0.02;
    let mx = 0; for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < len; i++) d[i] /= mx;
    return cache[key] = b;
  }
  function pluck(m, t, g = 0.25, dest, bright = 0.5) { buf(pluckBuf(m, 2.6, bright), t, { g, dest, filter: 'lowpass', ff: 3500 }); }
  function piano(m, t, g = 0.25, dest) { buf(pianoBuf(m), t, { g, dest }); }
  function strings(midis, t, dur, g = 0.06, dest, cutoff = 1400) {
    for (const m of midis) for (const dt of [-8, 0, 7]) {
      const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(m); os.detune.value = dt + (Math.random() - 0.5) * 4;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 4.8 + Math.random(); const lg = ctx.createGain(); lg.gain.value = 3; lfo.connect(lg); lg.connect(os.detune);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.7;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(g / 3, t + Math.min(1.2, dur * 0.35));
      gg.gain.setValueAtTime(g / 3, t + dur * 0.7); gg.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
      os.connect(f); f.connect(gg); gg.connect(dest);
      os.start(t); lfo.start(t); os.stop(t + dur + 0.8); lfo.stop(t + dur + 0.8);
    }
  }
  function cello(m, t, dur, g = 0.12, dest) {
    const os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(m);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain(); lg.gain.value = 5; lfo.connect(lg); lg.connect(os.detune);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 2;
    const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 300; f2.gain.value = 6;
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(g, t + 0.35);
    gg.gain.setValueAtTime(g, t + dur * 0.8); gg.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    os.connect(f); f.connect(f2); f2.connect(gg); gg.connect(dest);
    os.start(t); lfo.start(t); os.stop(t + dur + 0.5); lfo.stop(t + dur + 0.5);
  }
  function kick(t, g = 0.5, dest) { osc('sine', 130, t, 0.35, { to: 42, glide: 0.12, g, r: 0.35, dest }); noise(t, 0.02, { type: 'lowpass', f: 3000, g: g * 0.3, dest }); }
  function taiko(t, g = 0.6, dest) { osc('sine', 75, t, 0.9, { to: 48, glide: 0.4, g, r: 0.9, dest }); noise(t, 0.3, { type: 'lowpass', f: 300, g: g * 0.6, r: 0.3, dest, brown: true }); }

  // ---------- МУЗЫКА: живая партитура ----------
  // Не треки по кругу, а слои, которыми управляют опасность (tension), реплики (line) и тишина (hush).
  // Тема Тимофея: четыре фразы. Он всегда обрывает её на третьей — конец не помнит.
  const THEME = [[[69, 1], [74, 1], [76, .5], [77, 1.5]], [[76, 1], [72, 1], [74, 2]], [[69, 1], [74, 1], [76, .5], [81, 1.8]], [[79, 1], [77, .5], [76, .5], [74, 3]]];
  const FLAT = THEME.flat();
  const Dm = [50, 57, 62, 65], Bb = [46, 53, 58, 65], F_ = [53, 57, 60, 65], C_ = [48, 55, 60, 64], Gm = [43, 50, 58, 62], Am = [45, 52, 57, 60], Asus = [45, 52, 57, 62];
  const MOODS = {
    menu: { base: 0, react: 0, sub: .10, root: 36.7, pad: .05, cut: 520, ch: [Dm, Bb, F_, C_], chT: 9, auto: 'piano', gap: 3.5, g: .15, tempo: .82 },
    warm: { v: 2.1, base: 0, react: .3, sub: 0, root: 49, pad: .018, cut: 700, ch: [F_, C_, Dm, Bb], arp: .36, line: 'guitar', g: .1 },
    quiet: { v: 2, base: .06, react: .5, sub: .06, root: 41.2, pad: .02, cut: 420, ch: [Dm, Am, Bb, Asus], line: 'piano', sparse: 1, g: .1 },
    camp: { v: 1.9, base: 0, react: .4, sub: 0, root: 55, pad: .02, cut: 600, ch: [Am, F_, C_, Dm], arp: .46, line: 'guitar', sparse: 1, g: .1 },
    uneasy: { base: .2, react: .85, sub: .17, root: 34.6, pad: .03, cut: 300, ch: [[38, 45, 50, 51], [37, 44, 50, 56]], chT: 13, clus: .05, heart: 1, specks: 1, air: .05 },
    dread: { base: .4, react: .75, sub: .24, root: 32.7, pad: .045, cut: 340, ch: [[38, 44, 50, 51], [36, 43, 49, 50], [35, 41, 47, 53]], chT: 9, clus: .07, heart: 1, specks: 1, air: .08, glide: 2.6 },
    hunt: { base: .55, react: .8, sub: .2, root: 36.7, pad: .03, cut: 520, ch: [[38, 45, 50, 53], [34, 41, 46, 53], [37, 43, 49, 52]], chT: 4.5, clus: .06, heart: 1, pulse: [38, 38, 41, 44, 37], air: .05 },
    panic: { base: .72, react: 1, sub: .24, root: 38.9, pad: .035, cut: 700, ch: [[39, 45, 51, 52], [38, 44, 50, 56]], chT: 3, clus: .1, heart: 1, pulse: [39, 39, 45, 40, 51], air: .07 },
    grief: { base: 0, react: .2, sub: .05, root: 36.7, pad: .038, cut: 620, ch: [Dm, Bb, Gm, Asus, Dm, F_, C_, Asus], line: 'piano', cry: 1, g: .15, tempo: .7 },
    hope: { base: 0, react: .2, sub: .05, root: 43.7, pad: .045, cut: 950, ch: [F_, C_, Dm, Bb], line: 'piano', arp: .52, arpG: .07, g: .15, tempo: .85 },
    lullaby: { base: .3, react: .7, sub: .2, root: 34.6, pad: .02, cut: 300, ch: [[38, 45, 50, 51]], clus: .05, heart: 1, auto: 'box', gap: 2.2, g: .11, tempo: .62, air: .05 },
  };
  let cur = null, SCORE = null, ten = 0, live = 0, bumpV = 0, duckM, duckA, onHeart = null;
  const nx = { heart: 0, pulse: 0, hit: 0, speck: 0, auto: 0, chord: 0, arp: 0, line: 0 };
  function buildScore() {
    const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(musicBus); const send = ctx.createGain(); send.gain.value = 0.55; bus.connect(send); send.connect(revIn);
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, O = (type, f, to, det) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(); return o; };
    const s = { bus };
    s.subG = G(0, bus); s.s1 = O('sine', 36, s.subG); s.s2 = O('sine', 37, s.subG); s.s3 = O('triangle', 72, G(0.16, s.subG));
    s.padG = G(0, bus); s.padF = ctx.createBiquadFilter(); s.padF.type = 'lowpass'; s.padF.Q.value = 1.1; s.padF.connect(s.padG); s.pad = [0, 1, 2, 3].map(i => [O('sawtooth', 110, s.padF, -7 - i), O('sawtooth', 110, s.padF, 6 + i)]);
    s.cG = G(0, bus); const tr = G(0.6, s.cG); s.tr = O('sine', 6, G(0.4, tr.gain)); const cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1500; cf.Q.value = 0.8; cf.connect(tr); s.cl = [74, 75, 80, 81.4, 86.5].map(m => O('sawtooth', mtof(m), cf));
    s.airG = G(0, bus); s.airF = ctx.createBiquadFilter(); s.airF.type = 'bandpass'; s.airF.Q.value = 2.2; s.airF.frequency.value = 500; const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(s.airF); s.airF.connect(s.airG); n.start();
    s.wG = G(0, bus); O('sine', 3110, s.wG); O('sine', 3143, s.wG);
    return s;
  }
  function setChord(c, tc) { const t = ctx.currentTime; c.forEach((m, i) => SCORE.pad[i].forEach(o => o.frequency.setTargetAtTime(mtof(m), t, tc))); }
  function music(name, fade = 2.5) {
    if (!ctx) return; if (!SCORE) SCORE = buildScore();
    const m = MOODS[name] || null; if (cur && m && cur.name === name) return;
    const now = ctx.currentTime; cur = m ? { name, m, ci: 0, ph: cur && cur.ph || 0, ni: 0, fade: Math.max(0.05, fade / 3), at: now } : null;
    if (!m) cur = null; SCORE.rel = Math.max(0.04, fade / 4);
    if (m) { setChord(m.ch[0], m.glide || 0.5); nx.chord = now + (m.chT || 1e9); nx.auto = now + 1.6; nx.arp = now + 0.3; nx.speck = now + 4 + Math.random() * 5; nx.pulse = now + 0.1; nx.line = 0; }
  }
  const ss = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  function inst(kind, m, t, g, dur, o = {}) {
    const d = o.dest || SCORE.bus;
    if (kind === 'piano') buf(pianoBuf(m), t, { g, dest: d, rate: o.rate });
    else if (kind === 'guitar') buf(pluckBuf(m - 12, 2.6, 0.45), t, { g: g * 1.5, dest: d, filter: 'lowpass', ff: 2600 });
    else if (kind === 'box') buf(pluckBuf(m + 7, 2.6, 0.95), t, { g, dest: d, rate: 0.955 + Math.sin(t * 0.7) * 0.018 });
    else if (kind === 'cello') cello(m - 24, t, dur, g, d);
    else if (kind === 'whistle') whistle(m, t, dur, g, o);
  }
  function whistle(m, t, dur, g, o = {}) { // насвистывание: синус с вибрато, въезд в ноту, дыхание; radio — через динамик рации
    const f = mtof(m) * (o.det || 1), os = ctx.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime(f * 0.94, t); os.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.5, dur * 0.7)); v.connect(vg); vg.connect(os.frequency);
    const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(g, t + 0.06); gg.gain.setValueAtTime(g, t + dur * 0.72); gg.gain.linearRampToValueAtTime(0.0001, t + (o.cut ? dur * 0.74 : dur * 0.98));
    let dest = out(sfxBus, o.radio ? 0.12 : 0.6); if (o.radio) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1100; b.Q.value = 0.9; const w = ctx.createWaveShaper(); w.curve = shaper(); const wg = ctx.createGain(); wg.gain.value = 0.17; b.connect(w); w.connect(wg); wg.connect(dest); dest = b; noise(t, dur, { type: 'bandpass', f: 2400, q: 0.7, g: 0.016, a: 0.05, h: dur * 0.7, r: 0.1 }); }
    os.connect(gg); gg.connect(dest); os.start(t); v.start(t); os.stop(t + dur + 0.05); v.stop(t + dur + 0.05);
    noise(t, dur * 0.8, { type: 'bandpass', f: f * 2, q: 9, g: g * 0.22, a: 0.04, r: dur * 0.7, dest });
  }
  function theme(i, kind = 'piano', o = {}) { // сыграть фразу темы; возвращает длительность
    if (!ctx || ctx.state !== 'running') return 1.5; if (!SCORE) SCORE = buildScore();
    const b = 0.62 / (o.tempo || 1); let t = ctx.currentTime + (o.delay || 0) + 0.02, t0 = t; const ph = THEME[i % 4];
    ph.forEach(([m, l], k) => { const cut = o.cut && k === ph.length - 1; inst(kind, m + (o.tr || 0), t + (kind === 'piano' ? Math.random() * 0.02 : 0), (o.g || 0.15) * (k ? 1 : 1.12), l * b * (kind === 'piano' ? 1 : 0.94), Object.assign({}, o, { cut })); t += l * b * (cut ? 0.6 : 1); });
    return t - t0;
  }
  function themeNote(k, kind = 'whistle', o = {}) { if (!ctx || ctx.state !== 'running') return; if (!SCORE) SCORE = buildScore(); const n = FLAT[Math.min(k, FLAT.length - 1)]; inst(kind, n[0], ctx.currentTime + 0.02, o.g || 0.14, 0.5 + n[1] * 0.45, o); }
  // реплика персонажа двигает музыку: игрок читает — тема звучит, игрок молчит — тишина
  function line(emo) {
    if (!cur || !ctx || ctx.state !== 'running') return; const m = cur.m, now = ctx.currentTime;
    if (emo === 'scared' || emo === 'shout') bumpV = Math.min(0.5, bumpV + 0.22);
    if (!m.line || now < nx.line) return;
    cur.ci++; setChord(m.ch[cur.ci % m.ch.length], 0.45);
    const n = m.sparse ? 1 : emo === 'cry' || emo === 'pain' ? 3 : 2; let t = now + 0.12; const b = 0.62 / (m.tempo || 1);
    for (let k = 0; k < n; k++) { const q = FLAT[cur.ni % FLAT.length]; cur.ni++; inst(m.line, q[0], t, m.g * (0.75 + Math.random() * 0.3), q[1] * b); t += q[1] * b; }
    if (m.cry && (emo === 'cry' || emo === 'pain')) cello(m.ch[cur.ci % m.ch.length][2], now + 0.2, 3.2, 0.09, SCORE.bus);
    nx.line = now + Math.max(1.7, t - now - 0.3);
  }
  function hush(sec = 1.5, depth = 0, ambToo = true) { // всё замирает — и возвращается
    if (!ctx) return; const t = ctx.currentTime; for (const g of ambToo ? [duckM, duckA] : [duckM]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(depth, t, 0.07); g.gain.setTargetAtTime(1, t + sec, 1.1); }
  }
  function unhush() { if (!ctx) return; const t = ctx.currentTime; for (const g of [duckM, duckA]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(1, t, 0.03); } }
  function stun(sec = 3.5) { // контузия после удара: глухо и звон
    if (!ctx) return; const t = ctx.currentTime, f = muffle.frequency; const back = 20000 * Math.pow(0.03, mufA); f.cancelScheduledValues(t); f.setTargetAtTime(520, t + 0.75, 0.08); f.setTargetAtTime(Math.max(400, back), t + 1.3, sec / 3); osc('sine', 4100, t + 0.6, sec, { g: 0.022, a: 0.2, r: sec });
  }
  function tension(v) { live = v; }
  function bump(v) { bumpV = Math.min(0.7, bumpV + v); }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime; ambTick(now); if (!SCORE) return;
    const m = cur && cur.m, s = SCORE, P = (p, v, tc) => p.setTargetAtTime(v, now, tc);
    bumpV *= 0.985; const tgt = m ? Math.min(1, m.base + (1 - m.base) * Math.min(1, live + bumpV) * m.react) : 0; ten += (tgt - ten) * (tgt > ten ? 0.11 : 0.02);
    const tc = m ? 0.35 : s.rel || 0.5; if (m) P(s.bus.gain, m.clus ? 0.38 + ten * 0.62 : m.v || 1, 0.4);
    P(s.subG.gain, m ? m.sub * (0.5 + ten * 0.8) : 0, tc); if (m) { P(s.s1.frequency, m.root * (1 + ten * 0.05), 0.5); P(s.s2.frequency, m.root * (1 + ten * 0.05) + 0.35 + ten * 5.5, 0.5); P(s.s3.frequency, m.root * 2.01, 0.5); }
    P(s.padG.gain, m ? m.pad * (1 + ten * 0.4) : 0, m ? 0.8 : tc); if (m) P(s.padF.frequency, m.cut * (1 + ten * 2.4), 0.25);
    P(s.cG.gain, m && m.clus ? m.clus * ss(0.42, 1, ten) : 0, tc); P(s.tr.frequency, 4 + ten * 9, 0.2); s.cl.forEach((o, i) => P(o.detune, (ten - 0.5) * (i % 2 ? 90 : -60), 0.4));
    const br = Math.sin(now * (1.1 + ten * 1.9)); P(s.airG.gain, m && m.air ? m.air * Math.max(0, br) * (0.4 + ten) : 0, 0.12); P(s.airF.frequency, 380 + 420 * Math.max(0, br) + ten * 500, 0.15); P(s.wG.gain, m && m.clus ? 0.011 * ss(0.82, 1, ten) : 0, 0.3);
    if (!m) return; const D = s.bus;
    if (now > nx.chord) { cur.ci++; setChord(m.ch[cur.ci % m.ch.length], m.glide || 0.7); nx.chord = now + m.chT * (1.15 - ten * 0.5) * (0.8 + Math.random() * 0.4); }
    if (m.heart && ten > 0.27 && now > nx.heart) { const g = 0.12 + ten * 0.42; osc('sine', 58, now + 0.01, 0.16, { to: 40, g, r: 0.16, dest: D }); osc('sine', 50, now + 0.2 - ten * 0.05, 0.18, { to: 36, g: g * 0.65, r: 0.18, dest: D }); nx.heart = now + 60 / (46 + ten * 92); if (onHeart) onHeart(ten); }
    if (m.pulse && now > nx.pulse) { // смычковый пульс: сбивается и дышит, а не стучит по сетке
      if (cur.hole > 0) cur.hole--; else { if (Math.random() < 0.1) cur.hole = 2 + Math.floor(Math.random() * 3); const n = m.pulse[Math.floor(Math.random() * m.pulse.length)], ac = Math.random() < 0.28; for (const dt of [0, 9]) osc('sawtooth', mtof(n + (ac ? 12 : 0)), now + 0.01, 0.1, { g: (0.05 + ten * 0.06) * (ac ? 1.4 : 1), a: 0.012, r: 0.11, filter: 'lowpass', ff: 420 + ten * 1300, detune: dt, dest: D }); noise(now + 0.01, 0.03, { type: 'bandpass', f: 1900, q: 1, g: 0.02 + ten * 0.03, r: 0.03, dest: D }); }
      nx.pulse = now + (0.36 - ten * 0.2) * (0.94 + Math.random() * 0.12); }
    if (m.pulse && ten > 0.7 && now > nx.hit) { taiko(now + 0.01, 0.28 + ten * 0.3, D); nx.hit = now + 0.7 + Math.random() * 1.9; }
    if (m.specks && now > nx.speck) { const r = Math.random();
      if (r < 0.3) { const f = 380 + Math.random() * 500; [1, 1.41, 2.09, 2.83].forEach((k, i) => osc('sine', f * k, now, 3.4, { g: 0.018 / (i * 0.6 + 1), a: 1.5, r: 2.4, dest: D })); }
      else if (r < 0.55) { [25, 26, 32].forEach(n => piano(n, now, 0.2, D)); }
      else if (r < 0.8) osc('sawtooth', mtof(88), now, 3, { to: mtof(81), glide: 3, g: 0.018, a: 1.6, r: 1.6, filter: 'bandpass', ff: 2300, q: 6, dest: D });
      else theme(Math.floor(Math.random() * 3), 'box', { g: 0.035, tempo: 0.5 });
      nx.speck = now + (6 + Math.random() * 9) * (1.2 - ten * 0.6); }
    if (m.auto && now > nx.auto) { const d = theme(cur.ph++, m.auto, { g: m.g, tempo: m.tempo }); nx.auto = now + d + m.gap * (0.6 + Math.random() * 0.8); }
    if (m.arp && now > nx.arp) { const c = m.ch[cur.ci % m.ch.length], k = cur.ak = ((cur.ak || 0) + 1) % 8; if (k === 1 && !m.chT) { if (cur.at + 3 < now && Math.random() < 0.7) { cur.ci++; setChord(m.ch[cur.ci % m.ch.length], 0.6); } } if (k === 1 || Math.random() < 0.72) buf(pluckBuf(k === 1 ? c[0] : c[[0, 1, 2, 3, 2, 1, 3, 2][k]] + (Math.random() < 0.15 ? 12 : 0), 2.6, 0.4), now + 0.01, { g: (m.arpG || 0.12) * (k === 1 ? 1.5 : 0.6 + Math.random() * 0.5), dest: D, filter: 'lowpass', ff: 2600 }); nx.arp = now + m.arp * (0.95 + Math.random() * 0.12) * (k === 0 ? 1.35 : 1); }
  }

  // ---------- ЭМБИЕНТ ----------
  const amb = {}; // name -> {g, nodes, ev}
  function ambSet(list) { // list: массив имён, остальные затухают
    if (!ctx) return;
    const want = new Set(list || []);
    for (const k of Object.keys(amb)) if (!want.has(k)) { const a = amb[k]; a.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8); setTimeout(() => { a.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); a.g.disconnect(); }, 4000); delete amb[k]; }
    for (const k of want) if (!amb[k]) startAmb(k);
  }
  function loopNoise(g, o) {
    const s = ctx.createBufferSource(); s.buffer = o.brown ? brownBuf : noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.value = o.f; f.Q.value = o.q || 0.7;
    const gg = ctx.createGain(); gg.gain.value = o.g;
    s.connect(f); f.connect(gg); gg.connect(g); s.start(0, Math.random() * 3);
    if (o.lfo) { const l = ctx.createOscillator(); l.frequency.value = o.lfo; const lg = ctx.createGain(); lg.gain.value = o.lfoAmt; l.connect(lg); lg.connect(o.lfoTarget === 'f' ? f.frequency : gg.gain); l.start(); return [s, l]; }
    return [s];
  }
  function startAmb(k) {
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(ambBus); g.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
    let nodes = [];
    if (k === 'wind') { nodes = [...loopNoise(g, { brown: true, f: 500, g: 0.5, lfo: 0.13, lfoAmt: 300, lfoTarget: 'f' }), ...loopNoise(g, { type: 'bandpass', f: 1200, q: 3, g: 0.04, lfo: 0.21, lfoAmt: 0.03 })]; }
    if (k === 'fire') { nodes = loopNoise(g, { brown: true, f: 250, g: 0.35 }); }
    if (k === 'hum') { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 100; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; const gg = ctx.createGain(); gg.gain.value = 0.025; o.connect(f); f.connect(gg); gg.connect(g); o.start(); nodes = [o, ...loopNoise(g, { type: 'highpass', f: 5000, g: 0.008 })]; }
    if (k === 'river') { nodes = [...loopNoise(g, { type: 'bandpass', f: 700, q: 0.6, g: 0.25, lfo: 0.3, lfoAmt: 0.08 }), ...loopNoise(g, { type: 'highpass', f: 3000, g: 0.03 })]; }
    if (k === 'horde') { nodes = loopNoise(g, { brown: true, f: 400, g: 0.25 }); }
    if (k === 'creep') { nodes = loopNoise(g, { brown: true, f: 90, g: 0.35, lfo: 0.07, lfoAmt: 0.15 }); }
    if (k === 'room') { nodes = loopNoise(g, { brown: true, f: 180, g: 0.18 }); }
    if (k === 'static') { nodes = loopNoise(g, { type: 'bandpass', f: 2600, q: 0.8, g: 0.06 }); }
    if (k === 'party') { nodes = loopNoise(g, { type: 'bandpass', f: 600, q: 0.5, g: 0.05, lfo: 0.4, lfoAmt: 0.02 }); }
    if (k === 'car') { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 38; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; const gg = ctx.createGain(); gg.gain.value = 0.25; o.connect(f); f.connect(gg); gg.connect(g); o.start(); nodes = [o, ...loopNoise(g, { brown: true, f: 300, g: 0.3 })]; }
    amb[k] = { g, nodes, next: ctx.currentTime + 1 };
  }
  function ambTick(now) {
    for (const k in amb) {
      const a = amb[k]; if (now < a.next) continue;
      if (k === 'fire') { for (let i = 0; i < 3; i++) noise(now + Math.random() * 0.2, 0.02, { type: 'highpass', f: 2000 + Math.random() * 3000, g: 0.05 + Math.random() * 0.1, r: 0.02, dest: a.g }); a.next = now + 0.05 + Math.random() * 0.25; }
      else if (k === 'horde') { growl(now, { g: 0.06 + Math.random() * 0.06, dest: a.g, pitch: 0.8 + Math.random() * 0.5 }); a.next = now + 0.3 + Math.random() * 0.8; }
      else if (k === 'wind') { if (Math.random() < 0.3) noise(now, 2.5, { brown: true, type: 'lowpass', f: 300, to: 900, a: 1.2, g: 0.3, r: 1.3, dest: a.g }); a.next = now + 3 + Math.random() * 4; }
      else if (k === 'hum') { if (Math.random() < 0.4) noise(now, 0.06, { type: 'highpass', f: 4000, g: 0.03, dest: a.g }); a.next = now + 0.5 + Math.random() * 2; }
      else if (k === 'party') { if (Math.random() < 0.5) babble(now, 0.035, a.g); a.next = now + 0.6 + Math.random() * 1.5; }
      else if (k === 'static') { noise(now, 0.03, { type: 'highpass', f: 3000, g: 0.05, dest: a.g }); a.next = now + 0.05 + Math.random() * 0.3; }
      else if (k === 'creep') { // случайные жуткие звуки вдалеке
        const r = Math.random(), pan = Math.random() * 2 - 1, D = a.g;
        if (r < 0.22) for (let i = 0; i < 6; i++) noise(now + i * 0.12, 0.1, { type: 'bandpass', f: 1800 + Math.random() * 2500, q: 7, g: 0.035, a: 0.03, r: 0.1, dest: D });
        else if (r < 0.42) [0, 0.45, 0.75].forEach(d => osc('sine', 100, now + d, 0.25, { to: 55, g: 0.22, r: 0.25, dest: D }));
        else if (r < 0.62) for (let i = 0; i < 3; i++) osc('sine', 1700 + Math.random() * 600, now + i * (0.6 + Math.random()), 0.1, { to: 800, g: 0.05, r: 0.1, dest: D });
        else if (r < 0.8) osc('sawtooth', 460, now, 1.4, { to: 290, glide: 1.4, g: 0.03, a: 0.1, r: 1.2, filter: 'lowpass', ff: 700, dest: D });
        else growl(now, { g: 0.07, dest: D, pitch: 0.7 });
        a.next = now + 7 + Math.random() * 9;
      }
      else a.next = now + 5;
    }
  }
  function babble(t, g, dest) { // далёкие голоса на фоне
    const n = 3 + Math.floor(Math.random() * 4); let tt = t; const base = 140 + Math.random() * 120;
    for (let i = 0; i < n; i++) { const d = 0.08 + Math.random() * 0.12; osc('sawtooth', base * (0.9 + Math.random() * 0.3), tt, d, { g, r: d, filter: 'bandpass', ff: 700 + Math.random() * 600, q: 3, dest }); tt += d + 0.03; }
  }

  // ---------- ЗВУКИ ----------
  function growl(t, o = {}) {
    const dur = 0.7 + Math.random() * 0.8, p = o.pitch || 1;
    const s = ctx.createOscillator(); s.type = 'sawtooth';
    s.frequency.setValueAtTime(85 * p, t); s.frequency.linearRampToValueAtTime(120 * p, t + dur * 0.3); s.frequency.linearRampToValueAtTime(70 * p, t + dur);
    const j = ctx.createOscillator(); j.type = 'square'; j.frequency.value = 23 + Math.random() * 10; const jg = ctx.createGain(); jg.gain.value = 18 * p; j.connect(jg); jg.connect(s.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 520; f1.Q.value = 4;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1300; f2.Q.value = 5;
    const g = ctx.createGain(); env(g, t, 0.08, o.g || 0.35, dur * 0.5, dur * 0.5);
    s.connect(f1); s.connect(f2); f1.connect(g); f2.connect(g); g.connect(o.dest || out(null, 0.3));
    s.start(t); j.start(t); s.stop(t + dur + 0.2); j.stop(t + dur + 0.2);
    noise(t, dur, { type: 'bandpass', f: 900, q: 1.5, g: (o.g || 0.35) * 0.4, a: 0.1, r: dur, dest: o.dest });
  }
  const shaper = (() => { let c = null; return () => { if (c) return c; const n = 1024; c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; c[i] = Math.tanh(x * 6); } return c; }; })();
  const SFX = {
    stinger(t) { // короткий укол
      [60, 61, 66, 67, 72, 73, 78].forEach(m => osc('sawtooth', mtof(m), t, 1.6, { g: 0.06, a: 0.008, r: 1.6, filter: 'lowpass', ff: 3800, rev: 0.6 }));
      osc('sawtooth', 2200, t, 0.9, { to: 900, g: 0.06, r: 0.9, filter: 'bandpass', ff: 2600, q: 4, rev: 0.6 });
      noise(t, 0.7, { type: 'highpass', f: 1400, g: 0.4, r: 0.7, rev: 0.5 }); osc('sine', 62, t, 1.5, { to: 28, g: 0.9, r: 1.5 });
    },
    shriek(t) { // крик в лицо: удар, разорванный голос, металл — и пустота
      panTo = hot;
      osc('sine', 95, t, 1.3, { to: 24, glide: 0.5, g: 1, r: 1.3 }); noise(t, 0.09, { type: 'lowpass', f: 5000, g: 0.9, r: 0.09 }); noise(t, 0.9, { type: 'bandpass', f: 3200, to: 1200, q: 0.7, g: 0.34, r: 0.9, rev: 0.4 });
      const mixG = ctx.createGain(); env(mixG, t, 0.012, 1.5, 0.62, 0.35); mixG.connect(out(null, 0.5)); const ws = ctx.createWaveShaper(); ws.curve = shaper();
      [[900, 5, 1], [1650, 7, 0.9], [2900, 8, 0.7], [4100, 9, 0.35]].forEach(([f, q, a]) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.linearRampToValueAtTime(f * 1.12, t + 0.2); b.Q.value = q; const g = ctx.createGain(); g.gain.value = a; ws.connect(b); b.connect(g); g.connect(mixG); });
      const am = ctx.createGain(); am.gain.value = 0.5; am.connect(ws); const ao = ctx.createOscillator(); ao.type = 'square'; ao.frequency.setValueAtTime(58, t); ao.frequency.linearRampToValueAtTime(83, t + 0.9); const ag = ctx.createGain(); ag.gain.value = 0.35; ao.connect(ag); ag.connect(am.gain); ao.start(t); ao.stop(t + 1.2);
      [1, 1.06, 1.49].forEach((k, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; const b = (430 + Math.random() * 60) * k; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * 2.3, t + 0.13); for (let q = 0; q < 12; q++) o.frequency.linearRampToValueAtTime(b * (1.9 + Math.random() * 0.75), t + 0.19 + q * 0.065); o.frequency.linearRampToValueAtTime(b * 1.1, t + 1.1); o.connect(am); o.start(t); o.stop(t + 1.15); });
      [1174, 1244, 1661, 2217, 2489].forEach(f => osc('sawtooth', f, t, 1.1, { to: f * 1.07, g: 0.05, a: 0.004, r: 1.1, filter: 'highpass', ff: 900, rev: 0.6 }));
    },
    mutter(t) { // бормотание: почти слова
      const n = 5 + Math.floor(Math.random() * 4); let tt = t; const b = 78 + Math.random() * 34;
      for (let i = 0; i < n; i++) { const d = 0.12 + Math.random() * 0.2; osc('sawtooth', b * (0.92 + Math.random() * 0.2), tt, d, { to: b * 0.85, g: 0.13, a: 0.03, r: d, filter: 'bandpass', ff: [450, 700, 1100, 850][i % 4], q: 3.5, rev: 0.5 }); noise(tt, d, { type: 'bandpass', f: 1400 + Math.random() * 1500, q: 4, g: 0.035, a: 0.03, r: d, rev: 0.4 }); tt += d + 0.04 + (Math.random() < 0.25 ? 0.25 : 0); }
    },
    sniff(t) { [0, 0.22, 0.4].forEach(d => noise(t + d, 0.13, { type: 'bandpass', f: 1500, to: 3200, q: 1.6, g: 0.15, a: 0.06, r: 0.08 })); },
    ptt(t) { noise(t, 0.012, { type: 'highpass', f: 2200, g: 0.4, r: 0.012 }); osc('square', 1250, t, 0.018, { g: 0.05, r: 0.018 }); noise(t + 0.015, 0.09, { type: 'bandpass', f: 2600, q: 0.8, g: 0.1, r: 0.09 }); },
    pttfar(t) { [0, 0.42].forEach(d => { noise(t + d, 0.02, { type: 'bandpass', f: 2300, q: 1.2, g: 0.32, r: 0.02 }); noise(t + d + 0.02, 0.2, { type: 'bandpass', f: 2500, q: 0.8, g: 0.09, r: 0.2 }); }); },
    cutoff(t) { noise(t, 0.05, { type: 'highpass', f: 1500, g: 0.4, r: 0.05 }); noise(t + 0.05, 1.6, { type: 'bandpass', f: 2600, q: 0.6, g: 0.16, a: 0.01, r: 1.6 }); },
    lastbeats(t) { [0, 1.05, 2.5].forEach((d, i) => { const g = 0.7 - i * 0.2; osc('sine', 56, t + d, 0.22, { to: 36, g, r: 0.22 }); osc('sine', 48, t + d + 0.26, 0.24, { to: 32, g: g * 0.6, r: 0.24 }); }); },
    steps(t) { for (let i = 0; i < 6; i++) { noise(t + i * 0.55, 0.12, { type: 'lowpass', f: 420, g: 0.3, r: 0.12, rev: 0.6 }); noise(t + i * 0.55 + 0.2, 0.26, { type: 'bandpass', f: 1300, q: 1, g: 0.035, a: 0.08, r: 0.2, rev: 0.5 }); } },
    whisper(t) { for (let i = 0; i < 9; i++) { const tt = t + i * 0.12 + Math.random() * 0.05; noise(tt, 0.11, { type: 'bandpass', f: 1600 + Math.random() * 2800, q: 7, g: 0.06, a: 0.03, r: 0.11, rev: 1 }); } },
    knock(t) { [0, 0.42, 0.7].forEach(d => { osc('sine', 115, t + d, 0.28, { to: 58, g: 0.55, r: 0.28, rev: 0.7 }); noise(t + d, 0.06, { type: 'lowpass', f: 1300, g: 0.45, r: 0.06, rev: 0.7 }); }); },
    scrape(t) { osc('sawtooth', 820, t, 1.9, { to: 1500, glide: 1.9, g: 0.06, a: 0.25, r: 1.3, filter: 'bandpass', ff: 2600, q: 14, rev: 0.7 }); noise(t, 1.9, { type: 'bandpass', f: 3200, q: 4, g: 0.06, a: 0.3, r: 1.3, rev: 0.6 }); },
    riser(t) { noise(t, 2.6, { type: 'bandpass', f: 200, to: 5200, glide: 2.6, q: 3, g: 0.24, a: 2.5, r: 0.05 }); osc('sawtooth', 70, t, 2.6, { to: 620, glide: 2.6, g: 0.07, a: 2.5, r: 0.05, filter: 'lowpass', ff: 1600 }); },
    distant(t) { osc('sawtooth', 480, t, 1.4, { to: 300, glide: 1.4, g: 0.05, a: 0.1, r: 1.2, filter: 'lowpass', ff: 800, rev: 1.4 }); },
    drip(t) { osc('sine', 1700 + Math.random() * 700, t, 0.12, { to: 800, g: 0.09, r: 0.12, rev: 1 }); },
    breathclose(t) { noise(t, 1.0, { brown: true, type: 'bandpass', f: 600, q: 1.5, g: 0.22, a: 0.5, r: 0.5 }); noise(t + 1.2, 0.9, { type: 'bandpass', f: 1300, q: 2, g: 0.12, a: 0.1, r: 0.8 }); },
    buzz(t) { osc('sawtooth', 100, t, 0.25, { g: 0.06, r: 0.2, filter: 'lowpass', ff: 900 }); noise(t, 0.05, { type: 'highpass', f: 3000, g: 0.08 }); },
    tap(t) { osc('sine', 1400, t, 0.04, { g: 0.08, r: 0.04 }); noise(t, 0.01, { type: 'highpass', f: 5000, g: 0.05 }); },
    type(t) { noise(t, 0.012, { type: 'bandpass', f: 3000 + Math.random() * 800, q: 2, g: 0.025, r: 0.012 }); },
    page(t) { noise(t, 0.35, { type: 'bandpass', f: 800, to: 3500, q: 1.2, g: 0.1, a: 0.05, r: 0.3 }); },
    choice(t) { noise(t, 0.5, { brown: true, type: 'lowpass', f: 200, to: 1200, g: 0.25, a: 0.2, r: 0.3 }); osc('sine', 880, t + 0.1, 0.6, { g: 0.05, r: 0.6, rev: 0.5 }); },
    pick(t) { osc('triangle', 660, t, 0.08, { g: 0.12, r: 0.08 }); osc('sine', 220, t, 0.2, { g: 0.12, r: 0.2 }); },
    remember(t) { [78, 85, 90].forEach((m, i) => osc('sine', mtof(m), t + i * 0.09, 1.4, { g: 0.08, r: 1.4, rev: 0.8 })); osc('triangle', mtof(66), t, 1.2, { g: 0.05, r: 1.2, rev: 0.6 }); },
    photo(t) { [84, 88, 91, 96].forEach((m, i) => osc('sine', mtof(m), t + i * 0.06, 1, { g: 0.05, r: 1, rev: 0.9 })); },
    shutter(t) { noise(t, 0.03, { type: 'highpass', f: 2000, g: 0.3 }); noise(t + 0.06, 0.04, { type: 'highpass', f: 1500, g: 0.25 }); osc('sine', 3000, t, 0.4, { to: 600, g: 0.04, r: 0.4 }); },
    step(t) { noise(t, 0.09, { type: 'bandpass', f: 1600, q: 0.8, g: 0.12, r: 0.09 }); noise(t + 0.03, 0.06, { type: 'bandpass', f: 900, q: 1, g: 0.08, r: 0.06 }); },
    whoosh(t) { noise(t, 0.35, { type: 'bandpass', f: 400, to: 2500, q: 1.5, g: 0.28, a: 0.08, r: 0.25 }); },
    hit(t) { // глухой удар трубой
      noise(t, 0.12, { type: 'lowpass', f: 1800, g: 0.6, r: 0.12 }); osc('sine', 140, t, 0.25, { to: 50, g: 0.6, r: 0.25 });
      noise(t + 0.02, 0.2, { type: 'bandpass', f: 500, to: 200, q: 2, g: 0.3, r: 0.2 });
    },
    metal(t) { [523, 1187, 1663, 2710, 3400].forEach((f, i) => osc('sine', f * (0.97 + Math.random() * 0.06), t, 1.2, { g: 0.1 / (i + 1), r: 0.6 + Math.random(), rev: 0.5 })); noise(t, 0.05, { type: 'highpass', f: 3000, g: 0.3 }); },
    gore(t) { noise(t, 0.25, { type: 'bandpass', f: 900, to: 250, q: 3, g: 0.4, r: 0.25 }); noise(t + 0.05, 0.15, { type: 'lowpass', f: 400, g: 0.3, r: 0.15 }); },
    growl(t) { growl(t, { g: 0.4, pitch: 0.9 + Math.random() * 0.3 }); },
    scream(t) { // визг заражённого
      const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(380, t); s.frequency.linearRampToValueAtTime(620, t + 0.25); s.frequency.linearRampToValueAtTime(300, t + 0.9);
      const ws = ctx.createWaveShaper(); ws.curve = shaper();
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 2;
      const g = ctx.createGain(); env(g, t, 0.03, 0.18, 0.4, 0.5);
      s.connect(ws); ws.connect(f); f.connect(g); g.connect(out(null, 0.5)); s.start(t); s.stop(t + 1.1);
      noise(t, 0.9, { type: 'bandpass', f: 2200, q: 2, g: 0.12, r: 0.9 });
    },
    glass(t) { noise(t, 0.3, { type: 'highpass', f: 2500, g: 0.4, r: 0.3 }); for (let i = 0; i < 14; i++) osc('sine', 2500 + Math.random() * 5000, t + Math.random() * 0.5, 0.15, { g: 0.04, r: 0.15, rev: 0.3 }); },
    door(t) { // скрип
      const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(180, t); s.frequency.linearRampToValueAtTime(320, t + 0.5); s.frequency.linearRampToValueAtTime(240, t + 1.1);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 28; const lg = ctx.createGain(); lg.gain.value = 40; lfo.connect(lg); lg.connect(s.frequency);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 12;
      const g = ctx.createGain(); env(g, t, 0.1, 0.12, 0.7, 0.3);
      s.connect(f); f.connect(g); g.connect(out(null, 0.4)); s.start(t); lfo.start(t); s.stop(t + 1.3); lfo.stop(t + 1.3);
    },
    bang(t) { osc('sine', 90, t, 0.4, { to: 40, g: 0.7, r: 0.4 }); noise(t, 0.3, { type: 'lowpass', f: 900, g: 0.5, r: 0.3, rev: 0.3 }); noise(t + 0.01, 0.15, { type: 'bandpass', f: 2000, q: 1, g: 0.15, r: 0.15 }); },
    flare(t) { noise(t, 0.4, { type: 'highpass', f: 1800, g: 0.5, a: 0.01, r: 0.4 }); noise(t + 0.1, 3.5, { type: 'bandpass', f: 3000, q: 0.5, g: 0.18, a: 0.2, h: 2.5, r: 0.8 }); },
    engine(t) { const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(30, t); s.frequency.linearRampToValueAtTime(55, t + 1.5); s.frequency.linearRampToValueAtTime(42, t + 2.5);
      const am = ctx.createOscillator(); am.frequency.value = 11; const ag = ctx.createGain(); ag.gain.value = 0.15; am.connect(ag);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; const g = ctx.createGain(); env(g, t, 0.1, 0.5, 2, 0.6); ag.connect(g.gain);
      s.connect(f); f.connect(g); g.connect(out()); s.start(t); am.start(t); s.stop(t + 3); am.stop(t + 3);
      noise(t, 0.6, { type: 'lowpass', f: 600, g: 0.3, r: 0.6 }); },
    alarm(t) { for (let i = 0; i < 10; i++) osc('square', i % 2 ? 1300 : 900, t + i * 0.28, 0.27, { g: 0.06, h: 0.2, r: 0.07, filter: 'lowpass', ff: 3000, rev: 0.6 }); },
    heart(t) { osc('sine', 60, t, 0.18, { g: 0.5, r: 0.18 }); osc('sine', 52, t + 0.22, 0.2, { g: 0.35, r: 0.2 }); },
    breath(t) { noise(t, 1.2, { type: 'bandpass', f: 900, q: 1.2, g: 0.06, a: 0.5, r: 0.7 }); noise(t + 1.4, 1, { type: 'bandpass', f: 600, q: 1.2, g: 0.05, a: 0.2, r: 0.8 }); },
    draw(t) { noise(t, 1, { type: 'bandpass', f: 300, to: 900, q: 6, g: 0.08, a: 0.5, r: 0.5 }); },
    release(t) { pluck(40, t, 0.35, null, 0.9); noise(t, 0.25, { type: 'bandpass', f: 1500, to: 400, q: 1, g: 0.2, r: 0.25 }); },
    thunk(t) { osc('sine', 200, t, 0.12, { to: 80, g: 0.4, r: 0.12 }); noise(t, 0.06, { type: 'bandpass', f: 1200, g: 0.3, r: 0.06 }); },
    crank(t) { for (let i = 0; i < 3; i++) { noise(t + i * 0.07, 0.02, { type: 'bandpass', f: 2500, q: 6, g: 0.25, r: 0.02 }); osc('sine', 900, t + i * 0.07, 0.03, { g: 0.05, r: 0.03 }); } },
    chain(t) { for (let i = 0; i < 9; i++) { const tt = t + Math.random() * 0.7; osc('sine', 1800 + Math.random() * 2600, tt, 0.08, { g: 0.05, r: 0.08, rev: 0.3 }); noise(tt, 0.02, { type: 'highpass', f: 3000, g: 0.08 }); } },
    groan(t) { // стон металла моста
      const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(48, t); s.frequency.linearRampToValueAtTime(62, t + 2.5);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(200, t); f.frequency.linearRampToValueAtTime(700, t + 2.5); f.Q.value = 9;
      const g = ctx.createGain(); env(g, t, 0.5, 0.3, 1.5, 0.8); s.connect(f); f.connect(g); g.connect(out(null, 0.7)); s.start(t); s.stop(t + 3);
    },
    boom(t) { osc('sine', 60, t, 2, { to: 28, glide: 1.5, g: 0.8, r: 2 }); noise(t, 2, { brown: true, type: 'lowpass', f: 500, g: 0.7, r: 2, rev: 0.5 }); },
    hurt(t) { this.hit(t); osc('sine', 3400, t + 0.05, 2.5, { g: 0.03, a: 0.1, r: 2.4 }); },
    death(t) { osc('sine', 55, t, 3, { to: 30, g: 0.6, a: 0.05, r: 3, rev: 0.6 }); noise(t, 3, { brown: true, type: 'lowpass', f: 200, g: 0.4, a: 1, r: 2 }); strings([38, 39, 45], t, 2.5, 0.08, out(null, 0.8), 600); },
    success(t) { [69, 74, 76].forEach((m, i) => pluck(m, t + i * 0.08, 0.18, null, 0.6)); },
    static(t) { noise(t, 0.6, { type: 'bandpass', f: 2600, q: 0.6, g: 0.15, r: 0.6 }); },
    squelch(t) { noise(t, 0.12, { type: 'bandpass', f: 2000, q: 1, g: 0.18, r: 0.12 }); osc('sine', 1800, t, 0.05, { g: 0.04 }); },
    click(t) { // щелчок тангенты рации
      noise(t, 0.015, { type: 'highpass', f: 2500, g: 0.35, r: 0.015 }); osc('square', 1100, t, 0.02, { g: 0.05, r: 0.02 });
      noise(t + 0.02, 0.35, { type: 'bandpass', f: 2600, q: 0.8, g: 0.12, a: 0.01, r: 0.3 });
      noise(t + 0.4, 0.015, { type: 'highpass', f: 2500, g: 0.25, r: 0.015 });
    },
    crackle(t) { for (let i = 0; i < 6; i++) noise(t + Math.random() * 0.4, 0.02, { type: 'highpass', f: 2500, g: 0.15, r: 0.02 }); },
    wood(t) { noise(t, 0.2, { type: 'bandpass', f: 400, q: 2, g: 0.5, r: 0.2 }); osc('sine', 110, t, 0.2, { to: 70, g: 0.4, r: 0.2 }); noise(t + 0.03, 0.4, { type: 'highpass', f: 2000, g: 0.08, r: 0.4 }); },
    gust(t) { noise(t, 3, { brown: true, type: 'lowpass', f: 300, to: 1400, g: 0.4, a: 1.4, r: 1.6 }); },
    tinnitus(t) { osc('sine', 4200, t, 4, { g: 0.04, a: 0.3, r: 3.7 }); },
    swell(t) { strings([50, 57, 62, 65], t, 3, 0.07, out(null, 0.8), 1200); },
    lighter(t) { noise(t, 0.05, { type: 'highpass', f: 3000, g: 0.3, r: 0.05 }); noise(t + 0.06, 0.6, { type: 'bandpass', f: 1500, q: 0.7, g: 0.08, r: 0.6 }); },
  };

  // голос персонажа при печати текста (каждый говорит по-своему)
  function blip(v) {
    if (!ctx || ctx.state !== 'running' || !v) return;
    const t = ctx.currentTime + 0.004, d = v.d || 0.055;
    const o = ctx.createOscillator(); o.type = v.type || 'square';
    const f0 = v.f * (1 + (Math.random() - 0.5) * (v.j == null ? 0.12 : v.j));
    o.frequency.setValueAtTime(f0, t); if (v.slide) o.frequency.linearRampToValueAtTime(f0 * v.slide, t + d);
    const f = ctx.createBiquadFilter(); f.type = v.bp ? 'bandpass' : 'lowpass'; f.frequency.value = v.lp || 2200; f.Q.value = v.bp ? 2 : 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((v.g || 0.05), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.02);
    if (v.noise) noise(t, 0.03, { type: 'bandpass', f: 2600, q: 0.8, g: 0.05, r: 0.03 });
  }
  let lastType = 0;
  function sfx(name, delay = 0, pan) {
    if (!ctx || ctx.state !== 'running' || !SFX[name]) return;
    if (name === 'type') { if (ctx.currentTime - lastType < 0.045) return; lastType = ctx.currentTime; }
    if (pan && ctx.createStereoPanner) { panTo = ctx.createStereoPanner(); panTo.pan.value = pan; panTo.connect(sfxBus); }
    try { SFX[name](ctx.currentTime + delay + 0.01); } catch (e) { console.warn(e); } panTo = null;
  }
  function capture() { const d = ctx.createMediaStreamDestination(); limit.connect(d); return d.stream; } // для записи ролика
  return { init, unlock, sleep, notes: FLAT.length, setVolumes, music, tension, bump, line, hush, unhush, stun, theme, themeNote, set onHeart(f) { onHeart = f; }, get ten() { return ten; }, get mood() { return cur && cur.name; }, ambSet, sfx, blip, setMuffle, capture, get vol() { return vol; }, get ready() { return !!ctx; } };
})();
