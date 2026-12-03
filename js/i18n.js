/* IDIOMAS (pt-BR / en-US) + tradução automática do chat.
 * - O idioma vem de 'sl.lang' (bandeiras da tela inicial / login / Configurações). SLI18n.set('en-US'|'pt-BR') troca tudo na hora.
 * - Interface: o jogo é escrito em português; em inglês, cada texto da tela passa pelo dicionário EN (e por regras para textos com números).
 *   Os textos originais ficam guardados, então voltar ao português restaura tudo. Textos de chat/nomes de jogadores NÃO são tocados aqui.
 * - Chat: mensagens de outros jogadores são traduzidas para o idioma de quem lê (Google Translate com detecção de idioma; MyMemory como reserva).
 *   Se a tradução falhar, a mensagem aparece como foi escrita. */
(() => {
'use strict';
const EN = {
  "sobre o jogo": "About the game",
  "saiyan legends online — jogo de luta 2d em pixel art. salas online, modo contra bots e treino.": "SAIYAN LEGENDS ONLINE — 2D pixel-art fighting game. Online rooms, bot mode and training.",
  "discord oficial da comunidade": "OFFICIAL COMMUNITY DISCORD",
  "servidor oficial": "Official server",
  "entrar no discord": "JOIN DISCORD",
  "redes sociais": "SOCIAL MEDIA",
  "abrir": "OPEN",
  "comunidades parceiras": "PARTNER COMMUNITIES",
  "comunidade parceira": "Partner community",
  "mostrar teclas no hud": "Show keys on HUD",
  "teclado e mouse": "KEYBOARD & MOUSE",
  "restaurar teclas": "RESET KEYS",
  "mover para a esquerda": "Move left",
  "mover para a direita": "Move right",
  "subir / voar (segure)": "Rise / fly (hold)",
  "descer / defender": "Descend / guard",
  "soco": "Punch",
  "poder pequeno": "Small power",
  "poder grande": "Big power",
  "habilidade única": "Unique skill",
  "carregar ki (segure)": "Charge Ki (hold)",
  "alternar voo": "Toggle flight",
  "para quem joga no pc ou no celular com teclado e mouse. clique numa caixa e aperte a tecla (ou um botão do mouse) que quiser. cada ação aceita até 3 teclas.": "For PC players, or phone players using keyboard and mouse. Click a box and press the key (or mouse button) you want. Each action takes up to 3 keys.",
  "dentro da partida, o botão controles muda o tamanho, a posição e a transparência de cada botão. esc, enter, tab, g, f3 e ` são reservadas.": "In a match, the CONTROLS button changes the size, position and opacity of each button. Esc, Enter, Tab, G, F3 and ` are reserved.",
  "essa tecla é reservada pelo jogo.": "That key is reserved by the game.",
  "clique e aperte a nova tecla (esc cancela, backspace apaga)": "Click and press the new key (Esc cancels, Backspace clears)",
'chão':'ground','sem colisão':'no collision','código de backup':'backup code','sem conexão.':'No connection.','sem conexão com o servidor.':'No connection to the server.','nenhum progresso encontrado com esse código.':'No progress found for that code.',
'áudio':'Audio','vídeo':'Video','fechar':'Close','música de fundo':'Background music','por enquanto o jogo só existe em português.':'The game is also available in Portuguese.','volume da música':'Music volume',
'soco, poder pequeno, grande e único.':'Punch, small, big and unique power.','exibição':'Display','a imagem sempre se ajusta à tela do aparelho, sem cortar nem desfocar. não há opções de qualidade gráfica.':'The image always fits your screen, without cropping or blurring. There are no graphics quality options.',
'salvamento na nuvem indisponível.':'Cloud save unavailable.','não foi possível salvar agora.':'Could not save right now.','moedas, personagens, nível e missões ficam guardados na sua conta e voltam em qualquer aparelho.':'Coins, characters, level and missions are kept in your account and come back on any device.',
'sair leva você de volta à tela de login.':'Signing out takes you back to the login screen.','código copiado!':'Code copied!','selecione e copie o código.':'Select and copy the code.','colar código de outro aparelho':'Paste code from another device',
'moedas, personagens, nível e missões ficam guardados no servidor e voltam se você reinstalar.':'Coins, characters, level and missions are stored on the server and come back if you reinstall.','guarde este código. quem tiver ele recupera o seu progresso.':'Keep this code. Whoever has it can recover your progress.',
'código da equipe':'Staff code','só para a equipe do jogo. mostra a sua tag ao lado do nome.':'For the game staff only. Shows your tag next to your name.','jogo de luta 2d em pixel art. salas online, modo contra bots e treino.':'2D pixel-art fighting game. Online rooms, bot mode and training.',
'escolha o idioma do jogo. o chat é traduzido automaticamente entre os idiomas.':'Choose the game language. Chat is automatically translated between languages.',
'padrões restaurados.':'Defaults restored.','configurações':'Settings','opções':'Options','volume da música':'Music volume','sair do jogo':'Quit game','voltar':'Back','sair':'Exit','códigos':'Codes','nível':'Level','nível ':'Level ',
'pântano':'SWAMP','pântano roxo ao luar, com ruínas, cachoeiras e um dragão de pedra.':'A purple moonlit swamp with ruins, waterfalls and a stone dragon.','vila natalina':'CHRISTMAS VILLAGE','vila de natal nevada com pinheiros iluminados, ponte, cachoeira e a oficina do papai noel.':'A snowy Christmas village with lit pine trees, a bridge, a waterfall and Santa\'s workshop.',
'criar sala':'Create room','próximo':'NEXT','nenhum mapa disponível.':'No maps available.','mais mapas serão adicionados em breve.':'More maps coming soon.','digite o nome da sala.':'Enter the room name.','o nome pode ter no máximo 24 caracteres.':'The name can be at most 24 characters.',
'use só letras, números, espaço e _ . ! -':'Use only letters, numbers, spaces and _ . ! -','a senha não pode ter espaços.':'The password cannot contain spaces.','configurações da sala':'Room settings','digite o nome da sala...':'Enter the room name...','digite a senha...':'Enter the password...',
'não foi possível criar a sala.':'Could not create the room.','não escolhido':'NOT CHOSEN','anfitrião':'Host','vocÊ':'YOU','você':'YOU','carregando o mapa…':'Loading the map…','nenhuma sala disponível':'No rooms available','entrar com código':'JOIN WITH CODE','o room id tem 6 dígitos.':'The room ID has 6 digits.',
'digite para falar..':'Type to chat..','jogador':'Player','missões':'Missions','missão':'Mission','← → ou a d  ·  botões ◀ ▶ na tela':'← → or A D  ·  ◀ ▶ buttons on screen','w, ↑ ou espaço  ·  botão da bota':'W, ↑ or Space  ·  boot button','j ou z  ·  botão do punho':'J or Z  ·  fist button','s, ↓ ou botão do escudo':'S, ↓ or shield button',
'carregar ki':'Charge Ki','loja':'Shop','espaço reservado para os itens da loja.':'Space reserved for shop items.','espaço reservado para som, vídeo e controles.':'Space reserved for sound, video and controls.','aqui aparecerá o ranking dos jogadores.':'The player ranking will appear here.',
'não foi possível fechar automaticamente nesta plataforma. você pode fechar a aba ou a janela.':'Could not close automatically on this platform. You can close the tab or the window.','aqui você não toma dano':'You take no damage here','português':'English','vença 3 partidas':'Win 3 matches','invasão do vilão':'Villain Invasion',
'nível 1':'Level 1','nível 5':'Level 5','nível 10':'Level 10','nível 20':'Level 20','escolha e compre heróis na tela personagem':'Choose and buy heroes on the CHARACTER screen','complete missões para ganhar diamantes. o progresso é salvo e a missão recomeça ao completar.':'Complete missions to earn DIAMONDS. Progress is saved and the mission restarts when completed.',
'as vitórias online vão aparecer aqui.':'Online victories will appear here.','nome de usuário':'Username','as senhas não são iguais.':'The passwords do not match.','escolha um nome e uma senha. anote a senha: não dá para recuperar.':'Choose a name and a password. Write the password down: it cannot be recovered.','já tenho conta':'I already have an account',
'código':'Code','digite o código aqui...':'Enter the code here...','⚙ gerador de códigos':'⚙ CODE GENERATOR','digite um código.':'Enter a code.','não foi possível resgatar.':'Could not redeem.','digite sua mensagem...':'Type your message...','comprar':'Buy','você não é vip':'You are not VIP','não foi possível comprar.':'Could not buy.',
'só vips podem editar a cor do nome.':'Only VIPs can edit the name color.','erro ao salvar a cor.':'Error saving the color.','sala não encontrada.':'Room not found.','modo inválido.':'Invalid mode.','mapa inválido.':'Invalid map.','sala cheia.':'Room is full.','você já está em uma sala.':'You are already in a room.','você não está em uma sala.':'You are not in a room.',
'compre e selecione um personagem na loja antes de jogar.':'Buy and select a character in the shop before playing.','gerador de códigos':'Code Generator','gerar código':'Generate code','nenhum código ainda.':'NO CODES YET.','erro ao listar.':'Error listing.','erro ao gerar.':'Error generating.','administração':'Administration',
'conexão perdida.':'Connection lost.','o servidor não respondeu.':'The server did not respond.','erro.':'Error.','só funciona online.':'Only works online.','da escuridão nasce a luz dourada.':'From the darkness, the golden light is born.','padrão':'Default','próximo personagem':'Next character','página anterior':'Previous page','próxima página':'Next page',
'única':'UNIQUE','poder pequeno: projétil rápido':'Small power: fast projectile','não':'no','restaurar padrão':'RESET TO DEFAULT','concluído':'DONE','arraste um botão para mover. toque nele para mudar o tamanho.':'Drag a button to move it. Tap it to change its size.','botão':'Button','tamanho do botão':'Button size','transparência':'Transparency',
'rankings':'Rankings','jogar':'PLAY','entre na batalha':'ENTER THE BATTLE','lobby':'LOBBY','entre na cidade':'ENTER THE CITY','ajuste seu jogo':'ADJUST YOUR GAME','missões':'MISSIONS','ranking':'RANKING','eventos':'EVENTS','passe':'PASS','config':'SETTINGS','perfil':'Profile',
'enviar':'Send','personagem':'Character','escolha seu herói. ele aparece no centro do menu.':'Choose your hero. It appears at the center of the menu.','chat global':'Global chat','nenhuma mensagem ainda. escreva a primeira!':'No messages yet. Write the first one!','presentes':'Gifts','presentes e recompensas':'Gifts and rewards','ajuda':'Help','como jogar':'How to play','redes':'Social',
'som':'Sound','personagens':'Characters','escolha o mapa':'Choose the map','anfitrião ':'Host ','criar sala ':'Create room','voltar ':'Back','sair do lobby':'Leave lobby','mostrar/ocultar chat':'Show/hide chat','batalha':'BATTLE','natal':'CHRISTMAS','treino':'TRAINING','apagar':'Delete','pacote vip':'VIP Pack','duração de vip':'VIP duration','salvar cor':'SAVE COLOR','cor do seu nome':'Your name color',
'vip ativado! aproveite.':'VIP activated! Enjoy.','cor do nome atualizada!':'Name color updated!','salvar agora':'SAVE NOW','sair da conta':'SIGN OUT','copiar':'COPY','progresso restaurado!':'Progress restored!','ativar':'ACTIVATE','remover':'REMOVE','digite o código.':'Enter the code.','tag removida.':'Tag removed.','discord, youtube e redes':'Discord, YouTube and social media','restaurar':'RESTORE',
'conta':'Account','entrar':'Sign in','entre com o seu nome e a senha.':'Sign in with your name and password.','criar conta':'CREATE ACCOUNT','conta criada! entrando…':'Account created! Signing in…','conectado! entrando…':'Connected! Signing in…','geral':'GENERAL','controles':'CONTROLS','nuvem':'CLOUD','sobre':'ABOUT','idioma':'LANGUAGE','tela cheia':'Full screen',
'mostrar fps na tela':'Show FPS on screen','limitar taxa de quadros':'Limit frame rate','taxa de quadros':'FRAME RATE','tipo de controle':'CONTROL TYPE','setas':'ARROWS','joystick':'JOYSTICK','botões ← → na tela (padrão).':'← → buttons on screen (default).','arraste a esfera: anda, voa e defende.':'Drag the sphere: walk, fly and defend.',
'volume dos efeitos':'EFFECTS VOLUME','efeitos sonoros':'Sound effects','progresso na nuvem':'CLOUD PROGRESS','aguardando conexão com o servidor':'Waiting for server connection','trocou de aparelho?':'SWITCHED DEVICES?','equipe':'STAFF','comunidade':'COMMUNITY','conta ':'ACCOUNT','saiyan legends online':'SAIYAN LEGENDS ONLINE','ativar ':'ACTIVATE',
'derrote 5 oponentes':'Defeat 5 opponents','use o poder de ki 20 vezes':'Use Ki power 20 times','voe por 60 segundos':'Fly for 60 seconds','torneio saiyan':'Saiyan Tournament','fim de semana de xp em dobro':'Double XP weekend','em breve':'Coming soon','jogadores contra jogadores':'PLAYERS VS PLAYERS','jogue com bots':'PLAY WITH BOTS','jogue em dupla contra outra dupla':'PLAY IN A PAIR AGAINST ANOTHER PAIR','personalize sua partida':'CUSTOMIZE YOUR MATCH',
'espada':'SWORD','senha (só se a sala tiver)':'Password (only if the room has one)','nome da sala':'Room name','mapa':'Map','modo':'Mode','vaga':'OPEN','pronto! toque em iniciar partida.':'Ready! Tap Start match.','iniciar partida':'START MATCH','partida encerrada':'MATCH FINISHED','nome da sala ':'Room name','conectado':'Connected','sem servidor: só você vê as mensagens':'No server: only you see the messages',
'habilidade única':'Unique ability','poder':'Power','ouro':'Gold','rubis':'Rubies','diamantes':'Diamonds','vitórias':'Wins','amigos':'Friends'
};
const RULES = [   // textos com partes variáveis (inglês); a ordem importa
  [/^n[ií]vel (\d+)$/i, 'Level $1'], [/^nível /i, 'Level '], [/^lvl\. ?/i, 'LVL. '],
  [/c[óo]digo da sala: ?/i, 'ROOM CODE: '], [/aguardando jogadores: m[ií]nimo de ?/i, 'Waiting for players: minimum of '], [/erro ao carregar o mapa: ?/i, 'Error loading the map: '], [/jogadores insuficientes: m[ií]nimo ?/i, 'Not enough players: minimum '],
  [/habilidade única: ?/i, 'Unique ability: '], [/^controle: ?/i, 'Control: '], [/^criado: ?/i, 'Created: '], [/^código resgatado! ?/i, 'Code redeemed! '], [/^conectado como ?/i, 'Signed in as '], [/^missão: ?\+/i, 'MISSION: +'], [/^nível /i, 'Level '],
  [/^as salas só existem neste navegador: outros jogadores não as veem\.?/i, 'Rooms only exist in this browser: other players do NOT see them.'], [/não foi possível conectar em ?/i, 'Could not connect to '], [/^erro ?/i, 'Error '], [/^concluída/i, 'completed'], [/ · jogadores /i, ' · Players '],
  [/\bNível\b/g, 'Level'], [/\bPoder\b/g, 'Power'], [/\bOuro\b/g, 'Gold'], [/\bRubis\b/g, 'Rubies'], [/\bDiamantes\b/g, 'Diamonds'], [/\bJogadores\b/g, 'Players'], [/\bJogador\b/g, 'Player'], [/ concluída/g, ' completed']
];
const key = s => s.replace(/\s+/g, ' ').trim().toLowerCase();
const caps = s => s === s.toUpperCase() && /[A-ZÀ-Ý]/.test(s);
const ls = { get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } } };
const cur = () => { const l = (window.SLLogin && SLLogin.lang && SLLogin.lang()) || ls.get('sl.lang') || (/^en/i.test(navigator.language || '') ? 'en-US' : 'pt-BR'); return /^en/i.test(l) ? 'en' : 'pt'; };
function tr(s) {   // português → inglês (null se não houver tradução)
  if (typeof s !== 'string' || !/[A-Za-zÀ-ÿ]/.test(s)) return null;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], core = s.trim(); if (!core) return null;
  let v = EN[key(core)]; if (v != null) return lead + (caps(core) && !caps(v) ? v.toUpperCase() : v) + tail;
  let o = core, ch = false;
  for (const [re, to] of RULES) { const n = o.replace(re, (...a) => { ch = true; const m = a[0], out = typeof to === 'string' ? to.replace(/\$(\d)/g, (_, i) => a[+i] || '') : to; return caps(m) && m.length > 2 && /[A-Za-z]/.test(m) ? out.toUpperCase() : out; }); o = n; }
  return ch ? lead + o + tail : null;
}
const t = s => (cur() === 'en' && tr(s)) || s;

