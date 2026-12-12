'use strict';
/* =========================================================
   ARAYÜZ: kayıt, ayarlar, girdi (Yeşiltepe tarzı), yerel oyuncu,
   cihazlar, envanter, konsol, sonuç ekranı, ana menü, sesler,
   olaylar, ana döngü.
   ========================================================= */
/* ---------------- KAYIT (dönen yedekli) ---------------- */
const SAVE_KEY = 'ke_save_v1';
function loadSave() {
  for (const k of [SAVE_KEY, SAVE_KEY + '_b0', SAVE_KEY + '_b1', SAVE_KEY + '_b2']) {
    try { const o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && typeof o.money === 'number') return o; } catch (e) { }
  }
  return { v: 1, name: localStorage.getItem('ke_name') || '', money: 0, cases: 0, solved: 0, n: 0, paid: [] };
}
let SAVE = loadSave();
function saveGame() {
  try {
    SAVE.n = (SAVE.n || 0) + 1; const js = JSON.stringify(SAVE);
    localStorage.setItem(SAVE_KEY, js); localStorage.setItem(SAVE_KEY + '_b' + (SAVE.n % 3), js);
  } catch (e) { }
}
const SET_DEF = { bright: 0.5, vib: true, names: true, mic: false, ptt: false, vvol: 1, vol: 0.9, sfxv: 1, ambv: 1, gfx: 2, view: 1, shake: true, fps: false, ui: 1, autofs: true, anim: true };
const SET = Object.assign({ ...SET_DEF }, (() => { try { return JSON.parse(localStorage.getItem('ke_set') || '{}'); } catch (e) { return {}; } })());
const saveSet = () => { try { localStorage.setItem('ke_set', JSON.stringify(SET)); } catch (e) { } };
let myName = SAVE.name || 'Dedektif';
function myLook(id) {
  try { const pr = JSON.parse(localStorage.getItem('dc_prof_v1') || 'null'); if (pr && pr.look && typeof pr.look === 'object') return pr.look; } catch (e) { }
  return DEFAULT_LOOKS[id] || DEFAULT_LOOKS[0];
}

/* ---------------- GİRDİ ----------------
   Dokun = oraya yürü · eşyaya dokun = git ve kullan · basılı tut = parmağı takip et
   İki kez dokun (ve basılı tut) = koş · Eğil düğmesi (C) · PC: WASD, Shift, E, C, F, Q, 1-4 */
const keys = {};
let actDown = false, actPressed = false;
const ptr = { id: null, sx: 0, sy: 0, hx: 0, hy: 0, t0: 0, mv: 0, hold: false, run: false, mouse: false };
let lastTap = { t: 0, x: -9, y: -9 }, walk = null, tapMark = null;
const uiOpen = () => !$('console').classList.contains('hidden') || !$('rackUI').classList.contains('hidden') || !$('panoUI').classList.contains('hidden') || !$('result').classList.contains('hidden');
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (!running) return;
  if (e.code === 'Escape') { closeOverlays(); $('emoteMenu').classList.add('hidden'); return; }
  if (uiOpen()) return;
  if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) { actDown = true; actPressed = true; }
  if (e.code === 'KeyQ' && !e.repeat) toggleEmotes();
  if (e.code === 'KeyC' && !e.repeat) toggleCrouch();
  if (e.code === 'KeyF' && !e.repeat) useItem();
  if (/^Digit[1-4]$/.test(e.code)) selectSlot(+e.code[5] - 1);
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyE' || e.code === 'Space') actDown = false; });
cv.addEventListener('pointerdown', e => {
  audioInit(); $('emoteMenu').classList.add('hidden');
  if (!running || !G || ptr.id !== null || uiOpen()) return;
  const now = performance.now(), w = screenToWorld(e.clientX, e.clientY);
  Object.assign(ptr, { id: e.pointerId, sx: e.clientX, sy: e.clientY, hx: e.clientX, hy: e.clientY, t0: now, mv: 0, hold: false, mouse: e.pointerType === 'mouse' });
  ptr.run = now - lastTap.t < 400 && Math.abs(Math.floor(w.x) - lastTap.x) <= 1 && Math.abs(Math.floor(w.y) - lastTap.y) <= 1;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
});
cv.addEventListener('pointermove', e => { if (e.pointerId !== ptr.id) return; ptr.hx = e.clientX; ptr.hy = e.clientY; ptr.mv = Math.max(ptr.mv, Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy)); });
cv.addEventListener('pointerup', e => {
  if (e.pointerId !== ptr.id) return;
  if (!ptr.hold && ptr.mv < (ptr.mouse ? 8 : 30) && performance.now() - ptr.t0 < 700 && G && running) tapAt(ptr.sx, ptr.sy, ptr.run);
  ptr.id = null; ptr.hold = false;
});
cv.addEventListener('pointercancel', e => { if (e.pointerId === ptr.id) { ptr.id = null; ptr.hold = false; } });
// fareyle bakış (sadece bilgisayar): fare oynayınca karakter fareye döner; dokunmatik kullanılınca ya da fare çıkınca kapanır
const mAim = { on: false, x: 0, y: 0 };
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mAim.on = true; mAim.x = e.clientX; mAim.y = e.clientY; });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mAim.on = false; });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') mAim.on = false; }, true);
addEventListener('blur', () => { mAim.on = false; });
function aimDir(me) {
  if (!mAim.on || me.hid >= 0 || me.down || me.gone || me.emote || hold || uiOpen()) return null;
  const w = screenToWorld(mAim.x, mAim.y), dx = w.x - me.x, dy = w.y + 0.4 - me.y;
  return Math.hypot(dx, dy) > 0.35 ? Math.atan2(dy, dx) : null;
}
function bindHold(el, on, off) {
  el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); on(); }, { passive: false });
  el.addEventListener('touchend', e => { e.preventDefault(); off && off(); }, { passive: false });
  el.addEventListener('touchcancel', () => off && off());
  el.addEventListener('mousedown', e => { e.preventDefault(); on(); });
  if (off) { el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off); }
}
bindHold($('act'), () => { actDown = true; actPressed = true; audioInit(); }, () => { actDown = false; });
bindHold($('crBtn'), () => { audioInit(); toggleCrouch(); });
bindHold($('useBtn'), () => { audioInit(); useItem(); });
addEventListener('contextmenu', e => e.preventDefault());
function keyVec() {
  let vx = 0, vy = 0;
  if (keys.KeyW || keys.ArrowUp) vy -= 1; if (keys.KeyS || keys.ArrowDown) vy += 1;
  if (keys.KeyA || keys.ArrowLeft) vx -= 1; if (keys.KeyD || keys.ArrowRight) vx += 1;
  if (vx || vy) { const m = Math.hypot(vx, vy); return [vx / m, vy / m]; }
  return null;
}
function holdDir(me) {
  if (ptr.id === null || ptr.mouse) return null;
  if (!ptr.hold) { if (performance.now() - ptr.t0 < 220 && ptr.mv < 30) return null; ptr.hold = true; walk = null; tapMark = null; }
  const w = screenToWorld(ptr.hx, ptr.hy), dx = w.x - me.x, dy = w.y + 0.4 - me.y, d = Math.hypot(dx, dy);
  return d < 0.35 ? null : [dx / d, dy / d];
}

/* ---------------- HEDEFLER ve BAĞLAM EYLEMİ ---------------- */
const INTERACT = new Set(['stairs', 'door', 'switch', 'fusebox', 'console', 'rack', 'vandoor', 'vanexit', 'mirror', 'tvwall', 'extinguisher', 'tvunit', 'car', 'mower', 'doghouse', 'fridge']);
const isInter = o => INTERACT.has(o.t) || (OT[o.t] && (OT[o.t].hide || OT[o.t].search));
const curScene = () => SC[G.players[myId].scene];
const persons = () => (G.C && G.players[myId].scene === 'house') ? G.C.persons : [];
function targetAt(w) {
  const me = G.players[myId], s = curScene();
  for (const p of G.players) if (p.id !== myId && p.scene === me.scene && p.down && !p.dead && Math.abs(w.x - p.x) < 0.6 && w.y > p.y - 0.9 && w.y < p.y + 0.5) return { kind: 'mate', id: p.id };
  for (const ps of persons()) if (ps.st !== 'saved' && ps.st !== 'follow' && Math.abs(w.x - ps.x) < 0.6 && w.y > ps.y - 1 && w.y < ps.y + 0.5) return { kind: 'person', i: ps.id };
  const tx = Math.floor(w.x), ty = Math.floor(w.y);
  for (const [ox, oy] of [[0, 0], [0, 1]]) {
    if (!inB(s, tx + ox, ty + oy)) continue;
    const L = s.objAt[(ty + oy) * s.w + tx + ox].filter(k => isInter(s.O[k]));
    if (L.length) return { kind: 'obj', i: L[L.length - 1] };
  }
  return null;
}
function tgtPoint(t) {
  if (t.kind === 'mate') return G.players[t.id];
  if (t.kind === 'person') return G.C.persons[t.i];
  return objCenter(curScene().O[t.i]);
}
function tgtDist(me, t) { if (t.kind === 'obj') { const o = curScene().O[t.i]; return o ? objRectDist(o, me.x, me.y) : 99; } const p = tgtPoint(t); return p ? dist(me, p) : 99; }
const FLAVOR = {
  mirror: 'Aynada yorgun bir dedektif görüyorsun.', tvwall: 'Mantar pano: fotoğraflar, notlar, kırmızı ip. Vakayı konsoldan seçebilirsin.', extinguisher: 'Yangın söndürücü. Umarım gerekmez.',
  tvunit: 'Eski bir televizyon. Ekranında karıncalar…', car: 'Kilitli bir araba. İçinde kimse yok.', mower: 'Paslı bir çim biçme makinesi.', fridge: null
};
function targetCtx(me, t) {
  if (!t) return null;
  const d = tgtDist(me, t);
  if (t.kind === 'mate') { const p = G.players[t.id]; return p && p.down && !p.dead && d < 1.3 ? { a: 'rescue', d: { i: p.id }, label: 'İpi Çöz', need: 2.5, tgt: t } : null; }
  if (t.kind === 'person') {
    const ps = G.C.persons[t.i]; if (!ps || d > 1.3) return null;
    if (ps.alive && ps.st === 'lost') return { a: 'free', d: { i: ps.id }, label: 'İpini Çöz', need: 2.5, tgt: t };
    if (ps.alive && ps.st === 'wait') return { a: 'lead', d: { i: ps.id }, label: 'Peşimden Gel', instant: 1, tgt: t };
    if (!ps.alive && ps.st === 'dead') return { a: 'inspect', d: { i: ps.id }, label: 'İncele', need: 1.2, tgt: t };
    if (!ps.alive) return { a: null, label: '✝️ ' + ps.name.split(' ')[0], tgt: t };
    return null;
  }
  const s = curScene(), o = s.O[t.i]; if (!o) return null;
  const T = OT[o.t] || {};
  if (d > (o.t === 'vandoor' ? 1.6 : o.t === 'tvwall' ? 1.9 : 1.25)) return null; // pano konsol masasının arkasında: masanın önünden uzanılır
  if (o.t === 'mirror' && me.y < o.y + 1) return null;
  if (o.t === 'fusebox' && isIndoor(s, me.x, me.y)) return null; // sigorta dış duvarda: yalnız dışarıdan kullanılır // ayna mutfağa bakar: banyo tarafından kullanılmaz
  const caseOn = G.phase === 'case';
  if (o.t === 'door') return doorLocked(s, t.i) ? { a: 'door', d: { i: t.i }, label: '🔒 Kilitli', instant: 1, tgt: t } : { a: 'door', d: { i: t.i }, label: doorOpen(s, t.i) ? 'Kapat' : 'Aç', instant: 1, tgt: t };
  if (o.t === 'stairs') return caseOn ? { a: 'stairs', d: { i: t.i }, label: o.down ? '⬇️ Bodruma in' : '⬆️ Yukarı çık', need: 0.6, tgt: t } : null;
  if (T.hide) { if (!caseOn) return null; return G.players.some(p => p.hid === t.i) ? { a: null, label: 'Dolu', tgt: t } : { a: 'hide', d: { i: t.i }, label: T.hide, instant: 1, tgt: t }; }
  if (T.search) { if (!caseOn) return null; return G.searched.has(t.i) ? { a: null, label: 'Boş', tgt: t } : { a: 'search', d: { i: t.i }, label: T.search, need: 1.6, tgt: t }; }
  if (o.t === 'switch') { const v = SW_DIR[switchFace(s, o)], fx = o.x + 0.5 + v[0], fy = o.y + 0.5 + v[1]; if (Math.abs(me.x - fx) > 0.6 || Math.abs(me.y - fy) > 0.6) return null; } // yalnız önündeki kareden
  if (o.t === 'switch') return { a: 'switch', d: { i: t.i }, label: '💡 Işık', instant: 1, tgt: t };
  if (o.t === 'fusebox') return { a: 'fuse', label: '⚡ Sigorta', need: 0.8, tgt: t };
  if (o.t === 'console') return { a: '@console', label: '🖥️ Konsol', instant: 1, tgt: t };
  if (o.t === 'rack') return { a: '@rack', label: '🎒 Ekipman', instant: 1, tgt: t };
  if (o.t === 'vandoor') return { a: 'van_in', label: '🚐 Bin', instant: 1, tgt: t };
  if (o.t === 'vanexit') return { a: 'van_out', label: '🚪 Çık', instant: 1, tgt: t };
  if (o.t === 'tvwall') return { a: '@pano', label: '📌 Pano', instant: 1, tgt: t };
  if (FLAVOR[o.t]) return { a: '@say', txt: FLAVOR[o.t], label: '👀 Bak', instant: 1, tgt: t };
  return null;
}
function getCtx(me) {
  if (!me || me.gone) return null;
  if (me.dead) return { a: null, label: '👻' };
  if (me.down && me.cap === 4) return { a: null, label: 'Baygınsın' };
  if (me.down) return { a: null, label: me.cap === 3 ? (me.selfUsed ? 'Bağlısın' : 'İpi çöz (1 hak)') : 'Sürükleniyorsun' };
  if (me.hid >= 0) return { a: 'unhide', label: 'Çık', instant: 1 };
  let best = null, bd = 1e9;
  const consider = (t, bonus) => { const c = targetCtx(me, t); if (!c) return; const pt = tgtPoint(t), face = Math.abs(angDiff(Math.atan2(pt.y - me.y, pt.x - me.x), me.dir)); const sc = tgtDist(me, t) + face * 0.25 - bonus - (c.a ? 0.3 : 0); if (sc < bd) { bd = sc; best = c; } };
  for (const p of G.players) if (p !== me && p.scene === me.scene && p.down && !p.dead) consider({ kind: 'mate', id: p.id }, 0.5);
  for (const ps of persons()) if (ps.st !== 'saved' && ps.st !== 'follow') consider({ kind: 'person', i: ps.id }, 0.4);
  const s = curScene(), tx = Math.floor(me.x), ty = Math.floor(me.y), seen = new Set();
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) { if (!inB(s, x, y)) continue; for (const k of s.objAt[y * s.w + x]) if (!seen.has(k) && isInter(s.O[k])) { seen.add(k); consider({ kind: 'obj', i: k }, 0); } }
  return best;
}
function doAction(a, d) { if (role === 'guest') send({ t: 'req', a, d }); else hostAct(myId, a, d); }
function startCtx(me, c, auto) {
  if (!c || !c.a) return;
  if (c.tgt) { const pt = tgtPoint(c.tgt); me.dir = Math.atan2(pt.y - me.y, pt.x - me.x); }
  me.emote = null;
  if (c.a[0] === '@') { walk = null; if (c.a === '@console') openConsole(); else if (c.a === '@rack') openRack(); else if (c.a === '@pano') openPano(); else if (c.a === '@say') toast(c.txt); return; }
  if (c.instant) doAction(c.a, c.d);
  else hold = { a: c.a, d: c.d, tgt: c.tgt, t: 0, need: c.need, auto };
}
function tapAt(cx, cy, run) {
  const me = G.players[myId]; if (!me) return;
  if (me.hid >= 0) { doAction('unhide'); return; }
  if (me.down || me.gone) return;
  const s = curScene(), w = screenToWorld(cx, cy), tx = Math.floor(w.x), ty = Math.floor(w.y), mode = me.cr ? 'pc' : 'p';
  if (pingMode) { pingMode = false; doAction('qm', { k: 'ping', x: w.x, y: w.y + 0.3 }); return; }
  lastTap = { t: run ? 0 : performance.now(), x: tx, y: ty };
  const tgt = me.dead ? null : targetAt(w);
  if (tgt) { const c = targetCtx(me, tgt); if (c) { walk = null; if (c.a) startCtx(me, c, true); else toast(c.label); return; } }
  let goal;
  if (!tgt) { if (solidAt(s, tx, ty, mode)) return; goal = { x: tx, y: ty }; }
  // pano konsol masasının arkasında: dokununca masanın önüne yürünür
  else if (tgt.kind === 'obj') { const to = s.O[tgt.i], a = adjFree(s, to.t === 'tvwall' ? s.O.find(q => q.t === 'console') || to : to, me, mode); if (!a) return; goal = { x: Math.floor(a.x), y: Math.floor(a.y) }; }
  else { const p = tgtPoint(tgt); goal = { x: Math.floor(p.x), y: Math.floor(p.y) }; }
  const path = bfs(s, Math.floor(me.x), Math.floor(me.y), goal.x, goal.y, mode);
  if (!path) return;
  if (!path.length) path.push({ x: goal.x + 0.5, y: goal.y + 0.5 });
  if (!tgt) path[path.length - 1] = { x: clamp(w.x, tx + 0.25, tx + 0.75), y: clamp(w.y + 0.4, ty + 0.3, ty + 0.7) };
  walk = { path, tgt, run, lx: me.x, ly: me.y, ts: performance.now() };
  tapMark = { x: tx + 0.5, y: ty + 0.5, t: performance.now() };
}
function walkStep(me) {
  const w = walk, now = performance.now(), P = w.path, s = curScene(), mode = me.cr ? 'pc' : 'p';
  if (Math.hypot(me.x - w.lx, me.y - w.ly) > 0.03) { w.lx = me.x; w.ly = me.y; w.ts = now; } else if (now - w.ts > 900) { walk = null; return null; }
  if (w.tgt) { const c = targetCtx(me, w.tgt); if (c && P.length <= 2) { walk = null; if (c.a) startCtx(me, c, true); return null; } }
  for (let i = 0; i < 4 && P.length > 1 && walkLine(s, me.x, me.y, P[1].x, P[1].y, PR, mode); i++) P.shift();
  while (P.length && Math.hypot(P[0].x - me.x, P[0].y - me.y) < 0.12) P.shift();
  if (!P.length) { walk = null; if (w.tgt) { const c = targetCtx(me, w.tgt); if (c && c.a) startCtx(me, c, true); } return null; }
  const dx = P[0].x - me.x, dy = P[0].y - me.y, d = Math.hypot(dx, dy);
  return [dx / d, dy / d];
}

