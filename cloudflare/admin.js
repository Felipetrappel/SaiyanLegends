/* PAINEL ADMINISTRATIVO — regras do SERVIDOR (cargos, códigos, resgate e logs).
 * Funciona sobre qualquer banco com a interface do Cloudflare D1 (prepare/bind/first/all/run + batch transacional).
 * - Cargos: guardados em acct_tags (a mesma tabela que o jogo já usa); o cargo é relido do banco a CADA operação.
 * - Códigos: tabela adm_codes (VIP em dias, moedas, diamantes, XP, limite, validade). Excluir = marcar como encerrado (o histórico fica).
 * - Resgate: UM batch (transação): consome o resgate + entrega as recompensas + grava os logs. Falhou uma parte, nada acontece.
 * - Logs: adm_logs só aceita INSERT (gatilhos do banco bloqueiam UPDATE e DELETE).
 */
const user = m => Object.assign(new Error(m), { user: true });
const fail = m => { throw user(m); };
export const RANK = { '': 0, YT: 1, CM: 2, GM: 3, ADM: 4, DEV: 5 };
export const ROLES = ['YT', 'CM', 'GM', 'ADM', 'DEV'];
const CAP = 1e9, DAY = 86400000, MAX_USES = 1000000, MAX_VIP_DAYS = 3650;
const higher = (a, b) => (RANK[a || ''] >= RANK[b || ''] ? a || '' : b || '');

const DDL = [
  'CREATE TABLE IF NOT EXISTS acct_tags (uid TEXT PRIMARY KEY, tag TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS acct_vip (uid TEXT PRIMARY KEY, until INTEGER NOT NULL DEFAULT 0, color TEXT)',
  'CREATE TABLE IF NOT EXISTS adm_codes (code TEXT PRIMARY KEY, vip_days INTEGER NOT NULL DEFAULT 0, gold INTEGER NOT NULL DEFAULT 0, gems INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, max_uses INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL, by_uid TEXT, by_name TEXT, created INTEGER NOT NULL, deleted_at INTEGER, deleted_by TEXT)',
  'CREATE TABLE IF NOT EXISTS adm_uses (uid TEXT NOT NULL, code TEXT NOT NULL, rid TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, code))',
  'CREATE UNIQUE INDEX IF NOT EXISTS adm_uses_rid ON adm_uses (rid)',
  'CREATE TABLE IF NOT EXISTS adm_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, type TEXT NOT NULL, actor_uid TEXT, actor_name TEXT, target_uid TEXT, target_name TEXT, detail TEXT)',
  "CREATE TRIGGER IF NOT EXISTS adm_logs_no_update BEFORE UPDATE ON adm_logs BEGIN SELECT RAISE(ABORT, 'Os logs são somente leitura.'); END",
  "CREATE TRIGGER IF NOT EXISTS adm_logs_no_delete BEFORE DELETE ON adm_logs BEGIN SELECT RAISE(ABORT, 'Os logs são somente leitura.'); END"
];
const inited = new WeakMap();
export function initAdmin(db) {
  if (!inited.has(db)) inited.set(db, (async () => { for (const q of DDL) await db.prepare(q).run(); })().catch(e => { inited.delete(db); throw e; }));
  return inited.get(db);
}

/* ── cargo atual (sempre lido do banco) ── */
export async function dbRole(db, uid) { const r = await db.prepare('SELECT tag FROM acct_tags WHERE uid = ?1').bind(String(uid)).first(); return r && RANK[r.tag] ? r.tag : ''; }
/* actor = { uid, name, codeTag }  (codeTag = cargo ativado por código secreto da equipe, só existe na sessão) */
export async function actorRole(db, actor) {
  await initAdmin(db);
  if (!actor || !actor.uid) fail('Entre na sua conta.');
  const r = higher(await dbRole(db, actor.uid), actor.codeTag);
  if (r !== 'DEV' && r !== 'ADM') fail('Sem permissão.');
  return r;
}

