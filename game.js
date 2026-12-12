'use strict';
/* =========================================================
   OYUN MANTIĞI (oda sahibinde çalışır): şüpheli yapay zekâsı,
   eylemler, kanıtlar, tuzak ve ritüeller, kayıp kişiler,
   vaka akışı, yan görevler, ödül.
   ========================================================= */
const PR = 0.3, KR = 0.36;
const DEFAULT_LOOKS = [
  { g: 'm', skin: '#f3c391', hs: 'short', hair: '#5a3418', shirt: '#3498db', pants: '#3d5a8a', hat: null },
  { g: 'f', skin: '#e8b48a', hs: 'pony', hair: '#2a1a10', shirt: '#e67e22', pants: '#4a3a5a', hat: null },
  { g: 'm', skin: '#c98e62', hs: 'curly', hair: '#111111', shirt: '#27ae60', pants: '#2c2c34', hat: null },
  { g: 'f', skin: '#f6d2b0', hs: 'bob', hair: '#a0683a', shirt: '#8e44ad', pants: '#3d5a8a', hat: null }
];
const HS = () => SC.house;
const sus = () => G && G.C ? SUSPECTS[G.C.type] : null;
const hasEv = k => !!(G && G.C && SUSPECTS[G.C.type].ev.includes(k));
// hava durumu (yalnızca görüntü ve ses, oynanışı etkilemez): vaka başında oda sahibi seçer, herkese gönderilir
const WX = { acik: { n: 'Açık', i: '' }, yagmur: { n: 'Yağmur', i: '🌧' }, firtina: { n: 'Fırtına', i: '⛈' }, kar: { n: 'Kar', i: '❄' }, sis: { n: 'Sis', i: '🌫' } };
function pickWx() { const r = Math.random(); return r < 0.35 ? 'acik' : r < 0.6 ? 'yagmur' : r < 0.8 ? 'sis' : r < 0.9 ? 'kar' : 'firtina'; }
const wxNow = () => (G && G.C && WX[G.C.wx] ? G.C.wx : 'acik');
const isGhost = () => sus() && sus().cls === 'g';

function hostEvent(e) { G.evq.push(e); handleEvent(e); }
function addNoise(x, y, r, id, step) { G.noises.push({ x, y, r, id, step }); } // id: sesi çıkaran oyuncu, step: ayak sesi (titreşim)
function addEv(k, by) {
  if (!hasEv(k) || G.evidence.has(k)) return false;
  G.evidence.add(k); hostEvent({ e: 'ev', k, by }); return true;
}
const housePlayers = () => G.players.filter(p => active(p) && p.scene === 'house');

