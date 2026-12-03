const BASEV = {
  riding: 4,
  organization: 3,
  hunting: 3,
  climbing: 2,
  fishing: 1,
  farming: 2.5,
  strategy: 2,
  archery: 3,
  forestry: 2,
  mining: 2.5,
  free_spirit: 2,
  chivalry: 5,
  smithery: 5,
  math: 3,
  meditation: 1,
  philosophy: 2,
  construction: 2,
  diplomacy: 1.8,
  navigation: 0.6,
  naval: 0.6,
  aquatism: 0.4,
  roads: 1.6,
  trade: 1.8,
  spiritualism: 0.8
};
function aiNeedsSea(p) {
  const f = aiField(p, false);
  return !myUnits(p).some(u => f[idx(u.x, u.y)] < 1e8) && !myCities(p).some(c => f[idx(c.x, c.y)] < 1e8);
}
function aiTechPick(p, sea, walls) {
  const av = availTechs(p);
  if (!av.length) return null;
  const rc = {};
  const add = (k, n) => (rc[k] = (rc[k] || 0) + n);
  for (const t of G.tiles) {
    if (ownerOfTile(t) !== p || t.city != null) continue;
    if (t.res === 'fruit') add('organization', 1);
    if (t.res === 'crop') {
      add('farming', 1);
      add('organization', 0.5);
    }
    if (t.res === 'animal') add('hunting', 1);
    if (t.res === 'fish') add('fishing', 1);
    if (t.res === 'whale') add('navigation', 1.5);
    if (t.res === 'ore') {
      add('mining', 1.5);
      add('climbing', 0.8);
    }
    if (t.t === 'forest' && !t.imp) add('forestry', 0.4);
  }
  if (sea) {
    add('fishing', 6);
    add('navigation', 4);
    add('naval', 1.5);
  }
  if (walls) {
    add('hunting', 3);
    add('forestry', 3);
    add('math', 5);
  }
  if (myUnits(p).length >= 6) add('philosophy', 1.5);
  for (const k in UNITS) {
    const U = UNITS[k];
    if (U.civ === civName(p) && U.tech) add(U.tech, 2.5);
  }
  let best = null,
    bv = -1e9;
  for (const k of av) {
    const v = (BASEV[k] || 1) + (rc[k] || 0) * 2 - TECHS[k].tier * 0.6 + Math.random();
    if (v > bv) {
      bv = v;
      best = k;
    }
  }
  return best;
}
function enemyNear(p, x, y, r) {
  return G.units.some(e => e.owner !== p && atWar(p, e.owner) && cheb(e.x, e.y, x, y) <= r);
}
// Cidade inimiga com muralha perto das tropas ou cidades da IA: pede catapultas e Matemática.
function aiWallsNear(p) {
  return G.cities.some(
    c =>
      c.owner >= 0 &&
      c.walls &&
      atWar(p, c.owner) &&
      G.players[p].explored[idx(c.x, c.y)] &&
      [...myUnits(p), ...myCities(p)].some(o => cheb(o.x, o.y, c.x, c.y) <= 6)
  );
}
function aiPickUnit(p, threat, walls) {
  const av = trainable(p).filter(k => !UNITS[k].tech || has(p, UNITS[k].tech));
  const uniq = av.find(k => UNITS[k].civ);
  const army = myUnits(p);
  if (threat && av.includes('defender') && Math.random() < 0.4) return 'defender';
  if (walls && av.includes('catapult') && army.filter(u => u.type === 'catapult').length < 4 && Math.random() < 0.5)
    return 'catapult';
  // um Sábio para cada ~6 soldados: cura o exército e converte inimigos
  if (av.includes('sage') && army.length >= 6 && army.filter(u => u.type === 'sage').length < army.length / 6)
    return 'sage';
  if (uniq && Math.random() < 0.45) return uniq;
  if (av.includes('spy') && G.diff !== 'easy' && Math.random() < 0.14) return 'spy';
  for (const k of ['knight', 'swords', 'catapult', 'rider', 'archer', 'warrior'])
    if (av.includes(k) && (k !== 'catapult' || Math.random() < 0.25) && Math.random() < 0.7) return k;
  return av.includes('rider') ? 'rider' : 'warrior';
}
// Quantos aliados de u estão colados no alvo e(prontos para continuar o cerco).
function aiAlliesAround(u, e) {
  return G.units.filter(o => o !== u && o.owner === u.owner && cheb(o.x, o.y, e.x, e.y) <= Math.max(1, st(o).r)).length;
}
function aiReward(c) {
  const L = Math.min(c.level, 5);
  let ch = 0;
  if (L === 3) ch = enemyNear(c.owner, c.x, c.y, 4) ? 0 : 1;
  if (L === 4) ch = Math.random() < 0.6 ? 0 : 1;
  if (L === 5) ch = Math.random() < 0.5 ? 1 : 0;
  applyReward(c, ch);
}
function aiField(p, sea = true) {
  const w = G.w,
    f = new Float32Array(w * G.h).fill(1e9),
    q = [];
  const climb = has(p, 'climbing'),
    nav = has(p, 'navigation');
  const canSail = sea && has(p, 'fishing');
  const step = (a, b) => {
    const ta = G.tiles[a],
      tb = G.tiles[b];
    if (isWater(tb)) {
      if (!canSail) return 0;
      if (tb.t === 'ocean' && !nav) return 0;
      if (!isWater(ta)) return tb.imp === 'port' && ownerOfTile(tb) === p ? 3 : 0;
      return 1;
    }
    if (tb.t === 'mountain' && !climb) return 0;
    if (tb.city != null) {
      const c = G.cities[tb.city];
      if (c.owner >= 0 && c.owner !== p && !atWar(p, c.owner)) return 0;
    }
    return isWater(ta) ? 2 : 1;
  };
  const push = (k, v) => {
    if (v < f[k]) {
      f[k] = v;
      q.push(k);
    }
  };
  for (const c of G.cities) if (c.owner !== p && hostile(p, c.owner)) push(idx(c.x, c.y), c.owner < 0 ? 0 : 0.5);
  for (const u of G.units)
    if (u.owner !== p && atWar(p, u.owner) && !u.boat && !hiddenFrom(u, p)) push(idx(u.x, u.y), 1.5);
  G.tiles.forEach((t, k) => {
    if (t.ruin) push(k, 1);
  });
  let i = 0;
  while (i < q.length) {
    const k = q[i++];
    const x = k % w,
      y = (k / w) | 0,
      v = f[k];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const nk = idx(nx, ny);
      const c = step(nk, k);
      if (!c) continue;
      if (v + c < f[nk]) {
        f[nk] = v + c;
        q.push(nk);
      }
    }
  }
  return f;
}
function dangerMap(p) {
  const d = new Float32Array(G.w * G.h);
  for (const e of G.units) {
    if (e.owner === p || !atWar(p, e.owner) || hiddenFrom(e, p)) continue;
    const S = st(e);
    const r = S.m + S.r;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const x = e.x + dx,
          y = e.y + dy;
        if (inb(x, y)) d[idx(x, y)] += (S.a * e.hp) / e.maxhp;
      }
  }
  return d;
}
const viewerSees = (x, y) => ME >= 0 && G.players[ME] && G.players[ME].explored[idx(x, y)];
async function aiMove(u, x, y) {
  const vis = viewerSees(u.x, u.y) || viewerSees(x, y);
  moveUnit(u, x, y);
  if (vis) {
    pub();
    await sleep(140);
  }
}
async function aiAttackLoop(u) {
  const easy = G.diff === 'easy';
  while (alive(u)) {
    const tg = attackTargets(u);
    if (!tg.length) break;
    if (easy && Math.random() < 0.25) break;
    let best = null,
      bv = 0.5;
    for (const e of tg) {
      const r = calc(u, e);
      let v = r.dmg + (r.kill ? 8 + UNITS[e.type].cost : 0) - r.ret * 0.8 + (e.maxhp - e.hp) * 0.3;
      if (r.dies) v -= 25;
      if (r.kill && cityAt(e.x, e.y)) v += 4;
      // cerco: contra uma cidade com aliados em volta, cada golpe enfraquece o defensor para o próximo,
      // então vale aceitar troca ruim se a unidade sobrevive
      const c = cityAt(e.x, e.y);
      if (c && c.owner === e.owner && !r.dies && r.dmg > 0) v += 2 + Math.min(4, aiAlliesAround(u, e)) * 1.5;
      if (v > bv) {
        bv = v;
        best = e;
      }
    }
    if (!best) break;
    const vis = viewerSees(best.x, best.y);
    doAttack(u, best);
    if (vis) {
      pub();
      await sleep(240);
    }
    if (!alive(u) || u.attacked) break;
  }
}
async function aiUnit(u, f, danger) {
  if (!alive(u)) return;
  if (u.type === 'sage') {
    const ct = convertTargets(u);
    if (ct.length) {
      convert(u, ct[0]);
      return;
    }
    if (healTargets(u).length) {
      healAround(u);
      return;
    }
  }
  if (UNITS[u.type].sk.includes('infiltrate') && !u.boat && !u.moved) {
    // espião: entra direto numa cidade inimiga vazia ao alcance; senão se aproxima sem medo (é invisível)
    for (const [k] of reachable(u)) {
      const c = G.tiles[k].city != null ? G.cities[G.tiles[k].city] : null;
      if (c && c.owner >= 0 && atWar(u.owner, c.owner)) {
        await aiMove(u, k % G.w, (k / G.w) | 0);
        return;
      }
    }
  }
  await aiAttackLoop(u);
  if (!alive(u)) return;
  const c = cityAt(u.x, u.y);
  if (c && c.owner !== u.owner && !u.moved && !u.attacked) return;
  if (c && c.owner === u.owner && enemyNear(u.owner, u.x, u.y, 3) && UNITS[u.type].sk.includes('fortify')) {
    if (!u.moved && !u.attacked && u.hp < u.maxhp) recover(u);
    return;
  }
  if (u.moved) return;
  if (u.hp < u.maxhp * 0.45 && !u.attacked && !enemyNear(u.owner, u.x, u.y, 1)) {
    recover(u);
    return;
  }
  const smart = G.diff !== 'easy' && !UNITS[u.type].sk.includes('hide');
  const D = st(u);
  const R = reachable(u);
  let best = null,
    bv = f[idx(u.x, u.y)] + (smart ? danger[idx(u.x, u.y)] * 0.12 : 0);
  for (const [k] of R) {
    const t = G.tiles[k];
    let v = f[k];
    if (t.t === 'forest' || t.t === 'mountain') v -= 0.15;
    if (t.ruin) v -= 1.5;
    if (smart) {
      const risk = (danger[k] * 4.5) / Math.max(1, D.d * 2 + u.hp * 0.2);
      v += risk * 0.25;
      if (G.diff === 'hard' && risk > u.hp * 0.6 && f[k] > 0) v += 1.5;
    }
    if (v < bv) {
      bv = v;
      best = k;
    }
  }
  if (best != null) {
    await aiMove(u, best % G.w, (best / G.w) | 0);
    if (alive(u)) await aiAttackLoop(u);
  } else if (!u.attacked && u.hp < u.maxhp) recover(u);
}
function aiRoadPlan(p) {
  const cap = G.cities.find(c => c.owner === p && c.capital);
  if (!cap || !has(p, 'roads')) return null;
  for (const c of myCities(p)) {
    if (c === cap || c.conn || cheb(c.x, c.y, cap.x, cap.y) > 5) continue;
    const prev = new Map([[idx(cap.x, cap.y), -1]]),
      q = [idx(cap.x, cap.y)];
    let found = false;
    while (q.length && !found) {
      const k = q.shift();
      const x = k % G.w,
        y = (k / G.w) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx,
          ny = y + dy;
        if (!inb(nx, ny)) continue;
        const nk = idx(nx, ny);
        if (prev.has(nk)) continue;
        const t = G.tiles[nk];
        if (nk === idx(c.x, c.y)) {
          prev.set(nk, k);
          found = true;
          break;
        }
        if (isWater(t) || t.t === 'mountain' || ownerOfTile(t) !== p || t.city != null) continue;
        prev.set(nk, k);
        q.push(nk);
      }
    }
    if (!found) continue;
    const path = [];
    let k = prev.get(idx(c.x, c.y));
    while (k !== idx(cap.x, cap.y) && k !== -1) {
      if (!G.tiles[k].road) path.push(k);
      k = prev.get(k);
    }
    if (path.length && path.length <= 4) return path;
  }
  return null;
}
function aiSpend(p) {
  const P = G.players[p];
  const cities = myCities(p);
  const threat = cities.some(c => enemyNear(p, c.x, c.y, 3));
  const sea = aiNeedsSea(p);
  const walls = aiWallsNear(p);
  const desired = Math.max(2, cities.length * 2 + Math.floor(G.turn / 5)) - (G.diff === 'easy' ? 1 : 0);
  const hasPort = G.tiles.some(t => t.imp === 'port' && ownerOfTile(t) === p);
  for (let guard = 0; guard < 40; guard++) {
    const nUnits = myUnits(p).length;
    const tryTrain = () => {
      const cs = cities
        .filter(c => c.owner === p && !unitAt(c.x, c.y) && support(c) < c.level + 1)
        .sort((a, b) => (enemyNear(p, b.x, b.y, 4) ? 1 : 0) - (enemyNear(p, a.x, a.y, 4) ? 1 : 0));
      for (const c of cs) {
        const k = aiPickUnit(p, threat, walls);
        if (P.stars >= UNITS[k].cost) {
          train(p, c, k);
          return true;
        }
      }
      return false;
    };
    if (threat && nUnits < desired + 1 && tryTrain()) continue;
    let be = null,
      bv = P.stars > 25 ? 0.05 : 0.19;
    for (const c of cities)
      for (let dy = -c.radius; dy <= c.radius; dy++)
        for (let dx = -c.radius; dx <= c.radius; dx++) {
          const x = c.x + dx,
            y = c.y + dy;
          if (!inb(x, y)) continue;
          for (const o of tileActions(p, x, y)) {
            if (o.locked || o.a.id === 'clear' || o.a.id === 'road' || o.a.id === 'burn' || o.a.cost > P.stars)
              continue;
            let v =
              (o.pop + (o.a.run === mkTemple ? 1 : 0) + o.inc * 1.5 + (o.a.gain || 0) * 0.3 + (o.a.mon ? 3 : 0)) /
              Math.max(1, o.a.cost);
            if (o.a.id === 'port' && sea && !hasPort) v += 2;
            const cc = G.cities[T(x, y).terr];
            if (o.pop && cc.pop + o.pop >= cc.level + 1) v += 0.15;
            if (v > bv) {
              bv = v;
              be = { x, y, a: o.a };
            }
          }
        }
    if (be) {
      doAction(p, be.x, be.y, be.a);
      continue;
    }
    if (G.turn > 6 && P.stars >= 6) {
      const path = aiRoadPlan(p);
      if (path) {
        const k = path[0];
        if (doAction(p, k % G.w, (k / G.w) | 0, findAction(p, 'road'))) continue;
      }
    }
    if (has(p, 'diplomacy') && P.stars >= 12) {
      const t = G.players.findIndex((Q, i) => i !== p && canEmbassy(p, i));
      if (t >= 0 && buildEmbassy(p, t)) continue;
    }
    const tk = aiTechPick(p, sea, walls);
    if (tk && P.stars >= techCost(p, tk) && P.techs.size < G.turn * 0.9 + 2) {
      research(p, tk);
      continue;
    }
    if (nUnits < desired && tryTrain()) continue;
    break;
  }
}
function aiDiplomacy(p) {
  for (let o = 0; o < G.players.length; o++) {
    if (o === p || !G.players[o].alive) continue;
    const pr = G.props.find(x => x.from === o && x.to === p);
    if (pr) {
      answerPeace(p, o, aiAcceptPeace(p, o));
      continue;
    }
    if (
      atWar(p, o) &&
      !G.players[o].ai &&
      !peaceCooldown(p, o) &&
      score(p) < score(o) * 0.8 &&
      Math.random() < 0.12 &&
      !G.props.some(x => x.from === p && x.to === o)
    ) {
      G.props.push({ from: p, to: o, turn: G.turn });
      note(o, pLabel(p) + ' propõe paz. Abra Diplomacia para responder.');
    } else if (!atWar(p, o)) {
      const age = G.turn - ((G.peaceT || {})[rk(p, o)] ?? G.turn);
      const few = G.players.filter(P => P.alive).length <= 2;
      if (
        (score(p) > score(o) * 1.3 && G.turn > 10 && Math.random() < 0.04) ||
        (few && age >= 5 && Math.random() < 0.25) ||
        (age > 15 && Math.random() < 0.08)
      )
        declareWar(p, o);
    }
  }
}
async function aiTurn(p) {
  aiDiplomacy(p);
  for (const u of myUnits(p)) if (canCapture(u)) capture(u);
  if (checkEnd()) return;
  const f = aiField(p),
    danger = dangerMap(p);
  const order = myUnits(p).sort((a, b) => st(b).r - st(a).r);
  for (const u of order) {
    if (G.over) return;
    await aiUnit(u, f, danger);
  }
  aiSpend(p);
  pub();
  refresh();
  await sleep(NET ? 60 : 100);
}