const logStmt = (db, type, actor, target, detail, cond = '1', extra = []) =>
  db.prepare('INSERT INTO adm_logs (at, type, actor_uid, actor_name, target_uid, target_name, detail) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE ' + cond)
    .bind(Date.now(), type, actor ? String(actor.uid) : null, actor ? actor.name : null, target ? String(target.uid) : null, target ? target.name : null, JSON.stringify(detail || {}), ...extra);
/* registro avulso (comandos de chat dos admins também entram nos logs) */
export async function logAction(db, type, actor, target, detail) { await initAdmin(db); await logStmt(db, type, actor, target, detail).run(); }

/* ── jogadores ── */
export async function searchPlayers(db, actor, q) {
  await actorRole(db, actor); q = String(q || '').trim().slice(0, 32); if (!q) return { players: [] };
  const esc = q.toLowerCase().replace(/[\\%_]/g, c => '\\' + c);
  const r = await db.prepare("SELECT u.id AS id, u.name AS name, t.tag AS tag FROM users u LEFT JOIN acct_tags t ON t.uid = u.id WHERE u.name_lc LIKE ?1 ESCAPE '\\' OR u.id LIKE ?2 ESCAPE '\\' ORDER BY (u.name_lc = ?3 OR u.id = ?3) DESC, u.name_lc LIMIT 15")
    .bind('%' + esc + '%', esc + '%', q.toLowerCase()).all();
  return { players: (r.results || []).map(p => ({ id: p.id, name: p.name, tag: RANK[p.tag] ? p.tag : '' })) };
}

/* ── cargos ── */
export async function setRole(db, actor, targetUid, newRole, opts = {}) {
  const role = await actorRole(db, actor);
  newRole = String(newRole || '').toUpperCase(); if (newRole && !RANK[newRole]) fail('Cargo inválido.');
  const t = await db.prepare('SELECT id, name FROM users WHERE id = ?1').bind(String(targetUid || '')).first(); if (!t) fail('Jogador não encontrado.');
  const cur = await dbRole(db, t.id), eff = higher(cur, opts.targetCodeTag);
  if (cur === newRole) fail(newRole ? 'O jogador já tem esse cargo.' : 'O jogador já está sem cargo.');
  const self = String(t.id) === String(actor.uid);
  /* ADM mexe só em YT/CM/GM de quem não é ADM/DEV. Cargo ADM/DEV (antes ou depois) e mudar o próprio cargo: só DEV. */
  if ((RANK[eff] >= RANK.ADM || RANK[newRole] >= RANK.ADM || self) && role !== 'DEV') fail('Somente um DEV pode confirmar esta operação.');
  const s1 = !cur ? db.prepare('INSERT INTO acct_tags (uid, tag) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM acct_tags WHERE uid = ?1)').bind(t.id, newRole)
    : newRole ? db.prepare('UPDATE acct_tags SET tag = ?2 WHERE uid = ?1 AND tag = ?3').bind(t.id, newRole, cur)
    : db.prepare('DELETE FROM acct_tags WHERE uid = ?1 AND tag = ?2').bind(t.id, cur);
  const res = await db.batch([s1, logStmt(db, 'role_changed', actor, { uid: t.id, name: t.name }, { from: cur || null, to: newRole || null }, 'changes() = 1')]);
  if (!(res[0].meta && res[0].meta.changes)) fail('O cargo desse jogador mudou agora há pouco. Atualize e tente de novo.');
  return { id: t.id, name: t.name, from: cur, to: newRole };
}