/* ---------------- ŞÜPHELİ ---------------- */
function lowAt(s, x, y) { const tx = Math.floor(x), ty = Math.floor(y); return inB(s, tx, ty) && !!s.low[ty * s.w + tx]; }
// kovalamaya girmiş durumlar (her şüphelinin kendi tarzı)
const K_ENG = new Set(['chase', 'stalk', 'howl', 'harass', 'circle', 'pause']);
function kSees(K, p) {
  if (p.scene !== 'house' || !active(p) || p.hid >= 0) return false;
  if (G.C.type === 'gelin' && K.bride !== p.id) return false;
  const X = sus().sense || {}; if (X.blind) return false; // kör: sadece sesle bulur
  const s = HS(), d = dist(K, p);
  let range, fov = X.fov ?? 0.95;
  if (X.light) { // sadece ışığı görür: feneri ona dönükse çok uzaktan, değilse sadece yakındaki parıltıyı
    const facing = p.lt !== 0 && Math.abs(angDiff(Math.atan2(K.y - p.y, K.x - p.x), p.dir)) < 0.6;
    range = facing ? 12 : p.lt === 0 ? 1.5 : 3; fov = 1.4; if (p.cr && lowAt(s, p.x, p.y)) range = 1.5;
  }
  else {
    range = (X.range ?? 8.5) * (1 + (1 - (p.fear ?? 100) / 100) * 0.3);
    if (p.cr) { range = Math.min(range, 5); if (lowAt(s, p.x, p.y)) range = 1.5; else if (coverBetween(s, K.x, K.y, p.x, p.y)) range = Math.min(range, 2.4); }
  }
  if (d > range) return false;
  const diff = Math.abs(angDiff(Math.atan2(p.y - K.y, p.x - K.x), K.dir));
  const ok = diff < fov || d < 1.6 || (K_ENG.has(K.state) && d < 5);
  return ok && los(s, K.x, K.y, p.x, p.y);
}
function kFloors() { const s = HS(), Y = s.yard; return s._kf || (s._kf = s.floors.filter(f => f.x >= Y.x0 && f.x <= Y.x1 && f.y >= Y.y0 && f.y <= Y.y1)); }
// şüphelinin girebileceği yer mi (kilitli oda açılana kadar sadece ruhlar girer)
function kCanRoom(ri) { if (ri < 0) return true; const R = HS().ROOMS[ri]; if (R.base) return false; if (!R.lock || sus().walls) return true; return roomUnlocked(ri); }
function roomUnlocked(ri) { const s = HS(), R = s.ROOMS[ri]; return s.O.some((o, k) => o.t === 'door' && o.lock && G.unlocked[k] && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => roomAt(s, o.x + 0.5 + dx, o.y + 0.5 + dy) === ri)); }
const kFloorsOK = () => kFloors().filter(f => kCanRoom(roomAt(HS(), f.x + 0.5, f.y + 0.5)));
function pickPatrol(far) {
  const K = G.C.K, s = HS(), F = kFloorsOK();
  const alive = housePlayers();
  if (!far && G.hunt && alive.length && Math.random() < 0.4) {
    alive.sort((a, b) => (a.fear ?? 100) - (b.fear ?? 100)); // korkan oyuncu daha çok hedeflenir
    const p = Math.random() < 0.65 ? alive[0] : pick(alive), near = F.filter(f => Math.abs(f.x - p.x) < 6 && Math.abs(f.y - p.y) < 6);
    if (near.length) { const f = pick(near); return { x: f.x + 0.5, y: f.y + 0.5 }; }
  }
  for (let i = 0; i < 40; i++) {
    const f = pick(F), g = { x: f.x + 0.5, y: f.y + 0.5 };
    if (!isIndoor(s, g.x, g.y) && Math.random() < 0.7) continue;
    if (dist(g, K) > (far ? 10 : 5)) return g;
  }
  const f = pick(F); return { x: f.x + 0.5, y: f.y + 0.5 };
}
function randomNear(c, r) {
  const s = HS(), inBase = c.x < s.yard.x0, F = inBase ? s.floors.filter(f => f.x < s.yard.x0 && f.y < s.h - 1) : kFloorsOK(), near = F.filter(f => Math.abs(f.x + 0.5 - c.x) < r && Math.abs(f.y + 0.5 - c.y) < r);
  const f = near.length ? pick(near) : pick(F); return { x: f.x + 0.5, y: f.y + 0.5 };
}
// ruhları durduran tuz / mum
function ritualBlock(x0, y0, x1, y1) {
  for (const it of G.placed) {
    const r = it.k === 'tuz' ? 0.75 : it.k === 'mum' ? 3 : 0; if (!r) continue;
    const d1 = Math.hypot(x1 - it.x, y1 - it.y); if (d1 < r && d1 < Math.hypot(x0 - it.x, y0 - it.y)) return it;
  }
  return null;
}
function kGo(K, goal, spd, dt) {
  if (!goal) { K.moving = false; return; }
  const s = HS(), S = sus(), ghost = !!S.walls && !K.drag, mode = ghost ? 'g' : 'k', cmode = ghost ? 'g' : 'kc'; // sürüklerken ruhlar da duvardan geçmez (oyuncu duvara girmesin)
  if (K.doorWait > 0) { K.doorWait -= dt; K.moving = false; if (K.doorWait <= 0 && K.doorK >= 0) { G.doors['house' + K.doorK] = true; hostEvent({ e: 'kdoor', i: K.doorK }); } return; }
  let tx = goal.x, ty = goal.y;
  if (!walkLine(s, K.x, K.y, goal.x, goal.y, KR, cmode)) {
    K.repath -= dt;
    if (!K.path || K.repath <= 0 || K.path.goal !== goal) { K.path = bfs(s, Math.floor(K.x), Math.floor(K.y), Math.floor(goal.x), Math.floor(goal.y), mode); K.repath = 0.4; if (K.path) K.path.goal = goal; }
    const P = K.path;
    if (P && P.length) {
      for (let i = 0; i < 4 && P.length > 1 && walkLine(s, K.x, K.y, P[1].x, P[1].y, KR, cmode); i++) P.shift();
      if (P.length && Math.hypot(P[0].x - K.x, P[0].y - K.y) < 0.15) P.shift();
      if (P.length) { tx = P[0].x; ty = P[0].y; }
    }
  }
  const dx = tx - K.x, dy = ty - K.y, d = Math.hypot(dx, dy);
  if (d < 0.02) { K.moving = false; return; }
  if (!ghost) {
    const ax = Math.floor(K.x + dx / d * 0.7), ay = Math.floor(K.y + dy / d * 0.7);
    if (inB(s, ax, ay)) { const di = s.door[ay * s.w + ax]; if (di >= 0 && !doorOpen(s, di) && !doorLocked(s, di)) { K.doorWait = S.doorT + 0.15; K.doorK = di; K.moving = false; return; } }
  }
  const want = Math.atan2(dy, dx);
  if (S.turnSlow) spd *= 1 - 0.45 * Math.min(1, Math.abs(angDiff(want, K.dir)) / 1.4);
  spd *= K.slow;
  const step = Math.min(d, spd * dt), ox = K.x, oy = K.y;
  if (ghost) {
    const blk = ritualBlock(K.x, K.y, K.x + dx / d * step * 3, K.y + dy / d * step * 3);
    if (blk) { K.moving = false; K.stuck += dt; if (!blk.hitT || G.t - blk.hitT > 4) { blk.hitT = G.t; hostEvent({ e: 'blocked', k: blk.k, x: blk.x, y: blk.y }); } if (K.state === 'chase' || K.stuck > 1) { K.state = 'look'; K.timer = 1.5; K.goal = null; K.path = null; K.stuck = 0; } return; }
  }
  moveC(s, K, dx / d * step, dy / d * step, KR, cmode);
  K.dir = lerpAng(K.dir, want, dt * (S.turnSlow ? 5 : 8));
  const moved = Math.hypot(K.x - ox, K.y - oy);
  K.moving = moved > 0.002; K.pspd = moved / Math.max(dt, 1e-4);
  if (hasEv('A') && moved > 0) { K.fpAcc += moved; if (K.fpAcc > 0.55) { K.fpAcc = 0; K.fpL = !K.fpL; G.fps.push([r2(K.x + Math.cos(K.dir + Math.PI / 2) * (K.fpL ? 0.1 : -0.1)), r2(K.y + Math.sin(K.dir + Math.PI / 2) * (K.fpL ? 0.1 : -0.1)), r2(K.dir)]); if (G.fps.length > 160) G.fps.shift(); } }
  if (moved < step * 0.3) { K.stuck += dt; if (K.stuck > 0.6) K.path = null; if (K.stuck > 2) { K.stuck = 0; if (K.state !== 'chase') { K.goal = null; K.state = 'patrol'; } } }
  else K.stuck = 0;
}
// oyuncunun feneri şüpheliye doğrudan tutuluyor mu
function litBy(K, R) { return housePlayers().some(p => p.hid < 0 && dist(p, K) < R && Math.abs(angDiff(Math.atan2(K.y - p.y, K.x - p.x), p.dir)) < 0.45 && los(HS(), p.x, p.y, K.x, K.y)); }
function kSpecial(dt) {
  const C = G.C, K = C.K, s = HS(), type = C.type, hunt = G.hunt;
  K.slow = 1; K.flashCD = Math.max(0, K.flashCD - dt);
  // ipucu olayları (sessiz evrede davranış ipuçları)
  K.clueT -= dt;
  if (K.clueT <= 0) { K.clueT = 16 + Math.random() * 14; hostEvent({ e: 'clue', k: type, x: r2(K.x), y: r2(K.y) }); if (type === 'karanlik') { G.flickT = 1.2; } }
  if (G.flickT > 0) { G.flickT -= dt; G.flick = Math.random() < 0.5; }
  if (type === 'karanlik') {
    if (ambientAt(s, K.x, K.y) < 0.3) K.slow = 1.3;
    if (litBy(K, 4)) K.slow = 0.45;
    const ri = roomAt(s, K.x, K.y);
    if (hunt && ri >= 0 && G.lights[ri] && (ri === K.darkRoom || Math.random() < dt * 0.5)) { if (ri === K.darkRoom) K.darkRoom = -1; G.lights[ri] = false; hostEvent({ e: 'light', r: ri, on: 0, k: 1 }); }
  }
  if (type === 'kuklaci' && hunt && K.state === 'chase' && K.flashCD <= 0 && litBy(K, 3)) { K.stun = 1.2; K.flashCD = 7; hostEvent({ e: 'blind', x: r2(K.x), y: r2(K.y) }); }
  if (type === 'dehliz') {
    if (!isIndoor(s, K.x, K.y)) K.slow = 0.7;
    if (K.state !== 'chase') { K.ventT -= dt; if (K.ventT <= 0) { K.ventT = 20 + Math.random() * 15; const ri = roomAt(s, K.x, K.y), rooms = s.ROOMS.map((r, i) => i).filter(i => i !== ri && !s.ROOMS[i].hall && kCanRoom(i)), r = s.ROOMS[pick(rooms)]; const F = kFloors().filter(f => f.x >= r.x0 && f.x <= r.x1 && f.y >= r.y0 && f.y <= r.y1); if (F.length) { hostEvent({ e: 'vent', x: r2(K.x), y: r2(K.y) }); const f = pick(F); K.x = f.x + 0.5; K.y = f.y + 0.5; K.path = null; K.goal = null; } } }
  }
  if (type === 'gurultucu' && hunt) {
    K.throwT -= dt;
    if (K.throwT <= 0) {
      K.throwT = K.state === 'harass' ? 2.5 : 4 + Math.random() * 3;
      const t = housePlayers().filter(p => p.hid < 0 && dist(p, K) < 6 && los(s, K.x, K.y, p.x, p.y)).sort((a, b) => dist(a, K) - dist(b, K))[0];
      if (t) { hostEvent({ e: 'throw', id: t.id, x: r2(K.x), y: r2(K.y) }); addNoise(K.x, K.y, 6); if (t.id === K.target) K.hits = (K.hits || 0) + 1; }
    }
  }
  if (type === 'acgozlu' && hunt && K.state === 'patrol') {
    K.hc -= dt * 0.5;
    const h = G.players.find(p => p.hid >= 0 && active(p) && p.scene === 'house' && !(p.scentT > G.t) && objRectDist(s.O[p.hid], K.x, K.y) < 4.5);
    if (h && Math.random() < dt * 0.5) { K.state = 'check'; K.checkSpot = h.hid; K.goal = null; K.timer = -1; hostEvent({ e: 'sniff', x: r2(K.x), y: r2(K.y) }); }
  }
}
// yere konan tuzak ve ritüel eşyaları
function placedUpdate(dt) {
  const C = G.C, K = C.K, S = sus(), cls = S.cls;
  for (let i = G.placed.length - 1; i >= 0; i--) {
    const it = G.placed[i], d = dist(K, it), rm = () => G.placed.splice(i, 1);
    if (it.t !== undefined) it.t -= dt;
    switch (it.k) {
      case 'kapan': if (cls !== 'g' && d < 0.55 && K.stun <= 0) { K.stun = C.type === 'takipci' ? 12 : 6; K.state = 'patrol'; K.goal = null; G.trapHit = true; hostEvent({ e: 'trapped', x: it.x, y: it.y }); rm(); } break;
      case 'et':
        if (it.t <= 0) { rm(); break; }
        if (cls === 'm' && K.state !== 'chase' && d < 12) { K.state = 'bait'; K.goal = { x: it.x, y: it.y }; K.bait = it.id; }
        if (cls === 'm' && d < 0.6) { K.stun = 5; K.state = 'patrol'; K.goal = null; G.trapHit = true; hostEvent({ e: 'eat', x: it.x, y: it.y }); rm(); }
        break;
      case 'alarm':
        if (it.t < 8 && !it.rang) { it.rang = 1; hostEvent({ e: 'alarm', x: it.x, y: it.y }); }
        if (it.t < 8) { it.nt = (it.nt || 0) - dt; if (it.nt <= 0) { it.nt = 0.5; addNoise(it.x, it.y, C.type === 'dehliz' ? 22 : 12); } }
        if (it.t <= 0) rm();
        break;
      case 'tel': it.cd = (it.cd || 0) - dt; if (d < 0.7 && it.cd <= 0) { it.cd = 6; hostEvent({ e: 'wire', x: it.x, y: it.y }); } break;
      case 'ktel': { const p = housePlayers().find(p => dist(p, it) < 0.5); if (p) { addNoise(it.x, it.y, 10); hostEvent({ e: 'ktel', id: p.id, x: it.x, y: it.y }); rm(); } break; }
      case 'mum': if (it.t <= 0) rm(); break;
      case 'muhur': if (cls === 'g' && d < 0.8) { K.stun = 8; K.state = 'patrol'; K.goal = null; G.trapHit = true; hostEvent({ e: 'sealed', x: it.x, y: it.y }); rm(); } break;
    }
  }
}
// şüpheli birini fark edince: tarzına göre başlar
function kEngage(K, p) {
  const T = G.C.type; K.target = p.id; K.seenT = G.t; K.lastSeen = { x: p.x, y: p.y }; K.path = null;
  if (T === 'takipci' && !(K.stalkCD > G.t)) { K.state = 'stalk'; K.timer = 3; hostEvent({ e: 'stalk', id: p.id }); return; }
  if (T === 'takipci') { K.state = 'chase'; K.lunge = G.t + 6; }
  else if (T === 'pence' && !(K.howlCD > G.t)) { K.state = 'howl'; K.timer = 1.2; K.howlCD = G.t + 15; hostEvent({ e: 'howl', id: p.id, x: r2(K.x), y: r2(K.y) }); return; }
  else if (T === 'gurultucu') { K.state = 'harass'; K.timer = 10; K.hits = 0; K.goal = null; K.throwT = Math.min(K.throwT, 0.8); hostEvent({ e: 'harass', id: p.id }); return; }
  else { K.state = 'chase'; if (T === 'kuklaci') K.pauseAt = G.t + 2.5; }
  hostEvent({ e: 'spot', id: p.id });
}
function kSeen(K, p) { // son görülen yer + kaçış yönü (Kasap tahmin eder)
  const o = K.lastSeen; if (o && Math.hypot(p.x - o.x, p.y - o.y) > 0.05) K.runDir = Math.atan2(p.y - o.y, p.x - o.x);
  K.lastSeen = { x: p.x, y: p.y }; K.seenT = G.t;
}
function kVanish(K, cd) { K.state = 'patrol'; K.goal = pickPatrol(true); K.path = null; K.stalkCD = G.t + cd; }
function kLost(K) { // gözden kaybedince: tarzına göre
  const T = G.C.type, s = HS(); K.goal = null; K.path = null;
  if (T === 'takipci') { kVanish(K, 10); return; }
  if (T === 'fisilti') { K.state = 'listen'; K.timer = 2; hostEvent({ e: 'listen', x: r2(K.x), y: r2(K.y) }); return; }
  if (T === 'karanlik' && K.x >= s.yard.x0) { // ışığı söndürmeye gider: en yakın ışıklı zemin (bodrumda değilken)
    let bf = null, bd = 1e9, br = -1;
    for (const f of kFloors()) {
      const ri = roomAt(s, f.x + 0.5, f.y + 0.5); if (ri < 0 || !G.lights[ri] || s.ROOMS[ri].base || !kCanRoom(ri)) continue;
      const d = Math.hypot(f.x + 0.5 - K.x, f.y + 0.5 - K.y); if (d < bd) { bd = d; bf = f; br = ri; }
    }
    if (bf) { K.state = 'investigate'; K.goal = { x: bf.x + 0.5, y: bf.y + 0.5 }; K.darkRoom = br; return; }
  }
  K.state = 'search'; K.timer = T === 'kasap' ? 12 : T === 'dehliz' ? 4 : 7;
  if ((T === 'pence' || T === 'acgozlu')) K.trackT = G.t + 5; // koku izini sürer
  if (T === 'kasap' && K.runDir != null) { // kaçtığın yönde devam eder
    const g = { x: K.x + Math.cos(K.runDir) * 3, y: K.y + Math.sin(K.runDir) * 3 };
    if (inB(s, Math.floor(g.x), Math.floor(g.y)) && !solidAt(s, Math.floor(g.x), Math.floor(g.y), 'kc')) K.goal = g;
  }
}
function kUpdate(dt) {
  const C = G.C, K = C.K, P = G.players, S = sus(), s = HS(), sp = S.speed, m = C.spd;
  if (K.drag) { placedUpdate(dt); kDragUpdate(dt); G.noises.length = 0; return; } // yakaladığını sürüklüyor
  kSpecial(dt);
  placedUpdate(dt);
  if (K.stun > 0) { K.stun -= dt; K.moving = false; G.noises.length = 0; return; }
  if (K.stairT > 0) { K.stairT -= dt; K.moving = false; if (K.stairT <= 0) { K.x = K.stairTo.x; K.y = K.stairTo.y; K.path = null; K.goal = null; hostEvent({ e: 'kstairs', x: r2(K.x), y: r2(K.y) }); } return; }
  const hunt = G.hunt;
  let best = null, bd = 1e9;
  if (hunt) for (const p of P) { if (kSees(K, p)) { const d = dist(K, p); if (d < bd) { bd = d; best = p; } } }
  if (best) {
    if (!K_ENG.has(K.state) || K.target !== best.id) kEngage(K, best);
    K.target = best.id; kSeen(K, best);
  } else if (hunt) {
    const X = S.sense || {}, free = !K_ENG.has(K.state) && K.state !== 'listen' && K.state !== 'check' && K.state !== 'bait';
    if (!X.deaf) for (const n of G.noises) { // sağır hiçbir şey duymaz
      if (C.type === 'gelin' && n.id != null && n.id !== K.bride) continue; // gelin sadece seçtiğini duyar
      const r = n.r * (n.step ? (X.step ?? X.hear ?? 1) : (X.hear ?? 1)) * (K.state === 'listen' ? 1.5 : 1); // dinlerken daha iyi duyar
      if (dist(K, n) >= r) continue;
      if (X.blind && n.id != null && (free || K.state === 'chase' || K.state === 'listen')) { // kör: sesi çıkaranın peşine düşer, ses sürdükçe izler
        if (K.state !== 'chase' || K.target !== n.id) hostEvent({ e: 'spot', id: n.id, h: 1 });
        K.state = 'chase'; K.target = n.id; K.lastSeen = { x: n.x, y: n.y }; K.seenT = G.t; K.path = null;
      } else if (free) { K.state = 'investigate'; K.goal = { x: n.x, y: n.y }; K.path = null; }
    }
    if (X.smell && (K.state === 'patrol' || K.state === 'search' || K.state === 'look')) { // koku: yakındakinin yerine yönelir (duvar arkasından da)
      K.smellT = (K.smellT || 0) - dt;
      if (K.smellT <= 0) {
        K.smellT = 1;
        const q = P.find(p => active(p) && p.scene === 'house' && p.hid < 0 && !(p.scentT > G.t) && dist(K, p) < X.smell + (X.smellFear || 0) * (1 - (p.fear ?? 100) / 100));
        if (q) { K.state = 'investigate'; K.goal = { x: q.x, y: q.y }; K.path = null; hostEvent({ e: 'sniff', x: r2(K.x), y: r2(K.y) }); }
      }
    }
  }
  G.noises.length = 0;
  if (!hunt && (K_ENG.has(K.state) || K.state === 'listen' || K.state === 'check' || K.state === 'investigate' || K.state === 'search')) { K.state = 'patrol'; K.goal = null; }
  if (K.state === 'patrol' || K.state === 'search') K.circled = false;
  switch (K.state) {
    case 'chase': {
      const goal = best ? { x: best.x, y: best.y } : K.lastSeen, T = C.type;
      if (T === 'takipci' && G.t > K.lunge) { kVanish(K, 10); break; } // atılma süresi bitti: kaybolur
      if (T === 'gurultucu' && G.t > K.lunge) { K.state = best ? 'harass' : 'search'; K.timer = best ? 10 : 5; K.goal = null; break; }
      if (T === 'kuklaci' && best && G.t > K.pauseAt) { K.state = 'pause'; K.timer = 1.2; K.moving = false; break; } // durup başını çevirir
      if (T === 'acgozlu' && best && !K.circled && dist(K, best) < 2.5) { K.state = 'circle'; K.timer = 1.5; K.circled = true; K.orb = Math.atan2(K.y - best.y, K.x - best.x); hostEvent({ e: 'sniff', x: r2(K.x), y: r2(K.y) }); break; }
      if (!best && dist(K, goal) < 0.5) { kLost(K); break; }
      kGo(K, goal, sp.chase * m * (T === 'takipci' ? 1.15 : 1), dt); break;
    }
    case 'stalk': { // Takipçi: mesafeyi koruyup izler, sonra atılır
      const q = best || null; K.timer -= dt;
      if (!q && G.t - K.seenT > 1.5) { kVanish(K, 8); break; }
      const tgt = q || K.lastSeen, d0 = dist(K, tgt);
      K.dir = lerpAng(K.dir, Math.atan2(tgt.y - K.y, tgt.x - K.x), dt * 8);
      if (d0 > 5.5) kGo(K, tgt, sp.patrol * m, dt); else K.moving = false;
      if (K.timer <= 0) { K.state = 'chase'; K.lunge = G.t + 6; hostEvent({ e: 'spot', id: K.target }); }
      break;
    }
    case 'howl': { // Pençe: durup ulur, sonra atılır
      K.moving = false; K.timer -= dt; const tgt = best || K.lastSeen;
      if (tgt) K.dir = lerpAng(K.dir, Math.atan2(tgt.y - K.y, tgt.x - K.x), dt * 8);
      if (K.timer <= 0) K.state = 'chase';
      break;
    }
    case 'pause': { // Kuklacı: durur; çok yakındaysan hemen atılır
      K.moving = false; K.timer -= dt; K.dir += dt * 3 * Math.sin(G.t * 5);
      if ((best && dist(K, best) < 2) || K.timer <= 0) { K.state = 'chase'; K.pauseAt = G.t + 2.5; }
      break;
    }
    case 'circle': { // Aç Gözlü: avının çevresinde dolaşıp koklar, sonra atılır
      K.timer -= dt; const q = best || K.lastSeen;
      K.orb += dt * 1.6; const g = { x: q.x + Math.cos(K.orb) * 1.6, y: q.y + Math.sin(K.orb) * 1.6 };
      if (solidAt(s, Math.floor(g.x), Math.floor(g.y), 'kc')) K.orb += 0.8; else kGo(K, g, sp.inv * m, dt);
      K.dir = lerpAng(K.dir, Math.atan2(q.y - K.y, q.x - K.x), dt * 6);
      if (K.timer <= 0) K.state = 'chase';
      break;
    }
    case 'harass': { // Gürültücü: kovalamaz, çevrende dolaşıp fırlatır
      K.timer = best ? 10 : K.timer - dt; const q = best || K.lastSeen; // görürken vazgeçmez
      if (!best && G.t - K.seenT > 3) { K.state = 'search'; K.timer = 5; K.goal = null; break; }
      if (!K.goal || dist(K, K.goal) < 0.6 || K.repick < G.t) {
        K.orb = Math.atan2(K.y - q.y, K.x - q.x) + (Math.random() < 0.5 ? -0.9 : 0.9); const r = 4 + Math.random() * 2;
        K.goal = { x: q.x + Math.cos(K.orb) * r, y: q.y + Math.sin(K.orb) * r }; K.repick = G.t + 2;
      }
      kGo(K, K.goal, sp.inv * m, dt);
      if (K.hits >= 3) { K.hits = 0; K.state = 'chase'; K.lunge = G.t + 4; hostEvent({ e: 'spot', id: K.target }); }
      else if (K.timer <= 0) { K.state = 'search'; K.timer = 5; K.goal = null; }
      break;
    }
    case 'listen': // Fısıltı: kıpırdamadan dinler
      K.moving = false; K.timer -= dt;
      if (K.timer <= 0) { K.state = 'search'; K.timer = 7; K.goal = null; }
      break;
    case 'bait':
      if (!G.placed.some(it => it.id === K.bait)) { K.state = 'patrol'; K.goal = null; break; }
      kGo(K, K.goal, sp.chase * 0.85 * m, dt); break;
    case 'investigate':
      kGo(K, K.goal, sp.inv * m, dt);
      if (dist(K, K.goal) < 0.6 || K.stuck > 1.5) { K.state = 'look'; K.timer = 1.8; }
      break;
    case 'search': {
      K.timer -= dt;
      const tq = K.trackT > G.t && P[K.target]; // koku izi: gerçek yerine yönelir
      if (tq && active(tq) && tq.scene === 'house' && tq.hid < 0 && !(tq.scentT > G.t)) K.goal = { x: tq.x, y: tq.y };
      else if (!K.goal || dist(K, K.goal) < 0.5) K.goal = randomNear(K.lastSeen || K, 4);
      kGo(K, K.goal, sp.inv * 0.9 * m, dt);
      if (K.timer <= 0) { K.state = 'patrol'; K.goal = null; if (C.type === 'dehliz') K.ventT = 0; } // Dehliz hemen havalandırmaya dalar
      break;
    }
    case 'check': {
      const o = s.O[K.checkSpot];
      if (!K.goal) K.goal = adjFree(s, o, K, 'kc') || objCenter(o);
      if (K.timer < 0) {
        kGo(K, K.goal, sp.inv * 1.1 * m, dt);
        if (dist(K, K.goal) < 0.45 || K.stuck > 1.5) { K.timer = 0.8; K.moving = false; hostEvent({ e: 'open', i: K.checkSpot }); }
      } else {
        const c = objCenter(o); K.dir = lerpAng(K.dir, Math.atan2(c.y - K.y, c.x - K.x), dt * 10);
        K.timer -= dt;
        if (K.timer <= 0) {
          const occ = P.find(p => p.hid === K.checkSpot && active(p));
          if (occ) { occ.hid = -1; catchPlayer(occ, 'found'); }
          else { K.state = 'look'; K.timer = 1.2; K.goal = null; }
        }
      }
      break;
    }
    case 'look':
      K.moving = false; K.timer -= dt; K.dir += dt * 2.2 * Math.sin(G.t * 1.7);
      if (K.timer <= 0) { K.state = 'patrol'; K.goal = null; }
      break;
    default: {
      if (K.x < s.yard.x0) { // bodrumda: merdivene yürü, yukarı çık
        const st = s.O.find(o => o.t === 'stairs' && o.x < s.yard.x0);
        if (st) { const c = objCenter(st); if (dist(K, c) < 0.8) { K.x = st.to.x; K.y = st.to.y; K.path = null; K.goal = null; } else kGo(K, c, sp.patrol * m, dt); }
        break;
      }
      const br = C.type === 'gelin' && hunt && P[K.bride];
      if (br && active(br) && br.scene === 'house' && br.hid < 0) { if (!K.goal || K.repick < G.t) { K.goal = { x: br.x, y: br.y }; K.repick = G.t + 1; } } // Gelin: seçtiğinin yerini bilir, ona yürür
      else if (!K.goal || dist(K, K.goal) < 0.5) K.goal = pickPatrol(false);
      kGo(K, K.goal, sp.patrol * m, dt);
      K.hc -= dt;
      if (hunt && K.hc <= 0) {
        K.hc = 3;
        const near = s.O.map((o, i) => ({ o, i })).filter(q => OT[q.o.t] && OT[q.o.t].hide && objRectDist(q.o, K.x, K.y) < 3 && los(s, K.x, K.y, q.o.x + q.o.w / 2, q.o.y + q.o.h / 2));
        if (near.length && Math.random() < S.checkHide * 0.5) { K.state = 'check'; K.checkSpot = pick(near).i; K.goal = null; K.timer = -1; }
      }
    }
  }
  G.flick = G.flickT > 0 ? G.flick : false;
  if (C.type === 'fisilti') {
    const ri = roomAt(s, K.x, K.y);
    if (ri >= 0 && G.lights[ri] && G.power && Math.random() < (hunt ? 0.5 : 0.08)) G.flick = true;
    if (hunt && G.power && Math.random() < dt / 45) { G.power = false; hostEvent({ e: 'power', on: 0, k: 1 }); }
  }
  if (!hunt) return;
  for (const p of P) if (active(p) && p.scene === 'house' && p.hid < 0 && dist(K, p) < 0.62 && (C.type !== 'gelin' || K.bride === p.id)) catchPlayer(p, 'caught');
  for (const ps of C.persons) if (ps.alive && ps.st === 'follow' && dist(K, ps) < 0.62) { ps.alive = false; ps.st = 'dead'; ps.follow = -1; hostEvent({ e: 'pkill', i: ps.id }); K.stun = 1.2; }
}
function catchPlayer(p, how) {
  const K = G.C.K;
  p.down = true; p.downT = 60; p.run = false; p.srch = false; p.cr = false;
  p.cap = 1; // 1: yere düşürüldü, 2: sürükleniyor, 3: bağlı (süre ancak bağlanınca işler)
  // darbe oyuncuyu katilin tersine iter; sırt üstü düştüğü yer (duvara girmez)
  const a = Math.atan2(p.y - K.y, p.x - K.x), c = Math.cos(a), sn = Math.sin(a), bx = Math.abs(c) >= Math.abs(sn) ? Math.sign(c) || 1 : 0, by = bx ? 0 : Math.sign(sn) || 1;
  const x0 = r2(p.x), y0 = r2(p.y), nx = p.x + bx * 0.55, ny = p.y + by * 0.45;
  if (!hits(HS(), nx, ny, PR, 'p')) { p.x = nx; p.y = ny; }
  hostEvent({ e: 'down', id: p.id, how, x: x0, y: y0, bx, by });
  for (const ps of G.C.persons) if (ps.follow === p.id) { ps.follow = -1; ps.st = 'wait'; }
  K.stun = 0; K.state = 'drag'; K.goal = null; K.path = null; K.target = -1; K.moving = false;
  K.drag = { id: p.id, ph: 'knock', t: 0, to: dragRoomSpot(p), trail: [], prog: 0 };
}
// sürükleme hedefi: oyuncunun bulunduğu odadan başka, koridor/üs olmayan, açık bir odada rastgele bir yer
function dragRoomSpot(p) {
  const s = HS(), cur = roomAt(s, p.x, p.y), F = kFloors();
  const ok = s.ROOMS.map((r, i) => i).filter(i => i !== cur && !s.ROOMS[i].hall && !s.ROOMS[i].base && (!s.ROOMS[i].lock || roomUnlocked(i)));
  for (let k = 0; k < 12 && ok.length; k++) {
    const ri = pick(ok), r = s.ROOMS[ri], fl = F.filter(f => f.x >= r.x0 && f.x <= r.x1 && f.y >= r.y0 && f.y <= r.y1 && !hits(s, f.x + 0.5, f.y + 0.5, 0.45, 'k'));
    if (!fl.length) continue;
    const f = pick(fl), q = { x: f.x + 0.5, y: f.y + 0.5 };
    if (bfs(s, Math.floor(p.x), Math.floor(p.y), f.x, f.y, 'k')) return q;
  }
  return { x: p.x, y: p.y }; // uygun oda yoksa olduğu yerde bağlar
}
// katil yakaladığını sürükleyip bağlar; bu sırada başka bir şey yapmaz. Sersemletilirse (tuzak, kutsal su…) oyuncu kurtulur.
const DRAG_GAP = 0.95, TIE_T = 2.5, KO_T = 10, KO_UP = 1.5;
function kDragUpdate(dt) {
  const C = G.C, K = C.K, D = K.drag, p = G.players[D.id], s = HS(), m = C.spd;
  const end = () => { K.drag = null; K.state = 'patrol'; K.goal = pickPatrol(true); K.path = null; K.target = -1; K.moving = false; if (C.type === 'gelin') pickBride(); };
  if (!p || p.gone || p.dead || !p.down) { end(); return; }
  if (K.stun > 0) { // sersemletildi: yakalanan kurtulur
    p.down = false; p.cap = 0; p.downT = 0; hostEvent({ e: 'kdrop', id: p.id, x: r2(p.x), y: r2(p.y) }); K.drag = null; K.state = 'patrol'; K.goal = null; K.path = null; K.target = -1; K.moving = false; return;
  }
  // yardıma gelen: taşıdığını bayıltıp ona saldırır (bağlarken gelirse bağlamayı bitirip saldırır)
  const helper = D.ph !== 'knock' ? G.players.find(q => q !== p && active(q) && q.scene === 'house' && q.hid < 0 && dist(K, q) < 1.5) : null;
  if (helper && D.ph !== 'tie') {
    if (hits(s, p.x, p.y, PR, 'p')) { p.x = K.x; p.y = K.y; }
    p.cap = 4; p.koT = KO_T + KO_UP; p.downT = p.koT; // baygın: 10 sn yatar, sonra yavaşça kalkar
    hostEvent({ e: 'kko', id: p.id, by: helper.id, x: r2(p.x), y: r2(p.y) });
    K.drag = null; K.stun = 0.7; K.state = 'chase'; K.target = helper.id; K.lastSeen = { x: helper.x, y: helper.y }; K.seenT = G.t; K.goal = null; K.path = null; K.moving = false;
    if (!K.lunge || K.lunge < G.t + 6) K.lunge = G.t + 6; // atılma süreli katiller de bir süre kovalasın
    return;
  }
  if (helper) D.helper = helper.id;
  D.t += dt; K.state = 'drag'; // engel (tuz/mum) durumu değiştirse de sürüklemede kalır
  const face = (x, y) => { K.dir = lerpAng(K.dir, Math.atan2(y - K.y, x - K.x), dt * 10); };
  switch (D.ph) {
    case 'knock': K.moving = false; if (D.t > 1.1) { D.ph = 'walk'; D.t = 0; } break; // vurdu, oyuncu yere düştü
    case 'walk': { // ayaklarının ucuna gelir
      const a = Math.atan2(K.y - p.y, K.x - p.x), goal = { x: p.x + Math.cos(a) * DRAG_GAP, y: p.y + Math.sin(a) * DRAG_GAP };
      if (dist(K, goal) > 0.12 && D.t < 2) kGo(K, goal, sus().speed.patrol * m, dt);
      else { K.moving = false; D.ph = 'grab'; D.t = 0; hostEvent({ e: 'kgrab', id: p.id }); }
      face(p.x, p.y); break;
    }
    case 'grab': K.moving = false; face(p.x, p.y); if (D.t > 0.8) { D.ph = 'drag'; D.t = 0; p.cap = 2; D.trail = [{ x: p.x, y: p.y }]; hostEvent({ e: 'kdrag', id: p.id }); } break;
    case 'drag': {
      const x0 = K.x, y0 = K.y;
      kGo(K, D.to, sus().speed.patrol * m * 0.8, dt);
      const tr = D.trail, last = tr[tr.length - 1];
      if (Math.hypot(K.x - last.x, K.y - last.y) > 0.05) tr.push({ x: K.x, y: K.y });
      // oyuncu katilin yürüdüğü izden DRAG_GAP geride gelir (duvardan geçmez)
      let need = DRAG_GAP, i = tr.length - 1, px = K.x, py = K.y;
      while (i > 0 && need > 0) { const a = tr[i], b = tr[i - 1], l = Math.hypot(a.x - b.x, a.y - b.y); if (l >= need) { px = a.x + (b.x - a.x) * need / l; py = a.y + (b.y - a.y) * need / l; need = 0; break; } need -= l; px = b.x; py = b.y; i--; }
      if (need > 0) { px = tr[0].x; py = tr[0].y; }
      if (tr.length > 400) tr.splice(0, tr.length - 200);
      p.x = px; p.y = py; p.dir = Math.atan2(K.y - py, K.x - px);
      D.prog = Math.hypot(K.x - x0, K.y - y0) > 0.001 ? 0 : D.prog + dt; // takıldı mı
      if (dist(K, D.to) < 0.35 || D.prog > 2.5 || D.t > 40) {
        if (hits(s, p.x, p.y, PR, 'p')) { p.x = K.x; p.y = K.y; } // duvar içinde kalmasın
        D.ph = 'tie'; D.t = 0; K.moving = false; p.cap = 3; p.downT = 60;
        hostEvent({ e: 'ktie', id: p.id, x: r2(p.x), y: r2(p.y) });
      }
      break;
    }
    case 'tie': K.moving = false; face(p.x, p.y); if (D.t > TIE_T) { hostEvent({ e: 'kleave', id: p.id }); const h = D.helper != null ? G.players[D.helper] : null; end();
      if (h && active(h) && h.scene === 'house' && dist(K, h) < 5) { K.state = 'chase'; K.target = h.id; K.lastSeen = { x: h.x, y: h.y }; K.seenT = G.t; if (!K.lunge || K.lunge < G.t + 6) K.lunge = G.t + 6; } } break;
  }
}
function pickBride() {
  const K = G.C.K, c = housePlayers().filter(p => p.hid < 0 || true).sort((a, b) => (a.fear ?? 100) - (b.fear ?? 100));
  K.bride = c.length ? c[0].id : -1;
  if (K.bride >= 0) hostEvent({ e: 'bride', id: K.bride });
}

