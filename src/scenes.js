// ===================== SCENES: комнаты в перспективе + свет =====================
// w — ширина мира, floor — линия ступней, amb — цвет эмбиента (умножение),
// draw(e) — статичный цветной слой, anim(t,e) — живой цветной слой, lights(t,e) — источники,
// emit(t,e) — светящиеся объекты поверх света, fg(t,e) — тёмный передний план.
const WY = 116; // линия стыка стены и пола в помещениях

function pfloor(w, y0, y1, c1, c2, tile = 26, line) { // кафель в перспективе
  const rows = 8, vp = w / 2, ys = k => y0 + (y1 - y0) * Math.pow(k / rows, 1.45), sc = y => 1 + (y - y0) / (y1 - y0) * 1.9;
  const n = Math.ceil(w / tile) + 6;
  for (let k = 0; k < rows; k++) { const ya = ys(k), yb = ys(k + 1);
    for (let i = -n; i < n; i++) { const xa = y => vp + i * tile * sc(y), xb = y => vp + (i + 1) * tile * sc(y);
      if (Math.max(xa(yb), xb(yb)) < -40 || Math.min(xa(ya), xa(yb)) > w + 40) continue;
      PG([[xa(ya), ya], [xb(ya), ya], [xb(yb), yb], [xa(yb), yb]], (i + k) & 1 ? c1 : c2); } }
  if (line) for (let k = 0; k <= rows; k++) L(0, ys(k), w, ys(k), line);
}
function planks(w, y0, y1, c1, c2, n = 18) { // деревянный пол
  R(0, y0, w, y1 - y0, c1); const vp = w / 2;
  for (let i = -n; i <= n; i++) { const x0 = vp + i * (w / n) * 0.55, x1 = vp + i * (w / n) * 1.6; L(x0, y0, x1, y1, c2); }
  for (let y = y0 + 6; y < y1; y += 6 + (y - y0) / 5) for (let x = (y * 13) % 40; x < w; x += 60) L(x, y, x + 10, y, c2);
}
function bricks(x, y, w, h, c, m, bw = 12, bh = 6) { R(x, y, w, h, c); for (let yy = 0; yy < h; yy += bh) { L(x, y + yy, x + w, y + yy, m); const off = (yy / bh) % 2 ? bw / 2 : 0; for (let xx = -off; xx < w; xx += bw) L(x + xx, y + yy, x + xx, y + yy + bh - 1, m); } for (let i = 0; i < w * h / 220; i++) { const r = Math.random; R(x + r() * w, y + r() * h, 3, 2, shade(c, 0.85 + r() * 0.3)); } }
function wallpaper(x, y, w, h, c, s) { R(x, y, w, h, c); for (let xx = x; xx < x + w; xx += 10) { L(xx, y, xx, y + h, s); for (let yy = y + 4; yy < y + h; yy += 12) P(xx + 5, yy + (xx % 20 ? 6 : 0), s); } }
function base(w, y, c) { R(0, y - 4, w, 4, c); L(0, y - 4, w, y - 4, shade(c, 1.3)); }
function winFrame(x, y, w, h, frame, glass, night) {
  R(x - 3, y - 3, w + 6, h + 6, frame); R(x, y, w, h, glass);
  if (night) { VG(x, y, w, h, night[0], night[1]); }
  R(x + Math.floor(w / 2) - 1, y, 2, h, frame); R(x, y + Math.floor(h / 2) - 1, w, 2, frame);
  R(x - 5, y + h + 3, w + 10, 3, shade(frame, 1.2));
}
function city(x0, w, y, col, seed, litP = 0.1, minH = 20, maxH = 60) { const r = rnd(seed); const out = []; let x = x0; while (x < x0 + w) { const bw = 16 + Math.floor(r() * 26), bh = minH + Math.floor(r() * (maxH - minH)); R(x, y - bh, bw, bh, col); for (let yy = y - bh + 4; yy < y - 4; yy += 6) for (let xx = x + 3; xx < x + bw - 3; xx += 5) if (r() < litP) out.push([xx, yy]); x += bw + 1; } return out; }
function snowfield(w, y0, y1, c1, c2) { VG(0, y0, w, y1 - y0, c1, c2); const vp = w / 2; for (let i = -6; i <= 6; i++) L(vp + i * 30, y0, vp + i * 90, y1, shade(c2, 0.92)); const r = rnd(7); for (let i = 0; i < w / 4; i++) P(r() * w, y0 + r() * (y1 - y0), shade(c1, 1.08)); }
function lamppost(x, y, h, c = '#2a2c34') { R(x, y - h, 3, h, c); R(x, y - h, 12, 3, c); R(x + 9, y - h + 3, 6, 2, '#4a4c54'); }
function carC(x, y, col, wreck, seed = 1) {
  const r = rnd(seed), dk = shade(col, 0.6), lt = shade(col, 1.25);
  PG([[x, y - 4], [x, y - 14], [x + 10, y - 15], [x + 16, y - 24], [x + 42, y - 24], [x + 50, y - 15], [x + 62, y - 13], [x + 62, y - 4]], col);
  L(x + 16, y - 24, x + 42, y - 24, lt); R(x + 1, y - 13, 61, 2, lt); R(x, y - 6, 62, 3, dk);
  PG([[x + 18, y - 22], [x + 29, y - 22], [x + 29, y - 15], [x + 13, y - 15]], '#1e2636'); PG([[x + 31, y - 22], [x + 41, y - 22], [x + 47, y - 15], [x + 31, y - 15]], '#1e2636');
  D(x + 14, y - 22, 33, 3, '#8aa0c0', 4);
  E(x + 12, y - 4, 5, 5, '#141216'); E(x + 50, y - 4, 5, 5, '#141216'); E(x + 12, y - 4, 2, 2, '#5a5a64'); E(x + 50, y - 4, 2, 2, '#5a5a64');
  R(x + 16, y - 26, 26, 2, '#e8eef6'); R(x + 1, y - 15, 9, 1, '#e8eef6');
  if (wreck) { D(x, y - 24, 62, 20, '#6a4a30', 4); L(x + 20 + r() * 6, y - 21, x + 25 + r() * 4, y - 16, '#c8d0dc'); }
}
function bulbString(x0, x1, y, t, dark) { const out = []; for (let x = x0, i = 0; x < x1; x += 14, i++) { const yy = y + Math.round(Math.sin(i * 0.9) * 3); out.push([x, yy, dark ? Math.sin(t * 20 + i) > 0.6 : Math.sin(t * 2 + i * 1.7) > -0.6, i]); } return out; }
function towerC(x, y, s, col = '#1a1f2e', hl = '#2c3448') {
  PG([[x - 9 * s, y], [x - 2 * s, y - 70 * s], [x + 2 * s, y - 70 * s], [x + 9 * s, y]], col); PG([[x + 2 * s, y], [x + 0.5 * s, y - 70 * s], [x + 2 * s, y - 70 * s], [x + 9 * s, y]], hl);
  R(x - 7 * s, y - 77 * s, 14 * s, 8 * s, col); R(x - 7 * s, y - 77 * s, 14 * s, 2 * s, hl);
  R(x - 1 * s, y - 112 * s, 2 * s, 36 * s, col);
}
function treeC(x, y, h, col, seed, snow) { const r = rnd(seed); R(x, y - h, 2, h, col); for (let i = 0; i < 7; i++) { const yy = y - h + 4 + i * h / 9, len = (h / 4) * (1 - i / 9) + r() * 5, d = i % 2 ? 1 : -1; L(x + (d > 0 ? 1 : 0), yy, x + d * len, yy - 3 - r() * 4, col); if (snow) { P(x + d * len, yy - 5, '#dfe8f4'); P(x + d * len * 0.6, yy - 3, '#c8d4e4'); } } }
function fogC(ctx, w, y, h, t, a, col = '200,210,230', sp = 6) { for (let i = 0; i < 3; i++) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; const off = (t * sp * (i + 1)) % 80; ctx.fillRect(-80 + off, y + i * 4, w + 160, h); } }

