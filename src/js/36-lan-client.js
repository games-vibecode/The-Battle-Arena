let pendingEnd = null,
  prevOnline = null;
const store = {
  get(k) {
    try {
      return sessionStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      sessionStorage.setItem(k, v);
    } catch (e) {}
  }
};
// Devolve null sem servidor; senão { senha: true/false } (se a sala pede senha).
async function netAvailable() {
  if (!/^https?:$/.test(location.protocol)) return null;
  try {
    const r = await fetch('/api/ping', { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.game === 'coroas' ? { senha: !!j.senha } : null;
  } catch (e) {
    return null;
  }
}
// Entra na sala. Devolve false se a senha estiver errada ou a sala estiver cheia.
async function netConnect(name, senha = '') {
  let cid = store.get('coroas-cid');
  if (!/^[a-z0-9]{12}$/.test(cid || '')) {
    cid = '';
    while (cid.length < 12) cid += Math.random().toString(36).slice(2);
    cid = cid.slice(0, 12);
    store.set('coroas-cid', cid);
  }
  store.set('coroas-name', name);
  LS.set('coroas-name', name);
  const post = m =>
    fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cid, senha, msg: m })
    });
  NET = {
    cid,
    name,
    lobby: null,
    isHost: () => !!(NET.lobby && NET.lobby.host === cid),
    send: m => post(m).catch(() => toast('Sem conexão com a sala.'))
  };
  const r = await post({ t: 'join', name }).catch(() => null);
  if (!r || r.status === 403 || r.status === 503) {
    NET = null;
    toast(!r ? 'Sem conexão com a sala.' : r.status === 403 ? 'Senha da sala incorreta.' : 'A sala está cheia.');
    return false;
  }
  const es = new EventSource('/api/events?cid=' + encodeURIComponent(cid) + '&senha=' + encodeURIComponent(senha));
  es.onmessage = e => {
    try {
      onNet(JSON.parse(e.data));
    } catch (err) {
      console.error(err);
    }
  };
  es.onerror = () => {
    $('#lobbyWhy').textContent = 'Reconectando à sala...';
  };
}
function noticeOnline() {
  if (!G || !NET || !NET.lobby) return;
  const now = {};
  for (const c of NET.lobby.clients) now[c.cid] = c.online;
  if (prevOnline)
    G.players.forEach((P, i) => {
      if (!P.cid || P.ai || i === ME) return;
      if (prevOnline[P.cid] && !now[P.cid])
        toast(pLabel(i) + ' caiu da rede. A IA assume essa vaga até a pessoa voltar.');
      if (prevOnline[P.cid] === false && now[P.cid]) toast(pLabel(i) + ' voltou à partida.');
    });
  prevOnline = now;
}
function onNet(m) {
  if (m.t === 'hello' || m.t === 'lobby') {
    NET.lobby = m.lobby;
    if (m.t === 'hello' && m.state) {
      applyRemote(m.state, true);
      return;
    }
    if (!G) showLobby();
    else {
      noticeOnline();
      renderLobby();
      refresh();
    }
    return;
  }
  if (m.t === 'state') {
    const s = unpack(m.state);
    if (!G || s.seq > G.seq || s.over !== G.over) applyRemote(s, !G);
    return;
  }
  if (m.t === 'act') {
    // só aceita ação para a vaga que pertence a quem enviou
    const owner = G && m.a && G.players[m.a.seat];
    if (NET.isHost() && G && owner && owner.cid === m.from) {
      if (applyAct(m.a)) {
        if (m.a.k !== 'end') pub();
        commit();
      }
    }
    return;
  }
  if (m.t === 'claim') {
    if (NET.isHost() && G) {
      const P = G.players[m.seat];
      if (P && !P.ai && P.alive && !seatOnline(P)) {
        P.cid = m.cid;
        P.pname = m.name;
        note(-1, m.name + ' assumiu ' + P.name + '.');
        pub();
        // o anfitrião não recebe de volta o estado que publica: se foi ele quem assumiu, atualiza a vaga aqui
        if (m.cid === NET.cid) {
          ME = m.seat;
          seen.fx = G.fxId;
          seen.log[ME] = G.logId;
          centerOn(ME);
          onTurnChanged();
        }
        commit();
      }
    }
    return;
  }
  if (m.t === 'chat') {
    toast(m.name + ': ' + m.text, 'chat');
    return;
  }
  if (m.t === 'reset') {
    G = null;
    ME = -1;
    SEL = null;
    overShown = false;
    ['#over', '#hud', '#panel', '#board', '#chatbox', '#summary', '#coach'].forEach(s => ($(s).hidden = true));
    showLobby();
    dirty = true;
  }
}
// O estado vem do anfitrião, que pode ser qualquer pessoa da rede: campos que viram HTML ou estilo
// (cor e nome da civilização) são refeitos a partir dos dados locais.
function sanitizeState(s) {
  for (const P of s.players) {
    const t = Number.isInteger(P.tribe) && TRIBES[P.tribe] ? P.tribe : 0;
    P.tribe = t;
    P.color = TRIBES[t].c;
    P.name = TRIBES[t].n;
    P.pname = String(P.pname || '').slice(0, 18);
  }
  return s;
}
function applyRemote(s, first) {
  if (typeof s === 'string') s = unpack(s);
  sanitizeState(s);
  lastStateAt = Date.now();
  const prev = G ? new Map(G.units.map(u => [u.id, [u.x, u.y]])) : null;
  const now = performance.now();
  G = s;
  reocc();
  if (prev)
    for (const u of G.units) {
      const o = prev.get(u.id);
      if (o && (o[0] !== u.x || o[1] !== u.y))
        anims.push({ id: u.id, fx: o[0], fy: o[1], tx: u.x, ty: u.y, t0: now, d: 200 });
    }
  const was = ME;
  ME = G.players.findIndex(P => P.cid === NET.cid);
  if (first || was !== ME) {
    seen.fx = G.fxId;
    if (ME >= 0) {
      seen.log[ME] = G.logId;
      sumFrom[ME] = G.logId;
    }
    startHud();
    centerOn(ME >= 0 ? ME : 0);
    if (ME < 0 && first) toast('A partida já começou. Você está assistindo e pode assumir uma vaga livre.');
  }
  if (!G.over) overShown = false;
  noticeOnline();
  onTurnChanged();
}
function showLobby() {
  $('#start').hidden = true;
  $('#lobby').hidden = false;
  renderLobby();
}
function renderLobby() {
  if (!NET || !NET.lobby) return;
  const L = NET.lobby,
    me = L.clients.find(c => c.cid === NET.cid);
  $('#lobbyAddr').innerHTML =
    'Endereço para os colegas: <code>' + esc(location.host) + '</code> · todos precisam estar na mesma rede.';
  $('#lobbyPlayers').innerHTML = L.clients
    .filter(c => c.online || c.tribe != null)
    .map(
      c =>
        `<li><span class="dot ${c.online ? '' : 'off'}"></span><b>${esc(c.name)}</b>${c.cid === L.host ? ' · anfitrião' : ''}${c.cid === NET.cid ? ' (você)' : ''}<span class="hint" style="margin-left:auto">${c.tribe != null ? TRIBES[c.tribe].n : 'escolhendo...'}</span></li>`
    )
    .join('');
  const takenBy = i => {
    const c = L.clients.find(c => c.tribe === i && c.online && c.cid !== NET.cid);
    return c ? c.name : null;
  };
  tribeCards('#lobbyTribes', me ? me.tribe : null, takenBy, i => NET.send({ t: 'pick', tribe: i }));
  const host = NET.isHost(),
    S = L.settings;
  $('#lobbyHost').hidden = !host;
  if (S.map == null) S.map = 'pangea';
  if (S.simul == null) S.simul = false;
  const humans = L.clients.filter(c => c.online && c.tribe != null).length;
  if (host) {
    const sendS = () => NET.send({ t: 'settings', settings: S });
    seg(
      '#lAi',
      [0, 1, 2, 3, 4].map(n => [n, n === 0 ? 'Nenhuma' : String(n), () => humans + n > 5]),
      S,
      'ai',
      sendS
    );
    seg('#lSize', SIZES, S, 'size', sendS);
    seg('#lMap', MAPL, S, 'map', sendS);
    seg('#lMode', MODEL, S, 'mode', sendS);
    seg(
      '#lSimul',
      [
        [false, 'Um por vez'],
        [true, 'Todos ao mesmo tempo']
      ],
      S,
      'simul',
      sendS
    );
    $('#lTargetWrap').hidden = S.mode !== 'glory';
    seg('#lTarget', TARGETS, S, 'target', sendS);
    seg('#lTimer', TIMERS, S, 'timer', sendS);
    seg('#lDiff', DIFFS, S, 'diff', sendS);
  }
  const mm = MODEL.find(m => m[0] === S.mode);
  $('#lobbyGuest').textContent = host
    ? ''
    : `O anfitrião configura a partida: ${mm ? mm[1] : S.mode}, mapa ${MAPS[S.map] || ''} ${S.size}×${S.size}, turnos ${S.simul ? 'simultâneos' : 'um por vez'}, ${S.ai} vaga(s) para a IA, tempo por turno ${S.timer ? S.timer + ' s' : 'sem limite'}.`;
  const waiting = L.clients.filter(c => c.online && c.tribe == null);
  let why = '';
  if (!host) why = L.started ? 'A partida já está em andamento.' : 'Aguardando o anfitrião começar.';
  else if (waiting.length) why = 'Esperando ' + waiting.map(c => c.name).join(', ') + ' escolher a civilização.';
  else if (humans + Math.min(S.ai, 5 - humans) < 2) why = 'São precisos pelo menos 2 jogadores (humanos ou IA).';
  $('#lobbyWhy').textContent = why;
  $('#bLanStart').hidden = !host;
  $('#bLanStart').disabled = !!why;
  $('#bLanResume').hidden = !(host && L.saved);
}
$('#bJoin').onclick = async () => {
  const n = $('#lanName').value.trim() || 'Jogador';
  if (await netConnect(n, $('#lanPass').value)) showLobby();
};
async function lanStartGame() {
  const L = NET.lobby,
    S = L.settings;
  const hs = L.clients.filter(c => c.online && c.tribe != null);
  const seats = hs.map(c => ({ tribe: c.tribe, human: true, cid: c.cid, pname: c.name }));
  const freeT = [0, 1, 2, 3, 4].filter(i => !seats.some(s => s.tribe === i)).sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(S.ai, 5 - seats.length); i++) seats.push({ tribe: freeT[i], human: false });
  seats.sort(() => Math.random() - 0.5);
  overShown = false;
  seen.log = {};
  seen.fx = 0;
  newGame({
    seats,
    size: S.size,
    mode: S.mode,
    diff: S.diff,
    timer: S.timer,
    target: S.target,
    map: S.map || 'pangea',
    simul: !!S.simul
  });
  ME = G.players.findIndex(P => P.cid === NET.cid);
  startHud();
  centerOn(ME);
  await advance();
}
$('#bLanStart').onclick = lanStartGame;
$('#bLanResume').onclick = () => NET.send({ t: 'resume' });
$('#bChat').onclick = () => {
  const f = $('#chatbox');
  f.hidden = !f.hidden;
  if (!f.hidden) $('#chatIn').focus();
};
$('#chatbox').onsubmit = e => {
  e.preventDefault();
  const v = $('#chatIn').value.trim();
  if (!v || !NET) return;
  NET.send({ t: 'chat', name: NET.name, text: v });
  $('#chatIn').value = '';
};
