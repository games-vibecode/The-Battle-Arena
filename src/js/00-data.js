'use strict';
const $ = s => document.querySelector(s);
const TW = 64,
  TH = 32;
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
];

const TRIBES = [
  {
    n: 'Vikings',
    civ: 'viking',
    c: '#3f9fe0',
    start: 'fishing',
    d: 'Navegantes do norte, terras frias. Começam com Pesca. Exclusivo: Berserker.'
  },
  {
    n: 'Romanos',
    civ: 'roman',
    c: '#d0383f',
    start: 'climbing',
    d: 'Legiões das colinas. Começam com Escalada. Exclusivo: Legionário.'
  },
  {
    n: 'Astecas',
    civ: 'aztec',
    c: '#1fb38a',
    start: 'hunting',
    d: 'Guerreiros da selva. Começam com Caça. Exclusivo: Guerreiro-Jaguar.'
  },
  {
    n: 'Persas',
    civ: 'persian',
    c: '#8a4fd8',
    start: 'riding',
    d: 'Cavaleiros do deserto. Começam com Equitação. Exclusivo: Imortal.'
  },
  {
    n: 'Chineses',
    civ: 'chinese',
    c: '#f0b429',
    start: 'organization',
    d: 'Lavradores do grande rio. Começam com Organização. Exclusivo: Besteiro.'
  }
];
const NAMES = {
  roman: [
    ['Aur', 'Val', 'Cap', 'Lat', 'Ost', 'Ver', 'Tib', 'Max', 'Cor', 'Ar', 'Sab', 'Nov'],
    ['ium', 'ona', 'entia', 'ula', 'ia', 'um', 'aris', 'ina']
  ],
  viking: [
    ['Bjor', 'Kaup', 'Hed', 'Trond', 'Sig', 'Ulf', 'Ask', 'Hald', 'Rag', 'Thor', 'Ey', 'Frey'],
    ['heim', 'vik', 'gard', 'stad', 'by', 'fjord', 'dal', 'holm']
  ],
  persian: [
    ['Pasar', 'Ecba', 'Persa', 'Sus', 'Ani', 'Ham', 'Rag', 'Bakh', 'Zar', 'Kerm', 'Yaz', 'Nis'],
    ['gadae', 'tana', 'polis', 'ad', 'abad', 'shahr', 'an', 'kand']
  ],
  chinese: [
    ['Chang', 'Luo', 'Bei', 'Xi', 'Hang', 'Nan', 'Kai', 'Lin', 'Jin', 'Yun', 'Su', 'Guang'],
    ['an', 'yang', 'ping', 'zhou', 'jing', 'ning', 'shan', 'du']
  ],
  aztec: [
    ['Tenoch', 'Tlaco', 'Texco', 'Xochi', 'Cuauh', 'Tlate', 'Azca', 'Coyo', 'Chapul', 'Teo', 'Mix', 'Huex'],
    ['titlan', 'pan', 'co', 'milco', 'huacan', 'lolco', 'tepec', 'tla']
  ]
};
const SYL = ['ka', 'lo', 'mi', 'ra', 'tu', 'vel', 'an', 'dor', 'si', 'pe', 'zu', 'mar', 'ti', 'gal', 'no', 'bra'];

