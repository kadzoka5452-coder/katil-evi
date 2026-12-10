'use strict';
/* =========================================================
   VERİ: sahneler (karavan + ev), eşya türleri, şüpheliler,
   kanıtlar, cihazlar, isimler, zorluk.
   Birim: karo (1 karo = 32 sanat pikseli)
   ========================================================= */
const R = 32; // sanat pikseli / karo

/* ---------- zemin kodları ----------
   x boşluk(geçilmez)  G uzak çimen(geçilmez)  g çimen  s kaldırım  r asfalt  p taş yol
   w ahşap  t fayans  c halı  d bahçe toprağı  # duvar  F çit  h çit-çalı  V karavan duvarı  */
const SOLID_GROUND = new Set(['x', 'G', '#', 'F', 'h', 'V']);
const OPAQUE_GROUND = new Set(['#', 'V']);

function makeGrid(w, h, ch) { return Array.from({ length: h }, () => Array(w).fill(ch)); }
function fillR(g, x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < g[0].length) g[y][x] = ch; }

/* =================== EV (ilk harita) =================== */
function buildHouse() {
  const W = 46, H = 36, g = makeGrid(W, H, 'G');
  fillR(g, 0, 0, W - 1, 1, 's');            // arka sokak kaldırımı
  fillR(g, 2, 2, 3, 26, 's'); fillR(g, 42, 2, 43, 26, 's'); // yan kaldırımlar
  fillR(g, 4, 2, 41, 26, 'g');              // bahçe
  fillR(g, 4, 2, 41, 2, 'F'); fillR(g, 4, 26, 41, 26, 'F'); fillR(g, 4, 2, 4, 26, 'F'); fillR(g, 41, 2, 41, 26, 'F');
  fillR(g, 22, 26, 23, 26, 'p');            // bahçe kapısı
  fillR(g, 0, 27, W - 1, 27, 's');          // ön kaldırım
  fillR(g, 0, 28, W - 1, 31, 'r');          // yol
  fillR(g, 0, 32, W - 1, 32, 's');
  fillR(g, 35, 10, 39, 15, 'd');            // sebze tarhı
  fillR(g, 5, 25, 19, 25, 'h'); fillR(g, 26, 25, 40, 25, 'h'); g[25][9] = 'g'; g[25][32] = 'g'; // çalı çit (aralıklı)
  // ev
  fillR(g, 11, 6, 34, 20, '#');
  fillR(g, 12, 7, 17, 12, 'w'); fillR(g, 12, 14, 17, 19, 't');
  fillR(g, 19, 7, 26, 10, 't'); fillR(g, 19, 12, 26, 19, 'w'); fillR(g, 21, 11, 24, 11, 'w');
  fillR(g, 28, 7, 33, 12, 'w'); fillR(g, 28, 14, 33, 19, 't');
  for (const [x, y] of [[18, 12], [18, 16], [27, 12], [27, 16], [22, 20], [24, 6]]) g[y][x] = 'w';
  fillR(g, 22, 21, 23, 25, 'p');            // giriş yolu
  const O = [];
  const add = (t, x, y, w = 1, h = 1, p = {}) => { O.push({ t, x, y, w, h, ...p }); return O.length - 1; };
  // kapılar
  add('door', 18, 12, 1, 1, { v: 1 }); add('door', 18, 16, 1, 1, { v: 1 }); add('door', 27, 12, 1, 1, { v: 1 }); add('door', 27, 16, 1, 1, { v: 1 });
  add('door', 22, 20, 1, 1, { front: 1 }); add('door', 24, 6, 1, 1, { back: 1 });
  // pencereler
  for (const [x, y] of [[14, 6], [30, 6], [14, 20], [30, 20], [20, 6], [11, 9], [34, 9], [11, 17], [34, 17]]) add('window', x, y);
  // sol yatak odası (oda 0)
  add('rug', 14, 10, 3, 2); add('bed', 12, 8, 3, 2, { col: '#2c3e6b' }); add('nightstand', 12, 7); add('nightstand', 12, 10);
  add('wardrobe', 17, 7, 1, 2); add('dresser', 14, 12, 2, 1); add('switch', 18, 11, 1, 1, { room: 0 });
  // sol banyo (oda 1)
  add('toilet', 13, 14); add('sink', 15, 14); add('shower', 12, 17, 1, 2); add('bathmat', 14, 18, 2, 1); add('switch', 18, 15, 1, 1, { room: 1 });
  add('cabinet', 16, 19);
  // mutfak (oda 2)
  add('fridge', 19, 7); add('stove', 20, 7); add('counter', 21, 7); add('sink', 22, 7, 1, 1, { kitchen: 1 }); add('counter', 23, 7);
  add('counter', 25, 7); add('counter', 26, 7); add('table', 22, 9, 2, 1); add('chair', 21, 9); add('chair', 24, 9); add('switch', 19, 11, 1, 1, { room: 2 });
  // salon (oda 3)
  add('rug', 21, 15, 4, 3, { col: '#4a2a2a' }); add('sofa', 21, 13, 3, 1); add('ctable', 22, 16, 2, 1); add('armchair', 25, 16);
  add('tvunit', 19, 17, 1, 2); add('plant', 19, 13); add('floorlamp', 26, 19); add('shelf', 26, 14); add('switch', 21, 20, 1, 1, { room: 3 });
  // sağ yatak odası (oda 4)
  add('rug', 28, 10, 3, 2, { col: '#3a4a3a' }); add('bed', 31, 8, 3, 2, { col: '#d8c8a8', right: 1 }); add('nightstand', 33, 7); add('nightstand', 33, 10);
  add('wardrobe', 28, 7, 1, 2); add('dresser', 30, 12, 2, 1); add('switch', 27, 11, 1, 1, { room: 4 });
  // sağ banyo (oda 5)
  add('toilet', 32, 14); add('sink', 30, 14); add('shower', 33, 17, 1, 2); add('bathmat', 30, 18, 2, 1); add('switch', 27, 15, 1, 1, { room: 5 });
  add('cabinet', 28, 19);
  // dış duvarda sigorta kutusu
  add('fusebox', 11, 14);
  // bahçe
  add('tree', 6, 4); add('tree', 9, 3); add('tree', 38, 21); add('tree', 6, 21); add('tree', 39, 7);
  add('bush', 7, 13); add('bush', 8, 17); add('bush', 36, 23); add('bush', 15, 23); add('bush', 29, 4);
  for (const [x, y] of [[7, 9], [9, 11], [13, 4], [16, 3], [26, 23], [28, 22], [10, 23], [18, 22], [32, 8], [6, 16]]) add('flowers', x, y);
  add('mower', 33, 4); add('clpost', 24, 3); add('clpost', 30, 3); add('clothes', 25, 3, 5, 1);
  add('doghouse', 36, 4, 2, 2); add('dig', 37, 12); add('trash', 37, 18); add('bench', 29, 23, 2, 1);
  add('porchlamp', 21, 22); add('porchlamp', 24, 22);
  add('mailbox', 20, 27); add('streetlamp', 8, 27); add('streetlamp', 37, 27); add('streetlamp', 8, 32, 1, 1, { far: 1 }); add('streetlamp', 37, 32, 1, 1, { far: 1 });
  add('car', 5, 29, 3, 2); add('drain', 12, 28); add('drain', 33, 28);
  const caravan = add('caravan', 16, 28, 12, 4); add('vandoor', 22, 28);
  const ROOMS = [
    { n: 'Yatak Odası', x0: 12, y0: 7, x1: 17, y1: 12 }, { n: 'Banyo', x0: 12, y0: 14, x1: 17, y1: 19 }, { n: 'Mutfak', x0: 19, y0: 7, x1: 26, y1: 10 },
    { n: 'Salon', x0: 19, y0: 11, x1: 26, y1: 19 }, { n: 'Misafir Odası', x0: 28, y0: 7, x1: 33, y1: 12 }, { n: 'Küçük Banyo', x0: 28, y0: 14, x1: 33, y1: 19 }
  ];
  return { id: 'house', name: 'Terk Edilmiş Ev', addr: 'Ihlamur Sokak No:13', w: W, h: H, g, O, ROOMS, indoor: { x0: 11, y0: 6, x1: 34, y1: 20 }, outdoor: true, spawn: { x: 22.5, y: 27.4 }, caravan, entry: { x: 22.5, y: 26.5 } };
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
  add('rug', 6, 4, 6, 3, { col: '#5a1e1e' }); add('rack', 11, 7, 2, 1); add('mirror', 1, 4, 1, 1);
  add('vanexit', 8, 8);
  return { id: 'van', name: 'Karavan', w: W, h: H, g, O, ROOMS: [], van: true, spawn: { x: 8.5, y: 6.5 }, exitIn: { x: 8.5, y: 7.3 } };
}

