/* PAINEL ADMINISTRATIVO (DEV/ADM): abas Cargos · Códigos · Logs. A tela só ajuda: TODA regra é validada no servidor (cloudflare/admin.js),
 * que identifica a conta pela sessão e lê o cargo atual no banco a cada pedido. */
(() => {
'use strict';
const M = window.SaiyanMenu, S = M && M.screens, svc = window.SaiyanGame && SaiyanGame.service; if (!S || !svc) return;
const el = (t, c = '', p = {}) => Object.assign(document.createElement(t), c ? { className: c, ...p } : p);
const can = () => !!svc.canGenCodes;
const ROLES = ['YT', 'CM', 'GM', 'ADM', 'DEV'], RANK = { '': 0, YT: 1, CM: 2, GM: 3, ADM: 4, DEV: 5 };
const nf = n => Number(n || 0).toLocaleString('pt-BR');
const pad = n => String(n).padStart(2, '0');
const fdate = t => { const d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const chip = r => { const s = el('span', 'ap-role r-' + (r || 'none'), { textContent: r || 'SEM CARGO' }); return s; };
const copy = async text => { try { await navigator.clipboard.writeText(text); return true; } catch (_) { const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); return ok; } };
window.SLAdminPanel = { can, open: tab => { if (can()) { SLAdminPanel.tab = tab || SLAdminPanel.tab || 'roles'; S.open('admin'); } } };

S.register('admin', { title: 'Painel administrativo', sticky: true, noFocus: true, build(p) {
  p.classList.add('apwrap');
  if (!can()) { setTimeout(() => S.close(), 0); return () => {}; }
  let myRole = '', tab = SLAdminPanel.tab || 'roles', alive = true;
  const root = el('div', 'ap'), head = el('header', 'ap-head'), badge = el('span', 'ap-badge', { textContent: svc.myTag || '' });
  const logo = el('div', 'ap-logo'); logo.append(el('img', '', { src: 'assets/ui/adm.png', alt: '', draggable: false }), (() => { const t = el('div', 'ap-brand'); t.append(el('b', '', { textContent: 'SAIYAN LEGENDS' }), el('small', '', { textContent: 'O N L I N E' })); return t; })());
  const x = el('button', 'ap-x', { type: 'button', textContent: '✕', ariaLabel: 'Fechar' }); x.addEventListener('click', () => S.close());
  head.append(logo, badge, x);
  const title = el('h1', 'ap-title'), tabs = el('nav', 'ap-tabs'), body = el('div', 'ap-body'), foot = el('div', 'ap-foot');
  const TABS = [['roles', '👥', 'Cargos', 'Gerenciar cargos'], ['codes', '🎟', 'Códigos', 'Gerar código'], ['logs', '📄', 'Logs', 'Logs']];
  const tbtn = {};
  TABS.forEach(([id, ic, name]) => { const b = el('button', 'ap-tab', { type: 'button' }); b.append(el('i', '', { textContent: ic }), el('span', '', { textContent: name })); b.addEventListener('click', () => go(id)); tbtn[id] = b; tabs.append(b); });
  root.append(head, title, tabs, body, foot); p.append(root);
  const say = (host, t, ok) => { host.textContent = t || ''; host.className = 'ap-msg ' + (t ? (ok ? 'ok' : 'bad') : ''); };
  const call = (op, d) => svc.adm(op, d);
  const gone = e => { if (/Sem permiss|Sess[ãa]o expirada/i.test(e.message || '')) { setTimeout(() => S.close(), 1200); } };

  /* ─────────── CARGOS ─────────── */
  function rolesTab(host) {
    const wrap = el('div', 'ap-cols'), left = el('section', 'ap-card'), right = el('section', 'ap-card'), msg = el('div', 'ap-msg');
    left.append(el('h2', 'ap-h', { innerHTML: '<i>👥</i>Gerenciar cargos' }));
    const q = el('input', 'ap-in ap-search', { type: 'search', placeholder: 'Nome ou ID do jogador', autocomplete: 'off', maxLength: 32, ariaLabel: 'Pesquisar jogador' });
    const list = el('div', 'ap-list'); left.append(q, list);
    const ed = el('div', 'ap-editor'); right.append(ed); wrap.append(left, right); host.append(wrap, msg);
    let sel = null, pick = null, timer = 0, seq = 0;
    const renderEd = () => {
      ed.textContent = ''; if (!sel) { ed.append(el('p', 'ap-empty', { textContent: 'Pesquise e selecione um jogador para gerenciar o cargo.' })); return; }
      const self = sel.id === ((window.SLAuth || SL.Auth).user || {}).id;
      const top = el('div', 'ap-sel'); const who = el('div', 'ap-who'); who.append(el('b', '', { textContent: sel.name }), el('small', '', { textContent: 'ID ' + sel.id }));
      const cur = el('div', 'ap-cur'); cur.append(el('span', '', { textContent: 'Cargo atual: ' }), chip(sel.tag)); top.append(el('i', 'ap-ava', { textContent: '👥' }), who, cur);
      ed.append(top, el('h3', 'ap-h2', { textContent: 'Selecionar novo cargo' }));
      const needDev = RANK[sel.tag] >= RANK.ADM || self, row = el('div', 'ap-roles');
      ROLES.forEach(r => { const b = el('button', 'ap-rb r-' + r + (pick === r ? ' on' : ''), { type: 'button', textContent: r }); const locked = myRole !== 'DEV' && (RANK[r] >= RANK.ADM || needDev); if (locked) { b.classList.add('lock'); b.title = 'Apenas DEV gerencia cargos ADM e DEV.'; } b.addEventListener('click', () => { if (locked) { say(msg, 'Apenas DEV gerencia cargos ADM e DEV (e o próprio cargo).', false); return; } pick = r === sel.tag ? null : r; say(msg, ''); renderEd(); }); row.append(b); });
      ed.append(row);
      const prev = el('div', 'ap-prev'); prev.append(el('span', '', { textContent: 'Prévia: ' }));
      if (pick === null) prev.append(el('em', '', { textContent: 'nenhuma mudança' })); else { prev.append(chip(sel.tag), el('span', 'ap-arrow', { textContent: '→' }), chip(pick === '' ? '' : pick)); }
      ed.append(prev);
      const acts = el('div', 'ap-acts'), save = el('button', 'ap-btn gold', { type: 'button', innerHTML: '<i>✔</i> Salvar alteração' }), rem = el('button', 'ap-btn alt', { type: 'button', innerHTML: '<i>🗑</i> Remover cargo' });
      rem.disabled = !sel.tag || (myRole !== 'DEV' && needDev); save.disabled = pick === null;
      acts.append(save, rem); ed.append(acts);
      const conf = el('div', 'ap-conf'); ed.append(conf);
      const confirm = to => { conf.textContent = ''; const t = el('p', '', { innerHTML: 'Confirmar mudança de cargo de <b></b>: ' }); t.querySelector('b').textContent = sel.name; t.append(chip(sel.tag), el('span', 'ap-arrow', { textContent: '→' }), chip(to)); const ok = el('button', 'ap-btn gold', { type: 'button', textContent: 'Confirmar' }), no = el('button', 'ap-btn alt', { type: 'button', textContent: 'Cancelar' });
        no.addEventListener('click', () => { conf.textContent = ''; });
        ok.addEventListener('click', async () => { ok.disabled = no.disabled = true; try { const r = await call('admRole', { uid: sel.id, role: to }); sel.tag = r.to; pick = null; say(msg, r.name + ': ' + (r.from || 'Sem cargo') + ' → ' + (r.to || 'Sem cargo') + ' salvo.', true); renderEd(); search(); } catch (e) { say(msg, e.message || 'Erro ao salvar.', false); gone(e); ok.disabled = no.disabled = false; } });
        conf.append(t, ok, no); };
      save.addEventListener('click', () => { if (pick !== null) confirm(pick); });
      rem.addEventListener('click', () => { pick = ''; renderEd(); confirm(''); });
      ed.append(el('p', 'ap-note', { textContent: 'ⓘ Apenas DEV gerencia cargos ADM e DEV.' }));
    };
    const search = async () => {
      const v = q.value.trim(), my = ++seq; if (!v) { list.textContent = ''; return; }
      try { const r = await call('admSearch', { q: v }); if (my !== seq || !alive) return; list.textContent = ''; if (!r.players.length) list.append(el('p', 'ap-empty', { textContent: 'Nenhum jogador encontrado.' }));
        r.players.forEach(pl => { const b = el('button', 'ap-pl' + (sel && sel.id === pl.id ? ' on' : ''), { type: 'button' }); const w = el('div', 'ap-who'); w.append(el('b', '', { textContent: pl.name }), el('small', '', { textContent: 'ID ' + pl.id })); b.append(el('i', 'ap-ava', { textContent: '👥' }), w, chip(pl.tag)); b.addEventListener('click', () => { sel = { ...pl }; pick = null; say(msg, ''); renderEd(); [...list.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); }); list.append(b); }); }
      catch (e) { say(msg, e.message || 'Erro na busca.', false); gone(e); }
    };
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 280); });
    renderEd(); setTimeout(() => { try { q.focus({ preventScroll: true }); } catch (_) {} }, 60);
  }

  /* ─────────── CÓDIGOS ─────────── */
  function codesTab(host) {
    const wrap = el('div', 'ap-cols'), form = el('section', 'ap-card'), listC = el('section', 'ap-card'), msg = el('div', 'ap-msg');
    form.append(el('h2', 'ap-h', { innerHTML: '<i>🎟</i>Gerar código' }));
    const field = (ico, label, input) => { const r = el('label', 'ap-f'); r.append(el('span', 'ap-fl', { innerHTML: '<i>' + ico + '</i>' }), el('span', 'ap-ft', { textContent: label }), input); return r; };
    const num = (ph, list) => { const i = el('input', 'ap-in', { type: 'number', min: 0, step: 1, inputMode: 'numeric', placeholder: ph || '0' }); if (list) { const id = 'apdl-' + list[0]; i.setAttribute('list', id); const dl = el('datalist'); dl.id = id; list[1].forEach(v => dl.append(el('option', '', { value: v }))); form.append(dl); } return i; };
    const vip = num('0', ['vip', [1, 3, 7, 15, 30, 90, 365]]), gold = num('0', ['gold', [500, 1000, 1500, 5000, 10000, 50000]]), gems = num('0', ['gems', [10, 50, 100, 500, 1000]]), xp = num('0', ['xp', [100, 200, 500, 1000, 5000]]);
    const max = el('input', 'ap-in', { type: 'number', min: 1, step: 1, inputMode: 'numeric', placeholder: '100', value: 100 }), until = el('input', 'ap-in', { type: 'datetime-local' }), custom = el('input', 'ap-in', { type: 'text', maxLength: 32, placeholder: 'Opcional — ex.: NATAL2026', autocomplete: 'off', autocapitalize: 'characters' });
    const d = new Date(Date.now() + 7 * 86400000); d.setHours(23, 59, 0, 0); until.value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    const grid = el('div', 'ap-fgrid'); grid.append(field('👑', 'VIP (dias)', vip), field('🪙', 'Moedas', gold), field('💎', 'Diamantes', gems), field('✨', 'XP', xp));
    const gen = el('button', 'ap-btn gold wide', { type: 'button', innerHTML: '<i>🎟</i> Gerar código' }), res = el('div', 'ap-res');
    form.append(grid, el('div', 'ap-sep'), field('👥', 'Limite de resgates', max), field('📅', 'Válido até', until), field('🔤', 'Código (opcional)', custom), gen, res);
    listC.append(el('h2', 'ap-h', { innerHTML: '<i>📋</i>Códigos ativos' })); const list = el('div', 'ap-list codes'); listC.append(list);
    wrap.append(form, listC); host.append(wrap, msg);
    const rewards = c => { const a = []; if (c.vipDays) a.push('👑 ' + c.vipDays + (c.vipDays === 1 ? ' dia' : ' dias')); if (c.gold) a.push('🪙 ' + nf(c.gold)); if (c.gems) a.push('💎 ' + nf(c.gems)); if (c.xp) a.push('✨ ' + nf(c.xp) + ' XP'); return a; };
    const load = async () => { try { const r = await call('admCodeList', {}); if (!alive) return; list.textContent = ''; if (!r.codes.length) list.append(el('p', 'ap-empty', { textContent: 'Nenhum código ativo.' }));
      r.codes.forEach(c => { const card = el('div', 'ap-code' + (c.expired || c.used >= c.maxUses ? ' off' : '')), top = el('div', 'ap-ctop'); top.append(el('b', 'ap-cn', { textContent: c.code }), el('span', 'ap-uses', { textContent: c.used + ' de ' + nf(c.maxUses) + ' resgates' }));
        const rw = el('div', 'ap-rw'); rewards(c).forEach(t => rw.append(el('span', '', { textContent: t })));
        const st = c.expired ? 'Vencido em ' : 'Válido até '; const meta = el('small', 'ap-meta', { textContent: st + fdate(c.expires) + (c.by ? ' · por ' + c.by : '') });
        const bt = el('div', 'ap-cacts'), cp = el('button', 'ap-btn mini gold', { type: 'button', textContent: 'Copiar' }), del = el('button', 'ap-btn mini alt', { type: 'button', textContent: 'Excluir' });
        cp.addEventListener('click', async () => { cp.textContent = (await copy(c.code)) ? 'Copiado ✔' : 'Copie manualmente'; setTimeout(() => { cp.textContent = 'Copiar'; }, 1500); });
        del.addEventListener('click', () => { if (del.dataset.arm !== '1') { del.dataset.arm = '1'; del.textContent = 'Confirmar exclusão'; setTimeout(() => { del.dataset.arm = ''; del.textContent = 'Excluir'; }, 3500); return; } del.disabled = true; call('admCodeDelete', { code: c.code }).then(() => { say(msg, 'Código ' + c.code + ' excluído. O histórico continua nos logs.', true); load(); }, e => { say(msg, e.message, false); gone(e); del.disabled = false; }); });
        bt.append(cp, del); card.append(top, rw, meta, bt); list.append(card); }); } catch (e) { list.textContent = ''; list.append(el('p', 'ap-empty', { textContent: e.message || 'Erro ao listar.' })); gone(e); } };
    let busy = false;
    gen.addEventListener('click', async () => { if (busy) return; busy = true; gen.disabled = true; res.textContent = ''; say(msg, '');
      try { const ts = until.value ? new Date(until.value).getTime() : NaN;
        const r = await call('admCodeCreate', { vipDays: vip.value, gold: gold.value, gems: gems.value, xp: xp.value, maxUses: max.value, expires: ts, code: custom.value });
        res.textContent = ''; const box = el('div', 'ap-made'); box.append(el('small', '', { textContent: 'Código gerado' }), el('b', '', { textContent: r.code }));
        const cp = el('button', 'ap-btn gold', { type: 'button', innerHTML: '<i>📋</i> Copiar código' }); cp.addEventListener('click', async () => { cp.textContent = (await copy(r.code)) ? 'Copiado ✔' : 'Selecione e copie manualmente'; }); box.append(cp); res.append(box);
        custom.value = ''; load(); } catch (e) { say(msg, e.message || 'Erro ao gerar.', false); gone(e); }
      busy = false; gen.disabled = false; });
    load();
  }

  /* ─────────── LOGS (somente leitura) ─────────── */
  function logsTab(host) {
    const lock = el('div', 'ap-lock', { innerHTML: '<i>🔒</i> Somente leitura' }), list = el('div', 'ap-logs'), more = el('button', 'ap-btn alt wide', { type: 'button', textContent: 'Carregar mais' }), msg = el('div', 'ap-msg');
    host.append(lock, list, more, msg); let last = 0, busy = false;
    const who = (l, pre) => { const t = el('div', 'ap-lr'); t.append(el('span', '', { textContent: pre })); if (l) t.append(el('b', '', { textContent: l.name }), el('span', 'ap-id', { textContent: ' · #' + l.id })); else t.append(el('b', 'ap-none', { textContent: 'Sem jogador específico' })); return t; };
    const KIND = { gold: 'moedas', gems: 'diamantes', xp: 'XP', vip: 'dias de VIP', level: 'nível' };
    const card = l => { const d = l.detail || {}; let cls = 'x', ttl = l.type, det = null;
      if (l.type === 'role_changed') { const f = d.from || '', t = d.to || ''; cls = 'role'; ttl = !f ? 'Cargo atribuído' : !t ? 'Cargo removido' : 'Cargo alterado'; det = el('div', 'ap-lchg'); det.append(chip(f), el('span', 'ap-arrow', { textContent: '→' }), chip(t)); }
      else if (l.type === 'code_created') { cls = 'code'; ttl = 'Código gerado'; det = el('div', 'ap-ld'); det.append(el('span', '', { textContent: 'Código: ' }), el('b', 'ap-gold', { textContent: d.code }), el('span', '', { textContent: ' — ' + [d.vipDays && d.vipDays + 'd VIP', d.gold && nf(d.gold) + ' moedas', d.gems && nf(d.gems) + ' diamantes', d.xp && nf(d.xp) + ' XP'].filter(Boolean).join(', ') + ' · ' + nf(d.maxUses) + ' resgates · até ' + fdate(d.expires) })); }
      else if (l.type === 'code_redeemed') { cls = 'redeem'; ttl = 'Código resgatado'; det = el('div', 'ap-ld'); det.append(el('span', '', { textContent: 'Código: ' }), el('b', 'ap-gold', { textContent: d.code })); }
      else if (l.type === 'code_deleted') { cls = 'del'; ttl = 'Código excluído'; det = el('div', 'ap-ld'); det.append(el('span', '', { textContent: 'Código: ' }), el('b', 'ap-gold', { textContent: d.code }), el('span', '', { textContent: ' · ' + d.used + ' de ' + nf(d.maxUses) + ' usados' })); }
      else if (l.type === 'reward_granted') { cls = 'rw'; ttl = 'Recompensa concedida'; det = el('div', 'ap-ld'); const k = d.kind, a = d.amount; det.append(el('b', 'ap-cyan', { textContent: (k === 'vip' ? a + ' dias de VIP' : (typeof a === 'number' ? nf(a) : a) + ' ' + (KIND[k] || k)) }), d.code ? el('span', '', { textContent: ' · código ' + d.code }) : el('span', '', { textContent: d.via === 'chat' ? ' · comando do chat' : '' })); }
      const c = el('article', 'ap-log l-' + cls), h = el('div', 'ap-lh'); h.append(el('b', '', { textContent: ttl }), el('time', '', { textContent: fdate(l.at) })); c.append(h);
      if (det) c.append(det); c.append(who(l.actor, l.type === 'code_redeemed' ? 'Por: ' : 'Por: '));
      if (l.type !== 'code_created' && l.type !== 'code_deleted') c.append(who(l.target, l.type === 'role_changed' || l.type === 'reward_granted' ? 'Alvo: ' : 'Conta: ')); else c.append(who(null, 'Alvo: '));
      return c; };
    const load = async reset => { if (busy) return; busy = true; try { const r = await call('admLogs', { before: reset ? 0 : last, limit: 40 }); if (!alive) return; if (reset) list.textContent = ''; r.logs.forEach(l => { list.append(card(l)); last = l.id; }); if (!list.children.length) list.append(el('p', 'ap-empty', { textContent: 'Nenhum registro ainda.' })); more.hidden = !r.more; } catch (e) { say(msg, e.message || 'Erro ao carregar os logs.', false); gone(e); } busy = false; };
    more.addEventListener('click', () => load(false)); load(true);
  }

  function go(id) {
    tab = SLAdminPanel.tab = id; Object.entries(tbtn).forEach(([k, b]) => b.classList.toggle('on', k === id)); title.textContent = '';
    const t = TABS.find(a => a[0] === id); title.append(el('i', '', { textContent: id === 'roles' ? '' : t[1] }), document.createTextNode(id === 'roles' ? 'Painel administrativo' : t[3]));
    body.textContent = ''; ({ roles: rolesTab, codes: codesTab, logs: logsTab })[id](body);
  }
  const fl = el('p', 'ap-note'); foot.append(fl);
  call('admWho', {}).then(r => { myRole = r.role || ''; badge.textContent = myRole || svc.myTag || ''; badge.className = 'ap-badge r-' + (myRole || 'none'); if (!myRole) { setTimeout(() => S.close(), 800); return; } fl.textContent = myRole === 'DEV' ? 'DEV: acesso total aos cargos.' : 'ADM: gerencia YT, CM e GM.'; go(tab); }, () => { go(tab); });
  const off = svc.on && svc.on('status', () => { if (!can()) S.close(); });
  p.addEventListener('keydown', e => { if (e.key === 'Escape') S.close(); e.stopPropagation(); }); p.addEventListener('keyup', e => e.stopPropagation());
  return () => { alive = false; try { off && off(); } catch (_) {} };
} });

/* atalho no menu principal: só existe para DEV/ADM */
(() => { let pill = null; const sync = () => { const root = M.root; if (!root) return; if (can() && !pill) { pill = el('button', 'ap-pill', { type: 'button', innerHTML: '<img src="assets/ui/adm.png" alt="" draggable="false"><span>Painel administrativo</span>' }); pill.addEventListener('click', () => SLAdminPanel.open('roles')); (root.querySelector('.mv2-stage') || root).append(pill); pill.title = 'Painel administrativo'; pill.ariaLabel = 'Painel administrativo'; } else if (!can() && pill) { pill.remove(); pill = null; } };
  if (svc.on) svc.on('status', sync); setTimeout(sync, 500); setInterval(sync, 4000); })();
/* o botão antigo "Gerador de códigos" agora abre a aba Códigos do painel */
window.SLCodeGen = { can, open: () => SLAdminPanel.open('codes') };
})();
