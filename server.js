// Servidor da sala em rede local para Coroas de Ladrilho.
// Uso: npm start   (ou: node server.js)
// Variáveis opcionais:
//   PORT=8082        porta (padrão 8080)
//   HOST=192.168.0.10  interface onde escutar (padrão 0.0.0.0 = todas; use 127.0.0.1 para só este PC)
//   SENHA=segredo    exige senha para entrar na sala (recomendado em redes compartilhadas)
//   SAVE_FILE=...    arquivo onde a partida em andamento é salva (padrão sala-salva.json)
// Não exponha este servidor na internet: ele foi feito para a rede local e não tem contas de usuário.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const SENHA = process.env.SENHA || '';
const PAGE = path.join(__dirname, 'index.html');
const SAVE = process.env.SAVE_FILE || path.join(__dirname, 'sala-salva.json');
const SRC = path.join(__dirname, 'src');
const builder = fs.existsSync(SRC) ? require('./tools/build.js') : null;

const MAX_BODY = 2 * 1024 * 1024; // o estado de um mapa 22×22 fica bem abaixo disso
const MAX_ACT = 2048; // uma ação é um objeto pequeno
const MAX_CLIENTS = 40;
const RATE = { windowMs: 10000, max: 120, chat: 8 }; // por cliente, a cada 10 s (o anfitrião publicando estado não conta)

// Configurações aceitas da sala (o anfitrião só escolhe entre estes valores).
const SETTINGS = {
  size: [11, 14, 18, 22],
  mode: ['dom', 'perf', 'glory', 'might'],
  diff: ['easy', 'normal', 'hard'],
  timer: [0, 60, 90, 120],
  target: [4000, 6000, 9000],
  ai: [0, 1, 2, 3, 4],
  map: ['pangea', 'continents', 'archi', 'water'],
  simul: [false, true]
};
const DEFAULT_SETTINGS = {
  size: 14,
  mode: 'dom',
  diff: 'normal',
  timer: 90,
  target: 6000,
  ai: 1,
  map: 'pangea',
  simul: false
};
function cleanSettings(s, base = DEFAULT_SETTINGS) {
  const out = {};
  for (const k of Object.keys(SETTINGS)) out[k] = s && SETTINGS[k].includes(s[k]) ? s[k] : base[k];
  return out;
}

// Com src/ presente, a página é montada a cada requisição: edite e recarregue o navegador.
function loadPage(cb) {
  if (builder) {
    try {
      return cb(null, builder.buildPage());
    } catch (e) {
      return cb(e);
    }
  }
  fs.readFile(PAGE, 'utf8', cb);
}

// Comparação de senha em tempo constante.
function senhaOk(v) {
  if (!SENHA) return true;
  const a = crypto
    .createHash('sha256')
    .update(String(v || ''))
    .digest();
  const b = crypto.createHash('sha256').update(SENHA).digest();
  return crypto.timingSafeEqual(a, b);
}
const validCid = cid => typeof cid === 'string' && /^[a-z0-9]{4,32}$/i.test(cid);
const cleanName = n =>
  String(n || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, 18) || 'Jogador';

const clients = new Map(); // cid -> { name, tribe, streams:Set<res>, hits:[], chats:[] }
const lobby = { host: null, settings: { ...DEFAULT_SETTINGS }, started: false };
let lastState = null;
let savedState = null;

try {
  const saved = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
  if (saved && typeof saved.state === 'string') {
    savedState = saved.state;
    lobby.settings = cleanSettings(saved.settings);
    console.log(
      'Partida salva encontrada (' + new Date(saved.at).toLocaleString() + '). O anfitrião pode retomá-la na sala.'
    );
  }
} catch (e) {
  /* sem partida salva */
}

let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!lastState) return;
    fs.writeFile(SAVE, JSON.stringify({ at: Date.now(), settings: lobby.settings, state: lastState }), err => {
      if (err) console.error('Falha ao salvar:', err.message);
    });
  }, 1500);
}