/* ---------------- KAYIP KİŞİLER ---------------- */
const VAN_DOOR = SC.house.vanDoor;
function personsUpdate(dt) {
  const s = HS();
  for (const ps of G.C.persons) {
    if (ps.st !== 'follow') continue;
    const L = G.players[ps.follow];
    if (!L || !active(L)) { ps.st = 'wait'; ps.follow = -1; continue; }
    if (L.scene !== 'house') { if (dist(ps, VAN_DOOR) < 5) savePerson(ps, L.id); else { ps.st = 'wait'; ps.follow = -1; } continue; }
    if (dist(ps, VAN_DOOR) < 1.3) { savePerson(ps, L.id); continue; }
    const d = dist(ps, L);
    if (d > 14) { ps.st = 'wait'; ps.follow = -1; hostEvent({ e: 'lost', i: ps.id }); continue; }
    if (d < 1.2) continue;
    ps.rp = (ps.rp || 0) - dt;
    if (!ps.path || ps.rp <= 0) { ps.path = bfs(s, Math.floor(ps.x), Math.floor(ps.y), Math.floor(L.x), Math.floor(L.y), 'p'); ps.rp = 0.5; }
    let tx = L.x, ty = L.y;
    const Pp = ps.path;
    if (Pp && Pp.length && !walkLine(s, ps.x, ps.y, L.x, L.y, PR, 'p')) { while (Pp.length && Math.hypot(Pp[0].x - ps.x, Pp[0].y - ps.y) < 0.2) Pp.shift(); if (Pp.length) { tx = Pp[0].x; ty = Pp[0].y; } }
    const dx = tx - ps.x, dy = ty - ps.y, dd = Math.hypot(dx, dy); if (dd < 0.01) continue;
    const spd = Math.min(4.2, (L.spd || 2.2) + (d > 3 ? 1 : 0.2)), st = Math.min(dd, spd * dt);
    moveC(s, ps, dx / dd * st, dy / dd * st, PR, 'p'); ps.dir = Math.atan2(dy, dx);
  }
}
function savePerson(ps, by) { ps.st = 'saved'; ps.follow = -1; hostEvent({ e: 'saved', i: ps.id, by }); }