/* ---------------- YEREL OYUNCU ---------------- */
let stamina = 1, tired = false, hold = null, curCtx = null;
function toggleCrouch() {
  const me = G && G.players[myId]; if (!me || !active(me) || me.hid >= 0) return;
  if (me.cr && hits(curScene(), me.x, me.y, PR, 'p')) { toast('Burada ayağa kalkamazsın, önce çık.'); return; }
  me.cr = !me.cr; me.emote = null;
}
function unstick(s, e, mode) {
  for (let r = 0.05; r <= 0.8; r += 0.05) for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, nx = e.x + Math.cos(a) * r, ny = e.y + Math.sin(a) * r;
    if (!hits(s, nx, ny, PR, mode)) { e.x = nx; e.y = ny; return true; }
  }
  return false;
}
function localControl(dt) {
  const me = G.players[myId]; if (!me) return;
  const s = curScene(), c = getCtx(me);
  if (actPressed && c && c.a) { walk = null; startCtx(me, c, false); }
  actPressed = false;
  if (me.down && !me.dead && me.cap === 3 && !me.selfUsed) { // bağlıyken E basılı: ipi gevşet (vaka başına 1 kez)
    if (actDown) { untieP = Math.min(1, untieP + dt / 3); if (untieP >= 1) { untieP = 0; doAction('selffree'); } }
    else untieP = Math.max(0, untieP - dt * 0.25);
  } else untieP = 0;
  let v = keyVec(), src = 'key';
  if (v) walk = null;
  if (!v) { v = holdDir(me); src = 'hold'; }
  if (!v && walk && !hold) { v = walkStep(me); src = 'walk'; }
  if (hold) {
    const c2 = targetCtx(me, hold.tgt);
    if (!c2 || c2.a !== hold.a || (!hold.auto && !actDown) || (v && src !== 'walk')) hold = null;
    else { hold.t += dt; if (hold.t >= hold.need) { doAction(hold.a, hold.d); hold = null; } }
  }
  curCtx = hold ? targetCtx(me, hold.tgt) : c;
  me.srch = !!(hold && hold.a === 'search');
  let [vx, vy] = v || [0, 0];
  if (me.hid >= 0 || me.down || me.gone || hold || uiOpen()) { vx = vy = 0; walk = null; }
  const mag = Math.hypot(vx, vy);
  const runReq = !me.cr && !me.dead && (keys.ShiftLeft || keys.ShiftRight || (src === 'hold' && ptr.run) || (src === 'walk' && walk && walk.run));
  const wantRun = runReq && mag > 0.1 && !tired;
  if (wantRun) { stamina -= dt / 3.4; if (stamina <= 0) { stamina = 0; tired = true; } }
  else { stamina = Math.min(1, stamina + dt / (mag > 0.1 ? 6 : 4)); if (tired && stamina > 0.4) tired = false; }
  me.run = wantRun && me.spd > 3;
  // hız: hızlı kalkış (≈0,15 sn), koşuya yumuşak geçiş; nefes bitince yorgun yürüyüş
  const walkV = tired ? 1.7 : 2.1;
  const target = (mag < 0.1 ? 0 : me.dead ? 2.8 : me.cr ? 1.25 : wantRun ? 4.6 * (energyT > 0 ? 1.25 : 1) : walkV * (energyT > 0 ? 1.15 : 1)) * (dazeT > 0 ? 0.4 : 1);
  const mode = me.cr ? 'pc' : 'p', lv = me._lv;
  // güvenlik ağı: bir sebeple duvara / kapıya gömülü kaldıysan en yakın boş noktaya çık (saklanırken değil)
  if (me.hid < 0 && !me.down && !me.gone && hits(s, me.x, me.y, PR, mode)) unstick(s, me, mode);
  if (mag > 0.1) {
    // koşarken ters yöne dönüş: bir anlık yavaşlama (ağırlık hissi)
    if (lv && me.spd > 3 && vx * lv[0] + vy * lv[1] < -0.3) me.spd = Math.max(walkV, me.spd * 0.55);
    me.spd += (target - me.spd) * Math.min(1, dt * (target > me.spd ? (me.spd < 2 ? 14 : 6) : 10));
  }
  if (mag > 0.1 && me.spd > 0.05) {
    if (me.emote) me.emote = null;
    const ox = me.x, oy = me.y, want = me.spd * dt;
    moveC(s, me, vx * want, vy * want, PR, mode);
    // köşe kaydırma: kapı kasasına / eşya köşesine sürtünce boşluğa doğru kay
    if (Math.hypot(me.x - ox, me.y - oy) < want * 0.5 && (Math.abs(vx) > 0.85 || Math.abs(vy) > 0.85)) {
      const px = -vy, py = vx; let best = 0;
      for (let o = 0.06; o <= 0.361 && !best; o += 0.06) for (const sg of [1, -1]) {
        const nx = me.x + px * o * sg, ny = me.y + py * o * sg;
        if (!hits(s, nx, ny, PR, mode) && !hits(s, nx + vx * 0.15, ny + vy * 0.15, PR, mode)) { best = o * sg; break; }
      }
      if (best) { const st = Math.sign(best) * Math.min(Math.abs(best), want); moveC(s, me, px * st, py * st, PR, mode); }
    }
    if (aimDir(me) === null) me.dir = lerpAng(me.dir, Math.atan2(vy, vx), dt * 12);
    if (Math.hypot(me.x - ox, me.y - oy) < me.spd * dt * 0.2) me.spd *= 0.8;
    me._lv = src === 'walk' ? null : [vx, vy];
  } else if (mag < 0.1) {
    // tuş bırakılınca kısa yavaşlama (≈0,1 sn); otomatik yürüyüş, saklanma, ekran açıkken anında dur
    if (lv && me.spd > 0.05 && me.hid < 0 && !me.down && !me.gone && !hold && !uiOpen()) {
      me.spd = Math.max(0, me.spd - dt * 36);
      moveC(s, me, lv[0] * me.spd * dt, lv[1] * me.spd * dt, PR, mode);
    } else me.spd = 0;
    if (me.spd <= 0) me._lv = null;
  }
  const aim = aimDir(me); if (aim !== null) me.dir = lerpAng(me.dir, aim, dt * 18);
  stepSound(dt, me);
  if (me.emote) { const E = EMO[me.emote.k]; if (!E || !active(me) || me.hid >= 0 || (E.dur && Date.now() - me.emote.t > E.dur)) me.emote = null; }
  me.hand = heldItem(); me.shoes = inv.includes('ayakkabi'); me.tz = inv.includes('telsiz'); me.scentT = G.t + scentT; me.talk = typeof micTalking !== 'undefined' && micTalking;
  deviceTick(dt, me);
}

/* ---------------- ENVANTER, CİHAZLAR, TAKVİYELER ---------------- */
let inv = [null, null, null, null], sel = 0, evSent = {}, useCD = 0, compassSpin = 0, recT = 0, devBeep = '';
let useRaiseT = 0; // eşya kullanılınca elde kısa süre kalkar (çizim)
let fear = 100, bat = 1, dazeT = 0, energyT = 0, scentT = 0, pingMode = false;
try { const v = JSON.parse(localStorage.getItem('ke_inv') || 'null'); if (Array.isArray(v) && v.length === 4) inv = v.map(x => ITEMS[x] ? x : null); } catch (e) { }
if (!SAVE.own) { const yeni = !SAVE.cases && !SAVE.n && !SAVE.money; SAVE.own = { ...(yeni ? START_OWN : LEGACY_OWN) }; if (yeni) SAVE.money = START_MONEY; saveGame(); }
const saveInv = () => { try { localStorage.setItem('ke_inv', JSON.stringify(inv)); } catch (e) { } };
const heldItem = () => inv[sel] || null;
const batScale = () => bat > 0 ? 0.55 + 0.45 * Math.min(1, bat * 2.5) : 0.4;
function selectSlot(i) { sel = sel === i && inv[i] ? sel : i; buildInv(); }
function buildInv() {
  const el = $('inv'); el.innerHTML = '';
  inv.forEach((it, i) => {
    const b = document.createElement('div'); b.className = 'slot' + (i === sel ? ' on' : '');
    if (!it) b.className += ' e';
    b.innerHTML = it ? `${itIco(it)}<small>${itShort(it)}</small><i>${i + 1}</i>` : `<i>${i + 1}</i>`; b.title = it ? `${ITEMS[it].n} (${i + 1})` : `Boş yuva (${i + 1})`;
    bindHold(b, () => { audioInit(); if (i === sel && it && ITEMS[it].use) useItem(); else selectSlot(i); });
    el.appendChild(b);
  });
  const it = heldItem(); $('useBtn').classList.toggle('hidden', !it || !ITEMS[it].use); if (it && ITEMS[it].use) $('useBtn').innerHTML = `${ico('hand')}${ITEMS[it].use}<small>F</small>`;
}
function consume() { inv[sel] = null; saveInv(); buildInv(); }
function requestEv(k) { if (!G || !G.C || G.evidence.has(k) || (evSent[k] && performance.now() - evSent[k] < 3000)) return; evSent[k] = performance.now(); doAction('ev', { k }); }
function roomTemp(me) {
  const s = SC.house, ri = roomAt(s, me.x, me.y);
  if (!G.C) return 18;
  if (!isIndoor(s, me.x, me.y)) return 9 + Math.sin(G.t / 7) * 0.4;
  if (ri < 0) return 16;
  return G.C.temps[ri] + Math.sin(G.t * 1.3 + ri) * 0.6;
}
// eşya kullanım sesleri (gerçek kayıt; yüklenmediyse eski sentez sese döner)
const IT_SND = { adrenalin: 0.6, pil: 0.55, tuz: 0.55, mum: 0.6, muhur: 0.5, kapan: 0.7, et: 0.6, alarm: 0.5, tel: 0.55, su: 0.55, ayna: 0.5 };
function itSnd(k, fb) { const n = k === 'alarm' ? 'it_alarm_kur' : 'it_' + k; if (!sPlay([n], IT_SND[k] || 0.5) && fb) fb(); }
function useItem() {
  const me = G && G.players[myId], it = heldItem(); if (!me || !it || !active(me) || me.hid >= 0 || useCD > 0) return;
  const I = ITEMS[it]; useRaiseT = performance.now();
  // takviyeler her yerde kullanılabilir
  if (it === 'adrenalin') { itSnd('adrenalin'); stamina = 1; tired = false; fear = Math.min(100, fear + 25); toast('💉 Adrenalin! Nefesin yerine geldi.'); consume(); return; }
  if (it === 'enerji') { sPlay(['it_enerji_ac'], 0.55); setTimeout(() => sPlay(['it_enerji_ic'], 0.55), 650); energyT = 15; toast('🥤 15 saniye daha hızlısın!'); consume(); return; }
  if (it === 'koku') { scentT = 60; toast('🌫️ 60 saniye boyunca kokun alınmaz.'); consume(); sfx.spray(); return; }
  if (it === 'pil') { itSnd('pil'); bat = 1; toast('🔋 Fener pili doldu.'); consume(); return; }
  if (me.scene !== 'house' || !G.C || G.phase !== 'case') { toast(I.d); return; }
  if (I.place) { doAction('place', { k: it }); consume(); useCD = 0.5; itSnd(it, sfx.click); return; }
  if (it === 'su') { doAction('holy', { dir: me.dir }); consume(); useCD = 1; itSnd('su', sfx.spray); return; }
  if (it === 'ayna') { doAction('mirror', { dir: me.dir }); useCD = 3; itSnd('ayna'); return; }
  if (it === 'lum') {
    useCD = 1; sfx.spray(); sprayFx.push({ x: me.x, y: me.y - 0.4, a: me.dir, t: performance.now() });
    const ids = []; G.C.blood.forEach((b, i) => { const d = dist(me, b); if (d < 2.8 && (d < 0.8 || Math.abs(angDiff(Math.atan2(b.y - me.y, b.x - me.x), me.dir)) < 0.8) && los(SC.house, me.x, me.y, b.x, b.y)) ids.push(i); });
    if (ids.length) doAction('blood', { ids }); else toast('🧴 Burada bir şey parlamadı.');
  } else if (it === 'radyo') { useCD = 4; sfx.static(); toast('📻 "Kimse var mı?"'); doAction('radio'); }
  else if (it === 'kamera') { useCD = 1.8; flashT = 0.35; sfx.shutter(); doAction('photo', { dir: me.dir }); }
}
function deviceTick(dt, me) {
  useCD = Math.max(0, useCD - dt); dazeT = Math.max(0, dazeT - dt); energyT = Math.max(0, energyT - dt); scentT = Math.max(0, scentT - dt);
  const inHouse = me.scene === 'house' && G.C && G.phase === 'case';
  // pil: karanlık şüphelinin yanında hızla biter
  if (inHouse && active(me)) bat = Math.max(0, bat - dt * (G.C.type === 'karanlik' && dist(G.C.K, me) < 6 ? 0.03 : 0.0012));
  // korku
  if (active(me)) {
    let df = 0;
    if (me.scene === 'van') df = 4;
    else if (inHouse) {
      const amb = ambientAt(SC.house, me.x, me.y);
      df = amb > 0.6 ? 0.5 : amb < 0.3 ? -0.45 : 0;
      if (G.hunt) df -= 0.35;
      if (G._ka > 0.2 && G._kr && dist(G._kr, me) < 7) df -= 3;
      if (G.C.type === 'gelin' && G.C.K.bride === myId && G.hunt) df -= 0.6;
    } else df = 1;
    fear = clamp(fear + df * dt, 0, 100);
  }
  me.fear = fear; me.lt = bat > 0 ? 1 : 0; // fener yanıyor mu (Karanlık sadece ışığı görür)
  const it = heldItem(), dev = $('dev');
  let html = '';
  if (it !== 'termo' && it !== 'video') devBeep = '';
  if (inHouse && active(me) && it) {
    if (it === 'termo') { const t = roomTemp(me), rk = roomAt(SC.house, me.x, me.y); if (devBeep !== 'termo' + rk) { devBeep = 'termo' + rk; sPlay(['it_termo'], 0.35); } html = `🌡️ <b style="color:${t < 0 ? '#7fd4ff' : t < 10 ? '#cfe8ff' : '#ffd27d'}">${t.toFixed(1)}°C</b>${t < 0 ? ' ❄️' : ''}`; if (t < 0) requestEv('S'); }
    else if (it === 'pusula') {
      const d = dist(G.C.K, me), on = SUSPECTS[G.C.type].ev.includes('P') && d < 6;
      if (on) compassSpin += dt; else compassSpin = Math.max(0, compassSpin - dt);
      const ang = on ? performance.now() / 60 : -Math.PI / 2 + Math.sin(performance.now() / 700) * 0.15;
      html = `<div class="compass"><div class="needle" style="transform:rotate(${ang}rad)"></div></div><span>${on ? '🧭 İğne çıldırdı!' : '🧭 Kuzey'}</span>`;
      if (compassSpin > 1.4) requestEv('P');
    } else if (it === 'uv') html = '🔦 UV açık — ayak izlerine bak';
    else if (it === 'video') {
      if (devBeep !== 'video') { devBeep = 'video'; sPlay(['it_video'], 0.4); }
      const near = dist(G.C.K, me) < 7 || roomAt(SC.house, me.x, me.y) === G.C.lair, glitch = near && SUSPECTS[G.C.type].ev.includes('B');
      recT = glitch ? recT + dt : Math.max(0, recT - dt * 0.5);
      const frozen = G.C.type === 'takipci' && dist(G.C.K, me) < 8 && Math.floor(performance.now() / 900) % 4 === 0;
      html = `<span style="color:#ff4a3a">● REC</span> ${glitch && recT > 0.8 ? '<b style="color:#ffd27d">▓▒░ parazit ░▒▓</b>' : frozen ? '⏸ görüntü dondu…' : 'kayıt alınıyor'}`;
      if (recT > 2) requestEv('B');
    } else if (it === 'kit') html = '🧪 Delil kiti hazır — eşyaları ara';
  }
  if (bat < 0.25 && inHouse) html += ` <span style="color:#ff8a6a">🔋 ${Math.round(bat * 100)}%</span>`;
  dev.classList.toggle('hidden', !html); if (html) dev.innerHTML = html;
  $('fearFill').style.width = fear + '%'; $('fearFill').style.background = fear > 60 ? '#c9bfa8' : fear > 30 ? '#c98a3a' : '#b02a24';
  $('fearVal').textContent = Math.round(fear);
  setHTML('boosts', (energyT > 0 ? `<span title="Enerji içeceği">${ico('it-enerji')}${Math.ceil(energyT)}</span>` : '') + (scentT > 0 ? `<span title="Koku spreyi">${ico('it-koku')}${Math.ceil(scentT)}</span>` : ''));
  setHTML('hBat', inHouse ? `<span class="${bat < 0.25 ? 'low' : ''}" title="Fener pili">${ico('it-pil')}${Math.round(bat * 100)}%</span>` : '');
}

