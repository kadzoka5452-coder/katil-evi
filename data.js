'use strict';
/* =========================================================
   VERİ: sahneler (karavan + ev), eşya türleri, şüpheliler,
   kanıtlar, cihazlar, isimler, zorluk.
   Birim: karo (1 karo = 32 sanat pikseli)
   ========================================================= */
const R = 32; // sanat pikseli / karo

/* ---------- zemin kodları ----------
   x boşluk(geçilmez)  G uzak çimen(geçilmez)  g çimen  s kaldırım  r asfalt  p taş yol
   w ahşap  t fayans  c halı  b beton  d bahçe toprağı  # duvar  F çit  h çit-çalı  V karavan duvarı  */
const SOLID_GROUND = new Set(['x', 'G', '#', 'F', 'h', 'V']);
const OPAQUE_GROUND = new Set(['#', 'V']);

function makeGrid(w, h, ch) { return Array.from({ length: h }, () => Array(w).fill(ch)); }
function fillR(g, x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < g[0].length) g[y][x] = ch; }

/* =================== EV (ilk harita) ===================
   Büyük tek katlı ev + kilerden inilen bodrum. Bodrum, haritanın
   solunda boşlukla ayrılmış ayrı bir bölgedir (merdivenle geçilir). */
function buildHouse() {
  const W = 72, H = 46, g = makeGrid(W, H, 'x');
  fillR(g, 20, 0, 71, 45, 'G');
  fillR(g, 20, 0, 71, 1, 's');               // arka sokak kaldırımı
  fillR(g, 20, 2, 21, 35, 's'); fillR(g, 70, 2, 71, 35, 's');
  fillR(g, 22, 2, 69, 35, 'g');              // bahçe
  fillR(g, 22, 2, 69, 2, 'F'); fillR(g, 22, 35, 69, 35, 'F'); fillR(g, 22, 2, 22, 35, 'F'); fillR(g, 69, 2, 69, 35, 'F');
  fillR(g, 20, 36, 71, 36, 's'); fillR(g, 20, 37, 71, 40, 'r'); fillR(g, 20, 41, 71, 41, 's');
  for (const [a, b] of [[23, 27], [29, 30], [33, 37], [45, 51], [61, 63]]) fillR(g, a, 34, b, 34, 'h'); // resimdeki çiçek tarhları
  fillR(g, 64, 8, 68, 14, 'd');              // sebze tarhı
  fillR(g, 41, 30, 42, 35, 'p');             // giriş yolu + bahçe kapısı
  g[35][39] = 'g'; g[35][40] = 'g'; g[35][43] = 'g'; // geniş bahçe kapısı (resim)
  // ---- ev ----
  fillR(g, 26, 6, 63, 29, '#');
  fillR(g, 27, 7, 34, 13, 'w'); fillR(g, 36, 7, 42, 13, 'c'); fillR(g, 44, 7, 48, 13, 't'); fillR(g, 50, 7, 62, 13, 'w');
  fillR(g, 27, 15, 62, 16, 'w');             // koridor
  fillR(g, 27, 18, 33, 23, 'w'); fillR(g, 27, 25, 33, 28, 'b');
  fillR(g, 35, 18, 46, 28, 'w'); fillR(g, 48, 18, 55, 23, 't'); fillR(g, 57, 18, 62, 23, 'w');
  fillR(g, 48, 25, 52, 28, 't'); fillR(g, 54, 25, 62, 28, 't');
  g[17][37] = 'w'; g[17][38] = 'w'; g[20][56] = 't'; // kemerli geçişler
  // ---- bodrum ----
  fillR(g, 2, 4, 17, 22, '#');
  fillR(g, 3, 5, 16, 14, 'b'); fillR(g, 3, 16, 9, 21, 'b'); fillR(g, 11, 16, 16, 21, 'b');
  const O = [];
  const add = (t, x, y, w = 1, h = 1, p = {}) => { O.push({ t, x, y, w, h, ...p }); return O.length - 1; };
  // kapılar (lock: anahtar gerekir)
  const D = [[31, 14], [39, 14], [46, 14], [55, 14], [30, 17, { lock: 1, ln: 'Çalışma Odası' }], [41, 17], [54, 17], [34, 26, { v: 1, lock: 1, ln: 'Kiler' }],
    [50, 24], [59, 24], [41, 29, { front: 1 }], [63, 15, { v: 1, back: 1 }], [6, 15, { lock: 1, ln: 'Bodrum Hücresi' }], [13, 15]];
  for (const [x, y, p] of D) { g[y][x] = 'w'; add('door', x, y, 1, 1, p || {}); }
  // pencereler
  for (const [x, y] of [[30, 6], [39, 6], [46, 6], [54, 6], [59, 6], [38, 29], [44, 29], [50, 29], [58, 29], [26, 9], [26, 20], [63, 9], [63, 21], [63, 26]]) add('window', x, y);
  // 0 yatak odası
  add('rug', 32, 9, 2, 3, { col: '#5a3020' }); add('bed', 27, 9, 4, 3, { col: '#2c4a8a' }); add('nightstand', 27, 7); add('nightstand', 32, 7);
  add('wardrobe', 33, 7, 2, 3); add('dresser', 29, 7, 2, 1); add('switch', 32, 14, 1, 1, { room: 0 });
  // 1 çocuk odası
  add('bed', 36, 9, 3, 4, { col: '#a8306a', head: 'w' }); add('toybox', 42, 11); add('shelf', 39, 7); add('wardrobe', 42, 7, 1, 3);
  add('rug', 39, 11, 3, 3, { col: '#6a2a5a', round: 1 }); add('switch', 40, 14, 1, 1, { room: 1 });
  // 2 banyo
  add('toilet', 45, 7); add('sink', 46, 7); add('shower', 44, 11, 1, 3); add('bathmat', 46, 11, 1, 2); add('cabinet', 47, 7, 1, 1, { white: 1 }); add('switch', 47, 14, 1, 1, { room: 2 });
  // 3 ebeveyn yatak odası
  add('rug', 55, 9, 6, 4, { col: '#6a2626' }); add('bed', 57, 7, 4, 5, { col: '#6a3a6a' }); add('nightstand', 61, 7); add('nightstand', 62, 9, 1, 1, { face: 'w' });
  add('wardrobe', 50, 7, 1, 3); add('dresser', 53, 7, 2, 1); add('armchair', 60, 13); add('plant', 62, 13); add('switch', 56, 14, 1, 1, { room: 3 });
  // 4 koridor
  add('plant', 27, 15); add('cabinet', 62, 16, 1, 1, { ecza: 1 }); add('switch', 43, 17, 1, 1, { room: 4 });
  // 5 çalışma odası (kilitli)
  add('desk', 27, 18, 2, 4); add('chair', 29, 20); add('shelf', 29, 18); add('shelf', 27, 22, 2, 2); add('shelf', 32, 18, 2, 1); add('armchair', 33, 21);
  add('rug', 30, 21, 3, 3, { col: '#2a4a7a' }); add('cabinet', 33, 23, 1, 1, { face: 'n' }); add('switch', 31, 17, 1, 1, { room: 5 });
  // 6 kiler (kilitli) — bodrum merdiveni
  add('stairs', 29, 25, 1, 1, { to: { x: 3.5, y: 6.6 }, down: 1 }); add('crate', 31, 25); add('crate', 32, 25); add('shelf', 33, 28, 1, 1, { pantry: 1 }); add('crate', 32, 28); add('switch', 30, 24, 1, 1, { room: 6 });
  // 7 salon
  add('rug', 39, 21, 5, 4, { col: '#6a361f' }); add('tvunit', 40, 20, 3, 1); add('ctable', 40, 22, 3, 2); add('tvunit', 35, 22, 1, 3); add('armchair', 43, 25, 1, 1, { art: 'diamond' });
  add('plant', 35, 18); add('shelf', 46, 19, 1, 2); add('shelf', 46, 21, 1, 3); add('floorlamp', 35, 25); add('floorlamp', 45, 28); add('switch', 40, 29, 1, 1, { room: 7 });
  // 8 mutfak
  add('fridge', 48, 18); add('stove', 52, 18); add('counter', 50, 18); add('sink', 51, 18, 1, 1, { kitchen: 1 }); add('counter', 49, 18); add('counter', 53, 18);
  add('table', 50, 21, 4, 2, { plant: 1 }); add('chair', 49, 21, 1, 1, { back: 'w' }); add('chair', 54, 21, 1, 1, { back: 'e' }); add('switch', 56, 21, 1, 1, { room: 8 });
  // 9 oyun odası
  add('table', 59, 20, 2, 3, { billiard: 1 }); add('chair', 58, 20, 1, 2, { cue: 1 }); add('chair', 61, 20, 1, 2, { cue: 1 }); add('cabinet', 62, 18, 1, 1, { ecza: 1 }); add('plant', 62, 23); add('switch', 56, 19, 1, 1, { room: 9 });
  // 10 tuvalet
  add('toilet', 48, 28); add('sink', 52, 25); add('cabinet', 52, 28, 1, 1, { ecza: 1 }); add('switch', 51, 24, 1, 1, { room: 10 });
  // 11 çamaşırlık
  add('washer', 54, 25); add('washer', 55, 25); add('cabinet', 62, 25); add('shelf', 62, 28, 1, 1, { pantry: 1 }); add('crate', 59, 28); add('switch', 60, 24, 1, 1, { room: 11 });
  // 12 bodrum
  add('stairs', 3, 5, 1, 1, { to: { x: 29.5, y: 26.6 }, up: 1 }); add('crate', 14, 6); add('crate', 15, 6); add('crate', 16, 9, 1, 2); add('shelf', 5, 5, 3, 1); add('shelf', 3, 12, 1, 2);
  add('desk', 8, 7, 2, 1, { work: 1 }); add('trash', 16, 13, 1, 2); add('switch', 4, 4, 1, 1, { room: 12 });
  // 13 hücre (kilitli)
  add('bed', 3, 20, 3, 2, { col: '#6a7080' }); add('crate', 9, 21); add('chains', 5, 15); add('switch', 7, 15, 1, 1, { room: 13 });
  // 14 kazan dairesi
  add('boiler', 11, 16, 1, 3, { heater: 1 }); add('shelf', 11, 20, 1, 2); add('crate', 16, 20, 1, 2); add('switch', 14, 15, 1, 1, { room: 14 });
  // dış duvarda sigorta kutusu
  add('fusebox', 26, 12);
  // bahçe
  for (const [x, y] of [[26, 4], [24, 16], [67, 32], [24, 23], [66, 5], [49, 4]]) add('tree', x, y);
  for (const [x, y] of [[24, 19], [24, 25], [24, 30], [31, 4], [56, 4]]) add('bush', x, y);
  for (const [x, y] of [[27, 4], [34, 4], [52, 4], [25, 19], [29, 32], [47, 31], [62, 32], [66, 26], [24, 10], [58, 4]]) add('flowers', x, y);
  add('mower', 61, 4, 2, 1); add('clpost', 38, 3); add('clpost', 43, 3); add('clothes', 39, 3, 4, 1);
  add('doghouse', 66, 17, 2, 2); add('dig', 66, 11); add('trash', 65, 24); add('bench', 54, 32, 3, 2);
  add('porchlamp', 38, 31); add('porchlamp', 44, 31);
  add('mailbox', 39, 33);
  add('streetlamp', 27, 36); add('streetlamp', 56, 36); add('streetlamp', 27, 41, 1, 1, { far: 1 }); add('streetlamp', 56, 41, 1, 1, { far: 1 });
  add('car', 22, 38, 3, 2); add('drain', 31, 37); add('drain', 52, 37);
  const caravan = add('caravan', 35, 37, 12, 4); add('vandoor', 41, 37);
  // resimdeki ek eşyalar: çizilen katı engeller (art = çizim türü). Hep en sona eklenir, sıralama bozulmaz.
  for (const [x, y, w, h, art, p] of [
    [27, 12, 1, 1, 'plant'], [27, 13, 1, 1, 'cab', { face: 'e' }], [34, 13, 1, 1, 'plant'],                                  // yatak odası
    [40, 7, 2, 1, 'desk', { plant: 1 }], [42, 13, 1, 1, 'plant'], [36, 13, 1, 1, 'ptable'],                                  // çocuk odası
    [48, 7, 1, 3, 'cabin'], [48, 13, 1, 1, 'plant'],                        // banyo
    [50, 10, 1, 4, 'cab', { face: 'e' }], [56, 7, 1, 1, 'nightstand'], [62, 10, 1, 2, 'cab', { face: 'w' }], [52, 13, 1, 1, 'plant'],              // ebeveyn
    [27, 16, 1, 1, 'cab', { face: 'e' }],                                                                                     // koridor
    [33, 20, 1, 1, 'plant'],                                                                                   // çalışma
    [27, 25, 1, 4, 'pantry'], [30, 27, 2, 1, 'table', { plain: 1 }], [33, 25, 1, 1, 'pantry'], [33, 27, 1, 1, 'pantry'], // kiler
    [39, 25, 1, 1, 'diamond'], [40, 25, 3, 1, 'sofaS', { cushions: 3 }], [39, 20, 1, 1, 'plant'], [43, 20, 1, 1, 'plant'],     // salon
    [35, 20, 1, 2, 'cab'], [35, 28, 1, 1, 'cab'], [46, 27, 1, 2, 'cab'], [46, 24, 1, 1, 'plant'], [46, 18, 1, 1, 'lamp'],
    [55, 18, 1, 1, 'cab'], [55, 22, 1, 2, 'cab'],                                                              // mutfak
    [58, 18, 3, 1, 'shelf'], [57, 23, 1, 1, 'armchair'],                                                       // yemek odası
    [48, 25, 1, 1, 'cab', { kind: 'white' }], [48, 27, 1, 1, 'cab', { kind: 'white' }], [52, 26, 1, 1, 'cab', { kind: 'white' }], // tuvalet
    [57, 26, 3, 1, 'counter'], [54, 27, 1, 2, 'cab', { face: 'e' }], [57, 28, 2, 1, 'crate'], [61, 28, 1, 1, 'cab', { face: 'n' }], [62, 27, 1, 1, 'plant'],         // çamaşırlık
    [4, 6, 1, 2, 'pantry'], [13, 9, 1, 1, 'cab'], [3, 10, 1, 1, 'crate'], [9, 14, 2, 1, 'crate'], [14, 13, 1, 2, 'armchair'], // bodrum
    [8, 16, 2, 3, 'pantry'], [3, 16, 2, 1, 'cab'],                                                             // hücre
    [15, 16, 2, 3, 'boiler'],                                                                                  // kazan dairesi
    [40, 3, 3, 1, 'swing'], [66, 20, 1, 1, 'dog']                                                              // bahçe
  ]) add('blk', x, y, w, h, { art, ...(p || {}) });
  add('rug', 58, 19, 4, 4, { col: '#5a1e1e' }); add('rug', 8, 9, 4, 2, { col: '#5a2418' });                 // halılar (geçilebilir)
  add('rug', 27, 8, 5, 4, { col: '#2a3e6e' }); add('rug', 49, 26, 2, 2, { col: '#2a6a6a' }); add('bathmat', 51, 25, 1, 2);
  // sandalyeler (geçilebilir): mutfak masası, çocuk masası, kiler, çamaşırlık
  for (const x of [50, 51, 52, 53]) { add('chair', x, 20); add('chair', x, 23, 1, 1, { back: 's' }); }
  add('chair', 40, 8, 1, 1, { back: 's' }); add('chair', 30, 26); add('chair', 31, 28, 1, 1, { back: 's' }); add('chair', 58, 27, 1, 1, { back: 's' });
  const ROOMS = [
    { n: 'Yatak Odası', x0: 27, y0: 7, x1: 34, y1: 13, hold: 1 }, { n: 'Çocuk Odası', x0: 36, y0: 7, x1: 42, y1: 13, hold: 1 },
    { n: 'Banyo', x0: 44, y0: 7, x1: 48, y1: 13, hold: 1 }, { n: 'Ebeveyn Odası', x0: 50, y0: 7, x1: 62, y1: 13, hold: 1 },
    { n: 'Koridor', x0: 27, y0: 15, x1: 62, y1: 16, hall: 1 },
    { n: 'Çalışma Odası', x0: 27, y0: 18, x1: 33, y1: 23, lock: 1, hold: 1 }, { n: 'Kiler', x0: 27, y0: 25, x1: 33, y1: 28, lock: 1, hold: 1 },
    { n: 'Salon', x0: 35, y0: 18, x1: 46, y1: 28 }, { n: 'Mutfak', x0: 48, y0: 18, x1: 55, y1: 23 }, { n: 'Oyun Odası', x0: 57, y0: 18, x1: 62, y1: 23 },
    { n: 'Tuvalet', x0: 48, y0: 25, x1: 52, y1: 28, hold: 1 }, { n: 'Çamaşırlık', x0: 54, y0: 25, x1: 62, y1: 28, hold: 1 },
    { n: 'Bodrum', x0: 3, y0: 5, x1: 16, y1: 14, base: 1, hold: 1 }, { n: 'Bodrum Hücresi', x0: 3, y0: 16, x1: 9, y1: 21, base: 1, lock: 1, hold: 1 },
    { n: 'Kazan Dairesi', x0: 11, y0: 16, x1: 16, y1: 21, base: 1, hold: 1 }
  ];
  return {
    id: 'house', name: 'Terk Edilmiş Ev', addr: 'Ihlamur Sokak No:13', w: W, h: H, g, O, ROOMS, outdoor: true, caravan,
    indoors: [{ x0: 26, y0: 6, x1: 63, y1: 29 }, { x0: 2, y0: 4, x1: 17, y1: 22 }], yard: { x0: 23, y0: 3, x1: 68, y1: 33 }, roadMid: 39,
    spawn: { x: 41.5, y: 36.4 }, entry: { x: 41.5, y: 35.5 }, vanDoor: { x: 41.5, y: 36.4 }
  };
}

