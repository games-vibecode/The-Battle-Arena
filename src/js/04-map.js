const BIOMEW = {
  viking: [0.32, 0.18],
  roman: [0.2, 0.16],
  aztec: [0.4, 0.1],
  persian: [0.1, 0.15],
  chinese: [0.24, 0.14]
};
function genMap(size, np, type) {
  rng = mulberry32((Math.random() * 1e9) | 0);
  const w = size,
    h = size;
  G.w = w;
  G.h = h;
  const P = {
    pangea: { land: 0.58, f1: 3, f2: 7, edge: 1.1 },
    continents: { land: 0.52, f1: 4, f2: 8, edge: 0.9, split: true },
    archi: { land: 0.4, f1: 6, f2: 11, edge: 0.6 },
    water: { land: 0.26, f1: 7, f2: 12, edge: 0.5 }
  }[type] || { land: 0.58, f1: 3, f2: 7, edge: 1.1 };
  const grid = n => {
    const g = [];
    for (let i = 0; i < (n + 1) * (n + 1); i++) g.push(rng());
    return g;
  };
  const vn = (g, n, x, y) => {
    const fx = (x / (w - 1)) * n,
      fy = (y / (h - 1)) * n;
    const x0 = Math.min(n - 1, Math.floor(fx)),
      y0 = Math.min(n - 1, Math.floor(fy));
    const s = t => t * t * (3 - 2 * t);
    const u = s(fx - x0),
      v = s(fy - y0);
    const a = g[y0 * (n + 1) + x0],
      b = g[y0 * (n + 1) + x0 + 1],
      c = g[(y0 + 1) * (n + 1) + x0],
      d = g[(y0 + 1) * (n + 1) + x0 + 1];
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  };
  const g1 = grid(P.f1),
    g2 = grid(P.f2),
    vals = [];
  const ang = rng() * Math.PI;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = vn(g1, P.f1, x, y) * 0.6 + vn(g2, P.f2, x, y) * 0.4;
      const dx = (x / (w - 1) - 0.5) * 2,
        dy = (y / (h - 1) - 0.5) * 2;
      const d = Math.sqrt(dx * dx + dy * dy) / 1.414;
      n -= d * d * P.edge;
      if (P.split) {
        const dl = Math.abs(dx * Math.cos(ang) + dy * Math.sin(ang));
        n -= 0.45 * Math.exp((-dl * dl) / 0.02);
      }
      vals.push(n);
    }
  const thr = [...vals].sort((a, b) => a - b)[Math.floor(vals.length * (1 - P.land))];
  G.tiles = vals.map(v => ({
    t: v > thr ? 'land' : 'sea',
    res: null,
    imp: null,
    city: null,
    terr: null,
    ruin: false,
    road: false,
    b: null
  }));
  const landN = (x, y) => {
    let n = 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (inb(nx, ny) && T(nx, ny).t === 'land') n++;
    }
    return n;
  };
  let cand = [];
  for (let k = 0; k < w * h; k++) {
    const x = k % w,
      y = (k / w) | 0;
    if (G.tiles[k].t === 'land' && x > 0 && y > 0 && x < w - 1 && y < h - 1 && landN(x, y) >= 4) cand.push(k);
  }
  if (cand.length < np) cand = G.tiles.map((t, k) => k).filter(k => G.tiles[k].t === 'land');
  if (cand.length < np) {
    for (let k = 0; k < w * h; k++) G.tiles[k].t = 'land';
    cand = G.tiles.map((t, k) => k);
  }
  const caps = [cand[(rng() * cand.length) | 0]];
  while (caps.length < np) {
    let bk = null,
      bd = -1;
    for (const k of cand) {
      if (caps.includes(k)) continue;
      const x = k % w,
        y = (k / w) | 0;
      let md = 1e9;
      for (const c of caps) md = Math.min(md, cheb(x, y, c % w, (c / w) | 0));
      const v = md + rng() * 0.9;
      if (v > bd) {
        bd = v;
        bk = k;
      }
    }
    caps.push(bk);
  }
  // Pouca terra (ex.: mar aberto pequeno) pode deixar capitais coladas: espalha num círculo e cria ilhotas.
  const tooClose = caps.some((a, i) => caps.some((b, j) => i < j && cheb(a % w, (a / w) | 0, b % w, (b / w) | 0) < 3));
  if (tooClose) {
    const r = Math.min(w, h) / 2 - 2,
      a0 = rng() * Math.PI * 2;
    caps.length = 0;
    for (let i = 0; i < np; i++) {
      const a = a0 + (i * Math.PI * 2) / np;
      const x = Math.max(1, Math.min(w - 2, Math.round((w - 1) / 2 + Math.cos(a) * r)));
      const y = Math.max(1, Math.min(h - 2, Math.round((h - 1) / 2 + Math.sin(a) * r)));
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) T(x + dx, y + dy).t = 'land';
      caps.push(idx(x, y));
    }
  }
  return caps;
}
function finishTerrain(caps, tribes) {
  const w = G.w,
    h = G.h;
  for (let k = 0; k < w * h; k++) {
    const x = k % w,
      y = (k / w) | 0;
    let bi = 0,
      bd = 1e9;
    caps.forEach((c, i) => {
      const d = cheb(x, y, c % w, (c / w) | 0) + rng() * 0.8;
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    G.tiles[k].b = tribes[bi];
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = T(x, y);
      if (t.t === 'land') {
        const [f, m] = BIOMEW[TRIBES[t.b].civ];
        const r = rng();
        t.t = r < f ? 'forest' : r < f + m ? 'mountain' : 'field';
      }
    }
  const isL = t => t.t === 'field' || t.t === 'forest' || t.t === 'mountain';
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = T(x, y);
      if (t.t !== 'sea') continue;
      let near = false;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx,
          ny = y + dy;
        if (inb(nx, ny) && isL(T(nx, ny))) near = true;
      }
      t.t = near ? 'water' : 'ocean';
    }
  for (const t of G.tiles) {
    const r = rng();
    if (t.t === 'field') {
      if (r < 0.18) t.res = 'fruit';
      else if (r < 0.3) t.res = 'crop';
    } else if (t.t === 'forest' && r < 0.32) t.res = 'animal';
    else if (t.t === 'mountain' && r < 0.38) t.res = 'ore';
    else if (t.t === 'water' && r < 0.35) t.res = 'fish';
    else if (t.t === 'ocean' && r < 0.07) t.res = 'whale';
  }
}
function makeCity(x, y, owner, capital) {
  const t = T(x, y);
  t.t = 'field';
  t.res = null;
  t.imp = null;
  t.ruin = false;
  t.road = false;
  const c = {
    id: G.cities.length,
    x,
    y,
    owner,
    level: 1,
    pop: 0,
    capital,
    orig: capital ? owner : null,
    workshop: 0,
    walls: false,
    radius: 1,
    parks: 0,
    conn: false,
    name: cityName(owner >= 0 ? civName(owner) : null)
  };
  G.cities.push(c);
  t.city = c.id;
  if (owner >= 0) claim(c);
  return c;
}
function claim(c) {
  for (let dy = -c.radius; dy <= c.radius; dy++)
    for (let dx = -c.radius; dx <= c.radius; dx++) {
      const x = c.x + dx,
        y = c.y + dy;
      if (!inb(x, y)) continue;
      const t = T(x, y);
      if (t.city != null && t.city !== c.id) continue;
      if (t.terr == null || t.terr === c.id) t.terr = c.id;
    }
  T(c.x, c.y).terr = c.id;
}
function reveal(p, x, y, r) {
  const e = G.players[p].explored;
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx,
        ny = y + dy;
      if (inb(nx, ny)) e[idx(nx, ny)] = 1;
    }
  dirty = true;
}

