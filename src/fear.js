// ===================== FEAR: лица заражённых — рельеф, свет снизу, дизеринг =====================
// Лицо строится как карта высот, освещается и квантуется в палитру. Кадры кэшируются.
const FW = 190, FH = 250, FCX = 95, FCY = 98;
const hx3 = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const R_SKIN = ['#050409', '#110d16', '#211a25', '#382d37', '#57494d', '#7d6e69', '#a59888', '#cbbfa9', '#ebe2cd'].map(hx3);
const R_ROT = ['#050409', '#0f0f14', '#1c1f20', '#30362f', '#4c5544', '#6f7a5e', '#98a17f', '#c2c8a6', '#e6e8cc'].map(hx3);
const R_WARM = ['#050409', '#150d12', '#2b191d', '#4a2d2c', '#704841', '#98695a', '#bd8f78', '#dbb89c', '#f1dcc4'].map(hx3);
const R_MEAT = ['#050103', '#16040a', '#30070d', '#560c13', '#86151b', '#b52a2a'].map(hx3);
const R_TEETH = ['#120a08', '#38261a', '#6a5236', '#9f865a', '#cdb88a', '#efe5c4'].map(hx3);
const HAIRS = { grey: ['#0c0b10', '#26242c', '#4b4852', '#807c84', '#b3afb2'].map(hx3), black: ['#040407', '#0b0a10', '#17151e', '#2a2733', '#474353'].map(hx3), ginger: ['#120604', '#3a140a', '#6c2a12', '#a3481d', '#d3743a'].map(hx3), brown: ['#0a0504', '#241410', '#45281c', '#6e432c', '#99683f'].map(hx3) };
const FACES = { // кто приходит
  neighbor: { seed: 11, ramp: R_SKIN, hair: 'grey', hairK: 'thin', eye: 'pin', grin: 1, wr: 1.6, gaunt: 1.1 },
  maw: { seed: 23, ramp: R_ROT, hair: null, eye: 'none', torn: 1, wr: 1, gaunt: 1.35 },
  teacher: { seed: 37, ramp: R_SKIN, hair: 'black', hairK: 'veil', eye: 'pin', wr: 0.9, gaunt: 1 },
  mother: { seed: 64, ramp: R_SKIN, hair: 'brown', hairK: 'thin', eye: 'milk', wr: 0.9, gaunt: 1.15, torn: 0.3 },
  walker: { seed: 52, ramp: R_ROT, hair: 'brown', hairK: 'thin', eye: 'milk', torn: 0.5, wr: 1.1, gaunt: 1.15 },
  tim: { seed: 71, ramp: R_SKIN, hair: 'ginger', hairK: 'mop', eye: 'milk', wr: 0.55, gaunt: 0.75, tears: 1, sad: 1 },
  maxim: { seed: 88, ramp: R_WARM, hair: 'brown', hairK: 'mop', eye: 'milk', wr: 0.45, gaunt: 0.7, tears: 1, sad: 1 },
};
const FACEC = {};
function vnoise(seed) { const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return lerp(lerp(h(xi, yi), h(xi + 1, yi), sx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), sx), sy); }; }
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gau = (x, y, sx, sy) => Math.exp(-(x * x) / (sx * sx) - (y * y) / (sy * sy));
function faceCv(kind, open = 1) {
  const oi = Math.round(clamp(open, 0, 1) * 4), key = kind + oi; if (FACEC[key]) return FACEC[key];
  const F = FACES[kind] || FACES.maw, op = oi / 4, N = vnoise(F.seed), W = FW, H = FH, S1 = 1 + op * 0.5;
  const hgt = new Float32Array(W * H), msk = new Uint8Array(W * H), aux = new Float32Array(W * H); // 0 пусто 1 кожа 2 рот 3 зуб 4 глазница
  const vOf = y => { const v = (y - FCY) / 88; return v < 0.3 ? v : 0.3 + (v - 0.3) / S1; };
  const halfW = v => (v < 0 ? Math.sqrt(Math.max(0, 1 - v * v * 0.98)) : 1 - 0.46 * sst(0.12, 0.9, v)) * (v > 0.72 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.72) / 0.36, 2))) : 1);
  const mw = F.grin ? 0.46 : 0.31 + op * 0.05, mh = (F.sad ? 0.02 : 0.055) + op * 0.27, my = 0.62 + op * 0.02;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = vOf(y), wob = (N(x * 0.05, y * 0.05) - 0.5) * 0.09, u = (x - FCX) / 68 + wob, hw = halfW(v); if (hw <= 0.02 || Math.abs(u) > hw) continue;
    const uu = u / hw; let z = Math.sqrt(Math.max(0, 1 - uu * uu)) * 0.95 * Math.sqrt(Math.max(0.05, 1 - v * v * 0.45));
    const au = Math.abs(u), asym = 0.03 * sst(-0.3, 0.3, u) - 0.015;
    z += 0.2 * gau(au - 0.33, v + 0.3 + asym, 0.28, 0.09); // брови
    const sd = gau(au - 0.36, v + 0.06 + asym, 0.215, 0.185); z -= 0.62 * sd * F.gaunt; // глазницы
    z += 0.16 * gau(au - 0.56, v - 0.2, 0.17, 0.1); // скулы
    z -= 0.3 * F.gaunt * gau(au - 0.52, v - 0.5, 0.17, 0.24); // впалые щёки
    z -= 0.1 * gau(au - 0.8, v + 0.25, 0.14, 0.2);
    z += 0.24 * gau(u, v - 0.1, 0.085, 0.22) + 0.12 * gau(u, v - 0.25, 0.14, 0.07); // нос
    z -= 0.5 * gau(au - 0.075, v - 0.3, 0.045, 0.034);
    z += (N(x * 0.09, y * 0.13) - 0.5) * 0.09 * F.wr + (N(x * 0.3, y * 0.34) - 0.5) * 0.05 * F.wr;
    z += Math.sin(v * 58 + N(x * 0.05, 3) * 7) * 0.013 * F.wr * sst(-0.35, -0.62, v) ; // морщины лба
    z -= 0.04 * F.wr * Math.max(0, Math.sin((au * 26 - v * 14) + N(x * 0.06, y * 0.06) * 5)) * gau(au - 0.42, v - 0.36, 0.22, 0.24);
    msk[i] = 1; aux[i] = sd;
    // рот
    const curve = F.grin ? -0.24 * au * au * 2.2 : 0.1 * au * au, jag = (N(x * 0.22, F.seed) - 0.5) * 0.05 * (1 + (F.torn || 0)) + (N(x * 0.5, 9) - 0.5) * 0.02;
    const mx = u / (mw * (1 + (F.torn || 0) * 0.25 * (N(4, y * 0.1) - 0.3))), dy = v - my - curve;
    const me = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(mx), 2.4))), up = -mh * me + jag * me, lo = mh * me + jag * me;
    if (Math.abs(mx) < 1 && dy > up && dy < lo) {
      msk[i] = 2; const depth = Math.min(dy - up, lo - dy) / (mh + 0.02); z -= 0.35 + depth * 0.5; aux[i] = depth;
      // зубы: неровные, верхний и нижний ряд
      const tw = 0.074 + 0.018 * N(F.seed, 2), ti = Math.floor(u / tw + 50), tf = (u / tw + 50) - ti, tr = N(ti * 3.7, F.seed + 5), tr2 = N(ti * 2.9, F.seed + 15);
      const len = (0.05 + tr * 0.055) * (0.55 + op * 0.65) * (tr < 0.14 ? 0.15 : 1), len2 = (0.045 + tr2 * 0.05) * (0.5 + op * 0.6) * (tr2 < 0.18 ? 0.1 : 1);
      const prof = Math.sqrt(Math.max(0, 1 - Math.pow((tf - 0.5) * 2, 4)));
      if (dy - up < len * prof || lo - dy < len2 * prof) { if (tf > 0.07 && tf < 0.93) { msk[i] = 3; z = 0.45 + 0.2 * Math.sqrt(Math.max(0, 1 - Math.pow((tf - 0.5) * 2, 2))) * Math.sqrt(Math.max(0, 1 - uu * uu)); aux[i] = Math.min(1, (dy - up < len * prof ? (dy - up) / (len + 0.001) : (lo - dy) / (len2 + 0.001))); } }
    } else { const ed = Math.min(Math.abs(dy - up), Math.abs(dy - lo)); if (Math.abs(mx) < 1.12 && ed < 0.035) { z += 0.09 * (1 - ed / 0.035); aux[i] = -(1 - ed / 0.035); } }
    hgt[i] = z;
  }
  const [cv, c] = mk(W, H, true), im = c.createImageData(W, H), px = im.data;
  const put = (i, ramp, b, x, y) => { const k = clamp(Math.floor(b * (ramp.length - 1) + BAYER[(y & 3) * 4 + (x & 3)] / 16), 0, ramp.length - 1), q = ramp[k]; px[i * 4] = q[0]; px[i * 4 + 1] = q[1]; px[i * 4 + 2] = q[2]; px[i * 4 + 3] = 255; };
  // свет: холодный снизу-слева, слабый контровой справа сверху
  const Lk = [-0.42, 0.62, 0.66], Lr = [0.86, -0.36, 0.36];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, m = msk[i]; if (!m) continue;
    const g = (a, b) => msk[a] ? hgt[a] : hgt[b] - 0.12;
    let nx = -(g(i + 1, i) - g(i - 1, i)) * 26, ny = -(g(i + W, i) - g(i - W, i)) * 26; const nl = Math.hypot(nx, ny, 1.15); nx /= nl; ny /= nl; const nz = 1.15 / nl;
    const v = vOf(y), u = (x - FCX) / 68, au = Math.abs(u);
    let d = Math.max(0, nx * Lk[0] + ny * Lk[1] + nz * Lk[2]) * 0.92 + Math.max(0, nx * Lr[0] + ny * Lr[1] + nz * Lr[2]) * 0.2;
    d *= 1 - 0.5 * sst(-0.1, -1, v); // лоб тонет в темноте
    if (m === 2) { const dp = aux[i]; put(i, R_MEAT, clamp(0.5 - dp * 0.75 + (N(x * 0.2, y * 0.2) - 0.5) * 0.25, 0, 0.7), x, y); continue; }
    if (m === 3) { put(i, R_TEETH, clamp(d * 0.9 * (0.55 + aux[i] * 0.55) + (N(x * 0.4, y * 0.4) - 0.6) * 0.25, 0.06, 1), x, y); continue; }
    const sd = aux[i] > 0 ? aux[i] : 0; d *= 1 - 0.93 * sst(0.32, 0.86, sd);
    let ramp = F.ramp, b = d;
    // вены
    const vn = Math.abs(N(x * 0.045 + 7, y * 0.045) - 0.5) + Math.abs(N(x * 0.12, y * 0.12 + 5) - 0.5) * 0.25; if (vn < 0.028 && sd < 0.4) b *= 0.62;
    // кровь: губы, подтёки
    const lip = aux[i] < 0 ? -aux[i] : 0; const drip = N(Math.floor(x / 3) * 1.7, F.seed) > 0.6 && v > 0.62 && au < mw * 1.05 && v < 0.66 + mh + N(Math.floor(x / 3) * 2.3, 1) * 0.45;
    const tear = au > 0.3 && au < 0.41 && v > 0.03 && v < 0.12 + N(Math.floor(x / 2), F.seed + 3) * 0.6 && N(Math.floor(x / 2) * 1.3, F.seed + 2) > (F.tears ? 0.9 : 0.55) && !F.tears;
    if (lip > 0.15 || (drip && op > 0.1) || tear) { ramp = R_MEAT; b = clamp(b * 1.0 + lip * 0.12, 0, 0.95); }
    put(i, ramp, clamp(Math.pow(b, 1.25) * 1.02, 0, 1), x, y);
  }
  // глаза
  const eyeY = -0.06, dot = (cx, cy, r, f) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 0.5) { const X = Math.round(cx + xx), Y = Math.round(cy + yy); f((Y * W + X), xx, yy, X, Y); } };
  const eyes = [];
  for (const s of [-1, 1]) { const ex = FCX + s * 0.36 * 68 - 2, ey = FCY + (eyeY + (s > 0 ? -0.025 : 0.015)) * 88 + 2; eyes.push([ex, ey]);
    if (F.eye === 'milk') dot(ex, ey, 8, (i, a, b2, X, Y) => { const lid = F.sad ? -1.2 + a * s * 0.22 : -4 + Math.abs(a) * 0.35; if (b2 < lid || b2 > 4.6 - Math.abs(a) * 0.42) { if (b2 < lid && b2 > lid - 2) put(i, F.ramp, 0.16, X, Y); return; } const sh = clamp(0.66 - (a * 0.05 - b2 * 0.03 + Math.hypot(a, b2) * 0.05), 0.08, 1), ir = Math.hypot(a, b2 - (F.sad ? 0.6 : 0)); put(i, R_SKIN, ir < 1.3 ? sh * 0.62 : ir < 3.4 ? sh * 0.86 : sh, X, Y); });
    if (F.eye === 'pin') { dot(ex, ey, 6, (i, a, b2, X, Y) => put(i, R_SKIN, 0.1 + Math.max(0, 0.2 - Math.hypot(a, b2) * 0.03), X, Y)); dot(ex, ey, 1, i => { px[i * 4] = 255; px[i * 4 + 1] = 252; px[i * 4 + 2] = 236; }); }
  }
  // волосы
  if (F.hair) { const hr = HAIRS[F.hair], r = rnd(F.seed * 7 + 1), strand = (x0, y0, len, dr, wv, b0) => { let x = x0, a = r() * 6; for (let k = 0; k < len; k++) { const y = Math.round(y0 + k), X = Math.round(x + Math.sin(k * 0.05 + a) * wv); if (X > 0 && X < W - 1 && y > 0 && y < H) { put(y * W + X, hr, clamp(b0 * (0.6 + 0.4 * Math.sin(k * 0.12 + a)) * (1 - k / len * 0.4), 0, 1), X, y); } x += dr; } };
    const top = FCY - 86;
    if (F.hairK === 'thin') for (let k = 0; k < 80; k++) { const q = r() * 2 - 1, sx = FCX + q * 62, sy = top + 6 + q * q * 34 + r() * 14; strand(sx, sy, 40 + r() * 120 * Math.abs(q), q * 0.22, 3, 0.25 + r() * 0.6); }
    if (F.hairK === 'veil') { for (let k = 0; k < 520; k++) { const q = r() * 2 - 1, sx = FCX + q * 66, sy = top + q * q * 40 + r() * 10; if (q > -0.34 && q < 0.06 && r() < 0.93) { strand(sx, sy, 24 + r() * 20, (q < -0.14 ? -0.8 : 0.8), 1, 0.2 + r() * 0.5); continue; } strand(sx, sy, 150 + r() * 95, q * 0.14, 3, 0.12 + r() * 0.55); } }
    if (F.hairK === 'mop') for (let k = 0; k < 900; k++) { const cl = Math.floor(r() * 26) / 26, q = cl * 2 - 1 + (r() - 0.5) * 0.12, sx = FCX + q * 66, sy = top - 6 + q * q * 52 + r() * 12, cr = rnd(Math.floor(cl * 26) + F.seed)(); strand(sx, sy, 16 + cr * 34 + r() * 8 + (Math.abs(q) > 0.86 ? 26 : 0), (cr - 0.5) * 0.9 + q * 0.05, 1.5, 0.1 + r() * 0.5 + cr * 0.2); } }
  c.putImageData(im, 0, 0); cv.eyes = eyes; cv.pin = F.eye;
  return (FACEC[key] = cv);
}
// тело: капсулы -> рельеф -> тот же свет, что и у лица. caps: [x0,y0,x1,y1,r0,r1,мат]
const BODYC = {};
const CLOTHR = c => [0.05, 0.14, 0.27, 0.44, 0.66, 0.92, 1.2].map(k => hx3(shade(c, k)));
const CLOTH = { neighbor: '#7d5468', mother: '#8c4438', maw: '#b4bab4', teacher: '#465272', walker: '#5c5346', tim: '#a8302a', maxim: '#66704a' };
function relief(key, W, H, caps, ramps, seed) {
  if (BODYC[key]) return BODYC[key]; const N = vnoise(seed), z = new Float32Array(W * H), m = new Int8Array(W * H).fill(-1);
  for (const [x0, y0, x1, y1, r0, r1, mt, z0 = 0] of caps) { const R_ = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - R_)); y < Math.min(H, Math.max(y0, y1) + R_ + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - R_)); x < Math.min(W, Math.max(x0, x1) + R_ + 1); x++) { const q = clamp(((x - x0) * dx + (y - y0) * dy) / L2, 0, 1), r = lerp(r0, r1, q), d2 = (x - x0 - dx * q) ** 2 + (y - y0 - dy * q) ** 2; if (d2 > r * r) continue; const h = Math.sqrt(r * r - d2) + z0, i = Math.floor(y) * W + Math.floor(x); if (h > z[i] || m[i] < 0) { z[i] = h; m[i] = mt; } } }
  for (let i = 0; i < W * H; i++) if (m[i] >= 0) { const x = i % W, y = (i / W) | 0; z[i] += (N(x * 0.1, y * 0.06) - 0.5) * (m[i] === 0 ? 9 : 3) + (N(x * 0.35, y * 0.35) - 0.5) * 1.6; }
  const [cv, c] = mk(W, H, true), im = c.createImageData(W, H), px = im.data;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i] < 0) continue; const g = j => m[j] < 0 ? z[i] - 5 : z[j]; let nx = g(i - 1) - g(i + 1), ny = g(i - W) - g(i + W); const l = Math.hypot(nx, ny, 2.4), d = Math.max(0, (nx * -0.42 + ny * 0.62 + 2.4 * 0.66) / l) * 0.95 + Math.max(0, (nx * 0.86 - ny * 0.36) / l) * 0.16; let ramp = ramps[m[i]], b = Math.pow(d, 1.3); if (N(x * 0.06 + 40, y * 0.06) > 0.67) { ramp = R_MEAT; b = b * 0.7; }
    const q = ramp[clamp(Math.floor(b * (ramp.length - 1) + BAYER[(y & 3) * 4 + (x & 3)] / 16), 0, ramp.length - 1)]; px[i * 4] = q[0]; px[i * 4 + 1] = q[1]; px[i * 4 + 2] = q[2]; px[i * 4 + 3] = 255; }
  c.putImageData(im, 0, 0); return (BODYC[key] = cv);
}
const torsoCv = k => { const F = FACES[k]; return relief('t' + k, 300, 190, [[150, 0, 150, 60, 27, 33, 1, 4], [122, 20, 104, 62, 8, 12, 1, 8], [178, 20, 196, 62, 8, 12, 1, 8], [150, 100, 62, 84, 50, 34, 0], [150, 100, 238, 84, 50, 34, 0], [60, 86, 22, 180, 34, 30, 0], [240, 86, 278, 180, 34, 30, 0], [150, 100, 150, 190, 74, 80, 0], [150, 66, 118, 74, 10, 16, 0, 30], [150, 66, 182, 74, 10, 16, 0, 30]], [CLOTHR(CLOTH[k] || '#5c5346'), F.ramp], F.seed); };
const handCv = k => { const F = FACES[k]; return relief('h' + k, 110, 150, [[56, 150, 56, 96, 20, 15, 0], [56, 112, 56, 84, 13, 15, 1, 2], [44, 84, 24, 52, 7, 6, 1, 5], [24, 52, 22, 26, 6, 5, 1, 9], [53, 78, 46, 40, 7, 6, 1, 6], [46, 40, 48, 12, 6, 4.5, 1, 11], [62, 78, 66, 38, 7, 6, 1, 6], [66, 38, 64, 10, 6, 4.5, 1, 11], [69, 84, 86, 52, 6.5, 5.5, 1, 5], [86, 52, 84, 28, 5.5, 4, 1, 9], [44, 100, 18, 88, 7, 6, 1, 4], [18, 88, 8, 70, 6, 4.5, 1, 7], [22, 26, 23, 16, 3, 1.5, 2, 13], [48, 12, 49, 3, 3, 1.4, 2, 14], [64, 10, 63, 2, 3, 1.4, 2, 14], [84, 28, 82, 19, 3, 1.4, 2, 13]], [CLOTHR(CLOTH[k] || '#5c5346'), F.ramp, CLOTHR('#4a3a2a')], F.seed + 3); };
function drawFaceBig(ctx, kind, cx, cy, sc, open, o = {}) { // cx,cy — точка между глаз
  const f = faceCv(kind, open), w = FW * sc, h = FH * sc; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = o.a == null ? 1 : o.a;
  ctx.translate(Math.round(cx), Math.round(cy)); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
  if (o.body) { const b = torsoCv(kind); ctx.drawImage(b, -150 * sc, 74 * sc, 300 * sc, 190 * sc); }
  ctx.drawImage(f, -FCX * sc, -(FCY - 5) * sc, w, h);
  if (f.pin === 'pin' || o.glow) for (const [ex, ey] of f.eyes) glowAdd(ctx, (ex - FCX) * sc, (ey - FCY + 5) * sc, 7 * sc, '#dfe8ff', o.glow || 0.5);
  if (o.hands) { const hd = handCv(kind), e = o.hands, hs = sc * (0.55 + e * 0.75); for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * (62 + e * 44) * sc, (150 - e * 78 + (o.hj ? (Math.random() - 0.5) * 8 : 0)) * sc); ctx.scale(-s, 1); ctx.rotate(-0.28 + e * 0.12); ctx.drawImage(hd, -55 * hs, -60 * hs, 110 * hs, 150 * hs); ctx.restore(); } }
  ctx.restore();
}
// ---------------- скример ----------------
const SCARE = { t: -9, d: 0, kind: 'maw', how: 'lunge' };
const WARM = []; // заранее рисуем кадры лиц, чтобы не дёргалось
function warm(...kinds) { for (const k of kinds) { WARM.push([k, -1]); WARM.push([k, -2]); for (let i = 0; i <= 4; i++) if (!FACEC[k + i]) WARM.push([k, i / 4]); } }
function drawScare(ctx, now, fx) {
  const e = now - SCARE.t, d = SCARE.d; if (e < 0 || e > d) return false;
  const q = e / d, inT = Math.min(1, e / 0.17), ease = inT * inT * inT, J = () => Math.random() - 0.5;
  ctx.globalAlpha = 1; ctx.fillStyle = q > 0.93 ? '#000' : 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, PW, PH);
  if (q > 0.93) return true; // резко в черноту
  const g = ctx.createRadialGradient(160, 90, 10, 160, 90, 190); g.addColorStop(0, `rgba(70,6,10,${0.5 * ease})`); g.addColorStop(1, 'rgba(0,0,0,.9)'); ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  const hold = Math.max(0, e - 0.17), open = Math.min(1, 0.1 + ease * 0.9) * (hold > 0 ? 0.86 + Math.random() * 0.14 : 1);
  let sc = 0.26 + ease * 0.62 + hold * 0.62, cx = 160 + J() * 12 * inT, cy = 62 + J() * 10 * inT, rot = J() * 0.09 * inT;
  if (SCARE.how === 'drop') { cy = -110 + ease * 215 + J() * 10; rot += Math.PI + 0.12; sc = 0.78 + hold * 0.55; }
  if (SCARE.how === 'side') { cx = 470 - ease * 300 + J() * 12; rot += -0.35 * (1.3 - ease); sc = 0.84 + hold * 0.55; }
  drawFaceBig(ctx, SCARE.kind, cx, cy, sc, open, { rot, flip: fx && Math.random() < 0.12, glow: 0.35, body: 1, hands: clamp(ease * 0.45 + hold * 1.1, 0, 1), hj: 1 });
  if (fx) { // разрывы строк и двоение
    const [c, x] = SCARE.cv || (SCARE.cv = mk(PW, PH)); x.drawImage(ctx.canvas, 0, 0);
    for (let i = 0; i < 6; i++) { const y = Math.random() * PH, h = 2 + Math.random() * 10; ctx.drawImage(c, 0, y, PW, h, J() * 30, y, PW, h); }
    ctx.globalAlpha = 0.22; ctx.drawImage(c, 5 + J() * 8, 0); ctx.globalAlpha = 1;
    const st = Math.floor(e * 15) % 4; if (st === 1 && hold > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#c01018'; ctx.fillRect(0, 0, PW, PH); ctx.globalCompositeOperation = 'source-over'; }
    if (st === 3 && hold > 0.1 && Math.random() < 0.4) { ctx.fillStyle = 'rgba(0,0,0,.85)'; ctx.fillRect(0, 0, PW, PH); }
  }
  vignette(ctx, 0.85, '0,0,0'); return true;
}
// ---------------- дверной глазок ----------------
function drawPeep(ctx, stage, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, PW, PH); if (stage === 'door') return;
  ctx.save(); ctx.beginPath(); ctx.arc(160, 88, 84, 0, 7); ctx.clip(); use(ctx);
  if (stage === 'eye') { // чужой глаз вплотную
    const r = rnd(5); R(70, 0, 180, 180, '#8d7f6c'); const g = ctx.createRadialGradient(150, 100, 6, 160, 90, 92); g.addColorStop(0, '#cfc4a8'); g.addColorStop(0.6, '#a08d72'); g.addColorStop(1, '#1a0c0c'); ctx.fillStyle = g; ctx.fillRect(70, 0, 180, 180);
    for (let i = 0; i < 26; i++) { const a = r() * 6.28; let x = 160 + Math.cos(a) * 82, y = 88 + Math.sin(a) * 82; for (let k = 0; k < 26; k++) { P(x, y, k < 14 ? '#7a1a1c' : '#9c4a40'); x += (160 - x) * 0.035 + (r() - 0.5) * 3; y += (88 - y) * 0.035 + (r() - 0.5) * 3; } }
    const jx = Math.round(Math.sin(t * 17) * 1.4 + (Math.floor(t * 3) % 2) * 2), pr = 9 + Math.sin(t * 9) * 1.5;
    E(160 + jx, 88, 34, 34, '#4c5a56'); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.28; L(160 + jx + Math.cos(a) * 14, 88 + Math.sin(a) * 14, 160 + jx + Math.cos(a) * 32, 88 + Math.sin(a) * 32, i % 3 ? '#6d7d74' : '#2c3836'); } E(160 + jx, 88, Math.round(pr), Math.round(pr), '#020203'); R(148 + jx, 72, 7, 5, '#e9e6da'); D(70, 0, 180, 30, '#1a0c0c', 9); D(70, 140, 180, 40, '#1a0c0c', 8);
  } else { // коридор
    const on = stage !== 'off', V = 160, H_ = 80;
    PG([[60, 0], [V - 22, H_ - 22], [V - 22, H_ + 28], [60, 180]], '#3b4038'); PG([[260, 0], [V + 22, H_ - 22], [V + 22, H_ + 28], [260, 180]], '#2e332d'); PG([[60, 0], [260, 0], [V + 22, H_ - 22], [V - 22, H_ - 22]], '#24261f'); PG([[60, 180], [260, 180], [V + 22, H_ + 28], [V - 22, H_ + 28]], '#4a463c'); R(V - 22, H_ - 22, 44, 50, '#1d201b'); R(V - 8, H_ - 8, 16, 36, '#100f0d');
    for (const [a, b] of [[0.18, 0.42], [0.58, 0.72]]) for (const s of [-1, 1]) { const X = k => V + s * lerp(100, 22, k), yT = k => lerp(18, H_ - 14, k), yB = k => lerp(172, H_ + 28, k); PG([[X(a), yT(a)], [X(b), yT(b)], [X(b), yB(b)], [X(a), yB(a)]], '#1c1712'); }
    for (let i = 1; i < 6; i++) { const y = H_ + 28 + i * i * 3; L(60, y, 260, y, '#38352c'); } R(V - 3, H_ - 38, 7, 3, on ? '#fff0c0' : '#3a3a34');
    const fig = (sc, x, y) => { const s = sprite('z', 'stand', 1, 'after', { seed: 1, look: 'neighbor' }).l; ctx.drawImage(s, Math.round(x - 24 * sc), Math.round(y - 78 * sc), 48 * sc, 80 * sc); };
    if (stage === 'far') fig(0.62, 161, H_ + 30); if (stage === 'mid') fig(1.35, 156, H_ + 62);
    if (stage === 'near') drawFaceBig(ctx, 'neighbor', 160, 84, 0.52, 0, { rot: 0.42, glow: 0.35, body: 1 });
    const g = ctx.createRadialGradient(V, H_ - 34, 4, V, H_, 100); g.addColorStop(0, 'rgba(255,214,140,.32)'); g.addColorStop(0.5, 'rgba(20,16,20,.35)'); g.addColorStop(1, 'rgba(0,0,0,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH); if (!on) { ctx.fillStyle = 'rgba(0,0,0,.93)'; ctx.fillRect(0, 0, PW, PH); }
  }
  ctx.restore(); const g = ctx.createRadialGradient(160, 88, 58, 160, 88, 86); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
}
// портрет, который «ошибся» на долю секунды
function corruptPortrait(x) { use(x); D(0, 0, 64, 64, '#0a0610', 7); for (const cx of [25, 39]) { E(cx, 33, 5, 5, '#030205'); P(cx, 33, '#fffbe8'); P(cx + 1, 33, '#fffbe8'); } E(32, 47, 6, 7, '#0c0103'); for (let i = -5; i <= 5; i += 2) { R(32 + i, 41, 1, 3, '#d9c9a0'); R(32 + i, 51, 1, 2, '#d9c9a0'); } for (let y = 0; y < 64; y += 5) { const im = x.getImageData(0, y, 64, 2); x.putImageData(im, Math.round((Math.random() - 0.5) * 12), y); } }
