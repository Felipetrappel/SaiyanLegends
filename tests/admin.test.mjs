/* Testes do painel administrativo (servidor). Rode: node tests/admin.test.mjs
 * Usa SQLite real (node:sqlite) com um adaptador no formato do D1: o batch é UMA transação (tudo ou nada), como no Cloudflare. */
import { DatabaseSync } from 'node:sqlite';
import * as adm from '../cloudflare/admin.js';

class Stmt { constructor(d, sql, args = []) { this.d = d; this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.d, this.sql, a); }
  _st() { return this.d.prepare(this.sql); }
  async first() { return this._st().get(...this.args) || null; }
  async all() { return { results: this._st().all(...this.args) }; }
  async run() { const r = this._st().run(...this.args); return { meta: { changes: r.changes } }; }
  _sync() { const st = this._st(); if (/^\s*(SELECT|WITH)/i.test(this.sql)) return { results: st.all(...this.args), meta: { changes: 0 } }; const r = st.run(...this.args); return { results: [], meta: { changes: r.changes } }; } }
class D1 { constructor() { this.d = new DatabaseSync(':memory:'); }
  prepare(sql) { return new Stmt(this.d, sql); }
  async batch(stmts) { this.d.exec('BEGIN'); try { const out = stmts.map(s => s._sync()); this.d.exec('COMMIT'); return out; } catch (e) { this.d.exec('ROLLBACK'); throw e; } } }

let pass = 0, failN = 0; const results = [];
const ok = (c, name) => { c ? pass++ : failN++; results.push((c ? 'PASSOU  ' : 'FALHOU  ') + name); };
const err = async (p, re, name) => { try { await p; ok(false, name + ' (não deu erro)'); } catch (e) { ok(re.test(e.message), name + (re.test(e.message) ? '' : ' (erro: ' + e.message + ')')); } };

const db = new D1();
await db.prepare('CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, name_lc TEXT NOT NULL UNIQUE)').run();
await db.prepare('CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT, progress TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL)').run();
await adm.initAdmin(db);
const mk = async (id, name, tag) => { await db.prepare('INSERT INTO users VALUES (?1,?2,?3)').bind(id, name, name.toLowerCase()).run(); await db.prepare('INSERT INTO players VALUES (?1,?2,?3,1,0)').bind('a:' + id, name, JSON.stringify({ gold: 100, gems: 5, xp: 0, unlocked: ['samulord'] })).run(); if (tag) await db.prepare('INSERT INTO acct_tags VALUES (?1,?2)').bind(id, tag).run(); return { uid: id, name }; };
const dev = await mk('d1', 'Felipe', 'DEV'), adm1 = await mk('a1', 'Admin1', 'ADM'), adm2 = await mk('a2', 'Admin2', 'ADM'), p1 = await mk('p1', 'Akira'), p2 = await mk('p2', 'Goku'), cm = await mk('c1', 'Cemi', 'CM');
const prog = async uid => JSON.parse((await db.prepare('SELECT progress FROM players WHERE id=?1').bind('a:' + uid).first()).progress);
const roleOf = uid => adm.dbRole(db, uid);
const FUT = Date.now() + 30 * 86400000;

/* 1. jogador comum */
await err(adm.searchPlayers(db, p1, 'a'), /Sem permissão/, 'jogador comum não pesquisa jogadores');
await err(adm.setRole(db, p1, p2.uid, 'YT'), /Sem permissão/, 'jogador comum não muda cargo');
await err(adm.createCode(db, p1, { gold: 10, maxUses: 1, expires: FUT }), /Sem permissão/, 'jogador comum não cria código');
await err(adm.listCodes(db, p1), /Sem permissão/, 'jogador comum não lista códigos');
await err(adm.deleteCode(db, p1, 'XXX'), /Sem permissão/, 'jogador comum não exclui código');
await err(adm.listLogs(db, p1), /Sem permissão/, 'jogador comum não vê logs');
await err(adm.setRole(db, { uid: 'ninguem', name: 'x' }, p2.uid, 'YT'), /Sem permissão/, 'conta sem cargo é bloqueada');
await err(adm.setRole(db, { uid: p1.uid, name: p1.name, codeTag: '' }, p2.uid, 'GM'), /Sem permissão/, 'GM/CM/YT não têm acesso: (p1 sem cargo)');
await err(adm.listLogs(db, cm), /Sem permissão/, 'CM não vê logs');