/* ── DOM: traduz textos e atributos; guarda os originais para restaurar ── */
const SKIP = '.au,#sp,#sp-intro,.mc-log,.lb-log,.hc-row,.hc-nm,[data-notr],script,style,canvas,textarea,input[type=password]';
const txt = new WeakMap(), att = new WeakMap(), ATTR = ['placeholder', 'title', 'aria-label'];
const skip = n => { const e = n.nodeType === 1 ? n : n.parentElement; return !e || !!(e.closest && e.closest(SKIP)); };
function doText(n) {
  if (skip(n)) return; const st = txt.get(n), v = n.data;
  if (st && (v === st.en || v === st.pt)) { const want = cur() === 'en' ? st.en : st.pt; if (v !== want) n.data = want; return; }
  const en = tr(v); if (en == null) { txt.delete(n); return; }
  const rec = { pt: v, en }; txt.set(n, rec); if (cur() === 'en') n.data = en;
}
function doAttrs(e) {
  if (skip(e)) return; let m = att.get(e); if (!m) att.set(e, m = {});
  ATTR.forEach(a => { if (!e.hasAttribute(a)) return; const v = e.getAttribute(a), st = m[a];
    if (st && (v === st.en || v === st.pt)) { const want = cur() === 'en' ? st.en : st.pt; if (v !== want) e.setAttribute(a, want); return; }
    const en = tr(v); if (en == null) { delete m[a]; return; } m[a] = { pt: v, en }; if (cur() === 'en') e.setAttribute(a, en); });
}
function scan(root) {
  if (!root) return; if (root.nodeType === 3) return doText(root); if (root.nodeType !== 1) return;
  doAttrs(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doAttrs(n);
}
let q = new Set(), pend = 0;
const flush = () => { pend = 0; const a = q; q = new Set(); a.forEach(n => { try { if (n.isConnected !== false) scan(n); } catch (_) {} }); };
const push = n => { q.add(n); if (!pend) pend = requestAnimationFrame(flush); };
const mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(push); else if (m.type === 'characterData') push(m.target); else if (m.type === 'attributes') push(m.target); } });
function start() { document.documentElement.lang = cur() === 'en' ? 'en' : 'pt-BR'; scan(document.body); mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR }); }

