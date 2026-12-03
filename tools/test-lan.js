// Teste de ponta a ponta da rede local: sobe um servidor temporário e conecta 3 "navegadores".
// Um jogador cai no turno 3; um quarto entra e assume a vaga. No fim, todos precisam ter o mesmo estado.
// Uso: npm run test:lan            (turnos simultâneos e depois um por vez)
'use strict';
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { createGame } = require('./harness.js');

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function startServer(port, save = path.join(os.tmpdir(), 'coroas-teste-' + port + '.json')) {
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), SAVE_FILE: save },
    stdio: 'ignore'
  });
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch('http://localhost:' + port + '/api/ping');
      if (r.ok) return child;
    } catch (e) {}
    await sleep(100);
  }
  child.kill();
  throw new Error('servidor de teste não subiu');
}

// Um turno "humano" pela interface: move até 4 unidades, pesquisa algo, escolhe recompensas, encerra.
async function playTurn(C) {
  const a = C.api,
    G = a.G,
    me = a.ME;
  for (const u of a.myUnits(me).slice(0, 4)) {
    const options = [...a.reachable(u).keys()];
    if (!options.length) continue;
    const k = options[(Math.random() * options.length) | 0];
    a.act({ k: 'move', u: u.id, x: k % G.w, y: (k / G.w) | 0 });
    await sleep(60);
  }
  const tech = a.availTechs(me).find(k => a.techCost(me, k) <= a.G.players[me].stars);
  if (tech) {
    a.act({ k: 'tech', tech });
    await sleep(60);
  }
  for (const pe of a.G.pendingLv)
    if (pe.p === me) {
      a.act({ k: 'reward', c: pe.c, ch: 0 });
      await sleep(60);
    }
  a.endTurnClick();
  C.turns = (C.turns || 0) + 1;
}

async function scenario(simul) {
  const port = 20000 + ((Math.random() * 20000) | 0);
  const server = await startServer(port);
  const base = 'http://localhost:' + port;
  try {
    const A = createGame({ base }),
      B = createGame({ base }),
      C = createGame({ base });
    A.tag = 'Ana';
    B.tag = 'Bia';
    C.tag = 'Caio';
    A.api.netConnect('Ana');
    await sleep(250);
    B.api.netConnect('Bia');
    C.api.netConnect('Caio');
    await sleep(300);
    await A.api.NET.send({ t: 'pick', tribe: 1 });
    await B.api.NET.send({ t: 'pick', tribe: 0 });
    await C.api.NET.send({ t: 'pick', tribe: 4 });
    await A.api.NET.send({
      t: 'settings',
      settings: { size: 14, mode: 'dom', diff: 'normal', timer: 0, target: 6000, ai: 1, map: 'continents', simul }
    });
    await sleep(400);
    await A.api.lanStartGame();
    await sleep(800);

    // trapaças que precisam ser ignoradas: Bia age pela vaga da Ana e tenta publicar um estado falso
    const seqBefore = A.api.G.seq;
    const anaUnit = A.api.myUnits(A.api.ME)[0];
    const [ox, oy] = [anaUnit.x, anaUnit.y];
    const spot = [...A.api.reachable(anaUnit).keys()][0];
    const anaWasFree = A.api.canAct() || A.api.G.phase === 'humans';
    await B.api.NET.send({
      t: 'act',
      a: { k: 'move', u: anaUnit.id, x: spot % 14, y: (spot / 14) | 0, seat: A.api.ME }
    });
    const fake = A.api.unpack(A.api.pack());
    fake.seq += 1000;
    fake.players.forEach(P => (P.stars = 999));
    await B.api.NET.send({ t: 'state', state: JSON.stringify(fake) });
    await sleep(700);
    const moved = A.api.G.units.find(u => u.id === anaUnit.id);
    if (anaWasFree && (moved.x !== ox || moved.y !== oy)) throw new Error('ação pela vaga de outro foi aceita');
    if (A.api.G.players.some(P => P.stars === 999) || A.api.G.seq >= seqBefore + 1000)
      throw new Error('estado publicado por quem não é anfitrião foi aceito');
    console.log('  trapaças ignoradas: ação pela vaga de outro e estado falso');

    const players = [A, B, C];
    let dropped = false,
      D = null,
      aiTook = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 45000) {
      const g = A.api.G;
      if (!g || g.over) break;
      // o registro guarda só as últimas mensagens, então o aviso é conferido durante a partida
      if (g.log.some(e => /A IA joga por/.test(e.text))) aiTook = true;
      for (const X of players) {
        if (X.dead || !X.api.G || X.busy || !X.api.canAct()) continue;
        X.busy = true;
        playTurn(X).finally(() => (X.busy = false));
      }
      if (!dropped && g.turn >= 3) {
        dropped = true;
        C.dead = true;
        C.eventSource.close();
      }
      if (dropped && !D && g.turn >= 5) {
        D = createGame({ base });
        D.tag = 'Davi';
        D.api.netConnect('Davi');
        await sleep(800);
        const seat = D.api.G.players.findIndex(P => P.pname === 'Caio');
        await D.api.NET.send({ t: 'claim', seat });
        await sleep(1000);
        if (D.api.ME !== seat) throw new Error('Davi não conseguiu assumir a vaga');
        players.push(D);
      }
      await sleep(150);
    }
    await sleep(1500);
    const sig = X => {
      const g = X.api.G;
      return g.seq + '|' + g.turn + '|' + g.units.map(u => u.id + '@' + u.x + ',' + u.y + ':' + u.hp).join(';');
    };
    const same = [B, D].filter(Boolean).every(X => sig(X) === sig(A));
    if (A.api.G.log.some(e => /A IA joga por/.test(e.text))) aiTook = true;
    console.log(
      (simul ? 'Simultâneo' : 'Um por vez') +
        ': turno ' +
        A.api.G.turn +
        ', seq ' +
        A.api.G.seq +
        ', turnos jogados ' +
        players.map(X => X.tag + '=' + (X.turns || 0)).join(' ') +
        ', estados iguais=' +
        same +
        ', IA assumiu vaga=' +
        aiTook +
        ', vaga reassumida=' +
        !!D
    );
    if (!same) throw new Error('os clientes terminaram com estados diferentes');
    if (!aiTook) throw new Error('a IA não assumiu a vaga de quem caiu');
  } finally {
    server.kill();
  }
}

