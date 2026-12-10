'use strict';
/* =========================================================
   AĞ (PeerJS): oda sahibi = otorite. En fazla 4 oyuncu.
   ========================================================= */
const PFX = 'katilevi-k7-';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
let peer = null, conns = {}, hostConn = null, roomCode = '', netAcc = 0, netTickN = 0;
const genCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
function send(o) { // misafir → oda sahibi
  if (hostConn && hostConn.open) try { hostConn.send(o); } catch (e) { }
}
function broadcast(o) { for (const id in conns) { const c = conns[id]; if (c && c.open) try { c.send(o); } catch (e) { } } }
function cleanupNet() {
  for (const id in conns) try { conns[id].close(); } catch (e) { }
  try { hostConn && hostConn.close(); } catch (e) { } try { peer && peer.destroy(); } catch (e) { }
  conns = {}; hostConn = null; peer = null; roomCode = '';
}
/* ---------- oda sahibi ---------- */
function hostRoom() {
  if (typeof Peer === 'undefined') { $('menuMsg').textContent = 'Online için internet gerekli (PeerJS yüklenemedi). Tek başına oynayabilirsin.'; role = 'solo'; return; }
  roomCode = genCode();
  $('menuMsg').textContent = 'Oda kuruluyor…';
  peer = new Peer(PFX + roomCode, { config: ICE, debug: 0 });
  peer.on('open', () => { $('menuMsg').textContent = ''; if (!running) enterGame(); toast(`🔗 Oda kodu: ${roomCode} — sol üstten paylaş`); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { try { peer.destroy(); } catch (_) { } return hostRoom(); }
    if (!running) $('menuMsg').textContent = 'Bağlantı hatası: ' + e.type; else toast('Bağlantı hatası: ' + e.type);
  });
  peer.on('connection', c => {
    c.on('data', d => onHostData(c, d));
    c.on('close', () => {
      const id = c._pid; if (id === undefined || conns[id] !== c) return;
      delete conns[id];
      const p = G && G.players[id];
      if (p) { p.gone = true; p.hid = -1; for (const ps of (G.C ? G.C.persons : [])) if (ps.follow === id) { ps.follow = -1; ps.st = 'wait'; } hostEvent({ e: 'leave', n: p.name }); }
    });
  });
}
function onHostData(c, d) {
  if (!G) return;
  if (d.t === 'hi') {
    let id = -1;
    for (let i = 1; i < 4; i++) if (!conns[i] && (!G.players[i] || G.players[i].gone)) { id = i; break; }
    if (id < 0) { c.send({ t: 'full' }); setTimeout(() => c.close(), 400); return; }
    c._pid = id; conns[id] = c;
    const p = newPlayer(id, String(d.name || 'Dedektif').slice(0, 12), d.look && typeof d.look === 'object' ? d.look : DEFAULT_LOOKS[id]);
    G.players[id] = p;
    c.send({ t: 'init', id, W: packFull() });
    hostEvent({ e: 'join', n: p.name });
    return;
  }
  const id = c._pid, p = id !== undefined && G.players[id]; if (!p) return;
  if (d.t === 'p') {
    if (d.tp === p.tp && !p.down && p.hid < 0) { p.x = d.x; p.y = d.y; p.dir = d.d; }
    const ok = active(p) && p.hid < 0;
    p.run = !!d.r && ok; p.cr = !!d.c && ok; p.srch = !!d.s && ok; p.spd = +d.v || 0; p.hand = ITEMS[d.h] ? d.h : null;
    setRemoteEmote(p, ok ? d.e : 0);
  } else if (d.t === 'req') hostAct(id, d.a, d.d);
}
/* ---------- misafir ---------- */
function joinRoom(code) {
  if (typeof Peer === 'undefined') { $('menuMsg').textContent = 'Online için internet gerekli (PeerJS yüklenemedi).'; return; }
  code = (code || '').toUpperCase().trim();
  if (code.length !== 4) { $('menuMsg').textContent = 'Kâğıda 4 harfli oda kodunu yaz.'; return; }
  cleanupNet(); role = 'guest'; roomCode = code;
  $('menuMsg').textContent = 'Bağlanılıyor…';
  const fail = setTimeout(() => { if (!hostConn || !hostConn.open) { $('menuMsg').textContent = 'Bağlanamadı. Kod doğru mu? Arkadaşın odayı açık tutuyor mu?'; cleanupNet(); role = 'solo'; } }, 14000);
  peer = new Peer({ config: ICE, debug: 0 });
  peer.on('error', e => { clearTimeout(fail); if (!running) $('menuMsg').textContent = e.type === 'peer-unavailable' ? 'Bu kodla açık oda yok.' : 'Bağlantı hatası: ' + e.type; });
  peer.on('open', () => {
    hostConn = peer.connect(PFX + code, { reliable: true });
    hostConn.on('open', () => { clearTimeout(fail); $('menuMsg').textContent = ''; hostConn.send({ t: 'hi', name: myName, look: myLook(1) }); });
    hostConn.on('data', onGuestData);
    hostConn.on('close', () => { if (role === 'guest') { cleanupNet(); role = 'solo'; G = null; showMenu(); $('menuMsg').textContent = '📴 Oda sahibiyle bağlantı koptu.'; } });
  });
}
function onGuestData(d) {
  if (d.t === 'full') { $('menuMsg').textContent = 'Oda dolu (4 kişi).'; cleanupNet(); role = 'solo'; }
  else if (d.t === 'init') { myId = d.id; G = unpackFull(d.W); enterGame(); }
  else if (d.t === 'case' && G) { G.C = unpackCase(d.C); G.caseId = d.cid; }
  else if (d.t === 's' && G) applyState(d);
}
/* ---------- paketleme ---------- */
const KSN = ['patrol', 'chase', 'investigate', 'search', 'check', 'look', 'idle'];
const PST = ['lost', 'wait', 'follow', 'saved', 'dead', 'found'];
function packCase(C) {
  return { type: C.type, lair: C.lair, witness: C.witness, prepEnd: C.prepEnd, spd: C.spd, temps: C.temps.map(r2), blood: C.blood.map(b => [r2(b.x), r2(b.y), r2(b.r)]), persons: C.persons.map(p => ({ id: p.id, name: p.name, g: p.g, age: p.age, look: p.look, alive: p.alive, note: p.note, seen: p.seen, x: p.x, y: p.y, st: p.st })) };
}
function unpackCase(o) {
  return {
    type: o.type, lair: o.lair, witness: o.witness, prepEnd: o.prepEnd, spd: o.spd, temps: o.temps, blood: o.blood.map(([x, y, r]) => ({ x, y, r })),
    persons: o.persons.map(p => ({ ...p, dir: Math.PI / 2, follow: -1 })), K: { x: 0, y: 0, dir: 0, state: 'idle', moving: false, target: -1 }
  };
}
function packFull() {
  return { phase: G.phase, mapId: G.mapId, diff: G.diff, caseId: G.caseId, C: G.C ? packCase(G.C) : null, roster: G.players.map(p => p && { id: p.id, name: p.name, look: p.look, col: p.col }) };
}
function unpackFull(W) {
  const pl = W.roster.map((r, i) => { if (!r) return newPlayer(i, '?', DEFAULT_LOOKS[i]); const p = newPlayer(r.id, r.name, r.look); p.col = r.col; return p; });
  const g = newWorld(pl); g.phase = W.phase; g.mapId = W.mapId; g.diff = W.diff; g.caseId = W.caseId; if (W.C) g.C = unpackCase(W.C);
  return g;
}
function packState() {
  netTickN++;
  const slow = netTickN % 5 === 0;
  const o = {
    t: 's', ph: G.phase, md: G.mapId, df: G.diff, ct: r2(G.caseT || 0), tt: r2(G.travelT || 0), hu: G.hunt ? 1 : 0, fl: G.flick ? 1 : 0, pw: G.power ? 1 : 0,
    L: Object.keys(G.lights).filter(k => G.lights[k]).map(Number), D: Object.keys(G.doors).filter(k => G.doors[k]).map(k => +k.slice(5)),
    P: G.players.map(p => [p.scene === 'house' ? 1 : 0, r2(p.x), r2(p.y), r2(p.dir), p.hid, p.down ? 1 : 0, p.dead ? 1 : 0, p.run ? 1 : 0, p.cr ? 1 : 0, p.gone ? 1 : 0, p.emote ? p.emote.k : 0, p.hand || 0, r2(p.spd || 0), p.tp || 0, Math.ceil(p.downT || 0)])
  };
  if (G.C) { const K = G.C.K; o.K = [r2(K.x), r2(K.y), r2(K.dir), KSN.indexOf(K.state), K.moving ? 1 : 0, K.target]; o.Q = G.C.persons.map(p => [r2(p.x), r2(p.y), r2(p.dir), PST.indexOf(p.st), p.follow, p.alive ? 1 : 0]); o.cid = G.caseId; }
  if (slow) {
    o.S = [...G.searched]; o.E = [...G.evidence].join(''); o.BS = [...G.bloodSeen]; o.PH = [...G.photos]; o.R = G.report; o.res = G.result;
    o.RO = G.players.map(p => p && [p.name, p.col]);
    if (netTickN % 10 === 0) o.F = G.fps;
  }
  if (G.evq.length) { o.ev = G.evq; G.evq = []; }
  return o;
}
function applyState(d) {
  G.phase = d.ph; G.mapId = d.md; G.diff = d.df; G.caseT = d.ct; G.travelT = d.tt; G.hunt = !!d.hu; G.flick = !!d.fl; G.power = !!d.pw;
  G.lights = {}; d.L.forEach(k => G.lights[k] = true);
  G.doors = {}; d.D.forEach(k => G.doors['house' + k] = true);
  d.P.forEach((a, i) => {
    let p = G.players[i];
    if (!p) { p = G.players[i] = newPlayer(i, '…', DEFAULT_LOOKS[i]); }
    const [sc, x, y, dir, hid, down, dead, run, cr, gone, em, hand, spd, tp, dT] = a, scene = sc ? 'house' : 'van';
    if (i === myId) {
      if (tp > (p.tp || 0)) { p.x = x; p.y = y; p.scene = scene; p.tp = tp; walk = null; }
      p.hid = hid; p.down = !!down; p.dead = !!dead; p.downT = dT; if (p.down || p.hid >= 0) { p.emote = null; p.cr = false; }
    } else { Object.assign(p, { scene, x, y, dir, hid, down: !!down, dead: !!dead, run: !!run, cr: !!cr, gone: !!gone, hand: hand || null, spd, tp, downT: dT }); setRemoteEmote(p, em); }
  });
  if (d.RO) d.RO.forEach((r, i) => { if (r && G.players[i]) { G.players[i].name = r[0]; G.players[i].col = r[1]; } });
  if (!d.K && G.C) G.C = null;
  if (G.C && d.K) {
    if (d.cid !== G.caseId) { /* yeni vaka bilgisi gelene kadar bekle */ }
    else {
      const K = G.C.K; [K.x, K.y, K.dir] = d.K; K.state = KSN[d.K[3]] || 'patrol'; K.moving = !!d.K[4]; K.target = d.K[5];
      d.Q.forEach((q, i) => { const p = G.C.persons[i]; if (!p) return; [p.x, p.y, p.dir] = q; p.st = PST[q[3]]; p.follow = q[4]; p.alive = !!q[5]; });
    }
  }
  if (d.S) { G.searched = new Set(d.S); G.evidence = new Set(d.E.split('').filter(Boolean)); G.bloodSeen = new Set(d.BS); G.photos = new Set(d.PH); G.report = d.R || G.report; G.result = d.res; }
  if (d.F) G.fps = d.F;
  if (d.ev) d.ev.forEach(handleEvent);
}
function netTick(dt) {
  netAcc += dt; if (netAcc < 0.05) return; netAcc = 0;
  if (role === 'host') {
    if (G._caseSent !== G.caseId && G.C) { G._caseSent = G.caseId; broadcast({ t: 'case', C: packCase(G.C), cid: G.caseId }); }
    if (Object.keys(conns).length) broadcast(packState()); else G.evq = [];
  } else if (role === 'guest') {
    const me = G.players[myId];
    send({ t: 'p', x: r2(me.x), y: r2(me.y), d: r2(me.dir), r: me.run ? 1 : 0, c: me.cr ? 1 : 0, s: me.srch ? 1 : 0, v: r2(me.spd || 0), h: me.hand || 0, e: me.emote ? me.emote.k : 0, tp: me.tp || 0 });
  } else G.evq = [];
}
