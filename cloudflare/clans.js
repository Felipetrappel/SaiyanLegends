/* SISTEMA DE CLÃS — regras do SERVIDOR. Funciona sobre qualquer banco com a interface do Cloudflare D1.
 * - Um jogador (conta) pertence a no máximo UM clã (clan_members.uid é chave primária).
 * - Cargos: L = Líder (1 por clã) · V = Vice (até MAXV) · M = Membro.
 * - Entrada: o jogador envia um PEDIDO; Líder/Vice aprovam ou recusam.
 * - Tudo é conferido aqui (o cargo é lido do banco a cada operação); a tela do jogo só mostra o resultado.
 */
const user = m => Object.assign(new Error(m), { user: true });
const fail = m => { throw user(m); };
export const MAX_MEMBERS = 50, MAX_VICES = 3, MAX_REQS = 5, CHAT_KEEP = 60;
const DDL = [
  'CREATE TABLE IF NOT EXISTS clans (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_lc TEXT NOT NULL UNIQUE, tag TEXT NOT NULL, tag_lc TEXT NOT NULL UNIQUE, emblem INTEGER NOT NULL DEFAULT 0, descr TEXT NOT NULL DEFAULT \'\', created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS clan_members (uid TEXT PRIMARY KEY, clan_id INTEGER NOT NULL, role TEXT NOT NULL DEFAULT \'M\', name TEXT NOT NULL, joined INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS clan_members_clan ON clan_members (clan_id)',
  'CREATE TABLE IF NOT EXISTS clan_reqs (uid TEXT NOT NULL, clan_id INTEGER NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, clan_id))',
  'CREATE TABLE IF NOT EXISTS clan_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, clan_id INTEGER NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT \'M\', text TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS clan_chat_clan ON clan_chat (clan_id, id)'
];
const inited = new WeakMap();
export function initClans(db) {
  if (!inited.has(db)) inited.set(db, (async () => { for (const q of DDL) await db.prepare(q).run(); })().catch(e => { inited.delete(db); throw e; }));
  return inited.get(db);
}
const ch = r => (r && r.meta && r.meta.changes) | 0;
const lvOf = xp => Math.floor(Math.sqrt(Math.max(0, +xp || 0) / 100));
const cleanName = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const NAME_RE = /^[\p{L}\p{N} _-]{3,20}$/u, TAG_RE = /^[A-Z0-9]{2,4}$/;
const EMBLEMS = 23;

async function mine(db, uid) {
  return db.prepare('SELECT m.role, m.clan_id, c.name, c.tag, c.emblem, c.descr, c.created FROM clan_members m JOIN clans c ON c.id = m.clan_id WHERE m.uid = ?1').bind(String(uid)).first();
}
const needClan = async (db, uid) => (await mine(db, uid)) || fail('Você não está em um clã.');
const isStaff = r => r.role === 'L' || r.role === 'V';

/* tag do clã de uma conta ('' se não tem) — usada ao entrar no jogo */
export async function clanTagOf(db, uid) {
  await initClans(db); const r = await db.prepare('SELECT c.tag, c.name, m.role FROM clan_members m JOIN clans c ON c.id = m.clan_id WHERE m.uid = ?1').bind(String(uid)).first();
  return r ? { tag: r.tag, name: r.name, role: r.role } : null;
}
export async function memberIds(db, clanId) { return ((await db.prepare('SELECT uid FROM clan_members WHERE clan_id = ?1').bind(clanId).all()).results || []).map(r => String(r.uid)); }

