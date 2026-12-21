// ===================== GFX: примитивы, освещение, спрайты, портреты =====================
const PW = 320, PH = 180;
let $ = null;
const use = c => ($ = c);
const mk = (w, h, rf) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', rf ? { willReadFrequently: true } : undefined); x.imageSmoothingEnabled = false; return [c, x]; };
const rnd = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const INK = '#120e16';

// ---------- примитивы ----------
function R(x, y, w, h, c) { if (w <= 0 || h <= 0) return; $.fillStyle = c; $.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function P(x, y, c) { $.fillStyle = c; $.fillRect(Math.round(x), Math.round(y), 1, 1); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const _pat = {};
function pat(c, lvl) { const k = c + lvl; if (_pat[k]) return _pat[k]; const [cv, x] = mk(4, 4); x.fillStyle = c; for (let i = 0; i < 16; i++) if (BAYER[i] < lvl) x.fillRect(i & 3, i >> 2, 1, 1); return (_pat[k] = $.createPattern(cv, 'repeat')); }
function D(x, y, w, h, c, lvl) { lvl = Math.round(lvl); if (lvl <= 0 || w <= 0 || h <= 0) return; if (lvl >= 16) return R(x, y, w, h, c); $.fillStyle = pat(c, lvl); $.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function linePts(x0, y0, x1, y1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (let n = 0; n < 4000; n++) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return out;
}
function L(x0, y0, x1, y1, c) { $.fillStyle = c; for (const [x, y] of linePts(x0, y0, x1, y1)) $.fillRect(x, y, 1, 1); }
function PL(pts, c, closed) {
  let all = []; const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const s = linePts(a[0], a[1], b[0], b[1]); if (all.length) s.shift(); all = all.concat(s); }
  const clean = [];
  for (let i = 0; i < all.length; i++) { const a = clean[clean.length - 1], b = all[i], cc = all[i + 1]; if (a && cc && Math.abs(a[0] - cc[0]) === 1 && Math.abs(a[1] - cc[1]) === 1 && (b[0] === a[0] || b[1] === a[1])) continue; clean.push(b); }
  $.fillStyle = c; for (const [x, y] of clean) $.fillRect(x, y, 1, 1);
}
function spline(pts, closed = true, seg = 6) {
  const out = [], n = pts.length, g = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  if (!closed) out.push(pts[n - 1]); return out;
}
function PG(pts, c, lvl) {
  let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  y0 = Math.floor(y0); y1 = Math.ceil(y1);
  for (let y = y0; y < y1; y++) { const yy = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); lvl == null ? R(xa, y, xb - xa, 1, c) : D(xa, y, xb - xa, 1, c, lvl); } }
}
function SH(pts, fill, line, closed = true) { const s = spline(pts, closed); if (fill) PG(s, fill); if (line) PL(s, line, closed); return s; }
function E(cx, cy, rx, ry, c, lvl) { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5))))); lvl == null ? R(cx - w, cy + y, w * 2 + 1, 1, c) : D(cx - w, cy + y, w * 2 + 1, 1, c, lvl); } }
function RING(cx, cy, r, c) { const pts = []; for (let i = 0; i < 28; i++) pts.push([cx + Math.cos(i / 28 * 6.283) * r, cy + Math.sin(i / 28 * 6.283) * r]); PL(pts, c, true); }
function VG(x, y, w, h, c1, c2) { const g = $.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); $.fillStyle = g; $.fillRect(x, y, w, h); }
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(c, k) { const [r, g, b] = hex(c); const f = v => clamp(Math.round(v * k), 0, 255); return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + ((1 << 24) | (Math.round(lerp(A[0], B[0], t)) << 16) | (Math.round(lerp(A[1], B[1], t)) << 8) | Math.round(lerp(A[2], B[2], t))).toString(16).slice(1); }
function ramp(c) { return [shade(mix(c, '#fff4e0', 0.18), 1.12), c, mix(shade(c, 0.72), '#203060', 0.18), mix(shade(c, 0.48), '#101830', 0.3)]; }

// ---------- освещение ----------
// карта света умножается на сцену: эмбиент + цветные источники
const [LMC, LMX] = mk(PW, PH);
function lightPass(ctx, amb, lights) {
  LMX.globalCompositeOperation = 'source-over'; LMX.fillStyle = amb; LMX.fillRect(0, 0, PW, PH);
  LMX.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (!l || l.i <= 0) continue;
    const [r, g, b] = hex(l.c), i = l.i;
    LMX.save();
    if (l.cone) { // конус фонаря
      const a = l.cone.a, s = l.cone.s, len = l.r;
      LMX.beginPath(); LMX.moveTo(l.x, l.y); LMX.lineTo(l.x + Math.cos(a - s) * len, l.y + Math.sin(a - s) * len); LMX.lineTo(l.x + Math.cos(a + s) * len, l.y + Math.sin(a + s) * len); LMX.closePath(); LMX.clip();
      const gr = LMX.createRadialGradient(l.x, l.y, 0, l.x, l.y, len); gr.addColorStop(0, `rgba(${r},${g},${b},${i})`); gr.addColorStop(0.6, `rgba(${r},${g},${b},${i * 0.55})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      LMX.fillStyle = gr; LMX.fillRect(l.x - len, l.y - len, len * 2, len * 2);
    } else {
      LMX.translate(l.x, l.y); LMX.scale(1, l.sq || 1);
      const gr = LMX.createRadialGradient(0, 0, 0, 0, 0, l.r); gr.addColorStop(0, `rgba(${r},${g},${b},${i})`); gr.addColorStop(0.45, `rgba(${r},${g},${b},${i * 0.5})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      LMX.fillStyle = gr; LMX.fillRect(-l.r, -l.r, l.r * 2, l.r * 2);
    }
    LMX.restore();
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LMC, 0, 0); ctx.restore();
}
function glowAdd(ctx, x, y, r, c, a) { const [R_, G_, B_] = hex(c); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${R_},${G_},${B_},${a})`); g.addColorStop(1, `rgba(${R_},${G_},${B_},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
function vignette(ctx, k = 0.55, col = '0,0,8') { const g = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.35, PW / 2, PH / 2, PW * 0.62); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH); }

// ---------- постобработка спрайтов ----------
// объём: затемняем левую/дальнюю часть с холодным оттенком, светлее правую; затем тёмный контур
function volumize(cv, lightDir = 1, k = 0.42) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, id = x.getImageData(0, 0, W, H), d = id.data;
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 0) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
  const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
    const i = (yy * W + xx) * 4; if (!d[i + 3]) continue;
    let u = (xx - x0) / bw; if (lightDir < 0) u = 1 - u;
    const v = (yy - y0) / bh;
    const f = lerp(1 - k, 1.06, u) * lerp(1.04, 0.86, v * 0.8);
    d[i] = clamp(d[i] * f * (f < 1 ? 0.94 : 1), 0, 255); d[i + 1] = clamp(d[i + 1] * f * (f < 1 ? 0.96 : 1), 0, 255); d[i + 2] = clamp(d[i + 2] * f * (f < 1 ? 1.08 : 1), 0, 255);
  }
  x.putImageData(id, 0, 0); return cv;
}
function outline(cv, col = INK) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, id = x.getImageData(0, 0, W, H), d = id.data;
  const m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { d[i * 4 + 3] = d[i * 4 + 3] < 128 ? 0 : 255; m[i] = d[i * 4 + 3] ? 1 : 0; }
  const [r, g, b] = hex(col);
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const i = yy * W + xx; if (m[i]) continue;
    if ((xx > 0 && m[i - 1]) || (xx < W - 1 && m[i + 1]) || (yy > 0 && m[i - W]) || (yy < H - 1 && m[i + W])) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } }
  x.putImageData(id, 0, 0); return cv;
}
function flipCanvas(cv) { const [c, x] = mk(cv.width, cv.height); x.translate(cv.width, 0); x.scale(-1, 1); x.drawImage(cv, 0, 0); return c; }

