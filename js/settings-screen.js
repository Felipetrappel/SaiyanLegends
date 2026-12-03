/* CONFIGURAÇÕES (tela cheia, HTML/CSS) — abas GERAL · CONTROLES · ÁUDIO · VÍDEO · SOBRE. Substitui a tela 'options' simples do audio.js.
 * Só mostra o que existe de verdade: volume/silenciar da música (SaiyanAudio), tipo de controle (SL.ControlType), tela cheia (window.SLFullscreen).
 * O que o jogo ainda não tem (efeitos sonoros, outros idiomas, notificações) aparece apagado e marcado como indisponível — nada de ajuste falso. */
(() => {
'use strict';
const M = SaiyanMenu, S = M.screens, A = window.SaiyanAudio;
const el = (t, c = '', p = {}) => Object.assign(document.createElement(t), { className: c, ...p });
const TABS = [['geral', 'GERAL', '⚙'], ['ctrl', 'CONTROLES', '🎮'], ['audio', 'ÁUDIO', '🔊'], ['video', 'VÍDEO', '🖥'], ['nuvem', 'NUVEM', '☁'], ['sobre', 'SOBRE', 'ℹ']];
const STAGE = { w: 1870, h: 841 };   // tamanho da arte assets/ui/settings.png

function build(p, shut) {
  p.classList.add('shopwrap', 'nshop', 'cfgwrap');
  const fill = el('div', 'ns-fill'), stage = el('div', 'ns-stage'); p.append(fill, stage);
  const art = el('img', 'cf-art', { src: 'assets/ui/settings.png', alt: '', draggable: false }), nav = el('div', 'cf-nav cfx'), body = el('div', 'cf-body cfx'), toast = el('div', 'ns-toast');
  const hs = (r, label) => { const b = el('button', 'cf-hs', { type: 'button' }); b.setAttribute('aria-label', label); b.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`; return b; };
  const close = hs([1495, 30, 135, 105], 'Fechar'), resetB = hs([655, 648, 435, 90], 'Restaurar'), okB = hs([1130, 648, 430, 90], 'Aplicar');
  const patch = (cls, r, label) => { const d = el('div', 'cf-en ' + cls, { textContent: label }); d.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`; d.setAttribute('data-notr', ''); return d; };   // só aparecem em inglês: cobrem o texto desenhado na arte
  stage.append(art, nav, body, patch('t', [636, 62, 596, 80], 'SETTINGS'), patch('r', [704, 660, 358, 66], '↻ RESET'), patch('a', [1196, 662, 305, 62], '✓ APPLY'), close, resetB, okB, toast);
  let tab = 'geral', tt = 0;
  const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2200); };

  /* peças de interface */
  const row = (ico, label, ...kids) => { const r = el('div', 'cf-row'); r.append(el('i', 'cf-ico', { textContent: ico }), el('div', 'cf-rc')); r.lastChild.append(el('b', '', { textContent: label }), ...kids); return r; };
  const slider = (get, set, disabled) => {
    const w = el('div', 'cf-sl' + (disabled ? ' off' : '')), r = el('input', '', { type: 'range', min: 0, max: 100, step: 1, disabled: !!disabled }), v = el('em');
    const paint = () => { r.value = Math.round(get() * 100); v.textContent = disabled ? '—' : r.value + '%'; r.style.setProperty('--p', r.value + '%'); };
    r.addEventListener('input', () => { set(r.value / 100); paint(); }); w.append(r, v); paint(); w.repaint = paint; return w;
  };
  const check = (label, get, set, disabled, hint) => {
    const b = el('button', 'cf-ck' + (disabled ? ' off' : ''), { type: 'button', disabled: !!disabled }), box = el('i'), t = el('span', '', { textContent: label + (hint ? ' (' + hint + ')' : '') });
    const paint = () => b.classList.toggle('on', !!get()); b.append(box, t); b.addEventListener('click', () => { set(!get()); paint(); }); paint(); b.repaint = paint; return b;
  };
  const note = t => el('p', 'cf-note', { textContent: t });
  const fsGet = () => !!(window.SLFullscreen && window.SLFullscreen.on), fsSet = on => { try { on ? window.SLFullscreen.enter() : window.SLFullscreen.exit(); } catch (_) {} };
  const musicOn = () => A && !A.state.muted, musicSet = on => { if (A) A.setMuted(!on); };
  const live = [], cleanups = [];   // coisas a repintar quando o áudio muda por outro lugar (ex.: tecla M)

  const pages = {
    geral() {
      const lang = el('div', 'cf-langs'), L = window.SLI18n, mk = (id, img, name) => { const b = el('button', 'cf-lang', { type: 'button' }); b.dataset.id = id; b.append(el('img', '', { src: img, alt: '', draggable: false }), el('span', '', { textContent: name })); b.setAttribute('data-notr', ''); b.addEventListener('click', () => { if (L) L.set(id); render(); }); return b; };
      lang.append(mk('pt-BR', 'assets/ui/flag-br.png', 'Português (BR)'), mk('en-US', 'assets/ui/flag-us.png', 'English (US)'));
      const curL = () => (L ? (L.cur() === 'en' ? 'en-US' : 'pt-BR') : 'pt-BR'); lang.querySelectorAll('.cf-lang').forEach(b => b.classList.toggle('on', b.dataset.id === curL()));
      const vol = slider(() => (A ? A.state.volume : 0), v => { if (!A) return; A.setVolume(v); if (A.state.muted && v > 0) A.setMuted(false); });
      const ck1 = check('Música de fundo', musicOn, musicSet, !A), ck2 = check('Tela cheia', fsGet, fsSet, !(window.SLFullscreen));
      live.push(() => { vol.repaint(); ck1.repaint(); });
      body.append(row('🌐', 'IDIOMA', lang, note('Escolha o idioma do jogo. O chat é traduzido automaticamente entre os idiomas.')), row('🎵', 'VOLUME DA MÚSICA', vol), el('div', 'cf-checks'));
      body.lastChild.append(ck1, ck2);
    },
    ctrl() {
      const cur = () => SL.ControlType.get(), card = (id, name, desc, ico) => { const b = el('button', 'cf-card', { type: 'button' }); b.dataset.id = id; b.append(el('i', '', { textContent: ico }), el('b', '', { textContent: name }), el('span', '', { textContent: desc })); b.addEventListener('click', () => { SL.ControlType.set(id); paint(); say('Controle: ' + name + ' (vale na próxima partida)'); }); return b; };
      const cards = el('div', 'cf-cards'), a = card('arrows', 'SETAS', 'Botões ← → na tela (padrão).', '◀▶'), j = card('joystick', 'JOYSTICK', 'Arraste a esfera: anda, voa e defende.', '🕹');
      const paint = () => [a, j].forEach(c => c.classList.toggle('on', c.dataset.id === cur())); cards.append(a, j); paint();
      const kb = SL.Keybinds, hints = check('Mostrar teclas no HUD', () => kb.hintsOn(), v => kb.setHints(v));
      const tbl = el('div', 'cf-keys'), msg = el('p', 'cf-note cf-kmsg'); let wait = null;
      const stop = () => { if (wait) { wait.chip.classList.remove('wait'); window.removeEventListener('keydown', wait.kd, true); window.removeEventListener('mousedown', wait.md, true); wait = null; } };
      const paintKeys = () => { tbl.innerHTML = ''; kb.ACTIONS.forEach(a => { const r = el('div', 'cf-kr'); r.append(el('span', 'cf-kn', { textContent: a.name })); kb.slots(a.id).forEach((c, i) => {
        const chip = el('button', 'cf-kc' + (c ? '' : ' empty'), { type: 'button', textContent: c ? kb.label(c) : '+' }); chip.title = 'Clique e aperte a nova tecla (Esc cancela, Backspace apaga)';
        chip.addEventListener('click', () => { stop(); chip.classList.add('wait'); chip.textContent = '...'; msg.textContent = '';
          const done = code => { stop(); if (code === 'Escape') { paintKeys(); return; } if (code === 'Backspace' || code === 'Delete') kb.clear(a.id, i); else if (kb.isReserved(code)) msg.textContent = 'Essa tecla é reservada pelo jogo.'; else { const st = kb.set(a.id, i, code); if (st) msg.textContent = 'A tecla ' + kb.label(code) + ' foi tirada de "' + st.name + '".'; } paintKeys(); };
          const kd = e => { e.preventDefault(); e.stopPropagation(); if (e.repeat || /^(Shift|Control|Alt|Meta)/.test(e.code) && false) return; done(e.code); }, md = e => { if (e.target === chip) return; if (e.target.closest && e.target.closest('.cf-kc')) return; e.preventDefault(); e.stopPropagation(); done('Mouse' + e.button); };
          wait = { chip, kd, md }; window.addEventListener('keydown', kd, true); setTimeout(() => wait && window.addEventListener('mousedown', md, true), 0); });
        r.append(chip); }); tbl.append(r); }); };
      paintKeys(); live.push(() => { hints.repaint(); });
      const rst = el('button', 'cf-btn', { type: 'button', textContent: 'RESTAURAR TECLAS' }); rst.addEventListener('click', () => { stop(); kb.reset(); msg.textContent = ''; paintKeys(); });
      body.append(row('🎮', 'TIPO DE CONTROLE', cards), row('⌨️', 'TECLADO E MOUSE', el('div', 'cf-checks'), note('Para quem joga no PC ou no celular com teclado e mouse. Clique numa caixa e aperte a tecla (ou um botão do mouse) que quiser. Cada ação aceita até 3 teclas.'), tbl, msg, rst));
      body.querySelector('.cf-checks').append(hints);
      body.append(note('Dentro da partida, o botão CONTROLES muda o tamanho, a posição e a transparência de cada botão. Esc, Enter, Tab, G, F3 e ` são reservadas.'));
    },
    audio() {
      const vol = slider(() => (A ? A.state.volume : 0), v => { if (!A) return; A.setVolume(v); if (A.state.muted && v > 0) A.setMuted(false); });
      const X = window.SaiyanSFX, fx = slider(() => (X ? X.state.volume : 0), v => { if (!X) return; X.setVolume(v); if (v > 0 && !X.state.enabled) X.setEnabled(true); X.play('punch'); }, !X), ck = check('Música de fundo', musicOn, musicSet, !A), ck2 = check('Efeitos sonoros', () => X && X.state.enabled, on => X && X.setEnabled(on), !X);
      live.push(() => { vol.repaint(); ck.repaint(); });
      body.append(row('🎵', 'VOLUME DA MÚSICA', vol), row('💥', 'VOLUME DOS EFEITOS', fx, note('Soco, poder pequeno, grande e único.')), el('div', 'cf-checks')); body.lastChild.append(ck, ck2);
    },
    video() {
      const ck = check('Tela cheia', fsGet, fsSet, !(window.SLFullscreen));
      const P = window.SLPerf, rep = () => body.querySelectorAll('.cf-ck').forEach(b => b.repaint && b.repaint());
      body.append(row('🖥', 'EXIBIÇÃO', el('div', 'cf-checks one')), note('A imagem sempre se ajusta à tela do aparelho, sem cortar nem desfocar. Não há opções de qualidade gráfica.')); body.querySelector('.cf-checks').append(ck);
      if (P) {
        const fpsC = check('Mostrar FPS na tela', () => P.showFps, v => P.setShowFps(v)), limC = check('Limitar taxa de quadros', () => P.limitOn, v => { P.setLimitOn(v); rep(); }), opts = el('div', 'cf-checks');
        P.LIMITS.forEach(n => { const b = check(n + ' FPS', () => P.limitOn && P.max === n, () => { P.setMax(n); P.setLimitOn(true); rep(); }); opts.append(b); });
        const g = el('div', 'cf-checks one'); g.append(fpsC, limC);
        body.append(row('📈', 'TAXA DE QUADROS', g, opts, note('Desligado, o jogo roda na velocidade máxima da tela. Limitar economiza bateria; a lógica da luta continua a 60 por segundo.')));
      }
    },
    nuvem() {
      const CS = window.SLCloud; if (!CS) { body.append(note('Salvamento na nuvem indisponível.')); return; }
      const st = el('div', 'cf-cstate'), paint = () => { const s = CS.state; st.textContent = s === 'saved' ? '☁ Progresso salvo na nuvem' : s === 'saving' ? '☁ Salvando…' : s === 'error' ? '⚠ ' + (CS.error || 'Sem conexão') + ' — tentarei de novo' : '☁ Aguardando conexão com o servidor'; st.className = 'cf-cstate ' + (s || 'idle'); };
      const off = CS.onChange(paint); paint(); cleanups.push(off);
      const now = el('button', 'cf-sbtn', { type: 'button', textContent: 'SALVAR AGORA' }); now.addEventListener('click', async () => { await CS.push(); paint(); say(CS.state === 'saved' ? 'Salvo!' : 'Não foi possível salvar agora.'); });
      if (CS.account) {   // logado: o progresso é da conta (sem código de backup)
        const who = el('div', 'cf-cstate ok', { textContent: '👤 ' + CS.account }), out = el('button', 'cf-sbtn alt', { type: 'button', textContent: 'SAIR DA CONTA' });
        out.addEventListener('click', () => { if (window.SLAuth) SLAuth.logout(); });
        const r1 = el('div', 'cf-staff'); r1.append(now); const r2 = el('div', 'cf-staff'); r2.append(out);
        body.append(row('☁', 'PROGRESSO NA NUVEM', st, r1, note('Moedas, personagens, nível e missões ficam guardados na sua conta e voltam em qualquer aparelho.')), row('👤', 'CONTA', who, r2, note('Sair leva você de volta à tela de login.'))); return;
      }
      const code = el('input', 'cf-sin', { type: 'text', readOnly: true, value: CS.key }), cp = el('button', 'cf-sbtn', { type: 'button', textContent: 'COPIAR' });
      cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(CS.key); say('Código copiado!'); } catch (_) { code.select(); say('Selecione e copie o código.'); } });
      const inp = el('input', 'cf-sin', { type: 'text', placeholder: 'Colar código de outro aparelho', autocomplete: 'off', maxLength: 40 }), rs = el('button', 'cf-sbtn alt', { type: 'button', textContent: 'RESTAURAR' });
      rs.addEventListener('click', async () => { try { await CS.restore(inp.value); inp.value = ''; say('Progresso restaurado!'); } catch (e) { say(e.message || 'Não foi possível restaurar.'); } });
      const r1 = el('div', 'cf-staff'); r1.append(now); const r2 = el('div', 'cf-staff'); r2.append(code, cp); const r3 = el('div', 'cf-staff'); r3.append(inp, rs);
      body.append(row('☁', 'PROGRESSO NA NUVEM', st, r1, note('Moedas, personagens, nível e missões ficam guardados no servidor e voltam se você reinstalar.')), row('🔑', 'CÓDIGO DE BACKUP', r2, note('Guarde este código. Quem tiver ele recupera o seu progresso.')), row('📥', 'TROCOU DE APARELHO?', r3));
    },
    sobre() {
      { const w = el('div', 'cf-staff'), i = el('input', 'cf-sin', { type: 'password', placeholder: 'Código da equipe', autocomplete: 'off', maxLength: 80 }), b = el('button', 'cf-sbtn', { type: 'button', textContent: 'ATIVAR' }), c = el('button', 'cf-sbtn alt', { type: 'button', textContent: 'REMOVER' });
        try { i.value = localStorage.getItem('sl.staff') || ''; } catch (_) {}
        const done = (m, ok) => { say(m); if (ok) { try { localStorage.setItem('sl.staff', i.value.trim()); } catch (_) {} } };
        b.addEventListener('click', async () => { try { const t = await SaiyanGame.service.setStaff(i.value.trim()); if (t) { done('Tag ativada: <' + t + '>', true); } else say('Digite o código.'); } catch (e) { say(e.message || 'Código inválido.'); } });
        c.addEventListener('click', async () => { try { await SaiyanGame.service.setStaff(''); } catch (_) {} i.value = ''; try { localStorage.removeItem('sl.staff'); } catch (_) {} say('Tag removida.'); });
        w.append(i, b, c); setTimeout(() => body.append(row('🏷', 'EQUIPE', w, note('Só para a equipe do jogo. Mostra a sua tag ao lado do nome.'))), 0); }
      if (typeof M.exit === 'function') { const ex = el('button', 'cf-ck', { type: 'button' }); ex.append(el('span', '', { textContent: '⏻ Sair do jogo' })); ex.addEventListener('click', () => M.exit()); setTimeout(() => { const w = el('div', 'cf-checks one'); w.append(ex); body.append(row('⏻', 'SAIR', w)); }, 0); }
      body.append(row('ℹ', 'SOBRE O JOGO', note('SAIYAN LEGENDS ONLINE — jogo de luta 2D em pixel art. Salas online, modo contra bots e treino.')), (window.SL && SL.Community ? SL.Community.view() : el('div')));
      (() => { const sv = window.SaiyanGame && SaiyanGame.service; if (!(window.SLAdminPanel && sv && sv.canGenCodes)) return; const b = el('button', 'cm-btn', { type: 'button', textContent: '🛡 PAINEL ADMINISTRATIVO' }); b.addEventListener('click', () => SLAdminPanel.open('roles')); body.append(row('🛡', 'ADMINISTRAÇÃO', b)); })();
    }
  };

  function render() {
    body.replaceChildren(); live.length = 0; pages[tab]();
    nav.querySelectorAll('.cf-tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  }
  TABS.forEach(([id, label, ico]) => { const b = el('button', 'cf-tab', { type: 'button' }); b.dataset.t = id; b.append(el('i', '', { textContent: ico }), el('span', '', { textContent: label })); b.addEventListener('click', () => { tab = id; render(); }); nav.append(b); });
  resetB.addEventListener('click', () => { if (A) { A.setVolume(.6); A.setMuted(false); } if (window.SaiyanSFX) { SaiyanSFX.setVolume(.8); SaiyanSFX.setEnabled(true); } SL.ControlType.set('arrows'); render(); say('Padrões restaurados.'); });
  okB.addEventListener('click', () => shut()); close.addEventListener('click', () => shut());

  const onAudio = () => live.forEach(f => f()); if (A) A.on('change', onAudio);
  const fit = () => { const W = p.clientWidth, H = p.clientHeight; if (!W || !H) return; const k = Math.min(W / STAGE.w, H / STAGE.h); stage.style.transform = `translate(${(W - STAGE.w * k) / 2}px,${(H - STAGE.h * k) / 2}px) scale(${k})`; };
  const ro = new ResizeObserver(fit); ro.observe(p); fit(); render();
  const key = e => { if (e.key === 'Escape') shut(); }; addEventListener('keydown', key);
  return () => { cleanups.forEach(f => { try { f(); } catch (_) {} }); ro.disconnect(); if (A) A.off('change', onAudio); removeEventListener('keydown', key); clearTimeout(tt); };
}
S.register('options', { title: 'Configurações', sticky: true, noFocus: true, build(p) { return build(p, () => S.close()); } });
/* Durante a partida: abre as mesmas configurações por cima da luta (sem sair dela). Devolve a função que fecha. */
window.SLSettings = { overlay(host) {
  const o = el('div', 'cf-overlay'); host.append(o); let stop = null, gone = false;
  const shut = () => { if (gone) return; gone = true; try { stop && stop(); } catch (_) {} o.remove(); };
  stop = build(o, shut); return shut;
} };
})();
