/* TRAILER — SAIYAN LEGENDS ONLINE. Roda o motor REAL do jogo (lutador, golpes, Ki, Big Bang, mapas), com câmera e legendas de cinema.
 * Tudo é determinístico: cada quadro avança a simulação em passos de 1/60 s, então dá para gravar em MP4 (?render) ou assistir ao vivo. */
(() => {
'use strict';
const W = 1920, H = 1080, FPS = 30, DUR = 42.0;
const SLg = window.SL, cv = document.getElementById('c'), ctx = cv.getContext('2d'), sceneCv = document.createElement('canvas'); sceneCv.width = W; sceneCv.height = H;
const sctx = sceneCv.getContext('2d');
SLg.GameScene.prototype.resize = function () {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, eo = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const events = []; let T = 0;   // eventos de áudio (golpes, poderes) para a trilha de efeitos
const ev = (type, v) => events.push({ t: +T.toFixed(3), type, v: v || 0 });

/* ───────── entradas roteirizadas ───────── */
const held = (sp, k, u) => (sp.h || []).some(([a, b, n]) => n === k && u >= a && u < b);
const tap = (sp, k, u) => (sp.t || []).some(([a, n]) => n === k && u >= a - 1e-6 && u < a + 1 / 60 - 1e-6);
const mkInput = (sp, u) => ({ left: held(sp, 'left', u), right: held(sp, 'right', u), up: held(sp, 'up', u), down: held(sp, 'down', u), guard: held(sp, 'guard', u), meditate: held(sp, 'meditate', u),
  pressed: { attack: tap(sp, 'attack', u) || held(sp, 'attackHold', u), fly: tap(sp, 'fly', u), power: tap(sp, 'power', u), big: tap(sp, 'big', u), special: tap(sp, 'special', u), barrage: tap(sp, 'barrage', u), sun: tap(sp, 'sun', u) } });
const IDLE = { pressed: {} };

/* ───────── cena (um mapa + lutadores) ───────── */
let loader, maps = {}, cur = null;
function makeScene(mapId, heroX, opts = {}) {
  const sc = new SLg.GameScene(document.createElement('canvas'), maps[mapId], [{ id: 'me', name: '', character: 'samulord' }], 'me', {});
  sc.running = false; cancelAnimationFrame(sc.raf); sc.cv.width = W; sc.cv.height = H;
  const hero = sc.me, dummy = sc.fighters.find(f => f.dummy); hero.player.name = ''; if (dummy) dummy.player.name = '';
  const place = (f, x, face) => { const b = f.body; b.x = x; b.y = sc.mask.surfaceY(Math.floor(x), mapId === 'xmas' ? 540 : 0); b.vx = b.vy = 0; b.flying = false; f.face = face || 1; f.spawn = { x, y: b.y }; };
  place(hero, heroX, 1); if (dummy) { if (opts.noDummy) sc.fighters.splice(sc.fighters.indexOf(dummy), 1); else place(dummy, opts.dummyX || heroX + 110, -1); }
  let rival = null;
  if (opts.rival) { rival = sc.add({ id: 'rival', name: '', character: 'samulord' }, false, opts.rival); rival.remote = false; place(rival, opts.rival, -1); rival.hue = true; }
  for (const f of sc.fighters) {
    const set0 = f.set.bind(f); f.set = function (s, ...a) { if (s !== this.state && (f === hero || f === rival)) ev('st:' + s, f === hero ? 1 : 0); return set0(s, ...a); };
    const hurt0 = f.hurt.bind(f); f.hurt = function (d, ...a) { const r = hurt0(d, ...a); ev('hit', clamp(d / 40, .2, 1)); return r; };
  }
  const o = { sc, hero, dummy, rival, sim: 0, camX: 0, camY: 0, camS: 2, cinit: false };
  return o;
}
function stepScene(o, spec) {
  const sc = o.sc, dt = 1 / 60, w = sc.world, u = o.sim; o.sim += dt;
  for (const f of sc.fighters) {
    let inp = IDLE;
    if (f === o.hero) inp = mkInput(spec.hero || {}, u); else if (f === o.rival) inp = mkInput(spec.rival || {}, u);
    if (f.dummy || f === o.rival) { if (f.hp < 35 && !f.dead) f.hp = 100; }
    if (f === o.hero && spec.ki) { f.energy = Math.max(f.energy, spec.ki(u, f)); }
    f.update(dt, inp, w);
  }
  SLg.clashShots(w); w.projectiles.forEach(p => p.update(dt, w)); SLg.clashShots(w); w.projectiles = w.projectiles.filter(p => !p.dead);
  w.fx.forEach(x => { x.t += dt; }); w.fx = w.fx.filter(x => x.t < .8);
  w.shake = (w.shake || 0) * Math.exp(-dt * 9); w.kick = (w.kick || 0) * Math.exp(-dt * 8); w.effects.forEach(e => e.update(dt)); w.effects = w.effects.filter(e => !e.dead);
}
/* desenho do mundo com câmera livre (cx, cy = centro em coordenadas do mapa; s = zoom) */
function drawWorld(o, cam) {
  const sc = o.sc, m = sc.map, dw = m.def.w, dh = m.def.h, w = sc.world, s = Math.max(cam.s * 1.3, H / dh, W / dw), vw = W / s, vh = H / s;
  const sh = w.shake || 0, ox = sh > .3 ? (Math.random() - .5) * 2 * sh : 0, oy = sh > .3 ? (Math.random() - .5) * 2 * sh : 0;
  const cx = Math.floor(clamp(cam.x - vw / 2 + ox, 0, Math.max(0, dw - vw))), cy = Math.floor(clamp(cam.y - vh / 2 + oy, 0, Math.max(0, dh - vh)));
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.imageSmoothingEnabled = false; sctx.fillStyle = '#000'; sctx.fillRect(0, 0, W, H);
  sctx.drawImage(m.art, cx, cy, vw, vh, 0, 0, W, H);
  if (window.SLMapFX) SLMapFX.back(sctx, W, H, m.mapId, cx * s);
  sctx.save(); sctx.scale(s, s); sctx.translate(-cx, -cy); sctx.imageSmoothingEnabled = false;
  for (const f of sc.fighters) { sctx.save(); if (f.hue) sctx.filter = 'hue-rotate(155deg) saturate(1.25)'; f.draw(sctx, f.def.img); sctx.restore(); }
  for (const p of w.projectiles) { sctx.save(); if (p.owner && p.owner.hue) sctx.filter = 'hue-rotate(155deg) saturate(1.25)'; p.draw(sctx, p.owner.def.img); sctx.restore(); }
  for (const e of w.effects) e.draw(sctx, e.def.img);
  sctx.textAlign = 'center'; sctx.font = '12px Upheaval'; sctx.lineJoin = 'round';
  for (const x of w.fx) { if (isNaN(+x.txt)) continue; const k = x.t / .8, pop = 1 + .5 * Math.max(0, 1 - x.t * 6); sctx.save(); sctx.globalAlpha = 1 - k * k; sctx.translate(x.x, x.y - x.t * 34); sctx.scale(pop, pop); sctx.lineWidth = 3.4; sctx.strokeStyle = '#3a0a00'; sctx.fillStyle = '#ffe14d'; const t = '-' + x.txt + ' HP'; sctx.strokeText(t, 0, 0); sctx.fillText(t, 0, 0); sctx.restore(); }
  sctx.restore();
  if (window.SLMapFX) SLMapFX.front(sctx, W, H, m.mapId);
  if (window.SLWind) SLWind.draw(sctx, W, H);
  return { cx, cy, s };
}
const follow = (o, tx, ty, ts, k) => { if (!o.cinit) { o.camX = tx; o.camY = ty; o.camS = ts; o.cinit = true; } o.camX = lerp(o.camX, tx, k); o.camY = lerp(o.camY, ty, k); o.camS = lerp(o.camS, ts, k * .8); return { x: o.camX, y: o.camY, s: o.camS }; };

/* ───────── roteiro dos atos ───────── */
// Ato A (0–9s) xmas: abertura em zoom + TREINE SEUS GOLPES
const heroPunches = []; for (let i = 0; i < 9; i++) heroPunches.push([3.6 + i * .3, 'attack']);
const ACTS = [
  { id: 'A', from: 0, to: 9.2, map: 'xmas', x: 700, dummyX: 540,
    start(o) { o.hero.face = -1; },
    spec: { hero: { h: [[3.0, 3.45, 'left']], t: heroPunches.concat([[7.3, 'attack'], [7.57, 'attack']]) } },
    cam(o, u) {
      const h = o.hero.body, tx = h.x + 50, ty = h.y - 52;
      if (u < 3.4) { const k = ease(clamp(u / 3.4, 0, 1)); return { x: lerp(672, tx, k), y: lerp(168, ty, k), s: lerp(15, 3.7, Math.pow(k, .8)) }; }
      return follow(o, tx, ty, 3.7, .08);
    } },
  // Ato B (9.2–14.2) voo
  { id: 'B', from: 9.2, to: 14.4, map: 'xmas', cont: 'A', x: 700,
    spec: { hero: { t: [[.2, 'fly'], [3.6, 'fly']], h: [[.35, 1.35, 'up'], [1.4, 2.7, 'right'], [1.4, 1.75, 'up'], [2.7, 3.5, 'left'], [3.1, 3.6, 'down']] } },
    cam(o, u) { const h = o.hero.body; return follow(o, h.x + (u > 1.4 ? 120 : 30), h.y - 80, u < 1 ? 3.0 : 2.5, .07); } },
  // Ato C (14.4–20) poderes de Ki
  { id: 'C', from: 14.4, to: 20.4, map: 'xmas', x: 860, dummyX: 1190,
    spec: { hero: { h: [[.2, 1.3, 'meditate']], t: [[1.55, 'power'], [2.45, 'power'], [3.55, 'big']] }, ki: (u, f) => (u > 1.4 ? 100 : 0) },
    start(o) { o.hero.energy = 12; },
    cam(o, u) { const h = o.hero.body, d = o.dummy ? o.dummy.body : h; const mx = (h.x + d.x) / 2; return follow(o, u < 1.4 ? h.x + 30 : mx, h.y - 55, u < 1.4 ? 3.8 : 2.6, .06); } },
  // Ato D (20.4–27) Big Bang
  { id: 'D', from: 20.4, to: 27.2, map: 'swamp', x: 520, dummyX: 930,
    spec: { hero: { t: [[.9, 'special']] }, ki: () => 100 },
    cam(o, u) { const h = o.hero.body; if (u < 3.0) return follow(o, h.x + 28, h.y - 52, u < .9 ? 3.3 : 5.4, .09); return follow(o, h.x + 190, h.y - 70, 2.3, .07); } },
  // Ato E (27.2–33.3) montagem ANDE / VOE / LUTE
  { id: 'E', from: 27.2, to: 33.4, map: 'xmas', x: 1000, rival: 1260, noDummy: true, shots: true,
    spec: { hero: {}, rival: {} },
    cam(o, u) { return null; } }
];

/* ───────── textos e transições ───────── */
function drawCaption(title, sub, u, len) {
  const a = Math.min(eo(u / .35), 1 - eo((u - (len - .4)) / .4)); if (a <= 0) return; const x = 90 + (1 - eo(u / .4)) * -80, y = H - 170;
  ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic';
  const g = ctx.createLinearGradient(0, y - 90, 0, y + 80); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); ctx.fillStyle = g; ctx.fillRect(0, y - 110, 1250, 220);
  ctx.fillStyle = '#ffb21a'; ctx.fillRect(x - 24, y - 62, 8, 120);
  ctx.translate(x + 30, y); ctx.transform(1, 0, -.18, 1, 0, 0); ctx.font = '78px Upheaval'; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#1a0838'; ctx.strokeText(title, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(title, 0, 0);
  ctx.font = '36px Upheaval'; ctx.lineWidth = 8; ctx.strokeText(sub, 0, 54); ctx.fillStyle = '#ffb21a'; ctx.fillText(sub, 0, 54); ctx.restore();
}
function drawWord(word, u, len, x, y, rot, size) {
  if (u < 0 || u > len) return; const a = Math.min(1, u / .08, (len - u) / .2), pop = 1 + .7 * Math.max(0, 1 - u / .16), sh = u < .3 ? (Math.random() - .5) * 14 * (1 - u / .3) : 0;
  ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.translate(x + sh, y + sh); ctx.rotate(rot); ctx.scale(pop, pop); ctx.font = (size || 260) + 'px Upheaval'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  ctx.lineWidth = 34; ctx.strokeStyle = '#2a0a00'; ctx.strokeText(word, 6, 12); ctx.lineWidth = 22; ctx.strokeStyle = '#ffffff'; ctx.strokeText(word, 0, 0);
  const g = ctx.createLinearGradient(0, -(size || 260) * .8, 0, 0); g.addColorStop(0, '#ffe23a'); g.addColorStop(.55, '#ff9a1a'); g.addColorStop(1, '#ff4a12'); ctx.fillStyle = g; ctx.fillText(word, 0, 0); ctx.restore();
}
const flash = (u0, dur, peak = 1) => { const u = T - u0; if (u < 0 || u > dur) return; const a = u < .06 ? u / .06 : 1 - (u - .06) / (dur - .06); ctx.fillStyle = `rgba(255,255,255,${clamp(a, 0, 1) * peak})`; ctx.fillRect(0, 0, W, H); };
let vig = null; function vignette() { if (!vig) { vig = ctx.createRadialGradient(W / 2, H / 2, H * .38, W / 2, H / 2, H * .95); vig.addColorStop(0, '#0000'); vig.addColorStop(1, '#000b'); } ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H); }
const logo = new Image(); logo.src = 'trailer/logo.jpg';
function drawLogoCard(u, total) {
  const k = clamp(u / total, 0, 1), s = lerp(1.0, 1.1, k), iw = 1536, ih = 1024, base = Math.max(W / iw, H / ih) * s, dw = iw * base, dh = ih * base;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(logo, (W - dw) / 2, (H - dh) / 2 - 10 * k, dw, dh); ctx.restore();
}
function drawTextCenter(txt, y, size, color, a, stroke) { ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); ctx.textAlign = 'center'; ctx.font = size + 'px Upheaval'; ctx.lineJoin = 'round'; ctx.lineWidth = size * .22; ctx.strokeStyle = stroke || '#1a0838'; ctx.strokeText(txt, W / 2, y); ctx.fillStyle = color; ctx.fillText(txt, W / 2, y); ctx.restore(); }