// ---------- персонажи ----------
const SKIN = { light: ['#f6d2b4', '#e6b290', '#c08468', '#8a5444'], pale: ['#eed6c8', '#dab8a8', '#b2948a', '#7e646a'], dark: ['#b88060', '#966040', '#72442e', '#4c2a1e'], dead: ['#b8bca4', '#969a84', '#72766a', '#4a4e46'] };
const HAIR = {
  chestnut: ['#c27a44', '#93502c', '#66341c', '#3e1e12'], rusy: ['#e0bc86', '#bc9460', '#906c44', '#60482e'], dark: ['#4a3a30', '#30241e', '#1e1612', '#100c0a'],
  black: ['#4a4456', '#2c2836', '#1a1820', '#0c0b10'], ginger: ['#ff9c48', '#e0682a', '#a84418', '#6e2a10'], white: ['#ffffff', '#e2e0dc', '#b8b6b8', '#82808a'], dblond: ['#d4b47a', '#b08c5c', '#86683e', '#5a462a'],
};
const CH = {
  maxim: { name: 'Максим', h: 66, skin: 'light', hair: 'chestnut', hs: 'fringe', gl: 'thin', color: '#e0a878', sw: 15,
    voice: { f: 140, type: 'square', lp: 900, g: 0.05 },
    out: { before: { top: '#4a6a9a', inner: '#e0dcd2', pants: '#34405a', shoes: '#2a2420', open: 1 },
           after: { top: '#66704a', inner: '#3c3e48', pants: '#3a3c44', shoes: '#28221e', pack: '#5a4632', collar: '#8a7a62' } } },
  sasha: { name: 'Саша', h: 57, skin: 'light', hair: 'rusy', hs: 'long', gl: 'big', color: '#ff7a8a', sw: 12,
    voice: { f: 300, type: 'triangle', lp: 2400, g: 0.07 },
    out: { before: { top: '#8e2636', inner: '#8e2636', pants: '#2e2c36', shoes: '#201c1e', turtle: 1 },
           after: { top: '#44444e', inner: '#8e2636', pants: '#2e2c36', shoes: '#201c1e', turtle: 1, coat: 1 } } },
  nihat: { name: 'Нихат', h: 63, skin: 'dark', hair: 'dark', hs: 'short', beard: 1, color: '#ffa860', sw: 15,
    voice: { f: 118, type: 'sawtooth', lp: 700, g: 0.045 },
    out: { before: { top: '#3a3030', inner: '#9a9a9a', pants: '#2e2e36', shoes: '#1c1818' },
           after: { top: '#34405c', inner: '#2a2a30', pants: '#2e3038', shoes: '#1c1a1a', vest: '#d0702c' } } },
  denis: { name: 'Денис', h: 61, skin: 'light', hair: 'dark', hs: 'beanie', color: '#f0d060', sw: 15, round: 1,
    voice: { f: 210, type: 'square', lp: 1500, g: 0.045, j: 0.25 },
    out: { before: { top: '#c0a040', inner: '#c0a040', pants: '#34405a', shoes: '#24201e', hat: '#4a5a44' },
           after: { top: '#62603e', inner: '#56565e', pants: '#34363c', shoes: '#22201e', hat: '#7a5630' } } },
  nastya: { name: 'Настя', h: 55, skin: 'light', hair: 'dblond', hs: 'bun', color: '#b8e080', sw: 12,
    voice: { f: 360, type: 'sine', lp: 3000, g: 0.08, j: 0.3 },
    out: { before: { top: '#9a8870', inner: '#d8d0c0', pants: '#40384a', shoes: '#241e20', scarf: '#a03030', scarf2: '#3e6a40' },
           after: { top: '#7e705e', inner: '#a89e8e', pants: '#383844', shoes: '#201c1e', scarf: '#8a2a2a', scarf2: '#36583a' } } },
  timofey: { name: 'Тимофей', h: 63, skin: 'light', hair: 'ginger', hs: 'messy', freckles: 1, color: '#ffa040', sw: 15,
    voice: { f: 175, type: 'sawtooth', lp: 1200, g: 0.04 },
    out: { before: { top: '#a8302a', inner: '#2e2e2e', pants: '#34466a', shoes: '#24201e', plaid: 1, overalls: '#34466a' } } },
  yulia: { name: 'Юля', h: 56, skin: 'light', hair: 'black', hs: 'bob', color: '#9ab8e0', sw: 12,
    voice: { f: 260, type: 'square', lp: 2000, g: 0.04 },
    out: { before: { top: '#465a80', inner: '#dcd8d0', pants: '#24232a', shoes: '#18161a' },
           after: { top: '#2a2a34', inner: '#4a4c56', pants: '#24242c', shoes: '#141216', armband: '#c0303a', phones: 1 } } },
  arina: { name: 'Арина', h: 56, skin: 'light', hair: 'white', hs: 'white', scar: 1, color: '#e8e8f0', sw: 12,
    voice: { f: 420, type: 'sine', lp: 3500, g: 0.06, j: 0.06 },
    out: { before: { top: '#d8d4cc', inner: '#d8d4cc', pants: '#40404a', shoes: '#201e1e' },
           after: { top: '#8c8e84', inner: '#56564e', pants: '#44463e', shoes: '#22201e', quiver: '#6a4428' } } },
  guard: { name: 'Часовой', h: 63, skin: 'light', hair: 'dark', hs: 'helmet', color: '#b0b8a0', sw: 15,
    voice: { f: 110, type: 'square', lp: 600, g: 0.05 },
    out: { after: { top: '#4a5438', inner: '#2a2a2a', pants: '#3a4230', shoes: '#1a1a1a', mask: 1 } } },
};
const RADIO_VOICE = { f: 260, type: 'square', lp: 1400, g: 0.04, bp: 1, noise: 1 };

