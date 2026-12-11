'use strict';
/* =========================================================
   EKRAN ÇİZİMİ: oyun dünyası (kamera, karanlık, karakterler)
   ve ana menüdeki dedektif masası.
   ========================================================= */
const cv = $('c'), ctx = cv.getContext('2d');
const darkC = document.createElement('canvas'), dctx = darkC.getContext('2d');
const ART = {};
let dpr = 1, ppt = 50, camX = 0, camY = 0, flashT = 0, sprayFx = [];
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
function render(dt) {
  const w = cv.width, h = cv.height, now = performance.now();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  if (!G || !running) return;
  const me = G.players[myId]; if (!me) return;
  const s = SC[me.scene], S = ppt * dpr;
  // yumuşatılmış konumlar
  const rpm = {};
  for (const p of G.players) if (!p.gone && p.scene === me.scene) rpm[p.id] = rpos(p, 'p' + p.id, dt, p !== me);
  const vr = rpm[me.id];
  // kamera
  let tcx = vr.x - w / S / 2, tcy = vr.y - 0.5 - h / S / 2;
  if (s.w <= w / S) tcx = s.w / 2 - w / S / 2; else tcx = clamp(tcx, -1, s.w + 1 - w / S);
  if (s.h <= h / S) tcy = s.h / 2 - h / S / 2; else tcy = clamp(tcy, -1, s.h + 1 - h / S);
  camX += (tcx - camX) * Math.min(1, dt * 10); camY += (tcy - camY) * Math.min(1, dt * 10);
  if (Math.abs(tcx - camX) > 5 || Math.abs(tcy - camY) > 5) { camX = tcx; camY = tcy; }
  if (shakeT > 0 && !SET.shake) shakeT = 0;
  if (shakeT > 0) { shakeT -= dt; camX += (Math.random() - 0.5) * 0.08; camY += (Math.random() - 0.5) * 0.08; }
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(S / R, 0, 0, S / R, -camX * S, -camY * S); ctx.drawImage(sceneArt(s), 0, 0);
  ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);
  drawDynamic(ctx, s, now);
  const C = G.C, inHouse = s.id === 'house' && C;
  // aranan eşyalar (açık çekmece işareti)
  for (const i of G.searched) { const o = s.O[i]; if (!o || s.id !== 'house') continue; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(o.x + 0.2, o.y + o.h - 0.25, Math.min(0.6, o.w - 0.4), 0.12); }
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
    }
    if (!me.dead) { // oyuncunun hemen çevresi hafif seçilir (duvar/kapı okunabilirliği)
      const gr = dctx.createRadialGradient(vr.x, vr.y, 0, vr.x, vr.y, 3.2); gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr; dctx.fillRect(vr.x - 3.2, vr.y - 3.2, 6.4, 6.4);
    }
    if (G.power && !G.flick) s.ROOMS.forEach((r, i) => { if (G.lights[i]) { dctx.fillStyle = 'rgba(0,0,0,.9)'; dctx.fillRect(r.x0 - 0.5, r.y0 - 0.5, r.x1 - r.x0 + 2, r.y1 - r.y0 + 2); } });
    for (const o of s.O) {
      if (o.t !== 'streetlamp' && !(o.t === 'porchlamp' && G.power)) continue;
      const r = o.t === 'streetlamp' ? 4.2 : 2.8, cx = o.x + 0.5, cy = o.y + 0.3;
      const gr = dctx.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr; dctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    for (const L of lights) {
      const isMe = L.p === me, R0 = (L.hid ? 2.4 : 7) * L.sc, pts = lightPoly(s, L.x, L.y, L.dir, L.hid, L.sc);
      const gr = dctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, R0);
      gr.addColorStop(0, `rgba(0,0,0,${isMe ? 1 : 0.85})`); gr.addColorStop(L.hid ? 0.3 : 0.55, L.hid ? 'rgba(0,0,0,.55)' : `rgba(0,0,0,${isMe ? 0.92 : 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gr; dctx.beginPath(); dctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) dctx.lineTo(pts[i], pts[i + 1]); dctx.closePath(); dctx.fill();
    }
    if (me.dead) { dctx.fillStyle = 'rgba(0,0,0,.5)'; dctx.fillRect(camX - 1, camY - 1, w / S + 2, h / S + 2); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(darkC, 0, 0);
    ctx.setTransform(S, 0, 0, S, -camX * S, -camY * S);
    if (s.indoors) drawLayoutHints(s, vr, me);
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
  ents.sort((a, b) => a.y - b.y).forEach(e => { ctx.globalAlpha = e.a; e.f(); });
  ctx.globalAlpha = 1;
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
    if (p.down && !p.dead) { ctx.fillStyle = '#ff6a5a'; ctx.fillText(Math.ceil(p.downT) + 's', rp.x, ty - 0.32); }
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

/* ============== ANA MENÜ: DEDEKTİF MASASI ============== */
const deskBuf = document.createElement('canvas'); deskBuf.width = 320; deskBuf.height = 180;
const dbx = deskBuf.getContext('2d');
let deskStatic = null, lampOn = 1, lampT = 0;
function buildDeskStatic() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180; const m = c.getContext('2d');
  const P = (x, y, w, h, col) => { m.fillStyle = col; m.fillRect(x, y, w, h); };
  // ahşap masa
  for (let y = 0; y < 180; y += 12) { const v = (hash(1, y) - 0.5) * 14; P(0, y, 320, 12, rgb(70 + v, 44 + v * 0.7, 28 + v * 0.5)); P(0, y, 320, 1, '#2a1a10'); for (let k = 0; k < 6; k++) P(hash(k, y) * 320, y + 3 + hash(y, k) * 6, 20 + hash(k * 3, y) * 30, 1, 'rgba(0,0,0,.18)'); }
  // kahve lekesi
  m.strokeStyle = 'rgba(40,20,8,.5)'; m.lineWidth = 2; m.beginPath(); m.arc(262, 140, 13, 0.3, 5.6); m.stroke();
  const paper = (x, y, w, h, rot, col, f) => { m.save(); m.translate(x, y); m.rotate(rot); P(-w / 2 + 2, -h / 2 + 3, w, h, 'rgba(0,0,0,.35)'); P(-w / 2, -h / 2, w, h, col); f && f(m, w, h); m.restore(); };
  // gazeteler
  const news = (head, sub) => (m, w, h) => {
    P(-w / 2 + 4, -h / 2 + 4, w - 8, 2, '#1a1a1a'); m.fillStyle = '#1a1a1a'; m.font = 'bold 9px monospace'; m.textAlign = 'center'; m.fillText(head, 0, -h / 2 + 16);
    m.font = '5px monospace'; m.fillText(sub, 0, -h / 2 + 23);
    P(-w / 2 + 5, -h / 2 + 27, w * 0.42, h * 0.38, '#8a8478'); P(-w / 2 + 7, -h / 2 + 29, w * 0.42 - 4, h * 0.38 - 4, '#5a564e');
    for (let i = 0; i < 9; i++) P(4, -h / 2 + 28 + i * 4, w / 2 - 10, 1, '#6a665e');
    for (let i = 0; i < 5; i++) P(-w / 2 + 5, h / 2 - 22 + i * 4, w - 10, 1, '#6a665e');
  };
  paper(70, 52, 96, 72, -0.12, '#d8d0bc', news('KAYIP!', 'Ihlamur Sk. 13 - 3 kisi'));
  paper(120, 128, 90, 66, 0.15, '#cfc6b0', news('CINAYET', 'Polis ipucu bulamadi'));
  // el yazısı notlar
  const note = (m, w, h) => { for (let i = 0; i < 5; i++) { m.strokeStyle = '#2a3a6a'; m.lineWidth = 1; m.beginPath(); m.moveTo(-w / 2 + 4, -h / 2 + 8 + i * 6); for (let x = -w / 2 + 4; x < w / 2 - 6; x += 4) m.lineTo(x, -h / 2 + 8 + i * 6 + Math.sin(x * 1.7 + i) * 1.2); m.stroke(); } };
  paper(250, 40, 46, 46, 0.2, '#f0e070', note); paper(205, 25, 40, 40, -0.25, '#f0d8a0', note); paper(30, 140, 44, 50, -0.3, '#e8e4d8', note);
  // fotoğraflar ve kırmızı ip
  const pins = [[178, 92], [232, 78], [282, 100]];
  pins.forEach(([x, y], i) => paper(x, y, 28, 34, (i - 1) * 0.18, '#f4f0e8', (m, w, h) => { P(-w / 2 + 3, -h / 2 + 3, w - 6, h - 10, ['#3a4a5a', '#4a3a3a', '#3a4a3a'][i]); m.fillStyle = '#1a1a1a'; m.beginPath(); m.arc(0, -4, 5, 0, 7); m.fill(); P(-6, 1, 12, 8, '#1a1a1a'); }));
  m.strokeStyle = '#c81e1e'; m.lineWidth = 1; m.beginPath(); m.moveTo(178, 78); m.lineTo(232, 64); m.lineTo(282, 86); m.moveTo(178, 78); m.lineTo(282, 86); m.stroke();
  pins.forEach(([x, y]) => { m.fillStyle = '#e83a2a'; m.beginPath(); m.arc(x, y - 14, 2, 0, 7); m.fill(); });
  // kanlı bıçak
  m.save(); m.translate(230, 150); m.rotate(-0.5); P(-30, -2, 18, 7, '#3a2414'); P(-29, -1, 16, 2, '#5a3a24'); P(-12, -3, 3, 9, '#8a8a8a'); m.fillStyle = '#cfd4dc'; m.beginPath(); m.moveTo(-9, -2); m.lineTo(26, 0); m.lineTo(-9, 5); m.fill(); P(-9, -1, 30, 1, '#f0f4f8');
  m.fillStyle = '#8a1010'; m.beginPath(); m.moveTo(8, -1); m.lineTo(26, 0); m.lineTo(8, 4); m.fill(); m.restore();
  P(250, 160, 3, 2, '#7a0a0a'); P(262, 166, 2, 2, '#7a0a0a');
  // büyüteç
  m.strokeStyle = '#2a2a2a'; m.lineWidth = 3; m.beginPath(); m.arc(300, 155, 9, 0, 7); m.stroke(); m.fillStyle = 'rgba(180,210,230,.35)'; m.fill(); P(286, 166, 8, 3, '#3a2414');
  // masa lambası (sol üst)
  m.fillStyle = '#1e3a2a'; m.beginPath(); m.ellipse(22, 30, 20, 12, 0, 0, 7); m.fill(); P(18, 10, 6, 22, '#2a2a2a'); m.fillStyle = '#2a5a3a'; m.beginPath(); m.ellipse(30, 14, 16, 9, 0.4, 0, 7); m.fill();
  return c;
}
function drawDesk(now) {
  const dk = $('desk'), g = dk.getContext('2d');
  if (!deskStatic) deskStatic = buildDeskStatic();
  // titreyen lamba
  lampT -= 1 / 60;
  if (lampT <= 0) { const r = Math.random(); lampOn = r < 0.08 ? 0.15 : r < 0.2 ? 0.6 : 1; lampT = lampOn < 1 ? 0.05 + Math.random() * 0.12 : 0.4 + Math.random() * 2.5; }
  dbx.drawImage(deskStatic, 0, 0);
  const gr = dbx.createRadialGradient(60, 50, 10, 60, 50, 260);
  gr.addColorStop(0, `rgba(255,214,140,${0.12 * lampOn})`); gr.addColorStop(0.5, `rgba(0,0,0,${0.55 - 0.25 * lampOn})`); gr.addColorStop(1, `rgba(0,0,0,${0.9 - 0.15 * lampOn})`);
  dbx.fillStyle = gr; dbx.fillRect(0, 0, 320, 180);
  dbx.fillStyle = `rgba(255,230,170,${0.9 * lampOn})`; dbx.beginPath(); dbx.ellipse(36, 20, 5, 3, 0.4, 0, 7); dbx.fill();
  // toz zerreleri
  for (let i = 0; i < 18; i++) { const t = now / 1000 * 0.05 + i * 0.37, x = (hash(i, 3) * 320 + Math.sin(t * 3 + i) * 20) % 320, y = (hash(3, i) * 180 + t * 30) % 180; dbx.fillStyle = `rgba(255,240,200,${0.25 * lampOn})`; dbx.fillRect(x, y, 1, 1); }
  const sc = Math.max(dk.width / 320, dk.height / 180);
  g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, dk.width, dk.height);
  g.drawImage(deskBuf, (dk.width - 320 * sc) / 2, (dk.height - 180 * sc) / 2, 320 * sc, 180 * sc);
}