/* ---------------- EKİPMAN RAFI (stoklu) ---------------- */
function openRack() {
  const el = $('rackBody');
  const keys = Object.keys(ITEMS).filter(k => (SAVE.own[k] || 0) > 0 || inv.includes(k));
  let h = `<div class="klbl">Çantan · ${inv.filter(Boolean).length}/4</div><div class="kbag">`;
  inv.forEach((k, i) => h += k ? `<button class="kslot" data-slot="${i}" title="${ITEMS[k].n} · geri koy"><i>${i + 1}</i>${itIco(k)}<small>${ITEMS[k].n}</small></button>` : `<div class="kslot e"><i>${i + 1}</i>+</div>`);
  h += '</div><div class="klbl">Raf</div>';
  if (!keys.length) h += '<p>Raf boş. Konsoldaki mağazadan eşya al.</p>';
  else {
    h += '<div class="krack">';
    for (const k of keys) {
      const I = ITEMS[k], have = inv.includes(k), dev = I.cat === 'dev', n = SAVE.own[k] || 0;
      const st = dev ? (have ? 'Çantada · geri koy' : 'Al') : `Stok ${n}${have ? ' · çantada' : ''}`;
      h += `<button class="kitem${have && (dev || !n) ? ' in' : ''}" data-rk="${k}">${itIco(k)}<span><b>${I.n}</b><small>${st}</small></span></button>`;
    }
    h += '</div>';
  }
  el.innerHTML = h;
  el.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => {
    const k = b.dataset.rk, I = ITEMS[k], have = inv.includes(k), dev = I.cat === 'dev', n = SAVE.own[k] || 0;
    if (dev && have) inv[inv.indexOf(k)] = null;
    else if (!dev && have && !n) { inv[inv.indexOf(k)] = null; SAVE.own[k] = 1; }
    else {
      const f = inv.indexOf(null); if (f < 0) { toast('Envanter dolu (4). Önce birini geri koy.'); return; }
      if (!dev) { if (!n) return; SAVE.own[k] = n - 1; }
      inv[f] = k; sel = f;
    }
    saveGame(); saveInv(); buildInv(); openRack(); sfx.click();
  });
  el.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => {
    const i = +b.dataset.slot, k = inv[i]; if (!k) return;
    if (ITEMS[k].cat !== 'dev') SAVE.own[k] = (SAVE.own[k] || 0) + 1;
    inv[i] = null; saveGame(); saveInv(); buildInv(); openRack(); sfx.click();
  });
  $('rackUI').classList.remove('hidden');
}
function buy(k) {
  const I = ITEMS[k]; if (!I || SAVE.money < I.p || (I.cat === 'dev' && SAVE.own[k])) return;
  SAVE.money -= I.p; SAVE.own[k] = (SAVE.own[k] || 0) + 1; saveGame(); sfx.chime(); toast(`🛒 ${I.e} ${I.n} alındı — raftan alabilirsin.`); renderConsole();
}

/* ---------------- HIZLI MESAJ ve İŞARET ---------------- */
const QMSG = { come: { e: '👉', t: 'Buraya gel' }, ev: { e: '🔎', t: 'Kanıt burada' }, run: { e: '🏃', t: 'Kaç!' }, help: { e: '🆘', t: 'Yardım!' }, sus: { e: '👁️', t: 'Şüpheli burada!' }, ok: { e: '👍', t: 'Tamam' }, ping: { e: '📍', t: 'Buraya bak' } };
function buildQMenu() {
  const m = $('qMenu'); m.innerHTML = '';
  for (const k in QMSG) {
    const Q = QMSG[k], b = document.createElement('button'); b.innerHTML = `<span>${Q.e}</span>${k === 'ping' ? 'İşaret koy' : Q.t}`;
    b.onclick = e => { e.stopPropagation(); m.classList.add('hidden'); const me = G && G.players[myId]; if (!me) return; if (k === 'ping') { pingMode = true; toast('📍 Haritada bir yere dokun.'); } else doAction('qm', { k, x: me.x, y: me.y }); };
    m.appendChild(b);
  }
}
$('qBtn').addEventListener('click', e => { e.stopPropagation(); audioInit(); $('emoteMenu').classList.add('hidden'); $('qMenu').classList.toggle('hidden'); });
buildQMenu();

