'use strict';
/* =========================================================
   EKRAN ÇİZİMİ: oyun dünyası (kamera, karanlık, karakterler)
   ve ana menüdeki dedektif masası.
   ========================================================= */
const cv = $('c'), ctx = cv.getContext('2d');
const darkC = document.createElement('canvas'), dctx = darkC.getContext('2d');
const ART = {};
// ---- aranan eşyalar: çekmece / kapak / kapı açılma animasyonu ----
// k: 0 kapalı → 1 tam açık. Ön yüz o.face (e/w/s) ya da duvara göre tahmin edilir.
const OPEN_KIND = { nightstand: 'drawer', dresser: 'drawer', desk: 'drawer', cabinet: 'door', counter: 'door', fridge: 'door', washer: 'round', shelf: 'books', crate: 'lid', toybox: 'lid', trash: 'lid' };
function objFront(s, o) {
  if (o.face) return o.face;
  if (o._front) return o._front;
  const fl = (x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h && 'wtcbgdhGsrp'.includes(s.g[y][x]);
  const colFree = x => { for (let y = o.y; y < o.y + o.h; y++) if (!fl(x, y)) return false; return true; };
  const rowFree = y => { for (let x = o.x; x < o.x + o.w; x++) if (!fl(x, y)) return false; return true; };
  const E = colFree(o.x + o.w), Wf = colFree(o.x - 1), S = rowFree(o.y + o.h), N = rowFree(o.y - 1);
  let f = 's';
  if (o.h > o.w && E !== Wf) f = E ? 'e' : 'w';
  else if (S) f = 's'; else if (E && !Wf) f = 'e'; else if (Wf && !E) f = 'w'; else if (N) f = 'n';
  return (o._front = f);
}
function drawOpen(c, s, o, k, shake) {
  const kind = OPEN_KIND[o.t]; if (!kind || k <= 0) return;
  const f = kind === 'lid' ? 's' : objFront(s, o), side = f === 'e' || f === 'w', W = side ? o.h : o.w, D = side ? o.w : o.h; // kapaklar üstte: yönden bağımsız
  c.save(); c.translate(o.x + o.w / 2 + (shake || 0), o.y + o.h / 2);
  c.rotate(f === 'e' ? -Math.PI / 2 : f === 'w' ? Math.PI / 2 : f === 'n' ? Math.PI : 0); // yerel çerçeve: ön yüz +y
  const F = D / 2, P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  // yerel sağ (+x) ve sol yanda, ön yüz hizasındaki karo dolu mu: kapak duvar tarafındaki menteşeden açılır, kitap dolu yere dökülmez
  const R = { s: [1, 0], n: [-1, 0], e: [0, -1], w: [0, 1] }[f], Fv = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[f];
  const blocked = (x, y) => x < 0 || y < 0 || x >= s.w || y >= s.h || !'wtcbgdhGsrp'.includes(s.g[y][x]) || solidAt(s, x, y, 'p');
  const cx = Math.floor(o.x + o.w / 2 - 0.01), cy = Math.floor(o.y + o.h / 2 - 0.01), half = Math.ceil(W / 2);
  const rightBlk = blocked(cx + R[0] * half, cy + R[1] * half), leftBlk = blocked(cx - R[0] * half, cy - R[1] * half);
  const frontBlk = blocked(Math.floor(o.x + o.w / 2 - 0.01) + Fv[0] * Math.ceil(D / 2), Math.floor(o.y + o.h / 2 - 0.01) + Fv[1] * Math.ceil(D / 2));
  if (kind === 'drawer') { // çekmece öne kayar: yan tahtalar, karanlık iç, ön kapak ve kulp
    const dw = W >= 1.5 ? Math.min(W - 0.4, 1.7) : Math.min(W - 0.3, o.t === 'nightstand' ? 0.62 : 0.8), ext = 0.34 * k, x0 = -dw / 2; // geniş eşyada geniş çekmece
    P(x0 + 0.03, F - 0.04, dw, ext + 0.06, 'rgba(0,0,0,.35)');
    P(x0, F - 0.06, dw, ext + 0.06, '#7a4a28'); P(x0 + 0.04, F - 0.06, dw - 0.08, ext, '#24160c');
    if (k > 0.5) { P(x0 + 0.1, F - 0.02, 0.16, 0.12, '#e8e0d0'); P(x0 + dw - 0.24, F + 0.02, 0.1, 0.08, '#8a5a8a'); if (dw > 1) P(x0 + dw / 2 - 0.1, F, 0.2, 0.06, '#a8a090'); }
    P(x0 - 0.02, F + ext - 0.06, dw + 0.04, 0.08, '#94603a'); P(x0 - 0.02, F + ext + 0.01, dw + 0.04, 0.02, '#140b06'); if (dw > 1) { P(x0 + dw * 0.25 - 0.05, F + ext - 0.04, 0.1, 0.04, '#c99a5a'); P(x0 + dw * 0.75 - 0.05, F + ext - 0.04, 0.1, 0.04, '#c99a5a'); } else P(-0.05 + x0 + dw / 2, F + ext - 0.04, 0.1, 0.04, '#c99a5a');
  } else if (kind === 'door') { // kapak menteşeden döner (en çok ~75°), arkası karanlık
    const col = o.t === 'fridge' ? '#e8ecf0' : o.white || o.ecza ? '#efe6cc' : '#7a4a28', L = Math.min(W - 0.2, 0.8), hr = rightBlk && !leftBlk, hx = hr ? L / 2 : -L / 2, a = (hr ? -1 : 1) * k * 1.3; // menteşe dolu (duvar) tarafta
    P(-L / 2, F - 0.18, L, 0.16 * Math.min(1, k * 1.5), '#1a0f08'); if (k > 0.5) P(-L / 2 + 0.12, F - 0.15, 0.16, 0.1, o.t === 'fridge' ? '#c8a050' : '#d8d0c0');
    c.save(); c.translate(hx, F); c.rotate(a); if (hr) c.scale(-1, 1);
    P(0.02, 0.02, L, 0.12, 'rgba(0,0,0,.35)'); P(0, -0.02, L, 0.12, '#140b06'); P(0.015, -0.005, L - 0.03, 0.09, col); P(0.015, -0.005, L - 0.03, 0.02, 'rgba(255,255,255,.3)'); P(L - 0.14, 0.02, 0.07, 0.04, '#c99a5a');
    c.restore();
  } else if (kind === 'round') { // çamaşır makinesi: yuvarlak kapak yana açılır, içi karanlık
    c.fillStyle = `rgba(14,18,24,${Math.min(1, k * 1.5)})`; c.beginPath(); c.arc(0, F - 0.42, 0.2, 0, 7); c.fill();
    const dx = (leftBlk && !rightBlk ? 0.3 : rightBlk && !leftBlk ? -0.3 : 0.3) * k, dy = 0.12 * k; // kapak boş tarafa açılır c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(dx + 0.03, F - 0.3 + dy + 0.04, 0.22, 0.2 - 0.06 * k, 0, 0, 7); c.fill();
    c.fillStyle = '#c8ccd4'; c.beginPath(); c.ellipse(dx, F - 0.3 + dy, 0.22, 0.2 - 0.06 * k, 0, 0, 7); c.fill();
    c.fillStyle = '#7aa0c0'; c.beginPath(); c.ellipse(dx, F - 0.3 + dy, 0.14, 0.12 - 0.04 * k, 0, 0, 7); c.fill();
  } else if (kind === 'books') { // raftan kitaplar dökülür, rafta boşluk kalır
    const cols = ['#a83a2a', '#3a6a9a', '#c9a23a', '#4a8a4a'];
    const gw = W >= 1.5 ? W - 0.6 : Math.min(0.5, W - 0.4), nb = W >= 1.5 ? Math.round(W * 2.5) : 3; // geniş rafta geniş boşluk, daha çok kitap
    P(-gw / 2, F - 0.2, gw, 0.14, 'rgba(10,6,3,.9)');
    for (let i = 0; i < nb; i++) { const r = frontBlk ? -0.12 : 0.08 + 0.22 * k * (0.8 + (i % 3) * 0.12); c.save(); c.translate(-gw / 2 + 0.1 + (gw - 0.2) * (nb > 1 ? i / (nb - 1) : 0.5), F + r); c.rotate(((i % 3) - 1) * 0.6 * k + 0.2 * k); P(-0.12, -0.07, 0.24, 0.14, '#140b06'); P(-0.11, -0.06, 0.22, 0.12, cols[(i + o.x) % 4]); P(-0.11, -0.06, 0.03, 0.12, 'rgba(255,255,255,.3)'); c.restore(); }
  } else if (kind === 'lid') { // kapak kayar, içi görünür
    const tr = o.t === 'trash', iw = tr ? 0.46 : W - 0.24, ih = tr ? 0.42 : D - 0.3; // çöp kutusu: yalnız ağzı kararır
    P(-iw / 2, -D / 2 + 0.12, iw, ih, `rgba(20,12,6,${0.9 * Math.min(1, k * 1.4)})`);
    if (tr && k > 0.4) { P(-0.36, -D / 2 + 0.72, 0.14, 0.09, '#d8d0c0'); P(0.26, -D / 2 + 0.82, 0.12, 0.07, '#c8b890'); }
    const lw = tr ? 0.6 : Math.min(W - 0.16, 0.84); c.save(); c.translate(0.28 * k, -0.12 * k); c.rotate(0.35 * k);
    P(-lw / 2, -D / 2 + 0.06, lw, 0.16, '#140b06'); P(-lw / 2 + 0.02, -D / 2 + 0.07, lw - 0.04, 0.13, o.t === 'trash' ? '#5a6a6a' : o.t === 'toybox' ? '#c94a6a' : '#a8703f');
    c.restore();
  }
  c.restore();
}
// açılma durumu: aranırken (basılı tutarken) yarı açılıp sallanır, arama bitince tam açılır ve vaka boyunca açık kalır
const openFx = { cid: null, t: {}, k0: {}, hk: {} };
function drawSearched(c, s, now) {
  if (openFx.cid !== G.caseId) { openFx.cid = G.caseId; openFx.t = {}; openFx.k0 = {}; openFx.hk = {}; }
  const hi = hold && hold.a === 'search' && hold.tgt && hold.tgt.kind === 'obj' ? hold.tgt.i : -1;
  for (const i in openFx.hk) if (+i !== hi) delete openFx.hk[i];
  for (const i of G.searched) {
    const o = s.O[i]; if (!o) continue;
    if (openFx.t[i] === undefined) { openFx.t[i] = now; openFx.k0[i] = openFx.hk[i] || 0; }
    const e = Math.min(1, (now - openFx.t[i]) / 300), k0 = openFx.k0[i];
    if (OPEN_KIND[o.t]) drawOpen(c, s, o, k0 + (1 - k0) * (1 - Math.pow(1 - e, 3)), 0);
    else { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(o.x + 0.2, o.y + o.h - 0.25, Math.min(0.6, o.w - 0.4), 0.12); } // türü tanımsız eşya (toprak, posta kutusu): eski işaret
  }
  if (hi >= 0 && !G.searched.has(hi)) { const o = s.O[hi], p = Math.min(1, hold.t / hold.need), k = 0.12 + 0.5 * p; openFx.hk[hi] = k; if (o && OPEN_KIND[o.t]) drawOpen(c, s, o, k, Math.sin(now / 45) * 0.012); }
}

// ---- hava durumu: yağmur, fırtına (şimşek), kar, sis — yalnız dışarıda, yalnız görüntü ----
let wxFlash = 0, wxNext = 6, wxLast = 0;
const wmod = (a, b) => ((a % b) + b) % b;
const wh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; // eşit dağılımlı sözde rastgele (hava parçacıkları)
function snowArt(s) { // karla örtülü zemin (dışarısı), bir kez hazırlanır
  if (ART['snow' + s.id]) return ART['snow' + s.id];
  const c = document.createElement('canvas'); c.width = s.w * R; c.height = s.h * R; const m = c.getContext('2d');
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (isIndoor(s, x + 0.5, y + 0.5)) continue; const ch = s.g[y][x], px = x * R, py = y * R;
    if ('gdhG'.includes(ch)) { m.fillStyle = 'rgba(226,233,243,.62)'; m.fillRect(px, py, R, R); for (let k = 0; k < 6; k++) { m.fillStyle = k & 1 ? 'rgba(255,255,255,.55)' : 'rgba(190,200,220,.35)'; m.fillRect(px + ((hash(x * 7 + k, y) * 29) | 0), py + ((hash(x, y * 7 + k) * 29) | 0), 3, 2); } }
    else if ('sprF'.includes(ch)) { m.fillStyle = 'rgba(226,233,243,.32)'; m.fillRect(px, py, R, R); }
  }
  return (ART['snow' + s.id] = c);
}
function wxTick() {
  const nw = performance.now(), dt = wxLast ? Math.min(0.5, (nw - wxLast) / 1000) : 0; wxLast = nw; // gerçek zaman: düşük kare hızında da şimşek çabuk söner
  if (wxFlash > 0) wxFlash = Math.max(0, wxFlash - dt * 2.6);
  if (wxNow() !== 'firtina' || !G || G.phase === 'lobby') return;
  wxNext -= dt; if (wxNext > 0) return;
  wxNext = 9 + Math.random() * 16; wxFlash = 1;
  setTimeout(() => { wxFlash = Math.max(wxFlash, 0.7); }, 140); // çift çakma
  if (typeof thunder === 'function') setTimeout(thunder, 600 + Math.random() * 2400);
}
function drawWeather(s, now, w, h, S) {
  const k = wxNow(); if (k === 'acik' || !s.indoors) return;
  const q = [0.45, 0.7, 1][SET.gfx] ?? 1, t = now / 1000, vw = w / S + 2, vh = h / S + 2, x0 = camX - 1, y0 = camY - 1, area = vw * vh;
  ctx.save(); ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);
  ctx.beginPath(); ctx.rect(x0, y0, vw, vh); for (const I of s.indoors) ctx.rect(I.x0 + 1, I.y0 + 1, I.x1 - I.x0 - 1, I.y1 - I.y0 - 1); ctx.clip('evenodd'); // ev içi kuru
  if (k === 'yagmur' || k === 'firtina') {
    const st = k === 'firtina', n = (area * (st ? 2.2 : 1.4) * q) | 0, sl = st ? 0.38 : 0.18, sp = st ? 16 : 11, L = st ? 0.6 : 0.45;
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const y = y0 + wmod(wh(i, 23) * vh + t * sp - camY, vh), x = x0 + wmod(wh(i, 11) * vw - camX - (y - y0) * sl, vw); ctx.moveTo(x, y); ctx.lineTo(x - L * sl, y + L); }
    ctx.strokeStyle = 'rgba(175,195,232,.38)'; ctx.lineWidth = 0.035; ctx.stroke();
    ctx.fillStyle = 'rgba(195,212,240,.4)'; // yerde sıçramalar
    for (let i = 0; i < n / 5; i++) { const f = wh(i, 5) + t * 2.2, cy = Math.floor(f), ph = f - cy, x = x0 + wmod(wh(i, cy) * vw - camX, vw), y = y0 + wmod(wh(cy, i) * vh - camY, vh), r = 0.06 + ph * 0.16; ctx.globalAlpha = 1 - ph; ctx.fillRect(x - r, y - 0.02, r * 2, 0.04); }
    ctx.globalAlpha = 1;
    for (const o of s.O) { if (o.t !== 'window' || o.x < x0 - 1 || o.y < y0 - 1 || o.x > x0 + vw || o.y > y0 + vh) continue; // camlarda süzülen damlalar
      for (let j = 0; j < 3; j++) { const ph = wmod(wh(o.x * 3 + j, o.y) + t * 0.5, 1); ctx.fillStyle = 'rgba(205,228,255,.6)'; ctx.fillRect(o.x + 0.25 + j * 0.22, o.y + 0.32 + ph * 0.36, 0.04, 0.1); } }
  } else if (k === 'kar') {
    const n = (area * 1.1 * q) | 0; ctx.fillStyle = 'rgba(246,249,255,.85)';
    for (let i = 0; i < n; i++) { const y = y0 + wmod(wh(i, 23) * vh + t * (0.9 + wh(i, 4) * 0.8) - camY, vh), x = x0 + wmod(wh(i, 11) * vw - camX + Math.sin(t * 1.3 + i) * 0.35, vw), z = wh(i, 9) < 0.3 ? 0.1 : 0.065; ctx.fillRect(x, y, z, z); }
  } else if (k === 'sis') {
    const Y = s.yard || { x0: 0, y0: 0, x1: s.w, y1: s.h }, sw = Y.x1 - Y.x0 + 12, sh = Y.y1 - Y.y0 + 10, n = (26 * (0.6 + 0.4 * q)) | 0;
    for (let i = 0; i < n; i++) { const r = 2.6 + wh(i, 2) * 3.4, x = Y.x0 - 6 + wmod(wh(i, 3) * sw + t * (0.18 + wh(i, 6) * 0.2), sw), y = Y.y0 - 4 + wh(i, 7) * sh + Math.sin(t * 0.2 + i) * 0.6;
      if (x + r < x0 || x - r > x0 + vw || y + r < y0 || y - r > y0 + vh) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(150,160,178,.3)'); g.addColorStop(1, 'rgba(150,160,178,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.fillStyle = 'rgba(140,150,168,.15)'; ctx.fillRect(x0, y0, vw, vh);
  }
  ctx.restore();
  if (wxFlash > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(190,205,255,${0.16 * wxFlash})`; ctx.fillRect(0, 0, w, h); ctx.restore(); }
}
let dpr = 1, ppt = 50, camX = 0, camY = 0, lookX = 0, lookY = 0, flashT = 0, sprayFx = [];
function resize() {
  dpr = Math.min([1, 1.5, 2][SET.gfx] ?? 2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  darkC.width = cv.width; darkC.height = cv.height;
  ppt = clamp(Math.min(innerWidth, innerHeight) / [8.5, 10.5, 13][SET.view ?? 1], 22, 100);
  const dk = $('desk'); dk.width = cv.width; dk.height = cv.height;
}
addEventListener('resize', resize);
function sceneArt(s) { return ART[s.id] || (ART[s.id] = buildSceneArt(s)); }
const screenToWorld = (cx, cy) => ({ x: cx / ppt + camX, y: cy / ppt + camY });

// bir varlığın izleyiciye görünürlüğü (0–1)
function visOf(s, vr, lights, e) {
  const d = Math.hypot(e.x - vr.x, e.y - vr.y);
  if (d > 1.2 && !los(s, vr.x, vr.y, e.x, e.y)) return 0;
  let a = ambientAt(s, e.x, e.y);
  for (const L of lights) { if (a >= 1) break; const f = flashCone(L, e, L.hid); if (f > a && (L === vr || los(s, L.x, L.y, e.x, e.y))) a = f; }
  return Math.min(1, a * 1.1);
}
const VSEAT = { C: null, m: {}, n: 0 };
// karavandaki mantar panoda canlı sinir kartı (sağdaki notun yerine)
function drawPanoCard(g, s) {
  const o = s.O.find(q => q.t === 'tvwall'); if (!o || typeof fear === 'undefined') return;
  const u = 1 / 32, x = o.x + 92 * u, y = o.y + 3 * u, w = 20 * u, h = 20 * u, v = Math.round(fear);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + u, y + u, w, h);
  g.fillStyle = '#f2ead8'; g.fillRect(x, y, w, h);
  g.fillStyle = '#8a1f1a'; g.font = `700 ${4.2 * u}px monospace`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('SİNİR', x + w / 2, y + 2.5 * u);
  g.fillStyle = '#2a2018'; g.font = `700 ${7 * u}px monospace`; g.fillText(String(v), x + w / 2, y + 7 * u);
  g.fillStyle = '#d2c8b2'; g.fillRect(x + 2 * u, y + 15.5 * u, w - 4 * u, 2 * u);
  g.fillStyle = fear > 60 ? '#8a9a6a' : fear > 30 ? '#c98a3a' : '#b02a24'; g.fillRect(x + 2 * u, y + 15.5 * u, (w - 4 * u) * v / 100, 2 * u);
  g.fillStyle = '#c8281e'; g.beginPath(); g.arc(x + w / 2, y + 0.5 * u, 1.7 * u, 0, 7); g.fill();
  g.textAlign = 'start'; g.textBaseline = 'alphabetic';
}
function render(dt) {
  const w = cv.width, h = cv.height, now = performance.now();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  if (!G || !running) return;
  const me = G.players[myId]; if (!me) return;
  wxTick();
  const s = SC[me.scene], S = ppt * dpr;
  // yumuşatılmış konumlar
  const rpm = {};
  for (const p of G.players) if (!p.gone && p.scene === me.scene) rpm[p.id] = rpos(p, 'p' + p.id, dt, p !== me);
  const vr = rpm[me.id];
  // kamera
  { // bakış yönüne kayma: fenerin aydınlattığı alan ekranda kalsın (dar dikey ekranda oransal)
    const look = !s.van && !me.dead && me.hid < 0, k = Math.min(1, dt * 2.5);
    const mx = Math.min(2.6, w / S * 0.25), my = Math.min(2.6, h / S * 0.25);
    // fareyle bakarken kamera bakış yönüne değil, farenin ekran ortasına uzaklığına göre kayar (yoksa dönüp duran bir döngü olur)
    const mouse = look && typeof aimDir === 'function' && aimDir(me) !== null;
    const tx = !look ? 0 : mouse ? clamp((mAim.x - innerWidth / 2) / ppt * 0.45, -mx, mx) : Math.cos(vr.dir) * mx;
    const ty = !look ? 0 : mouse ? clamp((mAim.y - innerHeight / 2) / ppt * 0.45, -my, my) : Math.sin(vr.dir) * my;
    lookX += (tx - lookX) * k; lookY += (ty - lookY) * k;
  }
  let tcx = vr.x + lookX - w / S / 2, tcy = vr.y - 0.5 + lookY - h / S / 2;
  if (s.w <= w / S) tcx = s.w / 2 - w / S / 2; else tcx = clamp(tcx, -1, s.w + 1 - w / S);
  if (s.h <= h / S) tcy = s.h / 2 - h / S / 2; else tcy = clamp(tcy, -1, s.h + 1 - h / S);
  camX += (tcx - camX) * Math.min(1, dt * 10); camY += (tcy - camY) * Math.min(1, dt * 10);
  if (Math.abs(tcx - camX) > 5 || Math.abs(tcy - camY) > 5) { camX = tcx; camY = tcy; }
  if (shakeT > 0 && !SET.shake) shakeT = 0;
  if (shakeT > 0) { shakeT -= dt; camX += (Math.random() - 0.5) * 0.08; camY += (Math.random() - 0.5) * 0.08; }
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(S / R, 0, 0, S / R, -camX * S, -camY * S); ctx.drawImage(sceneArt(s), 0, 0);
  if (s.id === 'house' && wxNow() === 'kar') ctx.drawImage(snowArt(s), 0, 0);
  ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);
  drawDynamic(ctx, s, now);
  if (s.van) drawPanoCard(ctx, s);
  const C = G.C, inHouse = s.id === 'house' && C;
  // aranan eşyalar (açık çekmece işareti)
  if (s.id === 'house') drawSearched(ctx, s, now);
  // luminol ile görünen kan
  if (inHouse) for (const i of G.bloodSeen) { const b = C.blood[i]; if (!b) continue; ctx.fillStyle = 'rgba(80,255,220,.55)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 0.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(160,255,240,.6)'; ctx.fillRect(b.x - b.r * 0.3, b.y - 0.03, b.r * 0.5, 0.05); }
  if (inHouse) { for (const d of C.decor || []) drawDecor(ctx, d); for (const it of G.placed || []) drawPlaced(ctx, it, now); }
  if (tapMark && now - tapMark.t < 600) { const k = (now - tapMark.t) / 600; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(tapMark.x, tapMark.y, 0.2 + k * 0.2, (0.2 + k * 0.2) * 0.5, 0, 0, 7); ctx.stroke(); }
  // ışık kaynakları (fenerler)
  const lights = [];
  for (const p of G.players) { const rp = rpm[p.id]; if (!rp || p.dead || p.down) continue; lights.push({ x: rp.x, y: rp.y, dir: rp.dir, hid: p.hid >= 0, p, sc: p === me ? batScale() : 1 }); }
  const hidden = me.hid >= 0;
  // karanlık
  if (!s.van) {
    dctx.setTransform(1, 0, 0, 1, 0, 0); dctx.globalCompositeOperation = 'source-over';
    const dark = clamp(0.965 - SET.bright * 0.12, 0.7, 0.98);
    dctx.fillStyle = `rgba(2,3,8,${dark})`; dctx.fillRect(0, 0, w, h);
    dctx.setTransform(S, 0, 0, S, -camX * S, -camY * S); dctx.globalCompositeOperation = 'destination-out';
    if (s.indoors) { // ay ışığı (dışarısı; ev ve bodrum hariç)
      dctx.fillStyle = 'rgba(0,0,0,.28)'; dctx.beginPath(); dctx.rect(-2, -2, s.w + 4, s.h + 4);
      for (const I of s.indoors) dctx.rect(I.x0 + 1, I.y0 + 1, I.x1 - I.x0 - 1, I.y1 - I.y0 - 1);
      dctx.fill('evenodd');
      if (wxFlash > 0) { // şimşek: dışarısı bir anlığına aydınlanır, pencerelerden içeri de vurur
        dctx.fillStyle = `rgba(0,0,0,${0.72 * wxFlash})`; dctx.beginPath(); dctx.rect(-2, -2, s.w + 4, s.h + 4);
        for (const I of s.indoors) dctx.rect(I.x0 + 1, I.y0 + 1, I.x1 - I.x0 - 1, I.y1 - I.y0 - 1); dctx.fill('evenodd');
        dctx.fillStyle = `rgba(0,0,0,${0.22 * wxFlash})`; for (const I of s.indoors) dctx.fillRect(I.x0 + 1, I.y0 + 1, I.x1 - I.x0 - 1, I.y1 - I.y0 - 1);
      }
    }
    if (G.power && !G.flick) s.ROOMS.forEach((r, i) => { if (G.lights[i]) { dctx.fillStyle = 'rgba(0,0,0,.9)'; dctx.fillRect(r.x0 - 0.5, r.y0 - 0.5, r.x1 - r.x0 + 2, r.y1 - r.y0 + 2); } });
    for (const o of s.O) {
      if (o.t !== 'streetlamp' && !(o.t === 'porchlamp' && G.power)) continue;
      const r = o.t === 'streetlamp' ? 4.2 : 2.8, cx = o.x + 0.5, cy = o.y + 0.3;
      const gr = dctx.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr; dctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    for (const L of lights) { L.isMe = L.p === me; drawFlash(dctx, s, L, now); }
    if (me.dead) { dctx.fillStyle = 'rgba(0,0,0,.5)'; dctx.fillRect(camX - 1, camY - 1, w / S + 2, h / S + 2); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(darkC, 0, 0);
    ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);
    for (const L of lights) { if (L.isMe) flashTint(ctx, L); lampGlow(ctx, L, now); }
    if (s.indoors) drawLayoutHints(s, vr, me);
    if (s.id === 'house' && G.C) drawWeather(s, now, w, h, S);
  }
  // UV fener: mor ışık ve ayak izleri
  const held = heldItem();
  if (inHouse && held === 'uv' && !hidden && active(me)) {
    const pts = lightPoly(s, vr.x, vr.y, vr.dir, false);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(90,30,160,.22)'; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); ctx.restore();
    let seen = 0;
    for (const f of G.fps) {
      const e = { x: f[0], y: f[1] }, d = Math.hypot(e.x - vr.x, e.y - vr.y);
      if (d > 5.5 || Math.abs(angDiff(Math.atan2(e.y - vr.y, e.x - vr.x), vr.dir)) > 0.65 || !los(s, vr.x, vr.y, e.x, e.y)) continue;
      seen++;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(f[2] + Math.PI / 2); ctx.fillStyle = `rgba(140,255,120,${0.85 * (1 - d / 6)})`;
      ctx.beginPath(); ctx.ellipse(0, 0.02, 0.06, 0.1, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(0, -0.12, 0.045, 0, 7); ctx.fill(); ctx.restore();
    }
    if (seen >= 2) requestEv('A');
  }
  // varlıklar (y'ye göre sıralı)
  const ents = [];
  for (const p of G.players) {
    const rp = rpm[p.id]; if (!rp || p.hid >= 0) continue;
    if (p.dead && p !== me && !me.dead) continue; // hayaletleri sadece hayaletler görür
    const a = p === me || s.van ? 1 : visOf(s, vr, lights, rp);
    if (a > 0.02) ents.push({ y: rp.y, a, f: () => drawPlayer(ctx, p, rp, now) });
  }
  if (inHouse) {
    for (const ps of C.persons) {
      if (ps.st === 'saved') continue;
      const rp = rpos({ x: ps.x, y: ps.y, dir: ps.dir, scene: 'house' }, 'q' + ps.id, dt, role === 'guest');
      const a = visOf(s, vr, lights, rp); if (a > 0.02) ents.push({ y: rp.y - (ps.alive ? 0 : 0.3), a, f: () => drawPerson(ctx, ps, rp, now) });
    }
    const K = C.K, kr = rpos({ x: K.x, y: K.y, dir: K.dir, scene: 'house' }, 'K', dt, role === 'guest');
    if (KACT) { kr.act = KACT; KACT = null; } // ışınlanma sonrası bekleyen animasyon (ui.js kAct)
    let ka = 0;
    if (G.hunt || me.dead) {
      ka = visOf(s, vr, lights, kr);
      if (C.type === 'fisilti' && !me.dead) ka *= (K.state === 'chase' || Math.hypot(kr.x - vr.x, kr.y - vr.y) < 4) ? 1 : 0;
      if (C.type === 'gelin' && !me.dead && C.K.bride !== myId) ka *= 0.35;
      if (me.dead) ka = Math.max(ka, 0.5);
    }
    if (ka > 0.02) ents.push({ y: kr.y, a: ka, f: () => drawSuspect(ctx, C.type, kr, now, G.hunt) });
    G._kr = kr; G._ka = ka;
  }
  // kurtarılan mağdurlar karavanın bankında: yer kurtarılma sırasıyla verilir, sonradan değişmez
  if (s.van && C) {
    if (VSEAT.C !== C) { VSEAT.C = C; VSEAT.m = {}; VSEAT.n = 0; }
    for (const ps of C.persons) {
      if (ps.st !== 'saved' || !ps.alive) continue;
      if (VSEAT.m[ps.id] === undefined) VSEAT.m[ps.id] = VSEAT.n++;
      const i = VSEAT.m[ps.id], S = VAN_SLOTS[i]; if (!S) continue;
      ents.push({ y: S.t === 'lie' ? S.y + 0.6 : S.y, a: 1, f: () => drawSavedVictim(ctx, ps, S, i, now) });
    }
  }
  ents.sort((a, b) => a.y - b.y).forEach(e => { ctx.globalAlpha = e.a; e.f(); });
  ctx.globalAlpha = 1;
  if (inHouse && KFX.length) { kfxDraw(ctx, now); ctx.globalAlpha = 1; } // katil efektleri: fırlatılan eşya, kırık parçalar, toz, yere gömülme
  // alçak eşyanın altındaysan masa üstü üstüne tekrar çizilir (altına girdiğin belli olsun)
  for (const p of G.players) { const rp = rpm[p.id]; if (!rp || !p.cr || !lowAt(s, rp.x, rp.y)) continue; const tx = Math.floor(rp.x), ty = Math.floor(rp.y); ctx.fillStyle = 'rgba(40,24,14,.72)'; ctx.fillRect(tx, ty - 0.1, 1, 0.85); }
  if (inHouse && G.hunt && G._kr) { const kr = G._kr, kd = Math.hypot(kr.x - vr.x, kr.y - vr.y); if (kd < 6.5 && los(s, vr.x, vr.y, kr.x, kr.y) && (C.type !== 'fisilti' || kd < 4)) suspectEyes(ctx, C.type, kr, 0.35 + 0.45 * (1 - kd / 6.5)); }
  // hızlı mesaj baloncukları ve işaretler
  for (const p of G.players) { const rp = rpm[p.id]; if (!rp || !p.qm || now - p.qm.t > 3500 || p.hid >= 0) continue; const Q = QMSG[p.qm.k]; ctx.font = 'bold 0.26px "Pixelify Sans",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tw = ctx.measureText(Q.t).width + 0.5, by = rp.y - 2.05; ctx.fillStyle = 'rgba(240,232,214,.95)'; ctx.fillRect(rp.x - tw / 2, by - 0.2, tw, 0.4); ctx.fillStyle = '#1a120a'; ctx.fillText(Q.e + ' ' + Q.t, rp.x, by); }
  pings = pings.filter(q => now - q.t < 7000);
  for (const q of pings) { if (q.sc !== me.scene) continue; const k = ((now - q.t) / 900) % 1; ctx.strokeStyle = `rgba(255,210,80,${1 - k})`; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.2 + k * 0.6, (0.2 + k * 0.6) * 0.5, 0, 0, 7); ctx.stroke(); emoIcon(ctx, q.e, q.x, q.y - 0.6 + Math.sin(now / 200) * 0.06, 0.42); }
  // sprey efekti
  sprayFx = sprayFx.filter(q => now - q.t < 700);
  for (const q of sprayFx) { const k = (now - q.t) / 700; ctx.fillStyle = `rgba(200,240,255,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(q.x + Math.cos(q.a) * k * 2, q.y + Math.sin(q.a) * k * 2, 0.15 + k * 0.4, 0, 7); ctx.fill(); }
  // isim etiketleri
  if (SET.names) for (const p of G.players) {
    if (p === me || p.gone || p.scene !== me.scene || (p.dead && !me.dead)) continue;
    const rp = rpm[p.id]; if (!rp) continue;
    ctx.globalAlpha = p.hid >= 0 ? 0.55 : 0.95;
    ctx.font = 'bold 0.28px "Pixelify Sans",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = (p.dead ? '👻 ' : p.down ? '🪢 ' : p.hid >= 0 ? '🫥 ' : '') + p.name, tw = ctx.measureText(label).width + 0.16, ty = rp.y - (p.down ? 1.15 : p.cr ? 1.2 : 1.5);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(rp.x - tw / 2, ty - 0.17, tw, 0.34);
    ctx.fillStyle = p.col; ctx.fillText(label, rp.x, ty);
    if (p.down && !p.dead && (p.cap || 3) === 3) { ctx.fillStyle = '#ff6a5a'; ctx.fillText(Math.ceil(p.downT) + 's', rp.x, ty - 0.32); }
    ctx.globalAlpha = 1;
  }
  if (me.hid >= 0) { const o = s.O[me.hid]; if (o) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.04; ctx.strokeRect(o.x + 0.06, o.y + 0.06, o.w - 0.12, o.h - 0.12); } }
  // dayanıklılık çubuğu
  if (active(me) && me.hid < 0 && stamina < 0.999) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(vr.x - 0.4, vr.y + 0.22, 0.8, 0.1);
    ctx.fillStyle = tired ? '#ff5a5a' : '#6ab0ff'; ctx.fillRect(vr.x - 0.4, vr.y + 0.22, 0.8 * stamina, 0.1);
  }
  if (hold) { const pt = tgtPoint(hold.tgt); ctx.strokeStyle = '#ffcc33'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(pt.x, pt.y - 0.2, 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hold.t / hold.need)); ctx.stroke(); }
  // ---- ekran efektleri ----
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // diri kayıp kişiye yön oku (peşindeyken karavanı gösterir)
  if (inHouse && active(me) && C.persons.some(ps => ps.follow === myId)) {
    const dx = VAN_DOOR.x - vr.x, dy = VAN_DOOR.y - vr.y;
    if (Math.hypot(dx, dy) > 4) { const a = Math.atan2(dy, dx), cx = w / 2 + Math.cos(a) * Math.min(w, h) * 0.38, cy = h / 2 + Math.sin(a) * Math.min(w, h) * 0.38; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = 'rgba(120,255,150,.85)'; const z = 14 * dpr; ctx.beginPath(); ctx.moveTo(z, 0); ctx.lineTo(-z * 0.6, -z * 0.7); ctx.lineTo(-z * 0.6, z * 0.7); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  if (inHouse && G.hunt && !me.dead) {
    const kd = G._kr ? Math.hypot(G._kr.x - vr.x, G._kr.y - vr.y) : 99, chasingMe = C.K.state === 'chase' && C.K.target === myId;
    const a = Math.max(0.12 + 0.06 * Math.sin(now / 300), kd < 7 ? Math.min(0.75, (1 - kd / 7) * (chasingMe ? 0.9 : 0.55)) : 0);
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(140,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  if (me.dead) { ctx.fillStyle = 'rgba(60,80,120,.18)'; ctx.fillRect(0, 0, w, h); }
  // korku: ekran kenarı kararır
  if (fear < 70 && !me.dead) { const k = (70 - fear) / 70, g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.45 - 0.25 * k), w / 2, h / 2, Math.max(w, h) * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.85 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  // yaslı gelin hedefi: beyaz pus
  if (inHouse && G.hunt && C.type === 'gelin' && C.K.bride === myId) { ctx.fillStyle = `rgba(230,235,245,${0.14 + 0.05 * Math.sin(now / 500)})`; ctx.fillRect(0, 0, w, h); }
  if (dazeT > 0) { ctx.fillStyle = `rgba(255,255,255,${dazeT * 0.25})`; ctx.fillRect(0, 0, w, h); }
  // ekran dışındaki işaretlere ok
  for (const q of pings) { if (q.sc !== me.scene) continue; const sx = (q.x - camX) * S, sy = (q.y - camY) * S; if (sx > 0 && sy > 0 && sx < w && sy < h) continue; const a = Math.atan2(sy - h / 2, sx - w / 2), cx = w / 2 + Math.cos(a) * Math.min(w, h) * 0.42, cy = h / 2 + Math.sin(a) * Math.min(w, h) * 0.42; ctx.save(); ctx.translate(cx, cy); ctx.font = `${22 * dpr}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.e, 0, 0); ctx.restore(); }
  if (flashT > 0) { flashT -= dt; ctx.fillStyle = `rgba(255,255,255,${Math.max(0, flashT / 0.35)})`; ctx.fillRect(0, 0, w, h); }
  if (s.van && (G.phase === 'lobby' || G.phase === 'travel')) { // yolculuk sarsıntısı
    const k = G.phase === 'travel' ? 1.5 : 0.5; cv.style.transform = `translate(${Math.sin(now / 90) * k}px,${Math.sin(now / 57) * k}px)`;
  } else cv.style.transform = '';
}
let shakeT = 0, pings = [];
/* karanlıkta harita okunabilirliği: oyuncunun çevresindeki duvar kenarları ve kapı çerçeveleri
   ince bir çizgiyle gösterilir (duvar arkasındaki varlıklar yine görünmez) */
function wallEdges(s) {
  if (s._we) return s._we;
  const E = [], W = (x, y) => inB(s, x, y) && s.g[y][x] === '#', open = (x, y) => inB(s, x, y) && !W(x, y) && s.g[y][x] !== 'x';
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    if (!W(x, y)) continue;
    if (open(x, y - 1)) E.push([x, y, x + 1, y]); if (open(x, y + 1)) E.push([x, y + 1, x + 1, y + 1]);
    if (open(x - 1, y)) E.push([x, y, x, y + 1]); if (open(x + 1, y)) E.push([x + 1, y, x + 1, y + 1]);
  }
  return (s._we = E);
}
function drawLayoutHints(s, vr, me) {
  const RAD = 9, now = performance.now();
  ctx.save(); ctx.lineWidth = 0.05; ctx.strokeStyle = 'rgba(205,190,165,.28)'; ctx.beginPath();
  for (const e of wallEdges(s)) { const mx = (e[0] + e[2]) / 2, my = (e[1] + e[3]) / 2; if (Math.abs(mx - vr.x) > RAD || Math.abs(my - vr.y) > RAD) continue; ctx.moveTo(e[0], e[1]); ctx.lineTo(e[2], e[3]); }
  ctx.stroke();
  s.O.forEach((o, i) => {
    if (o.t !== 'door' && o.t !== 'stairs') return;
    const d = Math.hypot(o.x + 0.5 - vr.x, o.y + 0.5 - vr.y); if (d > RAD) return;
    const a = 0.65 * (1 - d / RAD) + 0.15, locked = o.t === 'door' && doorLocked(s, i), open = o.t === 'door' && doorOpen(s, i);
    ctx.strokeStyle = locked ? `rgba(230,150,90,${a})` : o.t === 'stairs' ? `rgba(150,200,255,${a})` : `rgba(240,205,140,${a})`; ctx.lineWidth = 0.06;
    ctx.strokeRect(o.x + 0.08, o.y + 0.08, 0.84, 0.84);
    if (locked && d < 5) emoIcon(ctx, '🔒', o.x + 0.5, o.y + 0.5, 0.36);
    else if (o.t === 'stairs' && d < 5) emoIcon(ctx, o.down ? '⬇️' : '⬆️', o.x + 0.5, o.y + 0.45 + Math.sin(now / 300) * 0.05, 0.34);
    else if (open && d < 4) { ctx.fillStyle = `rgba(240,205,140,${a * 0.25})`; ctx.fillRect(o.x + 0.08, o.y + 0.08, 0.84, 0.84); }
  });
  ctx.restore();
}

/* ============== ANA MENÜ ==============
   Arka plan artık HTML/SVG (index.html #mBg); tuval boş bırakılır. */
function drawDesk() { }
