let G = null,
  ME = -1,
  NET = null,
  SEL = null,
  busy = true,
  aiRunning = false,
  dirty = true,
  localHumans = 1,
  lastStateAt = Date.now();
let rng = Math.random;
const anims = [],
  floats = [],
  ghosts = [];
const cam = { x: 0, y: 0, z: 1.3 };
const OPT = {
  tribe: 1,
  humans: 1,
  ai: 2,
  size: 14,
  mode: 'dom',
  diff: 'normal',
  timer: 0,
  target: 6000,
  map: 'pangea'
};
const seen = { log: {}, fx: 0 };

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const idx = (x, y) => y * G.w + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < G.w && y < G.h;
const T = (x, y) => G.tiles[idx(x, y)];
const cheb = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
const isWater = t => t.t === 'water' || t.t === 'ocean';
const has = (p, k) => !k || G.players[p].techs.has(k);
const unitAt = (x, y) => G.occ.get(idx(x, y)) || null;
const cityAt = (x, y) => {
  const t = T(x, y);
  return t.city != null ? G.cities[t.city] : null;
};
const alive = u => G.units.includes(u);
const byId = id => G.units.find(u => u.id === id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hash = (x, y) => {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
};
function reocc() {
  G.occ = new Map();
  for (const u of G.units) G.occ.set(idx(u.x, u.y), u);
}
function st(u) {
  if (u.boat) return has(u.owner, 'naval') ? BATT : has(u.owner, 'navigation') ? SHIP : BOAT;
  return UNITS[u.type];
}
const ownerOfTile = t => (t.terr != null ? G.cities[t.terr].owner : -1);
const myCities = p => G.cities.filter(c => c.owner === p);
const myUnits = p => G.units.filter(u => u.owner === p);
const support = c => G.units.filter(u => u.home === c.id).length;
const pick = a => a[(Math.random() * a.length) | 0];
const civName = p => TRIBES[G.players[p].tribe].civ;
const pLabel = p => {
  const P = G.players[p];
  if (!P) return '...';
  return P.pname ? P.name + ' (' + P.pname + ')' : P.name;
};
const humanSeats = () => G.players.map((P, i) => i).filter(i => !G.players[i].ai && G.players[i].alive);
function cityName(civ) {
  for (let i = 0; i < 12; i++) {
    let s;
    if (civ) {
      const [a, b] = NAMES[civ];
      s = pick(a) + pick(b);
    } else {
      s = '';
      for (let j = 0; j < 2 + (Math.random() < 0.4 ? 1 : 0); j++) s += pick(SYL);
      s = s[0].toUpperCase() + s.slice(1);
    }
    if (!G.cities.some(c => c.name === s)) return s;
  }
  return 'Nova ' + (G.cities.length + 1);
}
function note(p, text) {
  G.log.push({ id: ++G.logId, p, text, turn: G.turn });
  if (G.log.length > 80) G.log.shift();
}
function fx(o) {
  o.id = ++G.fxId;
  G.fx.push(o);
  if (G.fx.length > 60) G.fx.shift();
  dirty = true;
}
function float(x, y, text, color) {
  fx({ k: 'txt', x, y, text, color });
}
