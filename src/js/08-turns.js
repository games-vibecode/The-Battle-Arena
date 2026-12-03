function beginTurn(p) {
  const P = G.players[p];
  if (G.turn > 1) P.stars += income(p);
  for (const u of G.units)
    if (u.owner === p) {
      u.moved = false;
      u.attacked = false;
      if (UNITS[u.type].sk.includes('regen') && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + 2);
    }
  checkTasks(p);
}
const seatOnline = P => !NET || !P.cid || (NET.lobby && NET.lobby.clients.some(c => c.cid === P.cid && c.online));
function seatCanAct(s) {
  if (!G || G.over || s < 0) return false;
  const P = G.players[s];
  if (!P || !P.alive || P.ai) return false;
  if (G.phase === 'humans') return !G.ready.includes(s);
  return G.cur === s;
}
function nextTurnNumber() {
  G.turn++;
  G.props = G.props.filter(x => x.turn >= G.turn - 3);
  if ((G.mode === 'perf' || G.mode === 'might') && G.turn > G.maxTurns) {
    G.turn = G.maxTurns;
    timeUp();
    return false;
  }
  return true;
}
async function playAI(p, asHuman) {
  G.cur = p;
  G.aiFor = asHuman ? p : -1;
  if (asHuman) note(-1, 'A IA joga por ' + pLabel(p) + ' enquanto essa vaga está fora da rede.');
  pub();
  refresh();
  try {
    await aiTurn(p);
  } finally {
    G.aiFor = -1;
  }
}
async function advance() {
  if (aiRunning) return;
  aiRunning = true;
  busy = true;
  try {
    if (checkEnd()) {
      pub();
      return;
    }
    if (G.simul) {
      await simulCycle();
      return;
    }
    let p = G.cur;
    for (let guard = 0; guard < 40; guard++) {
      p++;
      if (p >= G.players.length) {
        p = 0;
        if (!nextTurnNumber()) {
          pub();
          return;
        }
      }
      const P = G.players[p];
      if (!P.alive) continue;
      beginTurn(p);
      G.cur = p;
      G.turnStart = Date.now();
      if (P.ai || !seatOnline(P)) {
        await playAI(p, !P.ai);
        if (checkEnd()) {
          pub();
          return;
        }
        continue;
      }
      note(p, 'Seu turno começou.');
      pub();
      break;
    }
  } finally {
    aiRunning = false;
    saveLocal();
    onTurnChanged();
  }
}
async function simulCycle() {
  if (G.phase === 'humans') {
    G.phase = 'ai';
    for (let p = 0; p < G.players.length; p++) {
      const P = G.players[p];
      if (!P.alive) continue;
      if (P.ai) {
        beginTurn(p);
        await playAI(p, false);
        if (checkEnd()) {
          pub();
          return;
        }
      }
    }
    if (!nextTurnNumber()) {
      pub();
      return;
    }
  }
  G.phase = 'humans';
  G.cur = -2;
  G.ready = [];
  G.turnStart = Date.now();
  for (const p of humanSeats()) {
    beginTurn(p);
    note(p, 'Novo turno: todos jogam ao mesmo tempo.');
  }
  for (const p of humanSeats())
    if (!seatOnline(G.players[p])) {
      await playAI(p, true);
      G.cur = -2;
      if (!G.ready.includes(p)) G.ready.push(p);
    }
  pub();
}
function allReady() {
  return humanSeats().every(p => G.ready.includes(p));
}