/* =================== KARAVAN (lobi) =================== */
function buildVan() {
  const W = 16, H = 9, g = makeGrid(W, H, 'V');
  fillR(g, 1, 1, 14, 7, 'w');
  fillR(g, 1, 1, 4, 3, 't'); fillR(g, 5, 1, 5, 2, 'V'); fillR(g, 1, 4, 4, 4, 'V'); g[4][4] = 'w'; // banyo bölmesi
  fillR(g, 1, 5, 2, 7, 't');
  const O = [];
  const add = (t, x, y, w = 1, h = 1, p = {}) => { O.push({ t, x, y, w, h, ...p }); return O.length - 1; };
  add('vtoilet', 1, 1); add('vshower', 3, 1, 2, 2); add('vsink', 1, 3); add('bathmat', 2, 3, 1, 1);
  add('vstove', 1, 5); add('vsink', 1, 6, 1, 1, { kitchen: 1 }); add('vfridge', 1, 7);
  add('speaker', 6, 0); add('tvwall', 7, 0, 4, 1); add('speaker', 11, 0); add('console', 7, 1, 4, 1); add('extinguisher', 12, 1);
  add('vwindow', 13, 0); add('vwindow', 0, 3); add('vwindow', 0, 6); add('vwindow', 15, 3); add('vwindow', 15, 6);
  add('vsofa', 13, 1, 2, 1); add('vsofa', 14, 2, 1, 5, { vert: 1 }); add('vtable', 12, 3, 2, 2);
  add('rug', 6, 4, 6, 3, { col: '#5a1e1e' }); add('rack', 11, 7, 2, 1); add('mirror', 3, 4, 1, 1);
  add('vanexit', 8, 8);
  return { id: 'van', name: 'Karavan', w: W, h: H, g, O, ROOMS: [], van: true, spawn: { x: 8.5, y: 6.5 }, exitIn: { x: 8.5, y: 7.3 } };
}