/* ───────── linha do tempo ───────── */
let actIdx = -1, act = null, o = null, simAcc = 0, shotIdx = -1;
const SHOTS = [   // montagem do ato E: [início, fim, palavra, preparar(o)]
  { a: 0, b: 2.0, word: 'ANDE', wx: 120, wy: 560, rot: -.06, prep(o) { tele(o.hero, 780); o.hero.face = 1; o.spec = { hero: { h: [[0, 2, 'right']] } }; o.cs = { y: -50, s: 3.3, dx: 120 }; } },
  { a: 2.0, b: 4.0, word: 'VOE', wx: 1040, wy: 560, rot: .05, prep(o) { tele(o.hero, 1420); o.hero.face = -1; o.spec = { hero: { t: [[.05, 'fly']], h: [[.15, 1.0, 'up'], [.5, 2, 'left']] } }; o.cs = { y: -70, s: 2.7, dx: -80 }; } },
  { a: 4.0, b: 6.2, word: 'LUTE', wx: 110, wy: 560, rot: -.05, prep(o) { tele(o.hero, 880); tele(o.rival, 1000); o.hero.face = 1; o.rival.face = -1; o.hero.energy = 100; o.rival.energy = 100;
      o.spec = { hero: { h: [[0, .5, 'right']], t: [[.35, 'attack'], [.62, 'attack'], [.9, 'attack'], [1.45, 'power'], [2.0, 'attack']] }, rival: { h: [[.55, .9, 'guard']], t: [[.1, 'attack'], [.4, 'attack'], [.95, 'attack'], [1.35, 'power'], [1.8, 'attack']] } }; o.cs = { y: -55, s: 3.2, dx: 0, mid: true }; } }
];
function tele(f, x) { const b = f.body, sc = o.sc; b.x = x; b.y = sc.mask.surfaceY(Math.floor(x), o.sc.map.mapId === 'xmas' ? 540 : 0); b.vx = b.vy = 0; b.flying = false; f.state = 'idle'; f.t = 0; f.spawn = { x, y: b.y }; }

