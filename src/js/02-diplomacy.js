const rk = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
const atWar = (a, b) => a !== b && a >= 0 && b >= 0 && G.rel[rk(a, b)] !== 'peace';
const hostile = (a, b) => a !== b && (a < 0 || b < 0 || atWar(a, b));
function makePeace(a, b) {
  G.rel[rk(a, b)] = 'peace';
  G.peaceT = G.peaceT || {};
  G.peaceT[rk(a, b)] = G.turn;
  G.props = G.props.filter(x => !((x.from === a && x.to === b) || (x.from === b && x.to === a)));
  note(-1, pLabel(a) + ' e ' + pLabel(b) + ' fizeram as pazes.');
  checkTasks(a);
  checkTasks(b);
}
function declareWar(a, b) {
  if (atWar(a, b)) return false;
  delete G.rel[rk(a, b)];
  G.warT[rk(a, b)] = G.turn;
  note(-1, pLabel(a) + ' declarou guerra a ' + pLabel(b) + '!');
  return true;
}
const peaceCooldown = (a, b) => (G.warT[rk(a, b)] ?? -99) > G.turn - 3;
function proposePeace(a, b) {
  if (!atWar(a, b) || peaceCooldown(a, b) || !G.players[b].alive) return false;
  const back = G.props.find(x => x.from === b && x.to === a);
  if (back) {
    makePeace(a, b);
    return true;
  }
  if (G.props.some(x => x.from === a && x.to === b)) return false;
  if (G.players[b].ai) {
    if (aiAcceptPeace(b, a)) makePeace(a, b);
    else {
      note(a, pLabel(b) + ' recusou a paz.');
      G.warT[rk(a, b)] = G.turn - 1;
    }
    return true;
  }
  G.props.push({ from: a, to: b, turn: G.turn });
  note(b, pLabel(a) + ' propõe paz. Abra Diplomacia para responder.');
  note(a, 'Proposta de paz enviada para ' + pLabel(b) + '.');
  return true;
}
function answerPeace(b, a, yes) {
  const pr = G.props.find(x => x.from === a && x.to === b);
  if (!pr) return false;
  if (yes) makePeace(a, b);
  else {
    G.props = G.props.filter(x => x !== pr);
    note(a, pLabel(b) + ' recusou a paz.');
  }
  return true;
}
const embKey = (a, b) => a + '>' + b;
function canEmbassy(a, b) {
  const cap = G.cities.find(c => c.orig === b && c.owner === b);
  return (
    has(a, 'diplomacy') &&
    a !== b &&
    G.players[b].alive &&
    !G.emb.includes(embKey(a, b)) &&
    !!cap &&
    G.players[a].explored[idx(cap.x, cap.y)] &&
    G.players[a].stars >= 5
  );
}
function buildEmbassy(a, b) {
  if (!canEmbassy(a, b)) return false;
  G.players[a].stars -= 5;
  G.emb.push(embKey(a, b));
  const cap = G.cities.find(c => c.orig === b && c.owner === b);
  reveal(a, cap.x, cap.y, 2);
  note(-1, pLabel(a) + ' abriu uma embaixada em ' + cap.name + ' (+1 ★ por turno para os dois).');
  return true;
}
const embIncome = p => G.emb.filter(e => e.startsWith(p + '>') || e.endsWith('>' + p)).length;
function aiAcceptPeace(ai, from) {
  let pr = score(ai) < score(from) ? 0.7 : 0.35;
  if (G.diff === 'hard') pr -= 0.15;
  if (myCities(ai).some(c => G.units.some(u => u.owner === from && cheb(u.x, u.y, c.x, c.y) <= 3))) pr += 0.2;
  return Math.random() < pr;
}