/* =================== EŞYA TÜRLERİ ===================
   solid: geçilmez · low: alçak (eğilince altına girilir, arkasında saklanma) · op: görüşü keser
   hide: saklanma yeri etiketi · search: aranabilir · wall: duvara asılı (duvar karosunda)  */
const OT = {
  door: { solid: 1, op: 1 }, window: { wall: 1 }, switch: { wall: 1 }, fusebox: { wall: 1 },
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
  console: { solid: 1 }, extinguisher: { solid: 1 }, vwindow: { wall: 1 }, vsofa: { solid: 1 }, rack: { solid: 1 }, mirror: { wall: 1 }, vanexit: { wall: 1 }
};

/* =================== KANITLAR ve EŞYALAR =================== */
const EVID = {
  A: { n: 'Kanlı Ayak İzi', e: '👣', dev: 'uv' }, K: { n: 'Gizli Kan', e: '🩸', dev: 'lum' }, S: { n: 'Dondurucu Soğuk', e: '❄️', dev: 'termo' },
  F: { n: 'Fısıltı', e: '📻', dev: 'radyo' }, P: { n: 'Pusula Sapması', e: '🧭', dev: 'pusula' }, D: { n: 'Kıl / Pençe Delili', e: '🦴', dev: 'kit' }, B: { n: 'Kayıt Bozulması', e: '📹', dev: 'video' }
};
// cat: dev (bir kez alınır, kalıcı) · boost (takviye, tek kullanım) · ritual · trap   place: yere konur
const ITEMS = {
  uv: { n: 'UV Fener', e: '🔦', cat: 'dev', p: 0, d: 'Mor ışığı gizli ayak izlerini gösterir.' },
  lum: { n: 'Luminol Spreyi', e: '🧴', cat: 'dev', p: 0, d: 'Sık: silinmiş kan lekeleri parlar.', use: 'Sık' },
  termo: { n: 'Termometre', e: '🌡️', cat: 'dev', p: 0, d: 'Odanın sıcaklığını ölçer. Sıfırın altı = kanıt.' },
  radyo: { n: 'Ruh Radyosu', e: '📻', cat: 'dev', p: 0, d: 'Seslen: bir şey cevap verebilir…', use: 'Seslen' },
  pusula: { n: 'Pusula', e: '🧭', cat: 'dev', p: 0, d: 'Bir şey yakındaysa iğne çıldırır.' },
  kamera: { n: 'Fotoğraf Makinesi', e: '📷', cat: 'dev', p: 0, d: 'Ceset ya da şüphelinin fotoğrafı = ek para.', use: 'Çek' },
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
const START_OWN = { uv: 1, lum: 1, termo: 1, radyo: 1, pusula: 1, kamera: 1 };
const CATS = { dev: '🔬 Kanıt cihazları', boost: '⚡ Takviyeler', ritual: '🕯️ Ritüel eşyaları', trap: '🪤 Tuzaklar' };

/* =================== ŞÜPHELİLER (10 tür) ===================
   cls: h insan · g ruh · m canavar   walls: duvardan geçer   */
const SUSPECTS = {
  kasap: { n: 'Kasap', e: '🔪', kind: 'İnsan', cls: 'h', ev: ['A', 'K', 'D'], speed: { patrol: 1.6, chase: 3.25, inv: 2.3 }, doorT: 0.9, checkHide: 0.45,
    plus: 'Kapıları kırar, saklanma yerlerine sık bakar.', minus: 'Yavaş; koşanı uzun kovalayamaz.', hint: 'Ağır, gürültülü adım sesleri.',
    look: { g: 'm', skin: '#e9e4da', hs: 'bald', hair: '#111111', shirt: '#3a2a22', pants: '#1c1814', hat: null, es: 'dot', ms: 'flat', apron: '#8a7a6a', scar: true } },
  takipci: { n: 'Takipçi', e: '🎭', kind: 'İnsan', cls: 'h', ev: ['A', 'K', 'B'], speed: { patrol: 1.5, chase: 3.4, inv: 2.4 }, doorT: 0.4, checkHide: 0.35, quiet: 1,
    plus: 'Adımları duyulmaz; kalp atışı uyarısı çok geç başlar.', minus: 'Ayı kapanına kolayca düşer, uzun süre kurtulamaz.', hint: 'Kayıtta görüntü bir anlığına donar.',
    look: { g: 'm', skin: '#f4f4f0', hs: 'short', hair: '#1a1a1a', shirt: '#26262c', pants: '#18181c', hat: null, es: 'dot', ms: 'flat', top: 'jacket', top2: '#121216' } },
  kuklaci: { n: 'Kuklacı', e: '🧵', kind: 'İnsan', cls: 'h', ev: ['A', 'D', 'B'], speed: { patrol: 1.5, chase: 3.2, inv: 2.2 }, doorT: 0.6, checkHide: 0.3,
    plus: 'Evin içine kendi gürültü tellerini kurar.', minus: 'Fener ışığı gözünü alır, bir an duraksar.', hint: 'Yerde iplerle bağlanmış garip bebekler.',
    look: { g: 'm', skin: '#dcc8b0', hs: 'side', hair: '#4a3a2a', shirt: '#5a2a4a', pants: '#2a1a2a', hat: null, es: 'round', ms: 'grin', top: 'vest', top2: '#2a1a1a' } },
  fisilti: { n: 'Fısıltı', e: '👻', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'F', 'B'], speed: { patrol: 1.4, chase: 3.35, inv: 2.2 }, doorT: 0, checkHide: 0.25,
    plus: 'Duvarlardan geçer, çoğu zaman görünmezdir.', minus: 'Tuz çizgisini geçemez; ritüel mumuna yaklaşamaz.', hint: 'Kulağına adını fısıldar, ışıklar titrer.',
    look: { g: 'f', skin: '#cfd8e0', hs: 'long', hair: '#0c0c10', shirt: '#dfe6ea', pants: '#dfe6ea', dress: true, hat: null, es: 'dot', ms: 'o' } },
  gurultucu: { n: 'Gürültücü', e: '🪑', kind: 'Ruh', cls: 'g', walls: true, ev: ['F', 'P', 'B'], speed: { patrol: 1.5, chase: 3.2, inv: 2.3 }, doorT: 0, checkHide: 0.2,
    plus: 'Eşya fırlatır; isabet edince sersemletir.', minus: 'Her fırlatma yerini belli eder; kutsanmış su onu uzun süre susturur.', hint: 'Eşyalar kendi kendine düşer, kapılar çarpar.',
    look: { g: 'm', skin: '#c8d0d8', hs: 'spiky', hair: '#3a3a4a', shirt: '#8a8a9a', pants: '#5a5a6a', hat: null, es: 'dot', ms: 'o' } },
  gelin: { n: 'Yaslı Gelin', e: '👰', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'K', 'F'], speed: { patrol: 1.4, chase: 3.45, inv: 2.3 }, doorT: 0, checkHide: 0.2,
    plus: 'Bir kişiyi seçer ve sadece onu amansızca kovalar.', minus: 'Hedefi saklanınca kimseyi göremez; aynayı görünce kaçar.', hint: 'Hedef seçtiği kişinin ekranında beyaz pus.',
    look: { g: 'f', skin: '#ecebf0', hs: 'long', hair: '#141414', shirt: '#f8f8f8', pants: '#f8f8f8', dress: true, hat: null, es: 'sleepy', ms: 'sad' } },
  karanlik: { n: 'Karanlık', e: '🌑', kind: 'Ruh', cls: 'g', walls: true, ev: ['S', 'P', 'B'], speed: { patrol: 1.4, chase: 3.1, inv: 2.2 }, doorT: 0, checkHide: 0.25,
    plus: 'Işıkları söndürür, karanlıkta çok hızlanır.', minus: 'Fenerin tam ışığı doğrudan tutulursa yavaşlar.', hint: 'Girdiği odanın ışığı titrer, fener pili hızla biter.',
    look: { g: 'm', skin: '#16161c', hs: 'bald', hair: '#000000', shirt: '#0a0a0e', pants: '#0a0a0e', hat: null, es: 'dot', ms: 'flat' } },
  pence: { n: 'Pençe', e: '🐺', kind: 'Canavar', cls: 'm', ev: ['A', 'D', 'P'], speed: { patrol: 1.8, chase: 4.15, inv: 2.8 }, doorT: 0.35, checkHide: 0.3, turnSlow: 1,
    plus: 'Düz koridorda en hızlı şüpheli.', minus: 'Dönüşlerde ve kapılarda yavaşlar; et yemine koşar.', hint: 'Uzaktan uluma, duvarlarda tırnak izleri.',
    look: { g: 'm', skin: '#5a4a3a', hs: 'afro', hair: '#2a2018', shirt: '#3a2e22', pants: '#2a2018', hat: null, es: 'sharp', ms: 'teeth' } },
  dehliz: { n: 'Dehliz', e: '🕳️', kind: 'Canavar', cls: 'm', ev: ['D', 'S', 'P'], speed: { patrol: 1.5, chase: 3.5, inv: 2.4 }, doorT: 0.5, checkHide: 0.3, vents: 1,
    plus: 'Havalandırmadan geçip başka bir odada çıkar.', minus: 'Açık alanda hantal; alarma koşar.', hint: 'Duvarların içinden sürtünme sesi.',
    look: { g: 'm', skin: '#6a7a5a', hs: 'bald', hair: '#000000', shirt: '#3a4a2a', pants: '#2a3a1a', hat: null, es: 'sharp', ms: 'teeth' } },
  acgozlu: { n: 'Aç Gözlü', e: '👃', kind: 'Canavar', cls: 'm', ev: ['A', 'K', 'P'], speed: { patrol: 1.6, chase: 3.6, inv: 2.6 }, doorT: 0.6, checkHide: 0.35, smell: 1,
    plus: 'Koku alır; saklananı koklayarak bulur.', minus: 'Koku spreyi izini kaybettirir; et yemine dayanamaz.', hint: 'Soluma ve koklama sesi, kayıpların yanında yemek artıkları.',
    look: { g: 'm', skin: '#8a6a5a', hs: 'buzz', hair: '#3a2a1a', shirt: '#5a3a2a', pants: '#3a2a1a', hat: null, es: 'round', ms: 'teeth', apron: '#6a5a4a' } }
};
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
