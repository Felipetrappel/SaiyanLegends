/* LOBBY (hub) — cenário da cidade (assets/ui/lobby-city.png) com o seu personagem andando na rua.
 * Controles: setas / A D, ou toque/clique no cenário para andar até o ponto. Botão "Trocar personagem" abre a seleção. */
(() => {
'use strict';
const M = SaiyanMenu, S = M.screens, P = SL.Profile, C = SL.Characters, svc = SaiyanGame.service;
const el = (t, c = '', p = {}) => Object.assign(document.createElement(t), { className: c, ...p });
const bg = new Image(); bg.src = (() => { try { return localStorage.getItem('sl_lobby') === 'night' ? 'assets/ui/lobby-night.png' : 'assets/ui/lobby-day.png'; } catch (e) { return 'assets/ui/lobby-day.png'; } })(); const pimg = new Image(); pimg.src = 'assets/ui/portal.png'; const ximg = new Image(); ximg.src = 'assets/ui/portal-xmas.png';
const frameOf = (def, anim, t) => { const a = (def.anims && def.anims[anim]) || def.anims.idle; return def.frames[a.f[Math.floor(t * (a.fps || 8)) % a.f.length]]; };

/* ── cenário noturno de Natal: linha do chão + animações (neve, estrelas, aurora, lampiões, árvore, cristais, lua, estrela cadente e o trenó do Papai Noel) ── */
const ZOOM = 1.55;   // aproximação do cenário no lobby
const GY = .62;   // altura média do chão (fração da imagem)
/* ── temas do lobby: imagem, linha do chão (GT), superfícies da física (SEGS) e posições dos portais (em pixels da imagem) ── */
const THEMES = {
  night: { id: 'night', src: 'assets/ui/lobby-night.png', w: 1898, h: 829, y0: 516, GT: [[0,485],[228,485],[242,502],[338,502],[410,502],[440,505],[560,512],[1050,516],[1165,632],[1175,640],[1898,640]], SEGS: [[338,502,408,502],[0,485,228,485],[228,485,242,502],[242,502,338,502],[408,502,440,505],[440,505,560,512],[560,512,1050,516],[1050,516,1165,632],[1165,632,1175,640],[1175,640,1862,640],   // chão, escada e caverna
  [1110,522,1480,522],[1480,522,1486,490],[1486,490,1875,490],                                                                                                                 // teto da caverna (por cima)
  [905,266,1003,266],[1080,313,1163,313],[678,397,795,397],[1000,399,1055,399],[812,432,870,432],                                                                              // plataformas flutuantes
  [346,812,400,812]], pit: [343, 403], wall: 1850, resp: [430, 502], pi: [1245, 1445], psz: .14 },
  day: { id: 'day', src: 'assets/ui/lobby-day.png', w: 1916, h: 821, y0: 510, GT: [[0,487],[375,487],[415,497],[1085,512],[1180,630],[1190,645],[1916,645]], SEGS: [[375,492,415,497],[0,487,375,487],[415,497,430,505],[430,505,1085,510],[1085,512,1180,630],[1180,630,1190,645],[1190,645,1880,645],[1130,512,1300,512],[1300,497,1400,497],[1405,512,1465,512],[1465,490,1500,490],[1500,487,1900,487],[875,279,1040,279],[1080,325,1195,325],[605,387,790,387],[1010,405,1085,405],[805,428,875,428],[385,800,405,800]], pit: [382, 410], wall: 1868, resp: [445, 497], pi: [1300, 1500], psz: .13 }
};
let TH = THEMES[(() => { try { return localStorage.getItem('sl_lobby'); } catch (e) { return null; } })() === 'night' ? 'night' : 'day'];
const gfrac = (wx, bg) => { const bw = TH.w, bh = TH.h, GT = TH.GT; let ix = Math.max(0, Math.min(bw, wx));
  for (let k = 1; k < GT.length; k++) if (ix <= GT[k][0]) { const a = GT[k - 1], b = GT[k], u = (ix - a[0]) / Math.max(1, b[0] - a[0]); return (a[1] + (b[1] - a[1]) * u) / bh; } return GT[GT.length - 1][1] / bh; };
const segY = (q, x) => (x < q[0] || x > q[2]) ? null : q[1] + (q[3] - q[1]) * (x - q[0]) / Math.max(1, q[2] - q[0]);
const surfAt = (x, feet, tol) => { let best = null; for (const q of TH.SEGS) { const y = segY(q, x); if (y != null && y >= feet - tol && (best == null || y < best)) best = y; } return best; };

/* ── cenário noturno de Natal: neve, estrelas, aurora, lampiões, árvore, cristais, lua, estrela cadente e trenó ── */
const FX_STARS = [[570,62],[992,62],[1054,130],[855,88],[523,125],[1274,66],[95,185],[740,290],[635,240],[847,205],[1295,190],[1610,265],[1860,260],[700,40],[1180,30],[420,30],[250,70],[1560,30],[1750,110],[900,160],[1130,100],[380,200],[1400,300]];
const FX_LAMPS = [[135,415,1],[265,470,.7],[568,452,1],[1198,452,1],[1765,445,1],[155,185,1.3],[305,135,1.3],[1805,190,1.3],[1555,462,.7],[118,462,.6]];
const FX_CRYS = [[310,610],[445,610],[1385,628],[1785,632],[1180,560],[1650,575]];
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function lobbyFX(ctx, g, t, bg, phase) {
  const bw = bg.width, S = g.s, W = g.W, H = g.H;
  const each = fn => { for (let i = 0; i < PANELS; i++) { const px = (i * bw - g.cx) * S; if (px > W + 60 || px + bw * S < -60) continue; fn((ix, iy) => [px + (i % 2 ? bw - ix : ix) * S, g.oy + iy * S]); } };
  ctx.save();
  if (phase === 'back') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, g.oy + g.dh * .42); ctx.clip();      // aurora boreal ondulando no céu
    for (let k = 0; k < 3; k++) { const gr = ctx.createLinearGradient(0, 0, 0, g.oy + g.dh * .4); const a = .07 + .05 * Math.sin(t * .6 + k * 2); gr.addColorStop(0, `rgba(${k ? '120,80,255' : '170,90,255'},0)`); gr.addColorStop(.5, `rgba(${k == 2 ? '90,200,255' : '150,90,255'},${a})`); gr.addColorStop(1, 'rgba(120,80,255,0)'); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, g.oy + g.dh * (.18 + k * .04) + Math.sin(x / (210 + k * 70) + t * (.35 + k * .1) + k) * g.dh * .05); ctx.lineTo(W, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    each(P => {
      FX_STARS.forEach(([x, y], i) => { const [sx, sy] = P(x, y), a = Math.max(0, Math.sin(t * (1.4 + rnd(i) * 2) + i * 5)), z = Math.max(2, S * 3.5) * (.5 + a); ctx.fillStyle = `rgba(255,255,255,${.25 + a * .7})`; ctx.fillRect(sx - z / 2, sy - 1, z, 2); ctx.fillRect(sx - 1, sy - z / 2, 2, z); });
      const [mx, my] = P(1477, 115), pu = .5 + .5 * Math.sin(t * .9); const mg = ctx.createRadialGradient(mx, my, S * 70, mx, my, S * (190 + pu * 25)); mg.addColorStop(0, `rgba(200,215,255,${.2 + .1 * pu})`); mg.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - S * 230, my - S * 230, S * 460, S * 460);
      FX_LAMPS.forEach(([x, y, r], i) => { const [lx, ly] = P(x, y), f = .75 + .25 * Math.sin(t * 6.5 + i * 3) * Math.sin(t * 2.3 + i), R = S * 62 * r; const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, R); lg.addColorStop(0, `rgba(255,190,80,${.55 * f})`); lg.addColorStop(.4, `rgba(255,150,40,${.2 * f})`); lg.addColorStop(1, 'rgba(255,140,30,0)'); ctx.fillStyle = lg; ctx.fillRect(lx - R, ly - R, R * 2, R * 2); });
      const [tx2, ty2] = P(1707, 358), sp = .6 + .4 * Math.sin(t * 4); const tg = ctx.createRadialGradient(tx2, ty2, 0, tx2, ty2, S * 50); tg.addColorStop(0, `rgba(255,230,120,${.7 * sp})`); tg.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = tg; ctx.fillRect(tx2 - S * 50, ty2 - S * 50, S * 100, S * 100);
      for (let k = 0; k < 14; k++) { const yy = 372 + (k % 7) * 15 + rnd(k) * 6, xx = 1707 + (rnd(k + 9) - .5) * (14 + (yy - 372) * .75), [lx, ly] = P(xx, yy), a = Math.max(0, Math.sin(t * 3 + k * 1.9)); ctx.fillStyle = ['rgba(255,80,80,', 'rgba(255,220,90,', 'rgba(120,200,255,', 'rgba(255,255,255,'][k & 3] + (.2 + .8 * a) + ')'; ctx.fillRect(lx - S * 2, ly - S * 2, S * 4, S * 4); }
      FX_CRYS.forEach(([x, y], i) => { const [cx2, cy2] = P(x, y), a = .5 + .5 * Math.sin(t * 1.8 + i * 1.7), R = S * 55; const cg = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, R); cg.addColorStop(0, `rgba(90,200,255,${.25 + .35 * a})`); cg.addColorStop(1, 'rgba(90,200,255,0)'); ctx.fillStyle = cg; ctx.fillRect(cx2 - R, cy2 - R, R * 2, R * 2); });
    });
    // estrela cadente a cada ~9 s
    const sc = t % 9; if (sc < .9) { const u = sc / .9, x0 = W * (.2 + .5 * rnd(Math.floor(t / 9))), x1 = x0 + W * .22 * u, y1 = g.oy + g.dh * (.05 + .13 * u + .1 * rnd(Math.floor(t / 9) + 4)); ctx.strokeStyle = `rgba(255,255,255,${Math.sin(u * Math.PI)})`; ctx.lineWidth = Math.max(2, S * 2); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - W * .07, y1 - g.dh * .035); ctx.stroke(); }
    // trenó do Papai Noel cruzando o céu a cada ~26 s
    const tt = (t + 8) % 26; if (tt < 9) { const u = tt / 9, x = -W * .1 + (W * 1.25) * u, y = g.oy + g.dh * (.13 + .03 * Math.sin(u * 6)), z = Math.max(3, S * 2.6); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#150a2c';
      const px = (dx, dy, w, h) => ctx.fillRect(Math.round(x + dx * z), Math.round(y + dy * z), w * z, h * z);
      px(0, 0, 14, 5); px(-2, -4, 3, 4); px(0, 5, 18, 1); px(13, -2, 3, 2);                       // trenó
      for (let k = 0; k < 3; k++) { const rx = 24 + k * 14, bob = Math.sin(t * 9 + k) * .8; ctx.fillStyle = '#150a2c'; ctx.fillRect(Math.round(x + rx * z), Math.round(y + (-1 + bob) * z), 8 * z, 4 * z); ctx.fillRect(Math.round(x + (rx + 7) * z), Math.round(y + (-3 + bob) * z), 3 * z, 3 * z); ctx.fillRect(Math.round(x + (rx + 1) * z), Math.round(y + (3 + bob) * z), z, 3 * z); ctx.fillRect(Math.round(x + (rx + 6) * z), Math.round(y + (3 + bob) * z), z, 3 * z); }
      ctx.fillStyle = '#ff3030'; ctx.fillRect(Math.round(x + 66 * z), Math.round(y - 2 * z), z * 2, z * 2); ctx.fillStyle = '#150a2c'; ctx.fillRect(Math.round(x + 16 * z), Math.round(y + 2 * z), 8 * z, z);
      ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 14; k++) { const a = 1 - k / 14; ctx.fillStyle = `rgba(255,${200 + k * 3},120,${a * .8})`; ctx.fillRect(Math.round(x - (4 + k * 6) * z + Math.sin(t * 8 + k) * z), Math.round(y + (3 + Math.sin(k + t * 5) * 3) * z), z * 2, z * 2); } }
  } else {   // neve caindo na frente (3 camadas com paralaxe)
    ctx.fillStyle = '#fff';
    for (let L = 0; L < 3; L++) { const n = 55 + L * 15, sz = Math.max(2, H / 420 * (1 + L * .8)), spd = 30 + L * 38; for (let i = 0; i < n; i++) { const r1 = rnd(i + L * 100), r2 = rnd(i * 3 + L * 50), x = ((r1 * W * 1.4 - g.cx * S * (.1 + L * .12) + Math.sin(t * .8 + i) * 14 * (L + 1) - t * (6 + L * 8)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2, y = (r2 * H + t * spd) % H; ctx.globalAlpha = .45 + .15 * L; ctx.fillRect(Math.round(x), Math.round(y), sz, sz); } }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ── lobby de dia: nuvens, pássaros, brilho no lago, fumaça da casa, cachoeiras, pétalas da cerejeira e raios de sol ── */
function dayFX(ctx, g, t, bg, phase) {
  const S = g.s, W = g.W, bw = TH.w, P = (ix, iy) => [(ix - g.cx) * S, g.oy + iy * S];
  ctx.save();
  if (phase === 'back') {
    for (let i = 0; i < 7; i++) {       // nuvens de pixel à deriva
      const sp = 6 + i * 2.2, x = ((i * 337 + t * sp) % (bw + 500)) - 250, y = 40 + (i * 53) % 190, w = 70 + (i % 3) * 38, [cx, cy] = P(x, y), u = S * 4;
      ctx.fillStyle = 'rgba(255,255,255,' + (.34 + (i % 3) * .06) + ')';
      for (const [dx, dy, ww, hh] of [[0, 0, w, 8], [8, -8, w * .6, 8], [w * .2, -16, w * .38, 8], [14, 8, w * .8, 6]]) ctx.fillRect(Math.round(cx + dx * u / 4), Math.round(cy + dy * u / 4), Math.round(ww * u / 4), Math.round(hh * u / 4));
    }
    for (let k = 0; k < 3; k++) {       // pássaros
      const ph = (t * (.035 + k * .01) + k * .33) % 1, [bx, by] = P(-60 + ph * (bw + 120), 120 + k * 55 + Math.sin(ph * 14 + k) * 14), fl = Math.sin(t * 9 + k * 2) > 0 ? 1 : -1, z = Math.max(2, S * 3);
      for (let b = 0; b < 3; b++) { const ox = b * z * 9, oy = (b & 1) * z * 4; ctx.fillStyle = '#1b2748'; ctx.fillRect(bx + ox - z * 3, by + oy + fl * z, z * 3, z); ctx.fillRect(bx + ox, by + oy, z, z); ctx.fillRect(bx + ox + z, by + oy + fl * z, z * 3, z); }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 26; k++) {      // brilhos na água do lago
      const a = Math.max(0, Math.sin(t * (1.2 + (k % 5) * .4) + k * 3.1)), [gx, gy] = P(480 + (k * 137) % 880, 442 + (k * 29) % 34), z = Math.max(2, S * 2.5) * (.6 + a);
      ctx.fillStyle = 'rgba(255,255,255,' + (.15 + .7 * a) + ')'; ctx.fillRect(gx - z, gy, z * 2, Math.max(1, z * .4));
    }
    for (const [wx, wy, wh] of [[185, 272, 70], [1718, 345, 85], [1898, 300, 95]]) {   // cachoeiras
      for (let k = 0; k < 7; k++) { const ph = (t * .9 + k / 7) % 1, [fx, fy] = P(wx + (k % 3) * 4 - 4, wy + ph * wh); ctx.fillStyle = 'rgba(255,255,255,' + (.55 * Math.sin(ph * Math.PI)) + ')'; ctx.fillRect(fx, fy, Math.max(2, S * 2), Math.max(4, S * 12)); }
    }
    const [mx, my] = P(1220, 100), pu = .5 + .5 * Math.sin(t * 1.2), mg = ctx.createRadialGradient(mx, my, S * 40, mx, my, S * (110 + pu * 20)); mg.addColorStop(0, 'rgba(190,170,255,' + (.18 + .12 * pu) + ')'); mg.addColorStop(1, 'rgba(190,170,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - S * 140, my - S * 140, S * 280, S * 280);
    for (let k = 0; k < 5; k++) { const [lx, ly] = P(1485 + k * 38, 238 + (k & 1) * 4), a = Math.max(0, Math.sin(t * 3 + k * 1.3)); ctx.fillStyle = 'rgba(255,230,120,' + (.2 + .8 * a) + ')'; ctx.fillRect(lx, ly, Math.max(2, S * 3), Math.max(2, S * 3)); }   // luzes da nave
    ctx.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 6; k++) { const ph = (t * .25 + k / 6) % 1, [sx, sy] = P(790 + Math.sin(ph * 6 + k) * 12 + ph * 30, 415 - ph * 70), r = S * (5 + ph * 12); ctx.fillStyle = 'rgba(235,235,240,' + (.5 * (1 - ph)) + ')'; ctx.fillRect(sx - r / 2, sy - r / 2, r, r); }   // fumaça da chaminé
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {       // raios de sol suaves
      const [rx] = P(300 + k * 520 + Math.sin(t * .3 + k) * 40, 0), gr = ctx.createLinearGradient(rx, 0, rx + S * 280, g.oy + g.dh * .8); gr.addColorStop(0, 'rgba(255,245,200,' + (.1 + .05 * Math.sin(t * .8 + k * 2)) + ')'); gr.addColorStop(1, 'rgba(255,245,200,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + S * 90, 0); ctx.lineTo(rx + S * 420, g.oy + g.dh * .8); ctx.lineTo(rx + S * 250, g.oy + g.dh * .8); ctx.closePath(); ctx.fill();
    }
  } else {   // pétalas da cerejeira e folhas caindo na frente
    const [tx0] = P(290, 0);
    for (let k = 0; k < 26; k++) { const ph = (t * (.12 + (k % 4) * .03) + k / 26) % 1, x = tx0 + Math.sin(k * 7.3) * S * 70 + ph * S * 160 + Math.sin(t * 2 + k) * S * 8, y = g.oy + (350 + ph * 190) * S, z = Math.max(2, S * 3.2); ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.fillStyle = k % 3 ? '#ffb7d5' : '#ff8fbd'; ctx.fillRect(Math.round(x), Math.round(y), z, z * .7); }
    for (let k = 0; k < 10; k++) { const ph = (t * (.06 + (k % 3) * .02) + k / 10) % 1, [lx] = P(1730 + Math.sin(k * 5.1) * 120, 0), x = lx + ph * S * 140, y = g.oy + (330 + ph * 220) * S, z = Math.max(2, S * 3); ctx.globalAlpha = Math.sin(ph * Math.PI) * .9; ctx.fillStyle = k % 2 ? '#7fd34a' : '#4eab2f'; ctx.fillRect(Math.round(x), Math.round(y), z, z * .7); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
const idleH = d => { try { return Math.max(...d.anims.idle.f.map(i => d.frames[i].h)); } catch (e) { return 60; } };
const PANELS = 1;          // mundo = 3 painéis lado a lado: cenário · cenário espelhado · cenário (as emendas ficam contínuas)
let pos = null;            // posição X do personagem no mundo (px da imagem), mantida ao reabrir

S.register('hub', { title: 'Lobby', sticky: true, noFocus: true, build(p) {
  p.classList.add('shopwrap', 'lobbywrap');
  const cv = el('canvas', 'lb-cv'), back = el('button', 'lb-btn lb-back', { type: 'button', textContent: '✕', title: 'Sair do lobby' });
  const cnt = el('div', 'lb-cnt'), chat = el('div', 'lb-chat'), log = el('div', 'lb-log'), crow = el('div', 'lb-crow');
  const inp = el('input', 'lb-in', { type: 'text', maxLength: 120, placeholder: 'Digite para falar..', autocomplete: 'off', enterKeyHint: 'send' }), go = el('button', 'lb-send', { type: 'button', textContent: '➤' }), err = el('div', 'lb-err');
  crow.append(inp, go); chat.append(log, crow, err);
  const tg = el('button', 'mc-tg lb-tg', { type: 'button', title: 'Mostrar/ocultar chat', 'aria-label': 'Mostrar ou ocultar o chat', textContent: '💬' }); let chHid = false; try { chHid = localStorage.getItem('sl_matchchat_hidden') === '1'; } catch (e) {}
  const applyCh = () => { chat.classList.toggle('off', chHid); tg.classList.toggle('off', chHid); }; applyCh();
  tg.addEventListener('click', e => { e.currentTarget.blur(); chHid = !chHid; try { localStorage.setItem('sl_matchchat_hidden', chHid ? '1' : '0'); } catch (x) {} applyCh(); if (chHid) inp.blur(); });
  const clanB = el('button', 'lb-btn lb-clan', { type: 'button', title: 'Clã', ariaLabel: 'Clã' }); clanB.append(el('img', 'lb-clan-img', { src: 'assets/ui/clan.png', alt: '', draggable: false })); clanB.addEventListener('click', () => S.open('clan', clanB));
  const themeB = el('button', 'lb-btn lb-theme', { type: 'button', title: 'Trocar cenário', ariaLabel: 'Trocar cenário' }); themeB.textContent = TH.id === 'day' ? '☀' : '☾';
  themeB.addEventListener('click', () => { const n = TH.id === 'day' ? 'night' : 'day'; TH = THEMES[n]; try { localStorage.setItem('sl_lobby', n); } catch (e) { } bg.src = TH.src; themeB.textContent = n === 'day' ? '☀' : '☾'; pos = TH.w / 2; if (typeof tx !== 'undefined') tx = pos; py = camPy = TH.y0; vy = 0; onG = true; respT = 0; prevX = pos; });
  p.append(cv, back, clanB, themeB, cnt, chat, tg); back.addEventListener('click', () => S.close());
  /* HUD novo (joystick + 6 botões em losango) — mesmo layout do jogo; no lobby não há dano: os botões só dão o efeito visual */
  const fs = Object.create(SL.GameScene.prototype); fs.pad = {}; fs.pend = {}; fs.editing = false;
  const hud = el('div', 'ctl'), mv = el('div', 'move jm'), acts = el('div', 'acts'); mv.append(fs.makeJoystick());
  const dmb = c => { const b = el('button', 'cbtn ' + c + ' dm', { type: 'button', tabIndex: -1 }); b.innerHTML = `<img class="dmi" src="assets/ui/hud/${c}.png" alt="" draggable="false"><i class="cd"></i><i class="fx"></i>`; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (c === 'bt') jumpReq = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, () => b.classList.remove('on'))); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  acts.append(...['md', 'sp', 'power', 'bt', 'pk', 'atk'].map(dmb)); hud.append(mv, acts); p.append(hud); fs.initCustomize(hud, p); let camPy = TH.y0, jumpReq = false, vy = 0, py = TH.y0, onG = true, respT = 0, inPortal = false; const PORTALS = [{ img: pimg, k: 0, label: 'BATALHA', map: null, fx: true, sz: 0, v: [0, .555, .17, .245], glow: '#b46cff', sw: '196,140,255', sp: '#ecd6ff', lc: '#ffe27a' }, { img: ximg, k: 1, label: 'NATAL', map: 'xmas', fx: true, sz: 0, v: [-.04, .56, .2, .23], glow: '#3fc8ff', sw: '140,225,255', sp: '#d8f6ff', lc: '#9be4ff' }], PX = P => TH.pi[P.k];
  const WW = () => (bg.width || TH.w) * PANELS; if (pos == null) pos = TH.w / 2; let tx = pos, face = 1, moving = false, raf = 0, last = performance.now(), t = 0; const keys = new Set();
  /* ── outros jogadores (online) ── */
  const others = new Map(), bubbles = new Map();       // id → {name, character, x, tx, f, mv}  ·  nome → {text, until}
  let joined = false, lastSent = 0, sy = -1, prevX = 0, sx = -1, sf = 0, smv = 0, onlineN = 0;
  const myInfo = () => ({ x: Math.round(pos), y: Math.round(py), f: face, name: (SL.Auth && SL.Auth.user && SL.Auth.user.name) || SaiyanGame.rooms.me.name || 'Jogador', character: P.picked ? P.selected : Object.keys(C.all)[0] });
  const label = () => { cnt.innerHTML = '<svg viewBox="0 0 24 24" class="lb-crown"><path d="M3 18h18l1-11-5 4-5-8-5 8-5-4z" fill="#ffd45a" stroke="#7a4a00" stroke-width="1.2" stroke-linejoin="round"/></svg>'; cnt.append('Lobby · ' + (svc.mode === 'online' ? others.size + 1 : 1) + ' online'); };
  const join = () => { if (joined || svc.mode !== 'online') { label(); return; } joined = true; svc.hubJoin(myInfo()).then(list => { if (!list) { joined = false; return; } others.clear(); list.forEach(q => others.set(q.id, { ...q, tx: q.x, ty: q.y })); label(); }).catch(() => { joined = false; }); };
  const onHub = e => {
    if (e.t === 'join') others.set(e.p.id, { ...e.p, tx: e.p.x, y: e.p.y, ty: e.p.y }); else if (e.t === 'leave') others.delete(e.pid);
    else if (e.t === 'move') { const q = others.get(e.pid); if (q) { q.tx = e.x; q.f = e.f; q.mv = e.mv; if (e.y != null) q.ty = e.y; } }
    label();
  };
  const onStatus = () => { if (svc.mode !== 'online') { joined = false; others.clear(); } join(); label(); };
  const drawLog = () => { log.replaceChildren(...(SL.Social ? SL.Social.log : []).slice(-6).map(m => { const r = el('div', 'lb-msg'); const cc = window.SLTags && SLTags.clanChip(m.clan); if (cc) r.append(cc); const tc = window.SLTags && SLTags.chip(m.tag); if (tc) r.append(tc); const vch = window.SLTags && SLTags.vipChip(m.vip); if (vch) r.append(vch); r.append(SLTags.vipName(el('b', '', { textContent: (m.name || '?') + ': ' }), m.vip), document.createTextNode(m.text)); return r; })); log.scrollTop = log.scrollHeight; };
  const onChat = m => { drawLog(); if (m && m.name) bubbles.set(m.name, { text: String(m.text).slice(0, 60), until: performance.now() + 5000 }); };
  const send = async () => { const t = inp.value.replace(/\s+/g, ' ').trim(); if (!t) return; err.textContent = ''; try { await SL.Social.send(t); inp.value = ''; } catch (e) { err.textContent = e.message || 'Não foi possível enviar.'; } };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); send(); } else if (e.key === 'Escape') inp.blur(); }); inp.addEventListener('keyup', e => e.stopPropagation());
  go.addEventListener('click', send);
  svc.on('hub', onHub); svc.on('status', onStatus); svc.on('chat', onChat); drawLog(); label(); join();
  const fit = () => { const r = p.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d)); };
  const ro = new ResizeObserver(fit); ro.observe(p); fit();
  const geo = () => { const W = cv.width, H = cv.height, s = Math.max(H / bg.height * ZOOM, W / (bg.width * PANELS)), dh = bg.height * s, vw = W / s, cx = Math.min(Math.max(pos - vw / 2, 0), Math.max(0, WW() - vw)); return { W, H, s, dh, vw, cx, oy: Math.min(0, Math.max(H - dh, H * .5 - camPy * s)) }; };   // câmera segue o personagem também na vertical
  const pdim = (P, g) => { const ph = g.dh * TH.psz, iw = P.img.width || 816, ih = P.img.height || 974; return { ph, pw: ph * iw / ih }; };
  const onPortal = e => { const r = cv.getBoundingClientRect(), g = geo(), cx = (e.clientX - r.left) / r.width * g.W, cy = (e.clientY - r.top) / r.height * g.H; return PORTALS.find(P => { const { ph, pw } = pdim(P, g), sx = (PX(P) - g.cx) * g.s, gy = g.oy + g.dh * (gfrac(PX(P), bg) + .004); return Math.abs(cx - sx) < pw * .45 && cy > gy - ph - 6 && cy < gy + 6; }); };
  const pt = e => { const P = onPortal(e); if (P) { if (!inPortal) { inPortal = true; err.textContent = 'Entrando na batalha...'; SLQuickBattle.go(P.map).then(() => { err.textContent = ''; }, e => { err.textContent = e.message || 'Não foi possível entrar na batalha.'; }).finally(() => { inPortal = false; }); } return; } };   // tocar no cenário NÃO move o personagem: só setas/WASD/joystick (e o toque no portal)
  cv.addEventListener('pointerdown', pt);
  const kd = e => { if (e.target && e.target.tagName === 'INPUT') return; if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ArrowUp', 'KeyW', 'Space'].includes(e.code)) { keys.add(e.code); e.preventDefault(); } else if (e.key === 'Escape') S.close(); }, ku = e => keys.delete(e.code);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  function frame(now) {
    raf = requestAnimationFrame(frame); if (window.SLPerf) SLPerf.tick(now); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const up = fs.pad.sUp, jk = keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Space') || up;   // empurrar o joystick para cima / ↑ / W / espaço = pular
    const hp = up ? 0 : 1;   // joystick para cima: só pula (não desliza para o lado)
    const k = (keys.has('ArrowRight') || keys.has('KeyD') || (hp && fs.pad.right) ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') || (hp && fs.pad.left) ? 1 : 0);
    const SPD = 520;   // px do mundo por segundo
    const lim = bg.height ? Math.max(60, geo().vw * .3) : 60;   // o personagem para antes de ficar atrás dos botões da tela
    if (k) { pos = Math.min(WW() - lim, Math.max(lim, pos + k * SPD * dt)); tx = pos; face = k; moving = true; }
    else if (Math.abs(tx - pos) > 6) { const dir = Math.sign(tx - pos); pos += dir * Math.min(Math.abs(tx - pos), SPD * dt); face = dir; moving = true; } else moving = false;
    {   /* gravidade, pulo, pousos, paredes do buraco e da caverna */
      if (pos !== prevX) { if (py > TH.y0 + 6 && pos >= TH.pit[0] - 24 && pos <= TH.pit[1] + 24) pos = Math.min(TH.pit[1], Math.max(TH.pit[0], pos)); if (py > TH.y0 + 10 && pos > TH.wall) pos = TH.wall; tx = tx === prevX ? pos : tx; }   // paredes
      if (respT > 0) { respT -= dt; if (respT <= 0) { pos = tx = TH.resp[0]; py = TH.resp[1]; vy = 0; onG = true; } }
      else {
        if (onG) { const gy = surfAt(pos, py, 26); if (gy != null && gy - py <= 12) { py = gy; vy = 0; if (jk || jumpReq) { vy = -700; onG = false; } } else onG = false; }
        jumpReq = false;
        if (!onG) { vy += 1800 * dt; const ny = py + vy * dt; if (vy > 0) { const gy = surfAt(pos, py - 2, 0); if (gy != null && gy <= ny + 1) { py = gy; vy = 0; onG = true; } else py = ny; } else py = ny; if (py > 900) { pos = tx = TH.resp[0]; py = TH.resp[1]; vy = 0; onG = true; } }
        if (py > TH.y0 + 200) respT = .3;   // caiu no buraco: volta para a borda
      }
      prevX = pos;
    }
    camPy += (py - camPy) * Math.min(1, dt * 6);
    if (joined && now - lastSent > 110) { const mv = moving ? 1 : 0, yy = Math.round(py); if (Math.abs(pos - sx) > 2 || face !== sf || mv !== smv || yy !== sy) { svc.hubMove(Math.round(pos), face, mv, yy); sx = pos; sf = face; smv = mv; sy = yy; } lastSent = now; }
    for (const q of others.values()) { const dx = q.tx - q.x; q.x += dx * Math.min(1, dt * 9); q.mv2 = Math.abs(dx) > 4; if (q.ty != null) { if (q.y == null) q.y = q.ty; const dy = q.ty - q.y; q.y += dy * Math.min(1, dt * 14); q.air = Math.abs(dy) > 5; q.up = dy < 0; } }
    const g = geo(), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#10204a'; ctx.fillRect(0, 0, g.W, g.H);
    if (bg.complete && bg.width) for (let i = 0; i < PANELS; i++) {          // desenha só os painéis visíveis; o do meio é espelhado
      const px = (i * bg.width - g.cx) * g.s, pw = bg.width * g.s; if (px > g.W || px + pw < 0) continue;
      ctx.save(); ctx.translate(Math.round(px), 0); if (i % 2) { ctx.translate(pw, 0); ctx.scale(-1, 1); } ctx.drawImage(bg, 0, g.oy, Math.ceil(pw) + 1, g.dh); ctx.restore();
    }
    if (bg.complete && bg.width) (TH.id === 'day' ? dayFX : lobbyFX)(ctx, g, t, bg, 'back');
    const sign = (x, txt, w) => { const sxp = (x - g.cx) * g.s, fs2 = Math.round(g.dh * .032), bw = w * g.dh / 887, by = g.oy + g.dh * (GY - .2); if (sxp < -bw || sxp > g.W + bw) return;
      ctx.save(); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(sxp - 3, by, 6, g.dh * .2); ctx.fillStyle = '#c28a4a'; ctx.strokeStyle = '#3a210a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sxp - bw / 2, by - fs2 * 2.2, bw, fs2 * 2.4, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a1405'; ctx.font = `800 ${Math.round(fs2 * .72)}px Upheaval,system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.fillText(txt, sxp, by - fs2 * .55, bw - 10); ctx.restore(); };
    PORTALS.forEach(P => { const sxp = (PX(P) - g.cx) * g.s, gy = g.oy + g.dh * (gfrac(PX(P), bg) + .004), { ph, pw } = pdim(P, g), im = P.img;
      if (!(im.complete && im.width && sxp > -pw && sxp < g.W + pw)) return;
      const pu = .5 + .5 * Math.sin(t * 3), bob = 0, top = Math.round(gy - ph); ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sxp, gy - 4, pw * (.42 - (P.fx ? Math.abs(bob) / g.dh * 8 : 0)), 9, 0, 0, 7); ctx.fill();
      ctx.shadowColor = P.glow; ctx.shadowBlur = 14 + pu * (P.fx ? 34 : 22); ctx.drawImage(im, Math.round(sxp - pw / 2), top, pw, ph); ctx.shadowBlur = 0;
      if (P.fx) {   /* animação do portal de gelo: redemoinho girando no vórtice + cintilações subindo */
        const vx = sxp + pw * P.v[0], vy = top + ph * P.v[1], rx = pw * P.v[2], ry = ph * P.v[3]; ctx.save(); ctx.beginPath(); ctx.ellipse(vx, vy, rx, ry, 0, 0, 7); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) { const a0 = t * 2.4 + k * 2.094; ctx.strokeStyle = `rgba(${P.sw},${.3 + .25 * pu})`; ctx.lineWidth = Math.max(2, pw * .035); ctx.beginPath();
          for (let u = 0; u <= 1.001; u += .08) { const ang = a0 + u * 5, rr = u; ctx.lineTo(vx + Math.cos(ang) * rx * rr, vy + Math.sin(ang) * ry * rr); } ctx.stroke(); }
        const gl = ctx.createRadialGradient(vx, vy, 0, vx, vy, ry); gl.addColorStop(0, `rgba(${P.sw},${.25 + .3 * pu})`); gl.addColorStop(1, `rgba(${P.sw},0)`); ctx.fillStyle = gl; ctx.fillRect(vx - rx, vy - ry, rx * 2, ry * 2); ctx.restore();
        ctx.fillStyle = P.sp; for (let k = 0; k < 9; k++) { const ph0 = (t * .35 + k / 9) % 1, sx2 = sxp + Math.sin(k * 12.9 + t) * pw * .38, sy2 = gy - ph0 * ph * 1.05, z = Math.max(2, pw * .022) * (1 - ph0 * .5); ctx.globalAlpha = Math.sin(ph0 * Math.PI) * .9; ctx.fillRect(Math.round(sx2 - z / 2), Math.round(sy2 - z / 2), z, z); } ctx.globalAlpha = 1; }
      const fz = Math.round(g.dh * .034); ctx.font = `800 ${fz}px Upheaval,system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = P.lc;  ctx.restore(); });
    const sprite = (id, x, face, moving, name, me, tag, vip, clan, yy, airF, upF) => {
      const d = C.get(C.all[id] ? id : Object.keys(C.all)[0]); if (!d || !d.img || !d.img.complete) return;
      const sc = Math.max(.5, g.dh * .095 / idleH(d)), air = !!airF, A = d.anims || {}, lr = moving && !air && A.runL && A.runR, an = air ? (upF ? 'jump' : 'fall') : moving ? (lr ? (face < 0 ? 'runL' : 'runR') : 'run') : 'idle', f = frameOf(d, an, t), fy = g.oy + (yy != null ? yy : (surfAt(x, TH.y0 - 10, 16) || TH.y0)) * g.s + 2, sxp = (x - g.cx) * g.s;
      if (!f) return;
      if (sxp < -200 || sxp > g.W + 200) return;
      ctx.save(); ctx.translate(Math.round(sxp), 0); ctx.scale(face < 0 && !lr ? -1 : 1, 1);   // quadros andando esq./dir. já vêm virados
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, fy, f.w * sc * .35, 7 * (g.dh / 887) + 3, 0, 0, 7); ctx.fill();
      ctx.drawImage(d.img, f.x, f.y, f.w, f.h, Math.round(-f.ax * sc), Math.round(fy - f.ay * sc), f.w * sc, f.h * sc); ctx.restore();
      const ny = fy - idleH(d) * sc - g.dh * .03; if (me && SL.Profile) { ctx.font = `800 ${Math.round(g.dh * .021)}px Upheaval,system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff'; ctx.strokeText('lvl. ' + SL.Profile.level, sxp, ny - g.dh * .03); ctx.fillText('lvl. ' + SL.Profile.level, sxp, ny - g.dh * .03); }
      SLTags.drawName(ctx, tag, name, sxp, ny, { size: Math.round(g.dh * .027), color: me ? '#ffe27a' : '#fff', stroke: 4, vip: me ? ((window.SLVip && SLVip.mine()) || '') : (vip || ''), clan: me ? (svc.myClan || '') : (clan || '') });
      ctx.font = `bold ${Math.round(g.dh * .04)}px Upheaval,system-ui,sans-serif`; ctx.textAlign = 'center';
      const b = bubbles.get(name); if (b && b.until > now) {            // balão de fala
        const fs = Math.round(g.dh * .036); ctx.font = `600 ${fs}px Upheaval,system-ui,sans-serif`; const w = Math.min(g.W * .5, ctx.measureText(b.text).width + fs * 1.2), by = ny - fs * 2.2;
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a0a66'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sxp - w / 2, by - fs, w, fs * 1.9, fs * .5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1a0a3a'; ctx.fillText(b.text, sxp, by + fs * .3, w - fs * .6);
      }
    };
    const me = myInfo();
    for (const q of others.values()) sprite(q.character, q.x, q.f, q.mv2, q.name || 'Jogador', false, q.tag, q.vip, q.clan, q.y, q.air, q.up);
    sprite(me.character, pos, face, moving, me.name, true, svc.myTag, '', '', py, !onG, vy < 0);
    if (bg.complete && bg.width) (TH.id === 'day' ? dayFX : lobbyFX)(ctx, g, t, bg, 'front');
    if (window.SLWind) SLWind.draw(ctx, g.W, g.H);
  }
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); if (joined) svc.hubLeave(); svc.off('hub', onHub); svc.off('status', onStatus); svc.off('chat', onChat); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); hud.remove(); removeEventListener('resize', fs._rl); };
} });
})();
