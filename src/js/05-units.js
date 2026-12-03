function mkUnit(type, owner, x, y, home) {
  const U = UNITS[type];
  const u = {
    id: G.nid++,
    type,
    owner,
    x,
    y,
    hp: U.hp,
    maxhp: U.hp,
    home,
    moved: false,
    attacked: false,
    kills: 0,
    vet: false,
    boat: isWater(T(x, y))
  };
  G.units.push(u);
  reocc();
  return u;
}
function hiddenFrom(u, p) {
  if (u.owner === p || u.boat || !UNITS[u.type].sk.includes('hide')) return false;
  for (const e of G.units) if (e.owner === p && cheb(e.x, e.y, u.x, u.y) <= 1) return false;
  for (const c of G.cities) if (c.owner === p && cheb(c.x, c.y, u.x, u.y) <= 1) return false;
  return true;
}
const seesUnit = (p, u) => u.owner === p || (G.players[p].explored[idx(u.x, u.y)] && !hiddenFrom(u, p));
function setPos(u, x, y) {
  u.x = x;
  u.y = y;
  const t = T(x, y);
  u.boat = isWater(t);
  reocc();
  reveal(u.owner, x, y, t.t === 'mountain' ? 2 : 1);
  if (t.ruin) {
    t.ruin = false;
    ruinReward(u);
  }
  if (!u.boat && UNITS[u.type].sk.includes('infiltrate')) {
    const c = cityAt(x, y);
    if (c && c.owner >= 0 && atWar(u.owner, c.owner)) infiltrate(u, c);
  }
}
function infiltrate(u, c) {
  const p = u.owner,
    v = c.owner;
  killUnit(u);
  const steal = Math.min(G.players[v].stars, c.level * 2);
  G.players[v].stars -= steal;
  G.players[p].stars += steal;
  let n = Math.min(3, 1 + Math.floor(c.level / 2));
  for (const [dx, dy] of [[0, 0], ...DIRS]) {
    if (n <= 0) break;
    const x = c.x + dx,
      y = c.y + dy;
    if (!inb(x, y) || unitAt(x, y) || isWater(T(x, y))) continue;
    const d = mkUnit('dagger', p, x, y, null);
    d.moved = d.attacked = true;
    n--;
  }
  fx({ k: 'txt', x: c.x, y: c.y, text: 'infiltração!', color: '#c7b2ff' });
  note(p, 'Seu espião se infiltrou em ' + c.name + ': roubou ' + steal + ' ★ e soltou adagas.');
  note(v, 'Um espião infiltrou ' + c.name + '!');
}
function canEnter(u, fx_, fy, tx, ty) {
  const p = u.owner,
    t = T(tx, ty),
    from = T(fx_, fy);
  if (t.city != null) {
    const c = G.cities[t.city];
    if (c.owner >= 0 && c.owner !== p && !atWar(p, c.owner)) return false;
  }
  if (isWater(t)) {
    if (t.t === 'ocean' && !has(p, 'navigation')) return false;
    if (!isWater(from)) return t.imp === 'port' && ownerOfTile(t) === p;
    return true;
  }
  if (t.t === 'mountain' && !has(p, 'climbing')) return false;
  return true;
}
function zoc(u, x, y) {
  for (const [dx, dy] of DIRS) {
    const nx = x + dx,
      ny = y + dy;
    if (!inb(nx, ny)) continue;
    const e = unitAt(nx, ny);
    if (e && e.owner !== u.owner && atWar(u.owner, e.owner) && !hiddenFrom(e, u.owner)) return true;
  }
  return false;
}
const roadish = t => !isWater(t) && (t.road || t.city != null);
function reachable(u) {
  const res = new Map();
  if (u.moved) return res;
  const S = st(u);
  const best = new Map([[idx(u.x, u.y), S.m]]);
  const q = [[u.x, u.y, S.m]];
  while (q.length) {
    q.sort((a, b) => b[2] - a[2]);
    const [x, y, mv] = q.shift();
    if (mv <= 0) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const k = idx(nx, ny);
      if (unitAt(nx, ny) || !canEnter(u, x, y, nx, ny)) continue;
      const t = T(nx, ny),
        from = T(x, y);
      const road = roadish(from) && roadish(t);
      const cost = road ? 0.5 : 1;
      if (mv < cost) continue;
      let left = mv - cost;
      if (!road && (t.t === 'forest' || t.t === 'mountain')) left = 0;
      if (isWater(t) !== isWater(from)) left = 0;
      if (zoc(u, nx, ny)) left = 0;
      if (best.has(k) && best.get(k) >= left) continue;
      best.set(k, left);
      res.set(k, left);
      q.push([nx, ny, left]);
    }
  }
  res.delete(idx(u.x, u.y));
  return res;
}
function attackTargets(u) {
  const S = st(u),
    out = [];
  if (u.attacked || S.a <= 0) return out;
  if (u.moved && !S.sk.includes('dash')) return out;
  for (const e of G.units)
    if (e.owner !== u.owner && atWar(u.owner, e.owner) && cheb(u.x, u.y, e.x, e.y) <= S.r && seesUnit(u.owner, e))
      out.push(e);
  return out;
}
function convertTargets(u) {
  if (u.type !== 'sage' || u.boat || u.attacked) return [];
  return G.units.filter(
    e =>
      e.owner !== u.owner &&
      atWar(u.owner, e.owner) &&
      !UNITS[e.type].sup &&
      cheb(u.x, u.y, e.x, e.y) <= 1 &&
      seesUnit(u.owner, e)
  );
}
function healTargets(u) {
  if (u.type !== 'sage' || u.boat || u.attacked) return [];
  return G.units.filter(e => e.owner === u.owner && e !== u && e.hp < e.maxhp && cheb(u.x, u.y, e.x, e.y) <= 1);
}
function defBonus(e) {
  const t = T(e.x, e.y),
    S = st(e),
    p = e.owner;
  if (t.city != null) {
    const c = G.cities[t.city];
    if (c.owner === p && S.sk.includes('fortify')) return c.walls ? 4 : 1.5;
  }
  if (t.t === 'forest' && has(p, 'archery')) return 1.5;
  if (t.t === 'mountain' && has(p, 'climbing')) return 1.5;
  if (isWater(t) && has(p, 'aquatism')) return 1.5;
  return 1;
}
function calc(u, e) {
  const A = st(u),
    D = st(e),
    b = defBonus(e);
  const aF = (A.a * u.hp) / u.maxhp,
    dF = ((D.d * e.hp) / e.maxhp) * b,
    tot = aF + dF;
  if (tot <= 0 || aF <= 0) return { dmg: 0, ret: 0, kill: false, dies: false };
  const dmg = Math.round((aF / tot) * A.a * 4.5),
    kill = dmg >= e.hp;
  const canRet = !kill && cheb(u.x, u.y, e.x, e.y) <= D.r && !D.sk.includes('stiff');
  const ret = canRet ? Math.round((dF / tot) * D.d * 4.5) : 0;
  return { dmg, ret, kill, dies: ret >= u.hp };
}
function gainKill(u) {
  u.kills++;
  G.players[u.owner].kills++;
  if (u.kills >= 3 && !u.vet && !UNITS[u.type].sup) {
    u.vet = true;
    u.maxhp += 5;
    u.hp = u.maxhp;
    note(u.owner, UNITS[u.type].n + ' virou veterano!');
  }
  checkTasks(u.owner);
}
function killUnit(e, show) {
  if (show) fx({ k: 'die', x: e.x, y: e.y, type: e.type, owner: e.owner, boat: e.boat });
  G.units = G.units.filter(x => x !== e);
  reocc();
}
function tween(u, x, y) {
  anims.push({ id: u.id, fx: u.x, fy: u.y, tx: x, ty: y, t0: performance.now(), d: 180 });
}
function doAttack(u, e) {
  const r = calc(u, e),
    A = st(u);
  fx({ k: 'atk', uid: u.id, x: u.x, y: u.y, tx: e.x, ty: e.y });
  fx({ k: 'hit', uid: e.id });
  const splash = A.sk.includes('splash')
    ? G.units.filter(
        o => o !== e && o !== u && o.owner !== u.owner && atWar(u.owner, o.owner) && cheb(o.x, o.y, e.x, e.y) <= 1
      )
    : [];
  e.hp -= r.dmg;
  float(e.x, e.y, '-' + r.dmg, '#ff7b7b');
  u.attacked = true;
  if (!A.sk.includes('escape') || u.moved) u.moved = true;
  for (const o of splash) {
    const d = Math.floor(r.dmg / 2);
    if (!d) continue;
    o.hp -= d;
    float(o.x, o.y, '-' + d, '#ffb070');
    fx({ k: 'hit', uid: o.id });
    if (o.hp <= 0) {
      killUnit(o, true);
      gainKill(u);
    }
  }
  if (e.hp <= 0) {
    const ex = e.x,
      ey = e.y;
    killUnit(e, true);
    gainKill(u);
    if (A.r === 1 && canEnter(u, u.x, u.y, ex, ey) && isWater(T(ex, ey)) === isWater(T(u.x, u.y))) {
      tween(u, ex, ey);
      setPos(u, ex, ey);
      u.moved = true;
    }
    if (alive(u) && A.sk.includes('persist')) u.attacked = false;
  } else if (r.ret > 0) {
    u.hp -= r.ret;
    float(u.x, u.y, '-' + r.ret, '#ffb0b0');
    fx({ k: 'hit', uid: u.id });
    if (u.hp <= 0) {
      killUnit(u, true);
      gainKill(e);
    }
  }
  dirty = true;
}
function moveUnit(u, x, y) {
  tween(u, x, y);
  setPos(u, x, y);
  u.moved = true;
  dirty = true;
}
function canCapture(u) {
  const c = cityAt(u.x, u.y);
  return (
    !!c &&
    c.owner !== u.owner &&
    (c.owner < 0 || atWar(u.owner, c.owner)) &&
    !u.moved &&
    !u.attacked &&
    !u.boat &&
    !UNITS[u.type].sk.includes('infiltrate')
  );
}
function capture(u) {
  const c = cityAt(u.x, u.y);
  const prev = c.owner;
  c.owner = u.owner;
  c.capital = false;
  if (prev < 0) {
    c.level = 1;
    c.pop = 0;
    c.name = cityName(civName(u.owner));
  }
  c.conn = false;
  for (const x of G.units) if (x.home === c.id && x.owner !== u.owner) x.home = null;
  claim(c);
  u.moved = u.attacked = true;
  reveal(u.owner, c.x, c.y, c.radius + 1);
  if (prev < 0) note(u.owner, 'Aldeia tomada: nasce a cidade ' + c.name + '.');
  else {
    note(-1, pLabel(u.owner) + ' tomou ' + c.name + ' de ' + pLabel(prev) + '.');
    checkElim(prev);
  }
  checkConnections(u.owner);
  checkTasks(u.owner);
  dirty = true;
}
function recoverAmt(u) {
  return ownerOfTile(T(u.x, u.y)) === u.owner ? 4 : 2;
}
function recover(u) {
  const a = recoverAmt(u);
  u.hp = Math.min(u.maxhp, u.hp + a);
  u.moved = u.attacked = true;
  float(u.x, u.y, '+' + a, '#7fe0a8');
}
function convert(u, e) {
  e.owner = u.owner;
  e.home = u.home;
  e.moved = e.attacked = true;
  u.moved = u.attacked = true;
  float(e.x, e.y, 'convertido', '#c7b2ff');
  reocc();
  dirty = true;
}
function healAround(u) {
  for (const e of healTargets(u)) {
    e.hp = Math.min(e.maxhp, e.hp + 4);
    float(e.x, e.y, '+4', '#7fe0a8');
  }
  u.moved = u.attacked = true;
}
function disband(u) {
  if (has(u.owner, 'free_spirit')) G.players[u.owner].stars += Math.floor(UNITS[u.type].cost / 2);
  killUnit(u);
}
function ruinReward(u) {
  const p = u.owner,
    P = G.players[p];
  const r = (Math.random() * 4) | 0;
  let m;
  if (r === 0) {
    P.stars += 10;
    m = '+10 ★';
  } else if (r === 1) {
    const av = availTechs(p).filter(k => TECHS[k].tier <= 2);
    if (av.length) {
      const k = pick(av);
      P.techs.add(k);
      m = 'tecnologia grátis: ' + TECHS[k].n;
    } else {
      P.stars += 10;
      m = '+10 ★';
    }
  } else if (r === 2) {
    reveal(p, u.x, u.y, 4);
    m = 'um mapa antigo revelou a região';
  } else {
    const c = myCities(p).find(c => c.capital) || myCities(p)[0];
    if (c) {
      addPop(c, 3);
      m = '+3 de população em ' + c.name;
    } else {
      P.stars += 10;
      m = '+10 ★';
    }
  }
  note(p, 'Ruínas exploradas: ' + m);
}
