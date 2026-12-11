'use strict';
/* =========================================================
   ÇEKİRDEK: sahneler, çarpışma, görüş, yol bulma, oyun durumu,
   vaka üretimi.
   ========================================================= */
const $ = id => document.getElementById(id);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const lerpAng = (a, b, t) => a + angDiff(b, a) * Math.min(1, t);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const r2 = v => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- sahneler ---------- */
const SC = { van: buildVan(), house: buildHouse() };
for (const s of Object.values(SC)) prepScene(s);
function prepScene(s) {
  const N = s.w * s.h;
  s.base = new Uint8Array(N); s.low = new Uint8Array(N); s.opq = new Uint8Array(N); s.door = new Int16Array(N).fill(-1); s.cover = new Uint8Array(N);
  s.objAt = Array.from({ length: N }, () => []);
  s.ghostBlock = new Uint8Array(N); s.part = new Uint8Array(N); s.rects = {};
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.g[y][x], i = y * s.w + x;
    if (SOLID_GROUND.has(c)) s.base[i] = 1;
    if (OPAQUE_GROUND.has(c)) s.opq[i] = 1;
    if (c === 'x' || c === 'G' || c === 'V') s.ghostBlock[i] = 1;
  }
  s.O.forEach((o, k) => {
    const T = OT[o.t] || {};
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
      if (x < 0 || y < 0 || x >= s.w || y >= s.h) continue;
      const i = y * s.w + x; s.objAt[i].push(k);
      if (o.t === 'door') { s.door[i] = k; continue; }
      if (T.solid) {
        const B = BOX[o.t];
        if (B) { s.part[i] = 1; (s.rects[i] = s.rects[i] || []).push({ x0: o.x + B[0], y0: o.y + B[1], x1: o.x + o.w - B[2], y1: o.y + o.h - B[3] }); }
        else s.base[i] = 1;
      }
      if (T.low) s.low[i] = 1;
      if (T.cover || T.low) s.cover[i] = 1;
    }
  });
  s.floors = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (!s.base[i] && !s.part[i] && !s.low[i] && s.door[i] < 0) s.floors.push({ x, y }); }
}
const inB = (s, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h;
// mod: 'p' oyuncu · 'pc' eğilmiş oyuncu · 'k' şüpheli (kapıları açabilir, yol bulurken geçer) · 'kc' şüpheli çarpışması · 'g' ruh
function solidAt(s, x, y, mode, precise) {
  if (!inB(s, x, y)) return true;
  const i = y * s.w + x;
  if (mode === 'g') return !!s.ghostBlock[i];
  if (s.base[i] || (!precise && s.part[i])) return true;
  if (s.low[i] && mode !== 'pc') return true;
  const d = s.door[i];
  if (d >= 0) { if (mode === 'k') return doorLocked(s, d); return !doorOpen(s, d); }
  return false;
}
const doorLocked = (s, k) => !!(s.O[k].lock && !(G && G.unlocked && G.unlocked[k]));
function doorOpen(s, k) { return !!(G && G.doors && G.doors[s.id + k]); }
function opaque(s, x, y) {
  if (!inB(s, x, y)) return true;
  const i = y * s.w + x; if (s.opq[i]) return true;
  const d = s.door[i]; return d >= 0 && !doorOpen(s, d);
}
function hits(s, x, y, r, mode) {
  const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solidAt(s, tx, ty, mode, true)) {
      const Rs = mode !== 'g' && inB(s, tx, ty) && s.rects[ty * s.w + tx];
      if (Rs) for (const b of Rs) { const cx = clamp(x, b.x0, b.x1), cy = clamp(y, b.y0, b.y1); if ((cx - x) ** 2 + (cy - y) ** 2 < r * r) return true; }
      continue;
    }
    const cx = clamp(x, tx, tx + 1), cy = clamp(y, ty, ty + 1);
    if ((cx - x) ** 2 + (cy - y) ** 2 < r * r) return true;
  }
  return false;
}
function moveC(s, e, dx, dy, r, mode) {
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.1) || 1; dx /= steps; dy /= steps;
  let moved = false;
  for (let i = 0; i < steps; i++) {
    if (dx) { e.x += dx; if (hits(s, e.x, e.y, r, mode)) e.x -= dx; else moved = true; }
    if (dy) { e.y += dy; if (hits(s, e.x, e.y, r, mode)) e.y -= dy; else moved = true; }
  }
  return moved;
}
function los(s, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) { const t = i / n; if (opaque(s, Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false; }
  return true;
}
// görüş hattı alçak eşya / çalıdan geçiyor mu (eğilmiş oyuncu için siper)
function coverBetween(s, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.25);
  for (let i = 1; i < n; i++) { const t = i / n, x = Math.floor(x0 + (x1 - x0) * t), y = Math.floor(y0 + (y1 - y0) * t); if (inB(s, x, y) && (s.cover[y * s.w + x] || s.base[y * s.w + x])) return true; }
  return false;
}
function walkLine(s, x0, y0, x1, y1, r, mode) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.15);
  for (let i = 1; i <= n; i++) { const t = i / n; if (hits(s, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, mode)) return false; }
  return true;
}
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function bfs(s, sx, sy, gx, gy, mode) {
  if (!inB(s, gx, gy) || solidAt(s, gx, gy, mode)) return null;
  const N = s.w * s.h, prev = new Int32Array(N).fill(-1), q = new Int32Array(N);
  let h = 0, t = 0; const st = sy * s.w + sx, g = gy * s.w + gx;
  if (st < 0 || st >= N) return null;
  prev[st] = st; q[t++] = st;
  while (h < t) {
    const c = q[h++]; if (c === g) break;
    const cx = c % s.w, cy = (c / s.w) | 0;
    for (const [dx, dy] of DIRS8) {
      const nx = cx + dx, ny = cy + dy;
      if (solidAt(s, nx, ny, mode)) continue;
      if (dx && dy && (solidAt(s, cx + dx, cy, mode) || solidAt(s, cx, cy + dy, mode))) continue;
      const n = ny * s.w + nx; if (prev[n] !== -1) continue;
      prev[n] = c; q[t++] = n;
    }
  }
  if (prev[g] === -1) return null;
  const path = [];
  for (let c = g; c !== st; c = prev[c]) path.push({ x: c % s.w + 0.5, y: ((c / s.w) | 0) + 0.5 });
  return path.reverse();
}
function castRay(s, ox, oy, a, maxD) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let mx = Math.floor(ox), my = Math.floor(oy);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy);
  let tx = dx > 0 ? (mx + 1 - ox) * ddx : (ox - mx) * ddx, ty = dy > 0 ? (my + 1 - oy) * ddy : (oy - my) * ddy, d = 0;
  for (let i = 0; i < 80; i++) {
    if (tx < ty) { d = tx; tx += ddx; mx += sx; } else { d = ty; ty += ddy; my += sy; }
    if (d >= maxD) return maxD;
    if (opaque(s, mx, my)) return Math.min(maxD, d + 0.3);
  }
  return maxD;
}
function roomAt(s, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  for (let i = 0; i < s.ROOMS.length; i++) { const r = s.ROOMS[i]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return i; }
  return -1;
}
const isIndoor = (s, x, y) => !!s.indoors && s.indoors.some(I => x >= I.x0 && x < I.x1 + 1 && y >= I.y0 && y < I.y1 + 1);
const roomFloors = (s, r) => s.floors.filter(f => f.x >= r.x0 && f.x <= r.x1 && f.y >= r.y0 && f.y <= r.y1);
function objRectDist(o, x, y) { const cx = clamp(x, o.x, o.x + o.w), cy = clamp(y, o.y, o.y + o.h); return Math.hypot(cx - x, cy - y); }
function objCenter(o) { return { x: o.x + o.w / 2, y: o.y + o.h / 2 }; }
function adjFree(s, o, from, mode = 'p') {
  let best = null, bd = 1e9;
  for (let y = o.y - 1; y <= o.y + o.h; y++) for (let x = o.x - 1; x <= o.x + o.w; x++) {
    if (x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) continue;
    if ((x < o.x || x >= o.x + o.w) && (y < o.y || y >= o.y + o.h)) continue; // köşeler hariç
    if (solidAt(s, x, y, mode)) continue;
    const p = { x: x + 0.5, y: y + 0.5 }, d = dist(p, from); if (d < bd) { bd = d; best = p; }
  }
  return best;
}