// Servidor reiniciado com uma partida salva: a anfitriã retoma, assume a vaga antiga e o jogo continua.
async function resumeScenario() {
  const fs = require('fs');
  const port = 20000 + ((Math.random() * 20000) | 0);
  const save = path.join(os.tmpdir(), 'coroas-retomar-' + port + '.json');
  const old = createGame({ fastTimers: true });
  old.api.newGame({
    seats: [
      { tribe: 1, human: true, cid: 'cid-antigo', pname: 'Ana' },
      { tribe: 0, human: false }
    ],
    size: 11,
    mode: 'dom',
    diff: 'easy',
    timer: 0,
    target: 6000,
    map: 'pangea'
  });
  Object.assign(old.api.G, { cur: 0, turn: 3, phase: 'seq' });
  const settings = { size: 11, mode: 'dom', diff: 'easy', timer: 0, target: 6000, ai: 1, map: 'pangea', simul: false };
  fs.writeFileSync(save, JSON.stringify({ at: Date.now(), settings, state: old.api.pack() }));
  const server = await startServer(port, save);
  const base = 'http://localhost:' + port;
  try {
    const A = createGame({ base });
    A.api.netConnect('Ana');
    await sleep(600);
    if (!A.api.NET.lobby.saved) throw new Error('a sala não ofereceu a partida salva');
    await A.api.NET.send({ t: 'resume' });
    await sleep(800);
    if (!A.api.G || A.api.G.turn !== 3) throw new Error('a partida salva não voltou no turno 3');
    if (A.api.ME !== -1) throw new Error('quem chega com outro aparelho deveria entrar como espectador');
    await A.api.NET.send({ t: 'claim', seat: 0 });
    await sleep(800);
    if (A.api.ME !== 0) throw new Error('não conseguiu assumir a vaga antiga');
    if (!A.api.canAct()) throw new Error('assumiu a vaga mas não pode jogar');
    A.api.endTurnClick();
    for (let i = 0; i < 100 && A.api.G.turn === 3; i++) await sleep(100);
    if (A.api.G.turn !== 4) throw new Error('o turno não avançou depois de retomar');
    console.log('Retomar partida salva: ok (turno 3 retomado, vaga assumida, turno 4 jogado)');
  } finally {
    server.kill();
    fs.rmSync(save, { force: true });
  }
}

(async () => {
  try {
    await scenario(true);
    await scenario(false);
    await resumeScenario();
    console.log('Rede local: OK');
    process.exit(0);
  } catch (e) {
    console.error('FALHA:', e.stack || e);
    process.exit(1);
  }
})();