/* ---------------- KONSOL ---------------- */
let conTab = 'case';
function openConsole(tab) { if (tab) conTab = tab; planLvl = null; $('console').classList.remove('hidden'); renderConsole(); sfx.click(); }
function closeOverlays() { $('console').classList.add('hidden'); $('rackUI').classList.add('hidden'); $('setUI').classList.add('hidden'); $('panoUI').classList.add('hidden'); }
// karavandaki mantar pano: sinir mekaniğinin açıklaması + canlı değer
let panoTick = 0;
function panoUpdate() {
  if ($('panoUI').classList.contains('hidden')) { clearInterval(panoTick); panoTick = 0; return; }
  const me = G && G.players[myId], v = Math.round(fear), col = fear > 60 ? '#c9bfa8' : fear > 30 ? '#c98a3a' : '#b02a24';
  $('panoVal').textContent = v; $('panoFill').style.width = v + '%'; $('panoFill').style.background = col;
  $('panoState').textContent = !me ? '' : me.scene === 'van' ? (v >= 100 ? 'Sinirin tam. Karavanda dinlenmek onu dolu tutar.' : 'Karavanda dinleniyorsun: hızla dolar.') : v > 60 ? 'Sakinsin.' : v > 30 ? 'Gerginsin.' : 'Panik halindesin: şüpheli seni daha kolay fark eder.';
}
function openPano() { $('panoUI').classList.remove('hidden'); sfx.click(); panoUpdate(); if (!panoTick) panoTick = setInterval(panoUpdate, 250); }
function conStatus() {
  const d = new Date(); $('conClock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const n = G ? G.players.filter(p => p && !p.gone).length : 1;
  $('conNet').textContent = role === 'solo' ? '● Tek kişilik' : `● Çevrimiçi · ${n} kişi`; $('conNet').style.color = role === 'solo' ? '' : '#c9bfa8';
}

/* ---------------- AYARLAR (oyunda ve ana menüde ortak) ---------------- */
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function setFullscreen(on) {
  const el = document.documentElement;
  try {
    if (on) { const rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq) { toast('📱 iPhone\'da: Paylaş → Ana Ekrana Ekle ile tam ekran açılır.'); return; } const r = rq.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); }
    else { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex && fsOn()) ex.call(document); }
  } catch (e) { }
}
document.addEventListener('fullscreenchange', () => document.querySelectorAll('#sFs').forEach(c => c.checked = fsOn()));
const pct = v => Math.round(v * 100) + '%';
let setTab = 'gor';
function settingsHTML(inGame) {
  const rng = (id, k, min, max, st, lb, sub) => `<label class="setrow"><span class="lb">${lb}${sub ? `<small>${sub}</small>` : ''}</span><span class="ctl"><input type="range" data-set="${k}" min="${min}" max="${max}" step="${st}" value="${SET[k]}"><span class="val" data-val="${k}">${pct(SET[k])}</span></span></label>`;
  const tg = (k, lb, sub, dis) => `<label class="setrow"><span class="lb">${lb}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="tgl" data-set="${k}" ${SET[k] ? 'checked' : ''} ${dis ? 'disabled' : ''}></label>`;
  const sg = (k, lb, sub, opts) => `<div class="setrow"><span class="lb">${lb}${sub ? `<small>${sub}</small>` : ''}</span><span class="seg2">${opts.map((o, i) => `<button data-seg="${k}" data-v="${o[0]}" class="${SET[k] === o[0] ? 'on' : ''}">${o[1]}</button>`).join('')}</span></div>`;
  const T = [['gor', 'eye', 'Görüntü'], ['oyun', 'sliders', 'Oyun'], ['ses', 'radio', 'Ses'], ['soh', 'mic', 'Sesli sohbet']];
  const pane = (id, body) => `<div class="spane${setTab === id ? ' on' : ''}" data-sp="${id}">${body}</div>`;
  return `<div class="stabs" role="tablist">${T.map(t => `<button data-st="${t[0]}" class="${setTab === t[0] ? 'on' : ''}" role="tab">${ico(t[1])}${t[2]}</button>`).join('')}</div>
    ${pane('gor', `<label class="setrow"><span class="lb">Tam ekran<small>Telefonda yatay kilitlenir</small></span><input type="checkbox" class="tgl" id="sFs" ${fsOn() ? 'checked' : ''}></label>
    ${rng('bright', 'bright', 0, 1, 0.05, 'Parlaklık', 'Karanlığın koyuluğu')}
    ${sg('gfx', 'Grafik kalitesi', 'Düşük = daha akıcı, pil dostu', [[0, 'Düşük'], [1, 'Orta'], [2, 'Yüksek']])}
    ${sg('view', 'Görüş mesafesi', 'Kamera ne kadar uzağı gösterir', [[0, 'Yakın'], [1, 'Normal'], [2, 'Uzak']])}
    ${sg('ui', 'Arayüz boyutu', '', [[0.85, 'Küçük'], [1, 'Normal'], [1.15, 'Büyük']])}
    ${tg('anim', 'Menü animasyonları', 'Sis, ışık, geçişler. Düşük grafikte kendiliğinden kapanır')}
    ${tg('fps', 'FPS sayacı')}`)}
    ${pane('oyun', `${tg('shake', 'Ekran sarsıntısı')}
    ${tg('names', 'İsim etiketleri')}
    ${tg('vib', 'Titreşim')}
    ${tg('autofs', 'Oyuna girince tam ekran', 'Sadece dokunmatik cihazlarda')}`)}
    ${pane('ses', `${rng('vol', 'vol', 0, 1, 0.05, 'Ana ses')}
    ${rng('sfxv', 'sfxv', 0, 1, 0.05, 'Efektler', 'Adımlar, kapılar, çığlıklar')}
    ${rng('ambv', 'ambv', 0, 1, 0.05, 'Ortam', 'Rüzgâr, böcekler, ev sesleri, karavan motoru')}`)}
    ${pane('soh', `${tg('mic', 'Mikrofon', inGame && role !== 'solo' ? 'Yakınındakiler seni duyar' : 'Online odada açılır', inGame && role === 'solo')}
    ${tg('ptt', 'Bas-konuş', 'Mikrofon düğmesini ya da V tuşunu basılı tut')}
    ${rng('vvol', 'vvol', 0, 1.5, 0.05, 'Arkadaşların sesi', 'Duvar arkası boğuk; telsizle uzaktan net')}`)}
    <div class="sfoot"><button class="pbtn" id="bSetReset">${ico('arrow')}Varsayılana dön</button></div>`;
}
function bindSettings(root) {
  root.querySelectorAll('input[data-set]').forEach(el => {
    const k = el.dataset.set;
    el[el.type === 'range' ? 'oninput' : 'onchange'] = () => {
      SET[k] = el.type === 'range' ? +el.value : el.checked; saveSet();
      const v = root.querySelector(`[data-val="${k}"]`); if (v) v.textContent = pct(SET[k]);
      applySettings(k);
    };
  });
  root.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { const k = b.dataset.seg; SET[k] = +b.dataset.v; saveSet(); root.querySelectorAll(`[data-seg="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); applySettings(k); sfx.click(); });
  root.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { setTab = b.dataset.st; root.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x === b)); root.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x.dataset.sp === setTab)); sfx.click(); });
  const fs = root.querySelector('#sFs'); if (fs) fs.onchange = () => setFullscreen(fs.checked);
  const rs = root.querySelector('#bSetReset'); if (rs) rs.onclick = () => { const mic = SET.mic; Object.assign(SET, SET_DEF); SET.mic = mic; saveSet(); applySettings(); root === $('setBody') ? openSettings() : renderConsole(); toast('↺ Ayarlar sıfırlandı'); };
}
function applySettings(k) {
  if (!k || k === 'gfx' || k === 'view') resize();
  if (!k || k === 'ui') document.documentElement.style.setProperty('--ui', SET.ui);
  if (!k || k === 'gfx' || k === 'anim') document.documentElement.classList.toggle('noanim', !SET.anim || SET.gfx === 0);
  if (!k || k === 'fps') $('hFps').classList.toggle('hidden', !SET.fps);
  if (!k || ['vol', 'sfxv', 'ambv'].includes(k)) applyAudio();
  if (k === 'mic' && typeof setMic === 'function') setMic(SET.mic);
  if (k === 'ptt' && typeof updateMicUI === 'function') updateMicUI();
}
function openSettings() { audioInit(); const b = $('setBody'); b.innerHTML = settingsHTML(false); bindSettings(b); $('setUI').classList.remove('hidden'); }
$('mSet').onclick = () => { openSettings(); sfx.click(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { closeOverlays(); sfx.click(); });
document.querySelectorAll('#conTabs button').forEach(b => b.onclick = () => { conTab = b.dataset.t; renderConsole(); sfx.click(); });
const fmtT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function portrait(look, sz = 64) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 30; c.className = 'portrait'; c.style.width = sz + 'px'; c.style.height = (sz * 30 / 32) + 'px';
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 32, 30); g.drawImage(charSpr(look, 0, 0), 0, 2, 32, 48, 0, 0, 32, 48); return c;
}
const ico = (n, c = '') => `<svg class="ico${c ? ' ' + c : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function evChip(k, on) { return `<span class="chip${on ? ' on' : ''}">${ico('ev-' + k)} ${EVID[k].n}</span>`; }
const evDev = k => { const E = EVID[k]; return E.dev ? ITEMS[E.dev].n : k === 'D' ? 'Eşyaları ara' : 'Fotoğraf çek'; };
const susFit = k => [...G.evidence].every(e => SUSPECTS[k].ev.includes(e));
let kInfo = new Set(), planLvl = null, shopCat = 'dev';
const IT_ICO = { uv: 'flashlight', radyo: 'radio', pusula: 'ev-P', kamera: 'camera', video: 'ev-B', tuz: 'salt', mum: 'candle', kapan: 'trap' };
const itIco = (k, c) => ico(IT_ICO[k] || 'it-' + k, c);
const IT_SHORT = { termo: 'Termo', radyo: 'Radyo', kamera: 'Fotoğraf', video: 'Video', kit: 'Delil kiti', enerji: 'Enerji', koku: 'Koku', pil: 'Pil', mum: 'Mum', su: 'Su', ayna: 'Ayna', muhur: 'Mühür', kapan: 'Kapan', et: 'Yem', alarm: 'Alarm', tel: 'Tel', uv: 'UV', lum: 'Luminol' };
const itShort = k => IT_SHORT[k] || ITEMS[k].n.split(' ')[0];
/* kat planı: kurşun kalem çizimi (sadece oda, kapı, merdiven ve oyuncular) */
const PLAN_LV = { main: { x0: 25, y0: 5, x1: 64, y1: 30 }, base: { x0: 1, y0: 3, x1: 18, y1: 23 } };
function drawPlan(cv, lv) {
  const s = SC.house, V = PLAN_LV[lv], T = 16, W = V.x1 - V.x0 + 1, H = V.y1 - V.y0 + 1;
  cv.width = W * T; cv.height = H * T; const g = cv.getContext('2d');
  const X = x => (x - V.x0) * T, Y = y => (y - V.y0) * T, base = lv === 'base';
  const rooms = s.ROOMS.map((r, i) => [r, i]).filter(([r]) => !!r.base === base);
  g.fillStyle = '#d8cfbb'; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = 'rgba(60,50,40,.07)'; g.lineWidth = 1;
  for (let x = 0; x <= W; x++) { g.beginPath(); g.moveTo(x * T + .5, 0); g.lineTo(x * T + .5, cv.height); g.stroke(); }
  for (let y = 0; y <= H; y++) { g.beginPath(); g.moveTo(0, y * T + .5); g.lineTo(cv.width, y * T + .5); g.stroke(); }
  for (const [r] of rooms) { g.fillStyle = r.lock ? '#cfc3ab' : r.hall ? '#d3c9b4' : '#e2dac7'; g.fillRect(X(r.x0), Y(r.y0), (r.x1 - r.x0 + 1) * T, (r.y1 - r.y0 + 1) * T); }
  for (let y = V.y0; y <= V.y1; y++) for (let x = V.x0; x <= V.x1; x++) if (s.g[y] && s.g[y][x] === '#') { g.fillStyle = '#3b352d'; g.fillRect(X(x), Y(y), T, T); }
  s.O.forEach((o, k) => {
    if (o.x < V.x0 || o.x > V.x1 || o.y < V.y0 || o.y > V.y1) return;
    if (o.t === 'door') {
      const locked = doorLocked(s, k), open = G.doors['house' + k];
      g.fillStyle = '#e2dac7'; g.fillRect(X(o.x), Y(o.y), T, T);
      g.strokeStyle = locked ? '#7a1616' : '#3b352d'; g.lineWidth = 2; g.beginPath();
      if (o.v) { g.moveTo(X(o.x) + T / 2, Y(o.y) + 1); g.lineTo(X(o.x) + T / 2 + (open ? 6 : 0), Y(o.y) + T - 1); }
      else { g.moveTo(X(o.x) + 1, Y(o.y) + T / 2); g.lineTo(X(o.x) + T - 1, Y(o.y) + T / 2 + (open ? 6 : 0)); }
      g.stroke();
      if (locked) { const cx = X(o.x) + T / 2, cy = Y(o.y) + T / 2; g.fillStyle = '#7a1616'; g.fillRect(cx - 5, cy - 1, 10, 7); g.strokeStyle = '#7a1616'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy - 1, 3.2, Math.PI, 0); g.stroke(); }
    } else if (o.t === 'stairs') {
      g.strokeStyle = '#2a4a6a'; g.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X(o.x) + 2, Y(o.y) + 3 + i * 3.5); g.lineTo(X(o.x) + T - 2, Y(o.y) + 3 + i * 3.5); g.stroke(); }
      g.strokeRect(X(o.x) + 1.5, Y(o.y) + 1.5, T - 3, T - 3);
    }
  });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [r] of rooms) {
    const w = (r.x1 - r.x0 + 1) * T, fs = w < 6 * T ? 12 : 15;
    g.font = `600 ${fs}px "Barlow Condensed",sans-serif`; g.fillStyle = r.lock ? '#7a1616' : '#4a4238';
    const cx = X(r.x0) + w / 2, cy = Y(r.y0) + (r.y1 - r.y0 + 1) * T / 2, words = r.n.toLocaleUpperCase('tr').split(' ');
    if (g.measureText(words.join(' ')).width < w - 6) g.fillText(words.join(' '), cx, cy);
    else words.forEach((wd, i) => g.fillText(wd, cx, cy + (i - (words.length - 1) / 2) * (fs + 1)));
  }
  G.players.forEach((p, i) => {
    if (!p || p.gone || p.scene !== 'house' || p.x < V.x0 || p.x > V.x1 + 1 || p.y < V.y0 || p.y > V.y1 + 1) return;
    const px = X(p.x), py = Y(p.y), me = i === myId;
    g.fillStyle = me ? '#9a1f1f' : '#2a241c'; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill();
    g.strokeStyle = '#e2dac7'; g.lineWidth = 1.5; g.stroke();
    g.font = '700 12px "Courier Prime",monospace'; g.fillStyle = me ? '#7a1616' : '#2a241c'; g.fillText((p.name || '?').slice(0, 8), px, py - 11);
  });
}
function renderConsole() {
  document.querySelectorAll('#conTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === conTab));
  const B = $('conBody'), C = G.C, admin = myId === 0, D = DIFFS[G.diff];
  $('conMoney').textContent = `₺${SAVE.money}`;
  let h = '';
  if (conTab === 'case') {
    if (!C) h = `<div class="kempty"><h3>Aktif vaka yok</h3><div class="ksub">Karavan · bekleme</div>
      <p>${admin ? 'Harita sekmesinden yer ve zorluk seç, vakayı başlat.' : 'Oda sahibinin vaka seçmesini bekle.'}</p>
      <div class="note"><b>Nasıl oynanır?</b><br>Vardığınızda karavandan çıkın. Kayıp kişileri bulun: <b>diri</b> olanların ipini çözüp karavana getirin, <b>ölü</b> olanları inceleyip fotoğraflayın. Raftaki cihazlarla kanıt toplayın ve şüpheliyi tahmin edin. Herkes karavana dönünce <b>Rapor</b> sekmesinden vakayı kapatın.</div></div>`;
    else {
      const M = SC[G.mapId], inCase = G.phase === 'case', prep = inCase && G.caseT < C.prepEnd;
      const allP = C.persons.every(p => p.st === 'saved' || !p.alive), evOk = G.evidence.size >= 3, gOk = !!G.report.guess;
      const tasks = [['Kayıpları bul', 'Dirileri karavana getir, ölüleri fotoğrafla', allP], [`Kanıt topla · ${G.evidence.size}/3`, 'Raftaki cihazlarla evi tara', evOk], ['Şüpheliyi tahmin et', 'Şüpheli sekmesinden seç', gOk], ['Vakayı kapat', 'Herkes karavanda → Rapor sekmesi', false]];
            let tl = `<li class="${G.phase === 'travel' ? 'now' : 'done'}"><span class="tl">Varış</span><small>${G.phase === 'travel' ? 'Yoldayız…' : M.addr}</small></li>`;
      tl += `<li class="${prep ? 'now' : inCase || G.phase === 'result' ? 'done' : ''}"><span class="tl">Hazırlık</span><small>${prep ? `Kalan <b>${fmtT(C.prepEnd - G.caseT)}</b> · şüpheli henüz saldırmıyor` : D.prep ? 'Bitti' : 'Bu zorlukta hazırlık yok'}</small></li>`;
      if (inCase && !prep) tl += `<li class="now"><span class="tl">Soruşturma</span><small class="${G.hunt ? 'hunt' : ''}">${G.hunt ? 'AV SÜRÜYOR — saklan!' : 'Şüpheli sakin… şimdilik.'}</small></li>`;
      tasks.forEach((t, i) => tl += `<li class="${t[2] ? 'done' : ''}"><span class="tl">${t[0]}</span><small>${t[1]}</small></li>`);
      h = `<h3>${M.name}</h3><div class="ksub">${M.addr} · Zorluk <b>${D.n}</b> · ${C.persons.length} kayıp</div>
        <div class="kgrid2"><div><div class="kquote"><b>TANIK İFADESİ</b>${C.witness}</div><h4>Kayıp kişiler</h4><div id="pcards"></div></div>
        <div><h4>Zaman çizelgesi</h4><ul class="ktl">${tl}</ul><h4>Yan görevler · +₺100</h4><ul class="kside">${(C.challenges || []).map(k => `<li>${ico('file')}${CHALLENGES[k].n}</li>`).join('')}</ul></div></div>`;
    }
  } else if (conTab === 'ev') {
    const n = G.evidence.size, left = SUSPECT_IDS.filter(susFit).length;
    h = `<h3>Kanıt panosu</h3><div class="ksub">${n} kanıt bulundu · ${left} şüpheli uyuyor</div>
      <div class="kmeter">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}<span>Şüpheliyi kesinleştirmek için 3 kanıt</span></div>
      <div class="kboard">${Object.keys(EVID).map((k, i) => { const on = G.evidence.has(k); return `<div class="kev${on ? '' : ' off'}" style="--r:${[-2, 1.5, -1, 2, -1.5, 1, -2.5][i]}deg">${ico('ev-' + k)}<span class="en">${EVID[k].n}</span><span class="ed">${on ? 'Bulundu · ' : ''}${evDev(k)}</span></div>`; }).join('')}</div>`;
  } else if (conTab === 'sus') {
    if (!C) h = '<h3>Şüpheliler</h3><div class="ksub">Aktif vaka yok</div><p>Vaka başlayınca şüpheli kartları burada açılır.</p>';
    else {
      const out = SUSPECT_IDS.filter(k => !susFit(k)).length;
      h = `<h3>Şüpheliler</h3><div class="ksub">${G.evidence.size} kanıt bulundu · ${out} şüpheli elendi${G.report.guess ? ' · tahmin: <b>' + SUSPECTS[G.report.guess].n + '</b>' : ''}</div>
        <div class="kevrow">${Object.keys(EVID).map(k => `<span class="${G.evidence.has(k) ? 'on' : ''}">${ico('ev-' + k)}${EVID[k].n}</span>`).join('')}</div><div class="ksgrid">`;
      for (const k of SUSPECT_IDS) {
        const S = SUSPECTS[k], pick = G.report.guess === k;
        h += `<div class="ksus${pick ? ' on' : ''}${susFit(k) ? '' : ' no'}${kInfo.has(k) ? ' open' : ''}" role="button" tabindex="0" data-g="${k}" aria-pressed="${pick}">${pick ? '<span class="kstamp">TAHMİN</span>' : ''}
          <div class="st">${ico('s-' + k)}${S.n}</div><div class="sk">${S.kind}</div><div class="se">${S.ev.map(e => `<span title="${EVID[e].n}">${ico('ev-' + e, G.evidence.has(e) ? 'y' : '')}</span>`).join('')}</div>
          <div class="kinfo"><div><b>Güçlü</b>${S.plus}</div><div><b>Zayıf</b>${S.minus}</div><div><b>İpucu</b>${S.hint}</div></div>
          <button class="si" data-si="${k}" aria-label="${S.n} bilgisi">${ico('info')}</button></div>`;
      }
      h += '</div><p class="dim" style="margin-top:12px">Karta dokun: tahmin olarak işaretle. Tekrar dokun: kaldır.</p>';
    }
  } else if (conTab === 'report') {
    if (!C) h = '<h3>Rapor</h3><div class="ksub">Aktif vaka yok</div>';
    else {
      const M = SC[G.mapId];
      h = `<h3>Rapor</h3><div class="ksub">Vaka kapanmadan önce doldur</div><div class="kform"><div class="fh"><span>KAYIP KİŞİLER BÜROSU</span><span>${M.addr.toLocaleUpperCase('tr')}</span></div><h4>Kayıp kişilerin durumu</h4>`;
      C.persons.forEach(ps => {
        const v = G.report.persons[ps.id] || '?', known = ps.st === 'saved' ? 'kurtarıldı' : ps.st === 'found' ? 'ceset bulundu' : ps.st === 'follow' || ps.st === 'wait' ? 'bulundu' : 'aranıyor';
        h += `<div class="rrow"><b>${ps.name}</b> <small>${known}</small><span class="seg">${['alive', 'dead', '?'].map(o => `<button data-rp="${ps.id}" data-v="${o}" class="${v === o ? 'on' : ''}">${o === 'alive' ? 'Diri' : o === 'dead' ? 'Ölü' : '?'}</button>`).join('')}</span></div>`;
      });
      h += `<h4>Özet</h4><dl class="kdl"><dt>Kanıt</dt><dd>${G.evidence.size} / 3 ${[...G.evidence].map(k => EVID[k].n).join(', ') ? '· ' + [...G.evidence].map(k => EVID[k].n).join(', ') : ''}</dd><dt>Şüpheli</dt><dd>${G.report.guess ? SUSPECTS[G.report.guess].n : '— (Şüpheli sekmesinden seç)'}</dd><dt>Fotoğraf</dt><dd>${G.photos.size}</dd></dl>
        <div class="kfoot">Kanıt başına ₺15, doğru şüpheli ₺250, kurtarılan kişi ₺150 (× zorluk ${D.mult})</div></div>`;
      h += admin ? `<button class="pbtn wide red" id="bClose" ${G.phase !== 'case' ? 'disabled' : ''}>${ico('van')}Vakayı kapat</button><p class="dim">Herkes karavanda olmalı.</p>` : '<p class="dim">Vakayı oda sahibi kapatır (herkes karavandayken).</p>';
    }
  } else if (conTab === 'guide') {
    h = '<h3>Rehber</h3><div class="ksub">Kanıtlar · şüpheliler · tuzaklar</div><h4>Kanıtlar ve cihazlar</h4><table class="tbl">';
    for (const k in EVID) h += `<tr><td>${ico('ev-' + k, 'kico')}${EVID[k].n}</td><td>${evDev(k)}</td></tr>`;
    h += '</table><h4>Şüpheliler</h4><div class="kguide">';
    for (const k of SUSPECT_IDS) { const S = SUSPECTS[k]; h += `<div class="note"><div class="gh">${ico('s-' + k)}${S.n}<small>${S.kind.toLocaleUpperCase('tr')}</small></div><div style="margin:5px 0">${S.ev.map(e => evChip(e, false)).join(' ')}</div><div class="gl"><b>Güçlü</b>${S.plus}</div><div class="gl"><b>Zayıf</b>${S.minus}</div><div class="gl"><b>İpucu</b>${S.hint}</div></div>`; }
    h += '</div><h4>Ritüel ve tuzaklar</h4><div class="note">Tuz, mum, mühür ve kutsanmış su sadece <b>ruhlara</b> işler. Kapan ve et yemi <b>insan ve canavarlara</b>; et yemi sadece canavarları çeker. Alarm herkesi çeker, tel şüpheli geçince öter.</div>';
  } else if (conTab === 'map') {
    const can = admin && G.phase === 'lobby';
    if (C && G.mapId === 'house' && G.phase !== 'lobby') {
      const me = G.players[myId]; if (!planLvl) planLvl = me && me.scene === 'house' && me.x < 20 ? 'base' : 'main';
      h = `<div class="kplanwrap"><h3>Kat planı</h3><div class="ksub">${SC.house.name} · ${SC.house.addr}</div><div class="kplanbar"><span class="seg2"><button data-lv="main" class="${planLvl === 'main' ? 'on' : ''}">Ana kat</button><button data-lv="base" class="${planLvl === 'base' ? 'on' : ''}">Bodrum</button></span></div>
        <div class="kplan"><canvas id="planCv"></canvas></div>
        <div class="klegend"><span><i style="background:#3b352d"></i>Duvar</span><span><i style="background:#7a1616"></i>Kilitli kapı</span><span><i style="border:1.5px solid #2a4a6a"></i>Merdiven</span><span><i style="background:#9a1f1f;border-radius:50%"></i>Sen</span><span><i style="background:#2a241c;border-radius:50%"></i>Ekip</span></div></div>`;
    } else {
      h = `<h3>Harita ve zorluk</h3><div class="ksub">${can ? 'Vaka yerini ve zorluğu seç' : admin ? 'Vaka sürerken değiştirilemez' : 'Sadece oda sahibi seçebilir'}</div><h4>Yer</h4><div class="kopts">`;
      for (const m of MAPS) h += `<button class="pbtn${G.mapId === m.id ? ' on' : ''}" data-map="${m.id}" ${m.open && can ? '' : 'disabled'}><b>${ico(m.open ? 'house' : 'lock', 'kico')}${m.n.replace(/^\S+\s/, '')}</b><small>${m.open ? 'Ihlamur Sokak · 15 oda, bodrum' : 'Yakında'}</small></button>`;
      h += '</div><h4>Zorluk</h4><div class="kopts">';
      DIFFS.forEach((d, i) => h += `<button class="pbtn${G.diff === i ? ' on' : ''}" data-diff="${i}" ${can ? '' : 'disabled'}><b>${d.n}</b><small>Hazırlık ${d.prep ? fmtT(d.prep) : 'yok'} · ${d.persons} kayıp · ×${d.mult} para</small></button>`);
      h += '</div>' + (admin ? `<button class="pbtn wide red" id="bStart" ${can ? '' : 'disabled'}>${ico('play')}Vakayı başlat</button>` : '');
    }
  } else if (conTab === 'shop') {
    const CN = { dev: 'Cihazlar', boost: 'Takviyeler', ritual: 'Ritüel', trap: 'Tuzaklar' };
    h = `<div class="kshop"><h3>Mağaza</h3><div class="ksub">Kasa <b style="color:var(--ke-lamp)">₺${SAVE.money}</b> · çözülen vaka ${SAVE.solved || 0}/${SAVE.cases || 0}</div>
      <div class="stabs">${Object.keys(CATS).map(c => `<button data-cat="${c}" class="${shopCat === c ? 'on' : ''}">${CN[c] || CATS[c]}</button>`).join('')}</div>`;
    for (const k in ITEMS) {
      const I = ITEMS[k]; if (I.cat !== shopCat) continue; const own = SAVE.own[k] || 0, done = I.cat === 'dev' && own, poor = SAVE.money < I.p;
      h += `<div class="krow${done ? ' done' : ''}"><div class="ki">${itIco(k)}</div><div class="kt"><div class="kn">${I.n}</div><div class="kd">${I.d}</div></div>`;
      h += done ? '<span class="kown">SENDE VAR</span>' : `${I.cat !== 'dev' ? `<span class="kown">STOK ${own}</span>` : ''}<span class="ktag${poor ? ' no' : ''}">₺${I.p}</span><button class="kbuy" data-buy="${k}" ${poor ? 'disabled' : ''}>Satın al</button>`;
      h += '</div>';
    }
    h += '<p class="dim" style="margin-top:12px">Aldıkların karavandaki rafa gelir. Cihazlar kalıcı; takviye, ritüel ve tuzaklar tek kullanımlık. Ölürsen üstündekileri kaybedersin.</p></div>';
  } else if (conTab === 'set') {
    h = `<h3>Ayarlar</h3><div class="ksub">Görüntü · ses · sesli sohbet</div>${settingsHTML(true)}
      ${role !== 'solo' ? `<h4>Oda</h4><p>Kod: <b class="codeTxt">${roomCode}</b> <button class="pbtn sm" id="bShare">${ico('share')} Paylaş</button></p>` : ''}
      <button class="pbtn wide" id="bQuit">${ico('exit')}Ana menüye dön</button>`;
  }
  B.innerHTML = h;
  if (conTab === 'case' && C) {
    const pc = $('pcards');
    C.persons.forEach(ps => {
      const d = document.createElement('div'); d.className = 'kperson'; d.appendChild(portrait(ps.look, 58));
      const stp = ps.st === 'saved' ? '<span class="kstamp ok">KURTARILDI</span>' : ps.st === 'found' ? '<span class="kstamp">CESET</span>' : ps.st === 'follow' || ps.st === 'wait' ? '<span class="kstamp ok">BULUNDU</span>' : '';
      d.insertAdjacentHTML('beforeend', `<div>${stp}<div class="pn">${ps.name}</div><div class="pm">${ps.g === 'm' ? 'ERKEK' : 'KADIN'} · ${ps.age} · ${ps.seen} GÜNDÜR KAYIP</div><div class="pt">${ps.note}</div></div>`); pc.appendChild(d);
    });
  }
  const pcv = $('planCv'); if (pcv) drawPlan(pcv, planLvl);
  B.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { planLvl = b.dataset.lv; renderConsole(); sfx.click(); });
  B.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { doAction('rep', { pi: +b.dataset.rp, v: b.dataset.v }); G.report.persons[+b.dataset.rp] = b.dataset.v; renderConsole(); sfx.click(); });
  B.querySelectorAll('[data-si]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.si; kInfo.has(k) ? kInfo.delete(k) : kInfo.add(k); renderConsole(); sfx.click(); });
  B.querySelectorAll('[data-g]').forEach(b => {
    b.onclick = () => { const g = G.report.guess === b.dataset.g ? null : b.dataset.g; doAction('rep', { guess: g }); G.report.guess = g; renderConsole(); sfx.click(); };
    b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.onclick(); } };
  });
  B.querySelectorAll('[data-map]').forEach(b => b.onclick = () => { doAction('setmap', { v: b.dataset.map }); setTimeout(renderConsole, 80); });
  B.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { doAction('setdiff', { v: +b.dataset.diff }); setTimeout(renderConsole, 80); });
  const bs = $('bStart'); if (bs) bs.onclick = () => { doAction('start'); closeOverlays(); };
  const bc = $('bClose'); if (bc) bc.onclick = () => { doAction('close'); setTimeout(() => { if (G.phase === 'result') closeOverlays(); }, 100); };
  const sh = $('bShare'); if (sh) sh.onclick = shareCode;
  const bq = $('bQuit'); if (bq) bq.onclick = quitToMenu;
  B.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buy(b.dataset.buy));
  B.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { shopCat = b.dataset.cat; renderConsole(); sfx.click(); });
  bindSettings(B);
  const TT = { case: 'Vaka dosyası', ev: 'Kanıt panosu', sus: 'Şüpheliler', report: 'Rapor', guide: 'Rehber', map: 'Harita', shop: 'Mağaza', set: 'Ayarlar' };
  $('conTitle').textContent = '/ ' + TT[conTab]; conStatus();
}
function shareCode() {
  const url = location.href.split('#')[0] + '#' + roomCode, txt = `Katil Evi'ne gel! Oda kodu: ${roomCode}\n${url}`;
  if (navigator.share) navigator.share({ title: 'Katil Evi', text: txt }).catch(() => { });
  else { try { navigator.clipboard.writeText(txt); toast('📋 Kod ve link kopyalandı'); } catch (e) { toast('Kod: ' + roomCode); } }
}

