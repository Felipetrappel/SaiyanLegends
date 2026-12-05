/* Testes do sistema de clãs (servidor). Rode: node --no-warnings tests/clans.test.mjs
 * Usa SQLite real (node:sqlite) com um adaptador no formato do D1: o batch é UMA transação (tudo ou nada), como no Cloudflare. */
import { DatabaseSync } from 'node:sqlite';
import * as cl from '../cloudflare/clans.js';

class Stmt { constructor(d, sql, args = []) { this.d = d; this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.d, this.sql, a); }
  _st() { return this.d.prepare(this.sql); }
  async first() { return this._st().get(...this.args) || null; }
  async all() { return { results: this._st().all(...this.args) }; }
  async run() { const r = this._st().run(...this.args); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }
  _sync() { const st = this._st(); if (/^\s*(SELECT|WITH)/i.test(this.sql)) return { results: st.all(...this.args), meta: { changes: 0 } }; const r = st.run(...this.args); return { results: [], meta: { changes: r.changes } }; } }
class D1 { constructor() { this.d = new DatabaseSync(':memory:'); }
  prepare(sql) { return new Stmt(this.d, sql); }
  async batch(stmts) { this.d.exec('BEGIN'); try { const out = stmts.map(s => s._sync()); this.d.exec('COMMIT'); return out; } catch (e) { this.d.exec('ROLLBACK'); throw e; } } }

let pass = 0, failN = 0; const results = [];
const ok = (c, name) => { c ? pass++ : failN++; results.push((c ? 'PASSOU  ' : 'FALHOU  ') + name); };
const err = async (p, re, name) => { try { await p; ok(false, name + ' (não deu erro)'); } catch (e) { ok(re.test(e.message), name + (re.test(e.message) ? '' : ' (erro: ' + e.message + ')')); } };
const db = new D1();
await db.prepare('CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT, progress TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL)').run();
const mk = async (id, name, xp) => { await db.prepare('INSERT INTO players VALUES (?1,?2,?3,1,0)').bind('a:' + id, name, JSON.stringify({ xp })).run(); return { uid: id, name }; };
const A = await mk('u1', 'Akira', 400), B = await mk('u2', 'Bulma', 900), C = await mk('u3', 'Cell', 100), D = await mk('u4', 'Dende', 0), Z = await mk('u5', 'Zed', 0);

await err(cl.create(db, A, { name: 'ab', tag: 'ZZ' }), /Nome inválido/, 'nome curto recusado');
await err(cl.create(db, A, { name: 'Saiyans', tag: 'X' }), /TAG inválida/, 'TAG curta recusada');
await err(cl.create(db, A, { name: '<b>x</b>', tag: 'ZZ' }), /Nome inválido/, 'nome com símbolos recusado');
const c1 = await cl.create(db, A, { name: 'Saiyans', tag: 'sai', emblem: 3 }); ok(c1.tag === 'SAI', 'cria clã (TAG em maiúsculas)');
await err(cl.create(db, A, { name: 'Outro', tag: 'OUT' }), /já está em um clã/, 'quem já tem clã não cria outro');
await err(cl.create(db, B, { name: 'saiyans', tag: 'BBB' }), /nome/, 'nome duplicado (sem diferenciar maiúsculas)');
await err(cl.create(db, B, { name: 'Bulma Corp', tag: 'SAI' }), /TAG/, 'TAG duplicada');
let m = await cl.me(db, A); ok(m.role === 'L' && m.members.length === 1 && m.clan.name === 'Saiyans', 'líder vê o clã');

/* pedidos */
await cl.request(db, B, c1.id); await err(cl.request(db, B, c1.id), /já pediu/, 'pedido duplicado recusado');
await err(cl.request(db, B, 999), /não encontrado/, 'clã inexistente');
await err(cl.request(db, A, c1.id), /já está/, 'quem tem clã não pede');
m = await cl.me(db, B); ok(!m.clan && m.requests.length === 1, 'jogador vê seus pedidos');
m = await cl.me(db, A); ok(m.requests.length === 1 && m.requests[0].name === 'Bulma' && m.requests[0].lv === 3, 'líder vê pedido com nível');
await err(cl.answer(db, B, A.uid, true), /não está em um clã/, 'jogador sem clã não responde pedidos');
await cl.cancelRequest(db, B, c1.id); await cl.request(db, B, c1.id);
let r = await cl.answer(db, A, B.uid, true); ok(r.accepted, 'líder aceita pedido');
await err(cl.answer(db, A, B.uid, true), /não encontrado/, 'pedido já respondido');
await cl.request(db, C, c1.id); r = await cl.answer(db, A, C.uid, false); ok(!r.accepted && !(await cl.me(db, C)).clan, 'líder recusa pedido');
await cl.request(db, C, c1.id); await cl.request(db, D, c1.id); await cl.request(db, Z, c1.id);
await err(cl.answer(db, B, C.uid, true), /Só o Líder e os Vices/, 'membro comum não aceita pedidos');

