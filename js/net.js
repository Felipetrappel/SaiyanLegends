/* Rede: RemoteRoomService fala com server/server.js por WebSocket (mesma API do LocalRoomService);
 * AutoService escolhe entre o servidor online e o modo offline (local), sem nunca inventar salas. */
(() => {
'use strict';
const { Emitter, LocalRoomService, identity } = SL;

const toWs = u => {
  u = String(u || '').trim(); if (!u) return '';
  u = u.replace(/^http/i, 'ws'); if (!/^wss?:\/\//i.test(u)) u = (location.protocol === 'https:' ? 'wss://' : 'ws://') + u;
  try { const x = new URL(u); if (x.pathname === '/' || x.pathname === '') x.pathname = '/ws'; return x.toString(); } catch (_) { return ''; }
};
function resolveUrl() {
  const q = /[?&]server=([^&#]+)/.exec(location.search); if (q) return toWs(decodeURIComponent(q[1]));
  if (SL_CONFIG && SL_CONFIG.serverUrl) return toWs(SL_CONFIG.serverUrl);
  return /^https?:$/.test(location.protocol) ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws' : '';
}

class RemoteRoomService extends Emitter {
  constructor(url, ident) {
    super(); this.url = url; this.ident = ident; this.ws = null; this.online = false; this.mode = 'online'; this.seq = 0; this.pending = new Map();
    this.current = null; this.resumed = null; this.dead = false; this.retry = 0; this.lastMsg = 0; this.everConnected = false;
  }
  connect(timeout = 4000) {
    return new Promise((res, rej) => {
      let done = false; const fin = (f, v) => { if (!done) { done = true; f(v); } };
      const t = setTimeout(() => { this.dead = true; try { this.ws && this.ws.close(); } catch (_) {} fin(rej, new Error('Tempo esgotado ao conectar em ' + this.url)); }, timeout);
      this._open(r => { clearTimeout(t); fin(res, r); }, e => { clearTimeout(t); this.dead = true; fin(rej, e); });
    });
  }
  _open(onFirst, onFail) {
    let ws; try { ws = new WebSocket(this.url); } catch (e) { return onFail && onFail(e); }
    this.ws = ws; let opened = false;
    ws.onopen = () => { opened = true; this._hello().then(r => { this.retry = 0; this.everConnected = true; onFirst && onFirst(r); onFirst = onFail = null; }).catch(e => { onFail && onFail(e); onFail = onFirst = null; try { ws.close(); } catch (_) {} }); };
    ws.onmessage = ev => { this.lastMsg = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (_) { return; } this._msg(m); };
    ws.onclose = () => {
      if (this.ws !== ws) return; this.online = false; this.ws = null;
      for (const [, p] of this.pending) p.rej(new Error('Conexão perdida.')); this.pending.clear();
      this.emit('status', this); if (!opened && onFail) { onFail(new Error('Não foi possível conectar em ' + this.url)); onFail = onFirst = null; }
      if (!this.dead && this.everConnected) this._reconnect();
    };
    ws.onerror = () => {};
  }
  _reconnect() { clearTimeout(this._rt); this._rt = setTimeout(() => this._open(null, null), Math.min(5000, 500 * 2 ** this.retry++)); }
  async _hello() {
    const r = await this._req('hello', { pid: this.ident.pid, token: this.ident.token, name: this.ident.name, auth: (window.SLAuth || SL.Auth) ? (window.SLAuth || SL.Auth).token() : '', staff: (() => { try { return localStorage.getItem('sl.staff') || ''; } catch (_) { return ''; } })() }, true);
    this.myTag = r.tag || ''; this.myClan = r.clan || ''; this.myClanRole = r.clanRole || ''; this.myVip = r.vip || null; this.ident.token = r.token; this.ident.save('token', r.token); this.online = true; this.lastMsg = Date.now();
    clearInterval(this._ka); this._ka = setInterval(() => { // keepalive: sem resposta por 25s = conexão morta → reconecta
      if (!this.online) return; if (Date.now() - this.lastMsg > 25000) { try { this.ws.close(); } catch (_) {} return; } this._raw({ op: 'ping' }); }, 8000);
    if (r.room) { this.current = r.room.id; this.resumed = this.resumed || r.room; this.emit('room:' + r.room.id, r.room); }
    else if (this.current) { const id = this.current; this.current = null; this.emit('room:' + id, null); }            // a vaga expirou enquanto estávamos fora
    this.emit('rooms', r.rooms || []); this.emit('online', r.online); (r.chat || []).forEach(c => this.emit('chat', c)); this.emit('status', this); return r;
  }
  _raw(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  _req(op, data = {}, force = false) {
    return new Promise((res, rej) => {
      if (!force && !this.online) return rej(new Error('Sem conexão com o servidor.'));
      const id = ++this.seq, t = setTimeout(() => { this.pending.delete(id); rej(new Error('O servidor não respondeu.')); }, 8000);
      this.pending.set(id, { res: v => { clearTimeout(t); res(v); }, rej: e => { clearTimeout(t); rej(e); } });
      if (!this.ws || this.ws.readyState !== 1) { this.pending.delete(id); clearTimeout(t); return rej(new Error('Sem conexão com o servidor.')); }
      this.ws.send(JSON.stringify({ id, op, ...data }));
    });
  }
  _msg(m) {
    if (m.id != null) { const p = this.pending.get(m.id); if (p) { this.pending.delete(m.id); m.ok ? p.res(m) : p.rej(new Error(m.error || 'Erro.')); } return; }
    if (m.push === 'room') this.emit('room:' + m.room.id, m.room);
    else if (m.push === 'rooms') this.emit('rooms', m.rooms);
    else if (m.push === 'relay') this.emit('relay', { from: m.from, data: m.data });
    else if (m.push === 'chat') this.emit('chat', m.msg);
    else if (m.push === 'online') this.emit('online', m.n);
    else if (m.push === 'vip') { this.myVip = m.vip || null; this.emit('vip', this.myVip); this.emit('status', this); }
    else if (m.push === 'tag') { this.myTag = m.tag || ''; this.emit('status', this); }
    else if (m.push === 'clan') { this.myClan = m.tag || ''; this.myClanRole = m.role || ''; this.emit('clan', m); this.emit('status', this); }
    else if (m.push === 'clanrefresh') this.emit('clanrefresh', m);
    else if (m.push === 'clanchat') this.emit('clanchat', m.msg);
    else if (m.push === 'grant') this.emit('grant', m);
    else if (m.push === 'hub') this.emit('hub', m);
    else if (m.push === 'replaced') { this.dead = true; this.online = false; this.emit('replaced'); this.emit('status', this); }
  }
  resume() { const r = this.resumed; this.resumed = null; return Promise.resolve(r); }
  subscribe(id, fn) { const e = 'room:' + id; this.on(e, fn); return () => this.off(e, fn); }
  onRooms(fn) { this.on('rooms', fn); return () => this.off('rooms', fn); }
  async listRooms() { return (await this._req('list')).rooms; }
  async createRoom(player, o = {}) { const r = (await this._req('create', { player: { name: player.name, character: player.character }, maxPlayers: o.maxPlayers, name: o.name, mode: o.mode, password: o.password, map: o.map })).room; this.current = r.id; return r; }
  async joinRoom(id, player, password) { const r = (await this._req('join', { room: String(id).trim(), password: password || '', player: { name: player.name, character: player.character } })).room; this.current = r.id; return r; }
  async leaveRoom() { this.current = null; try { await this._req('leave'); } catch (_) {} }
  relay(data) { this._raw({ op: 'relay', data }); }
  async hubJoin(info) { return (await this._req('hubJoin', info)).players || []; }
  hubMove(x, f, mv, y) { this._raw({ op: 'hubMove', x, f, mv: mv ? 1 : 0, y }); }
  hubLeave() { this._raw({ op: 'hubLeave' }); }
  sendChat(text, lv, name) { return this._req('chat', { text, lv, name }); }
  async loadProfile(key) { return this._req('loadProfile', { key }); }
  async saveProfile(key, progress, name) { return this._req('saveProfile', { key, progress, name }); }
  async setStaff(code) { const t = (await this._req('staff', { code })).tag || ''; this.myTag = t; return t; }
  async redeem(code) { const rid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40); return this._req('redeem', { code, rid }); }   // rid = identificador da solicitação (o servidor não entrega duas vezes a mesma)
  async adm(op, d) { const A = window.SLAuth || (window.SL && SL.Auth); return this._req(op, { ...(d || {}), auth: A ? A.token() : '' }); }   // painel administrativo: cada pedido leva o token da conta
  async vipInfo() { const v = await this._req('vipInfo', {}); this.myVip = v; return v; }
  async vipBuy() { const v = await this._req('vipBuy', {}); this.myVip = v; return v; }
  async vipColor(color) { const v = await this._req('vipColor', { color }); this.myVip = v; return v; }
  async codeGen(o) { return this._req('codeGen', o); }
  async codeList() { return this._req('codeList', {}); }
  async codeDel(code) { return this._req('codeDel', { code }); }
  _op(op, extra) { return this._req(op, extra).then(r => r.room); }
  beginMapSelection() { return this._op('beginMapSelection'); }
  cancelMapSelection() { return this._op('cancelMapSelection'); }
  setMap(id, pid, map) { return this._op('setMap', { map }); }
  startGame() { return this._op('startGame'); }
  markLoaded() { return this._op('markLoaded'); }
  finishGame() { return this._op('finishGame'); }
  resetRoom() { return this._op('resetRoom'); }
  addBot() { return this._op('addBot'); }
}

/* Escolhe o serviço: servidor online se responder; senão modo offline local (com aviso). */
const FWD = ['listRooms', 'createRoom', 'joinRoom', 'leaveRoom', 'beginMapSelection', 'cancelMapSelection', 'setMap', 'startGame', 'markLoaded', 'finishGame', 'resetRoom', 'addBot'];
class AutoService extends Emitter {
  constructor() {
    super(); this.url = resolveUrl(); this.impl = new LocalRoomService(); this.reason = ''; this._wireLocal(this.impl);
    this.ident = identity(); this.ready = this._init();
    FWD.forEach(m => { this[m] = async (...a) => { await this.ready; return this.impl[m](...a); }; });
  }
  get online() { return this.impl.mode === 'online' && this.impl.online; }
  get mode() { return this.impl.mode === 'online' ? 'online' : 'offline'; }
  _wireLocal(l) { l.on('rooms', () => l.listRooms().then(x => this.emit('rooms', x))); }
  async _init() {
    if (!this.url) { this.reason = 'Nenhum servidor configurado (SL_CONFIG.serverUrl).'; return this.emit('status'); }
    try {
      const r = new RemoteRoomService(this.url, this.ident); await r.connect();
      r.on('rooms', l => this.emit('rooms', l)); r.on('relay', e => this.emit('relay', e)); r.on('status', () => this.emit('status')); r.on('replaced', () => this.emit('replaced')); r.on('chat', c => this.emit('chat', c)); r.on('grant', g => this.emit('grant', g)); r.on('online', n => this.emit('online', n));
      r.on('hub', e => this.emit('hub', e)); r.on('clan', e => this.emit('clan', e)); r.on('clanrefresh', e => this.emit('clanrefresh', e)); r.on('clanchat', e => this.emit('clanchat', e)); this.impl = r; this.reason = '';
    } catch (e) { this.reason = e.message; }
    this.emit('status');
  }
  async reconnect() { if (this.mode === 'online' || !this.url) return this.online; this.ready = this._init(); await this.ready; return this.online; }
  resume() { return this.ready.then(() => this.impl.resume ? this.impl.resume() : null); }
  subscribe(id, fn) { return this.impl.subscribe(id, fn); }
  relay(d) { this.impl.relay && this.impl.relay(d); }
  async loadProfile(key) { await this.ready; if (this.mode === 'online' && this.impl.loadProfile) return this.impl.loadProfile(key); throw new Error('Sem conexão com o servidor.'); }
  async saveProfile(key, p, n) { await this.ready; if (this.mode === 'online' && this.impl.saveProfile) return this.impl.saveProfile(key, p, n); throw new Error('Sem conexão com o servidor.'); }
  async setStaff(code) { await this.ready; if (this.mode === 'online' && this.impl.setStaff) return this.impl.setStaff(code); throw new Error('Só funciona online.'); }
  async adm(op, d) { await this.ready; if (this.mode === 'online' && this.impl.adm) return this.impl.adm(op, d); throw new Error('Sem conexão com o servidor.'); }
  async codeGen(o) { await this.ready; if (this.mode === 'online' && this.impl.codeGen) return this.impl.codeGen(o); throw new Error('Sem conexão com o servidor.'); }
  async codeList() { await this.ready; if (this.mode === 'online' && this.impl.codeList) return this.impl.codeList(); throw new Error('Sem conexão com o servidor.'); }
  async codeDel(c) { await this.ready; if (this.mode === 'online' && this.impl.codeDel) return this.impl.codeDel(c); throw new Error('Sem conexão com o servidor.'); }
  async vipInfo() { await this.ready; if (this.mode === 'online' && this.impl.vipInfo) return this.impl.vipInfo(); throw new Error('Sem conexão com o servidor.'); }
  async vipBuy() { await this.ready; if (this.mode === 'online' && this.impl.vipBuy) return this.impl.vipBuy(); throw new Error('Sem conexão com o servidor.'); }
  async vipColor(c) { await this.ready; if (this.mode === 'online' && this.impl.vipColor) return this.impl.vipColor(c); throw new Error('Sem conexão com o servidor.'); }
  get myVipInfo() { return this.impl && this.impl.myVip || null; }
  get canGenCodes() { const t = this.myTag; return t === 'DEV' || t === 'ADM'; }
  async redeem(code) { await this.ready; if (this.mode === 'online' && this.impl.redeem) return this.impl.redeem(code); throw new Error('Sem conexão com o servidor.'); }
  get myClan() { return (this.mode === 'online' && this.impl && this.impl.myClan) || ''; }
  get myClanRole() { return (this.mode === 'online' && this.impl && this.impl.myClanRole) || ''; }
  get myTag() { return (this.mode === 'online' && this.impl && this.impl.myTag) || ''; }
  /* lobby: só funciona online; offline você anda sozinho */
  async hubJoin(info) { await this.ready; return this.mode === 'online' && this.impl.hubJoin ? this.impl.hubJoin(info) : null; }
  hubMove(x, f, mv, y) { if (this.mode === 'online' && this.impl.hubMove) this.impl.hubMove(x, f, mv, y); }
  hubLeave() { if (this.mode === 'online' && this.impl.hubLeave) this.impl.hubLeave(); }
  /* chat global: online vai para todos; offline só aparece para você (eco local) */
  async sendChat(text, lv, name) { await this.ready; if (this.mode === 'online' && this.impl.sendChat) return this.impl.sendChat(text, lv, name); this.emit('chat', { n: 'l' + Date.now(), name, lv, text, t: Date.now(), local: true }); }
  onRooms(fn) { this.on('rooms', fn); return () => this.off('rooms', fn); }
}

Object.assign(SL, { RemoteRoomService, AutoService });
})();