/* ---------------- SONUÇ ---------------- */
function showResult(r) {
  if (!SAVE.paid) SAVE.paid = [];
  if (!SAVE.paid.includes(r.caseId)) { SAVE.paid.push(r.caseId); SAVE.paid = SAVE.paid.slice(-20); SAVE.money += r.total; SAVE.cases = (SAVE.cases || 0) + 1; if (!r.failed && r.lines.some(l => l[0].startsWith('✅ Şüpheli'))) SAVE.solved = (SAVE.solved || 0) + 1; saveGame(); }
  const solved = r.lines.some(l => l[0].startsWith('✅ Şüpheli'));
  $('resTitle').textContent = r.failed ? 'EKİP YOK OLDU' : solved ? 'VAKA ÇÖZÜLDÜ' : 'VAKA KAPANDI';
  $('resTitle').style.color = r.failed ? '#a81e1e' : solved ? '#1e7a3a' : '#8a5a10';
  $('resLines').innerHTML = r.lines.map(([t, v]) => `<div class="rl"><span>${t}</span><b>${v ? '₺' + v : ''}</b></div>`).join('') + `<div class="rl tot"><span>Toplam (× ${r.mult}${r.failed ? ', ekip yok oldu ¼' : ''})</span><b>₺${r.total}</b></div><p class="dim">Şüpheli: ${SUSPECTS[r.type].e} ${SUSPECTS[r.type].n} · Kasandaki para: ₺${SAVE.money}</p>`;
  $('bNewCase').classList.toggle('hidden', myId !== 0);
  $('result').classList.remove('hidden');
}
$('bNewCase').onclick = () => { doAction('newcase'); $('result').classList.add('hidden'); };
$('bResClose').onclick = () => $('result').classList.add('hidden');

/* ---------------- İFADELER ---------------- */
const EMO = {
  wave: { e: '👋', n: 'El salla', dur: 2500, face: ['normal', 'grin'] }, come: { e: '👉', n: 'Buraya gel', dur: 2500, face: ['normal', 'grin'] },
  shh: { e: '🤫', n: 'Sus!', dur: 2500, face: ['sharp', 'flat'] }, question: { e: '❓', n: 'Ne?', dur: 2500, face: ['normal', 'smirk'] },
  scared: { e: '😱', n: 'Kork', dur: 2500, face: ['round', 'o'] }, love: { e: '❤️', n: 'Kalp', dur: 2500, face: ['happy', 'smile'] },
  hug: { e: '🤗', n: 'Sarıl', dur: 3500, face: ['happy', 'smile'] }, sit: { e: '🪑', n: 'Otur', dur: 0, face: null },
  laugh: { e: '😂', n: 'Gül', dur: 3000, loud: 5, face: ['happy', 'grin'] }, cry: { e: '😢', n: 'Ağla', dur: 3000, loud: 4, face: ['sleepy', 'sad'] },
  angry: { e: '😡', n: 'Kız', dur: 2500, loud: 4, face: ['sharp', 'flat'] }, dance: { e: '💃', n: 'Dans', dur: 5000, loud: 6, face: ['happy', 'grin'] }
};
function buildEmoteMenu() {
  const m = $('emoteMenu'); m.innerHTML = '';
  const add = k => { const E = EMO[k], b = document.createElement('button'); if (E.loud) b.className = 'loud'; b.innerHTML = `<span>${E.e}</span>${E.n}${E.loud ? ' 🔊' : ''}`; b.onclick = e => { e.stopPropagation(); setEmote(k); }; m.appendChild(b); };
  const h = t => { const d = document.createElement('div'); d.className = 'emoH'; d.textContent = t; m.appendChild(d); };
  h('Sessiz'); Object.keys(EMO).filter(k => !EMO[k].loud).forEach(add);
  h('🔊 Ses çıkarır — şüpheli duyabilir!'); Object.keys(EMO).filter(k => EMO[k].loud).forEach(add);
}
function toggleEmotes() { $('emoteMenu').classList.toggle('hidden'); }
function setEmote(k) {
  $('emoteMenu').classList.add('hidden');
  const me = G && G.players[myId]; if (!me || !active(me) || me.hid >= 0) return;
  if (k === 'hug') { const o = G.players.find(p => p !== me && p.scene === me.scene && active(p) && p.hid < 0 && dist(p, me) < 1.8); if (!o) { toast('Sarılmak için arkadaşına yaklaş 🤗'); return; } me.dir = Math.atan2(o.y - me.y, o.x - me.x); }
  if (k === 'sit') me.dir = Math.PI / 2;
  hold = null; walk = null; me.cr = false;
  me.emote = { k, t: Date.now() };
}
function setRemoteEmote(p, k) { if (!k || !EMO[k]) p.emote = null; else if (!p.emote || p.emote.k !== k) p.emote = { k, t: Date.now() }; }
$('emoteBtn').addEventListener('click', e => { e.stopPropagation(); audioInit(); $('qMenu').classList.add('hidden'); toggleEmotes(); });
$('hCode').addEventListener('click', e => { e.stopPropagation(); shareCode(); });
buildEmoteMenu();

/* ---------------- SES ---------------- */
let AC = null, master = null, sfxBus = null, ambBus = null, droneG = null, engineG = null, noiseBuf = null;
function applyAudio() { if (!AC) return; const t = AC.currentTime; master.gain.setTargetAtTime(SET.vol, t, 0.05); sfxBus.gain.setTargetAtTime(SET.sfxv, t, 0.05); ambBus.gain.setTargetAtTime(SET.ambv, t, 0.05); }
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = SET.vol; master.connect(AC.destination);
    sfxBus = AC.createGain(); sfxBus.gain.value = SET.sfxv; sfxBus.connect(master);
    ambBus = AC.createGain(); ambBus.gain.value = SET.ambv; ambBus.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    droneG = AC.createGain(); droneG.gain.value = 0; droneG.connect(ambBus);
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(droneG);
    for (const f of [55, 58.2, 82.4]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    engineG = AC.createGain(); engineG.gain.value = 0; engineG.connect(ambBus);
    const engSyn = AC.createGain(); engSyn.connect(engineG); SND_LOOP.engine = buf => recLoop(buf, engineG, 1.0, engSyn);
    const es = AC.createBufferSource(); es.buffer = noiseBuf; es.loop = true; const ef = AC.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 120; es.connect(ef); ef.connect(engSyn); es.start();
    const eo = AC.createOscillator(); eo.type = 'triangle'; eo.frequency.value = 38; const eg = AC.createGain(); eg.gain.value = 0.3; eo.connect(eg); eg.connect(engSyn); eo.start();
    ambInit();
    sndLoad();
  } catch (e) { AC = null; }
}
function env(node, vol, a, d, dest) { const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); node.connect(g); g.connect(dest || sfxBus); return t + a + d + 0.05; }
function osc(type, f0, f1, vol, a, d, dest) { if (!AC) return; const o = AC.createOscillator(); o.type = type; const t = AC.currentTime; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); const end = env(o, vol, a, d, dest); o.start(t); o.stop(end); }
function noise(vol, a, d, fType, fFreq, dest) { if (!AC) return; const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = AC.createBiquadFilter(); f.type = fType; f.frequency.value = fFreq; s.connect(f); const end = env(f, vol, a, d, dest); s.start(0, Math.random() * 0.8); s.stop(end); }
const sfx = {
  thump: v => osc('sine', 70, 38, v, 0.01, 0.14), heart: v => { sfx.thump(v); setTimeout(() => sfx.thump(v * 0.7), 170); },
  step: v => noise(v, 0.005, 0.08, 'lowpass', 380), chime: () => { osc('triangle', 880, 880, 0.25, 0.01, 0.2); setTimeout(() => osc('triangle', 1320, 1320, 0.22, 0.01, 0.35), 110); },
  thud: () => osc('square', 120, 60, 0.12, 0.005, 0.12), click: () => osc('square', 900, 700, 0.05, 0.002, 0.04),
  sting: () => { osc('sawtooth', 220, 110, 0.25, 0.02, 0.7); osc('sawtooth', 233, 117, 0.2, 0.02, 0.7); noise(0.15, 0.01, 0.4, 'highpass', 2000); },
  creak: () => osc('sawtooth', 160, 90, 0.12, 0.05, 0.5), door: () => { osc('sawtooth', 140, 80, 0.08, 0.03, 0.35); noise(0.06, 0.01, 0.15, 'lowpass', 600); },
  scream: () => { osc('sawtooth', 900, 250, 0.22, 0.02, 0.6); noise(0.3, 0.01, 0.5, 'bandpass', 1200); },
  spray: () => noise(0.18, 0.02, 0.45, 'highpass', 3000), shutter: () => { noise(0.25, 0.002, 0.05, 'highpass', 2000); setTimeout(() => noise(0.2, 0.002, 0.06, 'bandpass', 1500), 70); },
  static: () => noise(0.12, 0.05, 1.1, 'bandpass', 1800), whisper: () => { noise(0.2, 0.3, 1.2, 'bandpass', 900); osc('sine', 300, 180, 0.04, 0.3, 1.2); },
  switch_: () => osc('square', 1400, 1200, 0.06, 0.002, 0.03), power: on => osc('sawtooth', on ? 60 : 120, on ? 120 : 40, 0.15, 0.02, 0.5),
  hunt: () => { osc('sawtooth', 110, 55, 0.3, 0.05, 1.5); noise(0.2, 0.05, 1.2, 'lowpass', 300); },
  crash: () => { noise(0.35, 0.002, 0.35, 'highpass', 2500); osc('square', 600, 200, 0.08, 0.002, 0.2); },
  sob: () => { osc('sine', 520, 380, 0.06, 0.2, 0.8); setTimeout(() => osc('sine', 500, 360, 0.05, 0.2, 0.9), 900); },
  howl: () => { osc('sawtooth', 300, 520, 0.08, 0.4, 1.2); setTimeout(() => osc('sawtooth', 520, 280, 0.07, 0.1, 1.0), 1300); },
  scrape: () => noise(0.15, 0.1, 0.9, 'bandpass', 400), sniff: () => { noise(0.12, 0.02, 0.15, 'bandpass', 2500); setTimeout(() => noise(0.12, 0.02, 0.15, 'bandpass', 2500), 220); },
  alarm: () => { for (let i = 0; i < 6; i++) setTimeout(() => osc('square', 1800, 1800, 0.06, 0.005, 0.07), i * 120); }
};
/* ---------------- GERÇEK SES KAYITLARI (ses/ klasörü, CC0; kaynaklar ses/KAYNAKLAR.md) ---------------- */
// Kayıt yüklenemezse eski sentez ses çalar (oyun sessiz kalmaz).
const SND = {}, SND_LIST = ['chime', 'thud', 'click', 'creak_k1', 'drawer1', 'drawer2', 'door1', 'door2', 'door_close', 'scream1', 'scream2', 'spray', 'shutter', 'static', 'whisper1', 'whisper2', 'switch', 'fuse', 'buzz', 'crash1', 'crash2', 'scrape1', 'scrape2', 'sniff1', 'sniff2', 'knock', 'tin1', 'rattle', 'sting1', 'sting2', 'hunt', 'heart1', 'heart2', 'howl1', 'howl2', 'howl3', 'howl4', 'howl5', 'howl6', 'sob1', 'sob2', 'it_adrenalin', 'it_enerji_ac', 'it_enerji_ic', 'it_pil', 'it_tuz', 'it_mum', 'it_muhur', 'it_kapan', 'it_et', 'it_alarm_kur', 'it_alarm_cal', 'it_tel', 'it_su', 'it_ayna', 'it_termo', 'it_video', 'it_cizirti',
  'owl1', 'owl_b1', 'dog1', 'dog2', 'car', 'fcreak1', 'fcreak2', 'fcreak3', 'drip1', 'drip2', 'drip3', 'tick', 'thunder1', 'thunder2', 'wind', 'rain', 'cricket', 'fridge', 'boiler', 'engine'];
