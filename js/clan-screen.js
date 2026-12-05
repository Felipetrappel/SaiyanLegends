/* CLÃS — tela cheia com 4 abas: MEU CLÃ · BUSCAR · CHAT · RANKING.
 * A tela só mostra e pede; TODAS as regras (cargos, limite, pedidos, expulsão) são conferidas no servidor (cloudflare/clans.js). */
(() => {
'use strict';
const M = window.SaiyanMenu, S = M && M.screens, svc = window.SaiyanGame && SaiyanGame.service; if (!S || !svc) return;
const el = (t, c = '', p = {}) => Object.assign(document.createElement(t), c ? { className: c, ...p } : p);
const nf = n => Number(n || 0).toLocaleString('pt-BR');
const EMB = [['🔥', '#e8431e'], ['⚡', '#f2c10d'], ['🐉', '#22a85a'], ['🌙', '#6a6af0'], ['⭐', '#e0a020'], ['🦅', '#3a8ad8'], ['🐺', '#7a7f8a'], ['💀', '#a02a5a'], ['❄️', '#3ac0e8'], ['🌪️', '#8a5ad0'], ['👑', '#d4a017'], ['⚔️', '#c43030']];
const ROLE = { L: 'LÍDER', V: 'VICE', M: 'MEMBRO' };
const emblem = (i, size) => { const e = EMB[(i | 0) % EMB.length] || EMB[0], d = el('span', 'cl-emb', { textContent: e[0] }); d.style.background = 'linear-gradient(' + e[1] + ',#1a0838)'; d.style.borderColor = e[1]; if (size) d.style.setProperty('--s', size + 'px'); return d; };
window.SLClanScreen = { open: tab => { SLClanScreen.tab = tab || SLClanScreen.tab || 'me'; S.open('clan'); } };

S.register('clan', { title: 'Clã', sticky: true, noFocus: true, build(p) {
  p.classList.add('apwrap');
  let tab = SLClanScreen.tab || 'me', alive = true, data = null, offs = [];
  const root = el('div', 'ap cl'), head = el('header', 'ap-head'), x = el('button', 'ap-x', { type: 'button', textContent: '✕', ariaLabel: 'Fechar' });
  const brand = el('div', 'ap-logo'); const bt = el('div', 'ap-brand'); bt.append(el('b', '', { textContent: 'CLÃS' }), el('small', '', { textContent: 'SAIYAN LEGENDS' })); brand.append(el('img', 'cl-shield', { src: 'assets/ui/clan.png', alt: '', draggable: false }), bt);
  const badge = el('span', 'ap-badge'); head.append(brand, badge, x); x.addEventListener('click', () => S.close());
  const tabs = el('nav', 'ap-tabs cl-tabs'), body = el('div', 'ap-body'), msg = el('div', 'ap-msg');
  const TABS = [['me', '🛡️', 'Meu clã'], ['find', '🔎', 'Buscar'], ['chat', '💬', 'Chat'], ['rank', '🏆', 'Ranking']], tb = {};
  TABS.forEach(([id, ic, name]) => { const b = el('button', 'ap-tab', { type: 'button' }); b.append(el('i', '', { textContent: ic }), el('span', '', { textContent: name })); b.addEventListener('click', () => go(id)); tb[id] = b; tabs.append(b); });
  root.append(head, tabs, body, msg); p.append(root);
  const say = (t, ok) => { msg.textContent = t || ''; msg.className = 'ap-msg ' + (t ? (ok ? 'ok' : 'bad') : ''); };
  const call = (op, d) => svc.adm(op, d || {});
  const btn = (txt, cls, fn, confirm) => {
    const b = el('button', 'ap-btn mini ' + (cls || 'alt'), { type: 'button', textContent: txt }); let t = 0;
    b.addEventListener('click', async () => {
      if (confirm && !t) { b.textContent = 'CONFIRMAR?'; t = setTimeout(() => { t = 0; b.textContent = txt; }, 3000); return; }
      clearTimeout(t); t = 0; b.disabled = true; try { await fn(); } catch (e) { say(e.message || 'Erro.', false); } if (alive) { b.disabled = false; b.textContent = txt; }
    }); return b;
  };
  const act = (op, d, okMsg) => async () => { await call(op, d); say(okMsg || '', true); await load(); };
  const load = async () => { try { data = await call('clanMe'); } catch (e) { data = { err: e.message || 'Sem conexão.' }; } if (alive) render(); };
  const go = id => { tab = id; SLClanScreen.tab = id; say(''); render(); };

  /* ── MEU CLÃ ── */
  const emblemPicker = (cur, onPick) => { const w = el('div', 'cl-emps'); EMB.forEach((e, i) => { const b = el('button', 'cl-ep' + (i === cur ? ' on' : ''), { type: 'button', ariaLabel: 'Emblema ' + (i + 1) }); b.append(emblem(i, 40)); b.addEventListener('click', () => { w.querySelectorAll('.cl-ep').forEach(n => n.classList.remove('on')); b.classList.add('on'); onPick(i); }); w.append(b); }); return w; };
  function meTab(host) {
    if (data.err) { host.append(el('p', 'ap-note', { textContent: data.err })); return; }
    if (!data.clan) {
      const c = el('section', 'ap-card'); c.append(el('h2', 'ap-h', { innerHTML: '<i>🛡️</i>Criar um clã' }));
      let emb = 0; const name = el('input', 'ap-in', { type: 'text', maxLength: 20, placeholder: 'Nome do clã (3–20)', autocomplete: 'off' }), tag = el('input', 'ap-in cl-tagin', { type: 'text', maxLength: 4, placeholder: 'TAG (2–4)', autocomplete: 'off', autocapitalize: 'characters' }), ds = el('input', 'ap-in', { type: 'text', maxLength: 80, placeholder: 'Descrição (opcional)', autocomplete: 'off' });
      [name, tag, ds].forEach(i => { i.addEventListener('keydown', e => e.stopPropagation()); i.addEventListener('keyup', e => e.stopPropagation()); });
      tag.addEventListener('input', () => { tag.value = tag.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
      const create = btn('CRIAR CLÃ', 'gold wide', async () => { await call('clanCreate', { name: name.value, tag: tag.value, descr: ds.value, emblem: emb }); say('Clã criado!', true); await load(); });
      c.append(el('div', 'cl-form'), name, tag, ds, el('div', 'ap-note', { textContent: 'Emblema' }), emblemPicker(0, i => { emb = i; }), create); host.append(c);
      const rq = el('section', 'ap-card'); rq.append(el('h2', 'ap-h', { innerHTML: '<i>📨</i>Meus pedidos' }));
      if (!data.requests.length) rq.append(el('p', 'ap-note', { textContent: 'Você não tem pedidos pendentes. Use a aba BUSCAR para encontrar um clã.' }));
      data.requests.forEach(r => { const row = el('div', 'cl-row'); row.append(el('b', '', { textContent: '[' + r.tag + '] ' + r.name }), btn('CANCELAR', 'alt', act('clanCancel', { id: r.id }, 'Pedido cancelado.'))); rq.append(row); });
      host.append(rq); return;
    }
    const cl = data.clan, role = data.role, staff = role === 'L' || role === 'V';
    const top = el('section', 'ap-card cl-top'); const info = el('div', 'cl-info');
    info.append(el('h2', 'cl-name', { textContent: cl.name }), el('div', 'cl-sub', { textContent: '[' + cl.tag + ']  ·  ' + data.members.length + '/' + cl.max + ' membros  ·  ' + nf(cl.xp) + ' XP total' }), el('p', 'cl-desc', { textContent: cl.descr || 'Sem descrição.' }));
    top.append(emblem(cl.emblem, 84), info); host.append(top);
    badge.textContent = '[' + cl.tag + '] ' + ROLE[role];
    if (staff && data.requests.length) {
      const rq = el('section', 'ap-card'); rq.append(el('h2', 'ap-h', { innerHTML: '<i>📨</i>Pedidos de entrada (' + data.requests.length + ')' }));
      data.requests.forEach(r => { const row = el('div', 'cl-row'); row.append(el('b', '', { textContent: r.name + ' · Nv.' + r.lv }), btn('ACEITAR', 'gold', act('clanAnswer', { uid: r.uid, accept: 1 }, r.name + ' entrou no clã.')), btn('RECUSAR', 'alt', act('clanAnswer', { uid: r.uid, accept: 0 }, 'Pedido recusado.'))); rq.append(row); });
      host.append(rq);
    }
    const mem = el('section', 'ap-card'); mem.append(el('h2', 'ap-h', { innerHTML: '<i>👥</i>Membros' }));
    data.members.forEach(m => {
      const row = el('div', 'cl-row'), me = svc.myName && m.name === svc.myName; const nm = el('b', '', { textContent: m.name + ' · Nv.' + m.lv }); const rl = el('span', 'cl-role r-' + m.role, { textContent: ROLE[m.role] }); row.append(nm, rl);
      const ac = el('span', 'cl-acts');
      if (m.role !== 'L' && staff && !(role === 'V' && m.role === 'V') && !me) ac.append(btn('EXPULSAR', 'alt', act('clanKick', { uid: m.uid }, m.name + ' foi expulso.'), true));
      if (role === 'L' && m.role !== 'L') {
        ac.append(btn(m.role === 'V' ? 'REBAIXAR' : 'PROMOVER', 'alt', act('clanRole', { uid: m.uid, role: m.role === 'V' ? 'M' : 'V' }, 'Cargo alterado.')));
        ac.append(btn('LÍDER', 'alt', act('clanTransfer', { uid: m.uid }, 'Liderança passada para ' + m.name + '.'), true));
      }
      row.append(ac); mem.append(row);
    });
    host.append(mem);
    const opt = el('section', 'ap-card'); const ob = el('div', 'cl-opts');
    if (role === 'L') {
      let emb = cl.emblem; const ds = el('input', 'ap-in', { type: 'text', maxLength: 80, value: cl.descr || '', placeholder: 'Descrição do clã', autocomplete: 'off' }); ds.addEventListener('keydown', e => e.stopPropagation()); ds.addEventListener('keyup', e => e.stopPropagation());
      opt.append(el('h2', 'ap-h', { innerHTML: '<i>⚙️</i>Editar clã' }), ds, emblemPicker(emb, i => { emb = i; }), btn('SALVAR', 'gold wide', async () => { await call('clanEdit', { descr: ds.value, emblem: emb }); say('Clã atualizado.', true); await load(); }));
    }
    if (role === 'L') ob.append(btn('DISSOLVER CLÃ', 'alt', async () => { await call('clanDisband'); say('Clã dissolvido.', true); await load(); }, true));
    ob.append(btn('SAIR DO CLÃ', 'alt', async () => { await call('clanLeave'); say('Você saiu do clã.', true); await load(); }, true));
    opt.append(ob); host.append(opt);
  }

  /* ── BUSCAR ── */
  function findTab(host) {
    const c = el('section', 'ap-card'); c.append(el('h2', 'ap-h', { innerHTML: '<i>🔎</i>Buscar clãs' }));
    const q = el('input', 'ap-in', { type: 'search', maxLength: 20, placeholder: 'Nome ou TAG do clã', autocomplete: 'off', ariaLabel: 'Buscar clã' }), list = el('div', 'ap-list'); c.append(q, list); host.append(c);
    q.addEventListener('keydown', e => e.stopPropagation()); q.addEventListener('keyup', e => e.stopPropagation());
    const have = !!(data && data.clan); let seq = 0, timer = 0;
    const run = async () => {
      const my = ++seq; let r; try { r = await call('clanSearch', { q: q.value }); } catch (e) { list.replaceChildren(el('p', 'ap-note', { textContent: e.message })); return; } if (my !== seq || !alive) return;
      list.replaceChildren(); if (!r.clans.length) list.append(el('p', 'ap-note', { textContent: 'Nenhum clã encontrado.' }));
      r.clans.forEach(k => { const row = el('div', 'cl-row'); const t = el('div', 'cl-tt'); t.append(el('b', '', { textContent: '[' + k.tag + '] ' + k.name }), el('small', '', { textContent: k.n + '/' + k.max + ' membros' + (k.descr ? ' · ' + k.descr : '') }));
        row.append(emblem(k.emblem, 40), t);
        if (!have) row.append(btn(k.asked ? 'PEDIDO ENVIADO' : 'PEDIR ENTRADA', k.asked ? 'alt' : 'gold', async () => { if (k.asked) return; await call('clanRequest', { id: k.id }); say('Pedido enviado para ' + k.name + '!', true); run(); }));
        list.append(row); });
    };
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); }); if (have) host.append(el('p', 'ap-note', { textContent: 'Você já está em um clã. Saia dele para pedir entrada em outro.' })); run();
  }

  /* ── CHAT ── */
  function chatTab(host) {
    if (!data || !data.clan) { host.append(el('p', 'ap-note', { textContent: 'Entre em um clã para usar o chat do clã.' })); return; }
    const c = el('section', 'ap-card'); c.append(el('h2', 'ap-h', { innerHTML: '<i>💬</i>Chat do clã [' + data.clan.tag + ']' }));
    const log = el('div', 'cl-log'), row = el('div', 'cl-send'), inp = el('input', 'ap-in', { type: 'text', maxLength: 140, placeholder: 'Mensagem para o clã…', autocomplete: 'off', enterKeyHint: 'send' }), sb = el('button', 'ap-btn gold', { type: 'button', textContent: 'ENVIAR' });
    row.append(inp, sb); c.append(log, row); host.append(c);
    const seen = new Set(), add = m => { if (m.id != null && seen.has(m.id)) return; if (m.id != null) seen.add(m.id); const r = el('div', 'cl-msg'); r.append(el('span', 'cl-role r-' + (m.role || 'M'), { textContent: ROLE[m.role] || 'MEMBRO' }), el('b', '', { textContent: m.name + ': ' }), document.createTextNode(m.text)); const near = log.scrollHeight - log.scrollTop - log.clientHeight < 60; log.append(r); while (log.children.length > 80) log.firstChild.remove(); if (near) log.scrollTop = log.scrollHeight; };
    call('clanChatList').then(r => { if (!alive || tab !== 'chat') return; log.replaceChildren(); r.msgs.forEach(add); log.scrollTop = log.scrollHeight; }).catch(e => say(e.message, false));
    const on = m => { if (tab === 'chat') add(m); }; svc.on('clanchat', on); tabOff = () => svc.off('clanchat', on);
    const send = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; try { await call('clanChat', { text: t }); } catch (e) { say(e.message, false); inp.value = t; } };
    sb.addEventListener('click', send); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); send(); } }); inp.addEventListener('keyup', e => e.stopPropagation());
  }

  /* ── RANKING ── */
  function rankTab(host) {
    const c = el('section', 'ap-card'); c.append(el('h2', 'ap-h', { innerHTML: '<i>🏆</i>Ranking de clãs' })); const list = el('div', 'ap-list'); c.append(list, el('p', 'ap-note', { textContent: 'Pontuação = XP somado de todos os membros.' })); host.append(c);
    call('clanRank').then(r => { if (!alive || tab !== 'rank') return; if (!r.ranking.length) list.append(el('p', 'ap-note', { textContent: 'Ainda não há clãs no ranking.' }));
      r.ranking.forEach(k => { const row = el('div', 'cl-row' + (data && data.clan && data.clan.id === k.id ? ' mine' : '')); const t = el('div', 'cl-tt'); t.append(el('b', '', { textContent: '[' + k.tag + '] ' + k.name }), el('small', '', { textContent: k.n + ' membros · ' + nf(k.xp) + ' XP' }));
        row.append(el('span', 'cl-pos p' + k.pos, { textContent: '#' + k.pos }), emblem(k.emblem, 40), t); list.append(row); }); }).catch(e => say(e.message, false));
  }

  let tabOff = null;
  function render() {
    if (tabOff) { tabOff(); tabOff = null; } body.replaceChildren(); badge.textContent = (data && data.clan) ? '[' + data.clan.tag + '] ' + ROLE[data.role] : '';
    Object.entries(tb).forEach(([id, b]) => b.classList.toggle('on', id === tab));
    if (tab === 'me') meTab(body); else if (tab === 'find') findTab(body); else if (tab === 'chat') chatTab(body); else rankTab(body);
  }
  const refresh = () => { if (alive) load(); };
  svc.on('clanrefresh', refresh); svc.on('clan', refresh); offs.push(() => { svc.off('clanrefresh', refresh); svc.off('clan', refresh); });
  load();
  return () => { alive = false; if (tabOff) tabOff(); offs.forEach(f => f()); };
} });
})();
