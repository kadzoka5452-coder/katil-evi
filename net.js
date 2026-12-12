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
  conns = {}; hostConn = null; peer = null; roomCode = ''; stopVoice();
}
/* ---------- oda sahibi ---------- */
function hostRoom() {
  if (typeof Peer === 'undefined') { $('menuMsg').textContent = 'Online için internet gerekli (PeerJS yüklenemedi). Tek başına oynayabilirsin.'; role = 'solo'; return; }
  roomCode = genCode();
  $('menuMsg').textContent = 'Oda kuruluyor…';
  peer = new Peer(PFX + roomCode, { config: ICE, debug: 0 });
  setupCalls(peer);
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
    const p = newPlayer(id, String(d.name || 'Dedektif').slice(0, 12), d.look && typeof d.look === 'object' ? d.look : DEFAULT_LOOKS[id]); p.pk = typeof d.pk === 'string' ? d.pk : null;
    G.players[id] = p;
    c.send({ t: 'init', id, W: packFull() });
    hostEvent({ e: 'join', n: p.name });
    return;
  }
  const id = c._pid, p = id !== undefined && G.players[id]; if (!p) return;
  if (d.t === 'p') {
    if (d.tp === p.tp && !p.down && p.hid < 0) {
      // konum denetimi: duvarın / haritanın dışına ya da bir anda uzağa sıçrayan konum kabul edilmez
      const nx = +d.x, ny = +d.y, sc = SC[p.scene];
      if (Number.isFinite(nx) && Number.isFinite(ny) && Math.hypot(nx - p.x, ny - p.y) < 4 && !hits(sc, nx, ny, PR * 0.7, p.cr ? 'pc' : 'p')) { p.x = nx; p.y = ny; p.dir = +d.d || 0; }
    }
    const ok = active(p) && p.hid < 0;
    p.run = !!d.r && ok; p.cr = !!d.c && ok; p.srch = !!d.s && ok; p.spd = +d.v || 0; p.hand = ITEMS[d.h] ? d.h : null;
    p.fear = clamp(+d.f || 0, 0, 100); p.scentT = G.t + (+d.sc || 0); p.shoes = !!d.sh; p.tz = !!d.tz; p.talk = !!d.tk && ok; p.lt = d.lt === 0 ? 0 : 1;
    setRemoteEmote(p, ok ? d.e : 0);
  } else if (d.t === 'req') hostAct(id, d.a, d.d);
}
/* ---------- misafir ---------- */
function joinRoom(code) {
  if (typeof Peer === 'undefined') { $('menuMsg').textContent = 'Online için internet gerekli (PeerJS yüklenemedi).'; return; }
  code = (code || '').toUpperCase().trim();
  if (code.length !== 4) { $('menuMsg').textContent = '4 harfli oda kodunu yaz.'; return; }
  cleanupNet(); role = 'guest'; roomCode = code;
  $('menuMsg').textContent = 'Bağlanılıyor…';
  const fail = setTimeout(() => { if (!hostConn || !hostConn.open) { $('menuMsg').textContent = 'Bağlanamadı. Kod doğru mu? Arkadaşın odayı açık tutuyor mu?'; cleanupNet(); role = 'solo'; } }, 14000);
  peer = new Peer({ config: ICE, debug: 0 });
  setupCalls(peer);
  peer.on('error', e => { clearTimeout(fail); if (!running) $('menuMsg').textContent = e.type === 'peer-unavailable' ? 'Bu kodla açık oda yok.' : 'Bağlantı hatası: ' + e.type; });
  peer.on('open', () => {
    hostConn = peer.connect(PFX + code, { reliable: true });
    hostConn.on('open', () => { clearTimeout(fail); $('menuMsg').textContent = ''; hostConn.send({ t: 'hi', name: myName, look: myLook(1), pk: peer.id }); });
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
const KSN = ['patrol', 'chase', 'investigate', 'search', 'check', 'look', 'idle', 'bait', 'stalk', 'howl', 'harass', 'circle', 'pause', 'listen', 'drag'];
const PST = ['lost', 'wait', 'follow', 'saved', 'dead', 'found'];
function packCase(C) {
  return { type: C.type, lair: C.lair, witness: C.witness, prepEnd: C.prepEnd, spd: C.spd, temps: C.temps.map(r2), blood: C.blood.map(b => [r2(b.x), r2(b.y), r2(b.r)]), persons: C.persons.map(p => ({ id: p.id, name: p.name, g: p.g, age: p.age, look: p.look, alive: p.alive, note: p.note, seen: p.seen, x: p.x, y: p.y, st: p.st })), decor: C.decor, challenges: C.challenges, cls: C.cls, wx: C.wx };
}
function unpackCase(o) {
  return {
    type: o.type, wx: o.wx || 'acik', lair: o.lair, decor: o.decor || [], challenges: o.challenges || [], cls: o.cls, witness: o.witness, prepEnd: o.prepEnd, spd: o.spd, temps: o.temps, blood: o.blood.map(([x, y, r]) => ({ x, y, r })),
    persons: o.persons.map(p => ({ ...p, dir: Math.PI / 2, follow: -1 })), K: { x: 0, y: 0, dir: 0, state: 'idle', moving: false, target: -1, bride: -1 }
  };
}
function packFull() {
  return { phase: G.phase, mapId: G.mapId, diff: G.diff, caseId: G.caseId, U: Object.keys(G.unlocked || {}).map(Number), C: G.C ? packCase(G.C) : null, roster: G.players.map(p => p && { id: p.id, name: p.name, look: p.look, col: p.col, pk: p.pk }) };
}
function unpackFull(W) {
  const pl = W.roster.map((r, i) => { if (!r) return newPlayer(i, '?', DEFAULT_LOOKS[i]); const p = newPlayer(r.id, r.name, r.look); p.col = r.col; p.pk = r.pk; return p; });
  const g = newWorld(pl); g.phase = W.phase; g.mapId = W.mapId; g.diff = W.diff; g.caseId = W.caseId; (W.U || []).forEach(k => g.unlocked[k] = true); if (W.C) g.C = unpackCase(W.C);
  return g;
}
function packState() {
  netTickN++;
  const slow = netTickN % 5 === 0;
  const o = {
    t: 's', ph: G.phase, md: G.mapId, df: G.diff, ct: r2(G.caseT || 0), tt: r2(G.travelT || 0), hu: G.hunt ? 1 : 0, fl: G.flick ? 1 : 0, pw: G.power ? 1 : 0,
    U: Object.keys(G.unlocked || {}).map(Number), L: Object.keys(G.lights).filter(k => G.lights[k]).map(Number), D: Object.keys(G.doors).filter(k => G.doors[k]).map(k => +k.slice(5)),
    P: G.players.map(p => [p.scene === 'house' ? 1 : 0, r2(p.x), r2(p.y), r2(p.dir), p.hid, p.down ? 1 : 0, p.dead ? 1 : 0, p.run ? 1 : 0, p.cr ? 1 : 0, p.gone ? 1 : 0, p.emote ? p.emote.k : 0, p.hand || 0, r2(p.spd || 0), p.tp || 0, Math.ceil(p.downT || 0), p.tz ? 1 : 0, p.cap || 0, p.selfUsed ? 1 : 0])
  };
  if (G.C) { const K = G.C.K; o.K = [r2(K.x), r2(K.y), r2(K.dir), KSN.indexOf(K.state), K.moving ? 1 : 0, K.target, K.bride]; o.Q = G.C.persons.map(p => [r2(p.x), r2(p.y), r2(p.dir), PST.indexOf(p.st), p.follow, p.alive ? 1 : 0]); o.cid = G.caseId; }
  if (slow) {
    o.S = [...G.searched]; o.E = [...G.evidence].join(''); o.BS = [...G.bloodSeen]; o.PH = [...G.photos]; o.R = G.report; o.res = G.result;
    o.RO = G.players.map(p => p && [p.name, p.col, p.pk || 0]); o.PL = (G.placed || []).map(it => [it.id, it.k, it.x, it.y, r2(it.t ?? -1)]);
    if (netTickN % 10 === 0) o.F = G.fps;
  }
  if (G.evq.length) { o.ev = G.evq; G.evq = []; }
  return o;
}
function applyState(d) {
  G.phase = d.ph; G.mapId = d.md; G.diff = d.df; G.caseT = d.ct; G.travelT = d.tt; G.hunt = !!d.hu; G.flick = !!d.fl; G.power = !!d.pw;
  G.lights = {}; d.L.forEach(k => G.lights[k] = true);
  G.doors = {}; d.D.forEach(k => G.doors['house' + k] = true);
  G.unlocked = {}; (d.U || []).forEach(k => G.unlocked[k] = true);
  d.P.forEach((a, i) => {
    let p = G.players[i];
    if (!p) { p = G.players[i] = newPlayer(i, '…', DEFAULT_LOOKS[i]); }
    const [sc, x, y, dir, hid, down, dead, run, cr, gone, em, hand, spd, tp, dT, tz, cap, su] = a, scene = sc ? 'house' : 'van';
    if (i === myId) {
      if (tp > (p.tp || 0) || down) { p.x = x; p.y = y; p.scene = scene; p.tp = tp; walk = null; } // yakalanınca (sürüklenirken) yeri ev sahibinden gelir
      p.cap = cap || 0; p.selfUsed = !!su;
      p.hid = hid; p.down = !!down; p.dead = !!dead; p.downT = dT; if (p.down || p.hid >= 0) { p.emote = null; p.cr = false; }
    } else { Object.assign(p, { scene, x, y, dir, hid, down: !!down, dead: !!dead, run: !!run, cr: !!cr, gone: !!gone, hand: hand || null, spd, tp, downT: dT, tz: !!tz, cap: cap || 0, selfUsed: !!su }); setRemoteEmote(p, em); }
  });
  if (d.RO) d.RO.forEach((r, i) => { if (r && G.players[i]) { G.players[i].name = r[0]; G.players[i].col = r[1]; G.players[i].pk = r[2] || null; } });
  if (d.PL) G.placed = d.PL.map(([id, k, x, y, t]) => ({ id, k, x, y, t }));
  if (!d.K && G.C) G.C = null;
  if (G.C && d.K) {
    if (d.cid !== G.caseId) { /* yeni vaka bilgisi gelene kadar bekle */ }
    else {
      const K = G.C.K; [K.x, K.y, K.dir] = d.K; K.state = KSN[d.K[3]] || 'patrol'; K.moving = !!d.K[4]; K.target = d.K[5]; K.bride = d.K[6] ?? -1;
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
    send({ t: 'p', x: r2(me.x), y: r2(me.y), d: r2(me.dir), r: me.run ? 1 : 0, c: me.cr ? 1 : 0, s: me.srch ? 1 : 0, v: r2(me.spd || 0), h: me.hand || 0, e: me.emote ? me.emote.k : 0, tp: me.tp || 0, f: Math.round(fear), sc: Math.ceil(scentT), sh: me.shoes ? 1 : 0, tz: me.tz ? 1 : 0, tk: micTalking ? 1 : 0, lt: bat > 0 ? 1 : 0 });
  } else G.evq = [];
}

/* =========================================================
   SESLİ SOHBET: her oyuncu diğerlerini arar (PeerJS medya),
   ses yakınlığa göre ayarlanır; telsiz uzaktan net duyurur.
   ========================================================= */
let micStream = null, micTalking = false, micAn = null, pttDown = false, voices = {}, called = {};
const peerIdOf = i => i === 0 ? PFX + roomCode : (G && G.players[i] && G.players[i].pk);
function setupCalls(pr) {
  pr.on('call', call => {
    const pid = call.metadata && typeof call.metadata.pid === 'number' ? call.metadata.pid : -1;
    try { call.answer(micStream || undefined); } catch (e) { return; }
    hookCall(call, pid);
  });
}
function hookCall(call, pid) {
  call.on('stream', st => attachVoice(pid, st, call));
  call.on('close', () => { if (voices[pid] && voices[pid].call === call) detachVoice(pid); });
  call.on('error', () => { });
}
function attachVoice(pid, st, call) {
  if (pid < 0 || voices[pid] || !st.getAudioTracks().length) return;
  audioInit(); if (!AC) return;
  const el = new Audio(); el.srcObject = st; el.muted = true; el.play().catch(() => { }); // Chrome: akış çalışsın diye
  const src = AC.createMediaStreamSource(st), filt = AC.createBiquadFilter(), gain = AC.createGain();
  filt.type = 'lowpass'; filt.frequency.value = 8000; gain.gain.value = 0;
  src.connect(filt); filt.connect(gain); gain.connect(master);
  voices[pid] = { call, el, src, filt, gain };
}
function detachVoice(pid) { const v = voices[pid]; if (!v) return; try { v.gain.disconnect(); v.el.srcObject = null; } catch (e) { } delete voices[pid]; }
async function setMic(on) {
  if (on && role === 'solo') return;
  if (!on) { if (micStream) micStream.getTracks().forEach(t => t.stop()); micStream = null; micAn = null; micTalking = false; called = {}; updateMicUI(); return; }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    audioInit();
    if (AC) { micAn = AC.createAnalyser(); micAn.fftSize = 512; AC.createMediaStreamSource(micStream).connect(micAn); }
    called = {}; toast('🎙️ Mikrofon açık. Yakınındakiler seni duyar.');
  } catch (e) { SET.mic = false; saveSet(); toast('🎙️ Mikrofon izni verilmedi.'); }
  updateMicUI();
}
function stopVoice() { for (const k in voices) { try { voices[k].call.close(); } catch (e) { } detachVoice(k); } called = {}; }
function updateMicUI() {
  const b = $('micBtn'); if (!b) return;
  b.classList.toggle('hidden', !micStream); b.classList.toggle('on', !!micStream && (!SET.ptt || pttDown));
  if (micStream) micStream.getAudioTracks().forEach(t => t.enabled = !SET.ptt || pttDown);
  b.innerHTML = ico('mic') + `<small>${SET.ptt ? (pttDown ? 'Konuş…' : 'Bas-konuş') : 'Mik · V'}</small>`;
}
bindHold($('micBtn'), () => { if (SET.ptt) { pttDown = true; updateMicUI(); } else { SET.ptt = false; const t = micStream && micStream.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; $('micBtn').classList.toggle('on', t.enabled); toast(t.enabled ? '🎙️ Açık' : '🔇 Sessiz'); } } }, () => { if (SET.ptt) { pttDown = false; updateMicUI(); } });
addEventListener('keydown', e => { if (e.code === 'KeyV' && SET.ptt && micStream && !e.repeat && e.target.tagName !== 'INPUT') { pttDown = true; updateMicUI(); } });
addEventListener('keyup', e => { if (e.code === 'KeyV' && SET.ptt) { pttDown = false; updateMicUI(); } });
const micBuf = new Uint8Array(512);
function voiceTick() {
  if (!G || !peer) return;
  const me = G.players[myId];
  // mikrofon açıkken henüz aranmamış oyuncuları ara
  if (micStream) for (const p of G.players) {
    if (!p || p.id === myId || p.gone || called[p.id]) continue;
    const pk = peerIdOf(p.id); if (!pk) continue;
    called[p.id] = 1;
    try { const c = peer.call(pk, micStream, { metadata: { pid: myId } }); if (c) hookCall(c, p.id); } catch (e) { }
  }
  if (micAn) { micAn.getByteTimeDomainData(micBuf); let sum = 0; for (let i = 0; i < micBuf.length; i++) { const v = (micBuf[i] - 128) / 128; sum += v * v; } const on = micStream.getAudioTracks()[0]; micTalking = Math.sqrt(sum / micBuf.length) > 0.04 && on && on.enabled; $('micBtn').classList.toggle('talk', micTalking); }
  else micTalking = false;
  for (const k in voices) {
    const v = voices[k], p = G.players[k];
    let vol = 0, lp = 8000;
    if (p && !p.gone && !(p.dead && !me.dead)) {
      if (p.tz && me.tz) { vol = 0.9; lp = 2600; }
      else if (p.scene === me.scene) { const d = dist(p, me); vol = clamp(1 - d / 14, 0, 1); if (p.scene === 'house' && !los(SC.house, me.x, me.y, p.x, p.y)) { vol *= 0.6; lp = 650; } }
    }
    v.gain.gain.setTargetAtTime(vol * SET.vvol, AC.currentTime, 0.1); v.filt.frequency.setTargetAtTime(lp, AC.currentTime, 0.1);
  }
}
