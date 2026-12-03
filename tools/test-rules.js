// Simula partidas completas sem navegador: todos os mapas e modos, com um assento "humano" jogado pela IA.
// Falha (código de saída 1) se alguma partida lançar exceção.
// Uso: npm run test:rules   (opcional: node tools/test-rules.js 16  para mais partidas)
'use strict';
const { createGame } = require('./harness.js');

const GAMES = Number(process.argv[2]) || 8;
const MAPS = ['pangea', 'continents', 'archi', 'water'];
const MODES = ['dom', 'perf', 'glory', 'might'];
const MAX_LOOPS = 250;

async function playOne(g) {
  const { api } = createGame({ fastTimers: true });
  const np = 3 + (g % 3);
  const tribes = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, np);
  api.localHumans = 1;
  api.newGame({
    seats: tribes.map((t, i) => ({ tribe: t, human: i === 0 })),
    size: [14, 18, 18, 22][g % 4],
    mode: MODES[Math.floor(g / 2) % 4],
    diff: ['easy', 'normal', 'hard'][g % 3],
    timer: 0,
    target: 6000,
    map: MAPS[g % 4]
  });
  // contagem de unidades diferentes (por id) que apareceram na partida, e de infiltrações
  const stat = {
    boats: new Set(),
    unique: new Set(),
    spies: new Set(),
    sages: new Set(),
    infiltrations: 0,
    lastLog: 0
  };
  const tick = () => new Promise(r => setTimeout(r, 0));
  await api.advance();
  for (let loops = 0; !api.G.over && loops < MAX_LOOPS; loops++) {
    const G = api.G;
    if (G.cur === api.ME) {
      const me = api.ME;
      // o "humano" testa diplomacia, tarefas e estradas além do que a IA faz
      for (let o = 1; o < G.players.length; o++)
        if (Math.random() < 0.05) api.applyAct({ k: 'peace', to: o, seat: me });
      for (const pr of [...G.props])
        if (pr.to === me) api.applyAct({ k: 'answer', from: pr.from, yes: Math.random() < 0.5, seat: me });
      await api.aiTurn(me);
      G.tiles.forEach((t, k) => {
        const x = k % G.w,
          y = (k / G.w) | 0;
        for (const o of api.tileActions(me, x, y))
          if (!o.locked && (o.a.id === 'road' || o.a.mon) && G.players[me].stars >= o.a.cost + 3)
            api.applyAct({ k: 'tile', x, y, id: o.a.id, seat: me });
      });
      // uma recompensa (ex.: +3 de população) pode subir a cidade de novo e gerar outra escolha
      for (let guard = 0; guard < 20; guard++) {
        const pe = G.pendingLv.find(x => x.p === me);
        if (!pe) break;
        api.applyAct({ k: 'reward', c: pe.c, ch: 0, seat: me });
      }
      if (G.over) break;
      if (!api.applyAct({ k: 'end', seat: me })) throw new Error('fim de turno recusado');
      await tick();
      while (api.aiRunning) await tick();
    } else {
      await api.advance();
    }
    for (const u of api.G.units) {
      if (u.boat) stat.boats.add(u.id);
      if (api.UNITS[u.type].civ) stat.unique.add(u.id);
      if (u.type === 'spy') stat.spies.add(u.id);
      if (u.type === 'sage') stat.sages.add(u.id);
    }
    for (const e of api.G.log)
      if (e.id > stat.lastLog) {
        if (/espião se infiltrou/.test(e.text)) stat.infiltrations++;
        stat.lastLog = e.id;
      }
  }
  const G = api.G;
  return {
    mapa: G.map,
    modo: G.mode,
    jogadores: np,
    turno: G.turn,
    fim: G.why || '-',
    portos: G.tiles.filter(t => t.imp === 'port').length,
    barcos: stat.boats.size,
    estradas: G.tiles.filter(t => t.road).length,
    exclusivas: stat.unique.size,
    sabios: stat.sages.size,
    espioes: stat.spies.size,
    infiltracoes: stat.infiltrations,
    tratados: Object.keys(G.rel).length,
    monumentos: G.tiles.filter(t => t.imp === 'monument').length
  };
}

// Desenha numa tela falsa uma cena com todas as civilizações, unidades e construções,
// e abre os painéis da interface. Pega erros no código de desenho que as partidas não executam.
function renderSmoke() {
  const { api } = createGame({ fastTimers: true });
  api.localHumans = 1;
  api.newGame({
    seats: [0, 1, 2, 3, 4].map(t => ({ tribe: t, human: t === 0 })),
    size: 18,
    mode: 'dom',
    diff: 'normal',
    timer: 0,
    target: 6000,
    map: 'archi'
  });
  const G = api.G;
  api.ME = 0;
  G.cur = 0;
  for (const P of G.players) P.techs = new Set(Object.keys(api.TECHS));
  G.players[0].explored.fill(1);
  const imps = Object.keys(api.IMP);
  G.players.forEach((P, p) => {
    const cap = G.cities.find(c => c.owner === p && c.capital);
    cap.level = 6;
    cap.walls = true;
    const types = [...Object.keys(api.UNITS).filter(k => !api.UNITS[k].civ), ...api.trainable(p)];
    let i = 0;
    for (let r = 1; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = cap.x + dx,
            y = cap.y + dy;
          if (!api.inb(x, y)) continue;
          const t = api.T(x, y);
          if (t.city != null) continue;
          if (i < types.length) {
            if (!G.units.some(u => u.x === x && u.y === y))
              api.mkUnit(api.isWater(t) ? 'warrior' : types[i++], p, x, y, cap.id);
          } else if (!t.imp) {
            t.imp = imps[(x + y) % imps.length];
            t.mon = 'explorer';
            t.tb = 1;
            t.road = (x + y) % 3 === 0;
          }
        }
  });
  G.units.forEach((u, k) => (u.vet = k % 4 === 0));
  api.reocc();
  for (const z of [0.6, 1.3, 2.5]) {
    api.cam.z = z;
    api.draw(Date.now());
  }
  api.refresh();
  api.renderDiplo();
  api.renderTasks();
  api.renderTree();
  G.over = true;
  G.winner = 0;
  G.why = 'dom';
  api.showOver();
  api.draw(Date.now());
}

(async () => {
  const rows = [],
    errors = [];
  try {
    renderSmoke();
    console.log('Desenho: cena com todas as civilizações, unidades e construções desenhada sem erro.');
  } catch (e) {
    errors.push('Desenho: ' + e.stack);
  }
  for (let g = 0; g < GAMES; g++) {
    try {
      rows.push(await playOne(g));
    } catch (e) {
      errors.push(e.stack);
    }
  }
  console.table(rows);
  if (errors.length) {
    console.error('FALHAS:\n' + errors.join('\n---\n'));
    process.exit(1);
  }
  console.log('Regras: ' + rows.length + ' partidas sem erro.');
})();