const BGS = {
  black: { w: 320, floor: 162, amb: '#000000', draw() { R(0, 0, 320, 180, '#000'); } },

  // ---------------- ПРОЛОГ: гараж Тимофея ----------------
  garage: { w: 420, floor: 160, amb: '#4a4266',
    draw(e) {
      bricks(0, 0, 420, WY, '#7a4a38', '#5a3428');
      R(0, 0, 420, 14, '#3a2a26');
      pfloor(420, WY, 180, '#5a5858', '#4c4a4c', 30);
      for (let i = 0; i < 6; i++) E(40 + i * 70, 140 + (i % 2) * 18, 14, 3, '#2e2c30');
      base(420, WY, '#3a2e2a');
      // верстак
      R(12, 74, 80, 34, '#3a2c26'); for (let i = 0; i < 7; i++) { R(18 + i * 10, 80, 2, 14 + (i % 3) * 5, '#a0a4ac'); R(16 + i * 10, 79, 6, 3, '#c8ccd4'); }
      R(10, 106, 86, 5, '#8a6040'); R(10, 106, 86, 1, '#b0825a'); R(14, 111, 4, 30, '#5a3c26'); R(88, 111, 4, 30, '#5a3c26');
      R(20, 96, 18, 10, '#b03028'); R(20, 96, 18, 2, '#d04a3a'); R(52, 98, 22, 8, '#2e2e34'); R(54, 100, 8, 4, '#3a6a4a'); R(68, 90, 1, 8, '#8a8a90');
      // полки с банками
      R(108, 52, 64, 3, '#6a4a30'); R(108, 80, 64, 3, '#6a4a30');
      ['#7a8a4a', '#a0603a', '#4a6a9a', '#8a8a8a', '#b09a4a'].forEach((c, i) => { R(112 + i * 12, 40 + (i % 2) * 2, 9, 12 - (i % 2) * 2, c); R(112 + i * 12, 40 + (i % 2) * 2, 9, 2, shade(c, 1.3)); R(112 + i * 12, 68, 10, 12, shade(c, 0.8)); });
      // плакат и фото
      R(186, 28, 30, 40, '#d8c8a0'); R(189, 31, 24, 34, '#2a3a6a'); R(193, 38, 16, 12, '#e0b040'); R(194, 56, 14, 2, '#e8e0d0');
      for (let i = 0; i < 4; i++) { R(226 + i * 11, 40 + (i % 2) * 3, 9, 11, '#ece4d4'); R(227 + i * 11, 41 + (i % 2) * 3, 7, 7, ['#8a5a4a', '#4a6a8a', '#7a7a4a', '#8a4a5a'][i]); }
      // рольставни
      R(320, 18, 100, WY - 18 + 30, '#6a7078'); for (let y = 20; y < WY + 30; y += 4) { L(320, y, 420, y, '#4e545c'); L(320, y + 1, 420, y + 1, '#80868e'); } R(314, 14, 6, 134, '#2e2e34'); R(320, 14, 100, 5, '#2e2e34');
      if (e.attack) { PG([[340, 146], [356, 108], [376, 98], [398, 112], [408, 146]], '#16141a'); }
      // микроавтобус
      const cx = 196, cy = 156;
      PG([[cx, cy - 10], [cx, cy - 44], [cx + 92, cy - 46], [cx + 112, cy - 30], [cx + 112, cy - 10]], '#6e8a76'); R(cx, cy - 46, 92, 3, '#94b09a');
      for (let i = 0; i < 3; i++) { R(cx + 6 + i * 28, cy - 40, 24, 14, '#22303a'); D(cx + 6 + i * 28, cy - 40, 24, 4, '#9ab0c8', 4); }
      PG([[cx + 94, cy - 42], [cx + 108, cy - 30], [cx + 94, cy - 28]], '#22303a');
      R(cx, cy - 22, 112, 4, '#4e6656'); R(cx, cy - 14, 112, 4, '#3a4a40');
      for (const wx of [22, 88]) { E(cx + wx, cy - 7, 9, 9, '#141216'); E(cx + wx, cy - 7, 4, 4, '#6a6a74'); }
      R(cx + 108, cy - 24, 4, 4, '#ffe0a0'); R(cx - 2, cy - 20, 3, 5, '#c03030');
      // лампа
      R(160, 0, 1, 16, '#222'); PG([[152, 22], [169, 22], [165, 16], [156, 16]], '#3a3a3e');
    },
    anim(t, e) {
      for (const [x, y, on, i] of bulbString(6, 420, 26, t, e.dark)) { P(x, y - 1, '#222'); R(x, y, 2, 3, on ? '#5a4a2a' : '#2a2420'); }
      if (e.attack) for (let i = 0; i < 4; i++) { const xx = 354 + i * 12, ext = Math.round(6 + Math.sin(t * 6 + i * 2) * 5 + (e.bang ? 4 : 0)); R(xx, 144 - ext, 4, ext + 2, SKIN.dead[2]); R(xx - 1, 141 - ext, 6, 4, SKIN.dead[1]); }
    },
    lights(t, e) {
      const L_ = [];
      if (!e.dark) L_.push({ x: 160, y: 30, r: 190, c: '#ffd8a0', i: 0.9, sq: 0.8 }, { x: 60, y: 90, r: 70, c: '#ffc080', i: 0.4 });
      if (e.dark) L_.push({ x: 160, y: 30, r: 120, c: '#ffd8a0', i: Math.sin(t * 23) > 0.3 ? 0.45 : 0.05, sq: 0.8 });
      for (const [x, y, on] of bulbString(6, 420, 26, t, e.dark)) if (on) L_.push({ x, y, r: 16, c: '#ffc070', i: 0.35 });
      if (e.flare) { const fl = 0.85 + Math.sin(t * 30) * 0.1 + Math.sin(t * 13) * 0.05; L_.push({ x: e.flareX || 350, y: 120, r: 200, c: '#ff3020', i: fl }); }
      return L_;
    },
    emit(t, e, ctx) {
      for (const [x, y, on, i] of bulbString(6, 420, 26, t, e.dark)) if (on) { R(x, y, 2, 3, i % 5 === 0 ? '#ff7060' : '#ffd890'); glowAdd(ctx, x + 1, y + 1, 6, '#ffb060', 0.35); }
      if (!e.dark) { R(156, 22, 9, 1, '#fff4d0'); glowAdd(ctx, 160, 24, 16, '#ffd8a0', 0.4); }
      R(54, 100, 3, 2, '#7affa0');
      if (e.flare) { const fx = e.flareX || 350; glowAdd(ctx, fx, 120, 30, '#ff5030', 0.5); }
    },
    fg(t, e) { PG([[0, 180], [0, 166], [30, 162], [44, 170], [70, 168], [80, 180]], '#0a080c'); PG([[340, 180], [352, 170], [388, 168], [420, 172], [420, 180]], '#0a080c'); } },

  // ---------------- зеркало заднего вида ----------------
  mirror: { w: 320, floor: 170, amb: '#3a4060',
    draw() { R(0, 0, 320, 180, '#0a0a10'); R(0, 140, 320, 40, '#141418'); R(30, 140, 260, 3, '#22222a'); R(154, 0, 12, 34, '#1e1e24'); },
    anim(t, e) {
      const f = e.fade == null ? 1 : e.fade;
      PG(spline([[104, 36], [216, 36], [220, 56], [216, 80], [104, 80], [100, 56]]), '#2a2a30');
      PG(spline([[108, 40], [212, 40], [215, 56], [212, 76], [108, 76], [105, 56]]), '#0e1018');
      R(108, 62, 104, 14, '#141820'); L(108, 62, 212, 62, '#22283a');
      const gx = 160 + Math.round(Math.sin(t * 0.8) * 2); R(gx - 16, 50, 32, 12, '#181a22'); R(gx - 12, 53, 24, 9, '#0a0a0e');
      for (let i = 0; i < 14; i++) { const x = (i * 53 + Math.floor(t * 40)) % 320, y = (i * 37 + Math.floor(t * 90)) % 140; L(x, y, x, y + 3, '#3a4458'); }
    },
    lights(t, e) { const f = e.fade == null ? 1 : e.fade; return [{ x: 160, y: 58, r: 40 * f + 6, c: '#ff3020', i: f * (0.8 + Math.sin(t * 25) * 0.2) }]; },
    emit(t, e, ctx) { const f = e.fade == null ? 1 : e.fade; if (f > 0.03) { const gx = 160 + Math.round(Math.sin(t * 0.8) * 2); R(gx - 1, 57, 3, 2, f > 0.4 ? '#fff0d0' : '#ff4030'); glowAdd(ctx, gx, 58, 18 * f + 3, '#ff4020', 0.6 * f); } } },

  // ---------------- ГЛАВА 1: квартира ----------------
  flat: { w: 360, floor: 162, amb: '#2e3660',
    draw(e) {
      wallpaper(0, 0, 360, WY, '#4a5468', '#3e475a'); R(0, 0, 360, 10, '#2a3040');
      planks(360, WY, 180, '#5a4434', '#46342a');
      base(360, WY, '#2e2620');
      winFrame(40, 26, 84, 64, '#5a5e6a', '#141c2c', ['#0e1424', '#263452']);
      const r = rnd(4); for (let i = 0; i < 14; i++) P(42 + r() * 80, 28 + r() * 26, '#8aa0c8');
      city(40, 84, 90, '#0e1320', 9, 0, 10, 30); towerC(104, 90, 0.42);
      R(40, 82, 84, 8, '#c8d4e8'); R(126, 22, 6, 72, '#6a3a3a'); R(32, 22, 6, 72, '#6a3a3a');
      // фото
      L(146, 38, 214, 42, '#7a6a5a'); for (let i = 0; i < 5; i++) { const x = 148 + i * 13, y = 40 + (i % 2) * 4; R(x, y, 11, 13, '#ece4d4'); R(x + 1, y + 1, 9, 8, ['#8a5a4a', '#4a6a8a', '#7a7a4a', '#8a4a5a', '#5a5a5a'][i]); }
      // стол, приёмник, свеча
      R(170, 104, 76, 4, '#7a5a3a'); R(170, 104, 76, 1, '#9a7a5a'); R(174, 108, 4, 44, '#5a3e26'); R(238, 108, 4, 44, '#5a3e26');
      R(184, 90, 30, 14, '#2e2e34'); R(186, 92, 12, 7, '#3a6a52'); E(207, 96, 3, 3, '#18181c'); R(212, 76, 1, 14, '#8a8a90');
      R(226, 96, 5, 8, '#ece4d4');
      // матрас
      R(252, 140, 84, 14, '#6a6a78'); R(252, 140, 84, 3, '#8a8a98'); R(256, 134, 24, 8, '#9a9aa8'); R(286, 138, 40, 6, '#5a4a6a');
      // батарея
      R(48, 98, 46, 18, '#8a8e98'); for (let x = 50; x < 92; x += 4) R(x, 98, 2, 18, '#a0a4ae');
      // дверь
      R(322, 30, 34, 86, '#4a3a2c'); R(326, 34, 26, 78, '#5e4a38'); R(346, 74, 3, 4, '#d0b060');
      if (!e.noBarricade) { R(312, 82, 28, 34, '#6a5040'); R(312, 82, 28, 3, '#8a6a52'); L(318, 50, 356, 58, '#7a5a3a'); L(318, 51, 356, 59, '#5a3e26'); }
    },
    anim(t, e) {
      if (e.hands) for (let i = 0; i < 3; i++) { const ext = Math.round(8 + Math.sin(t * 7 + i * 2) * 6); R(322 - ext, 48 + i * 16, ext + 2, 4, SKIN.dead[1]); R(320 - ext, 47 + i * 16, 4, 6, SKIN.dead[2]); }
    },
    lights(t, e) { const fl = 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17) * 0.05; return [{ x: 82, y: 60, r: 140, c: '#7890c8', i: 0.55, sq: 1.1 }, { x: 228, y: 96, r: 110, c: '#ffb060', i: fl * 0.85 }]; },
    emit(t, e, ctx) { const fl = Math.sin(t * 11) + Math.sin(t * 17); R(227, 93 - (fl > 1 ? 1 : 0), 2, 3, '#ffd070'); P(227, 92, '#fff8e0'); glowAdd(ctx, 228, 94, 12, '#ffb060', 0.45);
      R(188, 93, 4, 2, '#7affa0'); if (e.beacon) { const on = Math.sin(t * 3) > -0.2; if (on) { R(103, 42, 3, 3, '#ff5a3a'); glowAdd(ctx, 104, 43, 8, '#ff5030', 0.7); } } },
    fg() { PG([[0, 180], [0, 168], [24, 164], [40, 172], [56, 180]], '#08070c'); } },

  // ---------------- крыши ----------------
  roofs: { w: 480, floor: 142, amb: '#3a4478',
    draw(e) {
      VG(0, 0, 480, 120, '#0a0e1c', '#24304e'); const r = rnd(4); for (let i = 0; i < 70; i++) P(r() * 480, r() * 80, r() < 0.2 ? '#e0e8ff' : '#6a7a9a');
      E(70, 30, 9, 9, '#e8ecf4'); E(73, 28, 8, 8, '#0f1424');
      this.win = city(0, 480, 124, '#0c111e', 30, 0.05, 20, 50);
      towerC(400, 124, 0.85);
      R(0, 132, 200, 48, '#2a3044'); R(250, 132, 230, 48, '#2a3044'); R(0, 132, 200, 3, '#dfe8f4'); R(250, 132, 230, 3, '#dfe8f4');
      snowfield(200, 135, 180, '#bcc8dc', '#8a98b0'); // левая крыша
      $.save(); $.translate(250, 0); snowfield(230, 135, 180, '#bcc8dc', '#8a98b0'); $.restore();
      R(200, 136, 50, 44, '#05070c');
      for (const x of [30, 120, 300, 420]) { R(x, 104, 14, 30, '#5a4a48'); R(x, 104, 14, 2, '#7a6a66'); R(x - 2, 101, 18, 4, '#dfe8f4'); }
      L(160, 132, 168, 88, '#5a5e6a'); L(168, 88, 176, 132, '#5a5e6a'); L(158, 102, 178, 102, '#5a5e6a'); L(155, 94, 181, 94, '#5a5e6a');
      if (e.plank) { R(194, 133, 62, 3, '#9a7650'); R(194, 136, 62, 1, '#5a4430'); }
    },
    lights(t, e) { return [{ x: 70, y: 30, r: 260, c: '#7088c0', i: 0.4 }]; },
    emit(t, e, ctx) { for (const [x, y] of BGS.roofs.win || []) R(x, y, 2, 3, '#ffc860'); if (e.beacon && Math.sin(t * 3) > -0.2) { R(399, 28, 3, 3, '#ff5a3a'); glowAdd(ctx, 400, 29, 10, '#ff5030', 0.7); } } },

  // ---------------- улица ----------------
  street: { w: 640, floor: 160, amb: '#3e4670',
    draw() {
      VG(0, 0, 640, 110, '#0c1020', '#2a3452');
      for (let i = 0; i < 10; i++) { const x = i * 66 - 10, h = 90 + (i % 3) * 10; R(x, 118 - h, 62, h, ['#3a3e4c', '#44485a', '#363a48'][i % 3]); R(x, 118 - h, 62, 3, '#5a6070'); for (let yy = 118 - h + 8; yy < 104; yy += 12) for (let xx = x + 6; xx < x + 56; xx += 11) { R(xx, yy, 6, 8, '#1a2030'); R(xx, yy, 6, 1, '#2a3044'); } R(x + 22, 96, 18, 22, '#16181e'); }
      snowfield(640, 118, 180, '#c8d2e4', '#7c8aa4');
      carC(60, 146, '#8a3a34', 1, 3); carC(250, 148, '#3a5a8a', 1, 4); carC(420, 145, '#6a6a4a', 1, 5); carC(560, 149, '#4a4a50', 1, 6);
      lamppost(190, 128, 70); lamppost(470, 128, 70);
      R(300, 92, 46, 3, '#4a5260'); R(300, 95, 2, 30, '#3a4250'); R(344, 95, 2, 30, '#3a4250'); D(302, 95, 42, 22, '#8aa0b8', 3);
      L(0, 50, 640, 56, '#14161c'); L(0, 54, 640, 60, '#14161c');
    },
    lights(t) { const f = Math.sin(t * 7) > -0.6 ? 1 : 0.2; return [{ x: 201, y: 62, r: 90, c: '#ffd890', i: 0.8 * f, sq: 1.3 }, { x: 320, y: 20, r: 400, c: '#5a70a8', i: 0.25 }]; },
    emit(t, e, ctx) { const f = Math.sin(t * 7) > -0.6; if (f) { R(199, 61, 6, 2, '#fff4c0'); glowAdd(ctx, 202, 63, 12, '#ffd890', 0.5); } } },

  // ---------------- ГЛАВА 2 ----------------
  hospital: { w: 420, floor: 162, amb: '#363e66',
    draw() {
      VG(0, 0, 420, 60, '#0c1020', '#202a44');
      R(16, 10, 388, 112, '#6a706e'); R(16, 10, 388, 4, '#4a504e'); D(16, 14, 388, 108, '#4e5452', 4);
      for (let y = 22; y < 100; y += 20) for (let x = 30; x < 390; x += 24) { R(x, y, 14, 13, '#1a2028'); R(x, y, 14, 2, '#2e3644'); R(x - 1, y + 13, 16, 2, '#7a807e'); }
      R(178, 76, 64, 46, '#3a3e40'); R(184, 82, 24, 40, '#16202a'); R(212, 82, 24, 40, '#16202a'); D(184, 82, 52, 40, '#6a8098', 2);
      R(196, 50, 28, 22, '#ece8e0'); R(206, 52, 8, 18, '#c83030'); R(198, 58, 24, 6, '#c83030');
      snowfield(420, 122, 180, '#c8d2e4', '#7c8aa4');
      const x = 290, y = 170; PG([[x, y - 4], [x, y - 32], [x + 60, y - 32], [x + 60, y - 42], [x + 80, y - 42], [x + 86, y - 28], [x + 86, y - 4]], '#dcd8cc'); R(x, y - 22, 86, 3, '#c03030'); R(x + 64, y - 40, 16, 8, '#22303a'); E(x + 14, y - 4, 6, 6, '#141216'); E(x + 70, y - 4, 6, 6, '#141216'); R(x + 34, y - 36, 10, 4, '#3a5aff'); D(x, y - 42, 86, 38, '#5a5a50', 3);
      carC(30, 146, '#4a4a54', 1, 12);
    },
    lights(t) { const f = Math.sin(t * 5) > 0.2 ? 1 : 0.3; return [{ x: 210, y: 74, r: 80, c: '#c8e0ff', i: 0.6 * f }, { x: 210, y: 20, r: 420, c: '#4a5a90', i: 0.2 }]; },
    emit(t, e, ctx) { if (Math.sin(t * 5) > 0.2) { R(202, 74, 16, 2, '#e8f4ff'); glowAdd(ctx, 210, 75, 14, '#c8e0ff', 0.4); } } },

  ward: { w: 320, floor: 162, amb: '#2a3258',
    draw(e) {
      R(0, 0, 320, WY, '#7a8a84'); R(0, 60, 320, WY - 60, '#5a6e68'); R(0, 59, 320, 2, '#4a5a54');
      pfloor(320, WY, 180, '#8a8a84', '#74746e', 24);
      base(320, WY, '#4a5450');
      winFrame(126, 20, 54, 46, '#c8ccc8', '#1a2436', e.morning ? ['#8aa0c0', '#d8c8a8'] : ['#0e1424', '#22304a']);
      R(118, 14, 8, 58, '#7a3a3a'); R(182, 14, 8, 58, '#7a3a3a');
      // кровать Насти
      R(180, 118, 92, 8, '#a8acb0'); R(180, 126, 4, 26, '#7a7e84'); R(268, 126, 4, 26, '#7a7e84'); R(180, 98, 5, 28, '#8a8e94'); R(186, 112, 84, 8, '#dcd8d0'); R(188, 106, 18, 7, '#f0ece4');
      R(282, 50, 3, 102, '#9a9ea4'); R(274, 150, 18, 3, '#7a7e84'); R(277, 52, 10, 14, '#c8e0e8'); L(283, 66, 246, 110, '#a8c0c8');
      // пустая кровать
      R(16, 118, 92, 8, '#8a8e94'); R(16, 126, 4, 26, '#6a6e74'); R(104, 126, 4, 26, '#6a6e74'); R(22, 112, 84, 7, '#9a948a');
      // тумбочка с лампой
      R(118, 104, 22, 30, '#6a5a48'); R(118, 104, 22, 2, '#8a7a64'); R(124, 90, 10, 14, '#3a3a3e'); PG([[120, 92], [138, 92], [134, 84], [124, 84]], '#c8a860');
      R(296, 36, 24, 80, '#4a4038'); R(290, 96, 24, 20, '#6a5444');
    },
    lights(t, e) { const L_ = [{ x: 153, y: 44, r: 120, c: e.morning ? '#ffe0b0' : '#7890c8', i: e.morning ? 0.9 : 0.45 }]; if (!e.morning) L_.push({ x: 129, y: 92, r: 100, c: '#ffb868', i: 0.8 + Math.sin(t * 9) * 0.05 }); return L_; },
    emit(t, e, ctx) { if (!e.morning) glowAdd(ctx, 129, 90, 10, '#ffc070', 0.4); } },

  basement: { w: 480, floor: 162, amb: '#0c0e1c',
    draw() {
      bricks(0, 0, 480, WY, '#4a4640', '#36322e', 14, 7);
      pfloor(480, WY, 180, '#3a3a3a', '#323232', 30);
      R(0, 10, 480, 5, '#6a6460'); R(0, 18, 480, 3, '#56504c');
      for (let i = 0; i < 6; i++) { const x = 20 + i * 76; R(x, 40, 3, 116, '#5a5a60'); R(x + 54, 40, 3, 116, '#5a5a60');
        for (let y = 56; y < 156; y += 28) { R(x, y, 57, 3, '#7a7a80'); for (let k = 0; k < 5; k++) if ((i * 7 + k + y) % 3) { const c = ['#e0dcd0', '#c0d0d8', '#d8c0b8', '#e8e4d8'][(k + i) % 4]; R(x + 4 + k * 10, y - 7 - (k % 3) * 3, 8, 7 + (k % 3) * 3, c); R(x + 4 + k * 10, y - 7 - (k % 3) * 3, 8, 2, '#c04040'); } } }
      R(446, 30, 32, 126, '#2a2622'); R(450, 34, 24, 122, '#1a1816');
    },
    lights(t, e) { const L_ = []; if (e.torch) L_.push(e.torch); L_.push({ x: 462, y: 90, r: 40, c: '#4a5a80', i: 0.3 }); return L_; } },

  // ---------------- ГЛАВА 3 ----------------
  school: { w: 560, floor: 162, amb: '#1e2442',
    draw() {
      R(0, 0, 560, WY, '#6a7470'); R(0, 64, 560, WY - 64, '#3a6a5e'); R(0, 63, 560, 2, '#2a4a42');
      pfloor(560, WY, 180, '#6a6460', '#5a5450', 26);
      base(560, WY, '#2a3a36');
      for (let i = 0; i < 7; i++) winFrame(20 + i * 80, 14, 34, 40, '#8a8e8a', '#141c2c', ['#0e1424', '#2a3a5a']);
      for (let i = 0; i < 4; i++) { const x = 64 + i * 140; R(x, 50, 32, 66, '#7a4a32'); R(x + 3, 53, 26, 63, '#8e5a3e'); R(x + 24, 84, 3, 3, '#d8b860'); R(x + 7, 58, 18, 14, '#1a2230'); R(x + 9, 42, 14, 6, '#e8e0d0'); }
      for (let i = 0; i < 14; i++) { const x = 104 + i * 30 + (i > 6 ? 30 : 0); if (x > 540) break; R(x, 72, 14, 44, '#4a7a8a'); R(x, 72, 14, 2, '#6a9aaa'); R(x + 10, 92, 2, 5, '#2a4a54'); for (let y = 76; y < 84; y += 2) R(x + 2, y, 10, 1, '#36606e'); }
      R(250, 22, 44, 28, '#d8d0b8'); R(253, 25, 38, 22, '#4a7a5a'); R(258, 30, 28, 2, '#f0e8d8'); R(258, 36, 20, 2, '#f0e8d8');
      L(200, 150, 212, 132, '#8a6a4a'); R(204, 134, 14, 3, '#9a7a5a'); R(420, 140, 12, 12, '#7a3a4a');
    },
    lights(t, e) { const L_ = []; for (let i = 0; i < 7; i++) L_.push({ x: 37 + i * 80, y: 34, r: 34, c: '#6a88c0', i: 0.5 }, { x: 47 + i * 80, y: 150, r: 46, c: '#5a78b0', i: 0.35, sq: 0.35 }); if (e.torch) L_.push(e.torch); return L_; },
    emit(t, e, ctx) { if (e.ghost) { const a = e.ghost; ctx.fillStyle = `rgba(230,230,240,${a * 0.5})`; ctx.fillRect(500, 100, 10, 50); } } },

  camp: { w: 360, floor: 158, amb: '#1a2040',
    draw() {
      VG(0, 0, 360, 110, '#04060c', '#121a2c'); const r = rnd(21); for (let i = 0; i < 80; i++) P(r() * 360, r() * 90, r() < 0.2 ? '#e0e8ff' : '#5a6a8a');
      for (let i = 0; i < 18; i++) treeC(i * 22 + (i % 3) * 5, 128, 50 + (i * 17) % 30, '#141a1e', 40 + i, true);
      snowfield(360, 124, 180, '#b8c4d8', '#6a7894');
      R(116, 150, 52, 7, '#5a4030'); R(116, 150, 52, 2, '#7a5a40'); E(116, 153, 3, 3, '#8a6a4a');
      R(236, 144, 14, 12, '#4a3e30'); R(256, 146, 12, 10, '#5a5e40');
      R(178, 150, 24, 4, '#2a1a12'); L(178, 151, 202, 147, '#5a3a22'); L(178, 147, 202, 151, '#4a2e1a');
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; E(190 + Math.cos(a) * 14, 153 + Math.sin(a) * 4, 2, 1, '#5a5a62'); }
    },
    anim(t) {
      const fx = 190, fy = 150, fl = Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 2;
      PG([[fx - 9, fy], [fx + 9, fy], [fx + 3 + fl * 0.5, fy - 16 - fl], [fx - 1, fy - 24 - fl], [fx - 6, fy - 12]], '#e07020');
    },
    lights(t) { const fl = 0.92 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.3) * 0.04; return [{ x: 190, y: 140, r: 170, c: '#ffa050', i: fl }, { x: 190, y: 146, r: 50, c: '#ffd090', i: 0.6 }]; },
    emit(t, e, ctx) {
      const fx = 190, fy = 150, fl = Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 2;
      PG([[fx - 6, fy], [fx + 6, fy], [fx + 1, fy - 14 - fl * 0.7], [fx - 3, fy - 10]], '#ffb040'); PG([[fx - 3, fy], [fx + 3, fy], [fx, fy - 8 - fl * 0.4]], '#fff4c0');
      for (let i = 0; i < 5; i++) { const k = (t * 30 + i * 20) % 50; P(fx - 4 + Math.sin(t * 3 + i) * 6, fy - 22 - k, k < 30 ? '#ffc060' : '#a04a20'); }
      glowAdd(ctx, fx, fy - 8, 26, '#ff9040', 0.45);
    } },

  // ---------------- ГЛАВА 4: мост ----------------
  river: { w: 640, floor: 136, amb: '#58648a',
    draw() {
      VG(0, 0, 640, 110, '#6a7488', '#9aa2b0');
      towerC(560, 108, 0.9, '#5a6274', '#6a7284'); city(360, 280, 108, '#6a7282', 70, 0, 12, 30);
      VG(0, 108, 640, 72, '#3a4656', '#1e2632'); for (let y = 112; y < 180; y += 4) for (let x = (y * 7) % 17; x < 640; x += 17) R(x, y, 6, 1, '#4e5c6c');
      R(0, 132, 214, 48, '#4a4a4c'); R(0, 132, 214, 3, '#e0e6ee'); D(0, 135, 214, 45, '#3a3a3c', 6);
      R(150, 84, 44, 48, '#6a6460'); R(146, 80, 52, 5, '#3a3634'); R(158, 92, 26, 14, '#2a3036'); R(156, 120, 32, 4, '#4a4440');
      R(468, 132, 172, 48, '#4a4a4c'); R(468, 132, 172, 3, '#e0e6ee'); D(468, 135, 172, 45, '#3a3a3c', 6);
      R(206, 132, 10, 48, '#3a3a3e'); R(462, 132, 10, 48, '#3a3a3e');
      // лебёдка
      E(132, 118, 8, 8, '#5a5a60'); E(132, 118, 3, 3, '#2a2a2e'); R(130, 118, 4, 14, '#4a4a50');
    },
    anim(t, e) {
      const lift = e.lift == null ? 1 : e.lift;
      for (let k = 0; k < 2; k++) { const px = k ? 470 : 212, dir = k ? -1 : 1, len = 130, ang = lift * 1.25;
        const ex = px + dir * Math.cos(ang) * len, ey = 133 - Math.sin(ang) * len;
        PG([[px, 133], [ex, ey], [ex + dir * Math.sin(ang) * 6, ey + Math.cos(ang) * 6], [px, 139]], '#4e5258'); L(px, 133, ex, ey, '#8a8e94');
        for (let i = 1; i < 10; i++) { const q = i / 10; P(px + (ex - px) * q, 133 + (ey - 133) * q + 3, '#2a2e34'); } }
      for (let i = 0; i < 24; i++) { const x = (i * 71 + Math.floor(t * 8)) % 640, y = 140 + (i * 13) % 38; R(x, y, 6, 1, '#6a7888'); }
    },
    lights(t) { return [{ x: 171, y: 99, r: 70, c: '#ffc070', i: 0.7 }, { x: 320, y: 0, r: 500, c: '#c0c8e0', i: 0.35 }]; },
    emit(t, e, ctx) { R(158, 92, 26, 14, '#ffc070'); D(158, 92, 26, 14, '#a06030', 6); glowAdd(ctx, 171, 99, 20, '#ffb060', 0.3); fogC(ctx, 640, 50, 60, t, 0.18); fogC(ctx, 640, 136, 30, t, 0.14, '210,216,230', 10); } },

  // ---------------- ГЛАВА 5 ----------------
  avenue: { w: 720, floor: 160, amb: '#424a78',
    draw() {
      VG(0, 0, 720, 100, '#0c1020', '#28324e');
      towerC(660, 96, 0.75, '#141a28', '#202838');
      for (let i = 0; i < 12; i++) { const x = i * 62 - 6, h = 80 + (i % 4) * 14; R(x, 112 - h, 58, h, ['#3a3e4c', '#44485a', '#363a48', '#4a4a52'][i % 4]); for (let yy = 112 - h + 8; yy < 100; yy += 12) for (let xx = x + 6; xx < x + 52; xx += 10) R(xx, yy, 5, 7, '#1a2030'); }
      snowfield(720, 112, 180, '#c4cee0', '#76849e');
      for (let i = 0; i < 9; i++) carC(6 + i * 80 + (i % 2) * 12, 142 + (i % 3) * 4, ['#8a3a34', '#3a5a8a', '#6a6a4a', '#7a6a5a', '#4a4a54'][i % 5], 1, 100 + i);
      L(0, 40, 720, 44, '#14161c'); L(0, 44, 720, 50, '#14161c'); for (let x = 50; x < 720; x += 120) R(x, 40, 2, 74, '#2a2c34');
    },
    lights(t, e) { const L_ = [{ x: 360, y: 10, r: 500, c: '#4a5a90', i: 0.22 }]; if (e.alarm != null) for (let i = 0; i <= Math.min(8, e.alarm); i++) if (Math.floor(t * 4 + i) % 2) L_.push({ x: 6 + i * 80 + (i % 2) * 12 + 31, y: 134, r: 60, c: '#ffa030', i: 0.8, sq: 0.6 }); return L_; },
    emit(t, e, ctx) { if (e.alarm != null) for (let i = 0; i <= Math.min(8, e.alarm); i++) if (Math.floor(t * 4 + i) % 2) { const x = 6 + i * 80 + (i % 2) * 12, y = 132 + (i % 3) * 4; R(x + 1, y, 3, 2, '#ffd070'); R(x + 58, y, 3, 2, '#ffd070'); glowAdd(ctx, x + 2, y, 6, '#ffb040', 0.6); glowAdd(ctx, x + 59, y, 6, '#ffb040', 0.6); } } },

  gate: { w: 480, floor: 164, amb: '#3a4270',
    draw() {
      VG(0, 0, 480, 100, '#080c18', '#1e2842'); const r = rnd(77); for (let i = 0; i < 40; i++) P(r() * 480, r() * 60, '#8a9ac0');
      const x = 330, s = 2.2; PG([[x - 18 * s, 100], [x - 4 * s, -20], [x + 4 * s, -20], [x + 18 * s, 100]], '#1a2030'); PG([[x + 4, 100], [x + 2 * s, -20], [x + 4 * s, -20], [x + 18 * s, 100]], '#262e42');
      R(0, 76, 480, 52, '#5a5c5a'); for (let x2 = 0; x2 < 480; x2 += 32) { R(x2, 76, 2, 52, '#4a4c4a'); } D(0, 76, 480, 52, '#3a3c3a', 5); R(0, 74, 480, 3, '#7a7c7a');
      for (let x2 = 0; x2 < 480; x2 += 6) { L(x2, 68, x2 + 3, 73, '#8a8a8a'); L(x2 + 3, 68, x2, 73, '#8a8a8a'); }
      snowfield(480, 128, 180, '#c4cee0', '#76849e');
      R(22, 112, 66, 30, '#5a6a42'); PG([[16, 114], [55, 94], [94, 114]], '#6a7a4a'); R(48, 122, 14, 20, '#1e2416');
      R(420, 34, 4, 42, '#3a3c3e'); R(410, 30, 26, 6, '#3a3c3e'); R(414, 25, 12, 6, '#5a5c5e');
    },
    anim(t, e) {
      const g = e.gate == null ? 0 : e.gate, gx = 196, gw = 88, open = Math.round(gw / 2 * g);
      R(gx - 4, 70, gw + 8, 58, '#0e1016');
      R(gx - open, 80, gw / 2, 48, '#7a6a58'); R(gx + gw / 2 + open, 80, gw / 2, 48, '#6e6050');
      for (let y = 84; y < 128; y += 8) { R(gx - open, y, gw / 2, 1, '#4e443a'); R(gx + gw / 2 + open, y, gw / 2, 1, '#4e443a'); }
      R(gx - 6, 66, gw + 12, 6, '#4a4c4a');
    },
    lights(t, e) { const ex = 340 + Math.sin(t * 0.5) * 120; const L_ = [{ x: 420, y: 32, r: 160, c: '#f0f0d8', i: 0.85, cone: { a: Math.atan2(160 - 32, ex - 420), s: 0.13 } }, { x: 55, y: 120, r: 60, c: '#ffb060', i: 0.6 }];
      if (e.lamps) for (let i = 0; i < 6; i++) L_.push({ x: 20 + i * 80, y: 72, r: 46, c: '#ffc070', i: 0.7 }); return L_; },
    emit(t, e, ctx) { R(414, 30, 12, 3, '#fffce0'); glowAdd(ctx, 420, 31, 10, '#fff0c0', 0.6); if (Math.sin(t * 2.2) > 0) { R(329, 4, 3, 3, '#ff4a3a'); glowAdd(ctx, 330, 5, 12, '#ff4030', 0.8); } R(53, 118, 4, 3, '#ffd080'); if (e.lamps) for (let i = 0; i < 6; i++) { R(19 + i * 80, 72, 3, 3, '#fff0c0'); glowAdd(ctx, 20 + i * 80, 73, 8, '#ffc070', 0.4); } } },

  fog: { w: 520, floor: 160, amb: '#9aa2b8',
    draw() {
      VG(0, 0, 520, 150, '#8a92a4', '#c8ccd6');
      for (let i = 0; i < 10; i++) treeC(20 + i * 52, 140, 40 + (i * 13) % 30, ['#7a8292', '#6a7282', '#5a6272'][i % 3], 60 + i, false);
      snowfield(520, 136, 180, '#e8ecf2', '#b8c0cc');
    },
    lights() { return [{ x: 260, y: 40, r: 500, c: '#ffffff', i: 0.4 }]; },
    emit(t, e, ctx) { fogC(ctx, 520, 20, 140, t, 0.35 + (e.white || 0) * 0.5, '232,236,242', 5); if (e.white) { ctx.fillStyle = `rgba(240,242,246,${e.white})`; ctx.fillRect(0, 0, 520, 180); } } },

  // ---------------- ЭПИЛОГ ----------------
  room: { w: 320, floor: 162, amb: '#262c50',
    draw() {
      wallpaper(0, 0, 320, WY, '#5a5048', '#4e453e'); planks(320, WY, 180, '#4e3a2c', '#3e2c22'); base(320, WY, '#2a201a');
      winFrame(26, 22, 64, 52, '#4a4038', '#0c1220', ['#060a16', '#182238']);
      const r = rnd(12); for (let i = 0; i < 10; i++) P(30 + r() * 58, 24 + r() * 20, '#8a9ac0');
      R(26, 62, 64, 12, '#20283a');
      R(140, 98, 104, 5, '#7a5a3a'); R(140, 98, 104, 1, '#9a7a5a'); R(144, 103, 4, 48, '#5a3e26'); R(236, 103, 4, 48, '#5a3e26');
      R(180, 80, 38, 18, '#2e2e34'); R(182, 82, 14, 8, '#2a4a3a'); R(200, 84, 12, 2, '#6a6a70'); R(200, 88, 12, 2, '#6a6a70'); R(214, 62, 1, 18, '#8a8a90');
      R(150, 90, 20, 8, '#ece4d4'); L(152, 92, 166, 92, '#8a8a8a'); L(152, 94, 162, 94, '#8a8a8a');
      R(222, 88, 10, 10, '#3a3a40'); PG([[220, 80], [234, 80], [230, 74], [224, 74]], '#c8a860');
      E(272, 36, 12, 12, '#3a3030'); E(272, 36, 10, 10, '#ece4d4'); R(272, 27, 1, 9, '#111'); L(272, 36, 264, 36, '#111');
      for (let i = 0; i < 6; i++) { const x = 104 + i * 13, y = 32 + (i % 2) * 5; R(x, y, 11, 13, '#ece4d4'); R(x + 1, y + 1, 9, 8, ['#8a5a4a', '#4a6a8a', '#7a7a4a', '#8a4a5a', '#5a7a5a', '#4a4a6a'][i]); }
      R(254, 136, 66, 18, '#5a4a4a'); R(254, 134, 66, 3, '#7a6a6a'); R(296, 128, 20, 8, '#9a9aa0');
    },
    lights(t) { return [{ x: 227, y: 82, r: 120, c: '#ffb868', i: 0.85 }, { x: 58, y: 48, r: 90, c: '#6a80c0', i: 0.4 }]; },
    emit(t, e, ctx) { for (let i = 0; i < 6; i++) R(30 + i * 10, 66, 2, 2, '#ffc860'); glowAdd(ctx, 227, 80, 10, '#ffc070', 0.4); R(185, 85, 2, 2, Math.sin(t * 2) > 0 ? '#7affa0' : '#2a5a3a'); } },

  menu: { w: 320, floor: 166, amb: '#4a5888',
    draw() {
      VG(0, 0, 320, 150, '#02040a', '#1e2a4a'); const r = rnd(3); for (let i = 0; i < 120; i++) P(r() * 320, r() * 120, r() < 0.2 ? '#e0e8ff' : '#4a5a7a');
      E(62, 30, 10, 10, '#e8ecf4'); E(66, 27, 9, 9, '#060a16');
      // дальний берег, город, вышка
      this.win = city(-4, 330, 138, '#0a0f1c', 200, 0.05, 10, 34);
      towerC(236, 138, 1.05, '#232c44', '#3a4868');
      VG(0, 136, 320, 16, '#141c30', '#0c1222'); for (let i = 0; i < 40; i++) R(r() * 320, 138 + r() * 12, 4 + r() * 8, 1, '#26324e');
      // заснеженный склон на переднем плане
      PG([[0, 180], [0, 156], [60, 152], [120, 158], [170, 164], [230, 162], [290, 154], [320, 150], [320, 180]], '#7e8aa6');
      PG([[0, 180], [0, 162], [80, 160], [150, 168], [230, 170], [320, 160], [320, 180]], '#5e6a86');
      for (let i = 0; i < 60; i++) P(r() * 320, 158 + r() * 22, '#a8b4cc');
      for (let i = 0; i < 6; i++) treeC(4 + i * 13, 160, 26 + (i * 7) % 16, '#070a10', 300 + i, true);
      for (let i = 0; i < 3; i++) treeC(282 + i * 14, 158, 30 + i * 6, '#070a10', 320 + i, true);
      // фонарь и рация у ног
      R(206, 160, 5, 6, '#2a2a30'); R(207, 157, 3, 3, '#3a3a40'); R(214, 162, 6, 4, '#2e2e34'); R(218, 156, 1, 6, '#6a6a70');
    },
    lights(t) { const fl = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04;
      return [{ x: 236, y: 31, r: 260, c: '#ffcc80', i: 0.25 + Math.max(0, Math.cos(t * 0.5)) * 0.35, cone: { a: Math.PI * 0.62 + Math.sin(t * 0.5) * 1.1, s: 0.14 } },
        { x: 208, y: 158, r: 70, c: '#ffb060', i: fl }, { x: 62, y: 30, r: 200, c: '#7088c0', i: 0.35 }]; },
    emit(t, e, ctx) {
      for (const [x, y] of BGS.menu.win || []) R(x, y, 1, 2, '#ffc860');
      const bx = 236, by = 138 - 112 * 1.05, a = Math.PI * 0.62 + Math.sin(t * 0.5) * 1.1 - Math.PI * 0.12;
      const sweep = Math.sin(t * 0.5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(bx, by, 0, bx, by, 330); g.addColorStop(0, 'rgba(255,214,150,0.55)'); g.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = g; const ang = Math.PI + sweep * 0.9, w = 0.07; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(ang - w) * 420, by + Math.sin(ang - w) * 140 + 40); ctx.lineTo(bx + Math.cos(ang + w) * 420, by + Math.sin(ang + w) * 140 + 60); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(ang - w) * 420, by - Math.sin(ang - w) * 140 + 40); ctx.lineTo(bx - Math.cos(ang + w) * 420, by - Math.sin(ang + w) * 140 + 60); ctx.globalAlpha = 0.5; ctx.fill(); ctx.restore();
      R(bx - 1, by - 1, 3, 3, '#fff8e0'); glowAdd(ctx, bx, by, 16, '#ffc070', 0.85);
      const f = Math.sin(t * 9) + Math.sin(t * 23); R(207, 158, 3, 2, f > 0.8 ? '#fff4c0' : '#ffd070'); glowAdd(ctx, 208, 158, 9, '#ffb050', 0.55);
      if (Math.floor(t * 1.3) % 2) { P(216, 158, '#7affa0'); glowAdd(ctx, 216, 158, 4, '#7affa0', 0.6); }
      fogC(ctx, 320, 120, 34, t, 0.1, '150,170,210', 4);
    },
    fg() { PG([[0, 180], [0, 172], [40, 170], [70, 176], [90, 180]], '#05070c'); PG([[250, 180], [276, 174], [320, 172], [320, 180]], '#05070c'); } },
};