// Devolve o cliente; cria um novo só se ainda houver vaga na sala.
function client(cid, create) {
  if (clients.has(cid)) return clients.get(cid);
  if (!create) return null;
  if (clients.size >= MAX_CLIENTS) {
    // abre espaço removendo quem está desconectado e não tem civilização escolhida
    for (const [id, c] of clients) if (!c.streams.size && c.tribe == null && id !== lobby.host) clients.delete(id);
    if (clients.size >= MAX_CLIENTS) return null;
  }
  const c = { name: 'Jogador', tribe: null, streams: new Set(), hits: [], chats: [] };
  clients.set(cid, c);
  return c;
}
function limited(list, max) {
  const now = Date.now();
  while (list.length && now - list[0] > RATE.windowMs) list.shift();
  if (list.length >= max) return true;
  list.push(now);
  return false;
}
const online = c => c.streams.size > 0;
function lobbyView() {
  return {
    host: lobby.host,
    settings: lobby.settings,
    started: lobby.started,
    saved: !!savedState && !lobby.started,
    clients: [...clients].map(([cid, c]) => ({ cid, name: c.name, tribe: c.tribe, online: online(c) }))
  };
}
function write(res, obj) {
  res.write('data: ' + JSON.stringify(obj) + '\n\n');
}
function broadcast(obj, except) {
  for (const [cid, c] of clients) if (cid !== except) for (const r of c.streams) write(r, obj);
}
function sendTo(cid, obj) {
  const c = clients.get(cid);
  if (c) for (const r of c.streams) write(r, obj);
}
function fixHost() {
  const h = lobby.host && clients.get(lobby.host);
  if (h && online(h)) return;
  const next = [...clients].find(([, c]) => online(c));
  lobby.host = next ? next[0] : null;
}
function pushLobby() {
  fixHost();
  broadcast({ t: 'lobby', lobby: lobbyView() });
}