/* =================== EŞYA TÜRLERİ ===================
   solid: geçilmez · low: alçak (eğilince altına girilir, arkasında saklanma) · op: görüşü keser
   hide: saklanma yeri etiketi · search: aranabilir · wall: duvara asılı (duvar karosunda)  */
const OT = {
  door: { solid: 1, op: 1 }, blk: { solid: 1 }, window: { wall: 1 }, switch: { wall: 1 }, fusebox: { wall: 1 },
  rug: {}, bathmat: {}, flowers: {}, chair: {}, clothes: {}, drain: {}, dig: { search: 'Toprağı Kaz' },
  bed: { solid: 1, hide: 'Altına Gir' }, wardrobe: { solid: 1, hide: 'Dolaba Gir' }, shower: { solid: 1, hide: 'Duşakabine Gir' }, doghouse: { solid: 1, hide: 'Kulübeye Gir', crouchHide: 1 },
  nightstand: { solid: 1, search: 'Çekmeceyi Ara' }, dresser: { solid: 1, search: 'Şifonyeri Ara' }, counter: { solid: 1, search: 'Dolabı Ara' },
  cabinet: { solid: 1, search: 'Dolabı Ara' }, shelf: { solid: 1, search: 'Kitaplığı Ara' }, fridge: { solid: 1, search: 'Buzdolabını Aç' },
  trash: { solid: 1, search: 'Çöpü Karıştır' }, mailbox: { solid: 1, search: 'Posta Kutusu' },
  toilet: { solid: 1 }, sink: { solid: 1 }, stove: { solid: 1 }, sofa: { solid: 1, low: 0 }, armchair: { solid: 1 }, tvunit: { solid: 1 }, plant: { solid: 1 }, floorlamp: { solid: 1 },
  table: { low: 1 }, ctable: { low: 1 }, bench: { low: 1 }, vtable: { low: 1 },
  tree: { solid: 1 }, bush: { low: 1, cover: 1 }, mower: { solid: 1 }, clpost: { solid: 1 }, porchlamp: { solid: 1 }, streetlamp: { solid: 1 }, car: { solid: 1 },
  caravan: { solid: 1 }, vandoor: { solid: 1 },
  vtoilet: { solid: 1 }, vshower: { solid: 1 }, vsink: { solid: 1 }, vstove: { solid: 1 }, vfridge: { solid: 1 }, speaker: { wall: 1 }, tvwall: { wall: 1 },
  stairs: {}, desk: { solid: 1, search: 'Masayı Ara' }, toybox: { solid: 1, search: 'Oyuncak Sandığı' }, crate: { solid: 1, search: 'Kasayı Aç' },
  washer: { solid: 1, search: 'Makineye Bak' }, boiler: { solid: 1 }, chains: { wall: 1 },
  console: { solid: 1 }, extinguisher: { solid: 1 }, vwindow: { wall: 1 }, vsofa: { solid: 1 }, rack: { solid: 1 }, mirror: { wall: 1 }, vanexit: { wall: 1 }
};

