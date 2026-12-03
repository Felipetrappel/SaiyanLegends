/* COMUNIDADE: Discord oficial, redes sociais e comunidades parceiras. SL.Community.view() devolve o bloco usado na aba Sobre e na tela 'social'. */
(function () {
  'use strict';
  window.SL = window.SL || {};
  const LINKS = {
    discord: 'https://discord.gg/7dU8DCz8Dw',
    instagram: 'https://www.instagram.com/felipedzn1?bqrl=MXRsbG4yNm56dDJoeQ==',
    tiktok: 'https://www.tiktok.com/@felipedzn1',
    shonen: 'https://discord.gg/y3MXjhHfrc',
    zenith: 'https://discord.gg/hw4TwjGA4B'
  };
  const ICON = {   // ícones de marca em SVG (cor herdada)
    discord: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.32 4.37A19.8 19.8 0 0 0 15.43 2.9l-.23.46c-1.8-.27-3.6-.27-5.4 0l-.23-.46a19.7 19.7 0 0 0-4.9 1.47C1.57 9 .73 13.5 1.15 17.93a19.9 19.9 0 0 0 6 3l1.3-2.1c-.7-.26-1.37-.6-2-.99l.5-.4c3.85 1.8 8.04 1.8 11.85 0l.5.4c-.63.4-1.3.73-2 .99l1.3 2.1a19.8 19.8 0 0 0 6-3c.5-5.14-.85-9.6-3.28-13.56ZM8.68 15.2c-1.15 0-2.1-1.06-2.1-2.35s.93-2.36 2.1-2.36 2.12 1.06 2.1 2.36c0 1.3-.93 2.35-2.1 2.35Zm6.64 0c-1.15 0-2.1-1.06-2.1-2.35s.93-2.36 2.1-2.36 2.12 1.06 2.1 2.36c0 1.3-.92 2.35-2.1 2.35Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="slig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fd5949"/><stop offset=".5" stop-color="#d6249f"/><stop offset="1" stop-color="#285AEB"/></linearGradient></defs><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke="url(#slig)" stroke-width="2.2"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="url(#slig)" stroke-width="2.2"/><circle cx="17.3" cy="6.7" r="1.35" fill="#d6249f"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25f4ee" transform="translate(-.9 .7)" d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .8.1V9.1a6.2 6.2 0 1 0 5.4 6.1V8.6a7.6 7.6 0 0 0 4.4 1.4V6.7A4.4 4.4 0 0 1 16.6 2Z"/><path fill="#fe2c55" transform="translate(.9 -.5)" d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .8.1V9.1a6.2 6.2 0 1 0 5.4 6.1V8.6a7.6 7.6 0 0 0 4.4 1.4V6.7A4.4 4.4 0 0 1 16.6 2Z"/><path fill="#fff" d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .8.1V9.1a6.2 6.2 0 1 0 5.4 6.1V8.6a7.6 7.6 0 0 0 4.4 1.4V6.7A4.4 4.4 0 0 1 16.6 2Z"/></svg>'
  };
  const open = url => { try { const w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url; } catch (_) { location.href = url; } };
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const sec = (title, ...kids) => { const s = el('section', 'cm-sec'); s.append(el('h3', 'cm-h', title), ...kids); return s; };
  const go = (node, url) => { node.addEventListener('click', () => open(url)); node.setAttribute('role', 'link'); node.title = url; return node; };
  const btn = (label, url, cls) => { const b = el('button', 'cm-btn ' + (cls || ''), label); b.type = 'button'; return go(b, url); };
  const card = (img, name, sub, label, url, big) => {
    const c = el('div', 'cm-card' + (big ? ' big' : '')), im = el('img', 'cm-logo'); im.src = img; im.alt = name; im.draggable = false; go(im, url); im.style.cursor = 'pointer';
    const t = el('div', 'cm-t'); t.append(el('b', '', name), el('small', '', sub), btn(label, url, 'dc')); c.append(im, t); return c;
  };
  const soc = (kind, name, handle, url) => {
    const r = el('div', 'cm-soc'), ic = el('button', 'cm-ico ' + kind, ICON[kind]); ic.type = 'button'; ic.setAttribute('aria-label', name); go(ic, url);
    const t = el('div', 'cm-t'); t.append(el('b', '', name), el('small', '', handle)); r.append(ic, t, btn('ABRIR', url, kind)); return r;
  };
  SL.Community = {
    LINKS,
    view() {
      const w = el('div', 'cm');
      w.append(
        sec('DISCORD OFICIAL DA COMUNIDADE', card('assets/community/galaxy.jpg', 'GALAXY COMMUNITY', 'Servidor oficial', 'ENTRAR NO DISCORD', LINKS.discord, true)),
        sec('REDES SOCIAIS', soc('instagram', 'Instagram', '@felipedzn1', LINKS.instagram), soc('tiktok', 'TikTok', '@felipedzn1', LINKS.tiktok)),
        sec('COMUNIDADES PARCEIRAS', (() => { const g = el('div', 'cm-grid'); g.append(card('assets/community/shonen.jpg', 'Shonen Versus Community', 'Comunidade parceira', 'ENTRAR NO DISCORD', LINKS.shonen), card('assets/community/zenith.jpg', 'Zenith Community', 'Comunidade parceira', 'ENTRAR NO DISCORD', LINKS.zenith)); return g; })()));
      return w;
    }
  };
  /* tela "Redes" (botões Discord/YouTube do menu quando não há link direto) */
  if (window.SaiyanMenu && SaiyanMenu.screens) SaiyanMenu.screens.register('social', { title: 'Comunidade', build(p) {
    p.append(SL.Community.view()); const b = el('button', 'cm-btn', 'VOLTAR'); b.type = 'button'; b.addEventListener('click', () => SaiyanMenu.screens.close()); p.append(b); return () => {};
  } });
})();
