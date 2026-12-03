function marketAt(p, x, y) {
  let n = 0;
  for (const [dx, dy] of DIRS) {
    const nx = x + dx,
      ny = y + dy;
    if (!inb(nx, ny)) continue;
    const t = T(nx, ny);
    if ((t.imp === 'windmill' || t.imp === 'forge' || t.imp === 'sawmill') && ownerOfTile(t) === p) n++;
  }
  return n;
}
function marketIncome(p) {
  let s = 0;
  G.tiles.forEach((t, k) => {
    if (t.imp === 'market' && ownerOfTile(t) === p) s += marketAt(p, k % G.w, (k / G.w) | 0);
  });
  return s;
}
function income(p) {
  let s = 0;
  for (const c of myCities(p)) s += c.level + (c.capital ? 1 : 0) + c.workshop + c.parks;
  return s + marketIncome(p) + embIncome(p) + (G.players[p].bonus || 0);
}
const templeLevel = t => Math.min(5, 1 + Math.floor((G.turn - (t.tb || G.turn)) / 3));
function addPop(c, n) {
  c.pop += n;
  while (c.pop >= c.level + 1) {
    c.pop -= c.level + 1;
    c.level++;
    onLevel(c);
  }
}
function onLevel(c) {
  const P = G.players[c.owner];
  if (!P.ai && G.aiFor !== c.owner && seatOnline(P)) G.pendingLv.push({ c: c.id, p: c.owner });
  else aiReward(c);
  checkTasks(c.owner);
}
function applyReward(c, ch) {
  const L = Math.min(c.level, 5),
    P = G.players[c.owner];
  if (L === 2) {
    if (ch === 0) c.workshop = 1;
    else {
      let x = c.x,
        y = c.y;
      for (let i = 0; i < 16; i++) {
        const d = DIRS[(Math.random() * 8) | 0];
        if (inb(x + d[0], y + d[1])) {
          x += d[0];
          y += d[1];
        }
        reveal(c.owner, x, y, 1);
      }
    }
  } else if (L === 3) {
    if (ch === 0) c.walls = true;
    else P.stars += 5;
  } else if (L === 4) {
    if (ch === 0) addPop(c, 3);
    else {
      c.radius = 2;
      claim(c);
      reveal(c.owner, c.x, c.y, 3);
    }
  } else {
    if (ch === 0) c.parks++;
    else spawnNear(c, 'giant');
  }
  dirty = true;
}
function spawnNear(c, type) {
  let spot = null;
  if (!unitAt(c.x, c.y)) spot = [c.x, c.y];
  else
    for (const [dx, dy] of DIRS) {
      const x = c.x + dx,
        y = c.y + dy;
      if (inb(x, y) && !unitAt(x, y) && !isWater(T(x, y)) && (T(x, y).t !== 'mountain' || has(c.owner, 'climbing'))) {
        spot = [x, y];
        break;
      }
    }
  if (!spot) return null;
  const u = mkUnit(type, c.owner, spot[0], spot[1], c.id);
  u.moved = u.attacked = true;
  return u;
}
function techCost(p, k) {
  const n = Math.max(1, myCities(p).length);
  return Math.ceil((TECHS[k].tier * n + 4) * (has(p, 'philosophy') ? 0.67 : 1));
}
function availTechs(p) {
  return Object.keys(TECHS).filter(k => !has(p, k) && (!TECHS[k].p || has(p, TECHS[k].p)));
}
function research(p, k) {
  // hasOwnProperty: nomes como "constructor" não são tecnologias (vêm da rede)
  if (!Object.prototype.hasOwnProperty.call(TECHS, k) || has(p, k) || (TECHS[k].p && !has(p, TECHS[k].p))) return false;
  const c = techCost(p, k);
  if (G.players[p].stars < c) return false;
  G.players[p].stars -= c;
  G.players[p].techs.add(k);
  if (TECHS[k].tier === 3) note(-1, pLabel(p) + ' pesquisou ' + TECHS[k].n + '.');
  checkTasks(p);
  dirty = true;
  return true;
}
function actionPop(p, x, y, a) {
  if (!a.adj) return a.pop || 0;
  let n = 0;
  for (const [dx, dy] of DIRS) {
    const nx = x + dx,
      ny = y + dy;
    if (!inb(nx, ny)) continue;
    const t = T(nx, ny);
    if (t.imp === a.adj && ownerOfTile(t) === p) n++;
  }
  return n * a.per;
}
function tileActions(p, x, y) {
  const t = T(x, y);
  if (t.terr == null || G.cities[t.terr].owner !== p || t.city != null) return [];
  const list = [...ACTIONS, ...G.players[p].mons.map(monAction)];
  return list
    .filter(a => a.ok(t) && !(a.uniq && G.tiles.some(o => o.imp === a.id && o.terr === t.terr)))
    .map(a => ({
      a,
      locked: !has(p, a.tech),
      pop: actionPop(p, x, y, a),
      inc: a.id === 'market' ? marketAt(p, x, y) : 0
    }));
}
function findAction(p, id) {
  return (
    ACTIONS.find(a => a.id === id) ||
    (id.startsWith('mon_') && G.players[p].mons.includes(id.slice(4)) ? monAction(id.slice(4)) : null)
  );
}
function doAction(p, x, y, a) {
  const t = T(x, y),
    P = G.players[p];
  if (!a || P.stars < a.cost || !has(p, a.tech)) return false;
  if (!tileActions(p, x, y).some(o => o.a.id === a.id)) return false;
  P.stars -= a.cost;
  const pop = actionPop(p, x, y, a);
  a.run(t);
  if (a.gain) P.stars += a.gain;
  if (a.mon) {
    P.mons = P.mons.filter(k => k !== a.mon);
    note(-1, pLabel(p) + ' ergueu o monumento ' + TASKS[a.mon].m + '.');
  }
  const c = G.cities[t.terr];
  if (pop) addPop(c, pop);
  const m = MULT[t.imp];
  if (m && MULT[a.id])
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const o = T(nx, ny);
      if (o.imp === m[0] && ownerOfTile(o) === p) addPop(G.cities[o.terr], m[1]);
    }
  if (pop) float(x, y, '+' + pop + ' pop', '#ffe08a');
  if (a.gain) float(x, y, '+' + a.gain + '★', '#ffd257');
  if (a.id === 'road') checkConnections(p);
  checkTasks(p);
  dirty = true;
  return true;
}
function checkConnections(p) {
  const cap = G.cities.find(c => c.owner === p && c.capital);
  if (!cap) return;
  const ok = new Set([idx(cap.x, cap.y)]),
    q = [[cap.x, cap.y]];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const k = idx(nx, ny);
      if (ok.has(k)) continue;
      const t = G.tiles[k];
      if (!(t.road || (t.city != null && G.cities[t.city].owner === p))) continue;
      ok.add(k);
      q.push([nx, ny]);
    }
  }
  for (const c of myCities(p)) {
    if (c === cap || c.conn || !ok.has(idx(c.x, c.y))) continue;
    c.conn = true;
    note(p, c.name + ' foi ligada à capital: +1 de população nas duas.');
    addPop(c, 1);
    addPop(cap, 1);
  }
}
const trainable = p =>
  Object.keys(UNITS).filter(k => {
    const U = UNITS[k];
    return !U.sup && !U.nt && (!U.civ || U.civ === civName(p));
  });
function trainBlock(p, c, type) {
  const U = UNITS[type];
  if (!U || !trainable(p).includes(type)) return 'Indisponível';
  if (U.tech && !has(p, U.tech)) return 'Requer ' + TECHS[U.tech].n;
  if (unitAt(c.x, c.y)) return 'Cidade ocupada';
  if (support(c) >= c.level + 1) return 'Limite de unidades';
  if (G.players[p].stars < U.cost) return 'Faltam estrelas';
  return null;
}
function train(p, c, type) {
  if (c.owner !== p || trainBlock(p, c, type)) return null;
  G.players[p].stars -= UNITS[type].cost;
  const u = mkUnit(type, p, c.x, c.y, c.id);
  u.moved = u.attacked = true;
  dirty = true;
  return u;
}
