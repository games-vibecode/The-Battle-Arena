// Testes de regra com resultado exato: cada teste monta um cenário controlado e confere os números.
// Uso: npm run test:unit
'use strict';
const { createGame } = require('./harness.js');

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
function eq(actual, expected, what) {
  const a = JSON.stringify(actual),
    e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: esperado ${e}, veio ${a}`);
}
const ok = (cond, what) => {
  if (!cond) throw new Error(what);
};
const tick = () => new Promise(r => setTimeout(r, 0));

// Partida com terreno todo de campo, sem cidades, unidades, recursos ou ruínas.
// Jogadores: tribos 0..n-1; humanos conforme a lista. Vez do jogador 0.
function fresh({ players = 2, humans = [0, 1], size = 11, mode = 'dom', simul = false } = {}) {
  const { api, lib } = createGame({ fastTimers: true });
  api.localHumans = 1;
  api.newGame({
    seats: Array.from({ length: players }, (_, i) => ({ tribe: i, human: humans.includes(i) })),
    size,
    mode,
    diff: 'normal',
    timer: 0,
    target: 6000,
    map: 'pangea',
    simul
  });
  const G = api.G;
  for (const t of G.tiles)
    Object.assign(t, { t: 'field', res: null, imp: null, ruin: false, road: false, terr: null, city: null });
  G.cities.length = 0;
  G.units.length = 0;
  G.log.length = 0;
  lib.reocc();
  for (const P of G.players) {
    P.techs.clear();
    P.stars = 0;
    P.explored.fill(1);
  }
  G.cur = 0;
  G.phase = 'seq';
  api.ME = 0;
  const unit = (type, owner, x, y, home = null) => lib.mkUnit(type, owner, x, y, home);
  const city = (x, y, owner, capital = false) => lib.makeCity(x, y, owner, capital);
  const give = (p, ...techs) => techs.forEach(k => G.players[p].techs.add(k));
  const key = (x, y) => lib.idx(x, y);
  return { api, lib, G, unit, city, give, key };
}

// ---------- combate ----------
test('Combate: guerreiro contra guerreiro em campo aberto (5 de dano, 5 de volta)', () => {
  const { lib, unit } = fresh();
  const a = unit('warrior', 0, 5, 5),
    d = unit('warrior', 1, 6, 5);
  eq(lib.calc(a, d), { dmg: 5, ret: 5, kill: false, dies: false }, 'previsão');
  lib.doAttack(a, d);
  eq([a.hp, d.hp], [5, 5], 'vida depois');
});
test('Combate: bônus de defesa (cidade 1,5; muralha 4; floresta e montanha só com a tecnologia)', () => {
  const { lib, G, unit, city, give } = fresh();
  const c = city(5, 5, 1);
  const d = unit('defender', 1, 5, 5, c.id);
  eq(lib.defBonus(d), 1.5, 'cidade');
  c.walls = true;
  eq(lib.defBonus(d), 4, 'muralha');
  const f = unit('warrior', 1, 8, 8);
  lib.T(8, 8).t = 'forest';
  eq(lib.defBonus(f), 1, 'floresta sem Arquearia');
  give(1, 'archery');
  eq(lib.defBonus(f), 1.5, 'floresta com Arquearia');
  lib.T(8, 8).t = 'mountain';
  eq(lib.defBonus(f), 1, 'montanha sem Escalada');
  give(1, 'climbing');
  eq(lib.defBonus(f), 1.5, 'montanha com Escalada');
});
test('Combate: arqueiro a 2 casas não sofre contra-ataque; catapulta não contra-ataca', () => {
  const { lib, unit } = fresh();
  const a = unit('archer', 0, 3, 5),
    d = unit('warrior', 1, 5, 5);
  eq(lib.calc(a, d).ret, 0, 'arqueiro de longe');
  const w = unit('warrior', 0, 8, 8),
    cat = unit('catapult', 1, 9, 8);
  eq(lib.calc(w, cat).ret, 0, 'catapulta');
});
test('Combate: corpo a corpo que mata avança; à distância não', () => {
  const { lib, unit } = fresh();
  const s = unit('swords', 0, 5, 5),
    d = unit('warrior', 1, 6, 5);
  d.hp = 2;
  lib.doAttack(s, d);
  eq([s.x, s.y], [6, 5], 'espadachim avançou');
  const a = unit('archer', 0, 2, 2),
    e = unit('warrior', 1, 4, 2);
  e.hp = 1;
  lib.doAttack(a, e);
  eq([a.x, a.y], [2, 2], 'arqueiro ficou');
});
test('Combate: 3 abates = veterano (+5 de vida máxima e cura total)', () => {
  const { lib, unit } = fresh();
  const s = unit('swords', 0, 5, 5),
    d = unit('warrior', 1, 6, 5);
  s.kills = 2;
  s.hp = 6;
  d.hp = 1;
  lib.doAttack(s, d);
  eq([s.vet, s.maxhp, s.hp], [true, 20, 20], 'veterano');
});
test('Combate: Persistência (Cavaleiro ataca de novo após matar) e Fuga (Batedor move depois de atacar)', () => {
  const { lib, unit } = fresh();
  const k = unit('knight', 0, 2, 2),
    d = unit('warrior', 1, 3, 2);
  d.hp = 1;
  lib.doAttack(k, d);
  eq(k.attacked, false, 'cavaleiro pode atacar de novo');
  const r = unit('rider', 0, 7, 7),
    e = unit('warrior', 1, 8, 7);
  lib.doAttack(r, e);
  eq(r.moved, false, 'batedor ainda pode se mover');
});
test('Combate: Couraçado causa metade do dano às unidades vizinhas do alvo', () => {
  const { lib, G, unit, give } = fresh();
  give(0, 'fishing', 'navigation', 'naval');
  lib.T(3, 5).t = 'water';
  const b = unit('warrior', 0, 3, 5);
  ok(b.boat, 'unidade na água vira barco');
  eq(lib.st(b).n, 'Couraçado', 'tipo do barco');
  const t = unit('warrior', 1, 5, 5),
    n = unit('warrior', 1, 6, 5);
  const r = lib.calc(b, t);
  eq(r.dmg, 12, 'dano principal');
  lib.doAttack(b, t);
  ok(!G.units.includes(t), 'alvo morreu');
  eq(n.hp, 10 - 6, 'vizinho levou metade');
});

// ---------- movimento ----------
test('Movimento: guerreiro alcança 8 casas; batedor 24 em campo aberto', () => {
  const { lib, unit } = fresh();
  eq(lib.reachable(unit('warrior', 0, 5, 5)).size, 8, 'guerreiro');
  eq(lib.reachable(unit('rider', 0, 2, 2)).size, 24 - 0, 'batedor (borda não interfere em 2,2)');
});
test('Movimento: floresta encerra o movimento; montanha exige Escalada', () => {
  const { lib, unit, give } = fresh();
  const r = unit('rider', 0, 5, 5);
  for (const [dx, dy] of lib.DIRS) lib.T(5 + dx, 5 + dy).t = 'forest';
  eq(lib.reachable(r).size, 8, 'cercado de floresta só chega nas vizinhas');
  for (const [dx, dy] of lib.DIRS) lib.T(5 + dx, 5 + dy).t = 'mountain';
  eq(lib.reachable(r).size, 0, 'montanha sem Escalada');
  give(0, 'climbing');
  eq(lib.reachable(r).size, 8, 'montanha com Escalada');
});
test('Movimento: estrada custa meio ponto (guerreiro anda 2 casas pela estrada)', () => {
  const { lib, unit, key } = fresh();
  const w = unit('warrior', 0, 5, 5);
  ok(!lib.reachable(w).has(key(7, 5)), 'sem estrada não chega a 2 casas');
  for (const x of [5, 6, 7]) lib.T(x, 5).road = true;
  ok(lib.reachable(w).has(key(7, 5)), 'com estrada chega');
});
test('Movimento: casa vizinha a inimigo encerra o movimento (zona de controle)', () => {
  const { lib, unit, key } = fresh();
  for (let x = 4; x <= 8; x++) for (const y of [4, 6]) lib.T(x, y).t = 'mountain';
  const r = unit('rider', 0, 5, 5);
  ok(lib.reachable(r).has(key(7, 5)), 'corredor livre: chega a 7,5');
  unit('warrior', 1, 6, 6);
  ok(!lib.reachable(r).has(key(7, 5)), 'com inimigo ao lado do corredor: para em 6,5');
});
test('Movimento: embarcar só por porto próprio; oceano exige Navegação', () => {
  const { lib, unit, city, give, key } = fresh();
  city(5, 4, 0);
  const w = unit('warrior', 0, 5, 5);
  lib.T(6, 5).t = 'water';
  ok(!lib.reachable(w).has(key(6, 5)), 'água sem porto');
  give(0, 'fishing');
  lib.T(6, 5).imp = 'port';
  ok(lib.reachable(w).has(key(6, 5)), 'água com porto próprio');
  lib.T(7, 5).t = 'ocean';
  lib.moveUnit(w, 6, 5);
  w.moved = false;
  ok(!lib.reachable(w).has(key(7, 5)), 'oceano sem Navegação');
  give(0, 'navigation');
  ok(lib.reachable(w).has(key(7, 5)), 'oceano com Navegação');
});

// ---------- cidades ----------
test('Captura: só sem ter se movido; aldeia vira cidade nível 1 com território', () => {
  const { lib, G, unit, city } = fresh();
  const v = city(5, 5, -1);
  const w = unit('warrior', 0, 5, 5);
  ok(lib.canCapture(w), 'pode capturar');
  w.moved = true;
  ok(!lib.canCapture(w), 'não captura depois de mover');
  w.moved = false;
  lib.capture(w);
  eq([v.owner, v.level, lib.T(6, 6).terr], [0, 1, v.id], 'cidade nova');
});
test('Captura: tomar a última cidade elimina o rival e encerra a Dominação', () => {
  const { lib, G, unit, city } = fresh();
  city(1, 1, 0, true);
  const c = city(5, 5, 1, true);
  unit('warrior', 1, 8, 8);
  const w = unit('warrior', 0, 5, 5);
  lib.capture(w);
  ok(!G.players[1].alive, 'eliminado');
  ok(!G.units.some(u => u.owner === 1), 'unidades do eliminado somem');
  ok(lib.checkEnd() && G.winner === 0 && G.why === 'dom', 'vitória por dominação');
});
test('Cidade: nível N pede N+1 de população; humano escolhe a recompensa, IA escolhe sozinha', () => {
  const { api, lib, G, city } = fresh({ humans: [0] });
  const c = city(5, 5, 0, true);
  lib.addPop(c, 1);
  eq([c.level, c.pop], [1, 1], 'ainda nível 1');
  lib.addPop(c, 1);
  eq([c.level, c.pop], [2, 0], 'nível 2');
  eq(G.pendingLv, [{ c: c.id, p: 0 }], 'escolha pendente do humano');
  const ai = city(9, 9, 1, true);
  lib.addPop(ai, 2);
  ok(ai.level === 2 && !G.pendingLv.some(x => x.p === 1), 'IA escolheu sozinha');
});
test('Cidade: recompensas (oficina, muralha, recursos, fronteiras, colosso)', () => {
  const { lib, G, city } = fresh();
  const c = city(5, 5, 0, true);
  c.level = 2;
  const before = lib.income(0);
  lib.applyReward(c, 0);
  eq(lib.income(0), before + 1, 'oficina +1/turno');
  c.level = 3;
  lib.applyReward(c, 0);
  ok(c.walls, 'muralha');
  lib.applyReward(c, 1);
  eq(G.players[0].stars, 5, 'recursos +5');
  c.level = 4;
  lib.applyReward(c, 1);
  eq([c.radius, lib.T(7, 7).terr], [2, c.id], 'fronteira raio 2');
  c.level = 5;
  lib.applyReward(c, 1);
  ok(
    G.units.some(u => u.type === 'giant' && u.owner === 0),
    'colosso'
  );
});
test('Economia: renda = nível + capital + oficina + parque + mercados + embaixadas', () => {
  const { lib, city } = fresh();
  const c = city(5, 5, 0, true);
  c.level = 3;
  c.parks = 1;
  city(1, 9, 0);
  eq(lib.income(0), 3 + 1 + 1 + 1, 'renda');
});
test('Tecnologia: custo = nível × cidades + 4; Filosofia dá 33% de desconto; precisa da anterior', () => {
  const { lib, G, city, give } = fresh();
  city(1, 1, 0, true);
  eq(lib.techCost(0, 'riding'), 5, 'nível 1 com 1 cidade');
  city(5, 5, 0);
  city(9, 9, 0);
  eq(lib.techCost(0, 'roads'), 2 * 3 + 4, 'nível 2 com 3 cidades');
  give(0, 'philosophy');
  eq(lib.techCost(0, 'roads'), Math.ceil(10 * 0.67), 'com Filosofia');
  G.players[0].stars = 100;
  ok(!lib.research(0, 'trade'), 'Comércio sem Estradas é recusado');
});
test('Construções: fazenda +2; moinho +1 por fazenda vizinha; mercado rende por moinho vizinho', () => {
  const { lib, G, city, give } = fresh();
  const c = city(5, 5, 0, true);
  c.radius = 2;
  lib.claim(c);
  give(0, 'organization', 'farming', 'construction', 'roads', 'trade');
  G.players[0].stars = 100;
  lib.T(4, 4).res = 'crop';
  lib.T(4, 6).res = 'crop';
  lib.doAction(0, 4, 4, lib.findAction(0, 'farm'));
  eq(c.level * 10 + c.pop, 20, 'fazenda deu +2 (subiu ao nível 2)');
  lib.doAction(0, 4, 6, lib.findAction(0, 'farm'));
  const popBefore = c.pop,
    lvBefore = c.level;
  lib.doAction(0, 3, 5, lib.findAction(0, 'windmill'));
  ok(c.level > lvBefore || c.pop === popBefore + 2, 'moinho +2 com duas fazendas vizinhas');
  eq(lib.T(3, 5).imp, 'windmill', 'moinho construído');
  ok(!lib.doAction(0, 2, 5, lib.findAction(0, 'market')), 'fora do território é recusado');
  ok(lib.doAction(0, 3, 4, lib.findAction(0, 'market')), 'mercado no território');
  eq(lib.marketIncome(0), 1, 'mercado ao lado do moinho rende 1');
});
test('Estradas: ligar cidade à capital dá +1 de população nas duas', () => {
  const { lib, G, city, give } = fresh();
  const cap = city(2, 5, 0, true),
    c = city(6, 5, 0);
  lib.T(4, 5).terr = cap.id;
  give(0, 'riding', 'roads');
  G.players[0].stars = 50;
  for (const x of [3, 4, 5]) lib.doAction(0, x, 5, lib.findAction(0, 'road'));
  ok(c.conn, 'ligada');
  eq([cap.pop, c.pop], [1, 1], '+1 nas duas');
});

// ---------- diplomacia, espião, tarefas ----------
test('Diplomacia: paz impede ataque e entrada nas cidades; quem declara guerra espera 3 turnos', () => {
  const { lib, G, unit, city } = fresh();
  const c = city(7, 5, 1);
  const a = unit('warrior', 0, 5, 5),
    d = unit('warrior', 1, 6, 5);
  ok(lib.proposePeace(0, 1), 'proposta');
  ok(lib.answerPeace(1, 0, true), 'aceita');
  ok(!lib.atWar(0, 1), 'em paz');
  eq(lib.attackTargets(a).length, 0, 'sem alvos em paz');
  ok(!lib.canEnter(a, 6, 4, 7, 5), 'não entra na cidade de quem está em paz');
  ok(lib.declareWar(0, 1) && lib.atWar(0, 1), 'guerra');
  ok(!lib.proposePeace(0, 1), 'paz bloqueada logo após declarar guerra');
});
test('Diplomacia: embaixada pede Diplomacia, conhecer a capital e 5★; rende +1 aos dois', () => {
  const { lib, G, city, give } = fresh();
  city(1, 1, 0, true);
  city(9, 9, 1, true);
  G.players[0].stars = 10;
  ok(!lib.canEmbassy(0, 1), 'sem Diplomacia');
  give(0, 'diplomacy');
  const i0 = lib.income(0),
    i1 = lib.income(1);
  ok(lib.buildEmbassy(0, 1), 'embaixada');
  eq([G.players[0].stars, lib.income(0) - i0, lib.income(1) - i1], [5, 1, 1], 'custo e renda');
});
test('Espião: invisível de longe; ao entrar em cidade inimiga vazia rouba estrelas e solta adagas', () => {
  const { lib, G, unit, city } = fresh();
  const s = unit('spy', 0, 5, 5);
  const e = unit('warrior', 1, 9, 9);
  ok(lib.hiddenFrom(s, 1), 'invisível de longe');
  lib.moveUnit(e, 6, 6);
  ok(!lib.hiddenFrom(s, 1), 'visível ao lado');
  lib.moveUnit(e, 9, 9);
  const c = city(5, 7, 1);
  c.level = 2;
  G.players[1].stars = 10;
  lib.moveUnit(s, 5, 6);
  lib.moveUnit(s, 5, 7);
  ok(!G.units.includes(s), 'espião se consome');
  eq(G.players[0].stars, 4, 'roubou nível × 2');
  eq(G.units.filter(u => u.type === 'dagger' && u.owner === 0).length, 2, 'adagas');
});
test('Tarefas: 100★ cumpre Riqueza; o monumento dá +3 de população e +400 pontos', () => {
  const { lib, G, city } = fresh();
  const c = city(5, 5, 0, true);
  G.players[0].stars = 100;
  lib.checkTasks(0);
  ok(G.players[0].tasks.includes('wealth') && G.players[0].mons.includes('wealth'), 'tarefa cumprida');
  const s0 = lib.score(0);
  ok(lib.doAction(0, 6, 5, lib.findAction(0, 'mon_wealth')), 'monumento erguido');
  eq(lib.T(6, 5).imp, 'monument', 'construção');
  ok(c.level === 2 && c.pop === 1, '+3 de população (nível 2 e 1 sobrando)');
  ok(lib.score(0) - s0 >= 400, '+400 pontos');
});

// ---------- fim de jogo ----------
test('Fim: Glória (meta de pontos), Capitais (todas as capitais), Perfeição (30 turnos), Capitais por tempo (40)', () => {
  let s = fresh({ mode: 'glory' });
  s.city(1, 1, 0, true);
  s.city(9, 9, 1, true);
  s.G.target = 1;
  ok(s.lib.checkEnd() && s.G.why === 'glory', 'glória');
  s = fresh({ mode: 'might' });
  s.city(1, 1, 0, true);
  const c = s.city(9, 9, 1, true);
  ok(!s.lib.checkEnd(), 'ainda não');
  c.owner = 0;
  ok(s.lib.checkEnd() && s.G.why === 'might' && s.G.winner === 0, 'capitais');
  s = fresh({ mode: 'perf' });
  s.city(1, 1, 0, true);
  s.city(9, 9, 1, true);
  s.G.turn = 30;
  ok(!s.lib.nextTurnNumber() && s.G.why === 'perf', 'perfeição no turno 30');
  s = fresh({ mode: 'might' });
  s.city(1, 1, 0, true);
  s.city(9, 9, 1, true);
  s.city(5, 5, 1);
  s.G.turn = 40;
  ok(!s.lib.nextTurnNumber() && s.G.why === 'mightTime', 'capitais no turno 40');
});

// ---------- ações validadas ----------
test('Ações: o anfitrião recusa ação fora da vez, movimento impossível, ataque em paz, unidade sem tecnologia', () => {
  const { lib, G, unit, city } = fresh();
  const c = city(1, 1, 0, true);
  const w = unit('warrior', 0, 5, 5),
    e = unit('warrior', 1, 6, 5);
  ok(!lib.applyAct({ k: 'move', u: e.id, x: 7, y: 5, seat: 1 }), 'fora da vez');
  ok(!lib.applyAct({ k: 'move', u: e.id, x: 7, y: 5, seat: 0 }), 'unidade de outro');
  ok(!lib.applyAct({ k: 'move', u: w.id, x: 9, y: 9, seat: 0 }), 'longe demais');
  ok(!lib.applyAct({ k: 'train', c: c.id, type: 'knight', seat: 0 }), 'sem Cavalaria');
  lib.makePeace(0, 1);
  ok(!lib.applyAct({ k: 'attack', u: w.id, e: e.id, seat: 0 }), 'ataque em paz');
  ok(lib.applyAct({ k: 'move', u: w.id, x: 5, y: 4, seat: 0 }), 'movimento válido aceito');
  G.pendingLv.push({ c: c.id, p: 0 });
  ok(!lib.applyAct({ k: 'end', seat: 0 }), 'não encerra com recompensa pendente');
});
test('Turnos simultâneos: só avança quando todos os humanos estão prontos; a IA joga depois', async () => {
  const { lib, G, city, unit } = fresh({ players: 3, humans: [0, 1], simul: true });
  city(1, 1, 0, true);
  city(9, 1, 1, true);
  city(5, 9, 2, true);
  unit('warrior', 2, 5, 8);
  G.phase = 'start';
  await lib.advance();
  eq([G.phase, G.cur, G.turn], ['humans', -2, 1], 'fase dos humanos');
  ok(lib.applyAct({ k: 'end', seat: 0 }), 'Ana pronta');
  await tick();
  eq(G.turn, 1, 'ainda esperando a Bia');
  ok(lib.applyAct({ k: 'end', seat: 1 }), 'Bia pronta');
  for (let i = 0; i < 50 && (G.turn === 1 || lib.aiRunning); i++) await tick();
  eq([G.turn, G.phase, G.ready], [2, 'humans', []], 'novo turno');
});

// ---------- segurança das ações que chegam pela rede ----------
test('Segurança: pesquisar "constructor"/"__proto__"/"toString" é recusado e não corrompe estrelas', () => {
  const { lib, G, city } = fresh();
  city(1, 1, 0, true);
  G.players[0].stars = 50;
  for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty'])
    ok(!lib.applyAct({ k: 'tech', tech: k, seat: 0 }), 'recusou ' + k);
  eq(G.players[0].stars, 50, 'estrelas intactas');
});
test('Segurança: ações com tipos ou valores inválidos são recusadas sem derrubar o anfitrião', () => {
  const { lib, G, unit, city } = fresh();
  const c = city(1, 1, 0, true);
  const w = unit('warrior', 0, 5, 5);
  const junk = [
    null,
    'texto',
    {},
    { k: 'move' },
    { k: 'move', u: w.id, x: 5.5, y: 5, seat: 0 },
    { k: 'move', u: String(w.id), x: 5, y: 4, seat: 0 },
    { k: 'move', u: w.id, x: 5, y: 4, seat: '0' },
    { k: 'tile', x: 999, y: -1, id: 'road', seat: 0 },
    { k: 'tile', x: 2, y: 2, id: { toString: 1 }, seat: 0 },
    { k: 'war', to: 'x', seat: 0 },
    { k: 'war', to: 0, seat: 0 },
    { k: 'peace', to: 99, seat: 0 },
    { k: 'embassy', to: -1, seat: 0 },
    { k: 'train', c: 99, type: 'warrior', seat: 0 },
    { k: 'train', c: c.id, type: 'constructor', seat: 0 },
    { k: 'reward', c: c.id, ch: 7, seat: 0 },
    { k: 'qualquer', seat: 0 }
  ];
  const logBefore = G.log.length;
  for (const a of junk) ok(!lib.applyAct(a), 'recusou ' + JSON.stringify(a));
  eq(G.log.length, logBefore, 'nenhum aviso falso no registro');
  ok(lib.applyAct({ k: 'move', u: w.id, x: 5, y: 4, seat: 0 }), 'ação válida continua aceita');
});
test('Segurança: estado vindo do anfitrião não injeta HTML pela cor ou nome da civilização', () => {
  const { lib, G } = fresh();
  const s = lib.unpack(lib.pack());
  s.players[0].color = 'red"><img src=x onerror=alert(1)>';
  s.players[0].name = '<b>x</b>';
  s.players[0].tribe = 'x';
  s.players[1].pname = 'a'.repeat(500);
  lib.sanitizeState(s);
  eq([s.players[0].color, s.players[0].name, s.players[0].tribe], [lib.TRIBES[0].c, lib.TRIBES[0].n, 0], 'refeito');
  eq(s.players[1].pname.length, 18, 'nome limitado');
});

// ---------- mapas e relógio ----------
test('Mapas: 4 tipos × 3 tamanhos × 2 a 5 jogadores, capitais em terra, afastadas, com aldeias', () => {
  let n = 0;
  for (const map of ['pangea', 'continents', 'archi', 'water'])
    for (const size of [11, 14, 18])
      for (let players = 2; players <= 5; players++) {
        if (size === 11 && players === 5) continue;
        const { api, lib } = createGame({ fastTimers: true });
        api.newGame({
          seats: Array.from({ length: players }, (_, i) => ({ tribe: i, human: i === 0 })),
          size,
          mode: 'dom',
          diff: 'normal',
          timer: 0,
          target: 6000,
          map
        });
        const G = api.G;
        const caps = G.cities.filter(c => c.capital);
        eq(caps.length, players, `${map} ${size} capitais`);
        for (const c of caps) ok(!lib.isWater(lib.T(c.x, c.y)), `${map} ${size}: capital na água`);
        for (const a of caps)
          for (const b of caps) if (a !== b) ok(lib.cheb(a.x, a.y, b.x, b.y) >= 3, `${map} ${size}: capitais coladas`);
        ok(
          G.cities.some(c => c.owner < 0),
          `${map} ${size}: sem aldeias`
        );
        ok(G.units.length === players, `${map} ${size}: um guerreiro por jogador`);
        n++;
      }
  eq(n, 4 * 3 * 4 - 4, 'combinações testadas');
});
test('Relógio: com tempo por turno, o turno do humano encerra sozinho', async () => {
  const { api, lib } = createGame({ fastTimers: false });
  api.localHumans = 1;
  api.newGame({
    seats: [
      { tribe: 0, human: true },
      { tribe: 1, human: false }
    ],
    size: 11,
    mode: 'dom',
    diff: 'easy',
    timer: 1,
    target: 6000,
    map: 'pangea'
  });
  await lib.advance();
  const G = api.G;
  eq([G.cur, G.turn], [0, 1], 'vez do humano');
  for (let i = 0; i < 60 && G.turn === 1; i++) await new Promise(r => setTimeout(r, 100));
  ok(G.turn >= 2, 'o tempo acabou e o turno passou');
  lib.G = null; // para o relógio deste jogo de teste
});

// ---------- salvamento ----------
test('Salvamento: estado sobrevive a pack/unpack (Set e Uint8Array) e o jogo salva no navegador', () => {
  const { api, lib, G, city, unit, give } = fresh();
  city(1, 1, 0, true);
  unit('knight', 0, 3, 3);
  give(0, 'riding', 'chivalry');
  const s = lib.pack();
  const g2 = lib.unpack(s);
  ok(g2.players[0].techs.has('chivalry'), 'Set restaurado');
  eq(g2.players[0].explored.length, G.w * G.h, 'Uint8Array restaurado');
  eq(lib.pack.call(null) === s, true, 'pack é estável');
  api.ME = 0;
  lib.saveLocal();
  ok(lib.LS.get('coroas-save'), 'salvo no navegador');
});

(async () => {
  let fail = 0;
  for (const t of tests) {
    try {
      await t.fn();
      console.log('  ok   ' + t.name);
    } catch (e) {
      fail++;
      console.log('  FALHOU ' + t.name + '\n         ' + (e.message || e));
    }
  }
  console.log(`\nRegras unitárias: ${tests.length - fail}/${tests.length} passaram.`);
  process.exit(fail ? 1 : 0);
})();