/* 2. cargos */
let r = await adm.setRole(db, adm1, p1.uid, 'YT'); ok(r.from === '' && r.to === 'YT' && await roleOf(p1.uid) === 'YT', 'ADM atribui YT a jogador sem cargo');
r = await adm.setRole(db, adm1, p1.uid, 'GM'); ok(r.from === 'YT' && await roleOf(p1.uid) === 'GM', 'ADM altera YT → GM');
r = await adm.setRole(db, adm1, p1.uid, ''); ok(r.to === '' && await roleOf(p1.uid) === '', 'ADM remove cargo (GM → sem cargo)');
await err(adm.setRole(db, adm1, p2.uid, 'ADM'), /Somente um DEV/, 'ADM não pode dar ADM');
await err(adm.setRole(db, adm1, p2.uid, 'DEV'), /Somente um DEV/, 'ADM não pode dar DEV');
await err(adm.setRole(db, adm1, adm1.uid, 'DEV'), /Somente um DEV/, 'ADM não pode promover a si mesmo para DEV');
await err(adm.setRole(db, adm1, adm1.uid, 'GM'), /Somente um DEV/, 'ADM não pode rebaixar a si mesmo');
await err(adm.setRole(db, adm1, adm2.uid, 'GM'), /Somente um DEV/, 'ADM não pode rebaixar outro ADM');
await err(adm.setRole(db, adm1, adm2.uid, ''), /Somente um DEV/, 'ADM não pode remover outro ADM');
await err(adm.setRole(db, adm1, dev.uid, 'GM'), /Somente um DEV/, 'ADM não pode mexer em DEV');
ok(await roleOf(adm2.uid) === 'ADM' && await roleOf(dev.uid) === 'DEV' && await roleOf(adm1.uid) === 'ADM', 'cargos protegidos continuam intactos');
await err(adm.setRole(db, adm1, p2.uid, 'XYZ'), /Cargo inválido/, 'cargo inexistente é recusado');
await err(adm.setRole(db, adm1, 'nao-existe', 'YT'), /não encontrado/, 'jogador inexistente é recusado');
await err(adm.setRole(db, adm1, cm.uid, 'CM'), /já tem/, 'mesmo cargo é recusado');
r = await adm.setRole(db, dev, p2.uid, 'ADM'); ok(r.to === 'ADM' && await roleOf(p2.uid) === 'ADM', 'DEV dá ADM');
r = await adm.setRole(db, dev, p2.uid, 'DEV'); ok(await roleOf(p2.uid) === 'DEV', 'DEV dá DEV');
r = await adm.setRole(db, dev, adm2.uid, 'GM'); ok(await roleOf(adm2.uid) === 'GM', 'DEV rebaixa ADM');
r = await adm.setRole(db, dev, p2.uid, ''); ok(await roleOf(p2.uid) === '', 'DEV remove DEV de outro');
r = await adm.setRole(db, dev, dev.uid, 'ADM'); ok(await roleOf(dev.uid) === 'ADM', 'DEV pode alterar o próprio cargo');
await adm.setRole(db, { uid: 'd1', name: 'Felipe', codeTag: 'DEV' }, dev.uid, 'DEV'); ok(await roleOf(dev.uid) === 'DEV', 'DEV (por código da equipe) restaura o próprio cargo');
/* acesso perdido: bloqueado na próxima ação */
await adm.setRole(db, dev, adm1.uid, 'GM'); await err(adm.searchPlayers(db, adm1, 'a'), /Sem permissão/, 'ADM rebaixado é bloqueado na próxima ação (painel ainda aberto)');
await err(adm.createCode(db, adm1, { gold: 1, maxUses: 1, expires: FUT }), /Sem permissão/, 'ADM rebaixado não cria código');
await adm.setRole(db, dev, adm1.uid, 'ADM');
const sr = await adm.searchPlayers(db, adm1, 'aki'); ok(sr.players.length === 1 && sr.players[0].id === 'p1', 'busca por nome');
ok((await adm.searchPlayers(db, adm1, 'p2')).players[0].name === 'Goku', 'busca por ID');
ok((await adm.searchPlayers(db, adm1, "%_\\")).players.length === 0, 'busca com caracteres especiais não vaza resultados');