// ---------------- крупные планы (комикс-панели) ----------------
const CU = {
  timFace(pw, ph, t) { VG(0, 0, pw, ph, '#101626', '#04050a'); drawFaceBig($, 'tim', pw / 2 + Math.sin(t * 0.7) * 2, ph * 0.4, 0.78, 0.04 + Math.max(0, Math.sin(t * 1.3)) * 0.16, { rot: 0.1 + Math.sin(t * 0.5) * 0.03 }); for (let i = 0; i < 26; i++) { const y = (i * 37 + t * 22) % ph, x = (i * 53 + Math.sin(t + i) * 6) % pw; R(x, y, 1 + i % 2, 1 + i % 2, '#dfe6f0'); } vignette($, 0.4); },
  radioHand(pw, ph, t, o = {}) {
    VG(0, 0, pw, ph, '#141a2c', '#06080e'); const cx = pw / 2, cy = ph / 2 + 6, sk = SKIN.light;
    R(cx - 11, cy - 32, 22, 48, '#2e2e36'); R(cx - 11, cy - 32, 22, 2, '#4a4a54'); R(cx - 8, cy - 28, 16, 12, o.on ? '#3aa060' : '#1e3a2a'); if (o.on) D(cx - 8, cy - 28, 16, 12, '#a0ffc0', 4);
    for (let i = 0; i < 4; i++) R(cx - 8, cy - 12 + i * 4, 16, 2, '#1e1e24'); R(cx + 5, cy - 48, 3, 16, '#6a6a72');
    PG([[cx - 28, cy + 44], [cx - 18, cy - 4], [cx - 9, cy - 10], [cx - 5, cy - 2], [cx - 10, cy + 44]], sk[1]); PG([[cx - 28, cy + 44], [cx - 18, cy - 4], [cx - 14, cy + 44]], sk[2]);
    R(cx - 30, cy + 26, 22, 20, o.sleeve || '#44444e');
  },
  bite(pw, ph, t) {
    VG(0, 0, pw, ph, '#1a0e12', '#060408'); const y = ph / 2, sk = SKIN.light;
    PG([[0, y - 12], [pw, y - 18], [pw, y + 12], [0, y + 16]], sk[1]); PG([[0, y + 6], [pw, y + 2], [pw, y + 12], [0, y + 16]], sk[2]);
    R(0, y - 17, 24, 36, '#66704a'); R(22, y - 17, 3, 36, '#4a5236');
    const bx = pw / 2; for (let i = 0; i < 7; i++) { R(bx - 13 + i * 4, y - 7 + Math.abs(i - 3), 3, 3, '#8a1c22'); R(bx - 11 + i * 4, y + 5 - Math.abs(i - 3), 2, 3, '#b0242c'); }
    D(bx - 18, y - 10, 36, 20, '#6a3a5a', 3 + Math.round(Math.sin(t * 3) + 1));
  },
  eyes(pw, ph, t, o = {}) { VG(0, 0, pw, ph, '#1a2034', '#080a12'); const p = portrait(o.id || 'sasha', { emo: o.emo || 'sad', tears: o.tears }); $.drawImage(p, 14, 24, 36, 16, 0, Math.round((ph - pw * 16 / 36) / 2), pw, Math.round(pw * 16 / 36)); },
  flare(pw, ph, t) { R(0, 0, pw, ph, '#1a0606'); const f = 0.8 + Math.sin(t * 30) * 0.2; R(pw / 2 - 3, ph / 2, 6, 34, '#d0302a'); R(pw / 2 - 4, ph / 2 - 6, 8, 6, '#ffd070'); P(pw / 2, ph / 2 - 4, '#ffffff'); glowAdd($, pw / 2, ph / 2 - 3, 50 * f, '#ff4020', 0.8); },
  pills(pw, ph, t) { VG(0, 0, pw, ph, '#1a1e28', '#0a0c12'); R(pw / 2 - 22, ph / 2 - 14, 44, 30, '#ece8dc'); R(pw / 2 - 22, ph / 2 - 14, 44, 7, '#c83030'); R(pw / 2 - 16, ph / 2 + 1, 30, 2, '#6a6a6a'); R(pw / 2 - 16, ph / 2 + 6, 22, 2, '#6a6a6a'); D(pw / 2 - 22, ph / 2 + 8, 44, 8, '#6a7088', 6); },
  glasses(pw, ph, t) { VG(0, 0, pw, ph, '#1a2034', '#080a12'); const p = portrait('sasha', { emo: 'cry', tears: 1 }); $.drawImage(p, 12, 16, 40, 34, 0, 0, pw, Math.round(pw * 34 / 40)); },
  clock(pw, ph, t) { VG(0, 0, pw, ph, '#3a3028', '#141010'); E(pw / 2, ph / 2, 24, 24, '#3a3030'); E(pw / 2, ph / 2, 21, 21, '#ece4d4'); for (let i = 0; i < 12; i++) P(pw / 2 + Math.cos(i * Math.PI / 6) * 17, ph / 2 + Math.sin(i * Math.PI / 6) * 17, '#3a3a3a'); L(pw / 2, ph / 2, pw / 2, ph / 2 - 15, '#111'); L(pw / 2, ph / 2, pw / 2 - 11, ph / 2, '#111'); },
  hand(pw, ph, t) { VG(0, 0, pw, ph, '#b8c0cc', '#e0e4ea'); const sk = SKIN.light; PG([[0, ph / 2 + 2], [pw / 2, ph / 2 - 3], [pw / 2 + 2, ph / 2 + 8], [0, ph / 2 + 16]], '#66704a'); R(pw / 2, ph / 2 - 4, 14, 11, sk[1]); for (let i = 0; i < 4; i++) R(pw / 2 + 14, ph / 2 - 4 + i * 3, 7 - Math.abs(i - 1), 2, sk[1]); },
};
