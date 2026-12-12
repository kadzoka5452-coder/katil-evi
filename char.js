'use strict';
/* Yeşiltepe karakter çizici (sprites.js'ten kopya) */
const OUTC = '#2a1b12';
// küçük sprite tuvalleri CPU'da açılır: piksel okuma (gölge, kenar, renk) GPU'dan ~25 kat hızlı, çizimi de yavaşlatmaz.
// büyük tuvaller (harita zemini vb.) GPU'da kalır.
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (w * h <= 65536) c.getContext('2d', { willReadFrequently: true }); return c; }
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function shade(h, amt) { const [r, g, b] = hexRGB(h); const f = v => Math.max(0, Math.min(255, v + amt)); return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
function crisp(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] >= 110 ? 255 : 0;
  g.putImageData(d, 0, 0); return c;
}
function outline(c, col = OUTC) {
  const w = c.width, h = c.height, g = c.getContext('2d'), d = g.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a);
  const [r, gg, b] = hexRGB(col);
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (a[i + 3]) continue;
    if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) { o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255; }
  }
  g.putImageData(new ImageData(o, w, h), 0, 0); return c;
}
function mk(w, h, fn, ol = OUTC) {
  const c = cnv(w, h), g = c.getContext('2d', { willReadFrequently: true });
  fn(g); crisp(c); if (ol) outline(c, ol); if (w === 16 && h === 16) { c._fn = fn; c._ol = ol; } return c;
}
function mirror(c) { const m = cnv(c.width, c.height), g = m.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return m; }
// ---- Karakter ----
// look: { g:'m'|'f', skin, hs:'short'|'long'|'bun'|'pony'|'spiky'|'bald', hair, shirt, pants, dress, hat:'straw'|'cap'|'helmet'|'beanie'|'bow'|null, hatCol, beard, apron }
const PCACHE = {};
const PLOOK = {};
function playerLook(color) { return PLOOK[color] || (PLOOK[color] = { shirt: color, hair: '#5a3418', hat: 'straw' }); }
// görünüm anahtarı: JSON'a çevirmek pahalı, aynı nesne için 0,4 sn'de bir yenilenir (karakter düzenleyici yerinde değiştirse de yakalanır)
const LOOK_KEY = new WeakMap();
function lookKey(look) { const now = performance.now(), c = LOOK_KEY.get(look); if (c && now - c[1] < 400) return c[0]; const k = JSON.stringify(look); LOOK_KEY.set(look, [k, now]); return k; }
// Kare kodları: 0/1/2 eski Yeşiltepe adımları · 10–17 yürüme döngüsü (8 kare) · 20–27 koşu döngüsü (8 kare)
function frameInfo(frame) {
  if (frame >= 10 && frame < 30) {
    const run = frame >= 20, i = frame % 10, s = Math.sin(i / 8 * Math.PI * 2);
    if (!run) return { ph: s, lu: s > 0.35 ? 1 : 0, ru: s < -0.35 ? 1 : 0, sw: Math.round(s * 1.6), run: false };
    return { ph: s * 1.7, lu: s > 0.15 ? 2 : s > -0.15 ? 1 : 0, ru: s < -0.15 ? 2 : s < 0.15 ? 1 : 0, sw: Math.round(s * 3), run: true };
  }
  return { ph: frame === 1 ? 1 : frame === 2 ? -1 : 0, lu: frame === 1 ? 1 : 0, ru: frame === 2 ? 1 : 0, sw: frame === 1 ? 1 : frame === 2 ? -1 : 0, run: false };
}
function charSpr(look, dir, frame) {
  const key = (look && typeof look === 'object' ? lookKey(look) : JSON.stringify(look)) + dir + frame; if (PCACHE[key]) return PCACHE[key];
  if (dir === 2) return PCACHE[key] = mirror(charSpr(look, 1, frame));
  const FR = frameInfo(frame);
  // 32×48 yüksek çözünürlüklü karakter (oyunda 16×24 alana çizilir)
  const c = cnv(32, 48), g = c.getContext('2d'), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const skin = look.skin || '#f3c391', skinD = shade(skin, -28), skinDD = shade(skin, -55);
  const hair = look.hair || '#5a3418', hairD = shade(hair, -38), hairL = shade(hair, 32);
  const sh = look.shirt || '#3498db', shD = shade(sh, -32), shDD = shade(sh, -58), shL = shade(sh, 28);
  const pants = look.pants || '#3d5a8a', pantsD = shade(pants, -30), pantsL = shade(pants, 22);
  const boot = look.armB, shoeC = boot || '#ecebf0', shoeD = boot ? shade(boot, -40) : '#a9a8b4', shoeK = boot ? shade(boot, 30) : '#3a3a48';
  const hsx = look.hs || (look.long ? 'long' : look.bun ? 'bun' : 'short'), HS_BASE = { buzz: 'bald', twin: 'short', emo: 'short', undercut: 'short', dread: 'long', hime: 'long', topknot: 'short', curtain: 'side', shag: 'wavy', sidepony: 'short' }, hs = HS_BASE[hsx] || hsx;
  const side = dir === 1, back = dir === 3, front = dir === 0;
  const skirt = look.dress ? (look.pants || sh) : null, fem = look.g === 'f';
  const scarf = look.hat === 'scarf', capped = !!(look.hat || look.armH);
  const eye = look.eye || '#2a1a14';
  const LONG = ['long', 'wavy', 'pony', 'braid', 'pig', 'bob'].includes(hs);

  // ---------- arka saç (gövdenin arkasında) ----------
  if (!scarf) {
    if (hs === 'long' || hs === 'wavy') {
      if (back) { r(7, 12, 18, 18, hair); r(7, 28, 18, 2, hairD); for (let x = 8; x < 25; x += 3) r(x, 18, 1, 10, hairD); if (hs === 'wavy') for (let y = 14; y < 30; y += 4) { r(6, y, 1, 2, hair); r(25, y + 2, 1, 2, hair); } }
      else if (side) { r(15, 10, 9, 18, hair); r(22, 12, 2, 16, hairD); if (hs === 'wavy') for (let y = 14; y < 28; y += 4) r(24, y, 1, 2, hair); }
      else { r(6, 12, 4, 17, hair); r(22, 12, 4, 17, hair); r(6, 26, 4, 2, hairD); r(22, 26, 4, 2, hairD); if (hs === 'wavy') for (let y = 14; y < 28; y += 4) { r(5, y, 1, 2, hair); r(26, y + 2, 1, 2, hair); } }
    }
    if (hs === 'bob') { if (back) r(7, 10, 18, 12, hair); else if (side) r(14, 9, 10, 13, hair); else { r(6, 11, 4, 11, hair); r(22, 11, 4, 11, hair); } }
    if (hs === 'pony') { if (back) { r(14, 12, 4, 14, hair); r(15, 12, 1, 12, hairL); r(14, 11, 4, 2, '#e84393'); } else if (side) { r(22, 10, 4, 14, hair); r(23, 12, 1, 10, hairL); r(21, 9, 3, 2, '#e84393'); } }
    if (hs === 'braid') { const bx = back ? 14 : side ? 21 : 21, by = back ? 12 : 16; for (let y = by; y < by + 16; y += 3) { r(bx, y, 4, 3, hair); r(bx, y, 2, 1, hairL); r(bx + 3, y + 2, 1, 1, hairD); } r(bx, by + 16, 4, 2, '#e84393'); }
    if (hs === 'pig') { const tail = x => { for (let y = 13; y < 27; y += 2) { r(x, y, 3, 2, hair); r(x, y, 1, 1, hairL); } r(x, 12, 3, 2, '#e84393'); }; if (back) { tail(4); tail(25); } else if (side) tail(22); else { tail(3); tail(26); } }
    if (hs === 'afro') { if (back) r(4, 1, 24, 22, hair); else r(4, 1, 24, 16, hair); r(6, 3, 6, 2, hairL); }
  }

  // ---------- bacaklar ve ayakkabılar ----------
  const shoe = (x, y, w, toeLeft) => { r(x, y, w, 3, shoeC); r(x, y + 2, w, 1, shoeD); if (!boot) { r(x + 1, y, w - 3, 1, shoeK); r(toeLeft ? x : x + w - 2, y + 1, 2, 1, '#ffffff'); } else r(x, y, w, 1, shoeK); };
  if (side) {
    const ph = FR.ph, fx = 13 - Math.round(ph * 3), bx = 15 + Math.round(ph * 3), lift = FR.run ? 1 : 0;
    if (!skirt) { r(bx, 36, 5, 8, pantsD); r(fx, 36, 5, 8, pants); r(fx + 4, 37, 1, 6, pantsD); r(fx + 1, 39, 1, 4, pantsL); }
    else { r(bx + 1, 39, 3, 5, skinD); r(fx + 1, 39, 3, 5, skin); }
    shoe(bx - 1, 43 - (ph < -0.5 ? lift : 0), 6, true); shoe(fx - 1, 43 - (ph > 0.5 ? lift : 0), 6, true);
  } else {
    const lu = FR.lu, ru = FR.ru;
    if (!skirt) {
      r(10, 35, 5, 9 - lu, pants); r(17, 35, 5, 9 - ru, pants); r(14, 35, 4, 3, pants);
      r(10, 35, 1, 9 - lu, pantsL); r(21, 35, 1, 9 - ru, pantsD); r(13, 38, 1, 5 - lu, pantsD); r(18, 39, 1, 4 - ru, pantsD); r(15, 37, 2, 1, pantsD);
      r(10, 41 - lu, 5, 1, pantsD); r(17, 41 - ru, 5, 1, pantsD);
    } else { r(11, 39, 3, 5 - lu, skin); r(18, 39, 3, 5 - ru, skin); r(13, 39, 1, 5 - lu, skinD); r(20, 39, 1, 5 - ru, skinD); }
    if (back) { r(9, 43 - lu, 6, 3, shoeC); r(9, 45 - lu, 6, 1, shoeD); r(17, 43 - ru, 6, 3, shoeC); r(17, 45 - ru, 6, 1, shoeD); }
    else { shoe(9, 43 - lu, 6, true); shoe(17, 43 - ru, 6, false); }
  }

  // ---------- gövde (kapüşonlu) ----------
  const arm = (x, y, col, colD, hand) => { r(x, y, 3, 10, col); r(x, y, 1, 10, colD === shDD ? shD : shL); r(x, y + 9, 3, 1, colD); r(x, y + 10, 3, 2, hand); r(x, y + 11, 3, 1, skinD); };
  if (side) {
    r(11, 23, 10, 12, sh); r(18, 23, 3, 12, shD); r(11, 33, 10, 2, shD);
    r(17, 21, 5, 4, shD); r(18, 22, 3, 2, shDD); // kapüşon
    r(11, 24, 1, 9, shL); r(12, 25, 1, 5, '#d8d8de'); r(12, 30, 1, 1, '#9a9aa4');
    if (skirt) { r(10, 33, 12, 7, skirt); r(10, 39, 12, 1, shade(skirt, -40)); r(14, 34, 1, 5, shade(skirt, -25)); }
  } else {
    r(9, 23, 14, 12, sh); r(20, 23, 3, 12, shD); r(9, 33, 14, 2, shD); r(10, 24, 1, 9, shL);
    if (back) { r(10, 21, 12, 6, shD); r(11, 22, 10, 4, sh); r(11, 25, 10, 1, shD); r(15, 27, 2, 6, shD); }
    else {
      r(10, 21, 12, 3, shD); r(11, 22, 10, 1, sh); r(14, 22, 4, 2, skinD); // yaka ve boyun
      r(14, 24, 4, 9, shDD); r(14, 24, 1, 9, shD); // iç tişört / fermuar açıklığı
      r(12, 24, 1, 6, '#d8d8de'); r(19, 24, 1, 6, '#d8d8de'); r(12, 30, 1, 1, '#9a9aa4'); r(19, 30, 1, 1, '#9a9aa4');
      r(10, 30, 3, 1, shDD); r(19, 30, 3, 1, shDD);
    }
    if (skirt) { r(8, 33, 16, 7, skirt); r(8, 39, 16, 1, shade(skirt, -40)); for (const x of [11, 15, 19]) r(x, 34, 1, 5, shade(skirt, -25)); r(8, 33, 16, 1, shade(skirt, 25)); }
  }
  if (look.apron && !back) { const a = look.apron, aD = shade(a, -30); if (side) { r(10, 25, 4, 11, a); r(10, 35, 4, 1, aD); } else { r(11, 25, 10, 11, a); r(11, 35, 10, 1, aD); r(12, 23, 1, 2, a); r(19, 23, 1, 2, a); r(13, 29, 6, 3, aD); r(14, 29, 4, 2, a); } }
  if (look.armC) {
    const a = look.armC, aD = shade(a, -42), aL = shade(a, 45);
    if (side) { r(11, 24, 10, 9, a); r(11, 24, 10, 1, aL); r(18, 25, 3, 8, aD); r(14, 22, 7, 4, a); r(15, 22, 4, 1, aL); }
    else { r(9, 24, 14, 9, a); r(10, 25, 5, 1, aL); r(20, 25, 2, 8, aD); if (!back) { r(15, 25, 2, 7, aD); r(11, 28, 3, 1, aD); r(18, 28, 3, 1, aD); } r(6, 22, 5, 4, a); r(21, 22, 5, 4, a); r(6, 22, 5, 1, aL); r(21, 22, 5, 1, aL); r(9, 32, 14, 2, '#5a3a1a'); r(15, 32, 2, 2, '#e8bf62'); }
  }
  const sw = FR.sw;
  if (look.noArm) { } else if (side && FR.run) { const ax = 14 - sw * 2, fw = sw > 0 ? -1 : 1; r(ax, 24, 4, 6, shD); r(ax, 24, 1, 6, sh); r(ax + fw * 3, 28, 4, 3, shD); r(ax + fw * 3, 28, 4, 1, sh); r(ax + fw * 3 + (fw < 0 ? -1 : 3), 28, 2, 3, skin); }
  else if (side) { const ax = 14 - sw * 2; r(ax, 24, 4, 10, shD); r(ax, 24, 1, 10, sh); r(ax, 33, 4, 1, shDD); r(ax, 34, 4, 2, skin); r(ax, 35, 4, 1, skinD); }
  else { arm(6, 24 + sw, sh, shD, skin); arm(23, 24 - sw, shD, shDD, skin); }
  // ---------- üst kıyafet tipleri ----------
  const top = look.top || 'hoodie', t2 = look.top2 || '#f6f0e2';
  if (top !== 'hoodie' && !back) {
    if (top === 'tshirt') { if (!side) { r(12, 24, 1, 6, sh); r(19, 24, 1, 6, sh); r(12, 30, 1, 1, sh); r(19, 30, 1, 1, sh); r(14, 22, 4, 2, skin); r(14, 24, 4, 9, sh); r(15, 24, 2, 2, shD); } else r(12, 25, 1, 6, sh); }
    if (top === 'stripes') { for (let y = 25; y < 34; y += 3) side ? r(11, y, 10, 1, t2) : r(9, y, 14, 1, t2); if (!side) { r(12, 24, 1, 6, sh); r(19, 24, 1, 6, sh); } }
    if (top === 'jacket') { if (!side) { r(13, 23, 6, 11, t2); r(13, 23, 1, 11, shDD); r(18, 23, 1, 11, shDD); r(15, 26, 2, 1, shade(t2, -30)); r(15, 29, 2, 1, shade(t2, -30)); r(10, 21, 3, 3, shD); r(19, 21, 3, 3, shD); } else { r(11, 23, 3, 11, t2); r(14, 23, 1, 11, shDD); } }
    if (top === 'sweater') { const kn = shade(sh, -18); for (let y = 25; y < 34; y += 2) for (let x = side ? 12 : 10; x < (side ? 21 : 23); x += 2) r(x + (y % 4 ? 1 : 0), y, 1, 1, kn); if (!side) { r(12, 24, 1, 6, sh); r(19, 24, 1, 6, sh); r(11, 21, 10, 3, shade(sh, 25)); r(14, 22, 4, 2, skin); } }
    if (top === 'overalls') { const p = pants, pD = shade(pants, -30); if (!side) { r(11, 23, 2, 6, p); r(19, 23, 2, 6, p); r(12, 27, 8, 8, p); r(12, 27, 8, 1, shade(p, 20)); r(14, 29, 4, 3, pD); r(12, 27, 1, 1, '#e8c86a'); r(19, 27, 1, 1, '#e8c86a'); } else { r(14, 23, 2, 5, p); r(11, 27, 10, 8, p); r(11, 27, 10, 1, shade(p, 20)); } }
    if (top === 'vest') { if (!side) { r(9, 24, 4, 10, t2); r(19, 24, 4, 10, t2); r(12, 24, 1, 10, shade(t2, -35)); r(19, 24, 1, 10, shade(t2, -35)); } else r(15, 24, 6, 10, t2); }
  }
  if (top === 'tshirt' && !look.noArm) { if (side) { const ax = 14 - sw * 2; r(ax, 29, 4, 5, skin); r(ax, 29, 1, 5, skinD); } else { r(6, 29 + sw, 3, 5, skin); r(23, 29 - sw, 3, 5, skin); r(6, 29 + sw, 1, 5, skinD); r(25, 29 - sw, 1, 5, skinD); } }

  // ---------- kafa ----------
  if (side) {
    r(8, 9, 13, 13, skin); r(9, 22, 10, 1, skin); r(7, 16, 1, 2, skin); r(9, 21, 9, 2, skinD); r(18, 10, 3, 12, skinD);
    r(16, 15, 2, 3, skinD); r(17, 16, 1, 1, skinDD); // kulak
  } else {
    r(9, 9, 14, 13, skin); r(10, 22, 12, 1, skin); r(11, 23, 10, 0, skin);
    r(9, 19, 1, 3, skinD); r(22, 19, 1, 3, skinD); r(10, 22, 12, 1, skinD);
    if (!back) { r(8, 14, 1, 4, skin); r(23, 14, 1, 4, skin); r(8, 15, 1, 2, skinD); r(23, 15, 1, 2, skinD); }
  }
  // yüz
  if (front) {
    const es = look.es || 'normal', ms = look.ms || 'smile', L = '#1d120c';
    const eyeAt = (x, outer) => {
      if (es === 'wink' && x === 18) { r(x, 16, 1, 1, L); r(x + 1, 15, 2, 1, L); r(x + 3, 16, 1, 1, L); r(x, 18, 4, 1, skinD); }
      else if (es === 'cute') { r(x - (outer < x ? 1 : 0), 13, 5, 1, L); r(outer, 12, 1, 2, L); r(x - (outer < x ? 1 : 0), 14, 5, 4, '#ffffff'); r(x, 14, 4, 4, eye); r(x, 14, 4, 1, shade(eye, -45)); r(x, 14, 2, 2, '#ffffff'); r(x + 2, 16, 1, 1, '#ffffff'); r(x + 1, 17, 2, 1, shade(eye, 55)); r(x - (outer < x ? 1 : 0), 18, 5, 1, skinD); }
      else if (es === 'tired') { r(x, 14, 4, 1, L); r(x, 15, 4, 3, '#ffffff'); r(x + 1, 15, 3, 3, eye); r(x, 15, 4, 1, shade(skin, -20)); r(x, 18, 4, 1, shade(skin, -40)); r(x, 19, 4, 1, shade(skin, -20)); }
      else if (es === 'happy') { r(x, 16, 1, 1, L); r(x + 1, 15, 2, 1, L); r(x + 3, 16, 1, 1, L); r(x, 18, 4, 1, skinD); }
      else if (es === 'sleepy') { r(x, 15, 4, 1, L); r(x, 16, 4, 2, '#ffffff'); r(x + 1, 16, 3, 2, eye); r(x, 16, 4, 1, shade(skin, -18)); r(x, 18, 4, 1, skinD); }
      else if (es === 'dot') { r(x + 1, 15, 2, 3, eye); r(x + 1, 15, 1, 1, shade(eye, 60)); }
      else if (es === 'round') { r(x - (outer < x ? 1 : 0), 13, 5, 1, L); r(x - (outer < x ? 1 : 0), 14, 5, 4, '#ffffff'); r(x, 14, 4, 4, eye); r(x, 14, 4, 1, shade(eye, -40)); r(x, 14, 2, 2, '#ffffff'); r(x + 2, 17, 1, 1, shade(eye, 50)); r(x - (outer < x ? 1 : 0), 18, 5, 1, skinD); }
      else if (es === 'sharp') { r(x, 14, 4, 1, L); r(outer, 13, 1, 1, L); r(outer < x ? x + 3 : x, 15, 1, 1, L); r(x, 15, 4, 2, '#ffffff'); r(x + 1, 15, 2, 2, eye); r(x + 1, 15, 1, 1, '#ffffff'); r(x, 17, 4, 1, skinD); }
      else { r(x, 14, 4, 1, L); r(outer, 13, 1, 2, L); r(x, 15, 4, 3, '#ffffff'); r(x + 1, 15, 3, 3, eye); r(x + 1, 15, 3, 1, shade(eye, -40)); r(x + 1, 15, 1, 1, '#ffffff'); r(x + 2, 17, 1, 1, shade(eye, 45)); r(x, 18, 4, 1, skinD); }
      if (fem && es !== 'happy' && es !== 'dot' && !(es === 'wink' && x === 18)) { r(outer, 12, 1, 1, L); r(outer === x - 1 ? x - 1 : x + 4, 15, 1, 1, L); }
    };
    eyeAt(10, 9); eyeAt(18, 22);
    const br = look.brow, bc = shade(hair, -20);
    if (br === 'thick') { r(9, 11, 5, 2, bc); r(18, 11, 5, 2, bc); } else if (br === 'angry') { r(10, 11, 2, 1, bc); r(12, 12, 2, 1, bc); r(20, 11, 2, 1, bc); r(18, 12, 2, 1, bc); } else if (br === 'worried') { r(10, 12, 2, 1, bc); r(12, 11, 2, 1, bc); r(20, 12, 2, 1, bc); r(18, 11, 2, 1, bc); } else if (br === 'thin') { r(10, 12, 4, 1, bc); r(18, 12, 4, 1, bc); }
    if (look.frk) for (const [x, y] of [[10, 19], [12, 20], [11, 21], [20, 19], [22, 20], [21, 21]]) r(x, y, 1, 1, shade(skin, -45));
    if (look.blush) { r(9, 19, 3, 2, '#f08a9a'); r(20, 19, 3, 2, '#f08a9a'); }
    if (look.scar) { r(18, 15, 4, 3, '#dcdcdc'); r(19, 16, 2, 1, '#b8b8b8'); for (let i = 0; i < 8; i++) r(17 + (i >> 1), 12 + i, 1, 1, '#8a2a2a'); }
    r(16, 18, 1, 1, skinD); // burun
    const lip = fem ? '#d9506a' : '#b0605a';
    if (ms === 'grin') { r(14, 20, 4, 1, L); r(14, 21, 4, 1, '#ffffff'); r(15, 22, 2, 1, lip); r(13, 19, 1, 1, L); r(18, 19, 1, 1, L); }
    else if (ms === 'flat') { r(14, 20, 4, 1, shade(lip, -25)); }
    else if (ms === 'o') { r(15, 20, 2, 2, '#5a2020'); r(15, 20, 2, 1, lip); }
    else if (ms === 'smirk') { r(14, 20, 3, 1, lip); r(17, 19, 1, 1, lip); }
    else if (ms === 'tongue') { r(14, 20, 4, 1, L); r(15, 21, 2, 2, '#e8607a'); r(15, 21, 2, 1, '#c84060'); }
    else if (ms === 'sad') { r(15, 20, 2, 1, lip); r(14, 21, 1, 1, lip); r(17, 21, 1, 1, lip); }
    else if (ms === 'cat') { r(13, 20, 1, 1, L); r(14, 21, 1, 1, L); r(15, 20, 2, 1, L); r(17, 21, 1, 1, L); r(18, 20, 1, 1, L); }
    else if (ms === 'teeth') { r(13, 19, 6, 1, L); r(13, 20, 6, 2, '#ffffff'); r(13, 22, 6, 1, lip); r(15, 20, 1, 2, '#d8d8d8'); r(17, 20, 1, 2, '#d8d8d8'); }
    else if (ms === 'pout') { r(15, 20, 2, 2, lip); r(15, 20, 1, 1, '#f0a0b0'); }
    else { r(15, 20, 2, 1, lip); if (fem) r(15, 21, 2, 1, '#e8909a'); }
    r(10, 19, 2, 1, '#f5a090'); r(20, 19, 2, 1, '#f5a090');
  } else if (side) {
    const es = look.es || 'normal', ms = look.ms || 'smile';
    if (es === 'happy') { r(9, 16, 1, 1, '#1d120c'); r(10, 15, 2, 1, '#1d120c'); }
    else if (es === 'dot') { r(9, 15, 2, 3, eye); }
    else if (es === 'sleepy') { r(9, 15, 3, 1, '#1d120c'); r(9, 16, 3, 2, '#ffffff'); r(9, 16, 2, 2, eye); r(9, 18, 3, 1, skinD); }
    else { r(9, 14, 3, 1, '#1d120c'); r(9, 15, 3, es === 'sharp' ? 2 : 3, '#ffffff'); r(9, 15, 2, es === 'sharp' ? 2 : 3, eye); r(9, 15, 2, 1, shade(eye, -40)); r(9, 15, 1, 1, '#ffffff'); r(9, 18, 3, 1, skinD); }
    if (fem) r(12, 13, 1, 2, '#1d120c');
    if (look.scar) { r(9, 15, 3, 3, '#dcdcdc'); for (let i = 0; i < 7; i++) r(9 + (i >> 1), 12 + i, 1, 1, '#8a2a2a'); }
    r(7, 18, 1, 1, skinD); if (ms === 'grin') { r(8, 20, 3, 1, '#1d120c'); r(8, 21, 2, 1, '#ffffff'); } else if (ms === 'o') r(8, 20, 2, 2, '#5a2020'); else if (ms === 'tongue') { r(8, 20, 3, 1, '#1d120c'); r(8, 21, 2, 1, '#e8607a'); } else r(9, 20, 2, 1, fem ? '#d9506a' : '#b0605a'); r(12, 19, 2, 1, '#f5a090');
  }

  // ---------- saç (üst ve kâkül) ----------
  const noTop = scarf || hs === 'bald' || hs === 'mohawk';
  if (!noTop) {
    const H = hair, D = hairD, L = hairL;
    if (back) {
      r(8, 3, 16, 19, H); r(7, 6, 18, 14, H); r(10, 1, 12, 3, H); r(8, 19, 16, 3, D);
      if (!capped && !LONG) for (const [x, y, w, h] of [[6, 8, 2, 4], [24, 7, 2, 5], [9, 0, 3, 2], [14, 0, 4, 1], [20, 0, 3, 2], [7, 18, 2, 3], [23, 18, 2, 3], [12, 21, 2, 2], [18, 21, 2, 2]]) r(x, y, w, h, H);
      for (let x = 10; x < 23; x += 4) r(x, 9 + (x % 3) * 2, 1, 5, D); r(11, 3, 5, 1, L); r(12, 4, 2, 1, L);
    } else if (side) {
      r(9, 3, 14, 9, H); r(8, 6, 16, 6, H); r(15, 9, 9, 10, H); r(8, 9, 7, 4, H); r(7, 10, 2, 2, H);
      r(8, 12, 2, 2, H); r(11, 12, 2, 2, H); r(19, 18, 4, 2, D); r(22, 10, 2, 8, D);
      if (!capped && !LONG) for (const [x, y, w, h] of [[10, 1, 3, 2], [14, 0, 4, 3], [19, 1, 3, 3], [23, 4, 3, 3], [24, 8, 2, 4], [23, 14, 2, 3]]) r(x, y, w, h, H);
      r(11, 4, 5, 1, L); r(10, 5, 2, 1, L); r(17, 8, 1, 6, D); r(20, 7, 1, 7, D);
    } else {
      // tepe
      r(8, 4, 16, 7, H); r(7, 6, 18, 6, H); r(10, 2, 12, 3, H);
      if (!capped) {
        if (hs === 'spiky') for (const [x, y, w, h] of [[8, 0, 3, 5], [13, 0, 3, 3], [18, 0, 3, 4], [23, 1, 3, 5], [5, 4, 3, 4], [24, 5, 3, 3]]) r(x, y, w, h, H);
        else if (hs === 'curly' || hs === 'afro') { for (let x = 7; x < 25; x += 3) { r(x, 1 + (x % 2), 3, 3, H); r(x, 1 + (x % 2), 1, 1, L); } r(5, 6, 3, 6, H); r(24, 6, 3, 6, H); }
        else if (!LONG && hs !== 'bun') for (const [x, y, w, h] of [[6, 7, 2, 5], [5, 9, 2, 2], [24, 6, 2, 6], [25, 9, 2, 2], [9, 1, 2, 2], [13, 0, 4, 2], [19, 1, 3, 2], [22, 3, 2, 2], [7, 4, 2, 2]]) r(x, y, w, h, H);
      }
      // kâkül
      if (hs === 'side') { r(9, 9, 14, 3, H); r(9, 12, 8, 2, H); r(9, 14, 4, 2, H); r(17, 12, 6, 1, H); r(9, 15, 2, 1, D); r(13, 13, 4, 1, D); }
      else if (LONG || hs === 'bun') { r(9, 9, 14, 3, H); r(9, 12, 3, 2, H); r(13, 12, 6, 1, H); r(20, 12, 3, 2, H); r(12, 12, 1, 1, D); r(19, 12, 1, 1, D); }
      else { r(9, 9, 14, 3, H); for (const [x, y, w, h] of [[9, 12, 2, 3], [11, 12, 3, 3], [14, 12, 2, 2], [16, 12, 2, 3], [18, 12, 3, 3], [21, 12, 2, 2]]) r(x, y, w, h, H); r(12, 14, 1, 1, D); r(19, 14, 1, 1, D); r(15, 13, 1, 1, D); }
      // yan perçemler
      if (hs !== 'afro') { r(7, 10, 3, LONG ? 13 : 9, H); r(22, 10, 3, LONG ? 13 : 9, H); r(7, LONG ? 22 : 18, 2, 1, D); r(23, LONG ? 22 : 18, 2, 1, D); r(9, 12, 1, 6, D); r(22, 12, 1, 6, D); }
      // ışık ve gölge
      r(11, 4, 5, 1, L); r(10, 5, 2, 1, L); r(17, 3, 3, 1, L); r(20, 5, 1, 5, D); r(14, 6, 1, 4, D);
    }
    if (hs === 'bun' && !capped) { r(12, 0, 8, 5, H); r(13, 0, 3, 1, L); r(12, 4, 8, 1, D); }
  } else if (hs === 'mohawk' && !scarf) {
    if (!back) { r(9, 9, 1, 3, hairD); r(22, 9, 1, 3, hairD); }
    r(9, 5, 14, 5, shade(skin, -12)); if (!capped) { r(13, 0, 6, 10, hair); r(14, 0, 2, 9, hairL); r(17, 1, 1, 8, hairD); }
  } else if (hs === 'bald' && !scarf) { r(10, 5, 12, 5, skin); r(11, 5, 3, 1, shade(skin, 25)); }
  if (front && (hs === 'bald' || hs === 'mohawk')) { r(10, 12, 4, 1, hairD); r(18, 12, 4, 1, hairD); }

  // ---------- yeni saç modelleri (ek çizim) ----------
  if (!scarf && hsx !== hs) {
    const H = hair, Dk = hairD, Lt = hairL;
    if (hsx === 'buzz') { if (back) r(9, 3, 14, 12, shade(H, 10)); else if (side) r(9, 4, 13, 7, shade(H, 10)); else { r(9, 4, 14, 6, shade(H, 10)); r(9, 10, 1, 3, Dk); r(22, 10, 1, 3, Dk); } for (let i = 0; i < 10; i++) r(10 + (i * 5) % 12, 5 + (i * 3) % 5, 1, 1, Dk); }
    if (hsx === 'twin' && !capped) { const bun = (x) => { r(x, 0, 6, 6, H); r(x + 1, 0, 2, 1, Lt); r(x, 5, 6, 1, Dk); r(x + 2, 2, 2, 2, Dk); }; if (side) bun(18); else { bun(5); bun(21); } }
    if (hsx === 'topknot' && !capped) { r(13, 0, 6, 4, H); r(14, 0, 2, 1, Lt); r(13, 4, 6, 1, '#c0392b'); }
    if (hsx === 'emo' && !back) { if (side) { r(8, 9, 7, 7, H); r(8, 15, 3, 1, Dk); } else { r(9, 9, 10, 9, H); r(9, 17, 6, 1, Dk); r(11, 10, 1, 6, Lt); r(18, 9, 2, 3, Dk); } }
    if (hsx === 'undercut' && !back) { const sk2 = shade(skin, -14); if (side) { r(17, 12, 6, 6, sk2); r(17, 11, 6, 1, Dk); r(9, 2, 14, 6, H); r(11, 2, 4, 1, Lt); } else { r(7, 10, 3, 9, sk2); r(22, 10, 3, 9, sk2); r(9, 1, 14, 5, H); r(12, 1, 5, 1, Lt); } }
    if (hsx === 'dread') { const strand = (x, y0, len) => { for (let y = y0; y < y0 + len; y += 2) { r(x, y, 2, 2, H); r(x, y + 1, 2, 1, Dk); } }; if (back) for (let x = 7; x < 25; x += 3) strand(x, 10, 18); else if (side) for (const x of [15, 18, 21]) strand(x, 10, 16); else for (const x of [5, 7, 23, 25]) strand(x, 10, 16); }
    if (hsx === 'hime' && !back) { if (side) { r(8, 9, 8, 4, H); r(8, 12, 8, 1, Dk); } else { r(9, 9, 14, 4, H); r(9, 13, 14, 1, Dk); r(6, 10, 3, 17, H); r(23, 10, 3, 17, H); r(6, 26, 3, 1, Dk); r(23, 26, 3, 1, Dk); } }
    if (hsx === 'curtain' && front) { r(9, 9, 14, 3, H); r(9, 12, 5, 4, H); r(18, 12, 5, 4, H); r(14, 12, 4, 1, H); r(15, 9, 2, 3, Dk); r(9, 15, 2, 1, Dk); r(21, 15, 2, 1, Dk); }
    if (hsx === 'shag' && !back) { if (side) { r(20, 16, 4, 6, H); } else { for (const [x, y] of [[6, 18], [24, 18], [7, 21], [23, 21], [10, 13], [20, 13]]) r(x, y, 2, 3, H); } }
    if (hsx === 'sidepony' && !capped) { if (side) { r(22, 9, 4, 12, H); r(23, 10, 1, 10, Lt); } else if (front) { r(23, 9, 4, 13, H); r(24, 10, 1, 11, Lt); r(22, 9, 3, 2, '#e84393'); } else { r(6, 9, 4, 13, H); r(6, 9, 3, 2, '#e84393'); } }
  }

  // ---------- sakal, gözlük ----------
  if (look.beard && !back) {
    const bt = look.beard;
    if (bt === 'stubble') { for (let y = 19; y < 23; y++) for (let x = (side ? 8 : 10) + (y % 2); x < (side ? 17 : 22); x += 2) r(x, y, 1, 1, shade(skin, -32)); }
    else if (bt === 'mus') { if (side) { r(8, 19, 4, 1, hair); r(8, 20, 1, 1, hair); } else { r(13, 19, 6, 1, hair); r(12, 20, 1, 1, hair); r(19, 20, 1, 1, hair); } }
    else { if (side) { r(8, 20, 9, 3, hair); r(9, 23, 7, 1, hair); r(9, 20, 3, 1, skinD); } else { r(9, 19, 2, 3, hair); r(21, 19, 2, 3, hair); r(10, 21, 12, 2, hair); r(11, 23, 10, 1, hair); r(13, 24, 6, 1, hairD); r(13, 19, 6, 1, hair); r(14, 21, 4, 1, '#8a4a40'); } }
  }
  if (look.glasses && !back) {
    const gc = '#26262c', lens = look.glasses === 'sun' ? '#1d2a3a' : null;
    if (side) { r(8, 14, 5, 1, gc); r(8, 18, 5, 1, gc); r(8, 15, 1, 3, gc); r(12, 15, 1, 3, gc); r(13, 15, 4, 1, gc); if (lens) r(9, 15, 3, 3, lens); }
    else { for (const x of [9, 18]) { r(x, 14, 5, 1, gc); r(x, 18, 5, 1, gc); r(x, 15, 1, 3, gc); r(x + 4, 15, 1, 3, gc); if (lens) { r(x + 1, 15, 3, 3, lens); r(x + 1, 15, 1, 1, '#5a7a9a'); } } r(14, 15, 4, 1, gc); }
  }

  // ---------- şapkalar ----------
  const hc = look.hatCol;
  if (look.hat === 'straw') { const h = hc || '#e8bf62', hd = shade(h, -45), hl = shade(h, 35); r(3, 8, 26, 2, h); r(3, 10, 26, 1, hd); r(9, 1, 14, 7, h); r(9, 6, 14, 2, '#c0392b'); r(10, 2, 5, 1, hl); for (let x = 5; x < 28; x += 3) r(x, 8, 1, 1, hd); for (let x = 10; x < 22; x += 3) r(x, 3, 1, 3, hd); }
  if (look.hat === 'cap') { const h = hc || '#2f5d8a', hd = shade(h, -35); r(8, 3, 16, 7, h); r(10, 4, 5, 1, shade(h, 35)); r(15, 2, 2, 1, hd); r(15, 4, 1, 6, hd); if (front) r(8, 9, 16, 2, hd); else if (side) r(3, 8, 8, 2, hd); else r(12, 8, 8, 1, '#e8e8ec'); }
  if (look.hat === 'helmet') { const h = hc || '#f2c230', hd = shade(h, -45); r(7, 2, 18, 8, h); r(9, 1, 14, 1, h); r(5, 9, 22, 2, hd); r(15, 2, 2, 7, hd); r(10, 3, 4, 1, shade(h, 45)); if (!back) r(side ? 6 : 14, 5, 4, 3, '#fff7c2'); }
  if (look.hat === 'beanie') { const h = hc || '#c0392b', hd = shade(h, -38); r(8, 2, 16, 9, h); r(7, 8, 18, 3, hd); r(14, 0, 4, 3, '#f6f0e2'); for (let x = 9; x < 24; x += 2) r(x, 3, 1, 5, shade(h, -18)); }
  if (look.hat === 'bow') { const h = hc || '#ff6b8b', hd = shade(h, -40); const bx = side ? 16 : 19; if (!back) { r(bx, 3, 3, 4, h); r(bx + 5, 3, 3, 4, h); r(bx + 3, 4, 2, 2, hd); r(bx, 3, 1, 1, shade(h, 40)); } else { r(12, 4, 3, 4, h); r(17, 4, 3, 4, h); r(15, 5, 2, 2, hd); } }
  if (scarf && !look.armH) {
    const h = hc || '#c0587a', hd = shade(h, -35), hl = shade(h, 30);
    if (back) { r(6, 3, 20, 20, h); r(8, 20, 16, 6, hd); r(9, 4, 6, 1, hl); for (let x = 9; x < 24; x += 4) r(x, 8, 1, 12, hd); }
    else if (side) { r(7, 3, 17, 7, h); r(15, 8, 9, 15, h); r(7, 8, 2, 4, h); r(8, 21, 10, 4, hd); r(10, 4, 5, 1, hl); r(22, 10, 2, 13, hd); }
    else { r(6, 3, 20, 8, h); r(6, 9, 4, 15, h); r(22, 9, 4, 15, h); r(8, 22, 16, 4, hd); r(9, 4, 8, 1, hl); r(10, 10, 12, 1, hd); r(6, 22, 2, 4, hd); r(24, 22, 2, 4, hd); r(14, 24, 4, 3, h); }
  }
  if (look.hat === 'bandana') { const h = hc || '#c0392b', hd = shade(h, -30); r(8, 7, 16, 4, h); r(9, 7, 4, 1, shade(h, 40)); for (let x = 10; x < 23; x += 4) r(x, 9, 1, 1, '#ffffff'); r(8, 10, 16, 1, hd); if (!front) { const kx = side ? 22 : 14; r(kx, 9, 3, 3, h); r(kx + 1, 12, 2, 4, hd); } }
  if (look.hat === 'beret') { const h = hc || '#2c3e50'; r(7, 3, 18, 5, h); r(5, 5, 4, 3, h); r(16, 1, 1, 2, h); r(8, 3, 7, 1, shade(h, 35)); r(7, 7, 18, 1, shade(h, -35)); }
  if (look.hat === 'flower') { const cols = ['#ff6b8b', '#ffd84a', '#ffffff', '#b48cff', '#ff9f43', '#ff6b8b']; r(7, 9, 18, 1, '#3f8f2c'); for (let i = 0; i < 6; i++) { const x = 7 + i * 3; r(x, 6 + (i % 2), 3, 3, cols[i]); r(x + 1, 7 + (i % 2), 1, 1, '#f4d03f'); } }
  if (look.armH) {
    const h = look.armH, hd = shade(h, -45), hl = shade(h, 50);
    r(7, 2, 18, 10, h); r(9, 1, 14, 1, h); r(10, 3, 5, 1, hl); r(7, 11, 18, 1, hd);
    if (front) { r(15, 2, 2, 9, hd); r(15, 11, 2, 5, h); r(7, 12, 3, 9, h); r(22, 12, 3, 9, h); r(7, 20, 3, 1, hd); r(22, 20, 3, 1, hd); }
    else if (side) { r(7, 11, 3, 3, h); r(15, 11, 9, 10, h); r(19, 12, 1, 8, hd); r(10, 5, 4, 1, hd); }
    else { r(7, 11, 18, 10, h); r(8, 20, 16, 1, hd); r(15, 3, 2, 17, hd); }
  }
  crisp(c); outline(c);
  return PCACHE[key] = c;
}