for (const k of ['w', 't', 'c', 'b', 'g', 's', 'van']) for (let i = 1; i <= 4; i++) SND_LIST.push('step_' + k + i);
// katillerin kendi sesleri (CC0, BigSoundBank; ses/KAYNAKLAR.md)
SND_LIST.push('k_swing', 'k_swing2', 'k_hit', 'k_drag', 'k_breath', 't_stab', 't_gore', 't_sharpen', 't_laugh', 'p_music', 'p_wind', 'p_clatter', 'p_rattle', 'p_laugh',
  'gh_moan1', 'gh_moan2', 'gh_moan3', 'g_knock', 'g_whoosh', 'ge_mirror', 'ka_growl', 'pe_roar', 'pe_growl', 'pe_snap', 'de_click', 'de_hiss', 'de_bone',
  'ac_chew', 'ac_gore', 'ac_nibble', 'ac_grunt', 'ac_chain', 'ac_choke', 'trap', 'z_grab1', 'z_grab2');
function sndLoad() {
  const one = (n, left) => fetch('ses/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject())
    .then(b => new Promise((res, rej) => AC.decodeAudioData(b, res, rej))).then(buf => { SND[n] = buf; if (SND_LOOP[n]) SND_LOOP[n](buf); })
    .catch(() => { if (left > 0) setTimeout(() => one(n, left - 1), 1500); }); // ağ aksarsa iki kez daha dene
  for (const n of SND_LIST) one(n, 2);
}
// rastgele bir kayıt çal; yoksa false döner
function sPlay(names, gain, dest, rate) {
  if (!AC) return false; const ok = names.filter(n => SND[n]); if (!ok.length) return false;
  const s = AC.createBufferSource(); s.buffer = SND[ok[Math.floor(Math.random() * ok.length)]]; if (rate) s.playbackRate.value = rate;
  const g = AC.createGain(); g.gain.value = gain; s.connect(g); g.connect(dest || sfxBus); s.start(); return true;
}
// döngüler: kayıt gelince sentez katmanını sustur, kaydı aynı ses düğümüne bağla
const SND_LOOP = {};
function recLoop(buf, dest, gain, mute) { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; const g = AC.createGain(); g.gain.value = gain; s.connect(g); g.connect(dest); s.start(0, Math.random() * buf.duration); if (mute) mute.gain.value = 0; }
// efektler: kayıt + yedek sentez
const SFX_SYN = { ...sfx }, SFX_REC = {
  thump: v => [['heart1'], v * 0.9], heart: v => [['heart1', 'heart2'], v * 0.9], step: v => [['step_w1', 'step_w2', 'step_w3', 'step_w4'], v * 1.4],
  chime: () => [['chime'], 0.35], thud: () => [['thud'], 0.5], click: () => [['click'], 0.35], sting: () => [['sting1', 'sting2'], 0.85],
  creak: () => [['drawer1', 'drawer2', 'creak_k1'], 0.45], door: () => [['door1', 'door2', 'door_close'], 0.5], scream: () => [['scream1', 'scream2'], 0.55],
  spray: () => [['spray'], 0.4], shutter: () => [['shutter'], 0.5], static: () => [['static'], 0.35], whisper: () => [['whisper1', 'whisper2'], 0.6],
  switch_: () => [['switch'], 0.45], power: () => [['fuse'], 0.5], hunt: () => [['hunt'], 0.85], crash: () => [['crash1', 'crash2'], 0.55],
  sob: () => [['sob1', 'sob2'], 0.5],
  howl: () => [['howl1', 'howl2', 'howl3', 'howl4', 'howl5', 'howl6'], 0.55],
  scrape: () => [['scrape1', 'scrape2'], 0.5], sniff: () => [['sniff1', 'sniff2'], 0.55], alarm: () => [['tin1', 'rattle'], 0.45]
};
for (const k in SFX_REC) sfx[k] = (...a) => { const [n, g] = SFX_REC[k](...a); if (!sPlay(n, g)) SFX_SYN[k](...a); };
function vib(p) { if (!SET.vib) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }
let hbT = 0, stT = 0, myStepT = 0;
// adım sesi: animasyonda ayak yere bastığı anda çalar (draw.js rpos → r.foot)
function stepSound(dt, me) {
  const r = RP.get('p' + me.id); if (!r) return;
  const n = r.foot | 0; r.foot = 0;
  if (n > 0 && me.spd > 0.3 && !me.cr && !me.dead) playStep(surfaceAt(me.scene, me.x, me.y), me.run ? 0.11 : 0.05, 0, false);
}
/* ---------------- ADIM VE ÇEVRE SESLERİ (dosyasız, kodla üretilir) ---------------- */
// zemin türü: w ahşap · t fayans · c halı · b taş/beton · g çimen/toprak · s kaldırım/asfalt · van karavan
function surfaceAt(sc, x, y) {
  const s = SC[sc]; if (!s) return 'w';
  if (s.van) return 'van';
  const tx = Math.floor(x), ty = Math.floor(y), i = ty * s.w + tx;
  if (s.objAt && s.objAt[i]) for (const k of s.objAt[i]) { const t = s.O[k].t; if (t === 'rug' || t === 'bathmat') return 'c'; }
  const c = s.g[ty] && s.g[ty][tx];
  return { w: 'w', t: 't', c: 'c', b: 'b', g: 'g', d: 'g', h: 'g', G: 'g', s: 's', r: 's', p: 's' }[c] || 'w';
}
let footAlt = 0;
// tek adım: konum (pan -1..1) ve duvar arkası boğukluğu (muff) ile
function playStep(surf, vol, pan, muff, pitch) {
  if (!AC || vol <= 0.002) return;
  const pn = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); if (pn.pan) pn.pan.value = clamp(pan || 0, -1, 1);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = muff ? 650 : 14000; lp.connect(pn); pn.connect(sfxBus);
  footAlt ^= 1; const r = (pitch || 1) * (0.92 + Math.random() * 0.16) * (footAlt ? 1 : 0.94), O = lp;
  if (sPlay([1, 2, 3, 4].map(i => 'step_' + surf + i), vol * 4, O, r)) return; // gerçek adım kaydı
  switch (surf) {
    case 'w': osc('sine', 115 * r, 58 * r, vol * 0.9, 0.003, 0.09, O); noise(vol * 0.45, 0.003, 0.06, 'lowpass', 750 * r, O); if (Math.random() < 0.08) osc('sawtooth', 190 * r, 125 * r, vol * 0.12, 0.03, 0.26, O); break;
    case 't': noise(vol * 0.55, 0.001, 0.03, 'bandpass', 2600 * r, O); osc('triangle', 950 * r, 620 * r, vol * 0.12, 0.001, 0.03, O); osc('sine', 95 * r, 55 * r, vol * 0.3, 0.002, 0.06, O); break;
    case 'c': noise(vol * 1.1, 0.006, 0.1, 'lowpass', 420 * r, O); osc('sine', 80 * r, 50 * r, vol * 0.15, 0.004, 0.07, O); break;
    case 'b': noise(vol * 0.5, 0.002, 0.07, 'bandpass', 1250 * r, O); noise(vol * 0.18, 0.004, 0.06, 'highpass', 3200, O); osc('sine', 100 * r, 55 * r, vol * 0.4, 0.002, 0.07, O); break;
    case 'g': noise(vol * 0.4, 0.012, 0.14, 'highpass', 1900 * r, O); noise(vol * 0.22, 0.01, 0.1, 'bandpass', 850 * r, O); break;
    case 's': noise(vol * 0.48, 0.002, 0.05, 'bandpass', 1700 * r, O); osc('sine', 105 * r, 60 * r, vol * 0.4, 0.002, 0.06, O); break;
    case 'van': osc('square', 145 * r, 92 * r, vol * 0.25, 0.002, 0.06, O); noise(vol * 0.6, 0.003, 0.06, 'lowpass', 520 * r, O); osc('sine', 430 * r, 410 * r, vol * 0.05, 0.002, 0.16, O); break;
  }
}
// arkadaşların adımları: uzaklığa göre kısık, yönlü, duvar arkasında boğuk
const mateLast = {};
function mateSteps(dt, me) {
  for (const k in G.players) {
    const p = G.players[k]; if (!p || p === me) continue;
    const L = mateLast[k] || (mateLast[k] = { x: p.x, y: p.y, sc: p.scene, acc: 0, tm: 0 });
    L.tm += dt; if (L.tm < 0.25) continue; // ağ konumu kesik kesik gelir: 0,25 sn'lik pencerede ölç
    const mv = L.sc === p.scene ? Math.hypot(p.x - L.x, p.y - L.y) : 0, sp = mv / L.tm; L.x = p.x; L.y = p.y; L.sc = p.scene; L.tm = 0;
    if (sp < 0.5 || sp > 9 || p.cr || p.dead || p.gone || p.hid >= 0 || p.scene !== me.scene) { L.acc = 0; continue; }
    L.acc += mv; if (L.acc < 1.2) continue; L.acc -= 1.2;
    const d = dist(p, me); if (d > 13) continue;
    const muff = p.scene === 'house' && !los(SC.house, me.x, me.y, p.x, p.y);
    playStep(surfaceAt(p.scene, p.x, p.y), (sp > 3 ? 0.1 : 0.045) * (1 - d / 13) * (muff ? 0.7 : 1), clamp((p.x - me.x) / 8, -1, 1), muff);
  }
}
// sürekli ortam katmanları
let AMB = null;
function loopNoise(fType, f, q) { const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = fType; fl.frequency.value = f; if (q) fl.Q.value = q; s.connect(fl); s.start(0, Math.random()); return fl; }
function ambInit() {
  const G0 = () => { const g = AC.createGain(); g.gain.value = 0; g.connect(ambBus); return g; };
  AMB = { wind: G0(), room: G0(), fridge: G0(), boiler: G0(), rain: G0(), cri: G0(), t: { cri: 1, owl: 20, dog: 35, car: 50, creak: 8, drip: 2, tick: 1 } };
  const S0 = dest => { const g = AC.createGain(); g.connect(dest); return g; }; // sentez katmanı (kayıt gelince susar)
  const wf = loopNoise('bandpass', 420, 0.6); AMB.windLp = AC.createBiquadFilter(); AMB.windLp.type = 'lowpass'; AMB.windLp.frequency.value = 2000; const wS = S0(AMB.windLp); wf.connect(wS); AMB.windLp.connect(AMB.wind);
  SND_LOOP.wind = buf => recLoop(buf, AMB.windLp, 2.5, wS);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
  loopNoise('lowpass', 140).connect(AMB.room);
  AMB.rainLp = AC.createBiquadFilter(); AMB.rainLp.type = 'lowpass'; AMB.rainLp.frequency.value = 7000; AMB.rainLp.connect(AMB.rain); // yağmur: tıslama + tok gövde
  const rS = S0(AMB.rainLp); SND_LOOP.rain = buf => recLoop(buf, AMB.rainLp, 2.5, rS);
  loopNoise('highpass', 1100).connect(rS); { const b = loopNoise('lowpass', 420), bg = AC.createGain(); bg.gain.value = 0.6; b.connect(bg); bg.connect(rS); }
  const fS = S0(AMB.fridge); SND_LOOP.fridge = buf => recLoop(buf, AMB.fridge, 2.0, fS);
  const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 320; fl.connect(fS);
  for (const [f, v] of [[60, 0.5], [120, 0.35], [180, 0.12]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(fl); o.start(); }
  const bS = S0(AMB.boiler); SND_LOOP.boiler = buf => recLoop(buf, AMB.boiler, 1.5, bS);
  loopNoise('lowpass', 90).connect(bS); { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 46; g.gain.value = 0.6; o.connect(g); g.connect(bS); o.start(); }
  SND_LOOP.cricket = buf => { recLoop(buf, AMB.cri, 2.0); AMB.criRec = true; };
}
const rpan = () => Math.random() * 1.6 - 0.8;
function ambOut(pan, lpF) { const pn = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); if (pn.pan) pn.pan.value = pan; pn.connect(ambBus); if (!lpF) return pn; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpF; lp.connect(pn); return lp; }
const amb = {
  cricket: v => { const O = ambOut(rpan()); const f = 4000 + Math.random() * 600; for (let i = 0; i < 3; i++) setTimeout(() => osc('sine', f, f * 0.98, v, 0.004, 0.035, O), i * 55); },
  owl: (v, lp) => { const O = ambOut(rpan(), lp); osc('sine', 390, 350, v, 0.06, 0.35, O); setTimeout(() => osc('sine', 380, 330, v * 0.8, 0.08, 0.55, O), 520); },
  dog: (v, lp) => { const O = ambOut(rpan(), lp || 1400); const bark = () => { noise(v, 0.005, 0.1, 'bandpass', 700, O); osc('sawtooth', 420, 260, v * 0.25, 0.005, 0.1, O); }; bark(); setTimeout(bark, 260); if (Math.random() < 0.5) setTimeout(bark, 620); },
  car: (v, lp) => { if (!AC) return; const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = AC.createGain(), t = AC.currentTime, pn = AC.createStereoPanner ? AC.createStereoPanner() : null;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5); s.connect(f); f.connect(g);
    if (pn) { pn.pan.setValueAtTime(-0.9, t); pn.pan.linearRampToValueAtTime(0.9, t + 4.5); g.connect(pn); pn.connect(lp ? ambOut(0, lp) : ambBus); } else g.connect(ambBus); s.start(); s.stop(t + 4.6); },
  creak: v => { const O = ambOut(rpan(), 1200); const f = 110 + Math.random() * 110; osc('sawtooth', f, f * 0.7, v, 0.08, 0.4 + Math.random() * 0.4, O); },
  drip: v => { const O = ambOut(rpan() * 0.5); const f = 1100 + Math.random() * 500; osc('sine', f, f * 0.5, v, 0.002, 0.06, O); },
  tick: (v, hi) => { const O = ambOut(0.3); osc('square', hi ? 2300 : 1900, hi ? 2200 : 1800, v, 0.001, 0.015, O); }
};
const AMB_SYN = { ...amb }, AMB_REC = { // [kayıtlar, kazanç çarpanı, panorama, alçak geçiren]
  owl: (v, lp) => [['owl1', 'owl_b1'], v * 7, rpan(), lp], dog: (v, lp) => [['dog1', 'dog2'], v * 6, rpan(), lp], car: (v, lp) => [['car'], v * 6, rpan() * 0.6, lp],
  creak: v => [['fcreak1', 'fcreak2', 'fcreak3'], v * 7, rpan(), 0], drip: v => [['drip1', 'drip2', 'drip3'], v * 5, rpan() * 0.5, 0], tick: (v, hi) => [['tick'], v * 8, 0.3, 0, hi ? 1.08 : 1]
};
for (const k in AMB_REC) amb[k] = (...a) => { if (!AC) return; const [n, g, pn, lp, rt] = AMB_REC[k](...a); if (!sPlay(n, g, ambOut(pn, lp), rt)) AMB_SYN[k](...a); };
function thunder() { // şimşekten sonra gök gürültüsü
  if (!AC || !G || wxNow() !== 'firtina') return; const me = G.players[myId]; if (!me) return;
  const s = SC[me.scene], indoor = me.scene !== 'house' || isIndoor(s, me.x, me.y), v = indoor ? 0.24 : 0.4, O = ambOut(rpan(), indoor ? 320 : 900);
  if (sPlay(['thunder1', 'thunder2'], v * 2.2, ambOut(rpan(), indoor ? 700 : 0))) return;
  noise(v, 0.04, 2.4, 'lowpass', 170, O); osc('sine', 62, 34, v * 0.5, 0.05, 1.9, O); setTimeout(() => noise(v * 0.6, 0.1, 1.6, 'lowpass', 120, O), 320);
}
function ambTick(dt, me) {
  if (!AMB) return;
  const t = AC.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.6), s = SC[me.scene];
  const inHouse = me.scene === 'house', inVan = me.scene === 'van', indoor = inHouse && isIndoor(s, me.x, me.y);
  const outdoor = inHouse && !indoor, hunt = !!G.hunt;
  const rn = inHouse ? roomAt(s, me.x, me.y) : -1, room = rn >= 0 ? s.ROOMS[rn].n : '', power = G.power !== false;
  const wx = typeof wxNow === 'function' ? wxNow() : 'acik', wet = wx === 'yagmur' || wx === 'firtina', storm = wx === 'firtina';
  const wm = storm ? 2.2 : wx === 'yagmur' ? 1.2 : wx === 'kar' ? 0.5 : wx === 'sis' ? 0.4 : 1; // havaya göre rüzgâr
  set(AMB.wind, (outdoor ? 0.05 : indoor ? 0.018 : inVan ? 0.01 : 0) * wm);
  set(AMB.rain, wet ? (outdoor ? (storm ? 0.16 : 0.1) : indoor ? (storm ? 0.06 : 0.04) : inVan ? 0.04 : 0) : 0);
  AMB.rainLp.frequency.setTargetAtTime(outdoor ? 7000 : 900, t, 0.5);
  AMB.windLp.frequency.setTargetAtTime(outdoor ? 2200 : 380, t, 0.5);
  set(AMB.room, indoor ? 0.035 : 0);
  set(AMB.fridge, indoor && power && room === 'Mutfak' ? 0.022 : indoor && power && (room === 'Yemek Odası' || room === 'Oyun Odası') ? 0.006 : 0);
  set(AMB.boiler, indoor && (room === 'Kazan Dairesi' ? 0.06 : s.ROOMS[rn] && s.ROOMS[rn].base ? 0.025 : 0));
  if (!inHouse && !inVan) return;
  const T = AMB.t; for (const k in T) T[k] -= dt;
  const muffle = indoor ? 700 : inVan ? 500 : 0, outV = outdoor ? 1 : indoor ? 0.35 : inVan ? 0.3 : 0, calmWx = wx === 'acik' || wx === 'sis'; // yağmur/kar/fırtınada böcekler ve baykuş susar
  // dışarısı: av başlayınca böcekler susar
  set(AMB.cri, !hunt && calmWx && outV ? (outdoor ? 0.05 : 0.012) : 0);
  if (T.cri <= 0) { T.cri = 0.25 + Math.random() * 1.1; if (!AMB.criRec && !hunt && calmWx && outV) amb.cricket((outdoor ? 0.02 : 0.006) * (0.5 + Math.random())); }
  if (T.owl <= 0) { T.owl = 25 + Math.random() * 40; if (!hunt && calmWx && outV) amb.owl(0.05 * outV, muffle); }
  if (T.dog <= 0) { T.dog = 40 + Math.random() * 55; if (outV) amb.dog(0.07 * outV, muffle || 1400); }
  if (T.car <= 0) { T.car = 60 + Math.random() * 70; if (!hunt && !storm && outV) amb.car(0.05 * outV, muffle); }
  // ev içi
  if (T.creak <= 0) { T.creak = 7 + Math.random() * 14; if (indoor) amb.creak(hunt ? 0.06 : 0.035); }
  if (T.drip <= 0) { T.drip = 1.3 + Math.random() * 1.8; if (indoor && (room === 'Banyo' || room === 'Tuvalet' || (s.ROOMS[rn] && s.ROOMS[rn].base))) amb.drip(0.05); }
  if (T.tick <= 0) { T.tick = 1; AMB.tk = !AMB.tk; if (indoor && power && room === 'Salon') amb.tick(0.03, AMB.tk); }
}
function audioTick(dt) {
  if (!AC || !G) return;
  voiceTick();
  const me = G.players[myId], inVan = me.scene === 'van';
  engineG.gain.setTargetAtTime(inVan && (G.phase === 'lobby' || G.phase === 'travel') ? (G.phase === 'travel' ? 0.22 : 0.12) : 0, AC.currentTime, 0.5);
  let target = 0;
  if (G.C && G.phase === 'case' && me.scene === 'house' && G.C.K) {
    const K = G.C.K, d = dist(me, K), hunt = G.hunt;
    hbT -= dt;
    const hr = G.C.type === 'takipci' ? 4 : 9;
    if (hunt && d < hr && hbT <= 0) { const k = 1 - d / hr; sfx.heart(0.2 + 0.6 * k); hbT = 0.38 + (1 - k) * 0.9; if (d < 3.5) vib(25); }
    stT -= dt;
    if (K.moving && d < (G.C.type === 'kasap' ? 14 : 10) && stT <= 0 && !SUSPECTS[G.C.type].walls && G.C.type !== 'takipci') { const sm = !los(SC.house, me.x, me.y, K.x, K.y); playStep(surfaceAt('house', K.x, K.y), (G.C.type === 'kasap' ? 0.3 : 0.22) * (1 - d / 14) * (sm ? 0.8 : 1), clamp((K.x - me.x) / 8, -1, 1), sm, 0.85); stT = K.state === 'chase' ? 0.3 : 0.55; }
    target = hunt ? (K.state === 'chase' && d < 12 ? 0.1 : 0.04) : 0.012;
  }
  droneG.gain.setTargetAtTime(target, AC.currentTime, 0.4);
  mateSteps(dt, me);
  ambTick(dt, me);
}