/* meu clã: dados, membros (com nível/XP da conta), pedidos pendentes (só Líder/Vice) — ou, sem clã, meus pedidos enviados */
export async function me(db, actor) {
  await initClans(db); const m = await mine(db, actor.uid);
  if (!m) {
    const rq = ((await db.prepare('SELECT r.clan_id, c.name, c.tag, r.at FROM clan_reqs r JOIN clans c ON c.id = r.clan_id WHERE r.uid = ?1 ORDER BY r.at DESC').bind(String(actor.uid)).all()).results || []);
    return { clan: null, requests: rq.map(r => ({ id: r.clan_id, name: r.name, tag: r.tag, at: r.at })) };
  }
  const rows = ((await db.prepare("SELECT m.uid, m.name, m.role, m.joined, COALESCE(CAST(json_extract(p.progress, '$.xp') AS INTEGER), 0) xp FROM clan_members m LEFT JOIN players p ON p.id = 'a:' || m.uid WHERE m.clan_id = ?1").bind(m.clan_id).all()).results || []);
  const ord = { L: 0, V: 1, M: 2 };
  const members = rows.map(r => ({ uid: String(r.uid), name: r.name, role: r.role, joined: r.joined, xp: r.xp | 0, lv: lvOf(r.xp) })).sort((a, b) => ord[a.role] - ord[b.role] || b.xp - a.xp);
  let reqs = [];
  if (isStaff(m)) reqs = ((await db.prepare("SELECT r.uid, r.name, r.at, COALESCE(CAST(json_extract(p.progress, '$.xp') AS INTEGER), 0) xp FROM clan_reqs r LEFT JOIN players p ON p.id = 'a:' || r.uid WHERE r.clan_id = ?1 ORDER BY r.at").bind(m.clan_id).all()).results || []).map(r => ({ uid: String(r.uid), name: r.name, at: r.at, lv: lvOf(r.xp) }));
  let rank = 0; try { const rk = (await ranking(db, 500)).ranking.find(r => r.id === m.clan_id); rank = rk ? rk.pos : 0; } catch (_) {}
  return { clan: { rank, id: m.clan_id, name: m.name, tag: m.tag, emblem: m.emblem, descr: m.descr, created: m.created, max: MAX_MEMBERS, xp: members.reduce((a, b) => a + b.xp, 0) }, role: m.role, members, requests: reqs };
}

export async function search(db, actor, q) {
  await initClans(db); q = cleanName(q).toLowerCase().replace(/[%_]/g, '').slice(0, 20);
  const like = '%' + q + '%';
  const rows = ((await db.prepare("SELECT c.id, c.name, c.tag, c.emblem, c.descr, (SELECT COUNT(*) FROM clan_members m WHERE m.clan_id = c.id) n, EXISTS (SELECT 1 FROM clan_reqs r WHERE r.clan_id = c.id AND r.uid = ?2) asked FROM clans c WHERE (?1 = '%%' OR c.name_lc LIKE ?1 OR c.tag_lc LIKE ?1) ORDER BY n DESC, c.id LIMIT 30").bind(like, String(actor.uid)).all()).results || []);
  return { clans: rows.map(r => ({ id: r.id, name: r.name, tag: r.tag, emblem: r.emblem, descr: r.descr, n: r.n, max: MAX_MEMBERS, asked: !!r.asked })) };
}

export async function ranking(db, lim) {
  await initClans(db);
  const rows = ((await db.prepare("SELECT c.id, c.name, c.tag, c.emblem, COUNT(m.uid) n, COALESCE(SUM(CAST(json_extract(p.progress, '$.xp') AS INTEGER)), 0) xp FROM clans c JOIN clan_members m ON m.clan_id = c.id LEFT JOIN players p ON p.id = 'a:' || m.uid GROUP BY c.id ORDER BY xp DESC, n DESC, c.id LIMIT ?1").bind(Math.min(500, lim | 0 || 30)).all()).results || []);
  return { ranking: rows.map((r, i) => ({ pos: i + 1, id: r.id, name: r.name, tag: r.tag, emblem: r.emblem, n: r.n, xp: r.xp | 0, lv: lvOf(r.xp / Math.max(1, r.n)) })) };
}

export async function create(db, actor, d) {
  await initClans(db);
  const name = cleanName(d.name), tag = String(d.tag || '').toUpperCase().trim(), emblem = Math.max(0, Math.min(EMBLEMS - 1, (d.emblem | 0))), descr = cleanName(d.descr).slice(0, 80);
  if (!NAME_RE.test(name)) fail('Nome inválido: use de 3 a 20 letras, números, espaço, _ ou -.');
  if (!TAG_RE.test(tag)) fail('TAG inválida: use de 2 a 4 letras ou números.');
  if (await mine(db, actor.uid)) fail('Você já está em um clã. Saia dele antes de criar outro.');
  const now = Date.now();
  let id;
  try {
    const r = await db.prepare('INSERT INTO clans (name, name_lc, tag, tag_lc, emblem, descr, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)').bind(name, name.toLowerCase(), tag, tag.toLowerCase(), emblem, descr, now).run();
    id = r.meta && r.meta.last_row_id; if (!id) id = (await db.prepare('SELECT id FROM clans WHERE name_lc = ?1').bind(name.toLowerCase()).first()).id;
  } catch (e) { if (/UNIQUE/i.test(String(e && e.message))) { const t = await db.prepare('SELECT 1 x FROM clans WHERE tag_lc = ?1').bind(tag.toLowerCase()).first(); fail(t ? 'Esta TAG já está em uso.' : 'Já existe um clã com este nome.'); } throw e; }
  const ins = await db.prepare('INSERT OR IGNORE INTO clan_members (uid, clan_id, role, name, joined) VALUES (?1, ?2, \'L\', ?3, ?4)').bind(String(actor.uid), id, actor.name, now).run();
  if (!ch(ins)) { await db.prepare('DELETE FROM clans WHERE id = ?1').bind(id).run(); fail('Você já está em um clã.'); }
  await db.prepare('DELETE FROM clan_reqs WHERE uid = ?1').bind(String(actor.uid)).run();
  return { id, tag, name };
}