/* ---------------- EYLEMLER ---------------- */
function tpPlayer(p, scene, x, y) { p.scene = scene; p.x = x; p.y = y; p.tp = (p.tp || 0) + 1; p.hid = -1; }
function hostAct(pid, a, d) {
  const p = G.players[pid]; if (!p) return;
  d = d || {};
  const s = SC[p.scene], C = G.C;
  const canAct = active(p);
  switch (a) {
    case 'door': {
      if (!canAct || p.scene !== 'house') return;
      const o = s.O[d.i]; if (!o || o.t !== 'door') return;
      const key = 'house' + d.i, open = !G.doors[key];
      if (open && doorLocked(s, d.i)) { hostEvent({ e: 'locked', to: pid, i: d.i }); return; }
      if (open && G.hunt && (o.front || o.back)) { hostEvent({ e: 'toast', to: pid, t: '🔒 Kapı kilitlendi! Av bitene kadar açılmaz.' }); return; }
      // kapanırken gövdesi (sadece merkezi değil) kapı karesine değen biri varsa kapanmaz; yoksa içinde sıkışır
      const onDoor = (e, r) => e.x + r > o.x && e.x - r < o.x + 1 && e.y + r > o.y && e.y - r < o.y + 1;
      if (!open && (G.players.some(q => q.scene === 'house' && !q.gone && onDoor(q, PR + 0.05)) || (C && (onDoor(C.K, KR + 0.05) || C.persons.some(ps => ps.st !== 'saved' && onDoor(ps, PR + 0.05)))))) return;
      G.doors[key] = open; addNoise(o.x + 0.5, o.y + 0.5, 3); hostEvent({ e: 'door', i: d.i, o: open ? 1 : 0 }); break;
    }
    case 'hide': {
      if (!canAct || p.hid >= 0 || G.phase !== 'case') return;
      const o = s.O[d.i]; if (!o || !OT[o.t].hide || G.players.some(q => q.hid === d.i)) return;
      const K = C.K, seen = G.hunt && (kSees(K, p) || (K.state === 'chase' && K.target === pid && G.t - K.seenT < 1.2));
      p.hid = d.i; p.cr = false; G.hidUsed = true;
      if (seen) { K.state = 'check'; K.checkSpot = d.i; K.goal = null; K.timer = -1; K.path = null; }
      break;
    }
    case 'unhide': if (p.hid >= 0) { const o = s.O[p.hid], q = o && adjFree(s, o, p); if (q) { p.x = q.x; p.y = q.y; p.tp = (p.tp || 0) + 1; } p.hid = -1; } break;
    case 'search': {
      if (!canAct || G.searched.has(d.i) || G.phase !== 'case') return;
      const o = s.O[d.i]; if (!o || !OT[o.t].search) return;
      G.keyJust = false;
      // anahtar: oda sahibi tek yetkili; bulunan anahtar listeden silinir, ikinci kez alınamaz
      for (const k in C.keys) if (C.keys[k] === d.i) { delete C.keys[k]; G.unlocked[k] = true; G.keyJust = true; hostEvent({ e: 'key', by: pid, i: +k, n: s.O[k].ln || 'Kapı' }); }
      const ri = roomAt(s, o.x + o.w / 2, o.y + o.h / 2);
      const could = hasEv('D') && !G.evidence.has('D') && (ri === C.lair || (o.t === 'dig' && C.cls === 'm') || Math.random() < 0.12);
      if (could && p.hand !== 'kit') { hostEvent({ e: 'needkit', to: pid }); addNoise(p.x, p.y, 3.5); return; }
      G.searched.add(d.i); addNoise(p.x, p.y, 3.5);
      if (!(could && addEv('D', pid)) && !G.keyJust) hostEvent({ e: 'empty', by: pid, k: o.t });
      break;
    }
    case 'stairs': {
      // geçiş sadece merdiven noktasında, oda sahibinin kontrolüyle
      if (!canAct || !C || p.scene !== 'house' || p.hid >= 0 || G.phase !== 'case') return;
      const o = s.O[d.i]; if (!o || o.t !== 'stairs' || objRectDist(o, p.x, p.y) > 1.3) return;
      const T = o.to; if (!T || solidAt(s, Math.floor(T.x), Math.floor(T.y), 'p')) return;
      tpPlayer(p, 'house', T.x, T.y); p.dir = o.down ? Math.PI / 2 : -Math.PI / 2;
      for (const ps of C.persons) if (ps.follow === pid && ps.st === 'follow') { const nx = T.x + 0.7, free = !hits(s, nx, T.y, PR, 'p'); ps.x = free ? nx : T.x; ps.y = free ? T.y : T.y + 0.7; ps.path = null; }
      const K = C.K; if (G.hunt && K.state === 'chase' && K.target === pid && dist(K, o) < 7) { K.stairT = 2; K.stairTo = { x: T.x, y: T.y }; }
      hostEvent({ e: 'stairs', id: pid, down: o.down ? 1 : 0 }); break;
    }
    case 'switch': {
      if (!canAct) return; const o = s.O[d.i]; if (!o || o.t !== 'switch') return;
      if (!G.power) { hostEvent({ e: 'nopower', to: pid }); return; }
      G.lights[o.room] = !G.lights[o.room]; hostEvent({ e: 'light', r: o.room, on: G.lights[o.room] ? 1 : 0 }); break;
    }
    case 'fuse': if (!canAct) return; G.power = !G.power; addNoise(p.x, p.y, 4); hostEvent({ e: 'power', on: G.power ? 1 : 0, by: pid }); break;
    case 'free': case 'lead': {
      if (!canAct || !C) return; const ps = C.persons[d.i]; if (!ps || !ps.alive || (ps.st !== 'lost' && ps.st !== 'wait')) return;
      const first = ps.st === 'lost'; ps.st = 'follow'; ps.follow = pid; ps.path = null;
      hostEvent({ e: first ? 'freed' : 'lead', i: ps.id, by: pid }); break;
    }
    case 'inspect': { if (!canAct || !C) return; const ps = C.persons[d.i]; if (!ps || ps.alive || ps.st === 'found') return; ps.st = 'found'; hostEvent({ e: 'corpse', i: ps.id, by: pid }); break; }
    case 'selffree': { if (!p.down || p.dead || p.cap !== 3 || p.selfUsed) return; p.down = false; p.cap = 0; p.downT = 0; p.selfUsed = true; hostEvent({ e: 'selffree', id: p.id, x: r2(p.x), y: r2(p.y) }); break; }
    case 'rescue': { const t = G.players[d.i]; if (!canAct || !t || !t.down || t.dead || (t.cap && t.cap !== 3)) return; t.down = false; t.downT = 0; t.cap = 0; G.mateRescued = true; hostEvent({ e: 'rescue', id: t.id, by: pid }); break; }
    case 'van_in': {
      if (p.scene !== 'house' || p.down) return;
      for (const ps of C ? C.persons : []) if (ps.follow === pid && dist(ps, p) < 6) savePerson(ps, pid);
      const sp = SC.van.exitIn; tpPlayer(p, 'van', sp.x, sp.y); p.dir = -Math.PI / 2; hostEvent({ e: 'vanin', id: pid }); break;
    }
    case 'van_out': {
      if (p.scene !== 'van') return;
      if (G.phase !== 'case') { hostEvent({ e: 'toast', to: pid, t: G.phase === 'travel' ? '🚐 Yoldayız, biraz bekle…' : '🚐 Önce konsoldan bir vaka başlat.' }); return; }
      if (p.dead) return;
      tpPlayer(p, 'house', VAN_DOOR.x - 0.4 + pid * 0.3, VAN_DOOR.y - 0.1); p.dir = -Math.PI / 2; hostEvent({ e: 'vanout', id: pid }); break;
    }
    case 'ev': if (canAct && C && ['A', 'S', 'P', 'B'].includes(d.k)) addEv(d.k, pid); break;
    case 'blood': {
      if (!canAct || !C || !Array.isArray(d.ids)) return;
      let any = false; for (const i of d.ids) if (C.blood[i] && !G.bloodSeen.has(i)) { G.bloodSeen.add(i); any = true; }
      if (any) addEv('K', pid); break;
    }
    case 'radio': {
      if (!canAct || !C || p.scene !== 'house') return;
      addNoise(p.x, p.y, 5);
      const near = dist(C.K, p) < 6.5 || roomAt(s, p.x, p.y) === C.lair;
      if (hasEv('F') && near && Math.random() < 0.6) {
        const lost = C.persons.find(q => !q.alive);
        hostEvent({ e: 'whisper', id: pid, t: pick(['…git…', '…burası benim…', '…' + p.name.toLowerCase() + '…', '…arkanda…', '…ölüm…', lost ? '…' + lost.name.split(' ')[0].toLowerCase() + '…' : '…soğuk…']) }); addEv('F', pid);
      } else hostEvent({ e: 'static', id: pid });
      break;
    }
    case 'photo': {
      if (!canAct || !C || p.scene !== 'house') return;
      const got = [], dir = typeof d.dir === 'number' ? d.dir : p.dir;
      const inCone = (q, R) => { const dd = dist(p, q); return dd < R && Math.abs(angDiff(Math.atan2(q.y - p.y, q.x - p.x), dir)) < 0.6 && los(s, p.x, p.y, q.x, q.y); };
      for (const ps of C.persons) if (!ps.alive && inCone(ps, 5) && !G.photos.has('c' + ps.id)) { G.photos.add('c' + ps.id); got.push('c' + ps.id); }
      if (G.hunt && inCone(C.K, 6.5) && !G.photos.has('K')) { G.photos.add('K'); got.push('K'); }
      hostEvent({ e: 'photo', id: pid, got }); break;
    }
    case 'place': {
      if (!canAct || !C || p.scene !== 'house' || G.phase !== 'case' || !ITEMS[d.k] || !ITEMS[d.k].place) return;
      const it = { id: G.placeSeq = (G.placeSeq || 0) + 1, k: d.k, x: r2(p.x + Math.cos(p.dir) * 0.5), y: r2(p.y + Math.sin(p.dir) * 0.5) };
      if (d.k === 'mum') it.t = 90; if (d.k === 'et') it.t = 30; if (d.k === 'alarm') it.t = 11;
      G.placed.push(it); if (ITEMS[d.k].cat === 'ritual') G.ritualUsed = true;
      hostEvent({ e: 'placed', id: pid, k: d.k }); break;
    }
    case 'holy': {
      if (!canAct || !C || p.scene !== 'house') return;
      G.ritualUsed = true;
      if (isGhost() && dist(C.K, p) < 3.2) { C.K.stun = C.type === 'gurultucu' ? 25 : 10; C.K.state = 'patrol'; C.K.goal = null; if (G.hunt) G.huntT = 0.01; hostEvent({ e: 'holy', id: pid, ok: 1 }); }
      else hostEvent({ e: 'holy', id: pid, ok: 0 });
      break;
    }
    case 'mirror': {
      if (!canAct || !C || p.scene !== 'house') return;
      G.ritualUsed = true;
      const K = C.K, facing = Math.abs(angDiff(Math.atan2(K.y - p.y, K.x - p.x), typeof d.dir === 'number' ? d.dir : p.dir)) < 0.9;
      if (C.type === 'gelin' && dist(K, p) < 4.5 && facing) { K.stun = 3; K.state = 'patrol'; K.goal = pickPatrol(true); K.path = null; if (G.hunt) G.huntT = 0.01; hostEvent({ e: 'mirror', id: pid, ok: 1 }); }
      else hostEvent({ e: 'mirror', id: pid, ok: 0 });
      break;
    }
    case 'qm': if (['come', 'ev', 'run', 'help', 'sus', 'ok', 'ping'].includes(d.k)) hostEvent({ e: 'qm', id: pid, k: d.k, x: r2(+d.x || p.x), y: r2(+d.y || p.y), sc: p.scene }); break;
    case 'rep': {
      if (!C) return;
      if (typeof d.pi === 'number' && C.persons[d.pi] && ['alive', 'dead', '?'].includes(d.v)) G.report.persons[d.pi] = d.v;
      if (d.guess !== undefined && (d.guess === null || SUSPECTS[d.guess])) G.report.guess = d.guess;
      break;
    }
    case 'setmap': if (pid === 0 && G.phase === 'lobby' && MAPS.some(m => m.id === d.v && m.open)) G.mapId = d.v; break;
    case 'setdiff': if (pid === 0 && G.phase === 'lobby' && DIFFS[d.v]) G.diff = d.v; break;
    case 'start': {
      if (pid !== 0 || G.phase !== 'lobby') return;
      G.C = genCase(G.mapId, G.diff); G.C.cls = SUSPECTS[G.C.type].cls; G.C.wx = pickWx(); G.caseId = Math.random().toString(36).slice(2, 8);
      Object.assign(G, { unlocked: {}, keyJust: false, phase: 'travel', travelT: 7, caseT: 0, hunt: false, huntT: 0, doors: {}, power: false, lights: {}, searched: new Set(), evidence: new Set(), report: { persons: {}, guess: null }, photos: new Set(), fps: [], bloodSeen: new Set(), result: null, flick: false, flickT: 0, placed: [], placeSeq: 0, hidUsed: false, trapHit: false, mateRescued: false, ritualUsed: false });
      if (G.C.type === 'kuklaci') { const s2 = HS(); for (let i = 0; i < 3; i++) { const r = s2.ROOMS[pick(s2.ROOMS.map((q, i) => i).filter(i => !s2.ROOMS[i].lock && !s2.ROOMS[i].base && !s2.ROOMS[i].hall))], F = kFloors().filter(f => f.x >= r.x0 && f.x <= r.x1 && f.y >= r.y0 && f.y <= r.y1); if (F.length) { const f = pick(F); G.placed.push({ id: ++G.placeSeq, k: 'ktel', x: f.x + 0.5, y: f.y + 0.5 }); } } }
      G.C.persons.forEach(ps => G.report.persons[ps.id] = '?');
      for (const q of G.players) { q.down = false; q.dead = false; q.downT = 0; q.hid = -1; q.cap = 0; q.selfUsed = false; }
      hostEvent({ e: 'travel', caseId: G.caseId }); break;
    }
    case 'close': {
      if (pid !== 0 || G.phase !== 'case') return;
      const out = G.players.filter(q => active(q) && q.scene !== 'van');
      if (out.length) { hostEvent({ e: 'toast', to: pid, t: '🚐 Herkes karavanda olmalı: ' + out.map(q => q.name).join(', ') }); return; }
      finishCase(false); break;
    }
    case 'newcase': {
      if (pid !== 0 || G.phase !== 'result') return;
      G.phase = 'lobby'; G.C = null; G.result = null; G.hunt = false; G.placed = [];
      G.players.forEach((q, i) => { q.down = false; q.dead = false; q.downT = 0; q.cap = 0; q.selfUsed = false; if (q.scene !== 'van') tpPlayer(q, 'van', SC.van.spawn.x - 1 + i, SC.van.spawn.y); });
      hostEvent({ e: 'lobby' }); break;
    }
  }
}

