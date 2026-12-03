function score(p) {
  const P = G.players[p];
  if (!P.alive) return 0;
  let s = 0;
  for (const e of P.explored) s += e * 5;
  for (const k of P.techs) s += TECHS[k].tier * 100;
  for (const c of myCities(p)) s += 100 + (c.level - 1) * 75 + c.pop * 5 + c.parks * 250;
  for (const t of G.tiles) {
    if (ownerOfTile(t) !== p) continue;
    if (t.imp === 'temple') s += 100 + (templeLevel(t) - 1) * 50;
    else if (t.imp === 'monument') s += 400;
  }
  for (const u of myUnits(p)) s += UNITS[u.type].cost * 5;
  return s;
}
function checkElim(p) {
  const P = G.players[p];
  if (!P.alive) return;
  if (!myCities(p).length) {
    P.alive = false;
    G.units = G.units.filter(u => u.owner !== p);
    reocc();
    G.ready = G.ready.filter(s => s !== p);
    note(-1, pLabel(p) + ' foi eliminada!');
  }
}
function ranking() {
  return G.players.map((P, i) => i).sort((a, b) => score(b) - score(a));
}
const capsOf = p => G.cities.filter(c => c.orig != null && c.owner === p).length;
function checkEnd() {
  if (G.over) return true;
  const live = G.players.map((P, i) => (P.alive ? i : -1)).filter(i => i >= 0);
  if (live.length <= 1) {
    gameOver(live[0] ?? -1, 'dom');
    return true;
  }
  if (G.mode === 'might') {
    const caps = G.cities.filter(c => c.orig != null);
    for (const p of live)
      if (caps.every(c => c.owner === p)) {
        gameOver(p, 'might');
        return true;
      }
  }
  if (G.mode === 'glory') {
    for (const p of live)
      if (score(p) >= G.target) {
        gameOver(p, 'glory');
        return true;
      }
  }
  if (!live.some(i => !G.players[i].ai)) {
    gameOver(ranking()[0], 'humans');
    return true;
  }
  return false;
}
function timeUp() {
  if (G.mode === 'perf') return gameOver(ranking()[0], 'perf');
  if (G.mode === 'might') {
    const live = G.players
      .map((P, i) => i)
      .filter(i => G.players[i].alive)
      .sort((a, b) => capsOf(b) - capsOf(a) || score(b) - score(a));
    return gameOver(live[0], 'mightTime');
  }
}
function gameOver(w, why) {
  G.over = true;
  G.winner = w;
  G.why = why;
  note(-1, 'Fim de jogo.');
  dirty = true;
}
