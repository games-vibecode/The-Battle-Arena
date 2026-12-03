function seg(el, items, obj, key, onChange) {
  const root = $(el);
  const paint = () =>
    (root.innerHTML = items
      .map(
        ([v, l, dis]) =>
          `<button type="button" aria-pressed="${obj[key] === v}" data-v="${v}" ${dis && dis() ? 'disabled' : ''}>${l}</button>`
      )
      .join(''));
  paint();
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const raw = b.dataset.v;
    obj[key] = typeof obj[key] === 'number' ? +raw : typeof obj[key] === 'boolean' ? raw === 'true' : raw;
    paint();
    onChange && onChange();
  };
  return paint;
}
function tribeCards(el, sel, taken, onPick) {
  $(el).innerHTML = TRIBES.map((t, i) => {
    const tk = taken && taken(i);
    return `<button type="button" class="tribe" aria-pressed="${sel === i}" data-i="${i}" ${tk && sel !== i ? 'disabled' : ''}><b><span class="swatch" style="background:${t.c}"></span>${t.n}</b><small>${t.d}</small>${tk ? `<em>${esc(tk)}</em>` : ''}</button>`;
  }).join('');
  $(el).onclick = e => {
    const b = e.target.closest('.tribe');
    if (!b || b.disabled) return;
    onPick(+b.dataset.i);
  };
}
const SIZES = [
  [11, 'Pequeno 11×11'],
  [14, 'Médio 14×14'],
  [18, 'Grande 18×18'],
  [22, 'Enorme 22×22']
];
const MODEL = [
  ['dom', 'Dominação'],
  ['perf', 'Perfeição (30 turnos)'],
  ['glory', 'Glória'],
  ['might', 'Capitais (40 turnos)']
];
const MAPL = Object.entries(MAPS);
const TARGETS = [
  [4000, '4.000'],
  [6000, '6.000'],
  [9000, '9.000']
];
const TIMERS = [
  [0, 'Sem limite'],
  [60, '60 s'],
  [90, '90 s'],
  [120, '2 min']
];
const DIFFS = [
  ['easy', 'Fácil'],
  ['normal', 'Normal'],
  ['hard', 'Difícil']
];
function paintLocal() {
  tribeCards('#oTribe', OPT.tribe, null, i => {
    OPT.tribe = i;
    paintLocal();
  });
  if (OPT.humans + OPT.ai > 5) OPT.ai = 5 - OPT.humans;
  if (OPT.humans + OPT.ai < 2) OPT.ai = 2 - OPT.humans;
  seg(
    '#oHumans',
    [1, 2, 3, 4].map(n => [n, n === 1 ? 'Só eu' : n + ' pessoas']),
    OPT,
    'humans',
    paintLocal
  );
  seg(
    '#oAi',
    [0, 1, 2, 3, 4].map(n => [
      n,
      n === 0 ? 'Nenhum' : n + (n > 1 ? ' rivais' : ' rival'),
      () => OPT.humans + n > 5 || OPT.humans + n < 2
    ]),
    OPT,
    'ai',
    paintLocal
  );
  seg('#oSize', SIZES, OPT, 'size');
  seg('#oMap', MAPL, OPT, 'map');
  seg('#oMode', MODEL, OPT, 'mode', paintLocal);
  $('#oTargetWrap').hidden = OPT.mode !== 'glory';
  seg('#oTarget', TARGETS, OPT, 'target');
  seg('#oTimer', TIMERS, OPT, 'timer');
  seg('#oDiff', DIFFS, OPT, 'diff');
  const sv = LS.get('coroas-save');
  let info = null;
  try {
    if (sv) {
      const o = JSON.parse(sv);
      const g = unpack(o.state);
      info =
        'Continuar partida salva: turno ' +
        g.turn +
        ', ' +
        g.players
          .filter(P => !P.ai)
          .map(P => P.name)
          .join(', ');
    }
  } catch (e) {}
  $('#bContinue').hidden = !info;
  if (info) $('#bContinue').textContent = info;
}
function startHud() {
  $('#start').hidden = true;
  $('#lobby').hidden = true;
  $('#hud').hidden = false;
  $('#panel').hidden = false;
  $('#board').hidden = false;
  $('#bChat').hidden = !NET;
}
$('#bStart').onclick = async () => {
  const others = [0, 1, 2, 3, 4].filter(i => i !== OPT.tribe).sort(() => Math.random() - 0.5);
  const seats = [{ tribe: OPT.tribe, human: true, pname: OPT.humans > 1 ? 'Jogador 1' : '' }];
  for (let i = 1; i < OPT.humans; i++) seats.push({ tribe: others.shift(), human: true, pname: 'Jogador ' + (i + 1) });
  for (let i = 0; i < OPT.ai; i++) seats.push({ tribe: others.shift(), human: false });
  localHumans = OPT.humans;
  NET = null;
  ME = -1;
  overShown = false;
  seen.log = {};
  seen.fx = 0;
  lastTurnKey = '';
  newGame({
    seats,
    size: OPT.size,
    mode: OPT.mode,
    diff: OPT.diff,
    timer: OPT.timer,
    target: OPT.target,
    map: OPT.map
  });
  coachOn = !LS.get('coroas-tut');
  startHud();
  await advance();
};
$('#bContinue').onclick = () => {
  try {
    const o = JSON.parse(LS.get('coroas-save'));
    G = unpack(o.state);
    reocc();
    localHumans = o.humans || 1;
    NET = null;
    overShown = false;
    seen.log = {};
    seen.fx = G.fxId;
    lastTurnKey = '';
    ME = -1;
    aiRunning = false;
    startHud();
    const P = G.players[G.cur];
    if (P && !P.ai) {
      onTurnChanged();
      toast('Partida retomada no turno ' + G.turn + '.');
    } else advance();
  } catch (e) {
    toast('Não foi possível abrir a partida salva.');
    LS.del('coroas-save');
    paintLocal();
  }
};
$('#tabLocal').onclick = () => {
  $('#tabLocal').setAttribute('aria-selected', 'true');
  $('#tabLan').setAttribute('aria-selected', 'false');
  $('#paneLocal').hidden = false;
  $('#paneLan').hidden = true;
};
$('#tabLan').onclick = () => {
  $('#tabLan').setAttribute('aria-selected', 'true');
  $('#tabLocal').setAttribute('aria-selected', 'false');
  $('#paneLocal').hidden = true;
  $('#paneLan').hidden = false;
};
