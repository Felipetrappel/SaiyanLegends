/* TECLAS PERSONALIZÁVEIS (teclado + mouse). Cada ação tem até 3 teclas; o jogador troca em Configurações → Controles.
 * Guardado em localStorage 'sl.keys' ({ação:[cod,cod,cod]}). Códigos: KeyboardEvent.code ('KeyJ', 'Space'…) ou 'Mouse0/1/2…' (botões do mouse).
 * Dicas no HUD: 'sl.keyhints' ('1' mostra, '0' esconde; sem valor = automático: aparece em quem usa mouse/teclado). */
(function () {
  'use strict';
  window.SL = window.SL || {};
  var ACTIONS = [
    { id: 'left', name: 'Mover para a esquerda', hold: 1 }, { id: 'right', name: 'Mover para a direita', hold: 1 },
    { id: 'up', name: 'Subir / voar (segure)', hold: 1 }, { id: 'down', name: 'Descer / defender', hold: 1 },
    { id: 'attack', name: 'Soco', hold: 1 }, { id: 'power', name: 'Poder pequeno' }, { id: 'big', name: 'Poder grande' },
    { id: 'special', name: 'Habilidade única' }, { id: 'meditate', name: 'Carregar Ki (segure)', hold: 1 }, { id: 'fly', name: 'Alternar voo' }
  ];
  var DEF = { left: ['ArrowLeft', 'KeyA', ''], right: ['ArrowRight', 'KeyD', ''], up: ['ArrowUp', 'KeyW', 'Space'], down: ['ArrowDown', 'KeyS', ''], attack: ['KeyJ', 'KeyZ', ''],
    power: ['KeyK', 'KeyX', 'KeyE'], big: ['KeyB', '', ''], special: ['KeyR', '', ''], meditate: ['KeyM', '', ''], fly: ['KeyF', '', ''] };
  var KEY = 'sl.keys', HINT = 'sl.keyhints', map = {};
  var RESERVED = { Escape: 1, Enter: 1, NumpadEnter: 1, Tab: 1, F3: 1, Backquote: 1, KeyG: 1, F5: 1, F11: 1, F12: 1 };   // fora: cancelar, chat, depuração, tela cheia…
  function load() { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} map = {};
    ACTIONS.forEach(function (a) { var v = raw && Array.isArray(raw[a.id]) ? raw[a.id].slice(0, 3) : DEF[a.id].slice(); while (v.length < 3) v.push(''); map[a.id] = v.map(function (c) { return typeof c === 'string' ? c : ''; }); }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(map)); } catch (e) {} try { window.dispatchEvent(new CustomEvent('sl:keys')); } catch (e) {} }
  var NAMES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'ESPAÇO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', Backspace: '⌫', CapsLock: 'CAPS', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Mouse0: 'MOUSE ESQ', Mouse1: 'MOUSE MEIO', Mouse2: 'MOUSE DIR', Mouse3: 'MOUSE ◀', Mouse4: 'MOUSE ▶', Insert: 'INS', Delete: 'DEL', Home: 'HOME', End: 'END', PageUp: 'PGUP', PageDown: 'PGDN' };
  function label(c) { if (!c) return ''; if (NAMES[c]) return NAMES[c]; var m = /^Key(.)$/.exec(c); if (m) return m[1]; m = /^Digit(\d)$/.exec(c); if (m) return m[1]; m = /^Numpad(.+)$/.exec(c); if (m) return 'NUM' + (m[1].length === 1 ? m[1] : m[1].slice(0, 3).toUpperCase()); return c.replace(/^F(\d+)$/, 'F$1'); }
  var K = {
    ACTIONS: ACTIONS, DEF: DEF, RESERVED: RESERVED, label: label,
    codes: function (id) { return (map[id] || []).filter(Boolean); },
    slots: function (id) { return (map[id] || ['', '', '']).slice(); },
    isReserved: function (c) { return !!RESERVED[c]; },
    isBound: function (c) { for (var id in map) if (map[id].indexOf(c) >= 0) return true; return false; },
    actionOf: function (c) { for (var i = 0; i < ACTIONS.length; i++) if (map[ACTIONS[i].id].indexOf(c) >= 0) return ACTIONS[i].id; return null; },
    tapAction: function (c) { var a = K.actionOf(c); return a && !ACTIONS.filter(function (x) { return x.id === a; })[0].hold ? a : null; },
    /* grava a tecla; se já era de outra ação, tira dela e devolve o nome dessa ação (para avisar o jogador) */
    set: function (id, slot, code) { var stolen = null; if (code) ACTIONS.forEach(function (a) { var v = map[a.id], i = v.indexOf(code); if (i >= 0 && !(a.id === id && i === slot)) { v[i] = ''; stolen = a.id === id ? null : a; } }); map[id][slot] = code || ''; save(); return stolen; },
    clear: function (id, slot) { map[id][slot] = ''; save(); },
    reset: function () { map = {}; ACTIONS.forEach(function (a) { map[a.id] = DEF[a.id].slice(); }); try { localStorage.removeItem(KEY); } catch (e) {} try { window.dispatchEvent(new CustomEvent('sl:keys')); } catch (e) {} },
    hint: function (id) { var c = K.codes(id)[0]; return c ? label(c) : ''; },
    hintsOn: function () { var v = null; try { v = localStorage.getItem(HINT); } catch (e) {} if (v === '1') return true; if (v === '0') return false; return !!(window.matchMedia && matchMedia('(pointer:fine)').matches && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)); },
    setHints: function (on) { try { localStorage.setItem(HINT, on ? '1' : '0'); } catch (e) {} try { window.dispatchEvent(new CustomEvent('sl:keys')); } catch (e) {} }
  };
  load(); SL.Keybinds = K;
})();