/* 3. códigos: validação */
const base = { gold: 500, maxUses: 3, expires: FUT };
await err(adm.createCode(db, adm1, { maxUses: 3, expires: FUT }), /pelo menos uma recompensa/, 'código sem recompensa é recusado');
await err(adm.createCode(db, adm1, { gold: -5, maxUses: 3, expires: FUT }), /positivo/, 'valor negativo é recusado');
await err(adm.createCode(db, adm1, { gold: 1.5, maxUses: 3, expires: FUT }), /inteiro/, 'valor fracionado é recusado');
await err(adm.createCode(db, adm1, { gold: 'abc', maxUses: 3, expires: FUT }), /inteiro/, 'valor inválido é recusado');
await err(adm.createCode(db, adm1, { ...base, maxUses: 0 }), /maior que zero/, 'limite zero é recusado');
await err(adm.createCode(db, adm1, { ...base, expires: Date.now() - 1000 }), /futuro/, 'validade no passado é recusada');
await err(adm.createCode(db, adm1, { ...base, expires: undefined }), /futuro/, 'validade ausente é recusada');
const c1 = await adm.createCode(db, adm1, { code: 'arena7', vipDays: 7, gold: 1500, gems: 50, xp: 200, maxUses: 3, expires: FUT }); ok(c1.code === 'ARENA7', 'código criado com todas as recompensas');
await err(adm.createCode(db, adm1, { code: 'ARENA7', ...base }), /já existe/, 'código repetido é recusado');
const auto = await adm.createCode(db, dev, base); ok(/^[A-Z2-9]{8}$/.test(auto.code), 'código aleatório gerado');
ok((await adm.listCodes(db, adm1)).codes.length === 2, 'lista de códigos');

/* 4. resgate */
const vip0 = await db.prepare('SELECT until FROM acct_vip WHERE uid=?1').bind('p1').first(); ok(!vip0, 'sem VIP antes');
let rd = await adm.redeemCode(db, p1, 'arena7', 'rid-p1-0001'); ok(rd && rd.reward.gold === 1500 && !rd.replay, 'resgate entrega recompensas');
let pr = await prog('p1'); ok(pr.gold === 1600 && pr.gems === 55 && pr.xp === 200 && pr.unlocked[0] === 'samulord', 'moedas, diamantes e XP somados sem perder o resto do progresso');
const vip1 = await db.prepare('SELECT until FROM acct_vip WHERE uid=?1').bind('p1').first(); ok(vip1 && Math.abs(vip1.until - (Date.now() + 7 * 86400000)) < 60000, 'VIP de 7 dias concedido');
ok((await db.prepare('SELECT rev FROM players WHERE id=?1').bind('a:p1').first()).rev === 2, 'revisão do progresso aumentou (aparelhos sincronizam)');
rd = await adm.redeemCode(db, p1, 'ARENA7', 'rid-p1-0001'); ok(rd.replay === true, 'mesma solicitação repetida é reconhecida');
pr = await prog('p1'); ok(pr.gold === 1600 && pr.gems === 55, 'repetição NÃO entrega em duplicidade');
ok((await db.prepare("SELECT used FROM adm_codes WHERE code='ARENA7'").first()).used === 1, 'repetição não consome outro resgate');
await err(adm.redeemCode(db, p1, 'ARENA7', 'rid-p1-0002'), /já resgatou/, 'mesma conta não resgata duas vezes (nova solicitação)');
pr = await prog('p1'); ok(pr.gold === 1600, 'segunda tentativa não entregou nada');
ok(await adm.redeemCode(db, p1, 'NAOEXISTE', 'rid-xxxxxxx1') === null, 'código desconhecido volta null (fluxo antigo)');
/* VIP soma quando já é VIP */
const c2 = await adm.createCode(db, adm1, { code: 'VIP30', vipDays: 30, maxUses: 5, expires: FUT });
await adm.redeemCode(db, p1, 'VIP30', 'rid-p1-vip00001'); const vip2 = await db.prepare('SELECT until FROM acct_vip WHERE uid=?1').bind('p1').first(); ok(vip2.until - vip1.until > 29.9 * 86400000, 'VIP existente soma dias');
pr = await prog('p1'); ok(pr.gold === 1600, 'código só de VIP não mexe nas moedas');
/* nível/limite */
const cap = await adm.createCode(db, adm1, { code: 'BIG', gold: 1e9, maxUses: 5, expires: FUT }); await adm.redeemCode(db, p2, 'BIG', 'rid-p2-big0001'); ok((await prog('p2')).gold === 1e9, 'moedas respeitam o teto de 1 bilhão');