const TECHS = {
  riding: { n: 'Equitação', tier: 1, p: null, u: 'Batedor' },
  roads: { n: 'Estradas', tier: 2, p: 'riding', u: 'Estradas e rotas de comércio' },
  trade: { n: 'Comércio', tier: 3, p: 'roads', u: 'Mercado' },
  free_spirit: { n: 'Espírito Livre', tier: 2, p: 'riding', u: 'Templo, dispensar com reembolso' },
  chivalry: { n: 'Cavalaria', tier: 3, p: 'free_spirit', u: 'Cavaleiro' },
  organization: { n: 'Organização', tier: 1, p: null, u: 'Colher frutas' },
  farming: { n: 'Agricultura', tier: 2, p: 'organization', u: 'Fazenda' },
  construction: { n: 'Construção', tier: 3, p: 'farming', u: 'Moinho, queimar floresta' },
  strategy: { n: 'Estratégia', tier: 2, p: 'organization', u: 'Defensor' },
  diplomacy: { n: 'Diplomacia', tier: 3, p: 'strategy', u: 'Espião, embaixadas' },
  climbing: { n: 'Escalada', tier: 1, p: null, u: 'Andar e defender em montanhas' },
  mining: { n: 'Mineração', tier: 2, p: 'climbing', u: 'Mina' },
  smithery: { n: 'Ferraria', tier: 3, p: 'mining', u: 'Espadachim, Forja' },
  meditation: { n: 'Meditação', tier: 2, p: 'climbing', u: 'Templo da montanha' },
  philosophy: { n: 'Filosofia', tier: 3, p: 'meditation', u: 'Sábio, tecnologias 33% mais baratas' },
  fishing: { n: 'Pesca', tier: 1, p: null, u: 'Pescar, Porto, Barco' },
  navigation: { n: 'Navegação', tier: 2, p: 'fishing', u: 'Oceano, Navio, caçar baleias' },
  naval: { n: 'Guerra Naval', tier: 3, p: 'navigation', u: 'Couraçado com dano em área' },
  aquatism: { n: 'Aquatismo', tier: 2, p: 'fishing', u: 'Templo da água, defesa na água' },
  hunting: { n: 'Caça', tier: 1, p: null, u: 'Caçar animais' },
  archery: { n: 'Arquearia', tier: 2, p: 'hunting', u: 'Arqueiro, defesa em floresta' },
  spiritualism: { n: 'Espiritualismo', tier: 3, p: 'archery', u: 'Templo da floresta' },
  forestry: { n: 'Silvicultura', tier: 2, p: 'hunting', u: 'Serraria, derrubar floresta' },
  math: { n: 'Matemática', tier: 3, p: 'forestry', u: 'Catapulta, Serralheria' }
};
const ROOTS = ['riding', 'organization', 'climbing', 'fishing', 'hunting'];
const UNITS = {
  warrior: { n: 'Guerreiro', cost: 2, hp: 10, a: 2, d: 2, m: 1, r: 1, sk: ['dash', 'fortify'], tech: null },
  rider: { n: 'Batedor', cost: 3, hp: 10, a: 2, d: 1, m: 2, r: 1, sk: ['dash', 'escape', 'fortify'], tech: 'riding' },
  archer: { n: 'Arqueiro', cost: 3, hp: 10, a: 2, d: 1, m: 1, r: 2, sk: ['dash', 'fortify'], tech: 'archery' },
  defender: { n: 'Defensor', cost: 3, hp: 15, a: 1, d: 3, m: 1, r: 1, sk: ['fortify'], tech: 'strategy' },
  sage: { n: 'Sábio', cost: 5, hp: 10, a: 0, d: 1, m: 1, r: 1, sk: ['heal', 'convert', 'stiff'], tech: 'philosophy' },
  swords: { n: 'Espadachim', cost: 5, hp: 15, a: 3, d: 3, m: 1, r: 1, sk: ['dash'], tech: 'smithery' },
  knight: {
    n: 'Cavaleiro',
    cost: 8,
    hp: 10,
    a: 3.5,
    d: 1,
    m: 3,
    r: 1,
    sk: ['dash', 'persist', 'fortify'],
    tech: 'chivalry'
  },
  catapult: { n: 'Catapulta', cost: 8, hp: 10, a: 4, d: 0, m: 1, r: 3, sk: ['stiff'], tech: 'math' },
  spy: {
    n: 'Espião',
    cost: 8,
    hp: 5,
    a: 0,
    d: 0.5,
    m: 2,
    r: 1,
    sk: ['hide', 'infiltrate', 'stiff'],
    tech: 'diplomacy'
  },
  berserker: {
    n: 'Berserker',
    civ: 'viking',
    cost: 5,
    hp: 12,
    a: 3.5,
    d: 1.5,
    m: 1,
    r: 1,
    sk: ['dash', 'persist'],
    tech: 'forestry'
  },
  legion: {
    n: 'Legionário',
    civ: 'roman',
    cost: 5,
    hp: 15,
    a: 2.5,
    d: 3.5,
    m: 1,
    r: 1,
    sk: ['dash', 'fortify'],
    tech: 'mining'
  },
  jaguar: {
    n: 'Guerreiro-Jaguar',
    civ: 'aztec',
    cost: 5,
    hp: 10,
    a: 3,
    d: 2,
    m: 2,
    r: 1,
    sk: ['dash', 'escape', 'fortify'],
    tech: 'archery'
  },
  immortal: {
    n: 'Imortal',
    civ: 'persian',
    cost: 6,
    hp: 12,
    a: 3,
    d: 2.5,
    m: 1,
    r: 1,
    sk: ['dash', 'fortify', 'regen'],
    tech: 'free_spirit'
  },
  crossbow: {
    n: 'Besteiro',
    civ: 'chinese',
    cost: 5,
    hp: 10,
    a: 3,
    d: 1,
    m: 1,
    r: 2,
    sk: ['dash', 'fortify'],
    tech: 'strategy'
  },
  dagger: { n: 'Adaga', cost: 2, hp: 10, a: 2, d: 1, m: 1, r: 1, sk: ['dash', 'hide'], tech: null, nt: true },
  giant: { n: 'Colosso', cost: 10, hp: 40, a: 5, d: 4, m: 1, r: 1, sk: ['dash'], tech: null, sup: true }
};
const BOAT = { n: 'Barco', a: 1, d: 1, m: 2, r: 2, sk: ['dash'] };
const SHIP = { n: 'Navio', a: 2, d: 2, m: 3, r: 2, sk: ['dash'] };
const BATT = { n: 'Couraçado', a: 4, d: 3, m: 3, r: 2, sk: ['dash', 'splash'] };
const SKN = {
  dash: 'Investida',
  escape: 'Fuga',
  fortify: 'Fortificar',
  persist: 'Persistência',
  stiff: 'Não contra-ataca',
  heal: 'Curar',
  convert: 'Converter',
  hide: 'Furtivo',
  infiltrate: 'Infiltrar',
  splash: 'Dano em área',
  regen: 'Regenera 2/turno'
};
const TER = { field: 'Campo', forest: 'Floresta', mountain: 'Montanha', water: 'Água rasa', ocean: 'Oceano' };
const RES = { fruit: 'Frutas', crop: 'Plantação', animal: 'Animais', fish: 'Peixes', ore: 'Minério', whale: 'Baleias' };
const IMP = {
  farm: 'Fazenda',
  mine: 'Mina',
  lumber: 'Serraria',
  port: 'Porto',
  temple: 'Templo',
  windmill: 'Moinho',
  forge: 'Forja',
  sawmill: 'Serralheria',
  market: 'Mercado',
  monument: 'Monumento'
};
const MULT = { farm: ['windmill', 1], mine: ['forge', 2], lumber: ['sawmill', 1] };
const free = t => t.city == null && !t.imp;
const mkTemple = t => {
  t.imp = 'temple';
  t.tb = G.turn;
};
const ACTIONS = [
  {
    id: 'fruit',
    n: 'Colher frutas',
    tech: 'organization',
    cost: 2,
    pop: 1,
    ok: t => t.res === 'fruit',
    run: t => {
      t.res = null;
    }
  },
  {
    id: 'hunt',
    n: 'Caçar',
    tech: 'hunting',
    cost: 2,
    pop: 1,
    ok: t => t.res === 'animal',
    run: t => {
      t.res = null;
    }
  },
  {
    id: 'fish',
    n: 'Pescar',
    tech: 'fishing',
    cost: 2,
    pop: 1,
    ok: t => t.res === 'fish',
    run: t => {
      t.res = null;
    }
  },
  {
    id: 'whale',
    n: 'Caçar baleia (+10★)',
    tech: 'navigation',
    cost: 0,
    gain: 10,
    pop: 0,
    ok: t => t.res === 'whale',
    run: t => {
      t.res = null;
    }
  },
  {
    id: 'farm',
    n: 'Fazenda',
    tech: 'farming',
    cost: 5,
    pop: 2,
    ok: t => t.res === 'crop' && !t.imp,
    run: t => {
      t.res = null;
      t.imp = 'farm';
    }
  },
  {
    id: 'mine',
    n: 'Mina',
    tech: 'mining',
    cost: 5,
    pop: 2,
    ok: t => t.res === 'ore' && !t.imp,
    run: t => {
      t.res = null;
      t.imp = 'mine';
    }
  },
  {
    id: 'lumber',
    n: 'Serraria',
    tech: 'forestry',
    cost: 3,
    pop: 1,
    ok: t => t.t === 'forest' && !t.imp,
    run: t => {
      t.imp = 'lumber';
    }
  },
  {
    id: 'clear',
    n: 'Derrubar floresta (+1★)',
    tech: 'forestry',
    cost: 0,
    gain: 1,
    pop: 0,
    ok: t => t.t === 'forest' && !t.imp,
    run: t => {
      t.t = 'field';
      t.res = null;
    }
  },
  {
    id: 'burn',
    n: 'Queimar floresta (vira plantação)',
    tech: 'construction',
    cost: 5,
    pop: 0,
    ok: t => t.t === 'forest' && !t.imp,
    run: t => {
      t.t = 'field';
      t.res = 'crop';
    }
  },
  {
    id: 'port',
    n: 'Porto',
    tech: 'fishing',
    cost: 7,
    pop: 1,
    ok: t => t.t === 'water' && !t.imp,
    run: t => {
      t.imp = 'port';
    }
  },
  {
    id: 'road',
    n: 'Estrada',
    tech: 'roads',
    cost: 3,
    pop: 0,
    ok: t => !isWater(t) && t.t !== 'mountain' && !t.road && t.city == null,
    run: t => {
      t.road = true;
    }
  },
  {
    id: 'temple',
    n: 'Templo',
    tech: 'free_spirit',
    cost: 10,
    pop: 1,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: mkTemple
  },
  {
    id: 'mtemple',
    n: 'Templo da montanha',
    tech: 'meditation',
    cost: 10,
    pop: 1,
    ok: t => t.t === 'mountain' && free(t) && !t.res,
    run: mkTemple
  },
  {
    id: 'wtemple',
    n: 'Templo da água',
    tech: 'aquatism',
    cost: 10,
    pop: 1,
    ok: t => t.t === 'water' && free(t) && !t.res,
    run: mkTemple
  },
  {
    id: 'ftemple',
    n: 'Templo da floresta',
    tech: 'spiritualism',
    cost: 10,
    pop: 1,
    ok: t => t.t === 'forest' && free(t) && !t.res,
    run: mkTemple
  },
  {
    id: 'windmill',
    n: 'Moinho',
    tech: 'construction',
    cost: 5,
    adj: 'farm',
    per: 1,
    uniq: true,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: t => {
      t.imp = 'windmill';
    }
  },
  {
    id: 'forge',
    n: 'Forja',
    tech: 'smithery',
    cost: 5,
    adj: 'mine',
    per: 2,
    uniq: true,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: t => {
      t.imp = 'forge';
    }
  },
  {
    id: 'sawmill',
    n: 'Serralheria',
    tech: 'math',
    cost: 5,
    adj: 'lumber',
    per: 1,
    uniq: true,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: t => {
      t.imp = 'sawmill';
    }
  },
  {
    id: 'market',
    n: 'Mercado',
    tech: 'trade',
    cost: 5,
    pop: 0,
    uniq: true,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: t => {
      t.imp = 'market';
    }
  }
];
const TASKS = {
  explorer: {
    n: 'Exploração',
    d: 'Explore 90% do mapa',
    m: 'Obelisco dos Mapas',
    ok: p => {
      const e = G.players[p].explored;
      let s = 0;
      for (const v of e) s += v;
      return s >= e.length * 0.9;
    }
  },
  metropolis: {
    n: 'Metrópole',
    d: 'Tenha uma cidade de nível 5',
    m: 'Arco Triunfal',
    ok: p => myCities(p).some(c => c.level >= 5)
  },
  wealth: { n: 'Riqueza', d: 'Junte 100 estrelas', m: 'Tesouro Real', ok: p => G.players[p].stars >= 100 },
  wisdom: {
    n: 'Sabedoria',
    d: 'Pesquise todas as tecnologias',
    m: 'Grande Biblioteca',
    ok: p => G.players[p].techs.size >= Object.keys(TECHS).length
  },
  conquest: {
    n: 'Conquista',
    d: 'Derrote 10 unidades inimigas',
    m: 'Coluna da Vitória',
    ok: p => G.players[p].kills >= 10
  },
  empire: { n: 'Império', d: 'Tenha 8 cidades', m: 'Coroa do Império', ok: p => myCities(p).length >= 8 },
  concord: {
    n: 'Concórdia',
    d: 'Esteja em paz com 2 rivais ao mesmo tempo',
    m: 'Jardim da Concórdia',
    ok: p => G.players.filter((P, i) => i !== p && P.alive && !atWar(p, i)).length >= 2
  }
};
function monAction(key) {
  return {
    id: 'mon_' + key,
    n: 'Monumento: ' + TASKS[key].m,
    tech: null,
    cost: 0,
    pop: 3,
    mon: key,
    ok: t => t.t === 'field' && free(t) && !t.res,
    run: t => {
      t.imp = 'monument';
      t.mon = key;
    }
  };
}
const REWARDS = {
  2: [
    ['Oficina', '+1 ★ por turno nesta cidade'],
    ['Explorador', 'Revela uma trilha do mapa ao redor']
  ],
  3: [
    ['Muralha', 'Defesa ×4 para unidades dentro da cidade'],
    ['Recursos', '+5 ★ imediatamente']
  ],
  4: [
    ['População', '+3 de população'],
    ['Fronteiras', 'Território cresce para raio 2']
  ],
  5: [
    ['Parque', '+250 pontos e +1 ★ por turno'],
    ['Colosso', 'Super unidade: 40 de vida, ataque 5, defesa 4']
  ]
};
const MAPS = { pangea: 'Pangeia', continents: 'Continentes', archi: 'Arquipélago', water: 'Mar aberto' };