/* cargos */
await err(cl.setRole(db, B, C.uid, 'V'), /Só o Líder/, 'membro não muda cargos');
r = await cl.setRole(db, A, B.uid, 'V'); ok(r.role === 'V', 'líder promove a Vice');
r = await cl.answer(db, B, C.uid, true); ok(r.accepted, 'Vice aceita pedido');
await err(cl.setRole(db, B, C.uid, 'V'), /Só o Líder/, 'Vice não promove');
await err(cl.kick(db, B, A.uid), /Líder não pode/, 'ninguém expulsa o Líder');
await err(cl.kick(db, B, B.uid), /a si mesmo/, 'não expulsa a si mesmo');
await cl.answer(db, B, D.uid, true);
r = await cl.kick(db, B, D.uid); ok(r.name === 'Dende' && !(await cl.me(db, D)).clan, 'Vice expulsa membro');
await err(cl.setRole(db, A, C.uid, 'X'), /Cargo inválido/, 'cargo inválido');
await err(cl.setRole(db, A, Z.uid, 'V'), /não está no seu clã/, 'cargo para quem não é do clã');
/* limite de vices */
const extra = []; for (let i = 0; i < 3; i++) { const u = await mk('v' + i, 'Vice' + i, 0); extra.push(u); await cl.request(db, u, c1.id); await cl.answer(db, A, u.uid, true); }
await cl.setRole(db, A, extra[0].uid, 'V'); await cl.setRole(db, A, extra[1].uid, 'V');
await err(cl.setRole(db, A, extra[2].uid, 'V'), /já tem 3 Vices/, 'limite de 3 Vices');
await err(cl.kick(db, B, extra[0].uid), /outro Vice/, 'Vice não expulsa Vice');

/* liderança / saída */
await err(cl.leave(db, A), /passe a liderança/, 'líder com membros não sai');
await err(cl.transfer(db, B, C.uid), /Só o Líder/, 'só o líder passa liderança');
r = await cl.transfer(db, A, B.uid); m = await cl.me(db, B); ok(m.role === 'L' && (await cl.me(db, A)).role === 'V', 'liderança passada (antigo líder vira Vice)');
await cl.leave(db, A); ok(!(await cl.me(db, A)).clan, 'membro sai do clã');
ok((await cl.search(db, Z, 'sai')).clans.length === 1 && (await cl.search(db, Z, 'SAI')).clans[0].asked === true, 'busca por nome/TAG e marca pedido enviado');
await cl.edit(db, B, { emblem: 5, descr: 'Somos fortes' }); ok((await cl.me(db, B)).clan.emblem === 5, 'líder edita emblema/descrição');
await err(cl.edit(db, C, { emblem: 1 }), /Só o Líder/, 'membro não edita');

/* ranking */
const rk = (await cl.ranking(db)).ranking; ok(rk.length === 1 && rk[0].xp === 1000 && rk[0].n >= 5, 'ranking soma o XP dos membros');

/* chat */
await err(cl.chatSend(db, Z, 'oi'), /não está em um clã/, 'fora do clã não usa o chat');
await cl.chatSend(db, B, 'Olá <b>time</b>'); const cm = await cl.chatList(db, C); ok(cm.msgs.length === 1 && !/[<>]/.test(cm.msgs[0].text), 'chat entrega mensagem limpa');
for (let i = 0; i < 70; i++) await cl.chatSend(db, B, 'm' + i); ok((await db.prepare('SELECT COUNT(*) n FROM clan_chat').first()).n <= 61, 'chat guarda só as últimas mensagens');
await err(cl.chatSend(db, B, '   '), /Escreva/, 'mensagem vazia');

/* dissolver */
await err(cl.disband(db, C), /Só o Líder/, 'só o líder dissolve');
r = await cl.disband(db, B); ok(r.disbanded && !(await cl.me(db, C)).clan && (await cl.ranking(db)).ranking.length === 0, 'líder dissolve o clã (membros ficam sem clã)');
const t = await cl.clanTagOf(db, B.uid); ok(t === null, 'clanTagOf vazio após dissolver');
const c2 = await cl.create(db, Z, { name: 'Solo', tag: 'SOL' }); await cl.leave(db, Z); ok((await cl.ranking(db)).ranking.length === 0, 'líder sozinho que sai dissolve o clã');

console.log(results.join('\n')); console.log(`\n${pass} passaram, ${failN} falharam`); process.exit(failN ? 1 : 0);