/* 5. vencido / excluído */
const ex = await adm.createCode(db, adm1, { code: 'VELHO', gold: 10, maxUses: 5, expires: Date.now() + 5000 });
const rows0 = (await prog('p2')).gold;
await err(adm.redeemCode(db, p2, 'VELHO', 'rid-p2-velho01', Date.now() + 60000), /expirou/, 'código vencido é recusado');
ok((await prog('p2')).gold === rows0 && (await db.prepare("SELECT used FROM adm_codes WHERE code='VELHO'").first()).used === 0, 'código vencido não consumiu nem entregou');
await adm.createCode(db, adm1, { code: 'APAGAR', gold: 77, maxUses: 5, expires: FUT });
await adm.redeemCode(db, p1, 'APAGAR', 'rid-p1-apagar1');
const logsBefore = (await adm.listLogs(db, dev, { limit: 100 })).logs.length;
await adm.deleteCode(db, adm1, 'APAGAR');
await err(adm.redeemCode(db, p2, 'APAGAR', 'rid-p2-apagar1'), /encerrado/, 'código excluído é recusado');
ok(!(await adm.listCodes(db, adm1)).codes.some(c => c.code === 'APAGAR'), 'código excluído sai da lista');
ok((await prog('p2')).gold === 1e9, 'código excluído não entregou nada');
await err(adm.deleteCode(db, adm1, 'APAGAR'), /não encontrado/, 'excluir duas vezes é recusado');
const L = (await adm.listLogs(db, dev, { limit: 100 })).logs;
ok(L.length === logsBefore + 1 && L[0].type === 'code_deleted', 'exclusão gerou log');
ok(L.some(l => l.type === 'code_created' && l.detail.code === 'APAGAR') && L.some(l => l.type === 'code_redeemed' && l.detail.code === 'APAGAR'), 'histórico do código excluído continua nos logs');

