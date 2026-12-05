/* CLÃS — tela cheia no estilo "roxo e dourado" (palco 1672×941 que escala para caber na tela).
 * Sem clã: banner + painéis vazios, lista de clãs com "Entrar" e "Criar clã". Com clã: nível/XP, membros (online/todos), e botões Chat · Ranking · Pedidos · Configurações · Guerras · Sair.
 * A tela só mostra e pede; TODAS as regras (cargos, limite, pedidos, expulsão) são conferidas no servidor (cloudflare/clans.js). */
(() => {
'use strict';
const M = window.SaiyanMenu, S = M && M.screens, svc = window.SaiyanGame && SaiyanGame.service; if (!S || !svc) return;
const el = (t, c = '', p = {}) => Object.assign(document.createElement(t), c ? { className: c, ...p } : p);
const nf = n => Number(n || 0).toLocaleString('pt-BR');
const pad = n => String(n).padStart(2, '0');
const fdate = t => { const d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const EMB = [['🔥', '#e8431e'], ['⚡', '#f2c10d'], ['🐉', '#22a85a'], ['🌙', '#6a6af0'], ['⭐', '#e0a020'], ['🦅', '#3a8ad8'], ['🐺', '#9aa0aa'], ['💀', '#d04a8a'], ['❄️', '#3ac0e8'], ['🌪️', '#a070e0'], ['👑', '#f0c030'], ['⚔️', '#e04040']];
const ROLE = { L: 'Líder', V: 'Vice', M: 'Membro' }, XPL = 1000, W = 1672, H = 941;
const emblem = (i, size) => { const e = EMB[(i | 0) % EMB.length] || EMB[10], d = el('span', 'cx-emb', { textContent: e[0] }); d.style.setProperty('--c', e[1]); d.style.setProperty('--s', (size || 56) + 'px'); return d; };
const at = (n, x, y, w, h) => { n.style.position = 'absolute'; n.style.left = x + 'px'; n.style.top = y + 'px'; if (w != null) n.style.width = w + 'px'; if (h != null) n.style.height = h + 'px'; return n; };
window.SLClanScreen = { open: () => S.open('clan') };

S.register('clan', { title: 'Clã', sticky: true, noFocus: true, build(p) {
  p.classList.add('apwrap');
  let alive = true, data = null, form = { n: '', t: '', d: '' }, newEmb = 10, filter = 'all', sortBy = 'n', modal = null, offs = [], liveOff = null;
  const root = el('div', 'cx'), stage = el('div', 'cx-stage'); root.append(stage); p.append(root);
  const fit = () => { const r = root.getBoundingClientRect(), s = Math.min(r.width / W, r.height / H); stage.style.transform = `translate(${(r.width - W * s) / 2}px,${(r.height - H * s) / 2}px) scale(${s})`; };
  const ro = new ResizeObserver(fit); ro.observe(root); fit();
  const call = (op, d) => svc.adm(op, d || {});
  const msg = at(el('div', 'cx-msg'), 120, 890, 1430, 36);
  const say = (t, ok) => { msg.textContent = t || ''; msg.className = 'cx-msg ' + (t ? (ok ? 'ok' : 'bad') : ''); };
  const kill = e => { e.stopPropagation(); };
  const input = (cls, ph, max, extra) => { const i = el('input', 'cx-in ' + cls, { type: 'text', maxLength: max, placeholder: ph, autocomplete: 'off', spellcheck: false, ...(extra || {}) }); i.addEventListener('keydown', kill); i.addEventListener('keyup', kill); return i; };
  const btn = (txt, cls, fn, confirm) => {
    const b = el('button', 'cx-btn ' + cls, { type: 'button' }); b.innerHTML = txt; const orig = txt; let t = 0;
    b.addEventListener('click', async () => {
      if (confirm && !t) { b.textContent = 'Confirmar?'; t = setTimeout(() => { t = 0; b.innerHTML = orig; }, 3000); return; }
      clearTimeout(t); t = 0; b.disabled = true; try { await fn(); } catch (e) { say(e.message || 'Erro.', false); } if (alive) { b.disabled = false; b.innerHTML = orig; }
    }); return b;
  };
  const act = (op, d, okMsg) => async () => { await call(op, d); say(okMsg || '', true); await load(); };
  const load = async () => { try { data = await call('clanMe'); } catch (e) { data = { err: e.message || 'Sem conexão.' }; } if (alive) draw(); };

  /* ── moldura fixa ── */
  stage.append(el('div', 'cx-frame'));
  const band = at(el('div', 'cx-band'), 34, 34, 1604, 92); stage.append(band);
  stage.append(at(el('img', 'cx-hex', { src: 'assets/ui/clan-hex.png', alt: '', draggable: false }), 66, 10, 140, 148), at(el('div', 'cx-title', { textContent: 'Clã' }), 250, 36, 500, 80), at(el('img', 'cx-logo', { src: 'assets/ui/logo-sl.png', alt: '', draggable: false }), 1000, 24, 360, 70));
  const x = at(el('button', 'cx-x', { type: 'button', ariaLabel: 'Fechar', textContent: '✕' }), 1548, 28, 84, 84); x.addEventListener('click', () => S.close()); stage.append(x);
  const dyn = el('div', 'cx-dyn'); stage.append(dyn, msg);
  const sec = (id, ico, text, x0, y0, w, h) => { const b = at(el('div', 'cx-bar'), x0, y0, w, h); b.append(el('i', '', { textContent: ico }), el('span', '', { textContent: text })); return b; };
  const panel = (x0, y0, w, h, cls) => at(el('div', 'cx-p ' + (cls || '')), x0, y0, w, h);

  function banner(embIdx, editable, onEdit, cp) {
    const box = panel(45, cp ? 150 : 160, 340, cp ? 262 : 470, 'cx-bn' + (cp ? ' cp' : '')); const b = el('div', 'cx-banner'); b.innerHTML = '<svg viewBox="0 0 240 300" aria-hidden="true"><rect x="10" y="14" width="220" height="12" rx="6" fill="#e8b030"/><circle cx="10" cy="20" r="11" fill="#ffd24a"/><circle cx="230" cy="20" r="11" fill="#ffd24a"/><path d="M34 26 H206 V210 L120 290 L34 210 Z" fill="#e8b030"/><path d="M44 30 H196 V204 L120 276 L44 204 Z" fill="#4a1d90"/><path d="M44 30 H196 V204 L120 276 L44 204 Z" fill="url(#g)"/><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3ee0" stop-opacity=".5"/><stop offset="1" stop-color="#1a0838" stop-opacity=".7"/></linearGradient></defs></svg>';
    const e = emblem(embIdx, 120); e.classList.add('big'); b.append(e); box.append(b);
    if (editable) { const bt = at(el('button', 'cx-btn cx-b cx-photo', { type: 'button', innerHTML: '<i>📷</i><span>Foto do clã</span>' }), 22, 392, 296, 58); bt.addEventListener('click', onEdit); box.append(bt); }
    return box;
  }
  const infoPanel = (lv, xp, mem, rank, created, cp) => {
    const b = panel(400, 150, 590, cp ? 262 : 342, 'cx-info' + (cp ? ' cp' : '')), Y = cp ? [8, 56, 98, 146, 194] : [14, 78, 138, 198, 258], rh = cp ? 44 : 54;
    const r = (ic, k, v, y) => { const d = at(el('div', 'cx-ir'), 24, y, 542, rh); d.append(el('i', '', { textContent: ic }), el('b', '', { textContent: k }), el('span', '', { textContent: v })); return d; };
    const top = r('👑', 'Nível do clã', '', Y[0]); top.lastChild.className = 'cx-lv'; top.lastChild.textContent = lv; top.style.height = (cp ? 44 : 56) + 'px';
    const bar = at(el('div', 'cx-xp'), 24, Y[1], 542, cp ? 34 : 42), f = el('i'); f.style.width = Math.min(100, xp / XPL * 100) + '%'; bar.append(f, el('em', '', { textContent: nf(xp) + ' / ' + nf(XPL) + ' XP' }));
    b.append(top, bar, r('👥', 'Membros', mem, Y[2]), r('🏆', 'Ranking', rank, Y[3]), r('📅', 'Criado em', created, Y[4])); return b;
  };
  const descPanel = (child, cp) => { const b = panel(1020, 150, 610, cp ? 262 : 342, 'cx-desc'); b.append(at(el('div', 'cx-dh'), 20, 12, 570, 52)); b.firstChild.append(el('i', '', { textContent: '📜' }), el('span', '', { textContent: 'Descrição do clã' })); const w = at(el('div', 'cx-db'), 20, 76, 570, cp ? 166 : 246); w.append(child); b.append(w); return b; };
  const toggleModal = (title, build, w, h) => {
    if (modal) { modal.remove(); modal = null; if (liveOff) { liveOff(); liveOff = null; } }
    if (!build) return; const ov = el('div', 'cx-ov'), box = at(el('div', 'cx-p cx-modal'), (W - w) / 2, (H - h) / 2, w, h), hd = el('div', 'cx-mh', { textContent: title }), cl = el('button', 'cx-x sm', { type: 'button', textContent: '✕', ariaLabel: 'Fechar' }); cl.addEventListener('click', () => toggleModal());
    ov.addEventListener('pointerdown', e => { if (e.target === ov) toggleModal(); }); const body = el('div', 'cx-mb'); box.append(hd, cl, body); ov.append(box); stage.append(ov); modal = ov; build(body);
  };
  const emblemModal = (cur, onPick) => toggleModal('Foto do clã', b => { const g = el('div', 'cx-eg'); EMB.forEach((e, i) => { const k = el('button', 'cx-ep' + (i === cur ? ' on' : ''), { type: 'button', ariaLabel: 'Emblema ' + (i + 1) }); k.append(emblem(i, 92)); k.addEventListener('click', async () => { try { await onPick(i); toggleModal(); } catch (er) { say(er.message, false); toggleModal(); } }); g.append(k); }); b.append(g); }, 820, 420);

  /* ───────── SEM CLÃ ───────── */
  function noClan() {
    const nd = el('textarea', 'cx-in cx-ta', { maxLength: 80, placeholder: 'Escreva a descrição do seu clã (opcional)…', spellcheck: false }); nd.value = form.d; nd.addEventListener('input', () => { form.d = nd.value; }); nd.addEventListener('keydown', kill); nd.addEventListener('keyup', kill);
    dyn.append(banner(newEmb, true, () => emblemModal(newEmb, async i => { newEmb = i; draw(); }), 1), infoPanel(1, 0, '0 / 50', '–', '–', 1), descPanel(nd, 1));
    dyn.append(sec('l', '🛡️', 'Clãs disponíveis', 108, 424, 1458, 52));
    const sort = el('select', 'cx-sel'); [['n', 'Mais membros'], ['name', 'Nome']].forEach(([v, t]) => sort.append(el('option', '', { value: v, textContent: t, selected: v === sortBy }))); sort.addEventListener('change', () => { sortBy = sort.value; run(); }); sort.addEventListener('keydown', kill); dyn.append(at(sort, 1340, 430, 214, 40));
    const q = input('cx-q', 'Buscar clã…', 20, { type: 'search', ariaLabel: 'Buscar clã' }); dyn.append(at(q, 135, 486, 1415, 44));
    const list = at(el('div', 'cx-list'), 118, 540, 1440, 180); dyn.append(list);
    const nm = input('', 'Nome do clã', 20), tg = input('cx-tag', 'TAG', 4, { autocapitalize: 'characters' }); nm.value = form.n; tg.value = form.t; nm.addEventListener('input', () => { form.n = nm.value; }); tg.addEventListener('input', () => { tg.value = tg.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); form.t = tg.value; });
    const crt = panel(108, 734, 1458, 74, 'cx-create'); crt.append(at(el('label', '', { textContent: 'Nome do clã:' }), 22, 18, 190, 40), at(nm, 210, 14, 520, 46), at(el('label', '', { textContent: 'TAG:' }), 760, 18, 90, 40), at(tg, 836, 14, 190, 46));
    const mk = at(btn('<b>＋</b> Criar', 'cx-g', async () => { await call('clanCreate', { name: nm.value, tag: tg.value, descr: nd.value, emblem: newEmb }); say('Clã criado!', true); form = { n: '', t: '', d: '' }; await load(); }), 1096, 8, 340, 58); crt.append(mk);
    dyn.append(crt, at(btn('Fechar', 'cx-b cx-close', () => S.close()), 584, 826, 504, 56));
    let seq = 0, timer = 0;
    const run = async () => {
      const my = ++seq; let r; try { r = await call('clanSearch', { q: q.value }); } catch (e) { list.replaceChildren(el('p', 'cx-empty', { textContent: e.message })); return; } if (my !== seq || !alive) return;
      list.replaceChildren(); const cs = r.clans.slice().sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : b.n - a.n); if (!cs.length) list.append(el('p', 'cx-empty', { textContent: 'Nenhum clã encontrado.' }));
      cs.forEach(k => { const row = el('div', 'cx-row'); row.append(emblem(k.emblem, 54), el('span', 'cx-tg', { textContent: '[' + k.tag + ']' }), el('b', 'cx-nm', { textContent: k.name, title: k.descr || '' }), el('span', 'cx-cnt', { textContent: '👥 ' + k.n + '/' + k.max }),
        btn(k.asked ? '✓ Enviado' : '➜] Entrar', k.asked ? 'cx-b' : 'cx-g', async () => { if (k.asked) { await call('clanCancel', { id: k.id }); say('Pedido cancelado.', true); } else { await call('clanRequest', { id: k.id }); say('Pedido enviado para ' + k.name + '!', true); } await run(); })); list.append(row); });
    };
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); }); run();
  }

  /* ───────── COM CLÃ ───────── */
  function withClan() {
    const cl = data.clan, role = data.role, staff = role === 'L' || role === 'V', lv = Math.floor(cl.xp / XPL) + 1;
    const desc = el('p', 'cx-dt', { textContent: cl.descr || 'Sem descrição.' });
    dyn.append(banner(cl.emblem, role === 'L', () => emblemModal(cl.emblem, async i => { await call('clanEdit', { descr: cl.descr, emblem: i }); say('Emblema atualizado.', true); await load(); })), infoPanel(lv, cl.xp % XPL, data.members.length + ' / ' + cl.max, cl.rank ? '#' + cl.rank : '–', fdate(cl.created)), descPanel(desc));
    const bar = sec('m', '👥', 'Membros do clã', 400, 508, 1230, 56); const sel = el('select', 'cx-sel'); [['all', 'Todos'], ['on', 'Online']].forEach(([v, t]) => sel.append(el('option', '', { value: v, textContent: t, selected: v === filter }))); sel.addEventListener('change', () => { filter = sel.value; draw(); }); sel.addEventListener('keydown', kill);
    dyn.append(bar, at(sel, 1396, 516, 214, 40));
    const list = at(el('div', 'cx-list wide'), 400, 574, 1230, 200); dyn.append(list);
    if (staff && data.requests.length) { const r = el('button', 'cx-note', { type: 'button', textContent: '📨 ' + data.requests.length + ' pedido(s) de entrada — toque para ver' }); r.addEventListener('click', reqModal); list.append(r); }
    data.members.filter(m => filter === 'all' || m.on).forEach(m => {
      const row = el('div', 'cx-row m'), me = !!(svc.myName && m.name === svc.myName); row.append(el('i', 'cx-dot' + (m.on ? ' on' : '')), el('b', 'cx-nm', { textContent: m.name }), el('span', 'cx-lvl', { textContent: 'Nv.' + m.lv }), el('span', 'cx-role r-' + m.role, { innerHTML: (m.role === 'L' ? '<i>👑</i>' : m.role === 'V' ? '<i>⭐</i>' : '') + ROLE[m.role] }));
      const ac = el('span', 'cx-acts');
      if (m.role !== 'L' && staff && !(role === 'V' && m.role === 'V') && !me) ac.append(btn('Expulsar', 'cx-r sm', act('clanKick', { uid: m.uid }, m.name + ' foi expulso.'), true));
      if (role === 'L' && m.role !== 'L') { ac.append(btn(m.role === 'V' ? 'Rebaixar' : 'Promover', 'cx-b sm', act('clanRole', { uid: m.uid, role: m.role === 'V' ? 'M' : 'V' }, 'Cargo alterado.'))); ac.append(btn('Líder', 'cx-b sm', act('clanTransfer', { uid: m.uid }, 'Liderança passada para ' + m.name + '.'), true)); }
      row.append(ac); list.append(row);
    });
    if (!list.querySelector('.cx-row')) list.append(el('p', 'cx-empty', { textContent: 'Nenhum membro online agora.' }));
    const bs = [['💬 Chat', 'cx-b', chatModal], ['🏆 Ranking', 'cx-b', rankModal]];
    if (staff) bs.push(['📨 Pedidos' + (data.requests.length ? ' (' + data.requests.length + ')' : ''), 'cx-b', reqModal]);
    if (role === 'L') bs.push(['⚙ Configurações', 'cx-b', setModal]);
    bs.push(['⚔ Guerras', 'cx-b', () => say('As guerras de clã chegam em breve!', true)]);
    const row = at(el('div', 'cx-bottom'), 44, 792, 1584, 90); bs.forEach(([t, c, f]) => { const b = el('button', 'cx-btn ' + c + ' big', { type: 'button', textContent: t }); b.addEventListener('click', f); row.append(b); });
    row.append(btn('➜] Sair do clã', 'cx-b big', async () => { await call('clanLeave'); say('Você saiu do clã.', true); await load(); }, true)); dyn.append(row);
    function reqModal() { toggleModal('Pedidos de entrada', b => { const l = el('div', 'cx-list in'); if (!data.requests.length) l.append(el('p', 'cx-empty', { textContent: 'Nenhum pedido pendente.' })); data.requests.forEach(r => { const rw = el('div', 'cx-row m'); rw.append(el('b', 'cx-nm', { textContent: r.name }), el('span', 'cx-lvl', { textContent: 'Nv.' + r.lv }), btn('Aceitar', 'cx-g sm', async () => { await call('clanAnswer', { uid: r.uid, accept: 1 }); say(r.name + ' entrou no clã.', true); await load(); reqModal(); }), btn('Recusar', 'cx-r sm', async () => { await call('clanAnswer', { uid: r.uid, accept: 0 }); await load(); reqModal(); })); l.append(rw); }); b.append(l); }, 900, 560); }
    function setModal() { toggleModal('Configurações do clã', b => { const ds = el('textarea', 'cx-in cx-ta', { maxLength: 80, value: cl.descr || '', placeholder: 'Descrição do clã', spellcheck: false }); ds.addEventListener('keydown', kill); ds.addEventListener('keyup', kill); const o = el('div', 'cx-opts'); o.append(btn('Salvar descrição', 'cx-g', async () => { await call('clanEdit', { descr: ds.value, emblem: cl.emblem }); say('Descrição salva.', true); toggleModal(); await load(); }), btn('Dissolver clã', 'cx-r', async () => { await call('clanDisband'); say('Clã dissolvido.', true); toggleModal(); await load(); }, true)); b.append(ds, o); }, 820, 420); }
    function rankModal() { toggleModal('Ranking de clãs', b => { const l = el('div', 'cx-list in'); b.append(l, el('p', 'cx-foot', { textContent: 'Pontuação = XP somado de todos os membros.' })); call('clanRank').then(r => { if (!alive || modal == null) return; if (!r.ranking.length) l.append(el('p', 'cx-empty', { textContent: 'Ainda não há clãs no ranking.' })); r.ranking.forEach(k => { const rw = el('div', 'cx-row m' + (k.id === cl.id ? ' mine' : '')); rw.append(el('span', 'cx-pos p' + k.pos, { textContent: '#' + k.pos }), emblem(k.emblem, 48), el('span', 'cx-tg', { textContent: '[' + k.tag + ']' }), el('b', 'cx-nm', { textContent: k.name }), el('span', 'cx-cnt', { textContent: k.n + ' memb. · ' + nf(k.xp) + ' XP' })); l.append(rw); }); }).catch(e => say(e.message, false)); }, 1000, 640); }
    function chatModal() {
      toggleModal('Chat do clã [' + cl.tag + ']', b => {
        const log = el('div', 'cx-log'), row = el('div', 'cx-send'), inp = input('', 'Mensagem para o clã…', 140, { enterKeyHint: 'send' }), sb = el('button', 'cx-btn cx-g', { type: 'button', textContent: 'Enviar' }); row.append(inp, sb); b.append(log, row);
        const seen = new Set(), add = m => { if (m.id != null && seen.has(m.id)) return; if (m.id != null) seen.add(m.id); const r = el('div', 'cx-cm'); r.append(el('span', 'cx-role r-' + (m.role || 'M'), { textContent: ROLE[m.role] || 'Membro' }), el('b', '', { textContent: m.name + ': ' }), document.createTextNode(m.text)); const near = log.scrollHeight - log.scrollTop - log.clientHeight < 60; log.append(r); while (log.children.length > 80) log.firstChild.remove(); if (near) log.scrollTop = log.scrollHeight; };
        call('clanChatList').then(r => { if (!alive || !modal) return; log.replaceChildren(); r.msgs.forEach(add); log.scrollTop = log.scrollHeight; }).catch(e => say(e.message, false));
        svc.on('clanchat', add); liveOff = () => svc.off('clanchat', add);
        const send = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; try { await call('clanChat', { text: t }); } catch (e) { say(e.message, false); inp.value = t; } };
        sb.addEventListener('click', send); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
      }, 1000, 640);
    }
  }

  function draw() {
    const keep = modal; dyn.replaceChildren();
    if (!data) return; if (data.err) { dyn.append(at(el('p', 'cx-empty big', { textContent: data.err }), 200, 400, 1270, 80)); dyn.append(at(btn('Fechar', 'cx-b cx-close', () => S.close()), 584, 826, 504, 56)); return; }
    if (!data.clan) noClan(); else withClan(); if (keep && !modal) stage.append(keep), modal = keep;
  }
  const refresh = () => { if (alive) load(); };
  svc.on('clanrefresh', refresh); svc.on('clan', refresh); offs.push(() => { svc.off('clanrefresh', refresh); svc.off('clan', refresh); });
  p.addEventListener('keydown', e => { if (e.key === 'Escape') { if (modal) toggleModal(); else S.close(); } });
  load();
  return () => { alive = false; ro.disconnect(); if (liveOff) liveOff(); offs.forEach(f => f()); };
} });
})();