export async function request(db, actor, clanId) {
  await initClans(db); clanId = clanId | 0;
  if (await mine(db, actor.uid)) fail('Você já está em um clã.');
  const c = await db.prepare('SELECT id, name FROM clans WHERE id = ?1').bind(clanId).first(); if (!c) fail('Clã não encontrado.');
  const n = await db.prepare('SELECT COUNT(*) n FROM clan_members WHERE clan_id = ?1').bind(clanId).first(); if (n.n >= MAX_MEMBERS) fail('Este clã está cheio.');
  const cnt = await db.prepare('SELECT COUNT(*) n FROM clan_reqs WHERE uid = ?1').bind(String(actor.uid)).first(); if (cnt.n >= MAX_REQS) fail('Você já tem ' + MAX_REQS + ' pedidos pendentes. Cancele algum.');
  const r = await db.prepare('INSERT OR IGNORE INTO clan_reqs (uid, clan_id, name, at) VALUES (?1, ?2, ?3, ?4)').bind(String(actor.uid), clanId, actor.name, Date.now()).run();
  if (!ch(r)) fail('Você já pediu para entrar neste clã.');
  return { clanId, name: c.name };
}
export async function cancelRequest(db, actor, clanId) { await initClans(db); await db.prepare('DELETE FROM clan_reqs WHERE uid = ?1 AND clan_id = ?2').bind(String(actor.uid), clanId | 0).run(); return {}; }