/* çarpışma kutuları: katı eşyanın kendi dikdörtgeninden içeri pay (sol, üst, sağ, alt — karo) */
const BOX = {
  tree: [0.3, 0.45, 0.3, 0.05], plant: [0.25, 0.4, 0.25, 0.05], floorlamp: [0.32, 0.55, 0.32, 0.05], clpost: [0.38, 0.55, 0.38, 0], porchlamp: [0.35, 0.55, 0.35, 0.05],
  streetlamp: [0.35, 0.55, 0.35, 0.05], mailbox: [0.2, 0.15, 0.2, 0.05], toilet: [0.25, 0.05, 0.25, 0.15], sink: [0.12, 0.08, 0.12, 0.2], nightstand: [0.08, 0.08, 0.08, 0.12],
  armchair: [0.06, 0.12, 0.06, 0.1], bed: [0, 0, 0, 0.1], wardrobe: [0.03, 0, 0.03, 0.1], dresser: [0.03, 0.05, 0.03, 0.12], cabinet: [0, 0.05, 0, 0.12], counter: [0, 0.05, 0, 0.12],
  fridge: [0.08, 0, 0.08, 0.05], stove: [0, 0.05, 0, 0.12], sofa: [0, 0.12, 0, 0.06], shower: [0, 0, 0, 0.06], trash: [0.2, 0.2, 0.2, 0.05], mower: [0.1, 0.3, 0.1, 0.1],
  crate: [0.06, 0.1, 0.06, 0.06], washer: [0.06, 0.05, 0.06, 0.08], desk: [0, 0.05, 0, 0.15], toybox: [0.1, 0.3, 0.1, 0.08], boiler: [0.08, 0.05, 0.08, 0.05], shelf: [0.03, 0, 0.03, 0.15],
  tvunit: [0.1, 0, 0.1, 0.05], extinguisher: [0.3, 0.4, 0.3, 0.05]
};