/* ---------- oyun durumu ---------- */
let G = null, role = 'solo', myId = 0, running = false;
const active = p => p && !p.down && !p.gone && !p.dead;
function newPlayer(id, name, look) {
  const sp = SC.van.spawn;
  return { id, name, look, col: ['#4fc3f7', '#ffb74d', '#9be37a', '#e38ad6'][id], scene: 'van', x: sp.x - 1 + id * 1.2, y: sp.y - 0.6, dir: -Math.PI / 2, hid: -1, down: false, downT: 0, dead: false, gone: false, run: false, cr: false, srch: false, nt: 0, emote: null, hand: null, spd: 0, tp: 0 };
}
function newWorld(players) {
  return {
    phase: 'lobby', mapId: 'house', diff: 1, t: 0, players, evq: [], noises: [],
    doors: {}, power: false, lights: {}, lamps: {}, tv: {}, searched: new Set(), floor: [], fps: [], blood: [], bloodSeen: new Set(),
    unlocked: {}, keys: {}, evidence: new Set(), report: { persons: {}, guess: null }, photos: new Set(), C: null, result: null, caseId: null, hunt: false, huntT: 0, caseT: 0, travelT: 0, flick: false, flickT: 0, placed: [], placeSeq: 0
  };
}
/* ---------- vaka üretimi (oda sahibinde) ---------- */
function genLook(g) {
  const L = LOOK_RND;
  return { g, skin: pick(L.skin), hair: pick(L.hair), hs: pick(g === 'm' ? L.hsM : L.hsF), shirt: pick(L.shirt), pants: pick(L.pants), hat: null, dress: g === 'f' && Math.random() < 0.35 };
}
function genCase(mapId, diff) {
  const s = SC[mapId], D = DIFFS[diff];
  const type = pick(SUSPECT_IDS), ghost = !!SUSPECTS[type].walls;
  const RI = s.ROOMS.map((r, i) => i);
  // sığınak: ruhlar kilitli odalara da girebilir; bodruma kimse kendiliğinden inmez
  const lair = pick(RI.filter(i => !s.ROOMS[i].hall && !s.ROOMS[i].base && (ghost || !s.ROOMS[i].lock)));
  const persons = [], used = new Set();
  // kayıplar evin içinde: en az biri kilitli odada ya da bodrumda
  const hold = RI.filter(i => s.ROOMS[i].hold), deep = hold.filter(i => s.ROOMS[i].lock || s.ROOMS[i].base);
  const roomsFor = shuffle([...hold]);
  for (let i = 0; i < D.persons; i++) {
    const g = Math.random() < 0.5 ? 'm' : 'f';
    let name; do { name = pick(g === 'm' ? NAMES_M : NAMES_F) + ' ' + pick(SURN); } while (used.has(name)); used.add(name);
    const ri = i === 0 ? pick(deep) : (roomsFor.find(r => !persons.some(p => p.room === r)) ?? pick(hold));
    const nearDoor = f => [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => inB(s, f.x + dx, f.y + dy) && s.door[(f.y + dy) * s.w + f.x + dx] >= 0);
    const F0 = roomFloors(s, s.ROOMS[ri]), F = F0.filter(f => !nearDoor(f)).length ? F0.filter(f => !nearDoor(f)) : F0;
    let f; for (let k = 0; k < 30; k++) { f = pick(F); if (!persons.some(p => Math.hypot(p.x - f.x - 0.5, p.y - f.y - 0.5) < 2) && !s.O.some(o => o.t === 'stairs' && o.x === f.x && o.y === f.y)) break; }
    persons.push({ id: i, name, g, age: 16 + Math.floor(Math.random() * 40), look: genLook(g), alive: Math.random() < 0.55, x: f.x + 0.5, y: f.y + 0.5, room: ri, dir: Math.PI / 2, st: 'lost', follow: -1, seen: Math.floor(Math.random() * 9) + 2, note: pick(LAST_SEEN) });
  }
  if (!persons.some(p => p.alive)) persons[0].alive = true;
  const blood = [];
  if (SUSPECTS[type].ev.includes('K')) {
    const rooms = [lair, Math.floor(Math.random() * s.ROOMS.length), Math.floor(Math.random() * s.ROOMS.length)];
    for (const ri of rooms) { const r = s.ROOMS[ri]; for (let k = 0; k < 4; k++) blood.push({ x: r.x0 + 0.5 + Math.random() * (r.x1 - r.x0), y: r.y0 + 0.5 + Math.random() * (r.y1 - r.y0), r: 0.18 + Math.random() * 0.2 }); }
  }
  const lr = s.ROOMS[lair], lf = pick(roomFloors(s, lr));
  // anahtarlar: her kilitli kapının anahtarı aranabilir bir eşyada (hücre anahtarı bodrumda)
  const keys = {}, searchable = s.O.map((o, i) => i).filter(i => OT[s.O[i].t] && OT[s.O[i].t].search);
  s.O.forEach((o, k) => {
    if (o.t !== 'door' || !o.lock) return;
    const dr = roomAt(s, o.x + 0.5, o.y + 1.5) >= 0 ? roomAt(s, o.x + 0.5, o.y + 1.5) : roomAt(s, o.x + 1.5, o.y + 0.5), inBase = dr >= 0 && !!s.ROOMS[dr].base, ok = searchable.filter(j => { const q = s.O[j], r = roomAt(s, q.x + q.w / 2, q.y + q.h / 2); if (r < 0) return false; const R = s.ROOMS[r]; return !R.lock && !!R.base === inBase && !Object.values(keys).includes(j); });
    if (ok.length) keys[k] = pick(ok);
  });
  // davranış ipuçları: yerde süsler
  const decor = [], rp = () => { const r = s.ROOMS[Math.random() < 0.5 ? lair : Math.floor(Math.random() * s.ROOMS.length)]; return { x: r.x0 + 0.6 + Math.random() * (r.x1 - r.x0 - 0.2), y: r.y0 + 0.6 + Math.random() * (r.y1 - r.y0 - 0.2) }; };
  const dk = { kuklaci: 'doll', pence: 'scratch', acgozlu: 'food', gurultucu: 'broken' }[type];
  if (dk) for (let i = 0; i < 5; i++) decor.push({ k: dk, ...rp(), a: Math.random() * 6 });
  if (type === 'acgozlu') persons.forEach(p => decor.push({ k: 'food', x: p.x + 0.7, y: p.y + 0.3, a: 1 }));
  const chPool = Object.keys(CHALLENGES).filter(k => !CHALLENGES[k].multi || G.players.length > 1);
  const challenges = shuffle(chPool).slice(0, 2);
  return {
    decor, challenges,
    type, lair, persons, blood, witness: pick(WITNESS[type]), prepEnd: D.prep, spd: D.spd,
    keys, K: { x: lf.x + 0.5, y: lf.y + 0.5, dir: Math.PI / 2, state: 'idle', goal: null, path: null, repath: 0, seenT: -99, lastSeen: null, target: -1, checkSpot: -1, timer: 0, stun: 0, hc: 5, stuck: 0, moving: false, det: {}, doorWait: 0, fpAcc: 0, vis: 0, pspd: 0, flashCD: 0, bride: -1, ventT: 20, throwT: 5, clueT: 15, bait: -1, slow: 1 },
    temps: Array.from({ length: s.ROOMS.length }, (_, i) => i === lair ? (SUSPECTS[type].ev.includes('S') ? -3 - Math.random() * 4 : 7 + Math.random() * 3) : 15 + Math.random() * 5)
  };
}