// ---------- спрайт: кадр 48x80, ступни (24,78), смотрит вправо ----------
const SPR = {};
function sprite(id, pose = 'stand', fr = 0, era = 'after', x = {}) {
  const key = [id, pose, fr, era, x.prop || '', x.blood ? 1 : 0, x.bandage ? 1 : 0, x.limp ? 1 : 0, x.sick || 0, id === 'z' ? (x.seed || 0) % 6 + (x.look || '') : 0].join('|');
  if (SPR[key]) return SPR[key];
  const prev = $; const [cv, c] = mk(48, 80, true); use(c);
  if (id === 'z') drawZombie(pose, fr, x); else drawPerson(CH[id], pose, fr, era, x);
  volumize(cv, 1, id === 'z' ? 0.5 : 0.4); outline(cv); use(prev);
  return (SPR[key] = { r: cv, l: flipCanvas(cv) });
}
function drawPerson(sp, pose, fr, era, x) {
  const o = sp.out[era] || sp.out.after || sp.out.before, H = sp.h, sk = SKIN[x.sick === 2 ? 'dead' : x.sick ? 'pale' : sp.skin], hc = HAIR[sp.hair];
  const fx = 24, fy = 78;
  if (pose === 'lie') { const y = 74; R(6, y - 5, 26, 7, o.top); R(6, y - 5, 26, 2, shade(o.top, 1.2)); R(32, y - 4, 12, 6, o.pants); R(43, y - 4, 4, 6, o.shoes); R(0, y - 7, 8, 9, sk[1]); R(0, y - 8, 7, 4, hc[1]); if (x.blood) { R(12, y - 2, 6, 3, '#b0242c'); R(16, y + 2, 12, 2, '#7a1820'); } return; }
  const walk = pose === 'walk' || pose === 'run', ph = walk ? [0, 1, 0, -1][fr % 4] : 0, bob = walk && fr % 2 ? -1 : 0;
  const sit = pose === 'sit', crouch = pose === 'crouch';
  const breath = pose === 'stand' && fr % 2 ? 1 : 0;
  const drop = sit ? Math.round(H * 0.28) : crouch ? Math.round(H * 0.2) : 0;
  const top = fy - H + drop + bob + breath * 0;
  const hipY = fy - Math.round(H * 0.46) + (sit ? Math.round(H * 0.22) : crouch ? Math.round(H * 0.15) : 0) + bob;
  const shY = top + 17 + breath, sw = sp.sw, sx0 = fx - Math.floor(sw / 2) + (crouch ? 2 : 0);
  const P_ = ramp(o.pants), T_ = ramp(o.top);
  // ---- ноги ----
  if (sit) { R(fx - 4, hipY - 1, 14, 5, P_[1]); R(fx + 6, hipY + 3, 5, fy - hipY - 5, P_[1]); R(fx + 6, fy - 3, 7, 3, o.shoes); R(fx - 4, hipY + 2, 12, 2, P_[2]); }
  else if (crouch) { PG([[fx - 3, hipY], [fx + 3, hipY], [fx + 10, fy - 12], [fx + 9, fy - 3], [fx + 4, fy - 3], [fx + 5, fy - 11]], P_[1]); PG([[fx - 5, hipY], [fx, hipY], [fx - 3, fy - 3], [fx - 7, fy - 3]], P_[2]); R(fx + 4, fy - 3, 7, 3, o.shoes); R(fx - 8, fy - 3, 6, 3, shade(o.shoes, 0.8)); }
  else {
    const st = pose === 'run' ? 6 : 4, bx = fx - 3 - ph * st, frx = fx + 2 + ph * st;
    PG([[fx - 5, hipY], [fx, hipY], [bx + 2, fy - 3], [bx - 3, fy - 3]], P_[2]);
    PG([[fx - 2, hipY], [fx + 4, hipY], [frx + 3, fy - 3], [frx - 2, fy - 3]], P_[1]); L(frx + 2, hipY + 6, frx + 3, fy - 4, P_[0]);
    if (x.limp) R(frx - 2, fy - 15, 5, 3, '#e8e0d4');
    R(bx - 3, fy - 3, 6, 3, shade(o.shoes, 0.8)); R(frx - 2, fy - 3, 7, 3, o.shoes); R(frx + 2, fy - 3, 3, 1, shade(o.shoes, 1.5));
  }
  // ---- рюкзак / колчан ----
  if (o.pack) { R(sx0 - 4, shY + 1, 6, 16, o.pack); R(sx0 - 4, shY + 1, 6, 2, shade(o.pack, 1.25)); R(sx0 - 4, shY + 10, 6, 1, shade(o.pack, 0.7)); }
  if (o.quiver) { PG([[sx0 - 3, shY - 5], [sx0, shY - 6], [sx0 + 4, shY + 14], [sx0 + 1, shY + 15]], o.quiver); for (let i = 0; i < 3; i++) L(sx0 - 3 + i, shY - 6 - i, sx0 - 2 + i, shY - 9 - i, '#e0d8c0'); }
  // ---- задняя рука ----
  const armL = Math.round(H * 0.34), sw2 = walk ? ph * 3 : 0;
  if (pose !== 'aim') PG([[sx0 + 1, shY + 2], [sx0 + 5, shY + 2], [sx0 + 4 + sw2, shY + armL], [sx0 + sw2, shY + armL]], T_[2]);
  // ---- торс ----
  const coat = o.coat ? 8 : o.pack ? 3 : 2;
  PG([[sx0, shY + 2], [sx0 + 2, shY], [sx0 + sw - 2, shY], [sx0 + sw, shY + 2], [fx + 6, hipY + coat], [fx - 6, hipY + coat]], T_[1]);
  R(sx0 + 1, shY + 2, 3, hipY - shY + coat - 2, T_[2]); L(sx0 + sw - 1, shY + 3, fx + 5, hipY + coat - 1, T_[0]);
  if (o.plaid) { for (let yy = shY + 3; yy < hipY; yy += 4) R(sx0 + 2, yy, sw - 3, 1, shade(o.top, 0.6)); for (let xx = sx0 + 3; xx < sx0 + sw; xx += 4) R(xx, shY + 2, 1, hipY - shY - 1, shade(o.top, 0.65)); }
  if (o.overalls) { R(fx - 3, hipY - 9, 9, 10, o.overalls); R(fx - 3, shY + 2, 2, 9, o.overalls); R(fx + 5, shY + 2, 2, 9, o.overalls); }
  if (o.vest) { PG([[sx0 + 2, shY + 1], [sx0 + sw - 3, shY + 1], [fx + 5, hipY - 1], [fx - 5, hipY - 1]], o.vest); R(sx0 + 3, shY + 8, sw - 5, 2, '#e8e8c0'); R(sx0 + 3, hipY - 5, sw - 5, 2, '#e8e8c0'); }
  if (o.open) { R(sx0 + sw - 5, shY + 1, 3, hipY - shY, o.inner); }
  if (o.coat) { R(sx0 + sw - 4, shY + 1, 3, hipY - shY + 5, o.inner); }
  if (o.turtle) R(fx - 2, top + 14, 6, 4, o.inner);
  if (o.collar) { R(sx0 + 1, shY - 2, sw - 2, 3, o.collar); D(sx0 + 1, shY - 2, sw - 2, 3, shade(o.collar, 1.3), 6); }
  if (o.scarf) { R(fx - 4, top + 14, 9, 3, o.scarf); R(fx - 2, top + 14, 3, 3, o.scarf2); R(fx + 3, top + 16, 3, 8, o.scarf); }
  if (o.armband) R(sx0 + sw - 4, shY + 6, 4, 3, o.armband);
  if (o.phones) { R(fx - 4, top + 15, 9, 2, '#2a2a30'); R(fx + 3, top + 14, 3, 3, '#46464e'); }
  if (!o.coat && !o.overalls) R(fx - 6, hipY - 1, 12, 2, shade(o.top, 0.5));
  // ---- голова ----
  const hx = fx - 6 + (crouch ? 2 : 0) + (pose === 'run' ? 1 : 0), hy = top;
  R(fx - 2, top + 13, 5, 5, sk[2]);
  spriteHead(sp, o, hx, hy, sk, hc, x);
  // ---- передняя рука и предметы ----
  const ax = sx0 + sw - 3, hand = sk[1];
  if (pose === 'aim') { R(ax - 2, shY + 3, 13, 4, T_[1]); R(ax + 11, shY + 3, 3, 3, hand); const bx2 = ax + 14; L(bx2, shY - 12, bx2 + 4, shY + 4, '#8a5a2a'); L(bx2 + 4, shY + 4, bx2, shY + 20, '#8a5a2a'); L(bx2, shY - 12, bx2, shY + 20, '#d8d0c0'); L(ax, shY + 4, bx2 + 6, shY + 4, '#c8b890'); }
  else if (pose === 'up' || x.prop === 'flare') { PG([[ax - 2, shY + 2], [ax + 2, shY + 2], [ax + 8, shY - 8], [ax + 5, shY - 11]], T_[1]); R(ax + 5, shY - 14, 4, 4, hand); if (x.prop === 'flare') { R(ax + 6, shY - 22, 3, 9, '#d8302a'); R(ax + 5, shY - 26, 5, 4, '#ffd070'); P(ax + 7, shY - 26, '#ffffff'); } }
  else if (pose === 'radio') { PG([[ax - 2, shY + 2], [ax + 2, shY + 2], [ax + 4, shY + 10], [ax, shY + 11]], T_[1]); R(ax + 1, shY - 4, 4, 8, '#2e2e34'); R(ax + 2, shY - 9, 1, 5, '#6a6a70'); R(ax + 3, shY + 3, 3, 3, hand); R(ax + 2, shY - 2, 2, 2, '#58c070'); }
  else {
    const hY = shY + armL;
    PG([[ax - 2, shY + 2], [ax + 2, shY + 2], [ax + 2 - sw2, hY], [ax - 2 - sw2, hY]], T_[1]); L(ax + 2, shY + 3, ax + 2 - sw2, hY - 1, T_[0]);
    R(ax - 2 - sw2, hY, 4, 3, hand);
    if (x.prop === 'pipe') L(ax - sw2, hY - 4, ax + 7 - sw2, hY + 14, '#9a9aa4');
    if (x.prop === 'bow') { L(ax + 4 - sw2, hY - 18, ax + 7 - sw2, hY, '#8a5a2a'); L(ax + 7 - sw2, hY, ax + 4 - sw2, hY + 14, '#8a5a2a'); L(ax + 4 - sw2, hY - 18, ax + 4 - sw2, hY + 14, '#d8d0c0'); }
    if (x.prop === 'torch') { R(ax - sw2, hY, 7, 3, '#3a3a40'); R(ax + 7 - sw2, hY, 1, 3, '#fff0b0'); }
    if (x.prop === 'radio') { R(ax - 2 - sw2, hY - 6, 4, 8, '#2e2e34'); R(ax - 1 - sw2, hY - 10, 1, 4, '#6a6a70'); }
    if (x.prop === 'box') { R(ax - 4 - sw2, hY - 4, 9, 6, '#e8e4d8'); R(ax - 4 - sw2, hY - 4, 9, 2, '#c03030'); }
  }
  if (x.blood) { R(sx0 + sw - 3, shY + 7, 2, 4, '#b0242c'); P(sx0 + sw - 4, shY + 11, '#7a1820'); }
  if (x.bandage) { R(hx + 1, hy + 3, 12, 3, '#ece4d8'); P(hx + 8, hy + 4, '#b0242c'); }
}
function spriteHead(sp, o, hx, hy, sk, hc, x) {
  const s = sp.hs;
  // задние волосы
  if (s === 'long') { PG([[hx - 1, hy + 2], [hx + 9, hy + 2], [hx + 8, hy + 28], [hx + 4, hy + 30], [hx - 2, hy + 27], [hx - 3, hy + 14]], hc[2]); L(hx, hy + 8, hx - 1, hy + 24, hc[1]); L(hx + 3, hy + 12, hx + 3, hy + 27, hc[3]); }
  if (s === 'white') { PG([[hx - 1, hy + 2], [hx + 8, hy + 2], [hx + 7, hy + 30], [hx - 1, hy + 30]], hc[2]); L(hx + 2, hy + 10, hx + 2, hy + 29, hc[1]); }
  if (s === 'bob') R(hx - 1, hy + 2, 10, 14, hc[2]);
  // голова и лицо (вправо)
  R(hx + 1, hy, 11, 15, sk[1]); R(hx, hy + 2, 13, 10, sk[1]); R(hx + 2, hy + 15, 9, 1, sk[2]);
  R(hx, hy + 2, 3, 11, sk[2]); R(hx + 10, hy + 4, 2, 2, sk[0]);
  R(hx + 3, hy + 7, 2, 3, sk[2]); P(hx + 3, hy + 8, sk[3]); // ухо
  P(hx + 13, hy + 8, sk[1]); P(hx + 13, hy + 9, sk[2]); // нос
  // глаза: ближний (белок + зрачок), дальний
  const eyeY = hy + 7;
  P(hx + 9, eyeY, '#f0ece4'); R(hx + 10, eyeY, 1, 2, '#1a1418'); P(hx + 9, eyeY + 1, sk[2]);
  P(hx + 6, eyeY, '#1a1418');
  R(hx + 8, eyeY - 2, 4, 1, hc[3]); R(hx + 5, eyeY - 2, 2, 1, hc[3]);
  R(hx + 9, hy + 12, 3, 1, '#8a4444');
  if (sp.freckles) { P(hx + 8, hy + 10, '#c06a3a'); P(hx + 11, hy + 10, '#c06a3a'); }
  if (sp.beard) { R(hx + 5, hy + 10, 8, 5, hc[2]); R(hx + 9, hy + 12, 3, 1, '#5a3030'); R(hx + 4, hy + 8, 2, 4, hc[2]); }
  if (sp.scar) L(hx + 7, hy + 9, hx + 9, hy + 12, '#d89a8a');
  if (sp.gl === 'big') { R(hx + 7, eyeY - 1, 6, 1, '#100c10'); R(hx + 7, eyeY + 2, 6, 1, '#100c10'); P(hx + 7, eyeY, '#100c10'); P(hx + 7, eyeY + 1, '#100c10'); P(hx + 12, eyeY, '#100c10'); P(hx + 12, eyeY + 1, '#100c10'); R(hx + 4, eyeY - 1, 3, 1, '#100c10'); P(hx + 4, eyeY, '#100c10'); P(hx + 11, eyeY, '#c8e0f0'); }
  if (sp.gl === 'thin') { R(hx + 8, eyeY - 1, 5, 1, '#d8e0ea'); R(hx + 8, eyeY + 2, 5, 1, '#9aa4b0'); P(hx + 12, eyeY, '#d8e0ea'); P(hx + 12, eyeY + 1, '#9aa4b0'); R(hx + 3, eyeY - 1, 5, 1, '#9aa4b0'); }
  // волосы спереди
  if (s === 'fringe') { PG([[hx - 2, hy + 9], [hx - 2, hy + 1], [hx + 1, hy - 3], [hx + 6, hy - 5], [hx + 11, hy - 3], [hx + 14, hy + 1], [hx + 14, hy + 6], [hx + 12, hy + 7], [hx + 11, hy + 3], [hx + 8, hy + 4], [hx + 5, hy + 3], [hx + 3, hy + 5], [hx + 2, hy + 10], [hx - 1, hy + 11]], hc[1]);
    L(hx + 2, hy - 2, hx + 8, hy - 3, hc[0]); L(hx + 9, hy - 1, hx + 12, hy + 2, hc[0]); L(hx, hy + 1, hx + 1, hy + 8, hc[2]); L(hx + 6, hy + 1, hx + 10, hy + 3, hc[2]); }
  if (s === 'long') { PG([[hx - 2, hy + 14], [hx - 2, hy + 2], [hx + 2, hy - 2], [hx + 9, hy - 2], [hx + 13, hy + 2], [hx + 13, hy + 4], [hx + 8, hy + 2], [hx + 4, hy + 4], [hx + 2, hy + 8], [hx + 1, hy + 14]], hc[1]); L(hx + 2, hy - 1, hx + 8, hy - 1, hc[0]); L(hx - 1, hy + 4, hx - 1, hy + 13, hc[0]); }
  if (s === 'short') { PG([[hx, hy + 6], [hx - 1, hy + 1], [hx + 2, hy - 2], [hx + 10, hy - 2], [hx + 13, hy + 1], [hx + 13, hy + 3], [hx + 4, hy + 2], [hx + 3, hy + 6]], hc[1]); L(hx + 2, hy - 1, hx + 9, hy - 1, hc[0]); }
  if (s === 'beanie') { const h_ = o.hat; PG([[hx - 2, hy + 4], [hx - 1, hy - 1], [hx + 3, hy - 4], [hx + 9, hy - 4], [hx + 13, hy], [hx + 14, hy + 4]], h_); R(hx - 2, hy + 2, 16, 3, shade(h_, 0.75)); for (let i = 0; i < 16; i += 2) P(hx - 2 + i, hy + 3, shade(h_, 0.55)); L(hx + 2, hy - 3, hx + 8, hy - 3, shade(h_, 1.3)); R(hx - 1, hy + 5, 3, 4, hc[1]); }
  if (s === 'bun') { E(hx + 3, hy - 3, 4, 3, hc[1]); P(hx + 2, hy - 5, hc[0]); PG([[hx - 2, hy + 7], [hx, hy - 1], [hx + 4, hy - 2], [hx + 10, hy - 2], [hx + 13, hy + 2], [hx + 5, hy + 2], [hx + 2, hy + 7]], hc[1]); L(hx - 2, hy + 8, hx - 2, hy + 14, hc[1]); P(hx + 12, hy + 5, hc[1]); P(hx + 12, hy + 6, hc[1]); }
  if (s === 'messy') { PG([[hx - 2, hy + 7], [hx - 3, hy + 1], [hx - 1, hy - 2], [hx + 1, hy - 5], [hx + 4, hy - 2], [hx + 6, hy - 6], [hx + 8, hy - 2], [hx + 11, hy - 4], [hx + 12, hy], [hx + 14, hy + 1], [hx + 13, hy + 3], [hx + 5, hy + 2], [hx + 3, hy + 6]], hc[1]); L(hx + 1, hy - 3, hx + 3, hy - 1, hc[0]); L(hx + 6, hy - 4, hx + 7, hy - 1, hc[0]); P(hx + 11, hy - 2, hc[0]); }
  if (s === 'bob') { PG([[hx - 2, hy + 15], [hx - 2, hy + 1], [hx + 1, hy - 2], [hx + 10, hy - 2], [hx + 14, hy + 1], [hx + 14, hy + 4], [hx + 4, hy + 4], [hx + 3, hy + 15]], hc[1]); L(hx + 1, hy - 1, hx + 9, hy - 1, hc[0]); }
  if (s === 'white') { PG([[hx - 2, hy + 15], [hx - 2, hy + 1], [hx + 1, hy - 2], [hx + 9, hy - 2], [hx + 13, hy + 2], [hx + 12, hy + 4], [hx + 4, hy + 3], [hx + 2, hy + 15]], hc[1]); L(hx + 1, hy - 1, hx + 8, hy - 1, hc[0]); L(hx - 1, hy + 3, hx - 1, hy + 14, hc[2]); }
  if (s === 'helmet') { PG([[hx - 2, hy + 6], [hx - 2, hy], [hx + 2, hy - 4], [hx + 10, hy - 4], [hx + 15, hy], [hx + 15, hy + 6]], '#4e5a3c'); R(hx - 2, hy + 5, 17, 2, '#3a4430'); L(hx + 2, hy - 3, hx + 9, hy - 3, '#6a7652'); if (o.mask) R(hx + 6, hy + 9, 8, 6, '#2a2a2c'); }
}
function drawZombie(pose, fr, x) {
  const fx = 24, fy = 78, sd = (x.seed || 0) % 6, r = rnd(sd * 97 + 11), H = 58 + sd;
  const sk = SKIN.dead, lk = x.look, cloth = lk === 'neighbor' ? '#6a4a5c' : lk === 'maw' ? '#b9bdb6' : lk === 'teacher' ? '#3d4658' : lk === 'mother' ? '#7a3f36' : ['#4a4038', '#3a4450', '#563a34', '#464a38', '#5a5450', '#3a3640'][sd], pants = ['#2e2e34', '#38342e', '#363c46'][sd % 3];
  const walk = pose === 'walk' || pose === 'run', ph = walk ? [0, 1, 0, -1][fr % 4] : 0;
  const top = fy - H + 6, hipY = fy - Math.round(H * 0.45), lean = 6;
  PG([[fx - 4, hipY], [fx, hipY], [fx - 4 - ph * 3, fy - 2], [fx - 8 - ph * 3, fy - 2]], shade(pants, 0.7));
  PG([[fx - 1, hipY], [fx + 3, hipY], [fx + 3 + ph * 3, fy - 2], [fx - 1 + ph * 3, fy - 2]], pants);
  R(fx - 9 - ph * 3, fy - 3, 5, 3, '#1a1818'); R(fx - 1 + ph * 3, fy - 3, 6, 3, '#201e1e');
  const ay = top + 18 + (fr % 2);
  PG([[fx - 1 + lean, top + 16], [fx + 3 + lean, top + 15], [fx + 19, ay + 2], [fx + 18, ay + 5]], shade(cloth, 0.7)); R(fx + 18, ay + 2, 4, 3, sk[2]);
  PG([[fx - 6 + lean, top + 14], [fx + 6 + lean, top + 14], [fx + 7, hipY + 2], [fx - 6, hipY + 2]], cloth);
  for (let i = 0; i < 4; i++) P(fx - 6 + Math.floor(r() * 13), hipY + 2, cloth);
  R(fx - 2, top + 22, 4, 4, sk[2]); R(fx + 2, top + 26, 2, 3, '#6a1a1e');
  const hx = fx + lean - 1, hy = top + 4 + (fr % 2);
  R(hx, hy, 12, 13, sk[1]); R(hx, hy, 3, 13, sk[2]); R(hx + 1, hy - 1, 9, 3, '#2a2826'); R(hx + 2, hy - 2, 4, 1, '#2a2826');
  R(hx + 6, hy + 5, 2, 2, '#121014'); R(hx + 9, hy + 5, 2, 2, '#121014'); // глазницы (свечение — в проходе эмиссии)
  R(hx + 6, hy + 8, 5, 5, '#2a080a'); P(hx + 7, hy + 8, '#c8c0a8'); P(hx + 9, hy + 8, '#c8c0a8'); P(hx + 8, hy + 12, '#c8c0a8');
  if (lk === 'neighbor' || lk === 'mother' || lk === 'teacher') { const hc = lk === 'neighbor' ? '#8d8a90' : lk === 'mother' ? '#5a3a28' : '#0e0c14', n = lk === 'teacher' ? 26 : 15; R(hx - 1, hy - 2, 12, 4, hc); R(hx - 2, hy, 4, n, hc); R(hx + 1, hy + 2, 1, n - 3, shade(hc, 0.7)); if (lk === 'teacher') { R(hx + 4, hy + 1, 2, 17, hc); R(hx + 10, hy + 1, 2, 13, hc); } PG([[fx - 6, hipY - 2], [fx + 7, hipY - 2], [fx + 9, hipY + 14], [fx - 9, hipY + 14]], shade(cloth, 0.85)); }
  if (lk === 'maw') { PG([[fx - 6, hipY - 2], [fx + 7, hipY - 2], [fx + 8, hipY + 13], [fx - 8, hipY + 13]], shade(cloth, 0.85)); R(fx + 2, top + 18, 7, 12, '#7a1c20'); }
  PG([[fx + 3 + lean, top + 15], [fx + 7 + lean, top + 15], [fx + 22, ay - 1], [fx + 21, ay + 2]], cloth); R(fx + 21, ay - 2, 4, 4, sk[1]);
  if (r() < 0.7) { R(hx + 9, hy + 12, 2, 3, '#8a1c22'); P(fx + 2, top + 20, '#8a1c22'); }
}
// позиция глаз зомби относительно ступней (для свечения)
function zEyes(seed, fr) { const sd = (seed || 0) % 6, H = 58 + sd, top = 78 - H + 6, hy = top + 4 + (fr % 2); return [[24 + 5 + 7, hy + 6], [24 + 5 + 10, hy + 6]].map(([x, y]) => [x - 24, y - 78]); }

