'use strict';
/* =========================================================
   ÇİZİM: sahnelerin piksel sanatı (zemin, duvar, eşyalar),
   dinamik parçalar (kapılar, lambalar, TV, pencereler),
   ışık / karanlık, karakterler.
   ========================================================= */
const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;


function buildSceneArt(s) {
  const c = document.createElement('canvas'); c.width = s.w * R; c.height = s.h * R;
  const m = c.getContext('2d'); m.imageSmoothingEnabled = false;
  const P = (x, y, w, h, col) => { m.fillStyle = col; m.fillRect(x, y, w, h); };
  // ----- zemin -----
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const ch = s.g[y][x], px = x * R, py = y * R, h = hash(x, y);
    if (s.id === 'house' && (ch === 'w' || ch === 't' || ch === 'c')) { HM = m; if (ch === 'w') hFloorW(px, py, y); else if (ch === 't') hFloorT(px, py, x, y); else hFloorC(px, py, x, y); continue; }
    if (ch === 'G' || ch === 'g' || ch === 'h' || ch === 'F') {
      const dark = ch === 'G';
      P(px, py, R, R, dark ? '#1c2a1a' : '#2b4426');
      for (let k = 0; k < 14; k++) { const hx = hash(x * 31 + k, y * 17), hy = hash(x * 7, y * 29 + k); P(px + hx * 30, py + hy * 30, 1, 2, dark ? '#253622' : (k & 1 ? '#355a2e' : '#24391f')); }
      if (!dark && h < 0.08) { P(px + 10, py + 12, 2, 2, '#c8c070'); P(px + 20, py + 22, 2, 2, '#c8a0d0'); }
    } else if (ch === 's') {
      P(px, py, R, R, '#5a5a5e'); P(px, py, R, 1, '#6a6a70'); P(px, py, 1, R, '#4a4a4e');
      if (h < 0.15) P(px + 6 + h * 60, py + 10, 6, 1, '#48484c');
    } else if (ch === 'r') {
      P(px, py, R, R, '#2a2a2e');
      for (let k = 0; k < 10; k++) P(px + hash(x + k, y * 3) * 31, py + hash(x * 5, y + k) * 31, 1, 1, '#36363a');
      if (y === (s.roadMid || 30) && x % 3 === 0) P(px + 4, py - 2, 18, 3, '#c8b048');
    } else if (ch === 'p') {
      P(px, py, R, R, '#3a3a34');
      for (let k = 0; k < 4; k++) { const ox = (k & 1) * 16 + (y & 1) * 4, oy = (k >> 1) * 16; P(px + ox + 1, py + oy + 1, 13, 13, k % 3 ? '#77736a' : '#6a665e'); P(px + ox + 1, py + oy + 1, 13, 1, '#86827a'); }
    } else if (ch === 'd') {
      P(px, py, R, R, '#4a3222');
      for (let k = 0; k < 4; k++) P(px, py + k * 8 + 3, R, 2, '#3a2618');
      if ((x + y) % 2) { P(px + 8, py + 4, 3, 6, '#3d7a32'); P(px + 20, py + 18, 3, 6, '#3d7a32'); P(px + 7, py + 3, 5, 2, '#5aa048'); }
    } else if (ch === 'w' && s.van) { // karavan: çizgili kauçuk zemin
      const v = (h - 0.5) * 6; P(px, py, R, R, rgb(40 + v, 35 + v, 30 + v));
      for (let k = 0; k < 4; k++) { P(px, py + k * 8 + 5, R, 2, '#1d1915'); P(px, py + k * 8 + 4, R, 1, 'rgba(255,240,220,.04)'); }
      if (h < 0.07) { m.fillStyle = 'rgba(70,60,50,.18)'; m.beginPath(); m.ellipse(px + 8 + h * 80, py + 16, 7, 4, 0, 0, 7); m.fill(); }
    } else if (ch === 'w') { // ev: ahşap döşeme, kaydırmalı derzler
      const T = ['#6b4428', '#744b2d', '#603d24', '#7c5232', '#684226'];
      for (let k = 0; k < 4; k++) { // uzun tahtalar: her biri ~3 karo, derzler satırdan satıra kayar
        const yy = py + k * 8, row = y * 4 + k, off = hash(3, row) * 3, u = x + off, seg = Math.floor(u / 3), seg2 = Math.floor((u + 1) / 3);
        const col = q => T[(hash(q * 7 + 1, row) * T.length) | 0];
        if (seg2 !== seg) { const jx = Math.round((seg2 * 3 - u) * R); P(px, yy, jx, 8, col(seg)); P(px + jx, yy, R - jx, 8, col(seg2)); P(px + jx, yy, 1, 7, '#2e1c10'); }
        else P(px, yy, R, 8, col(seg));
        P(px, yy, R, 1, 'rgba(255,220,170,.06)'); P(px, yy + 7, R, 1, '#2e1c10');
        if (hash(x * 5 + k, y * 3) < 0.3) P(px + ((hash(x, row) * 22) | 0), yy + 3, 7, 1, 'rgba(40,24,12,.3)');
      }
    } else if (ch === 't') {
      if (s.van) { const a = x < 3 && y > 4 ? ['#36322c', '#302c27'] : ['#3a4246', '#343b3f']; for (let k = 0; k < 4; k++) P(px + (k & 1) * 16, py + (k >> 1) * 16, 16, 16, a[((k & 1) + (k >> 1)) & 1]); P(px, py, R, 1, 'rgba(0,0,0,.2)'); P(px, py, 1, R, 'rgba(0,0,0,.2)'); }
      else { // ev: dama fayans
        const a = ['#a3acb4', '#6f7982'];
        for (let k = 0; k < 4; k++) { const tx = px + (k & 1) * 16, ty = py + (k >> 1) * 16, c = a[((k & 1) + (k >> 1)) & 1]; P(tx, ty, 16, 16, c); P(tx, ty, 16, 1, 'rgba(255,255,255,.12)'); P(tx, ty, 1, 16, 'rgba(255,255,255,.08)'); }
        P(px, py + 15, R, 1, '#4f585f'); P(px + 15, py, 1, R, '#4f585f'); P(px, py + 31, R, 1, '#4f585f'); P(px + 31, py, 1, R, '#4f585f');
        if (h < 0.25) P(px + 4 + h * 60, py + 5, 3, 1, 'rgba(255,255,255,.18)');
      }
    } else if (ch === 'c') { // çocuk odası: halı kaplama
      P(px, py, R, R, '#4a2c4c');
      for (let k = 0; k < 22; k++) P(px + hash(x * 13 + k, y * 7) * 31, py + hash(x * 3, y * 11 + k) * 31, 1, 1, k & 1 ? '#57365a' : '#3e2440');
    } else if (ch === 'b') { // taş döşeme (bodrum, kiler)
      for (let k = 0; k < 4; k++) {
        const tx = px + (k & 1) * 16 + ((y & 1) && (k & 1) ? 0 : 0), ty = py + (k >> 1) * 16, v = (hash(x * 2 + (k & 1), y * 2 + (k >> 1)) - 0.5) * 16;
        P(tx, ty, 16, 16, '#2b2a28'); P(tx + 1, ty + 1, 14, 14, rgb(72 + v, 70 + v, 66 + v)); P(tx + 1, ty + 1, 14, 1, 'rgba(255,255,255,.07)'); P(tx + 1, ty + 14, 14, 1, 'rgba(0,0,0,.25)');
        if (hash(x * 7 + k, y * 5) < 0.18) P(tx + 4, ty + 6, 6, 1, 'rgba(20,20,18,.45)');
      }
      if (h < 0.06) { m.fillStyle = 'rgba(30,30,28,.4)'; m.beginPath(); m.ellipse(px + 16, py + 18, 8, 4, 0, 0, 7); m.fill(); }
    }
  }
  // ----- duvarlar ve çitler -----
  const isW = (x, y) => inB(s, x, y) && (s.g[y][x] === '#' || s.g[y][x] === 'V');
  const wallObj = new Set(); for (const o of s.O) for (let yy = o.y; yy < o.y + o.h; yy++) for (let xx = o.x; xx < o.x + o.w; xx++) wallObj.add(yy * s.w + xx);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const ch = s.g[y][x], px = x * R, py = y * R;
    if (ch === 'V') { // karavan: koyu metal panel
      P(px, py, R, R, '#2c302b'); P(px + 2, py + 2, R - 4, R - 4, '#333830');
      if (!isW(x, y - 1) && y > 0) P(px, py, R, 2, '#1a1c19'); if (!isW(x - 1, y) && x > 0) P(px, py, 2, R, '#1a1c19'); if (!isW(x + 1, y) && x < s.w - 1) P(px + R - 2, py, 2, R, '#1a1c19');
      if ((x + y) % 2 === 0) { P(px + 6, py + 6, 2, 2, '#4a5047'); P(px + 24, py + 6, 2, 2, '#4a5047'); }
      if (!isW(x, y + 1) && y + 1 < s.h) {
        P(px, py + 14, R, 18, '#3c4239'); P(px, py + 14, R, 2, '#555c51'); P(px + (x % 2 ? 0 : 31), py + 16, 1, 14, '#2c302b');
        P(px, py + 24, R, 2, '#5a2a24'); P(px, py + 30, R, 2, 'rgba(0,0,0,.4)');
      }
      continue;
    }
    if (ch === '#' && s.id === 'house') { // ev: piksel taş başlık, oda tarafında kalın kontur
      HM = m; const nbs = !isW(x, y + 1) && y + 1 < s.h; hWall(px, py, { n: !isW(x, y - 1) && y > 0, s: nbs, e: !isW(x + 1, y) && x + 1 < s.w, w: !isW(x - 1, y) && x > 0 });
      if (nbs && !wallObj.has(y * s.w + x) && isIndoor(s, x, y + 1) && (x + y * 2) % 6 === 0 && hash(x * 11, y * 5) < 0.75) { hP(px + 11, py + 21, 10, 9, OLC); hP(px + 12, py + 22, 8, 7, '#f2c63a'); hP(px + 12, py + 22, 8, 2, '#fff0a0'); hGlow(px + 16, py + 30, 54, 0.26); }
      continue;
    }
    if (ch === '#') { // ev: taş başlıklı kalın duvar, ahşap lambrili ön yüz
      const v = (hash(x, y) - 0.5) * 10;
      P(px, py, R, R, rgb(150 + v, 136 + v, 114 + v)); P(px + 3, py + 3, R - 6, R - 6, rgb(160 + v, 146 + v, 124 + v));
      for (let k = 0; k < 4; k++) P(px + 4 + hash(x * 7 + k, y) * 22, py + 4 + hash(x, y * 7 + k) * 22, 2, 1, 'rgba(90,76,60,.35)');
      if (!isW(x, y - 1)) P(px, py, R, 2, '#241a12'); if (!isW(x - 1, y)) P(px, py, 2, R, '#241a12'); if (!isW(x + 1, y)) P(px + R - 2, py, 2, R, '#241a12');
      if (!isW(x, y + 1) && y + 1 < s.h) {
        P(px, py + 12, R, 20, '#5a4434'); P(px, py + 12, R, 2, '#7a6450'); P(px, py + 14, R, 1, '#2e2018');
        P(px, py + 21, R, 1, '#7a6048'); P(px, py + 22, R, 7, '#4a3628'); for (let k = (x % 2) * 8; k < R; k += 16) P(px + k, py + 22, 1, 7, '#36261a');
        P(px, py + 29, R, 2, '#2a1c12'); P(px, py + 31, R, 1, 'rgba(0,0,0,.45)');
        if (!wallObj.has(y * s.w + x) && isIndoor(s, x, y + 1) && (x + y * 2) % 6 === 0 && hash(x * 11, y * 5) < 0.75) { // duvar apliği
          const g2 = m.createRadialGradient(px + 16, py + 18, 0, px + 16, py + 18, 16); g2.addColorStop(0, 'rgba(240,180,100,.28)'); g2.addColorStop(1, 'rgba(240,180,100,0)'); m.fillStyle = g2; m.fillRect(px, py + 2, R, R);
          P(px + 14, py + 15, 4, 3, '#2a2018'); P(px + 12, py + 18, 8, 2, '#8a6a3a'); P(px + 13, py + 13, 6, 5, '#e8b868'); P(px + 14, py + 14, 4, 2, '#fff0c8');
        }
      }
      continue;
    }
    if (ch === 'V') {
      const van = ch === 'V', top = van ? '#d8ccb4' : '#8a7c6c', face = van ? '#efe6d4' : '#6e5a46', faceD = van ? '#c8bca4' : '#57452f';
      P(px, py, R, R, top); P(px + 2, py + 2, R - 4, R - 4, van ? '#e4d8c0' : '#9a8c7a');
      if (!van) { // komşu duvar olmayan kenarlara koyu çizgi: oda sınırları karanlıkta seçilsin
        if (!isW(x, y - 1)) P(px, py, R, 2, '#2a2018'); if (!isW(x - 1, y)) P(px, py, 2, R, '#2a2018'); if (!isW(x + 1, y)) P(px + R - 2, py, 2, R, '#2a2018');
      }
      if (!isW(x, y + 1) && y + 1 < s.h) {
        P(px, py + 14, R, 18, face); P(px, py + 14, R, 2, van ? '#fff8ea' : '#6e5844');
        if (!van) { for (let k = 0; k < 3; k++) P(px, py + 18 + k * 5, R, 1, faceD); P(px + (x % 2) * 16, py + 18, 1, 14, faceD); }
        else { P(px, py + 26, R, 3, '#b83a2e'); }
        P(px, py + 30, R, 2, 'rgba(0,0,0,.35)');
      }
    } else if (ch === 'F') {
      P(px, py + 10, R, 4, '#d8d0c0'); P(px, py + 20, R, 4, '#c8c0b0');
      for (let k = 0; k < 4; k++) { P(px + k * 8 + 2, py + 2, 4, 26, '#e8e0d0'); P(px + k * 8 + 2, py + 2, 4, 2, '#fff8ea'); P(px + k * 8 + 5, py + 4, 1, 24, '#b8b0a0'); }
      P(px, py + 28, R, 3, 'rgba(0,0,0,.3)');
    } else if (ch === 'h') {
      P(px - 2, py + 2, R + 4, R - 2, '#1e3a1a');
      for (let k = 0; k < 6; k++) { const hx = hash(x * 3 + k, y), hy = hash(x, y * 3 + k); m.fillStyle = k & 1 ? '#2e5a26' : '#3a6e30'; m.beginPath(); m.arc(px + 4 + hx * 24, py + 6 + hy * 18, 7, 0, 7); m.fill(); }
      P(px, py + 28, R, 4, 'rgba(0,0,0,.35)');
    }
  }
  if (s.van) { // karavan gövdesinin yuvarlak köşeleri
    const rr = 22, W = s.w * R, H = s.h * R;
    for (const [cx, cy, a] of [[rr, rr, Math.PI], [W - rr, rr, -Math.PI / 2], [W - rr, H - rr, 0], [rr, H - rr, Math.PI / 2]]) {
      const ox = cx < W / 2 ? 0 : W, oy = cy < H / 2 ? 0 : H;
      m.fillStyle = '#000'; m.beginPath(); m.moveTo(ox, oy); m.arc(cx, cy, rr, a, a + Math.PI / 2); m.closePath(); m.fill();
      m.strokeStyle = '#4a5047'; m.lineWidth = 2; m.beginPath(); m.arc(cx, cy, rr - 3, a, a + Math.PI / 2); m.stroke();
    }
  }
  // ----- eşyalar (kapı, lamba, TV hariç statik) -----
  const flat = o => (o.t === 'rug' || o.t === 'bathmat' ? -1000 : 0) + o.y + o.h; // halılar hep en alta
  const order = s.O.map((o, i) => i).sort((a, b) => flat(s.O[a]) - flat(s.O[b]));
  for (const i of order) { const o = s.O[i]; if (OT[o.t] && OT[o.t].dyn) continue; drawObjArt(m, o, s); }
  return c;
}