// Trata uma mensagem. Devolve um código HTTP.
function handle(cid, msg) {
  const c = client(cid, msg.t === 'join');
  if (!c) return msg.t === 'join' ? 503 : 403;
  const isHost = lobby.host === cid;
  if (!(isHost && msg.t === 'state') && limited(c.hits, RATE.max)) return 429;
  switch (msg.t) {
    case 'join':
      c.name = cleanName(msg.name);
      if (!lobby.host) lobby.host = cid;
      pushLobby();
      break;
    case 'pick': {
      const tribe = msg.tribe;
      if (lobby.started || !Number.isInteger(tribe) || tribe < 0 || tribe > 4) break;
      const taken = [...clients].some(([id, o]) => id !== cid && o.tribe === tribe && online(o));
      if (!taken) c.tribe = tribe;
      pushLobby();
      break;
    }
    case 'settings':
      if (isHost && msg.settings && typeof msg.settings === 'object') {
        lobby.settings = cleanSettings(msg.settings, lobby.settings);
        pushLobby();
      }
      break;
    case 'state':
      // só o anfitrião publica o estado da partida
      if (typeof msg.state !== 'string' || !isHost) break;
      lastState = msg.state;
      if (!lobby.started) {
        lobby.started = true;
        savedState = null;
        pushLobby();
      }
      broadcast({ t: 'state', state: msg.state }, cid);
      if (msg.state.includes('"over":true')) {
        clearTimeout(saveTimer);
        fs.unlink(SAVE, () => {});
      } else scheduleSave();
      break;
    case 'act':
      // vai só para o anfitrião, junto com o remetente, para ele conferir se a vaga é mesmo de quem enviou
      if (!msg.a || typeof msg.a !== 'object' || JSON.stringify(msg.a).length > MAX_ACT) return 400;
      if (lobby.host) sendTo(lobby.host, { t: 'act', a: msg.a, from: cid });
      break;
    case 'claim':
      if (!Number.isInteger(msg.seat) || msg.seat < 0 || msg.seat > 4) return 400;
      if (lobby.host) sendTo(lobby.host, { t: 'claim', seat: msg.seat, cid, name: c.name });
      break;
    case 'resume':
      if (!isHost || !savedState) break;
      lastState = savedState;
      savedState = null;
      lobby.started = true;
      broadcast({ t: 'state', state: lastState });
      pushLobby();
      break;
    case 'chat': {
      const text = String(msg.text || '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .trim()
        .slice(0, 120);
      if (!text) break;
      if (limited(c.chats, RATE.chat)) return 429;
      broadcast({ t: 'chat', name: c.name, text });
      break;
    }
    case 'reset':
      if (!isHost) break;
      lastState = null;
      savedState = null;
      lobby.started = false;
      fs.unlink(SAVE, () => {});
      broadcast({ t: 'reset' });
      pushLobby();
      break;
    default:
      return 400;
  }
  return 204;
}

// Cabeçalhos de proteção: a página só carrega scripts próprios (embutidos) e as fontes do Google,
// não pode ser embutida em outro site e só conversa com este servidor.
const PAGE_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer'
};
const API_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    loadPage((err, data) => {
      if (err) {
        console.error('Falha ao montar a página:', err.message);
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', ...API_HEADERS });
        res.end('Falha ao montar a página. Veja o terminal do servidor.');
        return;
      }
      res.writeHead(200, PAGE_HEADERS);
      res.end(
        '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' +
          data +
          '</body></html>'
      );
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json', ...API_HEADERS });
    res.end(JSON.stringify({ ok: true, game: 'coroas', senha: !!SENHA }));
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/events') {
    const cid = url.searchParams.get('cid');
    if (!validCid(cid)) {
      res.writeHead(400, API_HEADERS);
      res.end();
      return;
    }
    if (!senhaOk(url.searchParams.get('senha'))) {
      res.writeHead(403, API_HEADERS);
      res.end();
      return;
    }
    const c = client(cid, true);
    if (!c) {
      res.writeHead(503, API_HEADERS);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive', ...API_HEADERS });
    res.write('retry: 1500\n\n');
    c.streams.add(res);
    fixHost();
    write(res, { t: 'hello', lobby: lobbyView(), state: lobby.started ? lastState : null });
    pushLobby();
    req.on('close', () => {
      c.streams.delete(res);
      setTimeout(pushLobby, 1500);
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/send') {
    let body = '';
    let size = 0;
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_BODY) {
        aborted = true;
        res.writeHead(413, API_HEADERS);
        res.end();
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      if (aborted) return;
      let code = 400;
      try {
        const { cid, senha, msg } = JSON.parse(body);
        if (!senhaOk(senha)) code = 403;
        else if (validCid(cid) && msg && typeof msg === 'object' && typeof msg.t === 'string') code = handle(cid, msg);
      } catch (e) {
        code = 400;
      }
      res.writeHead(code, API_HEADERS);
      res.end();
    });
    return;
  }
  res.writeHead(404, API_HEADERS);
  res.end();
});

setInterval(() => {
  for (const c of clients.values()) for (const r of c.streams) r.write(': ping\n\n');
}, 15000);

server.listen(PORT, HOST, () => {
  console.log('\nCoroas de Ladrilho: sala aberta na porta ' + PORT + (SENHA ? ' (com senha)' : '') + '\n');
  console.log('Neste computador:  http://localhost:' + PORT);
  if (HOST === '0.0.0.0')
    for (const list of Object.values(os.networkInterfaces()))
      for (const a of list || [])
        if (a.family === 'IPv4' && !a.internal) console.log('Para os colegas:   http://' + a.address + ':' + PORT);
  if (!SENHA) console.log('\nDica: em rede compartilhada, use SENHA=algo para que só os colegas entrem.');
  if (builder) console.log('\nA página é montada de src/ a cada recarga: edite e recarregue o navegador.');
  console.log('\nSe o Windows perguntar, permita o acesso na rede privada. Ctrl+C fecha a sala.\n');
});
