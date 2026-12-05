/* Cena 2D: mapa visual + jogadores + combate + controles na tela + modo DEBUG.
   A imagem da máscara NUNCA é desenhada; o debug usa camadas geradas a partir das classes lidas da máscara. */
(() => {
'use strict';
const { Body } = SL.Collision, { Fighter } = SL;
const DBG = [null, [235, 24, 24, 125], [255, 40, 170, 105], [185, 70, 255, 185]]; // bloqueado, caminhável, subcolisão
const CNAME = ['sem colisão', 'vermelho (BLOCKED)', 'rosa (WALKABLE)', 'roxo (SUB)', 'borda do mapa'];
/* Ícones dos botões (SVG 100×100, desenhados aqui: nada de imagem externa). */
const ICONS = {
  fist: '<g fill="#fff3c4" stroke="#3a1a00" stroke-width="3" stroke-linejoin="round"><rect x="24" y="30" width="14" height="22" rx="6"/><rect x="38" y="26" width="14" height="26" rx="6"/><rect x="52" y="26" width="14" height="26" rx="6"/><rect x="66" y="30" width="14" height="22" rx="6"/><path d="M24 46h56v18c0 14-10 22-26 22s-30-8-30-22z"/><path d="M26 54c-10 0-14 8-8 16" fill="none" stroke-width="7" stroke-linecap="round"/></g>',
  charge: '<g><circle cx="50" cy="56" r="26" fill="none" stroke="#7fdcff" stroke-width="5" opacity=".7"/><path d="M56 14L30 56h18l-6 30 28-44H52z" fill="#fff3c4" stroke="#3a1a00" stroke-width="3" stroke-linejoin="round"/><path d="M14 72l8-10 8 10M70 72l8-10 8 10" fill="none" stroke="#7fdcff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>',
  wing: '<g stroke="#3a1a00" stroke-width="3" stroke-linejoin="round"><path d="M50 84V30" fill="none" stroke="#fff3c4" stroke-width="9" stroke-linecap="round"/><path d="M50 12L28 38h14v14h16V38h14z" fill="#fff3c4"/><path d="M20 62c-8-2-12-10-12-18 10 0 20 4 24 14-3 4-8 5-12 4zM80 62c8-2 12-10 12-18-10 0-20 4-24 14 3 4 8 5 12 4z" fill="#9ae6ff"/></g>',
  small: '<g><path d="M8 50h30M14 40h22M14 60h22" stroke="#d9b6ff" stroke-width="5" stroke-linecap="round" opacity=".85"/><circle cx="62" cy="50" r="19" fill="#ff7fcb" stroke="#fff3c4" stroke-width="4"/><circle cx="62" cy="50" r="9" fill="#fff"/></g>',
  big: '<g><path d="M4 50h26M10 36h22M10 64h22" stroke="#d9b6ff" stroke-width="5" stroke-linecap="round" opacity=".85"/><g stroke="#ffe27a" stroke-width="4" stroke-linecap="round"><path d="M64 10v10M64 80v10M30 50h10M88 50h6M40 24l7 7M88 24l-7 7M40 76l7-7M88 76l-7-7"/></g><circle cx="64" cy="50" r="27" fill="#ff5fb8" stroke="#fff3c4" stroke-width="5"/><circle cx="64" cy="50" r="15" fill="#ffd0ee"/><circle cx="64" cy="50" r="7" fill="#fff"/></g>',
  shock: '<g fill="none" stroke-linecap="round"><circle cx="50" cy="52" r="12" fill="#fff3c4" stroke="#3a1a00" stroke-width="3"/><circle cx="50" cy="52" r="26" stroke="#9fd8ff" stroke-width="6"/><circle cx="50" cy="52" r="40" stroke="#c9a2ff" stroke-width="5" opacity=".8"/><path d="M6 52h8M86 52h8M50 8v8" stroke="#ffe27a" stroke-width="5"/></g>',
  sword: '<g stroke="#2a0a3a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M72 10l18-2-2 18-40 44-14-14z" fill="#e9e6ff"/><path d="M34 56l10 10" stroke="#ff4fa8" stroke-width="7"/><path d="M26 64l-14 14 10 10 14-14z" fill="#7a2bd6"/><path d="M26 74l6 6" stroke="#ffd1f0" stroke-width="3"/></g>',
  ice: '<g stroke="#0b2a55" stroke-width="3" stroke-linejoin="round"><path d="M50 8l14 22v46L50 92 36 76V30z" fill="#bfeeff"/><path d="M50 8l14 22-14 8-14-8z" fill="#e9fbff"/><path d="M34 46L12 62l16 22 10-8zM66 40l22 18-14 26-12-10z" fill="#7fd0ff"/><path d="M50 38v54" stroke="#58b8ff" stroke-width="3" fill="none"/></g>',
  tp: '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="28" cy="54" r="15" stroke="#9fe4ff" stroke-width="6" stroke-dasharray="4 7"/><path d="M46 54h34M66 38l16 16-16 16" stroke="#fff3c4" stroke-width="9"/></g>',
  star: '<path d="M50 10l12 26 28 3-21 19 6 28-25-14-25 14 6-28L10 39l28-3z" fill="#fff3c4" stroke="#3a1a00" stroke-width="3" stroke-linejoin="round"/>',
  lock: '<g stroke="#3a1a00" stroke-width="3"><rect x="26" y="44" width="48" height="38" rx="7" fill="#b9a6d8"/><path d="M36 44V34a14 14 0 0 1 28 0v10" fill="none" stroke="#b9a6d8" stroke-width="8"/></g>',
  shield: '<path d="M50 10l34 12v26c0 20-14 34-34 42C30 82 16 68 16 48V22z" fill="#9ae6ff" stroke="#3a1a00" stroke-width="3" stroke-linejoin="round"/><path d="M50 22l22 8v18c0 13-9 23-22 29z" fill="#fff" opacity=".55"/>',
  left: '<path d="M62 18L28 50l34 32" fill="none" stroke="#fff3c4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>',
  right: '<path d="M38 18l34 32-34 32" fill="none" stroke="#fff3c4" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'
};
SL.ControlType = SL.ControlType || { KEY: 'sl.ctrltype',
  get() { try { return localStorage.getItem(this.KEY) === 'arrows' ? 'arrows' : 'joystick'; } catch (_) { return 'joystick'; } },
  set(v) { try { localStorage.setItem(this.KEY, v === 'joystick' ? 'joystick' : 'arrows'); } catch (_) {} } };
const KEYS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW', 'Space'], down: ['ArrowDown', 'KeyS'], attack: ['KeyJ', 'KeyZ'], meditate: ['KeyM'] };
const TAP_KEYS = { KeyF: 'fly', KeyK: 'power', KeyX: 'power', KeyE: 'power', KeyB: 'big', KeyR: 'special', KeyQ: 'barrage', KeyC: 'sun', };   // teclado: um toque

class GameScene {
  constructor(canvas, loaded, players, meId, opts = {}) {
    const au = opts.authority; this.authFn = typeof au === 'function' ? au : () => au !== false;   // só a autoridade da sala (host) roda a IA dos bots (pode mudar se o host sair)
    this.netIO = opts.net || null; this.meId = meId; this.netT = 0; this.nb = 0;
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.map = loaded; this.mask = loaded.mask; this.debug = false; this.layers = [0, 1, 1, 1]; this.dbg = {};
    this.world = { mask: this.mask, fighters: [], projectiles: [], fx: [], effects: [] };
    if (this.netIO) this.world.net = { hit: (f, dmg, dir, kb) => this.netIO.send({ k: 'hit', to: f.player.id, dmg, dir, kb }), proj: (f, d) => this.netIO.send({ k: 'proj', by: f.player.id, d }) }; this.fighters = this.world.fighters;
    players.forEach((p, i) => this.addPlayer(p, i));
    this.ensureDummy();
    this.me = this.fighters.find(f => f.me) || this.fighters[0];
    this.K = new Set(); this.pad = {}; this.pend = {}; this.ui = null;
    this.onKey = e => this.key(e, true); this.onKeyUp = e => this.key(e, false);
    this.clearKeys = () => { this.K.clear(); this.pend = {}; };   // janela perdeu o foco / campo de texto ganhou foco: solta todas as teclas (evita tecla "presa")
    this.onMouse = d => e => { if (d && e.target.closest && e.target.closest('button,input,select,textarea,a,.cbtn,.ctl,.cf-overlay,[role=button]')) return; const kb = SL.Keybinds, code = 'Mouse' + e.button; if (!kb || !kb.isBound(code)) { if (!d) this.K.delete(code); return; } if (d) e.preventDefault(); this.key({ code, target: e.target, repeat: false, preventDefault() {} }, d); };
    this.onMD = this.onMouse(true); this.onMU = this.onMouse(false); this.onCM = e => { if (window.SL && SL.Keybinds && SL.Keybinds.isBound('Mouse2') && !(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); };
    addEventListener('mousedown', this.onMD); addEventListener('mouseup', this.onMU); addEventListener('contextmenu', this.onCM);
    this.onHints = () => this.refreshHints(); addEventListener('sl:keys', this.onHints);
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKeyUp); addEventListener('blur', this.clearKeys); addEventListener('focusin', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) this.clearKeys(); });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas); this.resize();
    window.SaiyanGameScene = this;
    this.last = performance.now(); this.acc = 0; this.running = true; this.raf = requestAnimationFrame(t => this.frame(t));
  }
  get authority() { return this.authFn(); }
  isRemote(p) { return p.bot ? !this.authority : p.id !== this.meId; }   // réplica = controlada por outro cliente
  addPlayer(p, i) { const f = this.add(p.bot && SL.BotAI ? { ...p, character: SL.BotAI.characterFor(++this.nb) } : p, p.id === this.meId, this.map.def.spawn.x + i * 10); f.remote = this.isRemote(p); if (f.def.anims.intro && !f.remote) f.set('intro'); return f; }   // introdução do personagem (toca uma vez ao entrar na luta)
  ensureDummy() { // alvo de treino só quando o jogador está sozinho
    const real = this.fighters.filter(f => !f.dummy), d = this.fighters.find(f => f.dummy);
    if (real.length === 1 && !d) { const x = this.add({ id: 'dummy', name: (window.SLI18n ? SLI18n.t('TREINO') : 'TREINO'), character: SL.Characters.DEFAULT }, false, this.map.def.spawn.x + 60); x.dummy = true; x.face = -1; }
    else if (real.length > 1 && d) this.fighters.splice(this.fighters.indexOf(d), 1);
  }
  /* Entradas e saídas na sala durante a partida: cria/remove os personagens e recalcula quem controla cada um (host muda → bots mudam de dono). */
  syncRoster(players) {
    const ids = new Set(players.map(p => p.id));
    for (let i = this.fighters.length - 1; i >= 0; i--) { const f = this.fighters[i]; if (!f.dummy && !ids.has(f.player.id)) { if (f === this.me) continue; this.fighters.splice(i, 1); } }
    players.forEach((p, i) => { if (!this.fighters.some(f => f.player.id === p.id)) this.addPlayer(p, i); });
    for (const f of this.fighters) if (!f.dummy) f.remote = this.isRemote(f.player);
    this.ensureDummy(); this.world.projectiles = this.world.projectiles.filter(q => this.fighters.includes(q.owner));
  }
  /* Mensagens dos outros jogadores: estado (posição/animação), golpes recebidos e projéteis. */
  onNet(from, d) {
    if (!d) return; const byId = id => this.fighters.find(f => !f.dummy && f.player.id === id);
    if (d.k === 's') { for (const s of d.f || []) { const f = byId(s.id); if (f && f.remote) f.applyNet(s, !f.net); } }
    else if (d.k === 'hit') { const f = byId(d.to); if (f && !f.remote && +d.dmg > 0 && +d.dmg <= 200) f.hurt(+d.dmg, d.dir < 0 ? -1 : 1, Math.min(600, Math.abs(+d.kb) || 0)); }
    else if (d.k === 'proj') {
      const f = byId(d.by), q = d.d; if (!f || !f.remote || !q) return; const w = this.world, F = SL;
      if (q.t === 'shot' && f.def.cast) w.projectiles.push(new F.Shot(f, q.big && f.hasBig ? F.bigCfg(f.def) : f.def.cast, q.x, q.y, q.face));
      else if (q.t === 'ball' && q.o) w.projectiles.push(new F.KiBall(f, q.x, q.y, q.face, { ...q.o, pal: F.PAL[q.o.pal] || F.PAL.pink }));
      else if (q.t === 'ice' && f.def.ice) w.projectiles.push(new F.Crystal(f, q.x, q.y));
      else if (q.t === 'bang' && f.def.dash && f.def.dash.bb) w.projectiles.push(new F.BangBeam(f, q.x, q.y, q.face));
      else if (q.t === 'beam' && f.def.beam) w.projectiles.push(new F.Beam(f, q.x, q.y, q.face));
    }
  }
  add(p, me, x) {
    const body = new Body(this.mask, x, this.mask.surfaceY(Math.floor(x), this.map.def.spawn.y0 || 0)), f = new Fighter(body, p, me, { x, y: body.y }); f.world = this.world; this.fighters.push(f); if (p.bot && SL.BotAI) new SL.BotAI.BotBrain(f); return f;
  }
  toggleDebug() { this.debug = !this.debug; }
  key(e, down) {
    if (!down) this.K.delete(e.code);   // soltar a tecla sempre vale, mesmo com o foco num campo de texto
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyZ', 'KeyK', 'KeyX', 'KeyE', 'KeyF', 'KeyB', 'KeyR', 'KeyQ', 'KeyC', 'KeyL', 'KeyM', 'F3', 'Backquote', 'KeyG'].includes(e.code) || (SL.Keybinds && SL.Keybinds.isBound(e.code))) e.preventDefault();
    if (down && !e.repeat) {
      if (['F3', 'Backquote', 'KeyG'].includes(e.code)) this.toggleDebug();
      if (this.debug && /^Digit[123]$/.test(e.code)) this.layers[+e.code.slice(5)] ^= 1;
      { const kb = SL.Keybinds, ta = kb ? kb.tapAction(e.code) : TAP_KEYS[e.code]; if (ta) this.pend[ta === 'fly' ? 'fly' : ta] = true; }
    }
    down ? this.K.add(e.code) : this.K.delete(e.code);
  }
  held(k) { const kb = SL.Keybinds; return (kb ? kb.codes(k) : KEYS[k]).some(c => this.K.has(c)); }
  input() { // teclado + botões na tela; ações de um toque (voar/poder) chegam como "pressed"
    const P = this.pad, N = this.pend, inp = { left: this.held('left') || P.left, right: this.held('right') || P.right, up: this.held('up') || P.jump || N.jump || !!P.sUp, down: this.held('down') || !!P.sDown, guard: !!P.guard, meditate: this.held('meditate') || !!P.meditate,
      pressed: { attack: this.held('attack') || P.attack || N.attack, fly: N.fly, power: N.power, big: N.big, special: N.special, barrage: N.barrage, sun: N.sun } };
    /* buffer de entrada: um toque de poder/ação dado enquanto o personagem ainda está ocupado (ex.: no fim de um soco) não se perde: vale por ~0,12 s */
    const me = this.me, B = this.buf || (this.buf = {});
    for (const k in inp.pressed) { if (inp.pressed[k]) B[k] = me && me.busy ? 7 : 0; else if (B[k] > 0) { if (me && !me.busy) { inp.pressed[k] = true; B[k] = 0; } else B[k]--; } }
    this.pend = {}; if (this.editing) { inp.left = inp.right = inp.up = inp.guard = inp.meditate = false; for (const k in inp.pressed) inp.pressed[k] = false; } return inp;
  }
  /* Controles na tela (botões desenhados em SVG, roxo/dourado). Direita: HABILIDADE ÚNICA · PODER GRANDE · CARREGAR KI / PULAR-VOAR · PODER PEQUENO · SOCO.
     Esquerda: ← → e DEFESA. Não há botão de transformação (o sistema ainda não existe). Cada botão tem recarga (anel escuro) e fica apagado sem Ki. */
  /* Joystick: arraste a esfera; ← → andam, ↑ sobe (voar), ↓ defende/desce. Zona morta no centro; a esfera segue o dedo dentro do anel. */
  makeJoystick() {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'cbtn joy' }); b.tabIndex = -1; b.setAttribute('aria-label', 'Joystick'); b.title = 'Joystick: arraste para andar e voar';
    b.innerHTML = '<img src="assets/ui/hud/joy-base.png" alt="" draggable="false"><img class="jk" src="assets/ui/hud/joy-knob.png" alt="" draggable="false">';
    const knob = b.querySelector('.jk'), P = this.pad; let id = null;
    const reset = () => { id = null; b.classList.remove('on'); P.left = P.right = P.sUp = P.sDown = false; knob.style.transform = 'translate(-50%,-50%)'; };
    const move = e => {
      const r = b.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const L = Math.hypot(dx, dy) || 1, mx = R * .5, k = Math.min(1, mx / L);
      knob.style.transform = `translate(calc(-50% + ${dx * k}px),calc(-50% + ${dy * k}px))`;
      const dead = R * .22, h = R * .30;   // horizontal: zona morta pequena; vertical: um pouco maior para não subir sem querer
      P.left = dx < -dead; P.right = dx > dead; P.sUp = dy < -R * .38 && Math.abs(dy) > Math.abs(dx) * .7; P.sDown = dy > R * .38 && Math.abs(dy) > Math.abs(dx) * .7;
    };
    b.addEventListener('pointerdown', e => { if (this.editing) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} id = e.pointerId; b.classList.add('on'); move(e); });
    b.addEventListener('pointermove', e => { if (id === e.pointerId && !this.editing) move(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, e => { if (id === null || id === e.pointerId) reset(); }));
    b.addEventListener('contextmenu', e => e.preventDefault()); return b;
  }
  attachControls(host) {
    const mk = (cls, key, mode, icon, label, text, o = {}) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'cbtn ' + cls }); b.tabIndex = -1; b.setAttribute('aria-label', label); b.title = label;
      const dm = { sp: 1, power: 1, md: 1, bt: 1, pk: 1, atk: 1, guard: 1, tp: 1 }[cls];   // botões em losango (arte nova)
      if (dm) { b.classList.add('dm'); b.innerHTML = `<img class="dmi" src="assets/ui/hud/${cls}.png" alt="" draggable="false"><i class="cd"></i><i class="fx"></i>`; }
      else b.innerHTML = `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true">${ICONS[icon] || ICONS.star}</svg>` + (text ? `<span class="lbl">${text}</span>` : '') + '<i class="cd"></i><i class="fx"></i>';
      b.addEventListener('pointerdown', e => { if (this.editing) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('on'); this.pend[key] = true;
        if (o.dbl) { const t = performance.now(); if (t - (b._tap || -1e9) < 320) { this.pend[o.dbl] = true; b._tap = -1e9; } else b._tap = t; }   // toque duplo: liga/desliga o voo
        if (mode === 'hold') this.pad[key] = true; });   // o toque rápido também conta (dura menos que 1 quadro)
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, () => { b.classList.remove('on'); if (mode === 'hold') this.pad[key] = false; }));
      const act = { l: 'left', r: 'right', sp: 'special', power: 'big', pk: 'power', md: 'meditate', bt: 'up', atk: 'attack' }[cls];
      if (act) { b.dataset.act = act; b.append(Object.assign(document.createElement('em'), { className: 'kh' })); }
      b.addEventListener('contextmenu', e => e.preventDefault()); return b;
    };
    const root = document.createElement('div'), move = document.createElement('div'), acts = document.createElement('div'), un = this.me.unique;
    root.className = 'ctl'; move.className = 'move'; acts.className = 'acts';
    /* Controle de movimento: SETAS (padrão) ou JOYSTICK (escolhido em Opções → Controles; vale a partir da próxima partida) */
    const joy = SL.ControlType.get() === 'joystick' ? this.makeJoystick() : null; if (joy) move.classList.add('jm');
    move.append(...(joy ? [joy] : [mk('l', 'left', 'hold', 'left', 'Esquerda', ''), mk('r', 'right', 'hold', 'right', 'Direita', '')]));
    const sp = mk('sp', 'special', 'tap', un ? un.icon : 'lock', un ? 'Habilidade única: ' + un.name.toLowerCase() : 'Habilidade única (este personagem ainda não tem)', un ? 'ÚNICA' : 'ÚNICA');
    const power = mk('power', 'big', 'tap', 'big', 'Poder grande: carrega e dispara (recarga longa)', 'GRANDE'), pk = mk('pk', 'power', 'tap', 'small', 'Poder pequeno: projétil rápido', 'PEQUENO'),
      md = mk('md', 'meditate', 'hold', 'charge', 'Carregar Ki (segure)', 'CARREGAR'), bt = mk('bt', 'jump', 'hold', 'wing', 'Voar: segure para subir, solte para cair (toque rápido = pulo)', 'VOAR'), atk = mk('atk', 'attack', 'hold', 'fist', 'Soco (toque várias vezes)', 'SOCO');
    if (!un) sp.classList.add('off');
    acts.append(md, sp, power, bt, pk, atk);
    root.append(move, acts);   // 2 linhas × 3 colunas
    this.kills = 0; { const kb = document.createElement('div'); kb.className = 'kills'; kb.innerHTML = '<span>☠ KILLS</span><b>0</b>'; root.append(kb); this.killEl = kb.querySelector('b'); }
    const bars = document.createElement('div'); bars.className = 'bars';
    const P = SL.Profile;   // HUD com a moldura de arte (assets/ui/hud-frame.png): retrato no círculo, nome, barras de HP (vermelha), EN (azul) e XP do nível (dourada)
    bars.innerHTML = '<img class="gh-art" src="assets/ui/hud-frame2.png" alt="" draggable="false"><canvas class="gh-pt" width="148" height="148"></canvas><div class="gh-nm"></div>' +
      '<div class="gh-bar gh-hp"><i></i></div><div class="gh-bar gh-en"><i></i></div><div class="gh-bar gh-xp"><i></i></div>';
    { const nmEl = bars.querySelector('.gh-nm'); nmEl.textContent = ''; const cc0 = window.SLTags && SLTags.clanChip(this.me.player.clan || (window.SaiyanGame && SaiyanGame.service && SaiyanGame.service.myClan)); if (cc0) nmEl.append(cc0); const tc = window.SLTags && SLTags.chip(this.me.player.tag); if (tc) nmEl.append(tc); const vc = window.SLVip && SLVip.mine(), vch = vc && SLTags.vipChip(vc); if (vch) nmEl.append(vch); const nn = document.createElement('span'); nn.textContent = (this.me.player.name || '') + ' · Nv.' + P.level; if (vc) nn.style.color = vc; nmEl.append(nn); }
    bars.querySelector('.gh-xp i').style.width = (100 - P.levelProgress * 100) + '%';
    { const c = SL.Characters.get(this.me.player.character), cv = bars.querySelector('.gh-pt'), x = cv.getContext('2d'), r = c.portrait, draw = () => { x.imageSmoothingEnabled = false; x.clearRect(0, 0, 148, 148); const k = Math.max(148 / r.w, 148 / r.h); x.drawImage(c.img, r.x, r.y, r.w, r.h, (148 - r.w * k) / 2, (148 - r.h * k) / 2, r.w * k, r.h * k); }; c.img.complete ? draw() : c.img.addEventListener('load', draw); }
    host.append(bars, root);
    if (this.initCustomize) this.initCustomize(root, host);   // controles personalizáveis (js/controls-editor.js)
    this.hintRoot = root; this.refreshHints();
    this.ui = { hp: bars.querySelector('.gh-hp i'), en: bars.querySelector('.gh-en i'), power, pk, sp, md, bt, atk, guard: root.querySelector('.guard') };
  }
  refreshHints() {   // etiquetas das teclas nos botões do HUD (Configurações → Controles → "Mostrar teclas no HUD")
    const r = this.hintRoot, kb = SL.Keybinds; if (!r || !kb) return; const on = kb.hintsOn(); r.classList.toggle('khs', on);
    r.querySelectorAll('[data-act]').forEach(b => { const t = kb.hint(b.dataset.act), e = b.querySelector('.kh'); if (e) { e.textContent = t; e.hidden = !t; } });
  }
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2); const r = this.cv.getBoundingClientRect();
    this.cv.width = Math.max(1, Math.round(r.width * this.dpr)); this.cv.height = Math.max(1, Math.round(r.height * this.dpr));
  }
  frame(t) {
    if (!this.running) return;
    this.acc = Math.min(this.acc + (t - this.last) / 1000, .1); this.last = t;
    while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.step(); }
    const P = window.SLPerf; if (!P || P.due(t)) { this.draw(); this.updateUI(); if (P) P.tick(t); }
    this.raf = requestAnimationFrame(t2 => this.frame(t2));
  }
  step() {
    const inp = this.input(), dt = 1 / 60, w = this.world;
    for (const f of this.fighters) { if (f.remote) f.replicate(dt, w); else f.update(dt, f.me ? inp : f.brain ? f.brain.think(dt, w) : {}, w); }
    if (this.netIO && (this.netT += dt) >= 1 / 15) { this.netT = 0; const mine = this.fighters.filter(f => !f.dummy && !f.remote); if (mine.length) this.netIO.send({ k: 's', f: mine.map(f => f.netState()) }); }   // ~15 envios/s
    SL.clashShots(w); w.projectiles.forEach(p => p.update(dt, w)); SL.clashShots(w); w.projectiles = w.projectiles.filter(p => !p.dead);
    for (const f of this.fighters) {   // recompensa: derrotar um oponente (bot ou jogador) que você acertou por último rende XP e moedas de ouro
      if (f === this.me || f.dummy) continue;
      if (!f.dead) f._paid = false;
      else if (!f._paid && f.lastBy === this.me && performance.now() - f.lastByT < 10000 && SL.Profile) { f._paid = true; this.kills = (this.kills || 0) + 1; if (this.killEl) { this.killEl.textContent = this.kills; this.killEl.parentElement.classList.remove('pop'); void this.killEl.offsetWidth; this.killEl.parentElement.classList.add('pop'); } const vx = window.SLVip ? SLVip.xpMul() : 1, vg = window.SLVip ? SLVip.goldMul() : 1, xpG = Math.round(25 * vx), goG = Math.round(10 * vg); SL.Profile.addXp(xpG); SL.Profile.addCoins('gold', goG); w.fx.push({ x: this.me.body.x, y: this.me.body.y - 70, txt: '+' + xpG + ' XP  +' + goG + ' ouro' + (vx > 1 ? '  (VIP)' : ''), t: 0 }); const md = SL.Profile.progress('kill', 1); if (md) w.fx.push({ x: this.me.body.x, y: this.me.body.y - 92, txt: 'MISSÃO: +' + md.gems + ' diamantes', t: 0 }); }
    }
    if (this.me.body.flying && !this.me.dead && SL.Profile) { this.flyT = (this.flyT || 0) + dt; if (this.flyT >= 1) { this.flyT -= 1; const md = SL.Profile.progress('fly', 1); if (md) w.fx.push({ x: this.me.body.x, y: this.me.body.y - 92, txt: 'MISSÃO: +' + md.gems + ' diamantes', t: 0 }); } }   // missão: voar
    w.fx.forEach(x => { x.t += dt; }); w.fx = w.fx.filter(x => x.t < .8);
    w.shake = (w.shake || 0) * Math.exp(-dt * 9); w.kick = (w.kick || 0) * Math.exp(-dt * 8); w.effects.forEach(e => e.update(dt)); w.effects = w.effects.filter(e => !e.dead);
  }
  updateUI() {
    if (!this.ui) return; const m = this.me, C = SL.CombatCFG, U = this.ui, A = SL.ABILITIES;
    U.hp.style.width = (100 - m.hp / C.hp * 100) + '%'; U.en.style.width = (100 - m.energy / (m.maxEn || C.energy) * 100) + '%';   // a 'i' cobre a parte vazia da barra (a cor vem da arte)
    const set = (b, ready, cd, active) => { b.classList.toggle('nope', !ready); b.classList.toggle('rdy', ready && !active); b.classList.toggle('active', !!active); const v = cd.toFixed(2); if (b._cd !== v) { b._cd = v; b.style.setProperty('--cd', v); } };
    set(U.pk, m.powerReady, m.cdFrac('small'), m.state === 'cast');                                          // PODER PEQUENO
    const bigKey = m.hasBig ? 'big' : 'sun'; set(U.power, m.ready(bigKey), m.cdFrac('big'), m.state === 'big' || m.state === 'sun');   // PODER GRANDE
    set(U.sp, !!m.unique && m.ready('burst'), m.unique ? m.cdFrac('unique') : 0, m.state === 'burst' || m.state === 'dash' || m.state === 'ice');          // HABILIDADE ÚNICA
    set(U.md, m.energy < (m.maxEn || C.energy) || m.state === 'meditate', 0, m.state === 'meditate');         // CARREGAR KI
    set(U.bt, true, 0, !!m.body.flying);                                                                      // PULAR / VOAR
    set(U.atk, true, 0, m.state === 'attack'); if (U.guard) set(U.guard, true, 0, m.state === 'shield');
  }
  layer(c) {
    if (this.dbg[c]) return this.dbg[c];
    const { w, h, cls } = this.mask, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'), img = x.createImageData(w, h), k = DBG[c];
    for (let i = 0; i < cls.length; i++) if (cls[i] === c) img.data.set(k, i * 4);
    x.putImageData(img, 0, 0); return (this.dbg[c] = cv);
  }
  draw() {
    const { ctx, cv } = this, W = cv.width, H = cv.height, m = this.map, dw = m.def.w, dh = m.def.h, b = this.me.body, w = this.world;
    const kick = w.kick || 0, ih = Math.max(...this.me.def.anims.idle.f.map(i => this.me.def.frames[i].h)), s = Math.max(H * .14 / ih, H / dh, W / dw) * (1 + kick), vw = W / s, vh = H / s;     // câmera: personagem com ~14% da altura da tela (como na referência) + "soquinho" de zoom nos impactos
    const sh = w.shake || 0, ox = sh > .3 ? (Math.random() - .5) * 2 * sh : 0, oy = sh > .3 ? (Math.random() - .5) * 2 * sh : 0;   // tremor de tela
    const cx = Math.floor(Math.min(Math.max(b.x - vw / 2 + ox, 0), Math.max(0, dw - vw))), cy = Math.floor(Math.min(Math.max(b.y - b.h / 2 - vh / 2 + oy, 0), Math.max(0, dh - vh)));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(m.art, cx, cy, vw, vh, 0, 0, W, H);
    if (window.SLMapFX) SLMapFX.back(ctx, W, H, m.mapId, cx * s);
    if (this.debug) for (const c of [1, 2, 3]) if (this.layers[c]) ctx.drawImage(this.layer(c), cx, cy, vw, vh, 0, 0, W, H);
    ctx.save(); ctx.scale(s, s); ctx.translate(-cx, -cy); ctx.imageSmoothingEnabled = false;
    for (const f of this.fighters) f.draw(ctx, f.def.img);                     // cada personagem usa o PRÓPRIO sprite sheet
    for (const p of w.projectiles) p.draw(ctx, p.owner.def.img);
    for (const e of w.effects) e.draw(ctx, e.def.img);
    ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    for (const x of w.fx) { ctx.globalAlpha = 1 - x.t / .8; ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeText(x.txt, x.x, x.y - x.t * 30); ctx.fillText(x.txt, x.x, x.y - x.t * 30); }
    ctx.globalAlpha = 1;
    if (this.debug) {
      for (const f of this.fighters) {
        const d = f.body, x = d.x - d.w / 2, y = d.y - d.h;
        ctx.strokeStyle = '#00ff66'; ctx.lineWidth = 1.5 / s; ctx.strokeRect(x, y, d.w, d.h);               // collider
        ctx.fillStyle = '#00ff66'; ctx.fillRect(Math.floor(d.x) - 1, Math.floor(d.y) - 1, 2, 2);            // pés (ponto de apoio)
        if (d.hit && d.hit.age < 45) { const p = d.hit; ctx.strokeStyle = '#ffee00'; ctx.lineWidth = 2 / s; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y); ctx.lineTo(p.x + 5, p.y); ctx.moveTo(p.x + .5, p.y - 4); ctx.lineTo(p.x + .5, p.y + 5); ctx.stroke(); } // ponto de colisão
        if (f.brain) { ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#7dffb0'; ctx.fillText('AI ' + f.brain.state, d.x, d.y - 62); }
        ctx.strokeStyle = '#ff8a00'; const hb = f.dbg; if (hb) ctx.strokeRect(hb.l, hb.t, hb.r - hb.l, hb.b - hb.t);                                   // hitbox do soco
      }
      ctx.strokeStyle = '#ff8a00'; for (const p of w.projectiles) if (p.dbg) ctx.strokeRect(p.dbg.l, p.dbg.t, p.dbg.r - p.dbg.l, p.dbg.b - p.dbg.t); // hitbox do poder
    }
    ctx.restore();
    if (window.SLMapFX) SLMapFX.front(ctx, W, H, m.mapId);
    if (window.SLWind) SLWind.draw(ctx, W, H);
    if (this.debug) {
      const k = this.dpr, under = this.mask.at(Math.floor(b.x), Math.floor(b.y)), h = b.hit;
      ctx.font = `${13 * k}px Upheaval,monospace`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3 * k;
      [`estado: ${this.me.state}  hp ${this.me.hp | 0}  en ${this.me.energy | 0}`, `x ${b.x.toFixed(1)}  y ${b.y.toFixed(1)}  vx ${b.vx | 0}  vy ${b.vy | 0}`, `chão: ${b.grounded ? 'sim' : 'não'}   sob os pés: ${CNAME[under]}`,
       `último contato: ${h ? CNAME[h.c] + ' em ' + h.x + ',' + h.y : '-'}`, 'DEBUG  [F3/G] liga/desliga · [1][2][3] camadas']
        .forEach((t, i) => { ctx.strokeText(t, 12 * k, (150 + i * 16) * k); ctx.fillText(t, 12 * k, (150 + i * 16) * k); });
    }
  }
  destroy() { this.running = false; cancelAnimationFrame(this.raf); removeEventListener('keydown', this.onKey); removeEventListener('mousedown', this.onMD); removeEventListener('mouseup', this.onMU); removeEventListener('contextmenu', this.onCM); removeEventListener('sl:keys', this.onHints); removeEventListener('keyup', this.onKeyUp); removeEventListener('blur', this.clearKeys); this.ro.disconnect(); if (window.SaiyanGameScene === this) window.SaiyanGameScene = null; }
}
SL.GameScene = GameScene;
})();