// ---------- портреты 64x64 ----------
const PORT = {};
const EMO = {
  neutral: { b: 0, e: 'open', m: 'flat' }, soft: { b: 1, e: 'soft', m: 'smallsmile' }, smile: { b: 1, e: 'soft', m: 'smile' },
  laugh: { b: 1, e: 'closed', m: 'laugh' }, sad: { b: 2, e: 'down', m: 'frown' }, cry: { b: 2, e: 'closedsad', m: 'cry', tears: 1 },
  angry: { b: -2, e: 'narrow', m: 'grit' }, shout: { b: -2, e: 'wide', m: 'shout' }, scared: { b: 2, e: 'wide', m: 'open' },
  surprised: { b: 3, e: 'wide', m: 'o' }, pain: { b: -1, e: 'shut', m: 'grit' }, tired: { b: 1, e: 'half', m: 'flat' },
  determined: { b: -1, e: 'narrow', m: 'flat' }, worried: { b: 2, e: 'open', m: 'wobble' }, closed: { b: 0, e: 'closed', m: 'flat' },
  sly: { b: -1, e: 'half', m: 'smirk' },
};
function portrait(id, o = {}) {
  const emo = o.emo || 'neutral', era = o.era || 'after', talk = o.talk || 0, blink = o.blink ? 1 : 0;
  const key = [id, emo, era, talk, blink, o.sick ? 1 : 0, o.blood ? 1 : 0, o.tears ? 1 : 0, o.bandage ? 1 : 0, o.noGlasses ? 1 : 0].join('|');
  if (PORT[key]) return PORT[key];
  const prev = $; const [cv, c] = mk(64, 64, true); use(c);
  drawPortrait(CH[id], EMO[emo] || EMO.neutral, era, talk, blink, o);
  volumize(cv, 1, 0.38); outline(cv); use(prev);
  return (PORT[key] = cv);
}
function drawPortrait(sp, e, era, talk, blink, o) {
  const out = sp.out[era] || sp.out.after || sp.out.before, sk = SKIN[o.sick ? 'pale' : sp.skin], hc = HAIR[sp.hair], s = sp.hs;
  const T_ = ramp(out.top);
  // плечи
  SH([[1, 66], [3, 57], [13, 52], [24, 50], [40, 50], [51, 52], [61, 57], [63, 66]], T_[1], null);
  PG(spline([[1, 66], [3, 57], [13, 52], [22, 50], [16, 58], [12, 66]]), T_[2]);
  L(44, 51, 58, 56, T_[0]);
  if (out.plaid) { for (let y = 54; y < 64; y += 3) { L(3, y, 61, y, shade(out.top, 0.6)); } for (let x = 5; x < 62; x += 4) L(x, 52, x, 64, shade(out.top, 0.65)); }
  if (out.overalls) { R(14, 52, 4, 12, out.overalls); R(46, 52, 4, 12, out.overalls); R(15, 55, 2, 2, '#c8c8c8'); R(47, 55, 2, 2, '#c8c8c8'); }
  if (out.collar) { SH([[8, 56], [18, 48], [26, 54], [20, 60]], out.collar, null); SH([[56, 56], [46, 48], [38, 54], [44, 60]], shade(out.collar, 0.8), null); }
  if (out.pack) { R(10, 54, 4, 10, out.pack); R(50, 54, 4, 10, out.pack); }
  if (out.vest) { SH([[4, 58], [16, 51], [20, 64], [4, 64]], out.vest, null); SH([[60, 58], [48, 51], [44, 64], [60, 64]], shade(out.vest, 0.85), null); R(5, 59, 13, 2, '#e8e8c0'); R(46, 59, 13, 2, '#d0d0a8'); }
  if (out.armband) R(54, 56, 6, 4, out.armband);
  if (out.quiver) { L(10, 51, 36, 64, out.quiver); L(11, 51, 37, 64, out.quiver); L(12, 51, 38, 64, shade(out.quiver, 1.3)); }
  if (out.coat) { SH([[22, 50], [42, 50], [40, 64], [24, 64]], out.inner, null); }
  // шея
  R(26, 42, 12, 10, sk[1]); R(26, 42, 12, 3, sk[2]); R(26, 42, 3, 10, sk[2]);
  if (out.turtle) { SH([[22, 64], [21, 49], [24, 44], [40, 44], [43, 49], [42, 64]], out.inner, null); L(24, 47, 40, 47, shade(out.inner, 0.7)); L(24, 50, 40, 50, shade(out.inner, 0.7)); L(23, 53, 41, 53, shade(out.inner, 0.7)); L(36, 45, 38, 52, shade(out.inner, 1.25)); }
  else if (out.scarf) { SH([[19, 50], [22, 44], [42, 44], [45, 50], [40, 55], [24, 55]], out.scarf, null); R(25, 45, 5, 9, out.scarf2); R(36, 46, 4, 8, out.scarf2); R(37, 54, 6, 10, out.scarf); }
  else if (!out.coat) { PG([[24, 50], [40, 50], [32, 60]], out.inner); }
  if (out.phones) { L(21, 49, 43, 49, '#2a2a30'); L(21, 50, 43, 50, '#3a3a42'); R(18, 45, 5, 7, '#46464e'); R(41, 45, 5, 7, '#46464e'); }
  // задние волосы
  if (s === 'long') { SH([[17, 18], [32, 6], [47, 18], [50, 36], [52, 56], [43, 58], [42, 44], [22, 44], [21, 58], [12, 56], [14, 36]], hc[2], null); for (const [a, b] of [[[14, 40], [13, 55]], [[50, 40], [51, 55]], [[17, 30], [16, 46]], [[47, 30], [48, 46]]]) PL([a, b], hc[3], false); }
  if (s === 'white') SH([[18, 18], [32, 7], [46, 18], [47, 40], [49, 60], [41, 61], [40, 44], [24, 44], [21, 61], [15, 60], [17, 40]], hc[2], null);
  if (s === 'bob') SH([[16, 20], [32, 7], [48, 20], [49, 45], [40, 47], [24, 47], [15, 45]], hc[2], null);
  if (s === 'bun') { SH([[37, 4], [45, 3], [49, 9], [45, 14], [37, 12]], hc[1], null); PL(spline([[39, 6], [45, 5], [47, 9]], false), hc[0], false); }
  if (s === 'fringe') SH([[13, 22], [15, 9], [24, 3], [36, 2], [46, 6], [51, 14], [51, 30], [44, 30], [18, 30]], hc[2], null);
  // голова
  const head = [[32, 12], [40, 13], [45, 18], [47, 26], [47, 33], [45, 40], [41, 46], [36, 49.5], [32, 50.5], [28, 49.5], [23, 46], [19, 40], [17, 33], [17, 26], [19, 18], [24, 13]];
  if (sp.round) { head[5][0] += 1; head[13][0] -= 1; head[6][0] += 1; head[12][0] -= 1; }
  if (sp.beard) { head[6][0] += 1; head[12][0] -= 1; }
  PG(spline(head), sk[1]);
  SH([[47, 30], [50, 31], [50, 37], [47, 38]], sk[1], null); SH([[17, 30], [14, 31], [14, 37], [17, 38]], sk[2], null); P(15, 34, sk[3]); P(49, 34, sk[2]);
  PG(spline([[24, 14], [19, 19], [17, 27], [17, 34], [19, 41], [24, 47], [22, 40], [21, 33], [21, 25], [23, 18]]), sk[2]);
  PG(spline([[40, 20], [44, 24], [45, 30], [43, 28]]), sk[0]); // блик на скуле/лбу
  PL(spline([[25, 47], [29, 49.5], [32, 50.5], [35, 49.5], [39, 47]], false), sk[2], false);
  // лицо
  const ey = 33, lx = 25, rx = 39;
  if (era === 'after' || o.sick) { PL([[lx - 3, ey + 3], [lx + 2, ey + 4]], sk[2], false); PL([[rx - 2, ey + 4], [rx + 3, ey + 3]], sk[2], false); }
  drawEyesP(e, lx, rx, ey, blink, sp, sk);
  drawBrowsP(e, lx, rx, ey, hc, sp);
  PL([[33, 34], [34, 39], [33, 41]], sk[2], false); P(30, 41, sk[3]); P(34, 41, sk[3]); P(35, 38, sk[0]);
  drawMouthP(e, 32, 45, talk, sk);
  if (sp.freckles) [[23, 38], [26, 39], [21, 39], [40, 38], [43, 39], [38, 40], [24, 40], [42, 37]].forEach(([x, y]) => P(x, y, '#c8703e'));
  if (sp.beard) { PG(spline([[19, 38], [23, 46], [28, 50], [32, 51], [36, 50], [41, 46], [45, 38], [42, 42], [38, 44], [32, 43], [26, 44], [22, 42]]), hc[2]); D(20, 38, 25, 12, hc[1], 4); PL([[26, 42], [29, 41], [35, 41], [38, 42]], hc[2], false); L(29, 45, 35, 45, '#4a2a26'); }
  if (sp.scar) { L(20, 36, 24, 42, '#d08a7c'); L(21, 36, 25, 42, '#e8a898'); }
  if (sp.name === 'Нихат') L(41, 27, 43, 29, sk[0]);
  if (sp.name === 'Денис') { P(35, 46, sk[3]); P(36, 47, sk[3]); }
  if (sp.name === 'Максим' && era === 'after') D(23, 44, 18, 6, sk[2], 5);
  if (o.sick) { D(20, 37, 6, 4, '#d06a64', 7); D(39, 37, 6, 4, '#d06a64', 7); P(44, 22, '#d8e8f8'); P(44, 23, '#b8d0e8'); }
  frontHairP(s, hc, sp, out);
  if (sp.gl && !o.noGlasses) glassesP(sp.gl, lx, rx, ey);
  if (o.tears || e.tears) { L(lx - 1, ey + 3, lx - 1, ey + 11, '#9ac4e8'); P(lx - 1, ey + 12, '#e0f0ff'); L(rx + 1, ey + 3, rx + 1, ey + 8, '#9ac4e8'); }
  if (o.blood) { L(43, 18, 43, 26, '#b0242c'); P(44, 27, '#b0242c'); R(22, 42, 2, 2, '#b0242c'); R(46, 58, 7, 3, '#8a1c22'); }
  if (o.bandage) { R(16, 17, 33, 5, '#ece4d8'); L(16, 22, 48, 22, '#c0b8a8'); R(40, 17, 4, 4, '#b0242c'); }
}
function drawEyesP(e, lx, rx, y, blink, sp, sk) {
  const k = blink ? 'closed' : e.e, ink = '#1a1218', iris = sp.skin === 'dark' ? '#2a1a14' : sp.hair === 'white' ? '#5a7488' : sp.hair === 'ginger' ? '#4a7a4a' : sp.hair === 'rusy' ? '#5a4a3a' : '#3a2820';
  for (const cx of [lx, rx]) {
    const m = cx === lx ? 1 : -1;
    if (k === 'closed' || k === 'closedsad' || k === 'shut') {
      if (k === 'shut') PL([[cx - 3 * m, y - 1], [cx + 2 * m, y], [cx - 3 * m, y + 1]], ink, false);
      else if (k === 'closedsad') PL([[cx - 3 * m, y + 1], [cx, y], [cx + 3 * m, y - 1]], ink, false);
      else PL([[cx - 3, y], [cx, y + 1], [cx + 3, y]], ink, false);
      continue;
    }
    const lidY = k === 'wide' ? y - 3 : (k === 'half' || k === 'down' || k === 'narrow') ? y - 1 : y - 2;
    R(cx - 3, lidY + 1, 7, y + 2 - lidY, '#f2eee8');
    if (k === 'wide') R(cx - 1, y - 1, 2, 3, iris), P(cx, y - 1, '#0a0608');
    else if (k === 'half' || k === 'narrow') R(cx - 1, y, 3, 2, iris), P(cx, y, '#0a0608');
    else if (k === 'down') R(cx - 1, y, 3, 2, iris), P(cx, y + 1, '#0a0608');
    else { R(cx - 1, y - 1, 3, 3, iris); P(cx, y, '#0a0608'); P(cx + 1, y - 1, '#ffffff'); }
    PL([[cx - 4, lidY + 1], [cx - 2, lidY], [cx + 2, lidY], [cx + 4, lidY + 1]], ink, false);
    if (k === 'soft') R(cx - 3, y + 1, 7, 1, sk[1]);
    PL([[cx - 2, y + 2], [cx + 2, y + 2]], sk[2], false);
  }
}
function drawBrowsP(e, lx, rx, y, hc, sp) {
  const c = sp.hs === 'white' ? '#b0aaa4' : hc[3], b = e.b, by = y - 6 - (b >= 3 ? 1 : 0);
  for (const cx of [lx, rx]) {
    const s = cx === lx ? 1 : -1;
    const inY = by + (b > 0 ? -Math.min(2, b) : b < 0 ? Math.min(2, -b) : 0), outY = by + (b > 0 ? 1 : 0);
    PL([[cx - 4 * s, outY], [cx, by], [cx + 3 * s, inY]], c, false); PL([[cx - 3 * s, outY - 1], [cx + s, by - 1]], c, false);
  }
}
function drawMouthP(e, cx, y, talk, sk) {
  const ink = '#4a1a22', lip = sk[2], in_ = '#2a0c12', tooth = '#f0e8dc';
  let m = e.m; const big = ['shout', 'laugh', 'cry', 'o', 'open'];
  if (talk === 1 && !big.includes(m)) m = 'talk1'; if (talk === 2 && !big.includes(m)) m = 'talk2';
  switch (m) {
    case 'flat': L(cx - 3, y, cx + 3, y, ink); L(cx - 2, y + 1, cx + 2, y + 1, lip); break;
    case 'smallsmile': PL([[cx - 4, y - 1], [cx - 2, y], [cx + 2, y], [cx + 4, y - 1]], ink, false); break;
    case 'smile': SH([[cx - 5, y - 1], [cx + 5, y - 1], [cx + 2, y + 2], [cx - 2, y + 2]], in_, null); L(cx - 4, y - 1, cx + 4, y - 1, tooth); break;
    case 'smirk': PL([[cx - 3, y], [cx + 2, y], [cx + 4, y - 2]], ink, false); break;
    case 'laugh': SH([[cx - 5, y - 1], [cx + 5, y - 1], [cx + 3, y + 4], [cx - 3, y + 4]], in_, null); L(cx - 4, y - 1, cx + 4, y - 1, tooth); R(cx - 2, y + 3, 4, 1, '#b04a58'); break;
    case 'frown': PL([[cx - 4, y + 1], [cx - 2, y], [cx + 2, y], [cx + 4, y + 1]], ink, false); break;
    case 'wobble': PL([[cx - 4, y], [cx - 2, y - 1], [cx, y], [cx + 2, y - 1], [cx + 4, y]], ink, false); break;
    case 'cry': SH([[cx - 4, y + 1], [cx, y - 1], [cx + 4, y + 1], [cx, y + 3]], in_, null); break;
    case 'grit': R(cx - 4, y - 1, 9, 3, tooth); PL([[cx - 5, y - 1], [cx + 5, y - 1], [cx + 5, y + 2], [cx - 5, y + 2]], ink, true); L(cx - 1, y - 1, cx - 1, y + 2, '#b8b0a4'); break;
    case 'shout': SH([[cx - 4, y - 2], [cx + 4, y - 2], [cx + 3, y + 5], [cx - 3, y + 5]], in_, null); L(cx - 3, y - 2, cx + 3, y - 2, tooth); R(cx - 2, y + 3, 4, 2, '#b04a58'); break;
    case 'open': SH([[cx - 3, y - 1], [cx + 3, y - 1], [cx + 2, y + 2], [cx - 2, y + 2]], in_, null); break;
    case 'o': E(cx, y, 1, 2, in_); break;
    case 'talk1': SH([[cx - 3, y - 1], [cx + 3, y - 1], [cx + 1, y + 2], [cx - 1, y + 2]], in_, null); break;
    case 'talk2': L(cx - 3, y, cx + 3, y, ink); L(cx - 1, y + 1, cx + 1, y + 1, in_); break;
  }
}
function frontHairP(s, hc, sp, out) {
  const [h0, h1, h2, h3] = hc;
  if (s === 'fringe') { // объёмная каштановая чёлка набок
    SH([[15, 38], [12, 26], [13, 15], [19, 6], [27, 2], [36, 2], [44, 5], [50, 12], [52, 22], [50, 34], [47, 27], [45, 32], [43, 25], [40, 29], [37, 23], [33, 24], [29, 20], [24, 20], [20, 24], [18, 31], [17, 38]], h1, null);
    PG(spline([[13, 20], [16, 10], [22, 6], [18, 14], [16, 26]]), h2);
    PL(spline([[19, 9], [28, 5], [38, 6]], false), h0, false); PL(spline([[22, 11], [31, 9], [40, 12]], false), h0, false); PL(spline([[22, 14], [31, 15], [39, 21], [42, 26]], false), h2, false);
    PL(spline([[41, 10], [46, 17], [48, 25]], false), h2, false); PL(spline([[30, 9], [36, 13]], false), h0, false); PL(spline([[26, 17], [33, 18], [37, 22]], false), h3, false);
  }
  if (s === 'long') { // русые волнистые с пробором
    SH([[16, 40], [15, 26], [18, 15], [26, 9], [32, 8], [38, 9], [46, 15], [49, 26], [48, 40], [45, 30], [43, 22], [38, 16], [33, 13], [31, 13], [26, 16], [21, 22], [19, 30]], h1, null);
    PL(spline([[27, 11], [22, 16], [19, 26]], false), h0, false); PL(spline([[37, 11], [42, 16], [45, 26]], false), h0, false); PL(spline([[32, 9], [31, 13]], false), h3, false);
    PL(spline([[16, 40], [18, 46], [15, 52], [17, 58]], false), h0, false); PL(spline([[48, 40], [46, 46], [49, 52], [47, 58]], false), h0, false); PL(spline([[19, 30], [17, 38]], false), h2, false);
  }
  if (s === 'short') { SH([[19, 26], [18, 18], [23, 12], [32, 10], [41, 12], [46, 18], [45, 26], [43, 20], [32, 17], [21, 20]], h1, null); for (let x = 22; x < 44; x += 3) P(x, 14 + (x % 2), h0); PL(spline([[22, 19], [32, 16], [42, 19]], false), h2, false); }
  if (s === 'beanie') { const h_ = out.hat; SH([[15, 24], [16, 13], [23, 6], [32, 4], [41, 6], [48, 13], [49, 24]], h_, null); R(15, 18, 35, 6, shade(h_, 0.72)); for (let x = 16; x < 49; x += 3) L(x, 18, x, 23, shade(h_, 0.5)); PL(spline([[22, 9], [32, 7], [42, 10]], false), shade(h_, 1.3), false); R(15, 24, 4, 9, h1); R(45, 24, 4, 7, h1); }
  if (s === 'bun') { SH([[17, 30], [17, 18], [23, 11], [32, 9], [41, 11], [46, 17], [47, 26], [44, 20], [36, 16], [28, 16], [22, 20], [19, 30]], h1, null); PL(spline([[17, 30], [16, 38], [18, 44]], false), h1, false); PL(spline([[47, 26], [48, 34]], false), h1, false); PL(spline([[24, 12], [32, 11], [40, 13]], false), h0, false); PL(spline([[22, 17], [30, 15]], false), h2, false); }
  if (s === 'messy') { SH([[17, 28], [15, 18], [18, 10], [17, 4], [23, 7], [27, 2], [32, 6], [37, 1], [41, 6], [47, 4], [46, 11], [50, 16], [48, 27], [45, 20], [40, 17], [35, 20], [30, 16], [25, 20], [21, 18]], h1, null); PL([[24, 9], [27, 13]], h0, false); PL([[34, 7], [37, 12]], h0, false); PL([[42, 9], [44, 14]], h0, false); PL([[20, 12], [22, 17]], h2, false); PL([[30, 11], [31, 15]], h2, false); }
  if (s === 'bob') { SH([[15, 46], [15, 22], [19, 12], [32, 8], [45, 12], [49, 22], [49, 46], [44, 46], [44, 26], [20, 26], [20, 46]], h1, null); L(20, 26, 44, 26, h2); PL(spline([[22, 12], [32, 10], [42, 12]], false), h0, false); L(17, 30, 17, 44, h0); L(47, 30, 47, 44, h2); }
  if (s === 'white') { SH([[16, 44], [16, 22], [20, 13], [32, 9], [43, 12], [48, 20], [48, 30], [44, 20], [36, 15], [27, 17], [21, 24], [20, 44]], h1, null); PL(spline([[20, 14], [32, 10], [42, 13]], false), h0, false); L(18, 26, 18, 42, h2); SH([[44, 34], [48, 34], [49, 60], [45, 60]], h1, null); L(47, 36, 47, 58, h2); }
  if (s === 'helmet') { SH([[14, 26], [15, 14], [22, 6], [32, 4], [42, 6], [49, 14], [50, 26]], '#4e5a3c', null); R(14, 23, 37, 3, '#3a4430'); PL(spline([[20, 11], [30, 7], [40, 8]], false), '#6a7652', false); if (out.mask) { SH([[19, 38], [45, 38], [44, 50], [32, 52], [20, 50]], '#2a2a2c', null); L(22, 42, 42, 42, '#3e3e42'); } }
}
function glassesP(kind, lx, rx, y) {
  if (kind === 'thin') {
    for (const cx of [lx, rx]) { PL([[cx - 5, y - 3], [cx + 5, y - 3], [cx + 5, y + 2], [cx + 3, y + 4], [cx - 3, y + 4], [cx - 5, y + 2]], '#b8c4d0', true); P(cx + 3, y - 2, '#ffffff'); P(cx + 4, y - 1, '#e8f0f8'); }
    L(lx + 6, y - 2, rx - 6, y - 2, '#b8c4d0'); L(lx - 6, y - 2, lx - 9, y - 1, '#8a96a2'); L(rx + 6, y - 2, rx + 9, y - 1, '#b8c4d0');
  } else {
    const c = '#0e0b0e';
    for (const cx of [lx, rx]) { R(cx - 6, y - 5, 13, 2, c); R(cx - 6, y + 4, 13, 2, c); R(cx - 6, y - 5, 2, 11, c); R(cx + 5, y - 5, 2, 11, c); P(cx + 3, y - 2, '#e0f0ff'); P(cx + 2, y - 1, '#c0d8f0'); }
    R(lx + 7, y - 4, rx - lx - 13, 2, c); R(lx - 9, y - 4, 3, 2, c); R(rx + 7, y - 4, 3, 2, c);
  }
}