/* =================== KANITLAR ve EŞYALAR =================== */
const EVID = {
  A: { n: 'Kanlı Ayak İzi', e: '👣', dev: 'uv' }, K: { n: 'Gizli Kan', e: '🩸', dev: 'lum' }, S: { n: 'Dondurucu Soğuk', e: '❄️', dev: 'termo' },
  F: { n: 'Fısıltı', e: '📻', dev: 'radyo' }, P: { n: 'Pusula Sapması', e: '🧭', dev: 'pusula' }, D: { n: 'Kıl / Pençe Delili', e: '🦴', dev: 'kit' }, B: { n: 'Kayıt Bozulması', e: '📹', dev: 'video' }
};
// cat: dev (bir kez alınır, kalıcı) · boost (takviye, tek kullanım) · ritual · trap   place: yere konur
const ITEMS = {
  uv: { n: 'UV Fener', e: '🔦', cat: 'dev', p: 60, d: 'Mor ışığı gizli ayak izlerini gösterir.' },
  lum: { n: 'Luminol Spreyi', e: '🧴', cat: 'dev', p: 50, d: 'Sık: silinmiş kan lekeleri parlar.', use: 'Sık' },
  termo: { n: 'Termometre', e: '🌡️', cat: 'dev', p: 40, d: 'Odanın sıcaklığını ölçer. Sıfırın altı = kanıt.' },
  radyo: { n: 'Ruh Radyosu', e: '📻', cat: 'dev', p: 70, d: 'Seslen: bir şey cevap verebilir…', use: 'Seslen' },
  pusula: { n: 'Pusula', e: '🧭', cat: 'dev', p: 30, d: 'Bir şey yakındaysa iğne çıldırır.' },
  kamera: { n: 'Fotoğraf Makinesi', e: '📷', cat: 'dev', p: 80, d: 'Ceset ya da şüphelinin fotoğrafı = ek para.', use: 'Çek' },
  kit: { n: 'Delil Kiti', e: '🧪', cat: 'dev', p: 120, d: 'Elindeyken eşya ararsan kıl / pençe delilini toplarsın.' },
  video: { n: 'Video Kamera', e: '📹', cat: 'dev', p: 150, d: 'Elinde tut: kayıt alır. Şüpheliye yakın kayıtta bozulma = kanıt.' },
  telsiz: { n: 'Telsiz', e: '📟', cat: 'dev', p: 80, d: 'Envanterinde varsa telsizi olan arkadaşını uzaktan net duyarsın.' },
  adrenalin: { n: 'Adrenalin', e: '💉', cat: 'boost', p: 40, d: 'Dayanıklılık dolar, korku azalır.', use: 'İğne' },
  enerji: { n: 'Enerji İçeceği', e: '🥤', cat: 'boost', p: 30, d: '15 saniye daha hızlı koşarsın.', use: 'İç' },
  koku: { n: 'Koku Spreyi', e: '🌫️', cat: 'boost', p: 50, d: '60 saniye kokun alınmaz (Aç Gözlü seni koklayamaz).', use: 'Sık' },
  pil: { n: 'Yedek Pil', e: '🔋', cat: 'boost', p: 20, d: 'Fenerin pilini doldurur.', use: 'Tak' },
  ayakkabi: { n: 'Sessiz Ayakkabı', e: '🥿', cat: 'boost', p: 60, d: 'Envanterindeyken yürüme sesin duyulmaz.' },
  tuz: { n: 'Tuz', e: '🧂', cat: 'ritual', p: 40, d: 'Yere dök: ruhlar tuz çizgisini geçemez.', use: 'Dök', place: 1 },
  mum: { n: 'Ritüel Mumu', e: '🕯️', cat: 'ritual', p: 60, d: 'Yak: 90 sn boyunca ruhlar yaklaşamaz (3 karo).', use: 'Yak', place: 1 },
  su: { n: 'Kutsanmış Su', e: '💧', cat: 'ritual', p: 70, d: 'Yakındaki ruha serp: avı keser, sersemletir.', use: 'Serp' },
  ayna: { n: 'El Aynası', e: '🪞', cat: 'ritual', p: 90, d: 'Yaslı Gelin\'e göster: kaçar.', use: 'Göster' },
  muhur: { n: 'Mühür Çemberi', e: '🔯', cat: 'ritual', p: 120, d: 'Yere çiz: üstüne gelen ruh bir süre hapsolur.', use: 'Çiz', place: 1 },
  kapan: { n: 'Ayı Kapanı', e: '🪤', cat: 'trap', p: 80, d: 'Kur: insan ya da canavar basarsa bir süre tutulur.', use: 'Kur', place: 1 },
  et: { n: 'Et Yemi', e: '🥩', cat: 'trap', p: 50, d: 'Bırak: canavarlar koşup yemeye gider.', use: 'Bırak', place: 1 },
  alarm: { n: 'Alarm Saati', e: '⏰', cat: 'trap', p: 40, d: 'Kur: birkaç saniye sonra çalar, şüpheliyi oraya çeker.', use: 'Kur', place: 1 },
  tel: { n: 'Gürültü Teli', e: '🧵', cat: 'trap', p: 30, d: 'Ger: şüpheli geçince öter, yeri haritada görünür.', use: 'Ger', place: 1 }
};
// yeni oyuncu cihazları satın alır (kafa feneri eşya değil, herkeste var); eskiden oynamış olanların cihazları korunur
const START_OWN = {}, START_MONEY = 150;
const LEGACY_OWN = { uv: 1, lum: 1, termo: 1, radyo: 1, pusula: 1, kamera: 1 };
const CATS = { dev: '🔬 Kanıt cihazları', boost: '⚡ Takviyeler', ritual: '🕯️ Ritüel eşyaları', trap: '🪤 Tuzaklar' };