/* 6. disputa pelo último resgate */
await adm.createCode(db, dev, { code: 'ULTIMO', gold: 1000, gems: 3, maxUses: 1, expires: FUT });
const racers = []; for (let i = 0; i < 12; i++) racers.push(await mk('r' + i, 'Racer' + i));
const out = await Promise.allSettled(racers.map(p => adm.redeemCode(db, p, 'ULTIMO', 'rid-race-' + p.uid)));
const wins = out.filter(o => o.status === 'fulfilled').length; ok(wins === 1, 'disputa pelo último resgate: exatamente 1 vencedor (' + wins + ')');
let paid = 0; for (const p of racers) if ((await prog(p.uid)).gold === 1100) paid++;
ok(paid === 1 && (await db.prepare("SELECT used FROM adm_codes WHERE code='ULTIMO'").first()).used === 1, 'só 1 jogador recebeu o prêmio e o contador ficou em 1');
ok(out.filter(o => o.status === 'rejected').every(o => /limite/.test(o.reason.message)), 'perdedores recebem "limite de resgates"');
await adm.createCode(db, dev, { code: 'TRES', gold: 10, maxUses: 3, expires: FUT });
const racers2 = []; for (let i = 0; i < 20; i++) racers2.push(await mk('q' + i, 'Quick' + i));
const out2 = await Promise.allSettled(racers2.map(p => adm.redeemCode(db, p, 'TRES', 'rid-tres-' + p.uid)));
ok(out2.filter(o => o.status === 'fulfilled').length === 3 && (await db.prepare("SELECT used FROM adm_codes WHERE code='TRES'").first()).used === 3, '20 jogadores disputando 3 resgates: 3 vencedores e used=3');
/* mesma solicitação enviada várias vezes ao mesmo tempo */
await adm.createCode(db, dev, { code: 'DUP', gold: 50, maxUses: 100, expires: FUT }); const gb = (await prog('r1')).gold;
const dup = await Promise.allSettled([1, 2, 3, 4, 5].map(() => adm.redeemCode(db, racers[1], 'DUP', 'rid-dup-same-0001')));
ok((await prog('r1')).gold === gb + 50 && (await db.prepare("SELECT used FROM adm_codes WHERE code='DUP'").first()).used === 1, 'mesma solicitação 5x ao mesmo tempo: entregue uma única vez');

/* 7. consistência dos logs e imutabilidade */
const all = (await adm.listLogs(db, dev, { limit: 100 })).logs;
ok(all.every((l, i) => i === 0 || all[i - 1].id > l.id), 'logs do mais recente para o mais antigo');
const rl = all.find(l => l.type === 'role_changed'); ok(rl && rl.actor.id && rl.target.id && 'from' in rl.detail && 'to' in rl.detail, 'log de cargo traz responsável, alvo, cargo anterior e novo');
const rr = all.find(l => l.type === 'code_redeemed' && l.detail.code === 'ARENA7'); ok(rr && rr.actor.id === 'p1' && rr.target.id === 'p1' && rr.detail.gold === 1500 && rr.detail.vipDays === 7, 'log de resgate: jogador responsável e conta que recebeu');
const cc = all.find(l => l.type === 'code_created' && l.detail.code === 'ARENA7'); ok(cc && cc.target === null && cc.actor.id === 'a1', 'criação de código: sem jogador específico (target nulo)');
ok(all.filter(l => l.type === 'reward_granted' && l.detail.code === 'ARENA7').length === 4, 'uma linha de "recompensa concedida" por recompensa (VIP, moedas, diamantes, XP)');
ok(!all.some(l => l.type === 'role_changed' && l.detail.from === l.detail.to), 'tentativas negadas não geraram log de cargo');
const nBefore = (await db.prepare('SELECT COUNT(*) n FROM adm_logs').first()).n;
await err(db.prepare("UPDATE adm_logs SET type='x'").run(), /somente leitura/, 'banco recusa UPDATE em logs');
await err(db.prepare('DELETE FROM adm_logs').run(), /somente leitura/, 'banco recusa DELETE em logs');
ok((await db.prepare('SELECT COUNT(*) n FROM adm_logs').first()).n === nBefore, 'logs intactos');
const page1 = await adm.listLogs(db, dev, { limit: 5 }), page2 = await adm.listLogs(db, dev, { limit: 5, before: page1.logs[4].id }); ok(page1.more && page2.logs[0].id < page1.logs[4].id, 'paginação dos logs');

console.log(results.join('\n')); console.log('\n' + pass + ' passaram, ' + failN + ' falharam'); process.exit(failN ? 1 : 0);