function startAct(i) {
  act = ACTS[i]; actIdx = i;
  if (act.cont && o && o.act === act.cont) { o.act = act.id; o.sim = 0; return; }
  o = makeScene(act.map, act.x, { dummyX: act.dummyX, noDummy: act.noDummy, rival: act.rival }); o.act = act.id; if (act.start) act.start(o);
}
function stepFrame(frame) {
  T = frame / FPS; if (RENDER) FAKE = T * 1000;
  const i = ACTS.findIndex(a => T >= a.from && T < a.to);
  if (i >= 0 && i !== actIdx) startAct(i);
  if (i < 0) return;
  const u = T - act.from;
  if (act.shots) {   // montagem: troca de plano a cada trecho
    const si = SHOTS.findIndex(s => u >= s.a && u < s.b); if (si >= 0 && si !== shotIdx) { shotIdx = si; o.sim = 0; o.cinit = false; SHOTS[si].prep(o); }
    o.shot = SHOTS[si]; for (let k = 0; k < 2; k++) stepScene(o, o.spec || {});
  } else { for (let k = 0; k < 2; k++) { if (!o.paused) stepScene(o, act.spec); } }
}
function composeFrame() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const u = T - (act ? act.from : 0);
  if (T < 33.3 && act) {
    let cam;
    if (act.shots && o.shot) { const s = o.shot, f = o.hero.body, tgt = s.cs && s.cs.mid ? (f.x + o.rival.body.x) / 2 : f.x + (s.cs ? s.cs.dx : 0); cam = follow(o, tgt, f.y + (s.cs ? s.cs.y : -50), s.cs ? s.cs.s : 3, .12); }
    else cam = act.cam(o, o.sim);
    drawWorld(o, cam); ctx.drawImage(sceneCv, 0, 0);
    vignette();
    // legendas
    if (act.id === 'A') drawCaption('TREINE SEUS GOLPES', 'COMBOS  •  KI  •  DANO NA CARA', u - 3.4, 5.2);
    if (act.id === 'B') drawCaption('VOE PELO CÉU', 'SEGURE PARA SUBIR  •  VOE ENTRE AS PLATAFORMAS', u - .2, 4.6);
    if (act.id === 'C') drawCaption('PODERES DE KI', 'CARREGUE  •  ESFERAS  •  ONDAS DE ENERGIA', u - 1.0, 4.8);
    if (act.id === 'D') { drawCaption('HABILIDADE ÚNICA', 'BIG BANG  •  O FEIXE LENDÁRIO', u - .5, 5.6); }
    if (act.id === 'E' && o.shot) { const s = o.shot, su = u - s.a; drawWord(s.word, su - .05, s.b - s.a - .1, s.wx, s.wy, s.rot, 300); }
  }
  // intro: fade-in
  if (T < 1.2) { ctx.fillStyle = `rgba(0,0,0,${1 - T / 1.2})`; ctx.fillRect(0, 0, W, H); }
  // flashes de transição
  flash(14.25, .5, .9); flash(20.3, .6, 1); flash(22.1, 1.0, .85); flash(27.1, .55, 1); flash(33.0, .9, 1);
  // cartões finais
  if (T >= 33.2) {
    const u2 = T - 33.2, total = 9.0; drawLogoCard(u2, total);
    const dim = clamp((T - 37.2) / .8, 0, .62); if (dim) { ctx.fillStyle = `rgba(8,2,26,${dim})`; ctx.fillRect(0, 0, W, H); }
    const a1 = eo((T - 35.0) / .6) * (1 - eo((T - 37.2) / .5));
    drawTextCenter('JOGO 2D DE AÇÃO ANIME', 955, 54, '#fff', a1); drawTextCenter('DISPONÍVEL PARA ANDROID E PC', 1020, 38, '#ffb21a', a1);
    const a2 = eo((T - 37.5) / .6);
    if (a2 > 0) {
      drawTextCenter('ENTRE NO NOSSO DISCORD', 520, 74, '#fff', a2);
      ctx.save(); ctx.globalAlpha = a2; const bw = 1160, bh = 150, bx = (W - bw) / 2, by = 570; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5865f2'; ctx.lineWidth = 12; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 75); ctx.fill(); ctx.stroke();
      ctx.font = '88px Upheaval'; ctx.textAlign = 'center'; ctx.fillStyle = '#5865f2'; ctx.fillText('discord.gg/4a8dzS3BWu', W / 2, by + 104); ctx.restore();
      drawTextCenter('LINK NA DESCRIÇÃO', 800, 40, '#d9c8ff', a2);
    }
  }
  // fade final
  if (T > DUR - 1.2) { ctx.fillStyle = `rgba(0,0,0,${clamp((T - (DUR - 1.2)) / 1.2, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}

/* ───────── API ───────── */
window.TR = { W, H, FPS, DUR, events, RENDER, frames: Math.round(DUR * FPS),
  async init() { await document.fonts.load('40px Upheaval'); await document.fonts.ready; loader = new SLg.MapLoader(); for (const id of ['xmas', 'swamp']) maps[id] = await loader.load(id); if (!logo.complete) await new Promise(r => { logo.onload = r; }); if (window.SLWind) { /* aquece */ } return true; },
  frame(i) { stepFrame(i); composeFrame(); },
  jpeg(q) { return cv.toDataURL('image/jpeg', q || .93); },
  info() { return o ? { act: o.act, hero: [o.hero.body.x | 0, o.hero.body.y | 0, o.hero.state, o.hero.energy | 0], dummy: o.dummy ? [o.dummy.body.x | 0, o.dummy.hp | 0] : null } : null }
};
/* modo ao vivo */
if (!RENDER) {
  const go = document.getElementById('go'); go.addEventListener('click', async () => {
    go.textContent = 'Carregando…'; await TR.init(); go.remove();
    const au = new Audio('assets/audio/M_sica_das_partidas___Saiyan_Legends.mp3'); au.currentTime = 0; try { await au.play(); } catch (_) {}
    const t0 = performance.now(); let f = -1, last = performance.now();
    const loop = () => { const target = Math.min(TR.frames - 1, Math.floor((performance.now() - t0) / 1000 * FPS)); while (f < target) { f++; TR.frame(f); } if (f < TR.frames - 1) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
} else document.getElementById('go').remove();
})();