/* ---------------- OLAYLAR ---------------- */
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3000); }
const pname = id => { const p = G && G.players[id]; return p ? p.name : '?'; };
const psn = i => G && G.C && G.C.persons[i] ? G.C.persons[i].name : '?';
// katil animasyonu (draw.js drawSuspect: rp.act). Işınlanmada yeni rp oluşur: bekleyen eylem çizimde bağlanır (render.js)
let KACT = null;
function kAct(k, dur, tx, ty) { KACT = { k, t0: performance.now(), dur, tx, ty }; const kr = RP.get('K'); if (kr) { kr.act = KACT; if (k !== 'rise') KACT = null; } }
// katillerin kendi sesleri: [dosya, gecikme ms, ses düzeyi, hız]; '@' = eski kayıt. Ses uzaklıkla kısılır.
const KSND = {
  atk: { kasap: [['k_swing', 0, 0.9], ['k_hit', 300, 1], ['z_grab1', 450, 0.55]], takipci: [['k_swing2', 0, 0.8], ['t_stab', 160, 1], ['t_gore', 260, 0.8]], kuklaci: [['p_rattle', 0, 0.9], ['p_laugh', 350, 0.8]],
    fisilti: [['gh_moan1', 0, 0.9]], gurultucu: [['g_whoosh', 0, 0.8], ['g_whoosh', 90, 0.7, 0.85], ['@crash2', 380, 0.9], ['@crash1', 450, 0.7]], gelin: [['gh_moan2', 0, 0.8]],
    karanlik: [['ka_growl', 0, 1], ['gh_moan3', 250, 0.5, 0.6]], pence: [['pe_roar', 0, 1], ['pe_snap', 330, 0.9]], dehliz: [['de_hiss', 0, 0.9], ['de_bone', 300, 0.8]],
    acgozlu: [['k_swing', 0, 0.8, 0.8], ['ac_gore', 380, 1], ['ac_chain', 500, 0.7], ['ac_choke', 900, 0.5]] },
  spot: { kasap: [['k_breath', 0, 0.7]], takipci: [['t_sharpen', 0, 0.8], ['t_sharpen', 380, 0.7, 1.1]], kuklaci: [['p_wind', 0, 0.8]], gurultucu: [['g_knock', 0, 0.8]], karanlik: [['gh_moan3', 0, 0.8, 0.8]],
    pence: [['pe_growl', 0, 0.8]], dehliz: [['de_click', 0, 0.9]], acgozlu: [['ac_grunt', 0, 0.8]] },
  clue: { kasap: [['k_drag', 0, 0.6], ['@step_w1', 900, 0.5, 0.8]], takipci: [['t_sharpen', 0, 0.25], ['t_laugh', 1400, 0.18]], kuklaci: [['p_music', 0, 0.5]], fisilti: [['@whisper1', 0, 0.8]],
    gurultucu: [['g_knock', 0, 0.8], ['@crash1', 1600, 0.6]], gelin: [['@sob1', 0, 0.8]], karanlik: [['@buzz', 0, 0.6], ['gh_moan3', 300, 0.6, 0.7]], pence: [['@howl1', 0, 0.7]],
    dehliz: [['de_click', 0, 0.8], ['@scrape1', 700, 0.5]], acgozlu: [['@sniff1', 0, 0.7], ['ac_grunt', 700, 0.6]] },
  eat: { pence: [['pe_snap', 0, 0.8, 0.85], ['ac_gore', 120, 0.9, 0.8], ['pe_growl', 300, 0.45, 0.9], ['ac_chew', 700, 0.5, 0.75], ['pe_snap', 1500, 0.7, 0.8], ['ac_gore', 1650, 0.8, 0.7]],
    acgozlu: [['ac_chew', 0, 0.75], ['ac_nibble', 900, 0.6]] }
};
// bağlama sesleri: ip sürtünmesi, hayalet inlemesi, gölge fısıltısı, Dehliz'in kusması
const TIE_SND = { ip: [['@scrape1', 0, 0.6], ['@scrape2', 900, 0.6], ['@scrape1', 1800, 0.5]], ruh: [['gh_moan3', 0, 0.6], ['@whisper1', 700, 0.5]], golge: [['@whisper2', 0, 0.6, 0.7], ['de_hiss', 800, 0.4, 0.6]], balcik: [['ac_choke', 0, 0.9], ['de_hiss', 600, 0.6], ['ac_choke', 1300, 0.7, 0.85]] };
let dragSndT = 0, untieP = 0; // sürükleme sesi aralığı; kendini çözme ilerlemesi (0..1)
function kSnd(seq, x, y, R) { // ilk ses çalabildiyse true
  if (!AC || !seq) return false; const me = G.players[myId], d = x == null ? 0 : Math.hypot(me.x - x, me.y - y), v = Math.max(0.12, 1 - d / (R || 16));
  const ok = SND[seq[0][0].replace('@', '')]; for (const [n, ms, g, r] of seq) setTimeout(() => sPlay([n.replace('@', '')], g * v, null, r), ms); return !!ok;
}
const nearMe = (x, y, r) => { const me = G.players[myId]; return me.scene === 'house' && Math.hypot(me.x - x, me.y - y) < r; };
function handleEvent(e) {
  if (e.to !== undefined && e.to !== myId) return;
  const mine = e.by === myId || e.id === myId;
  switch (e.e) {
    case 'toast': toast(e.t); break;
    case 'ev': toast(`🔎 KANIT: ${EVID[e.k].e} ${EVID[e.k].n}${e.by !== myId ? ' (' + pname(e.by) + ')' : ''} — rapora işlendi`); sfx.chime(); vib(60); break;
    case 'empty': if (e.by === myId) { toast(pick(['Boş…', 'Sadece toz.', 'Eski faturalar…', 'Kırık bir oyuncak.', 'Paslı anahtarlar, işe yaramaz.', 'Solmuş bir aile fotoğrafı.'])); sfx.thud(); } break;
    case 'spot': kAct('spot', 700); { const K = G.C && G.C.K; if (K && nearMe(K.x, K.y, 14)) kSnd(KSND.spot[G.C.type], K.x, K.y); }
      if (e.id === myId) { sfx.sting(); vib([80, 40, 80]); shakeT = 0.3; } break;
    case 'open': sfx.creak(); break;
    case 'door': case 'kdoor': { if (e.e === 'kdoor') kAct('door', 700); const o = SC.house.O[e.i]; if (o && nearMe(o.x, o.y, 9)) sfx.door(); break; }
    case 'down': { const p = G.players[e.id], K = G.C && G.C.K; if (p) { kAct('atk', 900, e.x ?? p.x, e.y ?? p.y); p._kn = { t0: performance.now(), x: e.x ?? p.x, y: e.y ?? p.y, bx: e.bx ?? 1, by: e.by ?? 0 }; p._tie = 0; p._grab = 0; } if (K && nearMe(K.x, K.y, 16)) kSnd(KSND.atk[G.C.type], K.x, K.y);
      setTimeout(() => { if (p && nearMe(p.x, p.y, 14)) sfx.thud(); }, 420); if (e.id === myId) shakeT = 0.45; }
      sfx.scream(); vib([200, 60, 200]); toast(e.id === myId ? '🪢 YAKALANDIN! Seni bir yere sürüklüyor…' : `🪢 ${pname(e.id)} yakalandı! Sürükleniyor, peşinden git!`); break;
    // yakalanan oyuncu: bileğinden tutma, sürükleme, bağlama, kendini çözme (yazı yok; ses ve animasyon)
    case 'kgrab': { kAct('grab', 800); const p = G.players[e.id]; if (p) p._grab = performance.now(); const K = G.C && G.C.K; if (K) kSnd([['z_grab1', 0, 0.7]], K.x, K.y, 14); break; }
    case 'kdrag': kAct('drag', 60000); dragSndT = 0; break;
    case 'ktie': { const p = G.players[e.id]; kAct('tie', 2500, e.x, e.y); if (p) { p._tie = performance.now(); p._tieMat = TIE_MAT(G.C ? G.C.type : ''); } kSnd(TIE_SND[TIE_MAT(G.C ? G.C.type : '')], e.x, e.y, 14); if (e.id === myId) vib([40, 80, 40, 80, 40]); break; }
    case 'kko': { // yardıma gelen oldu: taşıdığını bayıltıp ona döner
      const p = G.players[e.id], kr = RP.get('K'); kAct('atk', 900, e.x, e.y);
      if (p) { p._ko = performance.now(); p._koD = p._dragD || (kr ? (Math.abs(Math.cos(kr.dir)) >= Math.abs(Math.sin(kr.dir)) ? [-Math.sign(Math.cos(kr.dir)) || 1, 0] : [0, -Math.sign(Math.sin(kr.dir)) || 1]) : [1, 0]); p._tie = 0; p._kn = null; p._grab = 0; }
      const K = G.C && G.C.K; if (K && nearMe(K.x, K.y, 16)) { kSnd([['k_hit', 250, 1], ['@thud', 330, 0.9]], K.x, K.y); kSnd(KSND.spot[G.C.type], K.x, K.y); }
      if (e.id === myId) { vib([120, 50, 200]); shakeT = 0.5; } if (e.by === myId) { sfx.sting(); vib([80, 40, 80]); shakeT = 0.3; } break; }
    case 'kwake': { const p = G.players[e.id]; if (p) p._ko = 0; break; }
    case 'kdrop': { const kr = RP.get('K'); if (kr) kr.act = null; const p = G.players[e.id]; if (p) p._tie = 0; if (nearMe(e.x, e.y, 14)) sfx.thud(); if (e.id === myId) vib(60); break; }
    case 'selffree': { const p = G.players[e.id]; kfxAdd({ k: 'rope', x: e.x, y: e.y, t0: performance.now(), dur: 1400, mat: (p && p._tieMat) || TIE_MAT(G.C ? G.C.type : '') }); if (nearMe(e.x, e.y, 12)) sfx.scrape(); if (e.id === myId) { untieP = 0; vib(80); } break; }
    case 'dead': if (e.id === myId) { inv = [null, null, null, null]; saveInv(); buildInv(); } else fear = Math.max(0, fear - 15); toast(e.id === myId ? '👻 Artık bir hayaletsin. Üstündeki eşyaları kaybettin.' : `💀 ${pname(e.id)} kurtarılamadı…`); break;
    case 'rescue': { const p = G.players[e.id]; if (p && p.scene === 'house') kfxAdd({ k: 'rope', x: p.x, y: p.y, t0: performance.now(), dur: 1400, mat: p._tieMat || TIE_MAT(G.C ? G.C.type : '') }); }
      toast(e.id === myId ? `🙌 ${pname(e.by)} seni kurtardı!` : `🙌 ${pname(e.id)} kurtarıldı!`); sfx.chime(); break;
    case 'light': sfx.switch_(); break;
    case 'nopower': toast('⚡ Elektrik yok. Sigorta kutusu evin sol dış duvarında.'); break;
    case 'power': sfx.power(e.on); if (!e.k && mine) toast(e.on ? '⚡ Elektrik geldi.' : '⚡ Elektriği kestin.'); break;
    case 'freed': toast(e.by === myId ? `🙂 ${psn(e.i)} serbest! Seni takip ediyor — karavana götür.` : `🙂 ${pname(e.by)}, ${psn(e.i)}'i buldu!`); sfx.chime(); break;
    case 'lead': if (e.by === myId) toast(`🙂 ${psn(e.i)} peşinde.`); break;
    case 'lost': toast(`😟 ${psn(e.i)} geride kaldı, bekliyor.`); break;
    case 'saved': toast(`🚐 ${psn(e.i)} karavanda, güvende!`); sfx.chime(); vib(80); break;
    case 'pkill': toast(`💀 ${psn(e.i)} yakalandı… artık çok geç.`); sfx.scream(); break;
    case 'corpse': fear = Math.max(0, fear - 8); toast(`✝️ ${psn(e.i)} ölü bulundu. Fotoğrafını çek, rapora yaz.`); break;
    case 'whisper': if (e.id === myId) { toast(`📻 "${e.t}"`); sfx.whisper(); vib(40); } break;
    case 'static': if (e.id === myId) toast('📻 Sadece cızırtı…'); break;
    case 'photo': if (e.id === myId) { const n = e.got.length; toast(n ? `📷 ${e.got.includes('K') ? 'ŞÜPHELİNİN fotoğrafını çektin!' : 'Ceset fotoğrafı çekildi.'} (+para)` : '📷 Çekildi. İşe yarar bir şey yok.'); } break;
    case 'clue': if (nearMe(e.x, e.y, 13)) { // yazı yok: katil kendi sesinden tanınır
      if (!kSnd(KSND.clue[e.k], e.x, e.y, 13)) { const F = { kasap: () => sfx.step(0.5), kuklaci: () => sfx.click(), fisilti: () => sfx.whisper(), gurultucu: () => sfx.crash(), gelin: () => sfx.sob(), karanlik: () => sfx.power(0), pence: () => sfx.howl(), dehliz: () => sfx.scrape(), acgozlu: () => sfx.sniff() }[e.k]; F && F(); }
    } break;
    case 'blocked': if (nearMe(e.x, e.y, 10) && G.C) { const sq = KSND.spot[G.C.type] || [['gh_moan3', 0, 0.8, 0.8]]; kSnd(sq.map(([n, ms, g, r]) => [n, ms, g * 0.5, r]), e.x, e.y, 10); } break; // yazı yok: katilin kısık sesi
    case 'blind': kAct('blind', 1200); break;
    case 'vent': { const K = G.C && G.C.K; kfxAdd({ k: 'sink', x: e.x, y: e.y, dir: K ? K.dir : 0, type: G.C ? G.C.type : 'dehliz', t0: performance.now(), dur: 900 }); kAct('rise', 900); if (nearMe(e.x, e.y, 10)) { if (!kSnd([['de_bone', 0, 0.8], ['@scrape1', 150, 0.6]], e.x, e.y, 10)) sfx.scrape(); } } break;
    case 'throw': { const p = G.players[e.id]; if (p) { kAct('throw', 600, p.x, p.y); kfxAdd({ k: 'proj', x0: e.x, y0: e.y, x1: p.x, y1: p.y, t0: performance.now() + 245, dur: 520, it: 0 }); if (nearMe(e.x, e.y, 12)) kSnd([['g_whoosh', 240, 0.8]], e.x, e.y); } }
      if (e.id === myId) { dazeT = 1.6; fear = Math.max(0, fear - 6); vib(120); shakeT = 0.4; } if (nearMe(e.x, e.y, 10)) sfx.crash(); break;
    case 'sniff': if (nearMe(e.x, e.y, 8)) { sfx.sniff(); if (G.C && G.C.type === 'acgozlu') kSnd([['ac_grunt', 500, 0.6]], e.x, e.y, 8); } break;
    case 'stalk': if (e.id === myId) vib(40); break;
    case 'howl': if (nearMe(e.x, e.y, 22)) sfx.howl(); if (e.id === myId) { vib([60, 40, 60]); shakeT = 0.25; } break;
    case 'harass': break;
    case 'listen': break;
    case 'trapped': kAct('trap', (G.C && G.C.type === 'takipci' ? 12 : 6) * 1000); if (nearMe(e.x, e.y, 16)) kSnd([['trap', 0, 1]], e.x, e.y);
      sfx.thud(); if (nearMe(e.x, e.y, 14)) vib(80); pings.push({ x: e.x, y: e.y, e: '🪤', sc: 'house', t: performance.now() }); break;
    case 'eat': kAct('eat', 5000); if (nearMe(e.x, e.y, 14) && G.C) kSnd(KSND.eat[G.C.type], e.x, e.y, 14);
      pings.push({ x: e.x, y: e.y, e: '🥩', sc: 'house', t: performance.now() }); break;
    case 'alarm': if (nearMe(e.x, e.y, 16) && !sPlay(['it_alarm_cal'], 0.55)) sfx.alarm(); break;
    case 'wire': sfx.alarm(); pings.push({ x: e.x, y: e.y, e: '🧵', sc: 'house', t: performance.now() }); break;
    case 'ktel': if (e.id === myId) sfx.alarm(); break;
    case 'sealed': kAct('seal', 3000);
      sfx.chime(); break;
    case 'placed': if (e.id === myId) toast(`${ITEMS[e.k].e} ${ITEMS[e.k].n} yerleştirildi.`); break;
    case 'holy': if (e.ok) kAct('seal', 3000);
      if (e.ok) sfx.scream(); break;
    case 'mirror': if (e.ok) { kAct('mirror', 3000); const K = G.C && G.C.K; if (K && nearMe(K.x, K.y, 12)) kSnd([['ge_mirror', 0, 0.9]], K.x, K.y); } break;
    case 'bride': if (e.id === myId) vib([60, 60, 60]); break;
    case 'key': { const nm = e.by === myId ? 'Sen' : pname(e.by); toast(`🗝️ ${nm} ${e.n} anahtarını buldu! Kapının kilidi açıldı.`); sfx.chime(); break; }
    case 'locked': toast(`🔒 ${SC.house.O[e.i].ln || 'Kapı'} kilitli. Anahtar evin bir yerindeki eşyalarda saklı.`); sfx.click(); break;
    case 'stairs': if (e.id === myId) { toast(e.down ? '⬇️ Bodruma indin. Burası çok soğuk…' : '⬆️ Kilere çıktın.'); sfx.step(0.4); } break;
    case 'kstairs': if (nearMe(e.x, e.y, 10)) { sfx.sting(); kSnd([['@step_b1', 200, 0.7, 0.85], ['@step_b2', 650, 0.8, 0.85], ['@step_b3', 1100, 0.9, 0.85]], e.x, e.y, 10); } break;
    case 'needkit': toast('🦴 Burada bir şey var ama toplamak için elinde 🧪 Delil Kiti olmalı.'); break;
    case 'qm': { const p = G.players[e.id]; if (!p) break; p.qm = { k: e.k, t: performance.now() }; pings.push({ x: e.x, y: e.y, e: QMSG[e.k].e, sc: e.sc, t: performance.now() }); if (e.id !== myId) { toast(`${QMSG[e.k].e} ${p.name}: ${QMSG[e.k].t}`); sfx.click(); } break; }
    case 'hunt': if (G.players[myId].scene === 'house' || e.on) { toast(e.on ? '🩸 AV BAŞLADI! Saklan ya da kaç!' : '🌫️ Sessizlik… şüpheli çekildi.'); if (e.on) { sfx.hunt(); vib([100, 50, 100]); } } break;
    case 'travel': toast('🚐 Yola çıktık… adres: ' + SC[G.mapId].addr); closeOverlays(); evSent = {}; RP.clear(); break;
    case 'arrive': toast(`📍 Vardık: ${SC[G.mapId].addr}. Rafdan ekipman al, kapıdan çık!`); sfx.chime(); break;
    case 'vanin': if (e.id !== myId) toast(`🚐 ${pname(e.id)} karavana bindi.`); break;
    case 'vanout': break;
    case 'result': setTimeout(() => showResult(e.r), 600); break;
    case 'lobby': $('result').classList.add('hidden'); toast('🚐 Karavan yeni vaka için yolda.'); break;
    case 'join': toast(`👋 ${e.n} karavana bindi.`); break;
    case 'leave': toast(`📴 ${e.n} ayrıldı.`); break;
  }
}