// =================== EV: piksel sanatı (yalnızca dikdörtgen bloklar, kalın koyu kontur) ===================
const OLC = '#140b06';
let HM = null;
const hP = (x, y, w, h, col) => { if (w <= 0 || h <= 0) return; HM.fillStyle = col; HM.fillRect(x | 0, y | 0, w | 0, h | 0); };
const hSh = (x, y, w, h) => hP(x, y, w, h, 'rgba(10,4,0,.5)');
const hBox = (x, y, w, h, fill, top) => { hP(x, y, w, h, OLC); hP(x + 2, y + 2, w - 4, h - 4, fill); if (top) hP(x + 2, y + 2, w - 4, 1, top); };
const hGlow = (cx, cy, r, a) => { const m = HM; m.save(); m.globalCompositeOperation = 'lighter'; const gr = m.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(255,150,50,${a})`); gr.addColorStop(1, 'rgba(255,150,50,0)'); m.fillStyle = gr; m.fillRect(cx - r, cy - r, r * 2, r * 2); m.restore(); };

// ---- zeminler ----
function hFloorW(px, py, ty) { // yatay ahşap tahtalar (96 px boy, derzler satırdan satıra kayar)
  const PL = ['#643a20', '#5e361d', '#6a3e22', '#603820', '#5a341c'];
  for (let k = 0; k < 4; k++) {
    const r = ty * 4 + k, yy = py + k * 8, off = (hash(r, 5) * 96) | 0;
    for (let x = 0; x < 32;) {
      const gx = px + x + off, idx = Math.floor(gx / 96), end = Math.min(32, x + 96 - (gx % 96));
      hP(px + x, yy, end - x, 8, PL[(hash(idx * 7 + 3, r) * PL.length) | 0]);
      if (gx % 96 === 0) hP(px + x, yy, 1, 7, '#4a2a15');
      x = end;
    }
    hP(px, yy, 32, 1, '#7a4a2a'); hP(px, yy + 7, 32, 1, '#341a0c');
    if (hash(px + k, py) < 0.25) hP(px + ((hash(py, px + k) * 28) | 0), yy + 3, 2, 1, '#4e2c16');
  }
}
function hFloorT(px, py, x, y) { // mavi-gri dama fayans
  for (let k = 0; k < 4; k++) {
    const tx = px + (k & 1) * 16, ty = py + (k >> 1) * 16, dark = ((x * 2 + (k & 1)) + (y * 2 + (k >> 1))) & 1, v = (hash(x * 2 + (k & 1), y * 2 + (k >> 1)) - 0.5) * 10;
    hP(tx, ty, 16, 16, dark ? rgb(98 + v, 108 + v, 126 + v) : rgb(140 + v, 150 + v, 166 + v));
    hP(tx, ty, 16, 1, dark ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.12)');
    if (hash(x * 5 + k, y * 3) < 0.35) hP(tx + 3 + ((hash(k, x + y) * 8) | 0), ty + 5, 4, 3, dark ? 'rgba(160,170,190,.18)' : 'rgba(80,90,110,.18)');
  }
  hP(px, py + 31, 32, 1, 'rgba(30,34,44,.6)'); hP(px + 31, py, 1, 32, 'rgba(30,34,44,.6)');
}
function hFloorC(px, py, x, y) { // çocuk odası: mor halı kaplama
  hP(px, py, 32, 32, '#4a2342');
  for (let k = 0; k < 18; k++) hP(px + ((hash(x * 13 + k, y * 7) * 31) | 0), py + ((hash(x * 3, y * 11 + k) * 31) | 0), 1, 1, k & 1 ? '#5a2c50' : '#3c1c36');
}
// ---- duvar: taş başlık + oda tarafında kalın koyu kontur ----
function hWall(px, py, nb) {
  const v = (hash(px, py) - 0.5) * 8;
  hP(px, py, 32, 32, rgb(156 + v, 122 + v, 100 + v));
  for (let r = 0; r < 3; r++) {
    const y = py + r * 11, o = r % 2 ? 8 : 0; hP(px, y, 32, 1, '#6e5242');
    for (let x = -o; x < 32; x += 16) if (x > 0) hP(px + x, y, 1, 11, '#6e5242');
    hP(px, y + 1, 32, 1, '#b49078');
  }
  if (hash(px, py) < 0.4) hP(px + 6 + ((hash(py, px) * 18) | 0), py + 5, 3, 2, '#8a6a56');
  if (nb.s) { hP(px, py + 25, 32, 2, '#6a4e3e'); hP(px, py + 27, 32, 5, OLC); }
  if (nb.n) hP(px, py, 32, 4, OLC);
  if (nb.e) hP(px + 28, py, 4, 32, OLC);
  if (nb.w) hP(px, py, 4, 32, OLC);
}

// ---- parçalar ----
function hSofaCanon(w, h, nc, noSh) {
  if (!noSh) hSh(3, 3, w, h); hP(0, 0, w, h, OLC); hP(2, 2, w - 4, h - 4, '#dcb28c');
  hP(2, 2, w - 4, 9, '#c49a78'); hP(3, 2, w - 6, 1, '#f0cca4'); hP(2, 10, w - 4, 1, '#8e6448');
  hP(2, 2, 7, h - 4, '#d2a882'); hP(w - 9, 2, 7, h - 4, '#d2a882');
  hP(3, 3, 5, 1, '#f2d0aa'); hP(w - 8, 3, 5, 1, '#f2d0aa'); hP(9, 11, 1, h - 16, '#7e543a'); hP(w - 10, 11, 1, h - 16, '#7e543a');
  const n = nc || Math.max(1, Math.round((w - 20) / 44)), cw = Math.floor((w - 20) / n);
  for (let i = 0; i < n; i++) { const cx = 10 + i * cw; hP(cx, 11, cw, h - 17, '#d8ae88'); hP(cx + 1, 12, cw - 2, 1, '#ecc8a2'); hP(cx, h - 8, cw, 2, '#b08460'); if (i) hP(cx, 11, 1, h - 17, '#6e4630'); }
  hP(2, h - 6, w - 4, 4, '#a07452'); hP(2, h - 3, w - 4, 1, '#6e4630');
}
function hSofa(x, y, w, h, back, nc) {
  const m = HM; hSh(x, y + 3, w, h); m.save(); // gölge hep aşağı düşer, yandaki sehpalara taşmaz
  if (back === 's') { m.translate(x + w, y + h); m.rotate(Math.PI); hSofaCanon(w, h, nc, 1); }
  else if (back === 'w') { m.translate(x, y + h); m.rotate(-Math.PI / 2); hSofaCanon(h, w, nc, 1); }
  else if (back === 'e') { m.translate(x + w, y); m.rotate(Math.PI / 2); hSofaCanon(h, w, nc, 1); }
  else { m.translate(x, y); hSofaCanon(w, h, nc, 1); }
  m.restore();
}
function hDiamond(cx, cy, k) {
  for (let r = 0; r <= 2 * (k + 2); r++) { const hw = k + 2 - Math.abs(r - k - 2); hP(cx - hw + 3, cy - k - 2 + r + 3, hw * 2, 1, 'rgba(10,4,0,.5)'); }
  for (let r = 0; r <= 2 * (k + 2); r++) { const hw = k + 2 - Math.abs(r - k - 2); hP(cx - hw, cy - k - 2 + r, hw * 2, 1, OLC); }
  for (let r = 0; r <= 2 * k; r++) { const hw = k - Math.abs(r - k); hP(cx - hw, cy - k + r, hw * 2, 1, r < k ? '#8a5530' : '#6e4224'); }
  hP(cx - 2, cy - k + 2, 4, 1, '#a8703f');
}
function hPlant(cx, by, s = 1) {
  hSh(cx - 6, by - 2, 14, 4);
  hP(cx - 7, by - 11, 14, 11, OLC); hP(cx - 6, by - 10, 12, 9, '#7a4a26'); hP(cx - 6, by - 10, 12, 2, '#9a6436'); hP(cx - 4, by - 8, 8, 1, '#4a2a15');
  const L = [[-10, -26], [-2, -32], [6, -26], [-14, -18], [10, -18], [-6, -20], [2, -22], [-2, -14]];
  for (const [a, b] of L) hP(cx + a * s - 1, by + b * s - 1, 10, 10, OLC);
  L.forEach(([a, b], i) => { hP(cx + a * s, by + b * s, 8, 8, ['#2f7a37', '#3f9a48', '#55b356'][i % 3]); hP(cx + a * s + 1, by + b * s + 1, 3, 2, '#7ed36e'); hP(cx + a * s + 4, by + b * s + 5, 4, 3, '#24622c'); });
}
function hLamp(cx, by) {
  hSh(cx - 5, by - 2, 12, 4);
  hP(cx - 6, by - 6, 12, 5, OLC); hP(cx - 5, by - 5, 10, 3, '#4a2e1a'); hP(cx - 1, by - 16, 3, 11, OLC);
  hP(cx - 11, by - 32, 22, 17, OLC); hP(cx - 10, by - 31, 20, 15, '#f2c63a'); hP(cx - 10, by - 31, 20, 4, '#fff0a0'); hP(cx - 10, by - 19, 20, 3, '#c99a22'); hP(cx - 3, by - 26, 6, 4, '#fffbe0');
  hGlow(cx, by - 22, 70, 0.28);
}
function hSmallLamp(cx, cy) { hP(cx - 6, cy - 6, 12, 12, OLC); hP(cx - 5, cy - 5, 10, 10, '#f2c63a'); hP(cx - 5, cy - 5, 10, 3, '#fff0a0'); hP(cx - 2, cy - 2, 4, 3, '#fffbe0'); hGlow(cx, cy, 48, 0.22); }
function hBooks(x, y, w, h) {
  const BC = ['#8a2a22', '#2a5a8a', '#c9a046', '#3a7a3a', '#6a3a7a', '#d8d0c0'];
  hBox(x, y, w, h, '#4e2e18');
  if (w >= h) { for (let i = x + 4; i < x + w - 4; i += 3) { const hh = 4 + ((hash(i, y) * 4) | 0); hP(i, y + h - 4 - hh - 2, 2, hh + 2, BC[(hash(y, i) * BC.length) | 0]); } hP(x + 3, y + h - 5, w - 6, 2, '#2e1a0e'); if (h > 40) for (let i = x + 4; i < x + w - 4; i += 3) hP(i, y + 6 + ((hash(i, 3) * 3) | 0), 2, 8, BC[(hash(i, 9) * BC.length) | 0]); }
  else for (let r = 0; r < Math.floor((h - 6) / 13); r++) { const yy = y + 4 + r * 13; hP(x + 3, yy + 10, w - 6, 2, '#2e1a0e'); for (let i = x + 4; i < x + w - 5; i += 3) hP(i, yy + 2 + ((hash(i, r) * 3) | 0), 2, 8 - ((hash(i, r) * 3) | 0), BC[(hash(r, i) * BC.length) | 0]); }
}
function hCab(x, y, w, h, kind, face) {
  hSh(x + 2, y + 3, w, h);
  if (face === 'n') { hBox(x, y, w, h, '#6e4322', '#94603a'); hP(x + 2, y + 6, w - 4, 1, '#4a2a15'); hP(x + w / 2 - 1, y + 3, 3, 2, '#c99a5a'); return; } // alt duvara dayalı, odaya (yukarı) bakan dolap
  if (face === 'e' || face === 'w') { // duvara yandan dayalı dolap: ön yüzü odaya bakar (e: sağa, w: sola), boyuna göre kapaklı
    hBox(x, y, w, h, '#6e4322', '#94603a'); const fx = face === 'e' ? x + w - 7 : x + 6, hx = face === 'e' ? x + w - 5 : x + 3; hP(fx, y + 2, 1, h - 4, '#4a2a15');
    const n = Math.max(1, Math.round(h / 28)), dh = h / n;
    for (let k = 0; k < n; k++) { const yy = y + k * dh; if (k) hP(x + 2, Math.round(yy), w - 4, 1, '#4a2a15'); hP(hx, Math.round(yy + dh / 2 - 2), 2, 4, '#c99a5a'); }
    if (w >= 24 && h >= 24) { const px = face === 'e' ? x + 5 : x + w - 12; hP(px, y + 6, 7, 7, '#e8e0d0'); hP(px + 1, y + 7, 5, 3, '#3a6a8a'); }
    return;
  }
  if (kind === 'ecza') { hBox(x, y, w, h, '#ecdcae', '#fff4cc'); const cx = x + w / 2, cy = y + h / 2; hP(cx - 2, cy - 7, 5, 14, '#d24a24'); hP(cx - 7, cy - 2, 14, 5, '#d24a24'); return; }
  if (kind === 'white') { hBox(x, y, w, h, '#e4e0d6', '#fffaf0'); hP(x + w / 2, y + 4, 1, h - 8, '#a8a294'); hP(x + w / 2 - 4, y + h / 2 - 2, 2, 4, '#7a7468'); hP(x + w / 2 + 3, y + h / 2 - 2, 2, 4, '#7a7468'); return; }
  hBox(x, y, w, h, '#6e4322', '#94603a'); hP(x + 2, y + h - 7, w - 4, 1, '#4a2a15'); hP(x + w / 2 - 1, y + h - 5, 3, 2, '#c99a5a');
  if (w >= 24 && h >= 24) { hP(x + 6, y + 5, 7, 7, '#e8e0d0'); hP(x + 7, y + 6, 5, 3, '#3a6a8a'); }
}

// ---- eşyalar ----
function drawHouseArt(m, o, x, y, w, h, s) {
  HM = m; const t = o.t === 'blk' ? o.art : o.t;
  switch (t) {
    case 'rug': {
      const c = o.col || '#6a361f', d = shade(c, -26), l = shade(c, 22);
      if (o.round) { const cx = x + w / 2, cy = y + h / 2, rr = Math.min(w, h) / 2 - 2; for (let r = -rr; r < rr; r += 2) { const hw = Math.sqrt(rr * rr - r * r) | 0; hP(cx - hw, cy + r, hw * 2, 2, c); } for (let r = -rr + 4; r < rr - 4; r += 2) { const hw = Math.sqrt((rr - 4) * (rr - 4) - r * r) | 0; hP(cx - hw, cy + r, 2, 2, l); hP(cx + hw - 2, cy + r, 2, 2, l); } break; }
      hP(x + 2, y + 2, w - 4, h - 4, d); hP(x + 4, y + 4, w - 8, h - 8, c); hP(x + 8, y + 8, w - 16, h - 16, d); hP(x + 10, y + 10, w - 20, h - 20, c);
      for (let j = y + 12; j < y + h - 12; j += 4) for (let i = x + 12 + ((j >> 2) % 2) * 2; i < x + w - 12; i += 4) hP(i, j, 1, 1, hash(i, j) < 0.5 ? l : d);
      for (let i = x + 5; i < x + w - 5; i += 4) { hP(i, y + 5, 2, 2, l); hP(i, y + h - 7, 2, 2, l); }
      break;
    }
    case 'bathmat': hP(x + 4, y + 6, w - 8, h - 12, '#2e5a8a'); hP(x + 6, y + 8, w - 12, h - 16, '#4a7ab0'); break;
    case 'bed': {
      const c = o.col || '#2c4a8a', head = o.head || (o.w > o.h ? 'w' : 'n');
      hSh(x + 4, y + 4, w - 2, h - 2); hBox(x + 1, y + 1, w - 2, h - 2, '#5a341c');
      if (head === 'n') {
        hP(x + 3, y + 3, w - 6, 8, '#3e2212'); hP(x + 3, y + 3, w - 6, 2, '#7a4a28');
        const iy = y + 11; hP(x + 5, iy, w - 10, h - 16, '#e8dccb');
        const np = w >= 90 ? 2 : 1, pw = Math.floor((w - 14 - (np - 1) * 4) / np);
        for (let i = 0; i < np; i++) { const px = x + 7 + i * (pw + 4); hP(px - 1, iy + 1, pw + 2, 16, OLC); hP(px, iy + 2, pw, 14, '#f2ebe0'); hP(px, iy + 2, pw, 2, '#fffaf2'); hP(px, iy + 13, pw, 3, '#cfc3b0'); }
        const by = iy + 22; hP(x + 4, by, w - 8, y + h - 6 - by, c); hP(x + 4, by, w - 8, 4, shade(c, 34)); hP(x + 4, by + 4, w - 8, 1, shade(c, -30)); hP(x + 4, y + h - 9, w - 8, 3, shade(c, -26)); hP(x + 8, by + 10, 1, y + h - 22 - by, shade(c, 14));
      } else {
        hP(x + 3, y + 3, 8, h - 6, '#3e2212'); hP(x + 3, y + 3, 2, h - 6, '#7a4a28');
        hP(x + 11, y + 5, w - 16, h - 10, '#e8dccb');
        const np = h >= 90 ? 2 : 1, ph = Math.floor((h - 14 - (np - 1) * 4) / np);
        for (let i = 0; i < np; i++) { const py = y + 7 + i * (ph + 4); hP(x + 12, py - 1, 18, ph + 2, OLC); hP(x + 13, py, 16, ph, '#f2ebe0'); hP(x + 13, py, 16, 2, '#fffaf2'); hP(x + 26, py, 3, ph, '#cfc3b0'); }
        const bx = x + 34; hP(bx, y + 4, x + w - 6 - bx, h - 8, c); hP(bx, y + 4, 4, h - 8, shade(c, 34)); hP(bx + 4, y + 4, 1, h - 8, shade(c, -30)); hP(x + w - 9, y + 4, 3, h - 8, shade(c, -26)); hP(bx, y + 4, x + w - 6 - bx, 2, shade(c, 18));
      }
      break;
    }
    case 'nightstand': if (o.face === 'w') { hSh(x + 5, y + 6, 26, 26); hBox(x + 3, y + 3, 26, 26, '#6e4322', '#94603a'); hP(x + 8, y + 5, 1, 22, '#4a2a15'); hP(x + 5, y + 14, 2, 4, '#c99a5a'); hSmallLamp(x + 19, y + 11); break; }
      hSh(x + 5, y + 6, 26, 26); hBox(x + 3, y + 3, 26, 26, '#6e4322', '#94603a'); hP(x + 5, y + 19, 22, 1, '#4a2a15'); hP(x + 14, y + 22, 4, 2, '#c99a5a'); hSmallLamp(x + 16, y + 11); break;
    case 'wardrobe': {
      hSh(x + 3, y + 4, w - 2, h - 2); hBox(x + 1, y + 1, w - 2, h - 3, '#4e2c16', '#7a4a28');
      if (w >= h) { hP(x + w / 2 - 1, y + 4, 2, h - 9, OLC); hP(x + 5, y + 6, w / 2 - 8, h - 14, '#5a341c'); hP(x + w / 2 + 3, y + 6, w / 2 - 8, h - 14, '#5a341c'); hP(x + w / 2 - 5, y + h / 2 - 3, 2, 6, '#c99a5a'); hP(x + w / 2 + 3, y + h / 2 - 3, 2, 6, '#c99a5a'); }
      else { hP(x + 4, y + h / 2 - 1, w - 8, 2, OLC); hP(x + 6, y + 6, w - 12, h / 2 - 9, '#5a341c'); hP(x + 6, y + h / 2 + 3, w - 12, h / 2 - 10, '#5a341c'); hP(x + w - 9, y + h / 2 - 6, 3, 3, '#c99a5a'); hP(x + w - 9, y + h / 2 + 4, 3, 3, '#c99a5a'); }
      break;
    }
    case 'dresser': hSh(x + 3, y + 5, w - 2, h - 4); hBox(x + 1, y + 2, w - 2, h - 4, '#6e4322', '#94603a'); for (let k = 0; k < 2; k++) { hP(x + 4, y + 12 + k * 8, w - 8, 1, '#4a2a15'); hP(x + w / 2 - 3, y + 15 + k * 8, 6, 2, '#c99a5a'); } hP(x + 6, y + 4, 8, 6, '#c8d8e0'); hP(x + w - 16, y + 4, 4, 6, '#d24a6a'); hP(x + w - 10, y + 5, 3, 5, '#e8dcc0'); break;
    case 'toilet': { const yy = y + Math.max(0, h - 32); hSh(x + 9, yy + 4, 18, 28); hBox(x + 8, yy + 1, 16, 10, '#e8e8ec', '#ffffff'); hBox(x + 7, yy + 10, 18, 18, '#e4e4ea'); hP(x + 11, yy + 14, 10, 10, '#9ab8cc'); hP(x + 12, yy + 15, 4, 2, '#c8e0ee'); break; }
    case 'sink': if (o.kitchen) { hBox(x, y + 2, w, h - 4, '#4a4f5a', '#6a707c'); hP(x + 6, y + 8, w - 12, h - 18, OLC); hP(x + 7, y + 9, w - 14, h - 20, '#8a95a6'); hP(x + w / 2 - 1, y + 4, 3, 7, '#c8ccd4'); }
      else { hSh(x + 5, y + 5, 26, 24); hBox(x + 3, y + 3, 26, 24, '#efefef', '#ffffff'); hP(x + 7, y + 9, 18, 13, '#8ab0c8'); hP(x + 8, y + 10, 6, 3, '#c8e0ee'); hP(x + 15, y + 4, 3, 6, '#a8acb4'); } break;
    case 'shower': case 'tub': { hSh(x + 3, y + 4, w - 2, h - 2); hBox(x + 1, y + 1, w - 2, h - 4, '#f2f2f4', '#ffffff'); hP(x + 6, y + 8, w - 12, h - 18, '#5a88b8'); hP(x + 7, y + 9, w - 14, h - 20, '#8cbce0'); hP(x + 8, y + 11, 3, h - 26, '#c8e6f8'); hP(x + w / 2 - 3, y + 3, 6, 4, '#a8acb4'); break; }
    case 'cabinet': hCab(x + 2, y + 2, w - 4, h - 4, o.ecza ? 'ecza' : o.white ? 'white' : '', o.face); break;
    case 'cab': hCab(x + 2, y + 2, w - 4, h - 4, o.kind || '', o.face); break;
    case 'ecza': hCab(x + 4, y + 6, w - 8, h - 10, 'ecza'); break;
    case 'counter': { hSh(x, y + 4, w, h - 2); hP(x, y, w, h - 2, OLC); hP(x, y + 2, w, h - 6, '#5a6070'); hP(x, y + 2, w, 1, '#7a8090'); hP(x, y + h - 8, w, 4, '#3e2a1a'); const r = hash(o.x, o.y); if (r < 0.33) { hP(x + 6, y + 6, 12, 10, '#a8703f'); hP(x + 6, y + 6, 12, 1, '#c99a5a'); } else if (r < 0.66) { hP(x + 10, y + 6, 8, 9, OLC); hP(x + 11, y + 7, 6, 7, '#c8ccd4'); } else { hP(x + 8, y + 6, 5, 7, '#e8dcc0'); hP(x + 16, y + 7, 5, 6, '#d24a24'); } break; }
    case 'island': hSh(x + 2, y + 4, w, h - 2); hBox(x, y + 2, w, h - 6, '#6e4322', '#94603a'); hP(x + 6, y + 6, w - 12, h - 16, '#4a4f5a'); for (let i = x + 12; i < x + w - 12; i += 22) { hP(i, y + 8, 8, 6, '#3a8a8a'); hP(i + 1, y + 9, 3, 2, '#7ac8c0'); } break;
    case 'fridge': hSh(x + 5, y + 4, 26, 28); hBox(x + 3, y + 1, 26, 29, '#d8dde2', '#ffffff'); hP(x + 5, y + 12, 22, 1, '#8a9098'); hP(x + 24, y + 4, 2, 6, '#7a8088'); hP(x + 24, y + 15, 2, 9, '#7a8088'); hP(x + 8, y + 16, 5, 4, '#e8c050'); break;
    case 'stove': hSh(x + 2, y + 4, 30, 26); hBox(x, y + 1, 32, 28, '#2e2e34', '#4a4a52'); for (const [a, b] of [[5, 6], [18, 6], [5, 17], [18, 17]]) { hP(x + a, y + b, 9, 8, OLC); hP(x + a + 2, y + b + 2, 5, 4, '#5a5a62'); } hP(x + 20, y + 18, 7, 5, '#c84a2a'); break;
    case 'table': {
      if (o.billiard) { // bilardo masası: ahşap kenar, yeşil çuha, cepler, toplar
        hSh(x + 4, y + 5, w - 2, h - 2); hBox(x + 1, y + 1, w - 2, h - 2, '#6e4224', '#a8703f'); hP(x + 7, y + 7, w - 14, h - 14, OLC); hP(x + 8, y + 8, w - 16, h - 16, '#2f7a3a'); hP(x + 8, y + 8, w - 16, 2, '#3f9a4a');
        for (const [a, b] of [[5, 5], [w - 10, 5], [5, h / 2 - 3], [w - 10, h / 2 - 3], [5, h - 10], [w - 10, h - 10]]) hP(x + a, y + b, 5, 5, OLC);
        const B = ['#f2ebe0', '#d24a24', '#2a5a9a', '#e8c050', '#7a2a7a', '#e87a2a', '#1a1a1a'];
        B.forEach((c, i) => { const bx = x + 16 + ((hash(i, 7) * (w - 38)) | 0), by = y + 18 + ((hash(7, i) * (h - 42)) | 0); hP(bx - 1, by - 1, 6, 6, OLC); hP(bx, by, 4, 4, c); hP(bx, by, 2, 1, '#ffffff'); });
        hP(x + w / 2 - 1, y + 12, 2, h - 30, '#c8a070'); break;
      }
      if (o.plain) { hSh(x + 4, y + 5, w - 4, h - 4); hBox(x + 2, y + 2, w - 4, h - 6, '#8a5530', '#a8703f'); hP(x + 6, y + 6, 10, 6, '#e8dcc0'); hP(x + 3, y + h - 5, 3, 3, OLC); hP(x + w - 6, y + h - 5, 3, 3, OLC); break; }
      hSh(x + 4, y + 5, w - 4, h - 4); hBox(x + 2, y + 2, w - 4, h - 6, '#8a5530', '#a8703f'); hP(x + 4, y + h - 8, w - 8, 2, '#6e4224');
      const ver = o.h > o.w, n = Math.max(2, ver ? o.h : o.w + 1);
      for (let i = 0; i < n; i++) { const px = ver ? x + w / 2 : x + (i + 0.5) * w / n, py = ver ? y + (i + 0.5) * (h - 6) / n : y + (h - 6) / 2 + 1; hP(px - 5, py - 2, 10, 4, '#3a8a8a'); hP(px - 2, py - 5, 4, 10, '#3a8a8a'); hP(px - 1, py - 1, 2, 2, '#9ad8d0'); }
      hP(x + 3, y + h - 5, 3, 3, OLC); hP(x + w - 6, y + h - 5, 3, 3, OLC);
      if (o.plant) hPlant(x + w / 2, y + h / 2 + 8, 0.6);
      break;
    }
    case 'ptable': hSh(x + 6, y + 8, 22, 22); hBox(x + 5, y + 10, 22, 18, '#7a4a28', '#a8703f'); hPlant(x + 16, y + 24, 0.55); break;
    case 'cabin': { // cam duşakabin
      hSh(x + 3, y + 4, w - 2, h - 2); hP(x + 1, y + 1, w - 2, h - 3, OLC); hP(x + 3, y + 3, w - 6, h - 7, '#c8d4dc'); hP(x + 5, y + 5, w - 10, h - 11, '#6a9ac0'); hP(x + 6, y + 6, w - 12, h - 13, '#8cbce0');
      for (let k = 0; k < 3; k++) hP(x + 8 + k * 5, y + 10 + k * 14, 2, 12, '#d8f0fa'); hP(x + w / 2 - 3, y + h - 14, 6, 4, '#4a5a6a'); hP(x + w / 2 - 4, y + 6, 8, 4, '#a8acb4'); break;
    }
    case 'ctable': {
      hSh(x + 3, y + 3, w, h); hBox(x, y, w, h, '#6e4322', '#94603a');
      hP(x + 6, y + 6, w - 12, h - 16, '#2a1a10'); hP(x + 6, y + h - 10, w - 12, 1, '#4a2e1a');
      hP(x + 10, y + 9, 6, 8, '#e8dcc0'); hP(x + 11, y + 10, 4, 1, '#b8a888'); hP(x + 17, y + 11, 5, 6, '#c9b07a');
      hP(x + w - 18, y + 9, 7, 9, '#efe6d6'); hP(x + w - 17, y + 11, 5, 1, '#9a8a70'); hP(x + w - 17, y + 13, 4, 1, '#9a8a70');
      hP(x + w / 2 - 5, y + h - 14, 10, 6, OLC); hP(x + w / 2 - 4, y + h - 13, 8, 4, '#3f9a48'); hP(x + w / 2 - 3, y + h - 13, 3, 2, '#6cc860');
      break;
    }
    case 'chair': {
      if (o.cue) { hSh(x + 10, y + 3, 14, h - 2); hBox(x + 9, y, 14, h, '#5a341c', '#7a4a28'); for (let k = 0; k < 3; k++) { hP(x + 12 + k * 3, y + 3, 2, h - 6, '#c8a070'); hP(x + 12 + k * 3, y + 3, 2, 4, '#2a5a9a'); } break; }
      const m2 = HM, b = o.back || 'n', ang = { n: 0, e: Math.PI / 2, s: Math.PI, w: -Math.PI / 2 }[b] || 0; m2.save(); m2.translate(x + 16, y + 16); m2.rotate(ang);
      hSh(-7, -7, 16, 18); hBox(-8, -10, 16, 18, '#7a4a28', '#a8703f'); hP(-8, -10, 16, 5, OLC); hP(-6, -9, 12, 3, '#5a341c'); hP(-7, 7, 3, 4, OLC); hP(4, 7, 3, 4, OLC); m2.restore(); break;
    }
    case 'sofa': hSofa(x - 4, y - 2, w + 8, Math.max(h, 46) + (o.h > 1 && o.w > 1 ? 0 : 0), o.back || 'n'); break;
    case 'sofaW': hSofa(x + 2, y - 6, 44, h + 12, 'w'); break;
    case 'sofaE': hSofa(x - 14, y - 6, 44, h + 12, 'e'); break;
    case 'sofaS': hSofa(x, y - 12, w, 44, 's', o.cushions); break;
    case 'armchair': if (o.art === 'diamond') { hDiamond(x + 16, y + 16, 13); hSmallLamp(x + 16, y + 14); break; } hSh(x + 5, y + 6, 28, 26); HM.save(); HM.translate(x + 2, y + 3); hSofaCanon(28, 27); HM.restore(); break;
    case 'diamond': hDiamond(x + 16, y + 16, 13); hSmallLamp(x + 16, y + 14); break;
    case 'tvunit': {
      if (o.w > o.h) { // duvar önünde yatay TV ünitesi, ekran güneye bakar
        hSh(x + 3, y + 4, w - 2, h - 2); hBox(x + 2, y + 12, w - 4, h - 12, '#5c3820', '#84542e'); for (let k = 0; k < 3; k++) { hP(x + 8 + k * (w - 16) / 3, y + h - 8, (w - 16) / 3 - 4, 4, '#7a4a28'); hP(x + 10 + k * (w - 16) / 3, y + h - 7, 4, 1, '#c99a5a'); }
        hP(x + 12, y, w - 24, 18, OLC); hP(x + 14, y + 2, w - 28, 13, '#18213a'); hP(x + 16, y + 4, w - 40, 2, '#34508a'); hP(x + 16, y + 7, 10, 1, '#26385e'); hP(x + w / 2 - 6, y + 17, 12, 3, OLC); break;
      }
      hSh(x + 3, y + 3, w, h); hBox(x + 1, y, w - 2, h, '#5c3820', '#84542e');
      const sx = x + 3, sy = y + 8, sw = Math.min(16, w - 10), sh = h - 16;
      hP(sx, sy, sw, sh, OLC); hP(sx + 2, sy + 2, sw - 4, sh - 4, '#18213a'); hP(sx + 3, sy + 4, 3, sh - 8, '#34508a'); hP(sx + 7, sy + 4, 1, sh - 8, '#26385e');
      for (let k = 0; k < 3; k++) { const cy = y + 8 + k * (h - 16) / 3; hP(x + w - 10, cy, 6, (h - 16) / 3 - 3, '#7a4a28'); hP(x + w - 9, cy + 1, 3, 1, '#c99a5a'); }
      break;
    }
    case 'plant': hPlant(x + 16, y + 31, 0.85); break;
    case 'floorlamp': case 'lamp': hLamp(x + 16, y + 31); break;
    case 'shelf': if (!o.pantry) { hSh(x + 2, y + 3, w - 2, h - 2); hBooks(x + 1, y + 1, w - 2, h - 3); break; }
    // falls through
    case 'pantry': { hSh(x + 2, y + 3, w - 2, h - 2); hBox(x + 1, y + 1, w - 2, h - 3, '#4e2e18'); const C = ['#c9a046', '#8a2a22', '#e8dcc0', '#3a7a3a', '#a8703f']; const ver = h > w; const L = ver ? h : w; for (let i = 6; i < L - 8; i += 7) { const c = C[(hash(i, o.x + o.y) * C.length) | 0]; if (ver) { hP(x + 5, y + i, w - 10, 5, OLC); hP(x + 6, y + i + 1, w - 12, 3, c); } else { hP(x + i, y + 5, 5, h - 12, OLC); hP(x + i + 1, y + 6, 3, h - 14, c); } } break; }
    case 'toybox': hSh(x + 5, y + 8, 26, 22); hBox(x + 3, y + 7, 26, 21, '#b83a2e', '#e86a5a'); hP(x + 8, y + 3, 7, 7, '#f0d040'); hP(x + 17, y + 2, 7, 8, '#4a8ad0'); hP(x + 8, y + 3, 7, 1, '#fff08a'); hP(x + 12, y + 16, 8, 3, '#7a1e18'); break;
    case 'crate': hSh(x + 4, y + 5, w - 4, h - 4); hBox(x + 2, y + 2, w - 4, h - 4, '#8a5a2e', '#b07a42'); for (let k = y + 9; k < y + h - 6; k += 8) hP(x + 4, k, w - 8, 1, '#5a3a1c'); hP(x + 4, y + 4, 3, h - 8, '#6a4422'); hP(x + w - 7, y + 4, 3, h - 8, '#6a4422'); break;
    case 'washer': { hSh(x + 4, y + 4, 28, 28); hBox(x + 2, y + 1, 28, 28, '#e8e8ec', '#ffffff'); hP(x + 5, y + 4, 6, 2, '#5a8ad0'); hP(x + 20, y + 4, 6, 2, '#a8acb4'); const cx = x + 16, cy = y + 18; for (let r = -8; r < 8; r += 2) { const hw = Math.sqrt(64 - (r + 1) * (r + 1)) | 0; hP(cx - hw, cy + r, hw * 2, 2, r < -6 || r > 4 ? '#8a90a0' : '#3a6aa0'); } hP(cx - 4, cy - 4, 3, 2, '#9ac8f0'); break; }
    case 'boiler': if (o.heater) { drawHouseArt(m, { ...o, t: 'heater' }, x, y, w, h, s); break; } {
      hSh(x + 4, y + 4, w - 4, h - 4); hBox(x + 3, y + 2, w - 6, h - 6, '#6a6e74', '#9a9ea4'); hP(x + 8, y + 8, w - 16, 8, '#3a3e44'); hP(x + 12, y + 10, 6, 3, '#e86a2a'); hP(x + w - 12, y + 5, 4, h - 14, '#4a4e54');
      hP(x + 6, y + h - 14, w - 12, 6, '#b83a2e'); hP(x + 6, y + h - 14, w - 12, 1, '#e86a5a'); break;
    }
    case 'heater': { hSh(x + 4, y + 4, w - 4, h - 4); const cx = x + w / 2; hBox(cx - 12, y + 6, 24, h - 10, '#4a4e54'); hP(cx - 13, y + 2, 26, 10, OLC); hP(cx - 11, y + 3, 22, 7, '#b83a2e'); hP(cx - 9, y + 3, 18, 2, '#e86a5a'); hP(cx - 2, y + 18, 5, 5, '#e8a030'); hP(cx - 8, y + h - 12, 16, 3, '#2a2e34'); break; }
    case 'desk': {
      hSh(x + 3, y + 5, w - 2, h - 4); hBox(x + 1, y + 2, w - 2, h - 6, o.work ? '#7a5a3a' : '#a85a26', o.work ? '#9a7a52' : '#d27a36');
      if (o.work) { hP(x + 8, y + 8, 14, 4, '#8a8a90'); hP(x + w - 18, y + 8, 10, 3, '#a03a2a'); hP(x + w / 2 - 6, y + h - 14, 12, 4, '#c8ccd4'); }
      else if (o.plant) { hP(x + 6, y + 8, 12, 10, '#efe6d6'); hP(x + w - 24, y + 8, 12, 9, '#2a2a30'); hPlant(x + w / 2 + 2, y + 24, 0.5); }
      else { const ver = o.h > o.w; hP(x + 7, y + 8, 12, 14, '#efe6d6'); hP(x + 9, y + 11, 8, 1, '#9a8a70'); hP(x + 9, y + 14, 6, 1, '#9a8a70'); if (ver) { hP(x + 8, y + 32, 14, 10, '#e8dcc0'); hP(x + 12, y + 50, 10, 8, '#2a2a30'); hSmallLamp(x + 16, y + 8); } else { hP(x + w - 22, y + 8, 12, 9, '#2a2a30'); hP(x + w / 2, y + 10, 10, 10, '#e8dcc0'); } }
      break;
    }
    case 'trash': hSh(x + 8, y + 8, 20, 22); hBox(x + 7, y + 6, 18, 22, '#4a5a4a', '#6a7a6a'); hP(x + 5, y + 3, 22, 5, OLC); hP(x + 6, y + 4, 20, 3, '#5a6a5a'); hP(x + 11, y + 10, 2, 15, '#3a4a3a'); hP(x + 17, y + 10, 2, 15, '#3a4a3a'); break;
    case 'stairs': {
      hP(x, y, w, h, OLC);
      for (let k = 0; k < 5; k++) { const c = o.down ? 0.95 - k * 0.15 : 0.35 + k * 0.15; hP(x + 3, y + 2 + k * 6, w - 6, 5, rgb(138 * c, 86 * c, 48 * c)); hP(x + 3, y + 2 + k * 6, w - 6, 1, rgb(180 * c, 118 * c, 70 * c)); }
      hP(x, y, 3, h, '#5a341c'); hP(x + w - 3, y, 3, h, '#5a341c'); break;
    }
    case 'window': {
      const vert = s && s.g[o.y][o.x - 1] !== '#' && s.g[o.y][o.x + 1] !== '#';
      if (vert) { hP(x + 9, y + 2, 14, 28, OLC); hP(x + 11, y + 4, 10, 24, '#c8d4dc'); hP(x + 13, y + 6, 6, 20, '#3a5a8a'); hP(x + 14, y + 7, 2, 8, '#8ab8e0'); }
      else { hP(x + 2, y + 9, 28, 14, OLC); hP(x + 4, y + 11, 24, 10, '#c8d4dc'); hP(x + 6, y + 13, 20, 6, '#3a5a8a'); hP(x + 7, y + 14, 8, 2, '#8ab8e0'); }
      break;
    }
    case 'swing': hSh(x + 2, y + 8, w, h - 4); hP(x + 2, y + 2, w - 4, 6, OLC); hP(x + 4, y + 3, w - 8, 4, '#7a4a28'); hP(x + 4, y + 2, 4, h - 2, OLC); hP(x + w - 8, y + 2, 4, h - 2, OLC); hBox(x + w / 2 - 14, y + 12, 28, 14, '#a8703f', '#c99a5a'); break;
    case 'dog': hSh(x + 6, y + 18, 22, 8); hP(x + 6, y + 10, 20, 12, OLC); hP(x + 8, y + 12, 16, 8, '#c8a070'); hP(x + 20, y + 6, 10, 10, OLC); hP(x + 21, y + 7, 8, 8, '#d8b080'); hP(x + 24, y + 9, 2, 2, OLC); hP(x + 8, y + 20, 3, 6, OLC); hP(x + 20, y + 20, 3, 6, OLC); break;
    // ---- bahçe ----
    case 'tree': { // çam
      const cx = x + 16; hSh(cx - 18, y + 24, 40, 10); hP(cx - 4, y + 18, 8, 14, OLC); hP(cx - 3, y + 18, 6, 13, '#5a3a20');
      const T = [[-20, 6, 40, 14], [-16, -8, 32, 16], [-12, -22, 24, 16], [-7, -34, 14, 14]];
      for (const [a, b, c, d] of T) hP(cx + a - 2, y + b - 2, c + 4, d + 4, OLC);
      T.forEach(([a, b, c, d], i) => { hP(cx + a, y + b, c, d, '#1e5a2a'); hP(cx + a, y + b, c, 3, '#2e7a36'); hP(cx + a + 2, y + b + 3, c / 2 - 2, d - 5, '#2a6e32'); hP(cx + a + c / 2 - 3, y + b + 1, 4, 2, '#4a9a48'); });
      break;
    }
    case 'bush': { hSh(x + 2, y + 18, 30, 10); const B = [[2, 10, 14, 14], [10, 4, 14, 14], [16, 10, 14, 14]]; for (const [a, b, c, d] of B) hP(x + a - 1, y + b - 1, c + 2, d + 2, OLC); B.forEach(([a, b, c, d]) => { hP(x + a, y + b, c, d, '#2e6a2e'); hP(x + a + 2, y + b + 2, 5, 3, '#4a8a3e'); }); for (let k = 0; k < 6; k++) hP(x + 4 + ((hash(o.x * 3 + k, o.y) * 22) | 0), y + 6 + ((hash(o.x, o.y * 3 + k) * 16) | 0), 3, 3, k & 1 ? '#e87a9a' : '#f0b0c0'); break; }
    case 'doghouse': hSh(x + 4, y + 8, w - 2, h - 6); hBox(x + 4, y + 18, w - 8, h - 20, '#8a5a2e', '#b07a42'); hP(x, y + 4, w, 18, OLC); hP(x + 2, y + 6, w - 4, 14, '#a8302a'); hP(x + 2, y + 6, w - 4, 3, '#d24a3a'); hP(x + w / 2 - 1, y + 4, 2, 18, '#6a1e18'); hP(x + w / 2 - 9, y + h - 20, 18, 18, OLC); hP(x + w / 2 - 7, y + h - 18, 14, 16, '#1a0e08'); break;
    case 'bench': hSh(x + 2, y + 10, w - 2, h - 10); hP(x, y + 4, w, h - 14, OLC); for (let k = 0; k < 3; k++) { hP(x + 2, y + 6 + k * 8, w - 4, 6, '#8a5a2e'); hP(x + 2, y + 6 + k * 8, w - 4, 1, '#b07a42'); } hP(x + 4, y + h - 12, 4, 8, OLC); hP(x + w - 8, y + h - 12, 4, 8, OLC); break;
    case 'porchlamp': { const cx = x + 16; hSh(cx - 6, y + 26, 14, 5); hP(cx - 2, y - 6, 4, 34, OLC); hP(cx - 1, y - 6, 2, 34, '#3a3a40'); hP(cx - 7, y + 26, 14, 4, OLC); hP(cx - 8, y - 16, 16, 12, OLC); hP(cx - 6, y - 14, 12, 8, '#f2c63a'); hP(cx - 6, y - 14, 12, 3, '#fff0a0'); hGlow(cx, y - 10, 60, 0.3); break; }
    default: return false;
  }
  return true;
}

// ---------- karavan iç eşyaları (saha karavanı) ----------
function drawVanArt(m, o, x, y, w, h) {
  // Tek bakış açısı: kamera güneyden, yukarıdan. Her eşyanın üst yüzü + güneye bakan yüzü görünür; ışık sol üstten.
  const P = (a, b, c, d, col) => { m.fillStyle = col; m.fillRect(x + a, y + b, c, d); };
  const sh = (a, b, c, d, al = 0.38) => P(a, b, c, d, `rgba(0,0,0,${al})`);
  const circ = (cx, cy, r, col) => { m.fillStyle = col; m.beginPath(); m.arc(x + cx, y + cy, r, 0, 7); m.fill(); };
  const ell = (cx, cy, rx, ry, col) => { m.fillStyle = col; m.beginPath(); m.ellipse(x + cx, y + cy, rx, ry, 0, 0, 7); m.fill(); };
  const glow = (cx, cy, r, a, c = '224,160,80') => { const g = m.createRadialGradient(x + cx, y + cy, 0, x + cx, y + cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); m.fillStyle = g; m.fillRect(x + cx - r, y + cy - r, r * 2, r * 2); };
  const grain = (a, b, c, d, col) => { for (let k = b + 2; k < b + d - 1; k += 3) P(a + ((k * 7) % 5), k, c - ((k * 3) % 7) - 2, 1, col); };
  // ahşap tezgâh (sol duvarda, odaya = doğuya bakar)
  const counter = () => { sh(2, 3, 32, 30, 0.3); P(0, 0, 30, 32, '#6a5442'); grain(0, 0, 28, 32, '#5e4a3a'); P(0, 0, 30, 1, '#7d6550'); P(28, 0, 4, 32, '#4a3a2c'); P(28, 0, 1, 32, '#8a7058'); P(31, 0, 1, 32, '#2e241b'); };
  switch (o.t) {
    case 'rug': P(2, 3, w - 4, h - 6, '#3a1a18'); P(6, 7, w - 12, h - 14, '#341715');
      for (let k = 8; k < w - 8; k += 10) { P(k, 8, 6, 2, '#5a2a24'); P(k, h - 10, 6, 2, '#5a2a24'); }
      for (let k = 12; k < h - 10; k += 10) { P(8, k, 2, 6, '#5a2a24'); P(w - 10, k, 2, 6, '#5a2a24'); }
      for (let k = 4; k < w - 4; k += 3) { P(k, 1, 1, 2, '#6a3a30'); P(k, h - 3, 1, 2, '#6a3a30'); }
      P(w * 0.62, h * 0.3, 18, 9, 'rgba(0,0,0,.14)'); return true;
    case 'bathmat': P(4, 6, w - 8, h - 12, '#2c3434'); P(4, 6, w - 8, 1, '#3e4848'); for (let k = 6; k < w - 6; k += 3) P(k, 8, 1, h - 16, '#364040'); return true;
    case 'vtoilet': // üst duvara yaslı: rezervuar arkada, hazne öne (aşağı) bakar
      sh(8, 12, 19, 20, 0.35);
      P(7, 0, 18, 9, '#b9c0c2'); P(7, 0, 18, 2, '#d8dee0'); P(7, 9, 18, 3, '#8f9799'); P(14, 2, 4, 2, '#7a8284');
      ell(16, 21, 9, 10, '#c4cbcd'); ell(16, 22, 7, 8, '#9aa2a4'); ell(16, 23, 5, 6, '#55666c'); ell(15, 21, 2, 2, '#7a9098');
      P(8, 12, 16, 2, '#dfe5e7'); ell(16, 30, 8, 2, '#7d8587'); return true;
    case 'vshower': { // köşede: tekne yukarıdan, odaya bakan iki cam yüz
      P(0, 0, w, h, '#1c2327'); for (let a = 2; a < w - 4; a += 8) for (let b = 2; b < h - 6; b += 8) P(a, b, 7, 7, (a + b) % 16 ? '#263036' : '#222b30');
      ell(w / 2 + 6, h / 2, 4, 3, '#0f1316'); for (let k = -2; k <= 2; k += 2) P(w / 2 + 4, h / 2 + k, 5, 1, '#6f7a80');
      P(w - 14, 1, 10, 4, '#8f989b'); P(w - 11, 5, 4, 3, '#6f7a80'); for (let k = 0; k < 4; k++) P(w - 12 + k * 2, 9 + k, 1, 6, 'rgba(160,200,220,.18)');
      P(w - 22, 2, 2, 10, '#9aa3a6'); P(w - 24, 10, 6, 3, '#d8cfbb'); // duş başlığı hortumu ve sabunluk
      P(0, 0, 3, h, '#7d878c'); P(1, 0, 1, h, '#b5bec2'); // sol cam çerçeve
      P(0, h - 8, w, 8, 'rgba(150,190,210,.22)'); P(0, h - 8, w, 2, '#9aa3a6'); P(0, h - 1, w, 1, '#3e464a'); // ön cam yüzü
      for (let k = 6; k < w - 6; k += 14) P(k, h - 7, 6, 1, 'rgba(255,255,255,.25)'); P(w / 2 - 1, h - 7, 2, 6, '#c8d0d4');
      return true; }
    case 'vsink': if (o.kitchen) { // tezgâhta evye: musluk duvar (sol) tarafında
        counter(); P(6, 5, 19, 22, '#7b8387'); P(8, 7, 15, 18, '#3e4548'); P(8, 7, 15, 2, '#2c3235'); circ(16, 21, 1.5, '#1c2023');
        P(1, 13, 7, 4, '#9aa3a6'); P(2, 11, 3, 8, '#b5bec1'); P(6, 14, 4, 2, '#c4cbcd');
        P(27, 6, 5, 14, '#7a2a24'); P(27, 6, 5, 2, '#9a3a30'); for (let k = 9; k < 20; k += 3) P(27, k, 5, 1, '#5a1e1a'); // bez
      } else { // banyo lavabosu: duvara monte, musluk solda
        sh(5, 6, 24, 24, 0.3); ell(16, 15, 12, 11, '#c4cbcd'); ell(17, 15, 9, 8, '#8a979c'); ell(18, 16, 6, 5, '#5a6a70'); circ(18, 17, 1.2, '#2a3236');
        P(2, 12, 6, 5, '#b5bec1'); P(6, 14, 4, 2, '#d8dee0'); P(4, 26, 24, 4, '#7d8587');
        P(24, 3, 6, 9, '#d8cfbb'); P(24, 3, 6, 1, '#efe8da'); } return true;
    case 'vstove': // tezgâhta ocak: gözler odaya yakın, düğmeler ön (sağ) kenarda
      counter(); P(4, 3, 22, 26, '#141312'); P(4, 3, 22, 1, '#2c2a28');
      for (const [a, b] of [[10, 9], [20, 9], [10, 22], [20, 22]]) { circ(a, b, 4.5, '#2a2826'); circ(a, b, 3, '#1a1918'); circ(a, b, 1, '#3a3836'); }
      ell(20, 10, 6, 5, '#7b8387'); ell(19, 9, 5, 4, '#9aa3a6'); P(25, 8, 5, 2, '#4a5054'); P(17, 4, 6, 2, '#2e3336'); // çaydanlık
      for (let k = 0; k < 4; k++) P(29, 5 + k * 7, 2, 3, '#c9bfa8'); return true;
    case 'vfridge': // uzun dolap: üst yüz + güney yüzü, kapı ve kol odaya (doğuya) bakar
      sh(4, 6, 30, 28, 0.4);
      P(1, 0, 27, 16, '#9aa2a5'); P(1, 0, 27, 1, '#c4cbcd'); P(1, 0, 1, 16, '#b5bdc0'); P(4, 3, 9, 6, '#d8cfbb'); P(5, 4, 6, 1, '#6b6153'); P(5, 6, 5, 1, '#6b6153'); circ(8, 3, 1.4, '#b02a24');
      P(1, 16, 27, 15, '#6e777a'); P(1, 16, 27, 1, '#848d90'); P(1, 30, 27, 2, '#3e4547'); for (let k = 4; k < 26; k += 4) P(k, 19, 2, 9, '#5f686b');
      P(28, 0, 4, 31, '#7f888b'); P(28, 0, 1, 31, '#aab2b5'); P(29, 5, 2, 8, '#2e3336'); P(29, 17, 2, 9, '#2e3336'); P(28, 14, 4, 1, '#4a5254'); return true;
    case 'speaker': glow(16, 24, 28, 0.24); P(14, 10, 4, 6, '#2a2420'); P(9, 15, 14, 3, '#6b5236'); P(9, 15, 14, 1, '#8a6c4a'); ell(16, 21, 6, 5, '#d9c08a'); ell(16, 21, 4, 3, '#ffe0a0'); P(11, 24, 10, 2, '#c99a5a'); return true;
    case 'tvwall': {
      P(2, 0, w - 4, 31, '#5a4430'); P(2, 0, w - 4, 1, '#7a5e42'); P(4, 2, w - 8, 27, '#9a7a50');
      for (let k = 0; k < 60; k++) P(6 + ((k * 37) % (w - 14)), 4 + ((k * 13) % 23), 1, 1, k & 1 ? '#86683f' : '#ae8d60');
      const it = [[10, 5, 14, 17, 1], [32, 8, 12, 12, 1], [52, 4, 16, 11, 0], [74, 8, 12, 15, 1], [94, 5, 15, 12, 0], [112, 9, 10, 14, 1]], pins = [];
      for (const [a, b, c, d, ph] of it) { if (a + c > w - 4) continue; sh(a + 1, b + 1, c, d, 0.35); P(a, b, c, d, ph ? '#e8e1d2' : '#d8cfbb');
        if (ph) { P(a + 2, b + 2, c - 4, d - 7, '#4a4038'); P(a + c / 2 - 2, b + 4, 4, 4, '#7a6a58'); P(a + 2, b + 2 + (d - 7) * 0.6, c - 4, 1, '#5a5048'); } else for (let k = 0; k < 3; k++) P(a + 2, b + 3 + k * 3, c - 4 - k * 2, 1, '#6b6153');
        pins.push([a + c / 2, b + 1]); }
      m.strokeStyle = '#b02a24'; m.lineWidth = 1; m.beginPath(); pins.forEach(([a, b], i) => i ? m.lineTo(x + a, y + b) : m.moveTo(x + a, y + b)); m.moveTo(x + pins[0][0], y + pins[0][1]); if (pins[3]) m.lineTo(x + pins[3][0], y + pins[3][1] + 10); m.stroke();
      for (const [a, b] of pins) { circ(a, b, 1.7, '#c8281e'); P(a - 1, b - 1, 1, 1, '#ff8a7a'); }
      P(w / 2 - 14, 23, 28, 5, '#e8e1d2'); P(w / 2 - 12, 25, 24, 1, '#9a1f1f'); return true;
    }
    case 'console': { // üst duvara yaslı masa: üst yüz + çekmeceli ön yüz, ekran güneye bakar
      glow(w - 14, 8, 72, 0.2);
      sh(2, 6, w, 28, 0.35);
      P(0, 0, w, 20, '#4a3424'); grain(0, 0, w, 20, '#402c1e'); P(0, 0, w, 1, '#5e4430');
      P(0, 20, w, 11, '#35251a'); P(0, 20, w, 1, '#6a4c34'); P(0, 30, w, 2, '#1c140e');
      for (const a of [6, w / 2 + 26, w - 34]) { P(a, 22, 26, 7, '#2c1e14'); P(a + 11, 25, 4, 1, '#c9a46a'); }
      // tüplü ekran: kasa üstü + öne bakan ekran
      P(w / 2 - 20, 0, 40, 6, '#2c2926'); P(w / 2 - 20, 0, 40, 1, '#45413c'); P(w / 2 - 22, 6, 44, 15, '#1e1c1a'); P(w / 2 - 19, 8, 38, 11, '#241c0e');
      for (let k = 0; k < 3; k++) P(w / 2 - 16, 10 + k * 3, [24, 30, 16][k], 1, '#d9963e'); P(w / 2 - 16, 10, 1, 1, '#ffd08a'); glow(w / 2, 14, 22, 0.12, '217,150,62');
      P(w / 2 - 15, 21, 30, 3, '#3a3632'); for (let k = 0; k < 7; k++) P(w / 2 - 13 + k * 4, 21, 3, 1, '#7a7468');
      P(7, 6, 20, 12, '#d8cfbb'); P(10, 4, 18, 13, '#ece5d6'); for (let k = 0; k < 4; k++) P(13, 7 + k * 2.5, 12 - (k & 1) * 5, 1, '#6b6153'); P(20, 5, 1, 4, '#9a1f1f');
      ell(w - 36, 13, 4, 3, '#e8e1d2'); ell(w - 36, 13, 2.5, 2, '#3a2416');
      P(w - 16, 15, 9, 3, '#2a2420'); P(w - 13, 4, 2, 12, '#3a322a'); ell(w - 12, 4, 6, 3, '#c98a3a'); ell(w - 12, 5, 3, 1.5, '#ffe0a0'); return true;
    }
    case 'extinguisher': sh(10, 26, 15, 5); P(11, 7, 10, 21, '#9a1f1f'); P(12, 7, 3, 21, '#c0463a'); P(19, 7, 2, 21, '#6e1414'); ell(16, 7, 5, 2, '#b83a2e'); P(13, 2, 6, 5, '#1c1a18'); P(18, 3, 6, 2, '#1c1a18'); P(12, 14, 8, 6, '#d8cfbb'); P(13, 16, 6, 1, '#6b6153'); return true;
    case 'vsofa': { // L şeklinde bank: sırtlar duvarda (üstte ve sağda), minderler odaya bakar
      const back = '#2c201a', backT = '#3e2e24', seat = '#5a4234', seatHi = '#6e5242', seatSh = '#45322a', face = '#2a1d16';
      if (o.vert) {
        sh(3, 2, w - 2, h, 0.32);
        P(w - 9, 0, 9, h, back); P(w - 9, 0, 9, h, backT); P(w - 9, 0, 1, h, '#4e3a2e'); P(w - 2, 0, 2, h, '#1e1612'); // sırt (duvarda)
        P(3, 0, w - 12, h - 8, seat); for (let k = 0; k < o.h; k++) { const b = k * R; P(4, b + 2, w - 14, R - 4, seat); P(4, b + 2, w - 14, 2, seatHi); P(4, b + R - 4, w - 14, 2, seatSh); P(4, b + 2, 1, R - 4, seatHi); }
        P(2, h - 9, w - 2, 5, '#4e382c'); P(2, h - 9, w - 2, 1, '#6a4c3a'); P(2, h - 4, w - 2, 4, face); // alt kolçak + ön yüzü
        P(6, R + 8, 12, 10, '#7a2a24'); P(6, R + 8, 12, 2, '#9a3a30'); P(7, R + 17, 10, 1, '#4a1814'); // yastık
      } else {
        sh(2, 4, w, h, 0.32);
        P(0, 0, w, 9, backT); P(0, 0, w, 1, '#4e3a2e'); P(0, 8, w - 9, 2, '#1e1612'); P(w - 9, 0, 9, h, backT); P(w - 9, 0, 1, h, '#4e3a2e'); // sırt + köşe
        P(0, 2, 6, h - 4, '#4e382c'); P(0, 2, 6, 1, '#6a4c3a'); P(0, h - 6, 6, 4, face); // sol kolçak
        for (let k = 0; k < 2; k++) { const a = 6 + k * 24; P(a, 10, k ? w - a - 9 : 23, h - 16, seat); P(a, 10, k ? w - a - 9 : 23, 2, seatHi); P(a + (k ? 0 : 22), 10, 1, h - 16, seatSh); }
        P(6, h - 6, w - 15, 4, face); P(6, h - 6, w - 15, 1, '#3a2a20'); // oturağın ön yüzü
      }
      return true; }
    case 'vtable': // dört ayaklı masa: üst yüz + kenar + ayaklar
      sh(5, 12, w - 4, h - 8, 0.32);
      P(2, 2, w - 4, h - 12, '#6a5238'); grain(2, 2, w - 6, h - 12, '#5e4832'); P(2, 2, w - 4, 1, '#84684a'); P(2, h - 10, w - 4, 3, '#4a3826'); P(2, h - 7, w - 4, 1, '#2e2216');
      P(5, h - 7, 3, 6, '#3a2c1e'); P(w - 8, h - 7, 3, 6, '#3a2c1e');
      P(9, 7, 32, 24, '#d8cfbb'); P(9, 7, 32, 1, '#ece5d6'); P(40, 8, 1, 23, '#b8ad96'); m.strokeStyle = '#8a9a7a'; m.lineWidth = 1; m.strokeRect(x + 12.5, y + 10.5, 10, 8); m.strokeRect(x + 26.5, y + 14.5, 11, 10); m.strokeRect(x + 14.5, y + 21.5, 8, 6);
      m.strokeStyle = '#b02a24'; m.beginPath(); m.moveTo(x + 15, y + 27); m.lineTo(x + 22, y + 18); m.lineTo(x + 33, y + 20); m.stroke(); circ(33, 20, 2, '#b02a24');
      ell(50, 36, 5, 4, '#e8e1d2'); ell(50, 36, 3.5, 2.5, '#3a2416'); P(54, 34, 3, 3, '#e8e1d2'); P(44, 14, 10, 5, '#2a2622'); P(45, 15, 8, 3, '#3e4a50'); return true;
    case 'rack': { // alt duvara yaslı açık raf: odaya (yukarı) bakar, kasaların içi yukarıdan görünür
      sh(2, 3, w, 29, 0.35);
      P(0, 0, w, 30, '#4a4f4d'); P(0, 0, w, 2, '#6c7270'); P(0, 0, 2, 30, '#5c6260'); P(w - 2, 0, 2, 30, '#353937'); P(w / 2 - 1, 0, 2, 30, '#3a3e3c');
      for (const a of [3, w / 2 + 2]) { P(a, 3, w / 2 - 5, 25, '#4a3c2c'); P(a + 2, 5, w / 2 - 9, 21, '#231b13'); P(a, 3, w / 2 - 5, 1, '#6a5640'); }
      // sol kasa: fener, kamera, kablo
      P(7, 7, 4, 15, '#c9bfa8'); P(6, 7, 6, 4, '#e8e1d2'); P(7, 8, 4, 2, '#fff2c8');
      P(14, 9, 13, 9, '#2c2a28'); P(14, 9, 13, 1, '#4a4642'); circ(20, 13.5, 3, '#6a7a80'); circ(20, 13.5, 1.5, '#1a2024'); P(24, 10, 2, 2, '#c8281e');
      m.strokeStyle = '#1a1a1a'; m.lineWidth = 1.5; m.beginPath(); m.arc(x + 20, y + 22, 4, 0, Math.PI * 1.6); m.stroke();
      // sağ kasa: termometre, telsiz, tuz
      P(w / 2 + 7, 8, 3, 16, '#b02a24'); circ(w / 2 + 8.5, 24, 2.5, '#b02a24'); P(w / 2 + 8, 8, 1, 14, '#e88a7a');
      P(w / 2 + 14, 7, 8, 14, '#4a4a3a'); P(w / 2 + 14, 7, 8, 1, '#6a6a56'); P(w / 2 + 16, 3, 1, 5, '#2a2a2a'); P(w / 2 + 15, 10, 6, 3, '#9ab06a');
      P(w / 2 + 24, 9, 5, 9, '#e8e1d2'); P(w / 2 + 24, 9, 5, 2, '#5a6a70');
      P(0, 28, w, 2, '#2a2d2b'); return true; }
    case 'mirror': P(5, 6, 22, 20, '#3a2e24'); P(5, 6, 22, 1, '#5a4836'); P(7, 8, 18, 16, '#4e5c62'); P(9, 10, 3, 11, '#8a9aa0'); P(13, 10, 1, 6, '#6e7e84'); return true;
    case 'vanexit': // alt duvardaki kapı: duvar boşluğu, eşik, kapının üst kenarı; önünde paspas ve kırmızı lamba ışığı
      glow(16, -6, 30, 0.2, '200,40,30');
      P(4, -26, 24, 20, '#2a2320'); P(4, -26, 24, 1, '#3a302a'); for (let k = -23; k < -8; k += 4) P(6, k, 20, 2, '#352c26');
      P(0, 0, 32, 32, '#14110e'); P(0, 0, 5, 32, '#3a2e24'); P(27, 0, 5, 32, '#3a2e24'); P(0, 0, 5, 1, '#5a4836'); P(27, 0, 5, 1, '#5a4836');
      P(5, 0, 22, 4, '#6a6e70'); P(5, 0, 22, 1, '#9aa0a2'); for (let k = 7; k < 26; k += 4) P(k, 1, 2, 2, '#4a4e50');
      P(5, 12, 22, 5, '#4a3a2c'); P(5, 12, 22, 1, '#6a5640'); P(22, 13, 3, 3, '#c98a3a');
      circ(16, 30, 2.4, '#c8281e'); circ(16, 30, 1, '#ff9a8a'); return true;
  }
  return false;
}

// ---------- tek tek eşya çizimleri (sanat pikseli) ----------
// ışık anahtarının ön yüzü: yaktığı odaya bakan taraf (n/s/w/e). Anahtar yalnız bu yüzün önündeki kareden kullanılır.
const SW_DIR = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
function switchFace(s, o) {
  if (o.face) return o.face;
  const fl = (x, y) => y >= 0 && y < s.h && x >= 0 && x < s.w && 'wtcbgdhGsrp'.includes(s.g[y][x]);
  let f = null;
  for (const k in SW_DIR) { const x = o.x + SW_DIR[k][0], y = o.y + SW_DIR[k][1]; if (fl(x, y) && roomAt(s, x + 0.5, y + 0.5) === o.room) { f = k; break; } }
  return (o.face = f || (fl(o.x, o.y + 1) ? 's' : 'n'));
}
function drawObjArt(m, o, s) {
  const x = o.x * R, y = o.y * R, w = o.w * R, h = o.h * R;
  if (s && s.van && drawVanArt(m, o, x, y, w, h)) return;
  if (s && s.id === 'house' && drawHouseArt(m, o, x, y, w, h, s)) return;
  const P = (a, b, c, d, col) => { m.fillStyle = col; m.fillRect(x + a, y + b, c, d); };
  const sh = (a, b, c, d) => P(a, b, c, d, 'rgba(0,0,0,.35)');
  const circ = (cx, cy, r, col) => { m.fillStyle = col; m.beginPath(); m.arc(x + cx, y + cy, r, 0, 7); m.fill(); };
  switch (o.t) {
    case 'rug': { const c = o.col || '#5a3a5a'; P(2, 2, w - 4, h - 4, c); P(5, 5, w - 10, h - 10, shade(c, 18)); P(8, 8, w - 16, h - 16, c); for (let k = 4; k < w - 4; k += 4) { P(k, 0, 1, 3, '#d8c8a0'); P(k, h - 3, 1, 3, '#d8c8a0'); } break; }
    case 'bathmat': P(3, 6, w - 6, h - 12, '#5a8ab0'); P(5, 8, w - 10, h - 16, '#6a9ac0'); break;
    case 'bed': {
      const c = o.col || '#2c3e6b', r = o.right; sh(3, 6, w - 2, h - 4);
      P(0, 0, w, h - 2, '#5a3a24'); P(2, 2, w - 4, h - 6, '#e8e0d4');
      const pil = r ? w - 24 : 4; P(pil, 6, 20, h - 14, '#f8f4ec'); P(pil, 6, 20, 2, '#ffffff');
      const bx = r ? 2 : 28; P(bx, 2, w - 30, h - 6, c); P(bx, 2, w - 30, 3, shade(c, 25)); P(bx, h - 8, w - 30, 2, shade(c, -25));
      P(r ? w - 2 : 0, 0, 2, h - 2, '#3a2414'); break;
    }
    case 'nightstand': sh(4, 8, 26, 24); P(3, 3, 26, 24, '#6a4628'); P(3, 3, 26, 5, '#7e5634'); P(6, 12, 20, 1, '#3a2414'); P(14, 15, 4, 2, '#d4b06a'); P(10, 4, 6, 4, '#f0e0a0'); break;
    case 'wardrobe': sh(4, 6, w - 2, h - 2); P(1, 0, w - 2, h - 4, '#5b3a22'); P(3, 2, w / 2 - 4, h - 8, '#6e4a2e'); P(w / 2 + 1, 2, w / 2 - 4, h - 8, '#6e4a2e'); P(w / 2 - 1, 2, 2, h - 8, '#2e1d10'); P(w / 2 - 5, h / 2 - 4, 3, 7, '#d4b06a'); P(w / 2 + 2, h / 2 - 4, 3, 7, '#d4b06a'); break;
    case 'dresser': sh(3, 8, w - 2, 24); P(1, 2, w - 2, 26, '#7a5232'); P(1, 2, w - 2, 4, '#8e6440'); for (let k = 0; k < 2; k++) { P(4, 9 + k * 9, w - 8, 7, '#6a4428'); P(w / 2 - 3, 11 + k * 9, 6, 2, '#d4b06a'); } P(8, 0, 10, 4, '#a0c8d8'); break;
    case 'switch': { const f = s ? switchFace(s, o) : 's', q = { s: [12, 20], n: [12, 2], w: [2, 11], e: [22, 11] }[f]; P(q[0], q[1], 8, 10, '#e8e4d8'); P(q[0] + 2, q[1] + 2, 4, 6, '#b8b4a8'); break; }
    case 'fusebox': P(6, 14, 20, 16, '#5a6a6a'); P(8, 16, 16, 12, '#7a8a8a'); P(12, 19, 8, 2, '#ffcc33'); P(8, 16, 16, 1, '#9aaaaa'); break;
    case 'window': {
      const vert = s.g[o.y][o.x - 1] !== '#' && s.g[o.y][o.x + 1] !== '#';
      if (vert) { P(9, 1, 14, 30, '#3a4048'); P(10, 2, 12, 28, '#7d8a94'); P(12, 4, 8, 24, '#16233a'); P(15, 4, 2, 24, '#7d8a94'); P(12, 15, 8, 2, '#7d8a94'); P(13, 5, 2, 7, '#4a6a98'); P(18, 18, 1, 6, '#3a5a88'); P(10, 2, 12, 1, '#a8b4bc'); }
      else { P(2, 13, 28, 17, '#3a4048'); P(3, 14, 26, 15, '#7d8a94'); P(5, 16, 22, 11, '#16233a'); P(15, 16, 2, 11, '#7d8a94'); P(5, 21, 22, 1, '#5d6a74'); P(6, 17, 6, 3, '#4a6a98'); P(19, 23, 5, 2, '#2e4a78'); P(3, 14, 26, 1, '#a8b4bc'); P(1, 28, 30, 3, '#9a8a72'); P(1, 28, 30, 1, '#b8a88e'); }
      break;
    }
    case 'toilet': sh(8, 10, 18, 22); P(9, 2, 14, 8, '#f0f0f0'); P(9, 2, 14, 2, '#ffffff'); P(8, 10, 16, 16, '#e8e8e8'); P(11, 13, 10, 10, '#a8c8d8'); P(8, 10, 16, 2, '#ffffff'); break;
    case 'sink': sh(4, 8, 26, 22); if (o.kitchen) { P(0, 2, 32, 26, '#8a8f96'); P(0, 2, 32, 4, '#b8bcc4'); P(6, 8, 20, 14, '#5a6068'); P(14, 4, 4, 6, '#d8dce4'); } else { P(4, 4, 24, 20, '#f0f0f0'); P(8, 8, 16, 12, '#b8d0e0'); P(14, 2, 4, 6, '#c8ccd4'); } break;
    case 'shower': sh(3, 4, w - 2, h - 2); P(0, 0, w, h - 2, '#c8d8e0'); P(2, 2, w - 4, h - 6, 'rgba(160,200,230,.55)'); P(w - 4, 2, 2, h - 6, '#e8f0f4'); P(w / 2 - 3, 6, 6, 4, '#a0a8b0'); P(w / 2 - 2, h - 12, 4, 4, '#606870'); break;
    case 'cabinet': case 'counter': {
      const kit = o.t === 'counter'; sh(2, 8, 30, 24);
      P(0, 2, 32, 26, kit ? '#8a8f96' : '#e0dcd0'); P(0, 2, 32, 5, kit ? '#b8bcc4' : '#f4f0e4'); P(15, 9, 2, 17, 'rgba(0,0,0,.3)'); P(10, 14, 3, 4, '#d4b06a'); P(19, 14, 3, 4, '#d4b06a'); break;
    }
    case 'fridge': sh(4, 6, 26, 26); P(3, 0, 26, 30, '#dfe4e8'); P(3, 0, 26, 2, '#ffffff'); P(3, 11, 26, 1, '#9aa0a8'); P(24, 3, 2, 6, '#9aa0a8'); P(24, 14, 2, 10, '#9aa0a8'); P(8, 16, 6, 4, '#e8c050'); break;
    case 'stove': sh(2, 8, 30, 24); P(0, 2, 32, 26, '#3a3a40'); P(0, 2, 32, 3, '#5a5a62'); for (const [a, b] of [[8, 10], [22, 10], [8, 20], [22, 20]]) circ(a, b, 4, '#1a1a1e'); P(20, 18, 8, 4, '#5a3a2a'); break;
    case 'table': case 'ctable': case 'vtable': {
      const c = o.t === 'vtable' ? '#c8b090' : o.t === 'ctable' ? '#4a3020' : '#7a5232';
      sh(4, 8, w - 4, h - 6); P(2, 2, w - 4, h - 8, c); P(2, 2, w - 4, 3, shade(c, 25)); P(4, h - 8, 3, 6, shade(c, -30)); P(w - 7, h - 8, 3, 6, shade(c, -30));
      if (o.t === 'table') { circ(w / 2 - 10, 12, 4, '#e8e4dc'); circ(w / 2 + 12, 14, 3, '#c84a3a'); }
      if (o.t === 'vtable') { P(10, 10, 8, 6, '#e8e4dc'); P(30, 20, 6, 8, '#3a6a9a'); }
      break;
    }
    case 'chair': sh(8, 12, 18, 18); P(8, 6, 16, 18, '#6a4428'); P(8, 6, 16, 4, '#7e5634'); P(10, 24, 2, 6, '#4a2c18'); P(20, 24, 2, 6, '#4a2c18'); break;
    case 'sofa': case 'vsofa': {
      const c = o.t === 'vsofa' ? '#3a4a6a' : '#6a2a2a'; sh(3, 6, w - 2, h - 2);
      if (o.vert) { P(4, 0, w - 4, h, c); P(4, 0, 8, h, shade(c, -25)); for (let k = 1; k < o.h; k++) P(12, k * R, w - 14, 1, shade(c, -35)); }
      else { P(0, 4, w, h - 6, c); P(0, 4, w, 8, shade(c, -25)); P(0, 4, 5, h - 6, shade(c, -15)); P(w - 5, 4, 5, h - 6, shade(c, -15)); for (let k = 1; k < o.w; k++) P(k * R, 12, 1, h - 16, shade(c, -35)); }
      break;
    }
    case 'armchair': sh(3, 6, 30, 26); P(2, 4, 28, 24, '#6a4a2a'); P(2, 4, 28, 8, '#5a3a1e'); P(2, 4, 5, 24, '#5a3a1e'); P(25, 4, 5, 24, '#5a3a1e'); break;
    case 'tvunit': sh(4, 4, w - 2, h - 2); P(4, 0, 22, h, '#3a2a1e'); P(6, 4, 8, h - 8, '#111418'); P(7, 6, 6, h - 12, '#1e2a3a'); break;
    case 'plant': sh(8, 18, 18, 12); P(10, 18, 12, 12, '#a0583a'); P(10, 18, 12, 2, '#c06a48'); circ(16, 12, 9, '#2e6a2a'); circ(11, 9, 5, '#3a8a34'); circ(21, 10, 5, '#3a8a34'); break;
    case 'floorlamp': sh(10, 24, 14, 6); P(14, 4, 3, 24, '#3a3a3a'); P(9, 26, 13, 3, '#2a2a2a'); P(8, 0, 15, 8, '#e8d8a0'); break;
    case 'shelf': sh(2, 6, 30, 26); P(1, 0, 30, 28, '#5a3a22'); for (let k = 0; k < 3; k++) { P(3, 3 + k * 8, 26, 7, '#2e1d10'); for (let b = 0; b < 6; b++) P(4 + b * 4, 4 + k * 8, 3, 6, ['#a83a2a', '#3a6a9a', '#e8c050', '#4a8a4a', '#8a4a8a', '#d8d0c0'][(b + k) % 6]); } break;
    case 'tree': {
      sh(-6, 18, 44, 16); P(13, 16, 6, 16, '#4a3020'); P(13, 16, 2, 16, '#5a3a28');
      circ(16, 6, 17, '#1e3e1a'); circ(9, 10, 11, '#2a5222'); circ(23, 8, 11, '#2a5222'); circ(16, 0, 11, '#36662c'); circ(12, -2, 5, '#4a7e3a'); break;
    }
    case 'bush': circ(16, 18, 13, 'rgba(0,0,0,.3)'); circ(16, 14, 13, '#264a20'); circ(10, 12, 8, '#346a2a'); circ(22, 11, 7, '#3e7a32'); P(9, 8, 2, 2, '#c84a6a'); P(21, 14, 2, 2, '#c84a6a'); break;
    case 'flowers': for (let k = 0; k < 5; k++) { const a = hash(o.x * 9 + k, o.y), b = hash(o.x, o.y * 9 + k); P(4 + a * 22, 8 + b * 18, 2, 5, '#3a7a2a'); P(3 + a * 22, 6 + b * 18, 4, 3, ['#e85a6a', '#f0d050', '#d8a0e8', '#ffffff', '#ff9a3a'][k]); } break;
    case 'mower': sh(4, 14, 26, 14); P(4, 12, 22, 12, '#c83a2a'); P(4, 12, 22, 3, '#e85a4a'); circ(8, 25, 4, '#1a1a1a'); circ(22, 25, 4, '#1a1a1a'); P(24, 0, 2, 14, '#5a5a5a'); P(20, 0, 10, 2, '#5a5a5a'); break;
    case 'clpost': sh(12, 26, 10, 4); P(14, -10, 4, 38, '#7a6a5a'); P(14, -10, 4, 2, '#9a8a7a'); break;
    case 'clothes': m.strokeStyle = '#d8d8d8'; m.lineWidth = 1; m.beginPath(); m.moveTo(x - 16, y - 6); m.lineTo(x + w + 16, y - 6); m.stroke(); for (let k = 0; k < 6; k++) { const cx = 6 + k * 26, c = ['#e8e4dc', '#c84a3a', '#3a6a9a', '#e8c050', '#8a4a8a', '#4a8a4a'][k]; P(cx, -6, 14, 16, c); P(cx, -6, 14, 2, shade(c, 25)); P(cx + 2, 10, 4, 4, c); P(cx + 8, 10, 4, 4, c); } break;
    case 'doghouse': sh(4, 10, w - 2, h - 6); P(4, 16, w - 8, h - 18, '#8a5a32'); m.fillStyle = '#6a2a1e'; m.beginPath(); m.moveTo(x, y + 18); m.lineTo(x + w / 2, y); m.lineTo(x + w, y + 18); m.fill(); P(w / 2 - 8, h - 22, 16, 18, '#1a1008'); circ(w / 2, h - 22, 8, '#1a1008'); P(10, h - 10, 10, 4, '#a0a8b0'); break;
    case 'dig': circ(16, 18, 9, '#2e1e12'); circ(16, 17, 6, '#1e140c'); P(24, 4, 2, 16, '#7a5a3a'); P(21, 18, 8, 6, '#8a8a8a'); break;
    case 'trash': sh(6, 8, 22, 24); P(6, 4, 20, 24, '#4a5a4a'); P(4, 2, 24, 5, '#5a6a5a'); P(10, 10, 2, 16, '#3a4a3a'); P(16, 10, 2, 16, '#3a4a3a'); P(22, 10, 2, 16, '#3a4a3a'); break;
    case 'bench': sh(2, 14, w - 2, 14); P(0, 6, w, 6, '#7a5a3a'); P(0, 14, w, 6, '#8a6a42'); P(4, 20, 3, 8, '#2a2a2a'); P(w - 7, 20, 3, 8, '#2a2a2a'); break;
    case 'porchlamp': case 'streetlamp': {
      const tall = o.t === 'streetlamp'; sh(10, 26, 14, 5); P(14, tall ? -26 : -6, 4, tall ? 56 : 36, '#2a2a30'); P(11, 26, 10, 4, '#1e1e24');
      P(9, tall ? -32 : -12, 14, 8, '#3a3a40'); P(11, tall ? -26 : -6, 10, 3, '#f8e8b0'); break;
    }
    case 'mailbox': sh(8, 22, 18, 8); P(14, 14, 4, 16, '#4a3a2a'); P(6, 4, 20, 12, '#2a5a8a'); P(6, 4, 20, 3, '#3a6a9a'); P(24, 6, 2, 6, '#c83a2a'); break;
    case 'drain': P(8, 4, 16, 10, '#1a1a1a'); for (let k = 0; k < 4; k++) P(10 + k * 4, 5, 2, 8, '#3a3a3a'); break;
    case 'car': {
      sh(4, 10, w - 2, h - 6); P(2, 4, w - 4, h - 10, '#3a4a5a'); P(2, 4, w - 4, 3, '#5a6a7a'); P(22, 8, w - 46, h - 18, '#1a2430'); P(24, 10, 18, 6, '#2a3a50');
      P(0, 10, 4, 10, '#e8e0a0'); P(w - 4, 10, 4, 10, '#a83a2a'); circ(18, h - 6, 6, '#111'); circ(w - 18, h - 6, 6, '#111'); circ(18, 2, 6, '#111'); circ(w - 18, 2, 6, '#111'); break;
    }
    case 'caravan': drawCaravanExt(m, x, y, w, h); break;
    case 'stairs': {
      P(0, 0, w, h, '#1a1612');
      for (let k = 0; k < 5; k++) { const c = o.down ? 70 - k * 12 : 30 + k * 12; P(2, 2 + k * 6, w - 4, 5, rgb(c + 40, c + 26, c + 10)); P(2, 2 + k * 6, w - 4, 1, rgb(c + 70, c + 56, c + 40)); }
      P(0, 0, 2, h, '#5a4030'); P(w - 2, 0, 2, h, '#5a4030'); break;
    }
    case 'desk': sh(3, 8, w - 2, 24); P(0, 4, w, 20, o.work ? '#6a5a44' : '#5a3a22'); P(0, 4, w, 4, o.work ? '#7e6c54' : '#704a2e'); P(4, 24, 4, 6, '#3a2414'); P(w - 8, 24, 4, 6, '#3a2414');
      if (o.work) { P(8, 6, 14, 4, '#8a8a90'); P(30, 7, 10, 3, '#a03a2a'); } else { P(8, 6, 16, 10, '#e8e4d8'); P(10, 8, 12, 1, '#8a8478'); P(10, 11, 10, 1, '#8a8478'); P(36, 5, 10, 8, '#2a2a30'); P(48, 6, 6, 6, '#c8a040'); } break;
    case 'toybox': sh(4, 12, 26, 18); P(3, 10, 26, 18, '#c84a3a'); P(3, 10, 26, 4, '#e86a5a'); P(8, 18, 6, 6, '#f0d040'); P(18, 17, 6, 7, '#4a8ad0'); P(12, 4, 8, 8, '#e8c8a0'); P(14, 6, 1, 1, '#000'); P(17, 6, 1, 1, '#000'); break;
    case 'crate': sh(3, 6, 28, 26); P(2, 3, 28, 26, '#7a5a34'); P(2, 3, 28, 3, '#9a7848'); P(2, 14, 28, 2, '#5a3e20'); P(2, 3, 2, 26, '#5a3e20'); P(28, 3, 2, 26, '#5a3e20'); P(5, 6, 22, 2, 'rgba(0,0,0,.15)'); break;
    case 'washer': sh(3, 6, 28, 26); P(2, 2, 28, 28, '#e4e4e8'); P(2, 2, 28, 6, '#cfcfd6'); P(5, 4, 6, 2, '#5a8ad0'); circ(16, 19, 8, '#9aa0aa'); circ(16, 19, 6, '#3a5a7a'); circ(14, 17, 2, '#8ab0d0'); break;
    case 'boiler': sh(4, 6, w - 4, h - 4); P(4, 2, w - 8, h - 6, '#6a6e72'); P(4, 2, w - 8, 6, '#8a8e92'); P(10, 14, w - 20, 10, '#3a3e42'); P(14, 18, 8, 3, '#e86a2a'); P(w - 14, 4, 6, h - 12, '#5a5e62');
      P(0, 10, 6, 4, '#7a5a3a'); P(w - 6, 26, 6, 4, '#7a5a3a'); break;
    case 'chains': P(8, 6, 2, 24, '#7a7a80'); P(22, 6, 2, 24, '#7a7a80'); for (let k = 0; k < 4; k++) { P(6, 8 + k * 6, 6, 3, '#8a8a90'); P(20, 8 + k * 6, 6, 3, '#8a8a90'); } P(4, 28, 24, 3, '#5a5a60'); break;
    // ---- karavan içi ----
    case 'vtoilet': P(9, 2, 14, 8, '#f0f0f0'); P(8, 10, 16, 16, '#e8e8e8'); P(11, 13, 10, 10, '#a8c8d8'); break;
    case 'vshower': P(0, 0, w, h, '#c8d8e0'); P(2, 2, w - 4, h - 4, 'rgba(160,200,230,.6)'); P(w / 2 - 3, 4, 6, 4, '#a0a8b0'); P(w / 2 - 2, h - 10, 4, 4, '#606870'); break;
    case 'vsink': if (o.kitchen) { P(0, 2, 32, 26, '#bcae96'); P(6, 8, 20, 14, '#8a8f96'); P(14, 4, 4, 6, '#d8dce4'); } else { P(4, 6, 24, 18, '#f0f0f0'); P(8, 10, 16, 10, '#b8d0e0'); } break;
    case 'vstove': P(0, 2, 32, 26, '#bcae96'); P(4, 6, 24, 18, '#3a3a40'); circ(10, 12, 4, '#1a1a1e'); circ(22, 18, 4, '#1a1a1e'); P(18, 8, 8, 6, '#c8c8c8'); break;
    case 'vfridge': P(2, 2, 28, 28, '#dfe4e8'); P(2, 2, 28, 2, '#ffffff'); P(24, 6, 2, 10, '#9aa0a8'); P(6, 8, 8, 6, '#e85a6a'); break;
    case 'speaker': P(8, 4, 16, 24, '#1a1a1e'); circ(16, 12, 4, '#3a3a40'); circ(16, 22, 5, '#3a3a40'); circ(16, 22, 2, '#111'); break;
    case 'console': {
      sh(2, 8, w - 2, 24); P(0, 4, w, 24, '#5a3a24'); P(0, 4, w, 4, '#6e4a2e');
      P(w / 2 - 22, 6, 44, 18, '#2a2a30'); P(w / 2 - 20, 8, 40, 12, '#1a2a3a'); P(w / 2 - 18, 22, 36, 4, '#3a3a40');
      for (let k = 0; k < 8; k++) P(w / 2 - 16 + k * 4, 23, 3, 2, '#7a7a80');
      P(10, 10, 14, 10, '#e8e0c8'); P(12, 12, 10, 1, '#3a3a3a'); P(12, 15, 8, 1, '#3a3a3a'); P(w - 22, 12, 10, 12, '#a83a2a'); break;
    }
    case 'extinguisher': sh(10, 22, 14, 8); P(11, 6, 10, 22, '#c8281e'); P(11, 6, 3, 22, '#e84a3a'); P(13, 2, 6, 5, '#2a2a2a'); P(18, 4, 6, 2, '#2a2a2a'); P(12, 14, 8, 5, '#f0e8d8'); break;
    case 'rack': {
      sh(2, 6, w - 2, 26); P(0, 0, w, 28, '#4a4a52'); P(0, 0, w, 3, '#6a6a72'); P(0, 13, w, 2, '#2a2a30');
      const ic = ['#7a4ac8', '#4ac8a0', '#e85a4a', '#c8a048', '#3a8ac8', '#2a2a2a']; for (let k = 0; k < 6; k++) { P(4 + k * 10, 4, 7, 8, ic[k]); P(4 + k * 10, 4, 7, 2, shade(ic[k], 40)); }
      P(6, 17, w - 12, 8, '#3a3a40'); break;
    }
    case 'mirror': P(4, 6, 24, 20, '#8a7a5a'); P(6, 8, 20, 16, '#a8c8d8'); P(8, 10, 4, 10, '#d8f0f8'); break;
    case 'vwindow': break; // dinamik (dışarısı akar)
    case 'vanexit': P(4, 6, 24, 26, '#5a4a3a'); P(6, 8, 20, 22, '#7a6248'); P(22, 18, 3, 3, '#d4b06a'); P(8, 10, 16, 8, '#2a3a50'); break;
  }
}
function drawCaravanExt(m, x, y, w, h) {
  const P = (a, b, c, d, col) => { m.fillStyle = col; m.fillRect(x + a, y + b, c, d); };
  const O = '#140b06', BODY = '#d6ccb2', BODYL = '#e8e0c8', BODYD = '#a89c80', TEAL = '#2f5b5a', TEALD = '#1f3e3d', RED = '#8a2a22';
  const roofT = 8, roofB = h - 46, sideB = h - 12, cab = w - 74, DX = 6 * R;
  // gölge
  P(6, roofT + 8, w - 2, h - roofT - 6, 'rgba(0,0,0,.42)');
  // tekerlekler (yan yüzün altından taşar)
  const WH = [64, 150, w - 54];
  const disc = (cx, cy, r, col, top) => { for (let dy = -r; dy <= r; dy++) { if (top && dy > 0) break; const hw = Math.round(Math.sqrt(r * r - dy * dy)); P(cx - hw, cy + dy, hw * 2, 1, col); } }; // piksel daire (top: yalnız üst yarı)
  // gövde dış çizgisi
  P(0, roofT - 2, w, sideB - roofT + 2, O);
  // güney yan yüzü: iki tonlu boya, şeritler, pencereler, kapaklar
  P(2, roofB, w - 4, sideB - roofB - 2, BODY); P(2, roofB, w - 4, 2, BODYL);
  P(2, roofB + 20, w - 4, 4, TEAL); P(2, roofB + 24, w - 4, 2, RED); P(2, sideB - 8, w - 4, 6, BODYD);
  for (const wx of WH) { disc(wx, sideB - 2, 16, O, 1); disc(wx, sideB - 2, 14, '#1a1a1a', 1); disc(wx, sideB, 12, O); disc(wx, sideB, 11, '#262626'); disc(wx, sideB, 6, '#6a6a6a'); disc(wx, sideB, 4, '#a8a8a8'); P(wx - 1, sideB - 1, 2, 2, '#3a3a3a'); P(wx - 16, sideB + 11, 32, 2, 'rgba(0,0,0,.4)'); } // çamurluk kemeri + lastik + jant
  for (const wx of [92, 204, 244]) { P(wx, roofB + 4, 32, 14, O); P(wx + 2, roofB + 6, 28, 10, '#c98a3a'); P(wx + 2, roofB + 6, 28, 2, '#e8b468'); P(wx + 2, roofB + 6, 5, 10, '#5a2420'); P(wx + 25, roofB + 6, 5, 10, '#5a2420'); P(wx + 2, roofB + 16, 28, 1, '#3a2010'); }
  for (const hx of [20, 172]) { P(hx, roofB + 5, 24, 13, BODYD); P(hx, roofB + 5, 24, 1, O); P(hx, roofB + 17, 24, 1, O); P(hx + 10, roofB + 10, 4, 3, '#5a5040'); } // bagaj kapakları
  for (let i = 8; i < w - 8; i += 31) P(i + ((i * 7) % 11), sideB - 7 - ((i >> 3) % 3), 3, 2, '#7a5a3a'); // pas lekeleri
  P(2, roofB + 4, 6, 14, '#b02a20'); P(3, roofB + 5, 4, 5, '#ff5a40'); // arka stop lambası
  // kabin yan yüzü: yan cam ve kapı
  P(cab + 8, roofB + 3, 30, 15, O); P(cab + 10, roofB + 5, 26, 11, '#3a5a6a'); P(cab + 11, roofB + 5, 9, 3, '#8ab0c0');
  P(cab + 5, roofB + 1, 2, sideB - roofB - 10, O); P(cab + 40, roofB + 1, 2, sideB - roofB - 10, O); P(cab + 30, roofB + 20, 7, 3, '#9aa0a0');
  P(w - 9, roofB + 6, 7, 9, '#f0e6a0'); P(w - 8, roofB + 7, 5, 6, '#fffbe0'); // far
  P(w - 12, sideB - 10, 10, 6, '#5a5a5a'); // tampon
  // tavan
  P(2, roofT, cab - 2, roofB - roofT, BODYL); P(2, roofT, cab - 2, 2, '#f6f0dc'); P(2, roofB - 4, w - 4, 2, BODYD); P(2, roofB - 2, w - 4, 2, O);
  for (let sx = 50; sx < cab - 10; sx += 50) P(sx, roofT + 2, 1, roofB - roofT - 5, '#cfc6ac'); // tavan saç birleşimleri
  P(4, roofT + 4, 3, roofB - roofT - 10, '#8a8270'); P(9, roofT + 4, 3, roofB - roofT - 10, '#8a8270'); for (let ly = roofT + 8; ly < roofB - 6; ly += 9) P(4, ly, 8, 2, '#8a8270'); // arka merdiven
  // klima ünitesi
  P(118, roofT + 14, 46, 40, O); P(120, roofT + 16, 42, 36, '#e4e2dc'); P(120, roofT + 16, 42, 3, '#ffffff'); for (let gy = roofT + 24; gy < roofT + 48; gy += 5) P(126, gy, 30, 2, '#9a9a96');
  // havalandırma kapakları
  for (const vx of [36, 214]) { P(vx, roofT + 22, 24, 24, O); P(vx + 2, roofT + 24, 20, 20, '#bcb6a4'); P(vx + 4, roofT + 26, 16, 16, '#5a6670'); P(vx + 5, roofT + 27, 6, 3, '#9ab0c0'); }
  // güneş paneli
  for (const sx of [250, 282]) { P(sx, roofT + 10, 28, 46, O); P(sx + 2, roofT + 12, 24, 42, '#22325a'); for (let gy = roofT + 22; gy < roofT + 54; gy += 10) P(sx + 2, gy, 24, 1, '#4a5a8a'); P(sx + 13, roofT + 12, 1, 42, '#4a5a8a'); P(sx + 3, roofT + 13, 6, 3, '#6a7ab0'); }
  // tavanda kir ve yaprak
  for (const [lx, ly] of [[70, 60], [180, 22], [236, 68], [96, 30]]) { P(lx, roofT + ly - 8, 4, 3, '#8a7a50'); P(lx + 2, roofT + ly - 7, 3, 2, '#6a5a30'); }
  // kabin: kaput ve ön cam (tepeden), aynalar
  P(cab, roofT + 2, w - cab - 2, roofB - roofT - 2, BODY); P(cab, roofT + 2, 2, roofB - roofT - 2, BODYD);
  P(cab + 4, roofT + 6, 22, roofB - roofT - 10, O); P(cab + 5, roofT + 7, 20, roofB - roofT - 12, '#2a4050'); P(cab + 7, roofT + 9, 5, roofB - roofT - 22, '#6a90a8'); // ön cam
  P(cab + 30, roofT + 6, w - cab - 36, roofB - roofT - 10, '#c8bea4'); P(cab + 30, roofT + 6, w - cab - 36, 2, BODYL); P(w - 10, roofT + 10, 4, roofB - roofT - 18, '#9a9a96'); // kaput, ızgara
  P(cab + 10, roofT - 6, 8, 6, O); P(cab + 11, roofT - 5, 6, 4, '#4a4a4a'); // ayna
  P(2, roofT + 2, 2, roofB - roofT - 4, TEALD); // arka kenar şeridi
  // kuzey kenarda giriş kapısı: kapı üst kasası, lamba, katlı tente, basamak
  P(DX - 40, roofT - 3, 112, 7, O); for (let i = DX - 38; i < DX + 70; i += 8) { P(i, roofT - 2, 4, 5, TEAL); P(i + 4, roofT - 2, 4, 5, '#e8e0c8'); } // sarılı tente
  P(DX, roofT + 4, 32, 16, O); P(DX + 2, roofT + 6, 28, 13, TEALD); P(DX + 4, roofT + 8, 10, 8, '#c98a3a'); P(DX + 4, roofT + 8, 10, 2, '#e8b468'); P(DX + 24, roofT + 11, 3, 4, '#c8c8c8'); // kapı (tavan kenarına gömülü)
  P(DX + 13, roofT - 6, 6, 4, '#ffe08a'); P(DX + 14, roofT - 5, 4, 2, '#fffbe0'); // kapı lambası
  P(DX - 2, -6, 36, 8, O); P(DX, -5, 32, 6, '#7a7a7a'); for (let i = DX + 2; i < DX + 30; i += 4) P(i, -4, 2, 4, '#4a4a4a'); // basamak (ızgara)
}
OT.door.dyn = 1; OT.porchlamp.dyn = 0; OT.tvwall.dyn = 0; OT.vwindow.dyn = 1; OT.switch.dyn = 0;

/* ---------- dinamik eşyalar (her karede) ---------- */
function drawDynamic(g, s, now) {
  for (let i = 0; i < s.O.length; i++) {
    const o = s.O[i];
    if (o.t === 'door') {
      const open = doorOpen(s, i), x = o.x, y = o.y, locked = o.lock && doorLocked(s, i);
      const col = o.front ? '#7a2420' : locked ? '#4a2c18' : '#5a341a', hi = shade(col, 30), lo = shade(col, -22);
      const leaf = (hx, hy, ang, len) => { g.save(); g.translate(hx, hy); g.rotate(ang); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0.03, -0.02, len, 0.14); g.fillStyle = lo; g.fillRect(0, -0.07, len, 0.13); g.fillStyle = hi; g.fillRect(0, -0.07, len, 0.04); g.fillStyle = '#d4b06a'; g.fillRect(len - 0.16, -0.05, 0.06, 0.06); g.restore(); };
      if (o.v) { // dikey duvardaki kapı
        g.fillStyle = '#140b06'; g.fillRect(x + 0.22, y, 0.56, 1);
        if (open) { g.fillStyle = '#2a1e16'; g.fillRect(x + 0.28, y + 0.06, 0.44, 0.88); leaf(x + 0.5, y + 0.08, 0.95, 0.82); }
        else { g.fillStyle = col; g.fillRect(x + 0.32, y + 0.04, 0.36, 0.92); g.fillStyle = hi; g.fillRect(x + 0.32, y + 0.04, 0.08, 0.92); g.fillStyle = lo; g.fillRect(x + 0.38, y + 0.14, 0.24, 0.3); g.fillRect(x + 0.38, y + 0.54, 0.24, 0.32); g.fillStyle = '#d4b06a'; g.fillRect(x + 0.44, y + 0.47, 0.12, 0.08);
          if (locked) { g.fillStyle = '#c8a040'; g.fillRect(x + 0.4, y + 0.6, 0.2, 0.15); } }
      } else {
        g.fillStyle = '#140b06'; g.fillRect(x, y, 1, 1);
        if (open) { g.fillStyle = '#241a12'; g.fillRect(x + 0.07, y + 0.06, 0.86, 0.94); g.fillStyle = 'rgba(255,220,170,.05)'; g.fillRect(x + 0.07, y + 0.8, 0.86, 0.2); leaf(x + 0.1, y + 0.94, -0.95, 0.84); }
        else {
          g.fillStyle = col; g.fillRect(x + 0.09, y + 0.09, 0.82, 0.82); g.fillStyle = hi; g.fillRect(x + 0.09, y + 0.09, 0.82, 0.06);
          g.fillStyle = lo; g.fillRect(x + 0.18, y + 0.2, 0.26, 0.3); g.fillRect(x + 0.56, y + 0.2, 0.26, 0.3); g.fillRect(x + 0.18, y + 0.58, 0.26, 0.32); g.fillRect(x + 0.56, y + 0.58, 0.26, 0.32);
          g.fillStyle = shade(col, 10); g.fillRect(x + 0.18, y + 0.2, 0.26, 0.03); g.fillRect(x + 0.56, y + 0.2, 0.26, 0.03); g.fillRect(x + 0.18, y + 0.58, 0.26, 0.03); g.fillRect(x + 0.56, y + 0.58, 0.26, 0.03);
          g.fillStyle = '#d4b06a'; g.fillRect(x + 0.76, y + 0.52, 0.09, 0.09); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 0.08, y + 0.96, 0.84, 0.04);
          if (locked) { g.fillStyle = '#c8a040'; g.fillRect(x + 0.4, y + 0.42, 0.2, 0.16); g.strokeStyle = '#c8a040'; g.lineWidth = 0.04; g.beginPath(); g.arc(x + 0.5, y + 0.42, 0.07, Math.PI, 0); g.stroke(); }
        }
      }
    } else if (o.t === 'switch' && G) {
      const on = G.power && G.lights[o.room]; g.fillStyle = on ? '#ffe680' : '#555'; g.fillRect(o.x + 0.44, o.y + 0.66, 0.12, 0.12);
    } else if (o.t === 'fusebox' && G) {
      g.fillStyle = G.power ? '#4cff6a' : '#ff3a3a'; g.fillRect(o.x + 0.62, o.y + 0.5, 0.1, 0.1);
    } else if (o.t === 'vwindow') drawVanWindow(g, s, o, now);
  }
}
// TV: akan yol ve çevre
function drawTV(g, o, now) {
  const x = o.x + 0.1, y = o.y + 0.08, w = o.w - 0.2, h = 0.8;
  g.fillStyle = '#0a0a0c'; g.fillRect(x - 0.05, y - 0.05, w + 0.1, h + 0.1);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const moving = G && (G.phase === 'lobby' || G.phase === 'travel'), spd = G && G.phase === 'travel' ? 3 : 1, t = moving ? now / 1000 * spd : 0;
  const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#0a1024'); sky.addColorStop(1, '#2a2440'); g.fillStyle = sky; g.fillRect(x, y, w, h);
  g.fillStyle = '#e8e8f0'; g.beginPath(); g.arc(x + w * 0.8, y + 0.15, 0.07, 0, 7); g.fill();
  // tepeler (paralaks)
  g.fillStyle = '#141a2a'; for (let k = 0; k < 6; k++) { const px = x + ((k * 0.9 - t * 0.15) % 5.4 + 5.4) % 5.4 - 0.6; g.beginPath(); g.ellipse(px, y + 0.42, 0.6, 0.2, 0, Math.PI, 0); g.fill(); }
  g.fillStyle = '#0e1a14'; for (let k = 0; k < 9; k++) { const px = x + ((k * 0.55 - t * 0.6) % 4.95 + 4.95) % 4.95 - 0.4; g.beginPath(); g.moveTo(px, y + 0.5); g.lineTo(px + 0.12, y + 0.25); g.lineTo(px + 0.24, y + 0.5); g.fill(); }
  // yol (perspektif)
  g.fillStyle = '#1a1a1e'; g.beginPath(); g.moveTo(x + w / 2 - 0.05, y + 0.48); g.lineTo(x + w / 2 + 0.05, y + 0.48); g.lineTo(x + w / 2 + 1.1, y + h); g.lineTo(x + w / 2 - 1.1, y + h); g.fill();
  g.fillStyle = '#d8c050'; for (let k = 0; k < 4; k++) { const f = ((k / 4 + t * 0.8) % 1), yy = y + 0.48 + f * f * 0.32; g.fillRect(x + w / 2 - 0.01 - f * 0.02, yy, 0.02 + f * 0.04, 0.02 + f * 0.05); }
  if (G && G.phase === 'case') { g.fillStyle = 'rgba(255,40,40,.85)'; g.font = 'bold 0.14px monospace'; g.textAlign = 'left'; g.fillText('● PARK', x + 0.06, y + 0.16); }
  g.fillStyle = 'rgba(255,255,255,.04)'; for (let k = 0; k < 8; k++) g.fillRect(x, y + k * 0.1 + (now / 200 % 0.1), w, 0.02);
  g.restore();
  g.fillStyle = '#1a1a1e'; g.fillRect(x + w / 2 - 0.1, y + h + 0.02, 0.2, 0.06);
}
// karavan pencereleri: yolda manzara akar, parkta ev görünür
function drawVanWindow(g, s, o, now) {
  const vert = o.x === 0 || o.x === s.w - 1;
  const x = o.x + (vert ? 0.3 : 0.1), y = o.y + (vert ? 0.1 : 0.3), w = vert ? 0.4 : 0.8, h = vert ? 0.8 : 0.4;
  g.fillStyle = '#4a4f48'; g.fillRect(x - 0.06, y - 0.06, w + 0.12, h + 0.12);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const moving = G && (G.phase === 'lobby' || G.phase === 'travel'), spd = G && G.phase === 'travel' ? 4 : 1.4;
  g.fillStyle = '#0c1220'; g.fillRect(x, y, w, h);
  if (moving) {
    const t = now / 1000 * spd, dirS = o.x === 0 ? 1 : -1; // sol ve sağ pencerede ters yönde akar
    for (let k = 0; k < 5; k++) { const f = ((k / 5 + t * 0.9) % 1); const yy = vert ? y + (dirS > 0 ? f : 1 - f) * h : y + h * 0.5; const xx = vert ? x + w * 0.5 : x + f * w; g.fillStyle = k % 2 ? '#1e3a1a' : '#142a12'; g.beginPath(); g.arc(xx, yy, 0.14, 0, 7); g.fill(); }
    if (Math.floor(now / 1000 * spd * 1.3) % 3 === 0) { g.fillStyle = 'rgba(255,220,140,.25)'; g.fillRect(x, y, w, h); }
  } else {
    g.fillStyle = '#1a2a1a'; g.fillRect(x, y + h * 0.6, w, h * 0.4); g.fillStyle = '#2a2026'; g.fillRect(x + w * 0.2, y + h * 0.15, w * 0.6, h * 0.5); g.fillStyle = '#f0d890'; g.fillRect(x + w * 0.35, y + h * 0.3, w * 0.1, h * 0.12);
  }
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + w * 0.1, y + h * 0.1, w * 0.15, h * 0.8);
  g.restore();
  g.fillStyle = '#5a2420'; if (vert) { g.fillRect(x - 0.08, y - 0.04, w + 0.16, 0.12); g.fillRect(x - 0.08, y + h - 0.08, w + 0.16, 0.12); } else { g.fillRect(x - 0.04, y - 0.08, 0.12, h + 0.16); g.fillRect(x + w - 0.08, y - 0.08, 0.12, h + 0.16); }
}

/* ---------- karakterler ---------- */
const faceOf = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) >= Math.abs(s) * 0.9 ? (c < 0 ? 1 : 2) : (s < 0 ? 3 : 0); };
function emoIcon(g, e, x, y, s = 0.5) { g.font = `${s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, x, y); }
function shadowAt(g, x, y, rx) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y + 0.04, rx, rx * 0.38, 0, 0, 7); g.fill(); }
// yumuşatılmış konum + yürüme fazı
const RP = new Map();
function rpos(e, key, dt, smooth) {
  let r = RP.get(key);
  if (!r || Math.hypot(r.x - e.x, r.y - e.y) > 3 || r.sc !== e.scene) { r = { x: e.x, y: e.y, dir: e.dir, ph: 0, spd: 0, still: 0, sc: e.scene }; RP.set(key, r); }
  const ox = r.x, oy = r.y;
  if (smooth) { const k = Math.min(1, dt * 14); r.x += (e.x - r.x) * k; r.y += (e.y - r.y) * k; r.dir = lerpAng(r.dir, e.dir, k); }
  else { r.x = e.x; r.y = e.y; r.dir = e.dir; }
  const moved = Math.hypot(r.x - ox, r.y - oy), v = dt > 0 ? moved / dt : 0;
  r.spd += (v - r.spd) * Math.min(1, dt * 10);
  if (moved < 0.002) { r.still += dt; if (r.still > 0.12) r.spd *= 0.5; } else r.still = 0;
  // döngü uzunluğu: yürüme 1.5 karo, koşu 2.6 karo; arada yumuşak geçiş
  const run = r.spd > 3.3, cyc = run ? 2.6 : 1.5;
  // ayak yere basma anları: döngünün 1/4 ve 3/4'ü (adım sesi bunu dinler)
  const ph2 = r.ph + moved / cyc;
  r.foot = (r.foot || 0) + Math.floor(ph2 * 2 + 0.5) - Math.floor(r.ph * 2 + 0.5);
  r.ph = ph2 % 1;
  r.run = run; r.mov = r.spd > 0.25;
  return r;
}
function animFrame(rp) { if (!rp.mov) return 0; return (rp.run ? 20 : 10) + Math.floor(rp.ph * 8) % 8; }
function emoLook(p, look) {
  const em = p.emote && EMO[p.emote.k]; if (!em || !em.face) return look;
  if (!p._el || p._el.k !== p.emote.k || p._el.base !== look) p._el = { k: p.emote.k, base: look, look: { ...look, es: em.face[0], ms: em.face[1] } };
  return p._el.look;
}
// eğilmiş karakter: gövdenin üst kısmı alçalır, dizler bükülür
function drawCrouch(g, look, face, x, y, rp, alpha, held) {
  const step = rp.mov && Math.sin(rp.ph * Math.PI * 4) > 0 ? 1 : 0, k = rp.mov ? Math.sin(rp.ph * Math.PI * 4) * 0.015 : 0;
  g.drawImage(crouchSpr(look, face, step, held), x - 0.5, y - 1.25 + k, 1, 1.5);
}
// elde tutulan mumun alevi / UV fenerin camı hafifçe parlar
function heldGlow(g, k, face, x, y, now, up, id) {
  const s = face === 2 ? 1 : face === 1 ? -1 : 0;
  if (k === 'mum') {
    const fl = 0.85 + 0.15 * Math.sin(now / 90 + id * 3) * Math.sin(now / 37), cx = x + (face === 0 ? 0.16 : s * 0.19), cy = y - 1.25 + (21 - up) / 32;
    g.fillStyle = `rgba(255,190,90,${0.13 * fl})`; g.beginPath(); g.arc(cx, cy, 0.55 * fl, 0, 7); g.fill();
    g.fillStyle = `rgba(255,220,140,${0.12 * fl})`; g.beginPath(); g.arc(cx, cy, 0.25, 0, 7); g.fill();
  } else {
    const cx = x + (face === 0 ? 0.03 : s * 0.47), cy = y - 1.25 + (30 - up) / 32, a = 0.16 + 0.03 * Math.sin(now / 120);
    g.fillStyle = `rgba(190,120,255,${a})`; g.beginPath(); g.arc(cx, cy, 0.18, 0, 7); g.fill();
  }
}
function drawPlayer(g, p, rp, now) {
  const x = rp.x, y = rp.y, look = emoLook(p, p.look || DEFAULT_LOOKS[0]);
  if (p.dead) { g.globalAlpha *= 0.45; }
  if (p.down) {
    shadowAt(g, x, y, 0.55);
    g.save(); g.translate(x, y - 0.12); g.rotate(-Math.PI / 2); g.drawImage(charSpr({ ...look, es: 'sleepy', ms: 'sad' }, 0, 0), -0.75, -0.5, 1, 1.5); g.restore();
    g.strokeStyle = '#c9a36a'; g.lineWidth = 0.06; g.beginPath(); for (const ox of [-0.25, 0.05, 0.35]) { g.moveTo(x + ox, y - 0.45); g.lineTo(x + ox + 0.08, y + 0.18); } g.stroke();
    const pulse = 0.55 + 0.08 * Math.sin(now / 150); g.strokeStyle = p.col; g.lineWidth = 0.04; g.beginPath(); g.ellipse(x, y - 0.1, pulse * 1.2, pulse * 0.6, 0, 0, 7); g.stroke();
    emoIcon(g, '🪢', x, y - 0.85 + Math.sin(now / 300) * 0.05, 0.45);
    return;
  }
  const em = p.emote && EMO[p.emote.k] ? p.emote.k : null;
  let face = faceOf(rp.dir), frame = animFrame(rp), hop = rp.run && rp.mov ? Math.abs(Math.sin(rp.ph * Math.PI * 2)) * 0.07 : 0, sx = 0;
  if (em === 'dance') { face = [0, 2, 3, 1][Math.floor(now / 250) % 4]; hop = Math.abs(Math.sin(now / 125)) * 0.18; frame = Math.floor(now / 250) % 2 ? 1 : 2; }
  else if (em === 'laugh') hop = Math.abs(Math.sin(now / 90)) * 0.08;
  else if (em === 'angry' || em === 'scared') sx = Math.sin(now / 30) * 0.05;
  shadowAt(g, x, y, 0.3);
  // eldeki eşya karakterin çizimine dahil (ifade yaparken elde görünmez); kullanınca kısa süre kalkar (sadece kendinde)
  const held = p.hand && ITEM_PIX[p.hand] && !em ? p.hand : null, up = held && p.id === myId && typeof useRaiseT !== 'undefined' && now - useRaiseT < 320 ? 3 : 0;
  if (p.cr && !em) { drawCrouch(g, look, face, x, y, rp, 1, held); }
  else {
    const sp = held ? holdSpr(look, face, frame, held, up) : charSpr(look, face, frame);
    if (em === 'sit') { g.drawImage(sp, 0, 0, 32, 36, x - 0.5, y - 1.0, 1, 1.125); g.fillStyle = look.pants || '#3d5a8a'; g.fillRect(x - 0.25, y + 0.1, 0.5, 0.1); }
    else {
      // koşarken hafif öne eğilme
      if (rp.run && rp.mov && (face === 1 || face === 2)) { g.save(); g.translate(x, y); g.rotate((face === 2 ? 1 : -1) * (0.08 + (p.id === myId && stamina < 0.3 ? 0.06 * (1 - stamina / 0.3) : 0))); g.drawImage(sp, -0.5 + sx, -1.25 - hop, 1, 1.5); g.restore(); }
      else g.drawImage(sp, x - 0.5 + sx, y - 1.25 - hop, 1, 1.5);
    }
  }
  if (rp.run && rp.mov && Math.floor(now / 90) % 2) { g.fillStyle = 'rgba(200,190,170,.35)'; g.fillRect(x - Math.cos(rp.dir) * 0.35 - 0.05, y - Math.sin(rp.dir) * 0.2, 0.1, 0.1); }
  // kafa lambası (saklanınca söner; pil bitince oyun zayıf ışık vermeye devam eder, cam da yanık kalır)
  if (!p.dead) drawHeadlamp(g, x + sx, y, face, !!(p.cr && !em), p.hid < 0 ? (p.id === myId ? lampLevel(now) : 1) : 0, em === 'sit' ? 0.25 : (p.cr && !em) ? 0 : -hop);
  // eldeki eşya
  if ((held === 'mum' || held === 'uv') && face !== 3 && !p.dead) heldGlow(g, held, face, x + sx, p.cr && !em ? y + CROUCH_DROP / 32 : y - hop, now, up, p.id);
  if (em === 'wave' || em === 'come') {
    const side = face === 1 ? -1 : 1;
    g.save(); g.translate(x + side * 0.38, y - 0.85); g.rotate(em === 'wave' ? Math.sin(now / 120) * 0.5 : side * 1.2);
    g.fillStyle = '#2a1b12'; g.fillRect(-0.1, -0.45, 0.2, 0.45); g.fillStyle = look.skin || '#f3c391'; g.fillRect(-0.06, -0.41, 0.12, 0.38); g.restore();
  }
  if (em === 'cry') { g.fillStyle = '#7fc4ff'; const k = (now / 40) % 6 / 16; g.fillRect(x - 0.18, y - 0.9 + k, 0.06, 0.12); g.fillRect(x + 0.12, y - 0.9 + ((k + 0.18) % 0.37), 0.06, 0.12); }
  if (em) {
    const E = EMO[em], bob = Math.sin(now / 300) * 0.06;
    if (em === 'love' || em === 'hug') { for (let i = 0; i < 3; i++) { const ph = (now / 1400 + i / 3) % 1; g.globalAlpha = Math.sin(ph * Math.PI); emoIcon(g, '❤️', x + Math.sin(ph * 6 + i * 2) * 0.3, y - 1.55 - ph * 0.8, 0.35); } g.globalAlpha = 1; }
    else if (em === 'dance') emoIcon(g, '🎵', x + Math.sin(now / 300) * 0.35, y - 1.65 + bob, 0.45);
    else if (em !== 'sit') emoIcon(g, E.e, x, y - 1.65 + bob, 0.5);
  }
}
// kayıp kişi
/* ---------- kurtarılan mağdurlar: karavandaki L bankta oturur / yatar ---------- */
// yerler kurtarılma sırasına göre: üst bank (oturur), yan bank (yatar), yan bankın ucu (oturur)
const VAN_SLOTS = [{ t: 'sit', x: 13.7, y: 1.62, f: 0 }, { t: 'lie', x: 14.33, y: 2.15 }, { t: 'sit', x: 14.35, y: 5.75, f: 1 }];
const VB_PAL = [['#5b6b4a', '#3e4a33', '#8a9a6a', '#c9b98a'], ['#7a3a34', '#55241f', '#a85a48', '#d8b88a'], ['#4a5a7a', '#2f3a55', '#6a7ea8', '#c8c0a0']];
// kareli battaniye deseni (çağıran kırpma yolunu kurar)
function vbPlaid(g, x0, y0, w, h, i) {
  const [b, d, l] = VB_PAL[i % 3];
  g.fillStyle = b; g.fillRect(x0, y0, w, h);
  g.fillStyle = d; for (let x = x0 + 0.06; x < x0 + w; x += 0.16) g.fillRect(x, y0, 0.05, h);
  g.globalAlpha *= 0.55; for (let y = y0 + 0.06; y < y0 + h; y += 0.12) g.fillRect(x0, y, w, 0.04); g.globalAlpha /= 0.55;
  g.fillStyle = l; g.fillRect(x0, y0, w, 0.03);
}
// omuzlara atılmış battaniye: yaka açık, kollardan sarkar, alt kenarı saçaklı
function vbShoulder(g, x, y, i, w, h) {
  g.save(); g.beginPath();
  g.moveTo(x - 0.1, y); g.quadraticCurveTo(x - w * 0.55, y + 0.02, x - w * 0.62, y + 0.16); g.lineTo(x - w * 0.66, y + h);
  g.lineTo(x + w * 0.66, y + h); g.lineTo(x + w * 0.62, y + 0.16); g.quadraticCurveTo(x + w * 0.55, y + 0.02, x + 0.1, y);
  g.quadraticCurveTo(x, y + 0.07, x - 0.1, y); g.closePath(); g.clip();
  vbPlaid(g, x - w, y - 0.05, w * 2, h + 0.1, i);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - w * 0.66, y + 0.12, 0.07, h); g.fillRect(x + w * 0.66 - 0.07, y + 0.12, 0.07, h); g.fillRect(x - 0.02, y + 0.06, 0.04, h);
  g.restore();
  g.fillStyle = VB_PAL[i % 3][3]; for (let k = 0; k < 9; k++) g.fillRect(x - w * 0.62 + k * (w * 1.24 / 8) - 0.012, y + h, 0.024, 0.06);
}
function drawSavedVictim(g, ps, S, i, now) {
  if (S.t === 'sit') {
    const br = Math.sin(now / 800 + i * 2) * 0.01;
    shadowAt(g, S.x, S.y + 0.05, 0.3);
    g.drawImage(charSpr({ ...ps.look, es: 'tired', ms: 'flat' }, S.f, 0), 0, 0, 32, 36, S.x - 0.5, S.y - 1.0 + br, 1, 1.125);
    g.fillStyle = '#2a2a2a';
    if (S.f === 1) g.fillRect(S.x - 0.47, S.y + 0.06, 0.09, 0.2); else { g.fillRect(S.x - 0.16, S.y + 0.1, 0.1, 0.14); g.fillRect(S.x + 0.06, S.y + 0.1, 0.1, 0.14); }
    vbShoulder(g, S.x, S.y - 0.36 + br, i, 0.62, 0.4);
    return;
  }
  // yatan: baş yastıkta, battaniye çeneye kadar çekili, göğüs hafifçe inip kalkar
  const br = Math.sin(now / 1100 + i) * 0.012, x = S.x, y = S.y;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y + 0.8, 0.3, 0.85, 0, 0, 7); g.fill();
  g.fillStyle = '#d8d0c0'; g.fillRect(x - 0.36, y - 0.12, 0.72, 0.42); g.fillStyle = '#b8b0a0'; g.fillRect(x - 0.36, y + 0.27, 0.72, 0.03); // yastık
  g.save(); g.translate(x, y + 0.12); g.rotate(-0.08);
  g.drawImage(charSpr({ ...ps.look, es: 'sleepy', ms: 'flat' }, 0, 0), 0, 0, 32, 24, -0.45, -0.42, 0.9, 0.675); g.restore();
  const by = y + 0.36, bw = 0.62, bh = 1.26 + br;
  g.save(); g.beginPath();
  g.moveTo(x - bw / 2, by + 0.05); g.quadraticCurveTo(x - 0.12, by - 0.04, x, by); g.quadraticCurveTo(x + 0.12, by - 0.04, x + bw / 2, by + 0.05);
  g.lineTo(x + bw / 2 + 0.02, by + bh); g.quadraticCurveTo(x, by + bh + 0.06, x - bw / 2 - 0.02, by + bh); g.closePath(); g.clip();
  vbPlaid(g, x - 0.5, by - 0.06, 1, bh + 0.15, i);
  g.fillStyle = VB_PAL[i % 3][2]; g.fillRect(x - 0.5, by - 0.06, 1, 0.1); // katlanmış üst kenar
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + bw / 2 - 0.07, by, 0.07, bh + 0.1); g.fillRect(x - bw / 2, by + 0.04, bw, 0.03); g.fillRect(x - bw / 2, by + 0.55, bw, 0.03);
  g.restore();
  g.fillStyle = VB_PAL[i % 3][3]; for (let k = 0; k < 6; k++) g.fillRect(x - bw / 2 + 0.04 + k * (bw - 0.08) / 5 - 0.012, by + bh + 0.02, 0.024, 0.06);
}
function drawPerson(g, ps, rp, now) {
  const x = rp.x, y = rp.y;
  if (!ps.alive) {
    g.fillStyle = 'rgba(90,0,0,.7)'; g.beginPath(); g.ellipse(x + 0.1, y + 0.05, 0.7, 0.32, 0.2, 0, 7); g.fill();
    g.save(); g.translate(x, y - 0.1); g.rotate(Math.PI / 2); g.drawImage(charSpr({ ...ps.look, es: 'sleepy', ms: 'flat' }, 0, 0), -0.75, -0.5, 1, 1.5); g.restore();
    if (ps.st === 'found') emoIcon(g, '✝️', x, y - 0.8, 0.3);
    return;
  }
  shadowAt(g, x, y, 0.3);
  if (ps.st === 'lost') {
    const sp = charSpr({ ...ps.look, es: 'round', ms: 'o' }, 0, 0);
    g.drawImage(sp, 0, 0, 32, 36, x - 0.5, y - 1.0, 1, 1.125);
    g.strokeStyle = '#c9a36a'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.32, y - 0.45); g.lineTo(x + 0.32, y - 0.38); g.moveTo(x - 0.32, y - 0.3); g.lineTo(x + 0.32, y - 0.24); g.stroke();
    if (Math.sin(now / 400) > 0.2) emoIcon(g, '😰', x, y - 1.3, 0.32);
  } else {
    g.drawImage(charSpr(ps.look, faceOf(rp.dir), animFrame(rp)), x - 0.5, y - 1.25, 1, 1.5);
  }
}
// şüpheli
const SUS_SC = { pence: 1.25, dehliz: 1.3, acgozlu: 1.3 };
function drawSuspect(g, type, rp, now, hunt) {
  const S = SUSPECTS[type], sc = SUS_SC[type] || 1.15, face = faceOf(rp.dir), x = rp.x, y = rp.y;
  if (S.walls) { // ruhlar: yarı saydam, süzülür
    const bob = Math.sin(now / 300) * 0.08;
    g.globalAlpha *= type === 'karanlik' ? 0.85 : 0.55 + 0.25 * Math.sin(now / 90) * (Math.random() < 0.1 ? 1 : 0.3);
    if (type !== 'karanlik') shadowAt(g, x, y, 0.25);
    else { g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.ellipse(x, y, 0.7, 0.3, 0, 0, 7); g.fill(); }
    g.drawImage(charSpr(S.look, face, 0), 0, 0, 32, 40, x - 0.5 * sc, y - 1.25 * sc - 0.15 + bob, sc, 1.25 * sc);
    if (type === 'gelin' && face !== 3) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 0.42 * sc, y - 1.42 * sc + bob, 0.84 * sc, 0.5 * sc); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x - 0.48 * sc, y - 1.0 * sc + bob, 0.96 * sc, 0.9 * sc); }
    if (type === 'karanlik') { for (let i = 0; i < 5; i++) { const a = now / 400 + i * 1.3; g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + Math.cos(a) * 0.45, y - 0.7 + Math.sin(a * 1.3) * 0.5, 0.18, 0, 7); g.fill(); } }
    if (type === 'gurultucu') { const a = now / 200; emoIcon(g, '🍽️', x + Math.cos(a) * 0.6, y - 1.2 + Math.sin(a) * 0.2, 0.25); }
    return;
  }
  shadowAt(g, x, y, 0.4);
  const sp = charSpr(S.look, face, animFrame(rp));
  const tool = () => {
    const side = face === 1 ? -1 : face === 2 ? 1 : (face === 0 ? 1 : -1), hx = x + side * 0.42 * sc, hy = y - 0.62 * sc;
    g.save(); g.translate(hx, hy); g.rotate(face === 1 ? Math.PI * 0.85 : face === 2 ? Math.PI * 0.15 : Math.PI / 2 + side * 0.3);
    if (type === 'kasap' || type === 'acgozlu') { g.fillStyle = '#2a1b12'; g.fillRect(-0.04, -0.05, 0.14, 0.1); g.fillStyle = '#c8ccd4'; g.fillRect(0.1, -0.12, 0.3, 0.2); g.fillStyle = '#8a1010'; g.fillRect(0.28, -0.12, 0.12, 0.2); }
    else if (type === 'takipci') { g.fillStyle = '#2a1b12'; g.fillRect(-0.04, -0.04, 0.14, 0.08); g.fillStyle = '#d8dce4'; g.fillRect(0.1, -0.035, 0.34, 0.07); }
    else if (type === 'kuklaci') { g.strokeStyle = '#d8d0c0'; g.lineWidth = 0.02; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(0.3, -0.3 + k * 0.15 + Math.sin(now / 200 + k) * 0.05); g.stroke(); } g.fillStyle = '#8a5a3a'; g.fillRect(0.25, -0.35, 0.06, 0.4); }
    else { g.fillStyle = '#e8e0d0'; for (let k = 0; k < 3; k++) g.fillRect(0.05, -0.1 + k * 0.08, 0.22, 0.03); }
    g.restore();
  };
  if (face === 3) tool();
  if (type === 'dehliz') { g.save(); g.translate(x, y); g.scale(1.15, 0.82); g.drawImage(sp, -0.5 * sc, -1.25 * sc, sc, 1.5 * sc); g.restore(); }
  else g.drawImage(sp, x - 0.5 * sc, y - 1.25 * sc, sc, 1.5 * sc);
  if (type === 'takipci' && face !== 3) { g.fillStyle = '#f4f4f0'; g.fillRect(x - 0.3, y - 1.55, 0.6, 0.45); g.fillStyle = '#111'; g.fillRect(x - 0.18, y - 1.4, 0.1, 0.06); g.fillRect(x + 0.08, y - 1.4, 0.1, 0.06); g.fillRect(x - 0.1, y - 1.22, 0.2, 0.03); }
  if (type === 'pence' && face !== 3) { g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(x - 0.35, y - 1.6); g.lineTo(x - 0.25, y - 1.95); g.lineTo(x - 0.1, y - 1.6); g.moveTo(x + 0.1, y - 1.6); g.lineTo(x + 0.25, y - 1.95); g.lineTo(x + 0.35, y - 1.6); g.fill(); }
  if (type === 'acgozlu' && face !== 3) { g.fillStyle = '#6a4a3a'; g.fillRect(x - 0.1, y - 1.38, 0.2, 0.16); }
  if (face !== 3) tool();
}
function suspectEyes(g, type, rp, a) {
  const sc = SUS_SC[type] || 1.15, face = faceOf(rp.dir); if (face === 3) return;
  const ghost = SUSPECTS[type].walls, top = rp.y - 1.25 * sc - (ghost ? 0.15 : 0) + (type === 'dehliz' ? 0.35 : 0), ey = top + (16 / 48) * 1.5 * sc, L = rp.x - 0.5 * sc;
  const xs = face === 0 ? [11.5, 19.5] : face === 1 ? [10] : [22];
  const col = type === 'karanlik' ? '255,255,255' : ghost ? '200,230,255' : SUSPECTS[type].cls === 'm' ? '255,200,40' : '255,30,30';
  g.save(); g.shadowColor = `rgb(${col})`; g.shadowBlur = 12 * dpr; g.fillStyle = `rgba(${col},${a})`;
  g.beginPath(); for (const ex of xs) g.arc(L + (ex / 32) * sc, ey, 0.05, 0, 7); g.fill(); g.restore();
}
// yere konan eşyalar ve ipucu süsleri
function drawPlaced(g, it, now) {
  const x = it.x, y = it.y;
  if (it.k === 'tuz') { g.fillStyle = 'rgba(240,240,240,.85)'; for (let i = -4; i <= 4; i++) g.fillRect(x + i * 0.1 - 0.03, y + Math.sin(i * 2.3) * 0.04, 0.07, 0.07); return; }
  if (it.k === 'muhur') { g.strokeStyle = 'rgba(200,170,255,.8)'; g.lineWidth = 0.04; g.beginPath(); g.arc(x, y, 0.4, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + now / 3000; g.lineTo(x + Math.cos(a) * 0.38, y + Math.sin(a) * 0.38); } g.closePath(); g.stroke(); return; }
  if (it.k === 'mum') { g.fillStyle = `rgba(255,200,100,${0.12 + 0.04 * Math.sin(now / 80)})`; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  if (it.k === 'ktel') { g.strokeStyle = 'rgba(200,200,200,.35)'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(x - 0.45, y); g.lineTo(x + 0.45, y); g.stroke(); return; }
  if (it.k === 'tel') { g.strokeStyle = 'rgba(220,60,60,.7)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(x - 0.45, y); g.lineTo(x + 0.45, y); g.stroke(); }
  if (it.k === 'alarm' && it.t < 8) emoIcon(g, '🔊', x + 0.3, y - 0.45 + Math.sin(now / 60) * 0.05, 0.3);
  emoIcon(g, ITEMS[it.k].e, x, y - 0.1, 0.38);
}
function drawDecor(g, d) {
  if (d.k === 'doll') { emoIcon(g, '🪆', d.x, d.y, 0.35); g.strokeStyle = 'rgba(220,210,190,.5)'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(d.x, d.y - 0.2); g.lineTo(d.x + 0.3, d.y - 0.6); g.stroke(); }
  else if (d.k === 'scratch') { g.strokeStyle = 'rgba(30,20,14,.7)'; g.lineWidth = 0.035; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(d.x - 0.2 + k * 0.1, d.y - 0.2); g.lineTo(d.x + k * 0.1, d.y + 0.2); g.stroke(); } }
  else if (d.k === 'food') { g.fillStyle = 'rgba(140,40,30,.8)'; g.fillRect(d.x - 0.12, d.y - 0.05, 0.24, 0.1); g.fillStyle = '#e8e0d0'; g.fillRect(d.x + 0.05, d.y - 0.1, 0.18, 0.04); }
  else if (d.k === 'broken') { g.fillStyle = 'rgba(230,230,230,.7)'; for (let k = 0; k < 4; k++) g.fillRect(d.x + Math.cos(d.a + k) * 0.2, d.y + Math.sin(d.a + k * 2) * 0.1, 0.08, 0.05); }
}
/* ---------- ışık ---------- */
// ortam ışığı: yanan oda, sokak lambası, ay ışığı
function ambientAt(s, x, y) {
  if (s.van) return 1;
  if (!G) return 0;
  if (isIndoor(s, x, y)) { const ri = roomAt(s, x, y); return ri >= 0 && G.power && G.lights[ri] && !G.flick ? 0.9 : 0.03; }
  let a = 0.22;
  for (const o of s.O) {
    if (o.t !== 'streetlamp' && o.t !== 'porchlamp') continue;
    if (o.t === 'porchlamp' && !G.power) continue;
    const d = Math.hypot(o.x + 0.5 - x, o.y + 0.3 - y), r = o.t === 'streetlamp' ? 4.2 : 2.8;
    if (d < r) a = Math.max(a, 0.95 * (1 - d / r) + 0.22);
  }
  return Math.min(1, a);
}
// ---- fener ve görüş: yumuşak kenarlı sıcak koni, duvar gölgeleri, mesafeyle sönme ----
// Katman sayısı Grafik ayarına bağlı (mobil performansı); ışınlar bir kez atılır, katmanlar paylaşır.
// Görünürlük (flashCone) çizilen ışıkla birebir aynı hesaplanır.
const IS_TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
const FL = { outer: 0.82, inner: 0.27, core: 0.035, range: 8.5, off: 0.22, glow: IS_TOUCH ? 2.0 : 1.5, hidR: 2.0 };
const flLayers = () => { // [yarı açı, ağırlık]; toplam çekirdek karartma her ayarda aynı kalır
  const n = SET.gfx === 0 ? 4 : SET.gfx === 1 ? 7 : 12, wgt = 1 - Math.pow(FL.core, 1 / n), out = [];
  for (let i = 0; i < n; i++) out.push([FL.outer - (FL.outer - FL.inner) * (n === 1 ? 0 : i / (n - 1)), wgt]);
  return out;
};
const flDist = t => t < 0.12 ? 0.55 + 0.45 * t / 0.12 : t < 0.45 ? 1 - 0.15 * (t - 0.12) / 0.33 : t < 0.8 ? 0.85 - 0.5 * (t - 0.45) / 0.35 : Math.max(0, 0.35 * (1 - t) / 0.2);
function flashCone(o, p, hidden) {
  const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < 0.05) return 1;
  const sc = o.sc || 1, gr = hidden ? FL.hidR : FL.glow;
  const glow = d < gr ? Math.min(1, (hidden ? 0.5 : 0.62) * (1 - d / gr) * 1.6) : 0;
  if (hidden) return glow;
  const t = d / (FL.range * sc); if (t >= 1) return glow;
  const da = Math.abs(angDiff(Math.atan2(dy, dx), o.dir)); let keep = 1;
  for (const [half, wgt] of flLayers()) if (da <= half) keep *= 1 - wgt;
  return Math.min(1, Math.max(glow, (1 - keep) * flDist(t) * 1.25));
}
function flRing(s, ox, oy, r, n) { const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = castRay(s, ox, oy, a, r); pts.push(ox + Math.cos(a) * d, oy + Math.sin(a) * d); } return pts; }
function flFan(s, ox, oy, dir, maxD) { // en geniş açıda bir kez ışın at: [{a, x, y}]
  const n = SET.gfx === 0 ? 40 : SET.gfx === 1 ? 56 : 72, out = [];
  for (let i = 0; i <= n; i++) { const da = -FL.outer + (2 * FL.outer * i) / n, a = dir + da, d = castRay(s, ox, oy, a, maxD); out.push({ da, x: ox + Math.cos(a) * d, y: oy + Math.sin(a) * d }); }
  return out;
}
function flFill(g, ox, oy, rays, half) {
  g.beginPath(); g.moveTo(ox, oy);
  for (const r of rays) if (Math.abs(r.da) <= half + 1e-6) g.lineTo(r.x, r.y);
  g.closePath(); g.fill();
}
// ölmekte olan pil (pil %25'in altında, sadece kendi fenerin, sadece evde):
// arada düzensiz hafif dalgalanma + birkaç saniyede bir rastgele arıza: kekeme / kararıp sönme / sönüp geri dönme
const BLINK = { next: 0, k: null, snd: [], dead: false };
function lampNoise(x) { // yumuşak değer gürültüsü (0..1)
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  return h(i) * (1 - u) + h(i + 1) * u;
}
function lampFault(now) { // anahtar noktalar [zaman, parlaklık]; aynı zamandaki iki nokta ani geçiştir
  const R = Math.random, k = [[now, 1]], snd = [], dead = bat <= 0, low = bat < 0.1;
  let t = now; const at = (dt, v) => { t += dt; k.push([t, v]); }, hold = (dt, v) => { at(0, v); at(dt, v); };
  const pick = R(), pDie = dead ? 0.45 : low ? 0.3 : 0.1;
  if (pick < pDie) { // sönüp geri dönme: kısa çırpınma, tam karanlık, 1–2 başarısız deneme, yanar
    at(30, 0.15); at(30, 0.8); hold(0, 0); snd.push([t, 0.5]); hold(600 + R() * 600, 0);
    for (let i = 0, n = 1 + (R() * 2 | 0); i < n; i++) { hold(40 + R() * 40, 0.3 + R() * 0.3); hold(120 + R() * 200, 0); }
    hold(50, 0.7); at(80, 1);
  } else if (pick < pDie + 0.3) { // kararıp sönme
    at(400 + R() * 250, 0.4 + R() * 0.1); hold(0, 0); snd.push([t, 0.45]); hold(200 + R() * 200, 0);
    hold(40, 0.7); hold(60, 0.1); at(0, 0.9); at(90, 1);
  } else { // kekeme: gevşek kontak
    for (let i = 0, n = 3 + (R() * 4 | 0); i < n; i++) {
      const deep = R() < 0.4, v = deep ? 0.02 + R() * 0.1 : 0.3 + R() * 0.4;
      if (deep) snd.push([t, 0.25]);
      hold(20 + R() * 70, v); hold(25 + R() * 110, 0.85 + R() * 0.15);
    }
    at(0, 1);
  }
  const gap = dead ? 0.6 + R() * 1.2 : low ? 1 + R() * 2 : 3 + R() * 3;
  BLINK.k = k; BLINK.snd = snd; BLINK.next = t + gap * 1000;
}
function lampLevel(now) { // 1 = tam ışık, 0 = sönük
  const me = G && G.players[myId];
  if (typeof bat === 'undefined' || bat >= 0.25 || !me || me.scene !== 'house') { BLINK.dead = false; return 1; }
  if (bat <= 0 && !BLINK.dead) { // pil bitti: son bir çırpınma, sonra fener tamamen söner
    BLINK.dead = true; const R = Math.random; let t = now; const k = [[t, 1]], hold = (dt, v) => { k.push([t, v]); t += dt; k.push([t, v]); };
    hold(60, 0.3); hold(90, 0.8); hold(120, 0.05); hold(50, 0.5); hold(160 + R() * 80, 0); hold(40, 0.25); k.push([t, 0]); k.push([t + 1e9, 0]);
    BLINK.k = k; BLINK.snd = [[now + 150, 0.5], [now + 420, 0.35]]; BLINK.next = Infinity;
  } else if (bat > 0 && BLINK.dead) { BLINK.dead = false; BLINK.next = 0; }
  if (now >= BLINK.next) lampFault(now);
  while (BLINK.snd.length && now >= BLINK.snd[0][0]) { const [, gn] = BLINK.snd.shift(); if (typeof sPlay === 'function') sPlay(['it_cizirti'], gn, null, 0.9 + Math.random() * 0.2); }
  let v = 1; const k = BLINK.k;
  if (k && now < k[k.length - 1][0]) for (let i = k.length - 2; i >= 0; i--) if (now >= k[i][0]) { const [t0, a] = k[i], [t1, b] = k[i + 1]; v = t1 > t0 ? a + (b - a) * (now - t0) / (t1 - t0) : b; break; }
  if (BLINK.dead) return v;
  const amp = 0.04 + Math.max(0, 0.25 - bat) * 0.45; // arada hafif, düzensiz dalgalanma
  return v * (1 - amp * lampNoise(now / 85));
}
function flFlicker(L, now) {
  if (!L.isMe) return 1;
  return lampLevel(now);
}
function drawFlash(g, s, L, now) { // karanlık katmanına (destination-out) feneri çizer
  const fl = flFlicker(L, now), a0 = (L.isMe ? 1 : 0.8) * fl, ag = L.isMe ? Math.max(fl, 0.3) : a0, gr0 = L.hid ? FL.hidR : FL.glow;
  const rp = flRing(s, L.x, L.y, gr0, SET.gfx === 0 ? 32 : 48);
  const gg = g.createRadialGradient(L.x, L.y, 0, L.x, L.y, gr0);
  gg.addColorStop(0, `rgba(0,0,0,${(L.hid ? 0.5 : 0.62) * ag})`); gg.addColorStop(0.5, `rgba(0,0,0,${(L.hid ? 0.3 : 0.34) * ag})`); // fener sönse de gözler etrafı az görür gg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gg; g.beginPath(); g.moveTo(rp[0], rp[1]); for (let i = 2; i < rp.length; i += 2) g.lineTo(rp[i], rp[i + 1]); g.closePath(); g.fill();
  if (L.hid) return;
  const ox = L.x + Math.cos(L.dir) * FL.off, oy = L.y + Math.sin(L.dir) * FL.off, Rr = FL.range * L.sc * (0.55 + 0.45 * fl), rays = flFan(s, ox, oy, L.dir, Rr); // gölge ışınları ayaktan (duvar dibinde kaybolmasın)
  const [ax, ay] = lampPos(L.x, L.y, faceOf(L.dir), !!(L.p && L.p.cr)); // çizim kafa lambasından
  for (const [half, wgt] of flLayers()) {
    const A = wgt * a0, gc = g.createRadialGradient(ax, ay, 0, ax, ay, Rr);
    gc.addColorStop(0, `rgba(0,0,0,${A * 0.55})`); gc.addColorStop(0.12, `rgba(0,0,0,${A})`); gc.addColorStop(0.45, `rgba(0,0,0,${A * 0.85})`); gc.addColorStop(0.8, `rgba(0,0,0,${A * 0.35})`); gc.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gc; flFill(g, ax, ay, rays, half);
  }
  L.rays = rays; L.ox = ax; L.oy = ay; L.fl = fl; // sıcak renk için tekrar kullanılır
}
function flashTint(g, L) { // fener ışığına hafif sıcak renk (karanlık katmanından sonra, sahneye)
  if (L.hid || !L.rays) return;
  const w = 1 - (L.fl ?? 1), Rr = FL.range * L.sc * (0.55 + 0.45 * (L.fl ?? 1)), gc = g.createRadialGradient(L.ox, L.oy, 0, L.ox, L.oy, Rr); // zayıf akımda ışık turuncuya kayar
  gc.addColorStop(0, `rgba(255,${214 - 50 * w | 0},${150 - 70 * w | 0},${0.16 + 0.1 * w})`); gc.addColorStop(0.5, `rgba(255,${200 - 50 * w | 0},${130 - 60 * w | 0},${0.08 + 0.06 * w})`); gc.addColorStop(1, 'rgba(255,190,120,0)');
  g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = gc; flFill(g, L.ox, L.oy, L.rays, 0.5); g.restore();
}
// ---- kafa lambası: ışık karakterin alnındaki lambadan çıkar ----
// Karakter görseli 32×48 (dünyada 1×1.5, y-1.25'ten başlar); alın satırı ≈ 11. piksel.
function lampPos(x, y, face, cr) {
  const row = 11, ly = cr ? y - 1.25 + (row + CROUCH_DROP) / 32 : y - 1.25 + row / 32;
  const lean = cr ? 2 / 32 : 0, lx = face === 1 ? x - 0.29 - lean : face === 2 ? x + 0.29 + lean : x;
  return [lx, ly];
}
function drawHeadlamp(g, x, y, face, cr, on, dy) { // karakterin üstüne kayış + lamba (dy: zıplama/oturma kayması)
  const [lx, ly0] = lampPos(x, y, face, cr), ly = ly0 + dy, u = 1 / 32, P = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a, b, c, d); };
  const strap = '#1e1e22', body = '#3a3d44', lens = on >= 0.6 ? '#fff6c8' : on > 0.2 ? '#c9a45e' : '#6a6a5a', rim = '#9aa0a8';
  if (face === 3) { P(x - 9 * u, ly - u, 18 * u, 2 * u, strap); P(x - 2 * u, ly - 2 * u, 4 * u, 4 * u, body); return; } // arkadan: kayış + pil kutusu
  if (face === 0) { // önden: alnın ortasında lamba
    P(x - 10 * u, ly - u, 20 * u, 2 * u, strap);
    P(lx - 3.5 * u, ly - 3 * u, 7 * u, 5 * u, '#111'); P(lx - 2.5 * u, ly - 2 * u, 5 * u, 3 * u, body);
    P(lx - 1.5 * u, ly - 1.5 * u, 3 * u, 2 * u, rim); P(lx - u, ly - u, 2 * u, u, lens);
    return;
  }
  const s = face === 1 ? -1 : 1; // yandan: kayış başın yanından, lamba alnın önünde
  P(x - 6 * u, ly - u, 12 * u, 2 * u, strap);
  P(lx - (s > 0 ? 1 : 3) * u, ly - 3 * u, 4 * u, 5 * u, '#111'); P(lx - (s > 0 ? 0 : 2) * u, ly - 2 * u, 2 * u, 3 * u, body);
  P(lx + (s > 0 ? 2 : -3) * u, ly - 2 * u, u, 3 * u, lens);
}
function lampGlow(g, L, now) { // sahne üstüne (karanlıktan sonra) lambanın parlaması
  if (L.hid || !L.p) return;
  const face = faceOf(L.dir); if (face === 3) return; // arkası dönükken lamba görünmez
  const [lx, ly] = lampPos(L.x, L.y, face, !!L.p.cr), f = flFlicker(L, now), r = 0.32;
  const gr = g.createRadialGradient(lx, ly, 0, lx, ly, r); gr.addColorStop(0, `rgba(255,240,190,${0.75 * f})`); gr.addColorStop(0.35, `rgba(255,220,150,${0.3 * f})`); gr.addColorStop(1, 'rgba(255,210,140,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(lx - r, ly - r, r * 2, r * 2); g.restore();
}
function lightPoly(s, ox, oy, dir, hidden, sc = 1) { // UV feneri için koninin dış hattı
  if (hidden) return flRing(s, ox, oy, FL.hidR * sc, 48);
  const o2x = ox + Math.cos(dir) * FL.off, o2y = oy + Math.sin(dir) * FL.off, pts = [o2x, o2y];
  for (const r of flFan(s, o2x, o2y, dir, FL.range * sc)) if (Math.abs(r.da) <= 0.62) pts.push(r.x, r.y);
  return pts;
}