/* ── códigos ── */
const intField = (v, label, max) => {
  if (v === undefined || v === null || v === '') return 0; const n = Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) fail(label + ': use um número inteiro positivo.');
  if (n > max) fail(label + ': o máximo é ' + max.toLocaleString('pt-BR') + '.'); return n;
};
const rewardOf = r => ({ vipDays: r.vip_days | 0, gold: r.gold | 0, gems: r.gems | 0, xp: r.xp | 0 });
export async function createCode(db, actor, o = {}, now = Date.now()) {
  await actorRole(db, actor);
  const vipDays = intField(o.vipDays, 'VIP (dias)', MAX_VIP_DAYS), gold = intField(o.gold, 'Moedas', CAP), gems = intField(o.gems, 'Diamantes', CAP), xp = intField(o.xp, 'XP', CAP);
  if (!vipDays && !gold && !gems && !xp) fail('Escolha pelo menos uma recompensa (VIP, moedas, diamantes ou XP).');
  const maxUses = intField(o.maxUses, 'Limite de resgates', MAX_USES); if (maxUses < 1) fail('Limite de resgates: use um número maior que zero.');
  const expires = Number(o.expires); if (!Number.isFinite(expires) || expires <= now) fail('A validade precisa ser uma data e hora no futuro.');
  if (expires > now + 3650 * DAY) fail('A validade é longe demais (máximo 10 anos).');
  let code = String(o.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  if (!code) { const b = crypto.getRandomValues(new Uint8Array(8)); code = [...b].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join(''); }
  if (code.length < 3) fail('O código precisa ter pelo menos 3 caracteres.');
  try {
    await db.batch([
      db.prepare('INSERT INTO adm_codes (code, vip_days, gold, gems, xp, max_uses, used, expires, by_uid, by_name, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?8, ?9, ?10)').bind(code, vipDays, gold, gems, xp, maxUses, expires, String(actor.uid), actor.name, now),
      logStmt(db, 'code_created', actor, null, { code, vipDays, gold, gems, xp, maxUses, expires }, 'changes() = 1')
    ]);
  } catch (e) { if (/UNIQUE|constraint/i.test(String(e.message))) fail('Esse código já existe (ou já existiu).'); throw e; }
  return { code, vipDays, gold, gems, xp, maxUses, expires, used: 0 };
}
export async function listCodes(db, actor, now = Date.now()) {
  await actorRole(db, actor);
  const r = await db.prepare('SELECT * FROM adm_codes WHERE deleted_at IS NULL ORDER BY created DESC LIMIT 100').all();
  return { codes: (r.results || []).map(c => ({ code: c.code, ...rewardOf(c), maxUses: c.max_uses, used: c.used, expires: c.expires, expired: c.expires <= now, by: c.by_name })) };
}
export async function deleteCode(db, actor, code) {
  await actorRole(db, actor); code = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const c = await db.prepare('SELECT * FROM adm_codes WHERE code = ?1 AND deleted_at IS NULL').bind(code).first(); if (!c) fail('Código não encontrado.');
  const res = await db.batch([
    db.prepare('UPDATE adm_codes SET deleted_at = ?2, deleted_by = ?3 WHERE code = ?1 AND deleted_at IS NULL').bind(code, Date.now(), String(actor.uid)),
    logStmt(db, 'code_deleted', actor, null, { code, ...rewardOf(c), maxUses: c.max_uses, used: c.used }, 'changes() = 1')
  ]);
  if (!(res[0].meta && res[0].meta.changes)) fail('Código não encontrado.');
  return { code };
}

/* ── resgate (jogador comum; NÃO exige cargo) ──
 * Devolve null se o código não é do painel (o worker então tenta os códigos antigos). */
export async function redeemCode(db, player, rawCode, rid, now = Date.now()) {
  await initAdmin(db);
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const row = code && await db.prepare('SELECT * FROM adm_codes WHERE code = ?1').bind(code).first(); if (!row) return null;
  rid = /^[A-Za-z0-9_-]{8,64}$/.test(String(rid || '')) ? String(rid) : 'srv-' + crypto.randomUUID();
  const uid = String(player.uid), reward = rewardOf(row);
  const done = async () => { const u = await db.prepare('SELECT 1 AS x FROM adm_uses WHERE rid = ?1 AND uid = ?2').bind(rid, uid).first(); return !!u; };
  const finish = async replay => { const p = await db.prepare("SELECT rev FROM players WHERE id = ?1").bind('a:' + uid).first(), v = await db.prepare('SELECT until FROM acct_vip WHERE uid = ?1').bind(uid).first(); return { reward, rev: p ? p.rev : 0, vipUntil: v ? v.until : 0, replay: !!replay }; };
  if (await done()) return finish(true);   // a mesma solicitação repetida (conexão caiu): não entrega de novo
  if (row.deleted_at) fail('Este código foi encerrado.');
  if (row.expires <= now) fail('Este código expirou.');
  if (row.used >= row.max_uses) fail('Este código atingiu o limite de resgates.');
  if (await db.prepare('SELECT 1 AS x FROM adm_uses WHERE uid = ?1 AND code = ?2').bind(uid, code).first()) fail('Você já resgatou este código.');
  if (!(await db.prepare('SELECT 1 AS x FROM players WHERE id = ?1').bind('a:' + uid).first())) fail('Sua conta ainda está sincronizando. Aguarde alguns segundos e tente de novo.');
  const OK = 'EXISTS (SELECT 1 FROM adm_uses WHERE rid = ?1)';
  const stmts = [
    db.prepare('UPDATE adm_codes SET used = used + 1 WHERE code = ?1 AND deleted_at IS NULL AND expires > ?2 AND used < max_uses').bind(code, now),
    db.prepare('INSERT INTO adm_uses (uid, code, rid, at) SELECT ?1, ?2, ?3, ?4 WHERE changes() = 1').bind(uid, code, rid, now),
    db.prepare("UPDATE players SET progress = json_set(progress, '$.gold', MIN(?3, COALESCE(json_extract(progress, '$.gold'), 0) + ?4), '$.gems', MIN(?3, COALESCE(json_extract(progress, '$.gems'), 0) + ?5), '$.xp', MIN(?3, COALESCE(json_extract(progress, '$.xp'), 0) + ?6)), rev = rev + 1, updated = ?2 WHERE id = ?7 AND " + OK).bind(rid, now, CAP, reward.gold, reward.gems, reward.xp, 'a:' + uid)
  ];
  if (reward.vipDays) stmts.push(db.prepare('INSERT INTO acct_vip (uid, until, color) SELECT ?2, ?3 + ?4, NULL WHERE ' + OK + ' ON CONFLICT(uid) DO UPDATE SET until = MAX(until, ?3) + ?4').bind(rid, uid, now, reward.vipDays * DAY));
  const who = { uid, name: player.name };
  stmts.push(logStmt(db, 'code_redeemed', who, who, { code, ...reward }, OK.replace('?1', '?8'), [rid]));
  for (const [k, v] of [['vip', reward.vipDays], ['gold', reward.gold], ['gems', reward.gems], ['xp', reward.xp]]) if (v) stmts.push(logStmt(db, 'reward_granted', who, who, { code, kind: k, amount: v }, OK.replace('?1', '?8'), [rid]));
  try { await db.batch(stmts); }
  catch (e) {
    const msg = String(e.message || e);
    if (/adm_uses\.uid|adm_uses/.test(msg) && !/rid/.test(msg)) fail('Você já resgatou este código.');
    if (await done()) return finish(true);
    if (/adm_uses/.test(msg)) fail('Não foi possível concluir o resgate. Tente de novo.');
    throw e;
  }
  if (!(await done())) {   // a disputa foi perdida: não consumiu nada e não entregou nada
    const c = await db.prepare('SELECT deleted_at, expires, used, max_uses FROM adm_codes WHERE code = ?1').bind(code).first();
    if (c && c.deleted_at) fail('Este código foi encerrado.'); if (c && c.expires <= now) fail('Este código expirou.');
    fail('Este código atingiu o limite de resgates.');
  }
  return finish(false);
}

/* ── logs (somente leitura) ── */
export async function listLogs(db, actor, o = {}) {
  await actorRole(db, actor); const before = Math.max(0, Math.floor(Number(o.before) || 0)), lim = Math.max(1, Math.min(100, Math.floor(Number(o.limit) || 50)));
  const r = await db.prepare('SELECT * FROM adm_logs WHERE (?1 = 0 OR id < ?1) ORDER BY id DESC LIMIT ?2').bind(before, lim + 1).all(), rows = r.results || [];
  return { logs: rows.slice(0, lim).map(l => { let d = {}; try { d = JSON.parse(l.detail || '{}'); } catch (_) {} return { id: l.id, at: l.at, type: l.type, actor: l.actor_uid ? { id: l.actor_uid, name: l.actor_name } : null, target: l.target_uid ? { id: l.target_uid, name: l.target_name } : null, detail: d }; }), more: rows.length > lim };
}