/* =================== ŞÜPHELİLER (10 tür) ===================
   cls: h insan · g ruh · m canavar   walls: duvardan geçer   */
const SUSPECTS = {
  kasap: { n: 'Kasap', e: '🔪', kind: 'İnsan', cls: 'h', ev: ['A', 'K', 'D'], speed: { patrol: 1.6, chase: 3.25, inv: 2.3 }, doorT: 0.9, checkHide: 0.45,
    plus: 'Kapıları kırar, saklanma yerlerine sık bakar; sesleri iyi duyar. Kaçtığın yönü tahmin eder, peşini kolay bırakmaz.', minus: 'Yavaş; koşanı uzun kovalayamaz. Görüşü dar, yanından süzülebilirsin.', hint: 'Ağır, gürültülü adım sesleri.',
    look: { g: 'm', skin: '#e9e4da', hs: 'bald', hair: '#111111', shirt: '#3a2a22', pants: '#1c1814', hat: null, es: 'dot', ms: 'flat', apron: '#8a7a6a', scar: true } },
  takipci: { n: 'Takipçi', e: '🎭', kind: 'İnsan', cls: 'h', ev: ['A', 'K', 'B'], speed: { patrol: 1.5, chase: 3.4, inv: 2.4 }, doorT: 0.4, checkHide: 0.35, quiet: 1,
    plus: 'Adımları duyulmaz; çok geniş açıyla ve çok uzağı görür. Önce seni izler, sonra çok hızlı atılır.', minus: 'Ayı kapanına kolayca düşer, uzun süre kurtulamaz. Kulakları zayıftır.', hint: 'Kayıtta görüntü bir anlığına donar.',
    look: { g: 'm', skin: '#f4f4f0', hs: 'short', hair: '#1a1a1a', shirt: '#26262c', pants: '#18181c', hat: null, es: 'dot', ms: 'flat', top: 'jacket', top2: '#121216' } },
  kuklaci: { n: 'Kuklacı', e: '🧵', kind: 'İnsan', cls: 'h', ev: ['A', 'D', 'B'], speed: { patrol: 1.5, chase: 3.2, inv: 2.2 }, doorT: 0.6, checkHide: 0.3,
    plus: 'Evin içine kendi gürültü tellerini kurar. Kovalarken ne zaman duracağı belli olmaz.', minus: 'Fener ışığı gözünü alır, bir an duraksar.', hint: 'Yerde iplerle bağlanmış garip bebekler.',
    look: { g: 'm', skin: '#dcc8b0', hs: 'side', hair: '#4a3a2a', shirt: '#5a2a4a', pants: '#2a1a2a', hat: null, es: 'round', ms: 'grin', top: 'vest', top2: '#2a1a1a' } },
  fisilti: { n: 'Fısıltı', e: '👻', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'F', 'B'], speed: { patrol: 1.4, chase: 3.35, inv: 2.2 }, doorT: 0, checkHide: 0.25,
    plus: 'Duvarlardan geçer, çoğu zaman görünmezdir. Kördür ama her sesi çok iyi duyar.', minus: 'Tuz çizgisini geçemez; ritüel mumuna yaklaşamaz. Kıpırdamadan duranı bulamaz; seni kaybedince durup dinler.', hint: 'Kulağına adını fısıldar, ışıklar titrer.',
    look: { g: 'f', skin: '#cfd8e0', hs: 'long', hair: '#0c0c10', shirt: '#dfe6ea', pants: '#dfe6ea', dress: true, hat: null, es: 'dot', ms: 'o' } },
  gurultucu: { n: 'Gürültücü', e: '🪑', kind: 'Ruh', cls: 'g', walls: true, ev: ['F', 'P', 'B'], speed: { patrol: 1.5, chase: 3.2, inv: 2.3 }, doorT: 0, checkHide: 0.2,
    plus: 'Kovalamaz; çevrende dolaşıp eşya fırlatır, üç isabetten sonra üstüne gelir.', minus: 'Her fırlatma yerini belli eder; kutsanmış su onu uzun süre susturur.', hint: 'Eşyalar kendi kendine düşer, kapılar çarpar.',
    look: { g: 'm', skin: '#c8d0d8', hs: 'spiky', hair: '#3a3a4a', shirt: '#8a8a9a', pants: '#5a5a6a', hat: null, es: 'dot', ms: 'o' } },
  gelin: { n: 'Yaslı Gelin', e: '👰', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'K', 'F'], speed: { patrol: 1.4, chase: 3.45, inv: 2.3 }, doorT: 0, checkHide: 0.2,
    plus: 'Bir kişiyi seçer; sadece onu görür, sadece onu duyar. Görmese de yerini bilir ve ona yürür.', minus: 'Hedefi saklanınca kimseyi göremez; aynayı görünce kaçar.', hint: 'Hedef seçtiği kişinin ekranında beyaz pus.',
    look: { g: 'f', skin: '#ecebf0', hs: 'long', hair: '#141414', shirt: '#f8f8f8', pants: '#f8f8f8', dress: true, hat: null, es: 'sleepy', ms: 'sad' } },
  karanlik: { n: 'Karanlık', e: '🌑', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'P', 'B'], speed: { patrol: 1.4, chase: 3.1, inv: 2.2 }, doorT: 0, checkHide: 0.25,
    plus: 'Işıkları söndürür, karanlıkta çok hızlanır. Sana dönük fener ışığını çok uzaktan görür; seni kaybedince en yakın ışığı söndürmeye gider.', minus: 'Sağırdır. Fenerini ondan çevirirsen seni zor görür; tam ışığı doğrudan tutulursa yavaşlar.', hint: 'Girdiği odanın ışığı titrer, fener pili hızla biter.',
    look: { g: 'm', skin: '#16161c', hs: 'bald', hair: '#000000', shirt: '#0a0a0e', pants: '#0a0a0e', hat: null, es: 'dot', ms: 'flat' } },
  pence: { n: 'Pençe', e: '🐺', kind: 'Canavar', cls: 'm', ev: ['A', 'D', 'P'], speed: { patrol: 1.8, chase: 4.15, inv: 2.8 }, doorT: 0.35, checkHide: 0.3, turnSlow: 1,
    plus: 'Düz koridorda en hızlı şüpheli; yakındakini duvar arkasından koklar, kaçanın izini sürer.', minus: 'Dönüşlerde ve kapılarda yavaşlar; et yemine koşar. Gözleri zayıftır; saldırmadan önce uluyarak kendini belli eder.', hint: 'Uzaktan uluma, duvarlarda tırnak izleri.',
    look: { g: 'm', skin: '#5a4a3a', hs: 'afro', hair: '#2a2018', shirt: '#3a2e22', pants: '#2a2018', hat: null, es: 'sharp', ms: 'teeth' } },
  dehliz: { n: 'Dehliz', e: '🕳️', kind: 'Canavar', cls: 'm', ev: ['D', 'S', 'P'], speed: { patrol: 1.5, chase: 3.5, inv: 2.4 }, doorT: 0.5, checkHide: 0.3, vents: 1,
    plus: 'Havalandırmadan geçip başka bir odada çıkar. Kördür ama yerdeki adımları çok uzaktan hisseder.', minus: 'Açık alanda hantal; alarma koşar. Eğilerek ya da sessiz ayakkabıyla yürüyeni hissetmez; seni kaybedince havalandırmaya kaçar.', hint: 'Duvarların içinden sürtünme sesi.',
    look: { g: 'm', skin: '#6a7a5a', hs: 'bald', hair: '#000000', shirt: '#3a4a2a', pants: '#2a3a1a', hat: null, es: 'sharp', ms: 'teeth' } },
  acgozlu: { n: 'Aç Gözlü', e: '👃', kind: 'Canavar', cls: 'm', ev: ['A', 'K', 'P'], speed: { patrol: 1.6, chase: 3.6, inv: 2.6 }, doorT: 0.6, checkHide: 0.35, smell: 1,
    plus: 'Koku alır; saklananı koklayarak bulur, korkanı daha uzaktan sezer.', minus: 'Koku spreyi izini kaybettirir; et yemine dayanamaz. Gözleri çok zayıftır; avıyla oynar, saldırmadan önce çevrende dolaşır.', hint: 'Soluma ve koklama sesi, kayıpların yanında yemek artıkları.',
    look: { g: 'm', skin: '#8a6a5a', hs: 'buzz', hair: '#3a2a1a', shirt: '#5a3a2a', pants: '#3a2a1a', hat: null, es: 'round', ms: 'teeth', apron: '#6a5a4a' } }
};
/* her şüphelinin duyuları
   fov: görüş yarı açısı (radyan) · range: görüş menzili · hear: sese duyarlılık (×) · step: ayak sesine duyarlılık (×)
   blind: göremez, sesle/titreşimle bulur · deaf: hiçbir şey duymaz · light: sadece ışığı görür · smell: koku menzili */