/* ---------------- HUD ---------------- */
let hudAcc = 0;
const _hc = {};
function setHTML(id, h) { if (_hc[id] !== h) { _hc[id] = h; $(id).innerHTML = h; } }
const ACT_ICO = { door: 'door', stairs: 'stairs', hide: 'eye', unhide: 'exit', search: 'search', inspect: 'search', switch: 'bulb', fuse: 'bolt', '@console': 'monitor', '@rack': 'bag', van_in: 'van', van_out: 'exit', '@say': 'eye', '@pano': 'eye', lead: 'users', rescue: 'hand', free: 'hand' };
function actIco(c) { const me = G && G.players[myId]; if (me && me.dead) return ico('ghost'); if (/Kilitli/.test(c.label)) return ico('lock'); return ico(ACT_ICO[c.a] || (c.label && /^✝/.test(c.label) ? 'skull' : 'hand')); }
function hudTick(dt) {
  { const me0 = G.players[myId]; $('act').style.setProperty('--p', hold ? (hold.t / hold.need).toFixed(3) : me0 && me0.down ? untieP.toFixed(3) : 0); }
  if (G.C && G.C.K.state === 'drag' && G.phase === 'case') { dragSndT -= dt; if (dragSndT <= 0) { dragSndT = 1.15; const K = G.C.K; if (nearMe(K.x, K.y, 14)) kSnd([['k_drag', 0, 0.55, 0.9 + Math.random() * 0.2]], K.x, K.y, 14); } } // sürükleme sürtünmesi
  hudAcc += dt; if (hudAcc < 0.1) return; hudAcc = 0;
  const me = G.players[myId], s = SC[me.scene], C = G.C;
  let ph = '';
  if (G.phase === 'lobby') ph = ico('van') + 'Yolda<span class="hx">· konsoldan vaka seç</span>';
  else if (G.phase === 'travel') ph = ico('van') + `Varışa <b>${Math.max(0, Math.ceil(G.travelT || 0))}</b> sn`;
  else if (G.phase === 'case') ph = G.caseT < C.prepEnd ? ico('hourglass') + `Hazırlık <b>${fmtT(C.prepEnd - G.caseT)}</b>` : G.hunt ? ico('skull') + 'AV!' : ico('moon') + 'Sakin';
  else if (G.phase === 'result') ph = ico('filecheck') + 'Vaka kapandı';
  setHTML('hPhase', ph); $('hPhase').classList.toggle('red', G.phase === 'case' && G.hunt);
  const ri = me.scene === 'house' ? roomAt(s, me.x, me.y) : -1;
  setHTML('hRoom', ico('pin') + (me.scene === 'van' ? 'Karavan' : ri >= 0 ? s.ROOMS[ri].n.replace(/^\P{L}+/u, '') : isIndoor(s, me.x, me.y) ? 'Koridor' : 'Dışarısı') + (G.C && WX[wxNow()].i ? ' <span title="' + WX[wxNow()].n + '">' + WX[wxNow()].i + '</span>' : ''));
  if (C) { const found = C.persons.filter(p => p.st !== 'lost' && (p.alive || p.st === 'found')).length; setHTML('hGoal', `<span title="Bulunan kişi">${ico('users')}<b>${found}/${C.persons.length}</b></span><span title="Kanıt">${ico('search')}<b>${G.evidence.size}</b></span>`); $('hGoal').style.display = ''; }
  else $('hGoal').style.display = 'none';
  $('hCode').style.display = role !== 'solo' && roomCode ? '' : 'none'; setHTML('hCode', ico('link') + `<b>${roomCode}</b>`);
  const c = curCtx; setHTML('actL', c ? actIco(c) + `<span>${String(c.label).replace(/^[^\p{L}\d]+/u, '')}</span>` : ico('hand') + '<span>—</span>'); $('act').classList.toggle('off', !c || !c.a);
  $('crBtn').classList.toggle('on', !!me.cr);
  let st = '';
  if (me.dead) st = '👻 Hayaletsin — izliyorsun';
  else if (me.down && me.cap === 4) { const left = me._ko ? 10 - (performance.now() - me._ko) / 1000 : me.downT - 1.5; st = left > 0 ? `💫 Bayıldın… ${Math.ceil(left)} sn` : '💫 Kendine geliyorsun…'; }
  else if (me.down) st = me.cap === 3 ? `🪢 Bağlısın… ${Math.ceil(me.downT)} sn` + (me.selfUsed ? '' : ' · E basılı tut: çöz') : '🪢 Sürükleniyorsun…';
  else if (me.hid >= 0) st = '🫥 Saklanıyorsun — sessiz ol…';
  else if (C && C.K.state === 'chase' && C.K.target === myId && G.hunt) st = '🔪 KOVALIYOR!';
  else if (me.cr && me.scene === 'house') st = lowAt(s, me.x, me.y) ? '🫣 Eşyanın altındasın' : '';
  $('status').textContent = st;
  if (!$('console').classList.contains('hidden')) { if ((conTab === 'case' || conTab === 'report' || (conTab === 'map' && G.phase === 'case')) && Math.random() < 0.1) renderConsole(); else if (Math.random() < 0.02) conStatus(); }
}

/* ---------------- EKRANLAR / ANA MENÜ ---------------- */
function showMenu() {
  running = false; $('menu').classList.remove('hidden'); $('desk').classList.remove('hidden'); $('hud').classList.add('hidden');
  closeOverlays(); $('result').classList.add('hidden'); updateIdCard();
}
function updateIdCard() {
  const box = $('idPhoto'); box.innerHTML = ''; box.appendChild(portrait(myLook(0), 72));
  $('idName').value = myName; $('idStats').innerHTML = `<div><span>Kasa</span><b>₺${SAVE.money}</b></div><div><span>Vaka</span><b>${SAVE.cases || 0}</b></div><div><span>Çözülen</span><b>${SAVE.solved || 0}</b></div>`;
  $('idNo').textContent = 'No: ' + String(Math.abs(hashStr(myName)) % 90000 + 10000);
}
const hashStr = t => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
function enterGame() {
  running = true; RP.clear(); stamina = 1; tired = false; hold = null; walk = null; tapMark = null; evSent = {};
  $('menu').classList.add('hidden'); $('desk').classList.add('hidden'); $('hud').classList.remove('hidden');
  $('emoteMenu').classList.add('hidden'); buildInv();
  const me = G.players[myId]; camX = me.x - 5; camY = me.y - 5;
  fear = 100; bat = 1; if (SET.mic && role !== 'solo' && !micStream) setMic(true); else updateMicUI();
  try { if (SET.autofs && matchMedia('(pointer:coarse)').matches && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { }
  setTimeout(() => toast(G.phase === 'lobby' ? (myId === 0 ? '🖥️ Konsola dokun: vaka seç ve başlat.' : '🚐 Karavana bindin. Oda sahibi vakayı başlatacak.') : '🚐 Karavandasın.'), 400);
}
function startLocal(mode) {
  cleanupNet(); role = mode; myId = 0;
  G = newWorld([newPlayer(0, myName, myLook(0))]);
  if (mode === 'host') hostRoom(); else enterGame();
}
function quitToMenu() { cleanupNet(); role = 'solo'; G = null; showMenu(); }
$('idName').addEventListener('input', () => { myName = $('idName').value.trim().slice(0, 12) || 'Dedektif'; SAVE.name = myName; saveGame(); $('idNo').textContent = 'No: ' + String(Math.abs(hashStr(myName)) % 90000 + 10000); });
$('mHost').onclick = () => { audioInit(); startLocal('host'); };
$('mSolo').onclick = () => { audioInit(); startLocal('solo'); };
$('mJoin').onclick = () => { audioInit(); joinRoom($('joinCode').value); };
$('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('mJoin').click(); });
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toLocaleUpperCase('tr').replace(/İ/g, 'I'); });
// ana menü: ok tuşlarıyla gezin
addEventListener('keydown', e => {
  if ($('menu').classList.contains('hidden') || !$('setUI').classList.contains('hidden') || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
  if (e.target === $('idName')) return;
  const it = [$('mHost'), $('joinCode'), $('mSolo'), $('mSet')], i = it.indexOf(document.activeElement);
  it[(i + (e.key === 'ArrowDown' ? 1 : it.length - 1 + (i < 0 ? 1 : 0))) % it.length].focus(); e.preventDefault();
});

/* ---------------- ANA DÖNGÜ ---------------- */
let lastT = performance.now();
let fpsAcc = 60, fpsN = 0;
function frame(now) {
  const rdt = (now - lastT) / 1000, dt = Math.min(0.05, rdt); lastT = now;
  if (SET.fps) { fpsAcc = fpsAcc * 0.95 + (rdt > 0 ? 1 / rdt : 60) * 0.05; if ((fpsN = (fpsN + 1) % 20) === 0) $('hFps').textContent = Math.round(fpsAcc) + ' FPS'; }
  if (G && running) {
    G.t += dt;
    localControl(dt);
    if (role !== 'guest') hostUpdate(dt);
    netTick(dt);
    audioTick(dt);
    hudTick(dt);
    render(dt);
  } else drawDesk(now);
  requestAnimationFrame(frame);
}
function boot() {
  resize(); applySettings(); showMenu();
  const m = /^#([A-Za-z0-9]{4})$/.exec(location.hash);
  if (m) { $('joinCode').value = m[1].toUpperCase(); $('menuMsg').textContent = '🔗 Davet linki: adını yaz ve "Katıl"a bas.'; }
  requestAnimationFrame(frame);
}