/* ---------------- VAKA AKIŞI ---------------- */
function hostUpdate(dt) {
  if (G.phase === 'travel') {
    G.travelT -= dt;
    if (G.travelT <= 0) { G.phase = 'case'; G.caseT = 0; hostEvent({ e: 'arrive' }); }
    return;
  }
  if (G.phase !== 'case') return;
  const C = G.C;
  G.caseT += dt;
  // hazırlık → av döngüsü (korku düştükçe sakin evreler kısalır)
  if (G.caseT >= C.prepEnd) {
    G.huntT -= dt;
    if (G.huntT <= 0) {
      G.hunt = !G.hunt;
      const D = DIFFS[G.diff], hp = housePlayers(), avg = hp.length ? hp.reduce((a, p) => a + (p.fear ?? 100), 0) / hp.length : 100;
      G.huntT = G.hunt ? 28 + Math.random() * 14 + D.spd * 8 : (Math.max(18, 45 - D.spd * 15) + Math.random() * 15) * (0.55 + 0.45 * avg / 100);
      hostEvent({ e: 'hunt', on: G.hunt ? 1 : 0 });
      if (G.hunt) { const K = C.K; K.state = 'patrol'; K.goal = pickPatrol(false); if (C.type === 'gelin') pickBride(); }
    }
  }
  for (const p of G.players) {
    if (p.cap === 4 && p.down && !p.dead) { p.koT -= dt; p.downT = p.koT; if (p.koT <= 0) { p.down = false; p.cap = 0; p.downT = 0; hostEvent({ e: 'kwake', id: p.id }); } continue; } // baygın: ölüm süresi işlemez
    if (p.down && !p.dead) { if (p.cap && p.cap < 3) continue; p.downT -= dt; if (p.downT <= 0) { p.dead = true; p.down = false; hostEvent({ e: 'dead', id: p.id }); } continue; }
    if (!active(p) || p.scene !== 'house') continue;
    p.nt -= dt;
    if (p.nt <= 0) {
      if (p.run) { addNoise(p.x, p.y, 6, p.id, 1); p.nt = 0.3; }
      else if (p.srch) { addNoise(p.x, p.y, 4.5, p.id); p.nt = 0.3; }
      else if (p.emote && EMO[p.emote.k] && EMO[p.emote.k].loud) { addNoise(p.x, p.y, EMO[p.emote.k].loud, p.id); p.nt = 0.8; }
      else if (p.talk) { addNoise(p.x, p.y, 3.5, p.id); p.nt = 0.8; }
      else if (p.spd > 0.5 && !p.cr && !p.shoes) { addNoise(p.x, p.y, 2.2, p.id, 1); p.nt = 0.5; }
    }
  }
  personsUpdate(dt);
  kUpdate(dt);
  if (G.players.every(p => p.gone || p.dead || (p.down && p.selfUsed && p.cap === 3 && !(G.C.K.drag && G.C.K.drag.id === p.id)))) finishCase(true); // kendini çözme hakkı kalan ya da henüz bağlanmamış oyuncu varsa vaka sürer
}
function challengeDone(k) {
  const C = G.C;
  switch (k) {
    case 'rescue_mate': return G.mateRescued; case 'photo_k': return G.photos.has('K'); case 'no_hide': return !G.hidUsed;
    case 'fast': return G.caseT < 600; case 'trap': return G.trapHit; case 'ritual': return G.ritualUsed;
    case 'all_alive': { const a = C.persons.filter(p => p.alive || p.st === 'saved'); return a.length > 0 && C.persons.every(p => !p.alive || p.st === 'saved'); }
    case 'all_ev': return SUSPECTS[C.type].ev.every(e => G.evidence.has(e));
    case 'no_dead': return !G.players.some(p => p.dead || p.down);
  }
  return false;
}
function finishCase(failed) {
  const C = G.C, D = DIFFS[G.diff], lines = [];
  let sum = 0;
  const add = (t, v) => { lines.push([t, v]); sum += v; };
  for (const ps of C.persons) {
    const guess = G.report.persons[ps.id] || '?';
    if (ps.st === 'saved') add(`🚐 ${ps.name} kurtarıldı`, 150);
    const right = (guess === 'alive' && ps.alive) || (guess === 'dead' && !ps.alive);
    if (guess !== '?') add(`${right ? '✅' : '❌'} ${ps.name}: ${guess === 'alive' ? 'Diri' : 'Ölü'} dedin (gerçek: ${ps.alive ? 'Diri' : 'Ölü'})`, right ? 40 : 0);
  }
  const g = G.report.guess, ok = g === C.type;
  add(g ? `${ok ? '✅' : '❌'} Şüpheli tahmini: ${SUSPECTS[g].n} (gerçek: ${SUSPECTS[C.type].n})` : `❔ Şüpheli tahmini yok (gerçek: ${SUSPECTS[C.type].n})`, ok ? 250 : 0);
  if (G.evidence.size) add(`🔎 ${G.evidence.size} kanıt`, G.evidence.size * 15);
  const cp = [...G.photos].filter(x => x[0] === 'c').length; if (cp) add(`📷 ${cp} ceset fotoğrafı`, cp * 40);
  if (G.photos.has('K')) add('📷 Şüphelinin fotoğrafı', 80);
  if (!failed) for (const k of C.challenges) { const dn = challengeDone(k); add(`${dn ? '🏅' : '▫️'} Yan görev: ${CHALLENGES[k].n}`, dn ? 100 : 0); }
  const lost = G.players.filter(p => p.dead || p.down).length; if (lost) add(`💀 ${lost} ekip üyesi kayıp (eşyaları gitti)`, 0);
  let total = Math.round(sum * D.mult);
  if (failed) total = Math.round(total * 0.25);
  G.result = { failed: failed ? 1 : 0, lines, mult: D.mult, total, type: C.type, caseId: G.caseId, dead: G.players.filter(p => p.dead || p.down).map(p => p.id) };
  G.phase = 'result'; G.hunt = false;
  hostEvent({ e: 'result', r: G.result });
}