const SENSES = {
  kasap: { fov: 0.7, range: 7, hear: 1.3 },
  takipci: { fov: 1.22, range: 10, hear: 0.6 },
  kuklaci: { fov: 0.95, range: 8.5, hear: 1 },
  fisilti: { blind: 1, hear: 1.6 },
  gurultucu: { fov: 0.95, range: 8.5, hear: 1 },
  gelin: { fov: 0.95, range: 8.5, hear: 1 },
  karanlik: { light: 1, deaf: 1 },
  pence: { fov: 0.95, range: 6, hear: 1.3, smell: 3 },
  dehliz: { blind: 1, hear: 0.5, step: 2 },
  acgozlu: { fov: 0.95, range: 5, hear: 1, smell: 3, smellFear: 4 }
};
for (const k in SENSES) SUSPECTS[k].sense = SENSES[k];
const SUSPECT_IDS = Object.keys(SUSPECTS);

/* =================== YAN GÖREVLER =================== */
const CHALLENGES = {
  rescue_mate: { n: 'Yakalanan bir arkadaşını kurtar', multi: 1 }, photo_k: { n: 'Şüphelinin fotoğrafını çek' }, no_hide: { n: 'Hiç saklanmadan vakayı bitir' },
  fast: { n: '10 dakikadan kısa sürede kapat' }, trap: { n: 'Bir tuzağı şüpheliye yakalat' }, all_alive: { n: 'Bütün diri kayıpları kurtar' },
  all_ev: { n: 'Şüphelinin 3 kanıtını da bul' }, no_dead: { n: 'Ekipten kimse ölmesin' }, ritual: { n: 'Bir ritüel eşyası kullan' }
};