/* =================== ELDE TUTULAN EŞYALAR =================== */
// her eşya küçük bir piksel çizimi: s = satırlar, p = renk paleti ('.' boş)
const ITEM_PIX = {
  uv: { p: { k: '#141210', g: '#4a4d55', G: '#8a8f99', V: '#3a1060', p: '#c890ff', r: '#2a2c31' }, s: ['...kkkkkkk.', 'kpVkgggGggk', 'kpVkgGGGGgk', 'kpVkgggggrk', '...kkkkkkk.'] },
  lum: { p: { k: '#141210', W: '#e8e8e8', w: '#ffffff', B: '#2f6fb0', b: '#5a9ad8', n: '#202020' }, s: ['.nnn..', 'nnWk..', '..kWk.', '.kBBBk', '.kBwbk', '.kBwbk', '.kBBBk', '.kBBBk', '..kkk.'] },
  termo: { p: { k: '#141210', g: '#6a6d75', G: '#9aa0aa', C: '#4fe3ff', c: '#1a6a7a', s: '#c0c4cc' }, s: ['......kkkkk', 'sssssskGGGk', '......kCCck', '......kgggk', '......kkkkk'] },
  radyo: { p: { k: '#141210', R: '#6a3a22', r: '#8a5232', d: '#2a1a12', Y: '#ffcf5a', a: '#9a9a9a' }, s: ['........a', '.......a.', 'kkkkkkka.', 'kRRRRRRk.', 'kRdddRYk.', 'kRdddRrk.', 'kRRRRRRk.', 'kkkkkkkk.'] },
  pusula: { p: { k: '#141210', Y: '#b8862a', y: '#e0b24a', w: '#f2ead8', r: '#d23a2a' }, s: ['.kkkkk.', 'kyYYYyk', 'kYwwrYk', 'kYwrwYk', 'kYrwwYk', 'kyYYYyk', '.kkkkk.'] },
  kamera: { p: { k: '#141210', D: '#2c2c30', d: '#45454c', O: '#7a7a82', c: '#3a6aa8', C: '#8ac0ff', W: '#e8e8e8' }, s: ['..kkkk.....', 'kkkddkkkkkk', 'kDDDDDDDWWk', 'kDDOOOODDDk', 'kDOcCcODDDk', 'kDOcccODDDk', 'kDDOOOODDDk', 'kkkkkkkkkkk'] },
  kit: { p: { k: '#141210', G: '#c4c6c0', g: '#8e918a', r: '#c8322a' }, s: ['...kkk...', '..k...k..', 'kkkkkkkkk', 'kGGGrGGGk', 'kGGrrrGGk', 'kgGGrGGgk', 'kgggggggk', 'kkkkkkkkk'] },
  video: { p: { k: '#141210', D: '#2c2c30', d: '#45454c', R: '#ff3a2a', c: '#3a6aa8', C: '#8ac0ff' }, s: ['.kkkkkkk...', 'kDDDDDDDkkk', 'kDdddddDcCk', 'kDdRddDDcck', 'kDDDDDDDkkk', '.kkkkkkk...'] },
  telsiz: { p: { k: '#141210', a: '#3a3a3a', D: '#26282c', d: '#3c3f45', g: '#7ad07a' }, s: ['.a...', '.a...', '.a...', 'kkkkk', 'kDDDk', 'kgggk', 'kDDDk', 'kDdDk', 'kdDdk', 'kDDDk', 'kkkkk'] },
  adrenalin: { p: { k: '#141210', W: '#e8e8e8', Y: '#f2c21a', w: '#b8d8ee', s: '#c0c4cc' }, s: ['.kkk.', '.kWk.', 'kkkkk', '.kYk.', '.kwk.', '.kYk.', '.kYk.', '..k..', '..s..'] },
  enerji: { p: { k: '#141210', s: '#c0c4cc', G: '#1f9a45', Y: '#e8f040' }, s: ['.sss.', 'kGGGk', 'kGGYk', 'kGYGk', 'kYYGk', 'kGYGk', 'kGGGk', '.kkk.'] },
  koku: { p: { k: '#141210', r: '#c8322a', s: '#9aa0aa', S: '#d4d8de', g: '#6a6d75' }, s: ['.rr..', '.rrk.', 'kkkk.', 'kSsk.', 'kSgk.', 'kSsk.', 'kSsk.', 'kkkk.'] },
  pil: { p: { k: '#141210', n: '#c0c4cc', Y: '#d89030', D: '#2a2a2a' }, s: ['.n..', 'kkkk', 'kYYk', 'kYYk', 'kDDk', 'kDDk', 'kDDk', 'kkkk'] },
  ayakkabi: { p: { k: '#141210', B: '#5a6a8a', b: '#47556f', w: '#d8d0c0' }, s: ['kkk....', 'kBBk...', 'kBbBkkk', 'kBBBBBk', 'kBbBBbk', 'kwwwwwk', '.kkkkk.'] },
  tuz: { p: { k: '#141210', s: '#9aa0aa', w: '#f2f0ea', B: '#2f6fb0' }, s: ['.sss.', 'kwwwk', 'kBBBk', 'kBwBk', 'kBBBk', 'kwwwk', 'kkkkk'] },
  mum: { p: { k: '#141210', y: '#ffb030', Y: '#fff4b0', o: '#ff7a10', W: '#efe6d0', w: '#d4c8ae', b: '#3a2a1a', h: '#8a6a3a', H: '#b08a4a' }, s: ['..y..', '.yYy.', '.yYy.', '..o..', '..b..', '.kWk.', '.kWk.', '.kwk.', '.kWk.', '.kWk.', 'hhhhh', '.HHH.'] },
  su: { p: { k: '#141210', c: '#8a5a32', b: '#7ab8e8', W: '#f4f8ff' }, s: ['..kk..', '..cc..', '.kkkk.', 'kbbbbk', 'kbbWbk', 'kbWWWk', 'kbbWbk', 'kbbbbk', '.kkkk.'] },
  ayna: { p: { k: '#141210', Y: '#c8a040', y: '#8a6a2a', m: '#bcd6e2', M: '#f4fbff' }, s: ['..kkk..', '.kYYYk.', 'kYmMmYk', 'kYmmMYk', 'kYmmmYk', '.kYYYk.', '..kYk..', '..kYk..', '..kyk..', '...k...'] },
  muhur: { p: { k: '#141210', P: '#e8dcb8', p: '#c8b88e', r: '#b02a2a' }, s: ['kkkkkkk', 'kPPPPPk', 'kPrrrPk', 'kPrPrPk', 'kPrrrPk', 'kpPPPpk', 'kkkkkkk'] },
  kapan: { p: { k: '#141210', g: '#6a6d75', G: '#a8acb4', S: '#4a4d55' }, s: ['kkkkkkkkk', 'kGgGgGgGk', 'kGGGGGGGk', 'kgggggggk', '.kkk.kkk.', '...kSk...', '...kkk...'] },
  et: { p: { k: '#141210', R: '#b0303a', r: '#7a1a22', w: '#f0d8c8', W: '#efe6d0' }, s: ['......kWk', '.kkkkkWk.', 'kRRRRkk..', 'kRrRRRk..', 'kRRRwRk..', 'kRRRRrk..', '.kkkkk...'] },
  alarm: { p: { k: '#141210', Y: '#c8a040', R: '#c8322a', W: '#f2ead8' }, s: ['YY...YY', 'YYkkkYY', '.kRRRk.', 'kRWWWRk', 'kRWkWRk', 'kRWWkRk', 'kRWWWRk', '.kRRRk.', '.k...k.'] },
  tel: { p: { k: '#141210', w: '#9a6a3a', c: '#b8703a', C: '#e0a060' }, s: ['kkkkkk', 'kwwwwk', '.cCcC.', '.CcCc.', '.cCcC.', 'kwwwwk', 'kkkkkk'] }
};
const ITEM_LIFT = { mum: -6 }; // mum göğüs hizasında tutulur
const IPC = {};
function itemPix(k) {
  if (IPC[k]) return IPC[k];
  const P = ITEM_PIX[k]; if (!P) return null;
  const h = P.s.length, w = Math.max(...P.s.map(r => r.length)), c = cnv(w, h), g = c.getContext('2d');
  P.s.forEach((row, y) => [...row].forEach((ch, x) => { if (P.p[ch]) { g.fillStyle = P.p[ch]; g.fillRect(x, y, 1, 1); } }));
  return IPC[k] = c;
}
// eşyayı tutan karakter: normal karakter (kolsuz) + bükük tutma kolu + eşya. up = kullanırken kaldırma (px)
function holdSpr(look, dir, frame, k, up) {
  up = up || 0;
  const key = 'H' + (look && typeof look === 'object' ? lookKey(look) : JSON.stringify(look)) + dir + frame + k + up; if (PCACHE[key]) return PCACHE[key];
  if (dir === 2) return PCACHE[key] = mirror(holdSpr(look, 1, frame, k, up));
  const it = itemPix(k); if (!it) return charSpr(look, dir, frame);
  const base = charSpr({ ...look, noArm: true }, dir, frame), FR = frameInfo(frame), sw = FR.sw || 0;
  const c = cnv(32, 48), g = c.getContext('2d'), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const sh = look.shirt || '#3498db', shD = shade(sh, -32), shDD = shade(sh, -58), shL = shade(sh, 28), skin = look.skin || '#f3c391', skinD = shade(skin, -28);
  const bare = look.top === 'tshirt';
  const armN = (x, y, col, colD) => { r(x, y, 3, 10, col); r(x, y, 1, 10, colD === shDD ? shD : shL); if (bare) { r(x, y + 5, 3, 5, skin); r(x, y + 5, 1, 5, skinD); } r(x, y + 9, 3, 1, colD); r(x, y + 10, 3, 2, skin); r(x, y + 11, 3, 1, skinD); };
  const iw = it.width, ih = it.height, lift = (ITEM_LIFT[k] || 0) - up, bob = Math.abs(sw) > 1 ? 1 : 0;
  const iy = hy => hy + 1 - Math.floor(ih * (lift ? 0.75 : 0.5));
  if (dir === 0) {
    g.drawImage(base, 0, 0); armN(6, 24 + sw, sh, shD); const hy = 29 + bob + lift;
    if (lift) { r(23, 24, 3, 4, shD); r(21, hy + 1, 3, 26 - hy, bare ? skin : sh); r(21, hy + 1, 1, 26 - hy, bare ? skinD : shL); }
    else { r(23, 24, 3, 5, shD); r(24, 24, 1, 5, shL); r(21, hy - 1, 4, 3, bare ? skin : sh); r(21, hy - 1, 4, 1, bare ? skinD : shL); r(22, hy + 1, 3, 1, bare ? skinD : shD); }
    g.drawImage(it, 21 - Math.floor(iw / 2), iy(hy)); r(19, hy, 3, 3, skin); r(19, hy + 2, 3, 1, skinD);
  } else if (dir === 3) {
    // arkadan: eşya gövdenin önünde kalır, kenarı sağdan görünür
    const hy = 29 + bob + lift, ex = Math.min(iw, 6);
    g.drawImage(it, iw - ex, 0, ex, ih, 25, iy(hy), ex, ih);
    g.drawImage(base, 0, 0); armN(6, 24 + sw, shD, shDD); r(23, 24, 3, 6, shD); r(23, 24, 1, 6, sh); r(24, 29 + bob, 3, 2, shDD);
  } else {
    g.drawImage(base, 0, 0); const hy = 28 + bob + lift, fa = bare ? skin : shD, fl = bare ? skinD : sh;
    if (lift) { r(13, 24, 4, 4, shD); r(13, 24, 1, 4, sh); r(10, hy + 1, 3, 26 - hy, fa); r(10, hy + 1, 1, 26 - hy, fl); }
    else { r(13, 24, 4, 5, shD); r(13, 24, 1, 5, sh); r(11, hy - 1, 4, 3, fa); r(11, hy - 1, 4, 1, fl); }
    g.drawImage(it, lift ? 10 - Math.floor(iw / 2) : 10 - iw, iy(hy)); r(8, hy, 3, 2, skin); r(8, hy + 2, 3, 1, skinD);
  }
  return PCACHE[key] = c;
}