export async function answer(db, actor, uid, accept) {
  await initClans(db); const m = await needClan(db, actor.uid); if (!isStaff(m)) fail('Só o Líder e os Vices podem responder pedidos.'); uid = String(uid);
  const rq = await db.prepare('SELECT uid, name FROM clan_reqs WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).first(); if (!rq) fail('Pedido não encontrado (talvez já respondido).');
  if (!accept) { await db.prepare('DELETE FROM clan_reqs WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).run(); return { uid, name: rq.name, accepted: false }; }
  if (await mine(db, uid)) { await db.prepare('DELETE FROM clan_reqs WHERE uid = ?1').bind(uid).run(); fail('Este jogador já entrou em outro clã.'); }
  const ins = await db.prepare('INSERT INTO clan_members (uid, clan_id, role, name, joined) SELECT ?1, ?2, \'M\', ?3, ?4 WHERE (SELECT COUNT(*) FROM clan_members WHERE clan_id = ?2) < ?5 AND NOT EXISTS (SELECT 1 FROM clan_members WHERE uid = ?1)').bind(uid, m.clan_id, rq.name, Date.now(), MAX_MEMBERS).run();
  if (!ch(ins)) fail('O clã está cheio.');
  await db.prepare('DELETE FROM clan_reqs WHERE uid = ?1').bind(uid).run();
  return { uid, name: rq.name, accepted: true };
}

export async function kick(db, actor, uid) {
  await initClans(db); const m = await needClan(db, actor.uid); if (!isStaff(m)) fail('Só o Líder e os Vices podem expulsar.'); uid = String(uid);
  if (uid === String(actor.uid)) fail('Você não pode expulsar a si mesmo. Use "Sair do clã".');
  const t = await db.prepare('SELECT role, name FROM clan_members WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).first(); if (!t) fail('Este jogador não está no seu clã.');
  if (t.role === 'L') fail('O Líder não pode ser expulso.'); if (m.role === 'V' && t.role === 'V') fail('Vice não expulsa outro Vice.');
  await db.prepare('DELETE FROM clan_members WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).run(); return { uid, name: t.name, clanId: m.clan_id };
}

export async function setRole(db, actor, uid, role) {
  await initClans(db); const m = await needClan(db, actor.uid); if (m.role !== 'L') fail('Só o Líder pode mudar cargos.'); uid = String(uid);
  if (role !== 'V' && role !== 'M') fail('Cargo inválido.');
  const t = await db.prepare('SELECT role, name FROM clan_members WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).first(); if (!t) fail('Este jogador não está no seu clã.');
  if (t.role === 'L') fail('Use "Passar liderança" para trocar o Líder.'); if (t.role === role) return { uid, name: t.name, role };
  if (role === 'V') { const n = await db.prepare("SELECT COUNT(*) n FROM clan_members WHERE clan_id = ?1 AND role = 'V'").bind(m.clan_id).first(); if (n.n >= MAX_VICES) fail('O clã já tem ' + MAX_VICES + ' Vices.'); }
  await db.prepare('UPDATE clan_members SET role = ?3 WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id, role).run(); return { uid, name: t.name, role, clanId: m.clan_id };
}

export async function transfer(db, actor, uid) {
  await initClans(db); const m = await needClan(db, actor.uid); if (m.role !== 'L') fail('Só o Líder pode passar a liderança.'); uid = String(uid);
  if (uid === String(actor.uid)) fail('Escolha outro membro.');
  const t = await db.prepare('SELECT name FROM clan_members WHERE uid = ?1 AND clan_id = ?2').bind(uid, m.clan_id).first(); if (!t) fail('Este jogador não está no seu clã.');
  await db.batch([db.prepare("UPDATE clan_members SET role = 'L' WHERE uid = ?1 AND clan_id = ?2").bind(uid, m.clan_id), db.prepare("UPDATE clan_members SET role = 'V' WHERE uid = ?1 AND clan_id = ?2").bind(String(actor.uid), m.clan_id)]);
  return { uid, name: t.name, clanId: m.clan_id };
}

export async function leave(db, actor) {
  await initClans(db); const m = await needClan(db, actor.uid);
  if (m.role === 'L') { const n = await db.prepare('SELECT COUNT(*) n FROM clan_members WHERE clan_id = ?1').bind(m.clan_id).first(); if (n.n > 1) fail('Você é o Líder: passe a liderança para outro membro antes de sair (ou dissolva o clã).'); return disband(db, actor); }
  await db.prepare('DELETE FROM clan_members WHERE uid = ?1').bind(String(actor.uid)).run(); return { clanId: m.clan_id };
}
export async function disband(db, actor) {
  await initClans(db); const m = await needClan(db, actor.uid); if (m.role !== 'L') fail('Só o Líder pode dissolver o clã.');
  const ids = await memberIds(db, m.clan_id);
  await db.batch([db.prepare('DELETE FROM clan_members WHERE clan_id = ?1').bind(m.clan_id), db.prepare('DELETE FROM clan_reqs WHERE clan_id = ?1').bind(m.clan_id), db.prepare('DELETE FROM clan_chat WHERE clan_id = ?1').bind(m.clan_id), db.prepare('DELETE FROM clans WHERE id = ?1').bind(m.clan_id)]);
  return { clanId: m.clan_id, ids, disbanded: true };
}

export async function edit(db, actor, d) {
  await initClans(db); const m = await needClan(db, actor.uid); if (m.role !== 'L') fail('Só o Líder pode editar o clã.');
  const emblem = Math.max(0, Math.min(EMBLEMS - 1, (d.emblem | 0))), descr = cleanName(d.descr).slice(0, 80);
  await db.prepare('UPDATE clans SET emblem = ?2, descr = ?3 WHERE id = ?1').bind(m.clan_id, emblem, descr).run(); return { clanId: m.clan_id };
}

/* chat do clã */
export async function chatSend(db, actor, text) {
  await initClans(db); const m = await needClan(db, actor.uid);
  text = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 140); if (!text) fail('Escreva uma mensagem.');
  const at = Date.now(), r = await db.prepare('INSERT INTO clan_chat (clan_id, uid, name, role, text, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(m.clan_id, String(actor.uid), actor.name, m.role, text, at).run();
  const id = r.meta && r.meta.last_row_id;
  await db.prepare('DELETE FROM clan_chat WHERE clan_id = ?1 AND id <= (SELECT id FROM clan_chat WHERE clan_id = ?1 ORDER BY id DESC LIMIT 1 OFFSET ?2)').bind(m.clan_id, CHAT_KEEP).run();
  return { clanId: m.clan_id, msg: { id, name: actor.name, role: m.role, text, at, uid: String(actor.uid) } };
}
export async function chatList(db, actor) {
  await initClans(db); const m = await needClan(db, actor.uid);
  const rows = ((await db.prepare('SELECT id, uid, name, role, text, at FROM clan_chat WHERE clan_id = ?1 ORDER BY id DESC LIMIT 40').bind(m.clan_id).all()).results || []).reverse();
  return { msgs: rows.map(r => ({ id: r.id, uid: String(r.uid), name: r.name, role: r.role, text: r.text, at: r.at })) };
}