function newGame(cfg) {
  const np = cfg.seats.length;
  G = {
    w: 0,
    h: 0,
    tiles: [],
    players: [],
    cities: [],
    units: [],
    occ: new Map(),
    turn: 1,
    cur: -1,
    phase: 'seq',
    simul: !!cfg.simul,
    ready: [],
    aiFor: -1,
    nid: 1,
    over: false,
    winner: -1,
    mode: cfg.mode,
    map: cfg.map || 'pangea',
    maxTurns: cfg.mode === 'might' ? 40 : 30,
    target: cfg.target,
    diff: cfg.diff,
    timer: cfg.timer,
    turnStart: 0,
    pendingLv: [],
    log: [],
    logId: 0,
    fx: [],
    fxId: 0,
    seq: 0,
    rel: {},
    warT: {},
    props: [],
    emb: []
  };
  const caps = genMap(cfg.size, np, G.map);
  finishTerrain(
    caps,
    cfg.seats.map(s => s.tribe)
  );
  const bonus = { easy: 0, normal: 0, hard: 1 }[cfg.diff];
  cfg.seats.forEach((s, p) => {
    const tr = TRIBES[s.tribe];
    G.players.push({
      tribe: s.tribe,
      name: tr.n,
      color: tr.c,
      pname: s.pname || '',
      cid: s.cid || null,
      ai: !s.human,
      stars: s.human ? 5 : 5 + bonus * 2,
      techs: new Set([tr.start]),
      explored: new Uint8Array(cfg.size * cfg.size),
      alive: true,
      bonus: s.human ? 0 : bonus,
      kills: 0,
      tasks: [],
      mons: []
    });
  });
  caps.forEach((k, p) => {
    const x = k % G.w,
      y = (k / G.w) | 0;
    const c = makeCity(x, y, p, true);
    let cnt = 0;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx,
        ny = y + dy;
      if (inb(nx, ny) && T(nx, ny).res) cnt++;
    }
    for (const [dx, dy] of DIRS) {
      if (cnt >= 3) break;
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const t = T(nx, ny);
      if (t.res) continue;
      if (t.t === 'field') {
        t.res = rng() < 0.5 ? 'fruit' : 'crop';
        cnt++;
      } else if (t.t === 'forest') {
        t.res = 'animal';
        cnt++;
      } else if (t.t === 'water') {
        t.res = 'fish';
        cnt++;
      }
    }
    mkUnit('warrior', p, x, y, c.id);
    reveal(p, x, y, 2);
  });
  const land = [];
  for (let k = 0; k < G.w * G.h; k++) {
    const x = k % G.w,
      y = (k / G.w) | 0;
    if (!isWater(G.tiles[k]) && x > 0 && y > 0 && x < G.w - 1 && y < G.h - 1) land.push(k);
  }
  land.sort(() => rng() - 0.5);
  const target = Math.round((G.w * G.h) / (G.map === 'water' ? 30 : 24));
  let made = 0;
  for (const k of land) {
    if (made >= target) break;
    const x = k % G.w,
      y = (k / G.w) | 0;
    if (G.cities.some(c => cheb(c.x, c.y, x, y) < 3)) continue;
    makeCity(x, y, -1, false);
    made++;
  }
  let rn = Math.round((G.w * G.h) / 60);
  for (let i = 0; i < 500 && rn > 0; i++) {
    const k = (rng() * G.w * G.h) | 0;
    const x = k % G.w,
      y = (k / G.w) | 0;
    const t = G.tiles[k];
    if (t.city != null || t.ruin || t.t === 'water') continue;
    if (G.cities.some(c => cheb(c.x, c.y, x, y) < 2)) continue;
    t.ruin = true;
    t.res = null;
    rn--;
  }
  rng = Math.random;
}