/* =================== ZORLUK =================== */
const DIFFS = [
  { n: 'Kolay', prep: 180, spd: 0.85, persons: 1, mult: 1 }, { n: 'Normal', prep: 120, spd: 1, persons: 2, mult: 1.5 },
  { n: 'Zor', prep: 60, spd: 1.12, persons: 3, mult: 2 }, { n: 'Kâbus', prep: 0, spd: 1.25, persons: 3, mult: 3 }
];
const MAPS = [
  { id: 'house', n: '🏚️ Terk Edilmiş Ev', open: true }, { id: 'camp', n: '🌲 Orman Kampı' }, { id: 'hospital', n: '🏥 Eski Hastane' },
  { id: 'school', n: '🏫 Kapanmış Okul' }, { id: 'farm', n: '🚜 Çiftlik Evi' }
];

/* =================== İSİMLER ve NOTLAR =================== */
const NAMES_M = ['Emre', 'Burak', 'Can', 'Mert', 'Kerem', 'Onur', 'Serkan', 'Tolga', 'Barış', 'Kaan', 'Umut', 'Hakan', 'Cem', 'Oğuz', 'Deniz'];
const NAMES_F = ['Elif', 'Zeynep', 'Ayşe', 'Selin', 'Ece', 'Derya', 'Gizem', 'Merve', 'Buse', 'İrem', 'Defne', 'Ceren', 'Pınar', 'Nazlı', 'Deniz'];
const SURN = ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Aydın', 'Öztürk', 'Arslan', 'Koç', 'Kurt', 'Özdemir', 'Polat', 'Erdem', 'Tekin'];
const LAST_SEEN = ['Gece yarısı eve girerken görüldü.', 'Telefonu en son bu adreste sinyal verdi.', 'Arkadaşlarıyla "cesaret oyunu" için buraya geldi.',
  'Kayıp köpeğini aramaya çıktı, geri dönmedi.', 'Evin eski sahibinin akrabası. Eşyaları toplamaya gelmişti.', 'Komşular çığlık duyduğunu söylüyor.'];
const WITNESS = {
  kasap: ['Komşu: "Geceleri ağır, sürüklenen adım sesleri duyuyorum."', 'Postacı: "Kapının önünde kurumuş kan gördüm sanki."'],
  fisilti: ['Komşu: "Işıklar kendi kendine yanıp sönüyor, kimse yaşamıyor orada."', 'Çocuk: "Pencerede beyaz elbiseli bir kadın vardı."'],
  pence: ['Komşu: "Köpeğim o evin yanından geçmek istemiyor."', 'Bekçi: "Bir hayvan ulumasıydı ama… çok büyüktü."'],
  takipci: ['Komşu: "Pencerede maskeli biri vardı, sonra kayboldu."', 'Kurye: "Biri beni sokağın sonuna kadar izledi, hiç ses çıkarmadan."'],
  kuklaci: ['Çocuk: "Bahçede ipe bağlı bebekler sallanıyordu."', 'Komşu: "Gece biri tıkırtıyla bir şeyler gerdi, tel gibi."'],
  gurultucu: ['Komşu: "Evden tabak kırılma sesleri geliyor, kimse yok ama."', 'Bekçi: "Kapılar kendi kendine çarpıyor."'],
  gelin: ['Yaşlı kadın: "Düğününde ölen bir gelin vardı o evde…"', 'Komşu: "Beyaz duvaklı bir kadın pencereden bakıyordu."'],
  karanlik: ['Elektrikçi: "Sigortada sorun yok ama ışıklar sürekli sönüyor."', 'Komşu: "O ev sokak lambası yanarken bile karanlık."'],
  dehliz: ['Tesisatçı: "Havalandırma borularında bir şey kıpırdıyordu."', 'Komşu: "Duvarların içinden sürtünme sesi geliyor."'],
  acgozlu: ['Kasap: "Biri her gece arka kapıma bıraktığım artıkları çalıyor."', 'Komşu: "Sanki bir şey burnunu çekerek dolaşıyor."']
};
const LOOK_RND = {
  skin: ['#f3c391', '#e8b48a', '#c98e62', '#8d5a3b', '#f6d2b0'], hair: ['#2a1a10', '#5a3418', '#a0683a', '#d8b860', '#111111', '#8a2a1a', '#cfcfcf'],
  shirt: ['#3498db', '#e67e22', '#27ae60', '#8e44ad', '#c0392b', '#16a085', '#7f8c8d', '#f1c40f', '#2c3e50', '#d35400'],
  pants: ['#3d5a8a', '#2c2c34', '#5a4a3a', '#4a3a5a', '#1d3a2a'], hsM: ['short', 'spiky', 'side', 'buzz', 'curly'], hsF: ['long', 'pony', 'bob', 'braid', 'wavy', 'bun']
};