/* ── tradução automática do chat ── */
const cache = new Map(); try { const o = JSON.parse(localStorage.getItem('sl.trcache') || '[]'); o.forEach(([k, v]) => cache.set(k, v)); } catch (_) {}
const save = () => { try { localStorage.setItem('sl.trcache', JSON.stringify([...cache].slice(-120))); } catch (_) {} };
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
async function gtx(text, to) {
  const r = await timeout(fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + to + '&dt=t&q=' + encodeURIComponent(text)), 6000); if (!r.ok) throw new Error('gtx ' + r.status);
  const j = await r.json(); return { text: (j[0] || []).map(x => x[0]).join(''), from: j[2] || '' };
}
async function mymemory(text, to) {
  const from = to === 'en' ? 'pt' : 'en', r = await timeout(fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to), 6000); if (!r.ok) throw new Error('mm ' + r.status);
  const j = await r.json(); const o = j && j.responseData && j.responseData.translatedText; if (!o || /MYMEMORY WARNING|INVALID/i.test(o)) throw new Error('mm'); return { text: o, from };
}
async function translate(text, to) {   // → texto traduzido (ou o mesmo texto se já estiver no idioma de destino / se falhar)
  const k = to + '|' + text; if (cache.has(k)) return cache.get(k);
  let out = null; try { const r = await gtx(text, to); out = r.from && r.from.slice(0, 2) === to ? text : r.text; } catch (_) { try { const r = await mymemory(text, to); out = r.text; } catch (__) {} }
  if (out == null) return text; if (out.trim().toLowerCase() === text.trim().toLowerCase()) out = text; cache.set(k, out); save(); return out;
}
/* Traduz uma mensagem de chat recebida (m = {name,text,...}); chama done() quando m.text for trocado pela tradução. */
function chat(m, done, mine) {
  if (!m || m.tr != null || !m.text || m.local || (mine && m.name === mine)) return; const to = cur(); if (!/[A-Za-zÀ-ÿ]{2}/.test(m.text)) return; m.tr = 0; m.orig = m.text; m.trTo = to;
  translate(m.text, to).then(out => { if (out && out !== m.orig) { m.text = out + ' 🌐'; m.tr = 1; try { done && done(m); } catch (_) {} } });
}

function set(id) {   // 'en-US' | 'pt-BR'
  if (window.SLLogin && SLLogin.setLang) { SLLogin.setLang(id); } else { try { localStorage.setItem('sl.lang', id); } catch (_) {} }
  apply();
}
function apply() { document.documentElement.lang = cur() === 'en' ? 'en' : 'pt-BR'; scan(document.body); try { window.dispatchEvent(new CustomEvent('sl:lang', { detail: cur() })); } catch (_) {} }
window.SLI18n = { t, tr, cur, set, apply, chat, translate, EN };
if (window.SLLogin && SLLogin.setLang && !SLLogin.__w) { const o = SLLogin.setLang; SLLogin.setLang = id => { o(id); apply(); }; SLLogin.__w = 1; }
if (document.body) start(); else addEventListener('DOMContentLoaded', start);
})();