/* =================== ÇÖMELME =================== */
// gerçek çömelme: üst gövde CROUCH_DROP px aşağı iner, bacaklar bükülür. dir 2 = 1'in aynası; step: yürürken ayak kıpırtısı
const CROUCH_DROP = 9;
function crouchSpr(look, dir, step, held) {
  const key = 'C' + (look && typeof look === 'object' ? lookKey(look) : JSON.stringify(look)) + dir + step + (held || ''); if (PCACHE[key]) return PCACHE[key];
  const DROP = CROUCH_DROP;
  if (dir === 2) return PCACHE[key] = mirror(crouchSpr(look, 1, step, held));
  const src = held ? holdSpr(look, dir, 0, held) : charSpr(look, dir, 0);
  const c = cnv(32, 48), g = c.getContext('2d'), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const pants = look.pants || '#3d5a8a', pD = shade(pants, -30), pDD = shade(pants, -52), pL = shade(pants, 22);
  const boot = look.armB, sC = boot || '#ecebf0', sD = boot ? shade(boot, -40) : '#a9a8b4', sK = boot ? shade(boot, 30) : '#3a3a48';
  const shoe = (x, y, w, toeL) => { r(x, y, w, 3, sC); r(x, y + 2, w, 1, sD); if (!boot) { r(x + 1, y, w - 3, 1, sK); r(toeL ? x : x + w - 2, y + 1, 2, 1, '#ffffff'); } else r(x, y, w, 1, sK); };
  const top = 35, by = top + DROP; // gövdenin yeni alt kenarı
  if (dir === 1) {
    // yandan: arka bacak katlanmış (topuk kalçanın altında), dizi göğse yakın ön bacak, gövde öne eğik
    r(15, by - 3, 6, 5, pD); r(15, by - 3, 6, 1, pDD); shoe(14, 45, 7, true);
    g.drawImage(src, 0, 23, 32, top - 23, -1, 23 + DROP, 32, top - 23); // gövde
    g.drawImage(src, 0, 0, 32, 23, -2, DROP, 32, 23); // baş biraz daha önde
    r(6, by - 6, 11, 4, pants); r(6, by - 6, 11, 1, pL); r(5, by - 6, 3, 4, pL); r(16, by - 3, 1, 1, pD); // uyluk, diz önde ve yukarıda
    r(6, by - 2, 4, 47 - by, pD); r(9, by - 2, 1, 47 - by, pDD); // kaval
    shoe(3 - step, 45, 7, true);
  } else {
    g.drawImage(src, 0, 0, 32, top, 0, DROP, 32, top);
    if (dir === 3) {
      // arkadan: kalça ve topuklar
      r(9, by - 2, 14, 4, pants); r(15, by - 2, 2, 4, pD); r(9, by - 2, 14, 1, pL); r(9, by + 2, 14, 1, pDD);
      r(7, by, 3, 3, pD); r(22, by, 3, 3, pD);
      r(7, 45 - step, 7, 3, sC); r(7, 47 - step, 7, 1, sD); r(18, 45, 7, 3, sC); r(18, 47, 7, 1, sD);
    } else {
      // önden: dizler gövdenin önüne kalkar, iki yana açık
      r(7, by - 6, 7, 5, pants); r(18, by - 6, 7, 5, pants); r(7, by - 6, 7, 1, pL); r(18, by - 6, 7, 1, pL);
      r(13, by - 5, 1, 4, pD); r(18, by - 5, 1, 4, pD); r(14, by - 2, 4, 2, pDD);
      r(7, by - 1, 5, 46 - by, pD); r(20, by - 1, 5, 46 - by, pD); r(11, by - 1, 1, 46 - by, pDD); r(20, by - 1, 1, 46 - by, pDD);
      shoe(6, 45 - step, 7, true); shoe(19, 45, 7, false);
    }
  }
  return PCACHE[key] = c;
}
