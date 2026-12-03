const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function toast(m, cls) {
  const d = document.createElement('div');
  d.className = 'toast' + (cls ? ' ' + cls : '');
  d.textContent = m;
  $('#toasts').appendChild(d);
  setTimeout(() => d.remove(), 4500);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
}
const sumFrom = {};
let turnStartPending = false;
function consume() {
  if (!G) return;
  const now = performance.now();
  for (const f of G.fx) {
    if (f.id <= seen.fx) continue;
    if (f.k === 'txt') floats.push({ ...f, t0: now });
    else if (f.k === 'atk') fxAnims.push({ k: 'atk', id: f.uid, dx: f.tx - f.x, dy: f.ty - f.y, t0: now, d: 280 });
    else if (f.k === 'hit') fxAnims.push({ k: 'hit', id: f.uid, t0: now + 120, d: 320 });
    else if (f.k === 'die')
      ghosts.push({
        x: f.x,
        y: f.y,
        type: f.type,
        owner: f.owner,
        boat: f.boat,
        hp: 0,
        maxhp: 1,
        id: -1,
        moved: false,
        attacked: false,
        vet: false,
        t0: now + 150,
        d: 650
      });
  }
  seen.fx = G.fxId;
  if (ME < 0) return;
  const mine = e => e.p === -1 || e.p === ME;
  if (turnStartPending) {
    turnStartPending = false;
    const from = sumFrom[ME] ?? seen.log[ME] ?? G.logId;
    const list = G.log.filter(e => e.id > from && mine(e) && !/^Seu turno|^Novo turno/.test(e.text));
    if (list.length) showSummary(list);
    seen.log[ME] = G.logId;
    return;
  }
  const last = seen.log[ME] ?? G.logId;
  for (const e of G.log) if (e.id > last && mine(e)) toast(e.text);
  seen.log[ME] = G.logId;
}
function showSummary(list) {
  $('#sumList').innerHTML = list
    .slice(-12)
    .map(e => `<li>${esc(e.text)}</li>`)
    .join('');
  $('#summary').hidden = false;
}
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
const remaining = () => (G.timer ? G.timer - (Date.now() - G.turnStart) / 1000 : Infinity);
function whoText() {
  if (G.phase === 'humans') {
    const hs = humanSeats();
    return 'Todos jogam · prontos ' + G.ready.filter(s => hs.includes(s)).length + '/' + hs.length;
  }
  return G.cur === ME ? 'Seu turno' : 'Vez de ' + pLabel(G.cur);
}
function refresh() {
  dirty = true;
  if (!G) return;
  consume();
  const vs = ME >= 0 ? ME : 0,
    P = G.players[vs];
  $('#hTribe').style.background = P.color;
  $('#hName').textContent = P.name + (ME < 0 ? ' (espectador)' : '');
  $('#hStars').textContent = '★ ' + P.stars;
  $('#hInc').textContent = '+' + income(vs) + '/turno';
  $('#hTurn').textContent = G.mode === 'perf' || G.mode === 'might' ? G.turn + '/' + G.maxTurns : G.turn;
  $('#hScore').textContent = score(vs) + (G.mode === 'glory' ? ' / ' + G.target : '');
  const C = G.players[G.cur];
  $('#hWhoChip').hidden = G.over;
  $('#hWhoSw').style.background = G.phase === 'humans' ? '#ffffff' : C ? C.color : '#fff';
  $('#hWho').textContent = whoText();
  updateTimer();
  const ready = G.phase === 'humans' && G.ready.includes(ME);
  $('#bEnd').disabled = !canAct();
  $('#bEnd').textContent = G.phase === 'humans' ? (ready ? 'Aguardando os outros' : 'Estou pronto') : 'Encerrar turno';
  $('#bTech').disabled = G.over || ME < 0;
  $('#bDiplo').disabled = G.over || ME < 0;
  $('#bTasks').disabled = ME < 0;
  const inc = ME >= 0 ? G.props.filter(x => x.to === ME).length : 0;
  $('#bDiplo').textContent = 'Diplomacia' + (inc ? ' (' + inc + ')' : '');
  renderBoard();
  renderPanel();
  renderCoach();
  if (!$('#techs').hidden) renderTree();
  if (!$('#diplo').hidden) renderDiplo();
  if (!$('#tasks').hidden) renderTasks();
  showLevel();
  if (G.over && !overShown) showOver();
}
function updateTimer() {
  if (!G) return;
  const r = remaining();
  const el = $('#hTimer');
  if (!G.timer || G.over) {
    el.textContent = '';
    return;
  }
  el.textContent = fmtTime(r);
  $('#hWhoChip').classList.toggle('warn', r <= 15);
}
function renderBoard() {
  const rows = G.players.map((P, i) => ({ P, i, s: score(i) })).sort((a, b) => b.s - a.s);
  $('#board').innerHTML = rows
    .map(({ P, i, s }) => {
      const tags = [];
      if (!P.alive) tags.push('eliminada');
      else {
        if (P.ai) tags.push('IA');
        else if (NET && !seatOnline(P)) tags.push('fora da rede');
        if (G.phase === 'humans' && G.ready.includes(i)) tags.push('pronto');
        if (ME >= 0 && i !== ME && !atWar(ME, i)) tags.push('em paz');
      }
      const cur = G.phase !== 'humans' && G.cur === i;
      return `<li class="${cur ? 'cur' : ''} ${P.alive ? '' : 'dead'}"><span class="swatch" style="background:${P.color}"></span><span class="bn">${esc(pLabel(i))}${i === ME ? ' · você' : ''}</span><b class="num">${s}</b><small>${myCities(i).length} cid.${tags.length ? ' · ' + tags.join(' · ') : ''}</small></li>`;
    })
    .join('');
}
function renderPanel() {
  const el = $('#panel');
  const my = canAct();
  if (NET && ME < 0 && !G.over) {
    const free = G.players
      .map((P, i) => i)
      .filter(i => G.players[i].alive && !G.players[i].ai && !seatOnline(G.players[i]));
    el.innerHTML = `<div class="info"><h3>Você está assistindo</h3><p>${free.length ? 'Estas vagas estão sem jogador. Assuma uma para entrar na partida.' : 'Todas as vagas estão ocupadas. Você pode acompanhar o mapa.'}</p></div>${free.length ? `<div class="acts">${free.map(i => `<button class="act" data-claim="${i}">Assumir ${esc(pLabel(i))}</button>`).join('')}</div>` : ''}`;
    return;
  }
  if (!SEL) {
    el.innerHTML = `<div class="info"><h3>${G.over ? 'Fim de jogo' : esc(whoText())}</h3><p>${my ? 'Toque numa unidade para mover ou atacar. Toque numa casa do seu território para colher e construir. Toque numa cidade sua para treinar unidades. Enter encerra o turno.' : 'Acompanhe as jogadas no mapa. Você pode explorar o mapa e ver detalhes enquanto espera.'}</p></div>`;
    return;
  }
  const x = SEL.x,
    y = SEL.y,
    t = T(x, y);
  const mask = viewMask();
  const known = !mask || mask[idx(x, y)];
  if (SEL.u) {
    const u = SEL.u;
    if (!alive(u)) {
      SEL = null;
      return renderPanel();
    }
    const S = st(u),
      P = G.players[u.owner],
      U = UNITS[u.type];
    const name = u.boat ? S.n + ' (' + U.n + ')' : U.n;
    let h = `<div class="info"><h3><span class="swatch" style="background:${P.color}"></span>${esc(name)}${u.vet ? ' ★' : ''}</h3><p>${esc(pLabel(u.owner))}${u.owner === ME ? (u.home != null ? ' · base em ' + esc(G.cities[u.home].name) : ' · sem cidade') : ''}${ME >= 0 && u.owner !== ME && !atWar(ME, u.owner) ? ' · em paz' : ''}</p>
      <div class="bar"><i style="width:${(u.hp / u.maxhp) * 100}%"></i></div><p class="num">Vida ${u.hp}/${u.maxhp} · ${u.kills} abate(s)</p>
      <div class="stats"><span class="stat">Ataque ${S.a}</span><span class="stat">Defesa ${S.d}</span><span class="stat">Movimento ${S.m}</span><span class="stat">Alcance ${S.r}</span>${S.sk.map(s => `<span class="stat">${SKN[s]}</span>`).join('')}</div></div>`;
    if (u.owner === ME && my) {
      let a = '';
      if (canCapture(u))
        a += `<button class="act" data-a="capture">${cityAt(u.x, u.y).owner < 0 ? 'Capturar aldeia' : 'Capturar cidade'}</button>`;
      if (!u.moved && !u.attacked && u.hp < u.maxhp)
        a += `<button class="act" data-a="recover">Recuperar (+${recoverAmt(u)} vida)</button>`;
      if (healTargets(u).length) a += `<button class="act" data-a="heal">Curar vizinhos (+4)</button>`;
      a += `<button class="act" data-a="disband">Dispensar${has(ME, 'free_spirit') ? ' (+' + Math.floor(U.cost / 2) + '★)' : ''}</button>`;
      const s2 =
        u.moved && u.attacked
          ? 'Já agiu neste turno.'
          : u.moved
            ? 'Já se moveu.'
            : u.attacked
              ? 'Já atacou.'
              : 'Pronto para agir.';
      const hint = UNITS[u.type].sk.includes('infiltrate') ? ' Entre numa cidade inimiga vazia para infiltrar.' : '';
      h += `<div class="acts"><p style="flex-basis:100%">${s2}${hint}${SEL.targets && SEL.targets.length ? ' Toque num alvo com anel vermelho para ' + (u.type === 'sage' ? 'converter.' : 'atacar.') : ''}</p>${a}</div>`;
    }
    el.innerHTML = h;
    return;
  }
  if (!known) {
    el.innerHTML = '<div class="info"><h3>Névoa</h3><p>Área inexplorada. Mova unidades para revelá-la.</p></div>';
    return;
  }
  const c = t.city != null ? G.cities[t.city] : null;
  let h = '<div class="info">';
  if (c) {
    const own = c.owner >= 0 ? G.players[c.owner] : null;
    if (!own)
      h += `<h3>Aldeia</h3><p>Leve uma unidade até aqui e capture no turno seguinte para fundar uma cidade.</p>`;
    else
      h += `<h3><span class="swatch" style="background:${own.color}"></span>${esc(c.name)}${c.capital ? ' (capital)' : ''}</h3><p>${esc(pLabel(c.owner))} · nível ${c.level}${c.conn ? ' · ligada à capital' : ''}</p>
      <p>População ${c.pop}/${c.level + 1}<span class="pips">${Array.from({ length: c.level + 1 }, (_, i) => `<i class="${i < c.pop ? 'on' : ''}"></i>`).join('')}</span></p>
      <p>Rende ${c.level + (c.capital ? 1 : 0) + c.workshop + c.parks} ★ por turno · unidades ${support(c)}/${c.level + 1}${c.walls ? ' · muralha' : ''}${c.workshop ? ' · oficina' : ''}${c.parks ? ' · ' + c.parks + ' parque(s)' : ''}</p>`;
  } else {
    h += `<h3>${TER[t.t]}</h3>`;
    const bits = [];
    if (t.res) bits.push(RES[t.res]);
    if (t.imp)
      bits.push(
        t.imp === 'temple'
          ? 'Templo nível ' + templeLevel(t)
          : t.imp === 'market'
            ? 'Mercado (+' + marketAt(ownerOfTile(t), x, y) + '★/turno)'
            : t.imp === 'monument'
              ? TASKS[t.mon].m
              : IMP[t.imp]
      );
    if (t.road) bits.push('Estrada');
    if (t.ruin) bits.push('Ruínas: explore com uma unidade');
    const o = ownerOfTile(t);
    bits.push(
      o < 0
        ? 'Sem dono'
        : 'Território de ' + G.players[o].name + (t.terr != null ? ' (' + G.cities[t.terr].name + ')' : '')
    );
    h += `<p>${esc(bits.join(' · '))}</p>`;
    if (ME >= 0 && t.t === 'mountain' && !has(ME, 'climbing')) h += '<p>Precisa de Escalada para entrar.</p>';
    if (ME >= 0 && t.t === 'ocean' && !has(ME, 'navigation')) h += '<p>Precisa de Navegação para entrar.</p>';
    if (t.t === 'water' && t.imp !== 'port') h += '<p>Unidades só embarcam a partir de um porto seu.</p>';
  }
  h += '</div>';
  if (my) {
    let a = '';
    const P = G.players[ME];
    if (c && c.owner === ME) {
      for (const k of trainable(ME)) {
        const U = UNITS[k];
        const b = trainBlock(ME, c, k);
        a += `<button class="act" data-a="train" data-v="${k}" ${b ? 'disabled' : ''} title="${esc(b || 'Treinar ' + U.n)}">${U.n}${U.civ ? ' ✦' : ''} <span class="c">${U.cost}★</span></button>`;
      }
    } else
      for (const o of tileActions(ME, x, y)) {
        const dis = o.locked || P.stars < o.a.cost;
        a += `<button class="act" data-a="tile" data-v="${o.a.id}" ${dis ? 'disabled' : ''}>${esc(o.a.n)} <span class="c">${o.a.cost}★</span>${o.pop ? ' +' + o.pop + ' pop' : ''}${o.inc ? ' +' + o.inc + '★/turno' : ''}${o.locked ? ' · ' + esc(TECHS[o.a.tech].n) : ''}</button>`;
      }
    if (a) h += `<div class="acts">${a}</div>`;
  }
  el.innerHTML = h;
}
$('#panel').addEventListener('click', e => {
  const cl = e.target.closest('[data-claim]');
  if (cl && NET) {
    NET.send({ t: 'claim', seat: +cl.dataset.claim, name: NET.name });
    return;
  }
  const b = e.target.closest('button[data-a]');
  if (!b || !canAct()) return;
  const a = b.dataset.a,
    v = b.dataset.v;
  if (a === 'train') {
    act({ k: 'train', c: cityAt(SEL.x, SEL.y).id, type: v });
    return;
  }
  if (a === 'tile') {
    act({ k: 'tile', x: SEL.x, y: SEL.y, id: v });
    return;
  }
  const u = SEL.u;
  if (!u) return;
  act({ k: a, u: u.id });
  if (a === 'disband') SEL = null;
});
function renderTree() {
  if (ME < 0) return;
  const p = ME,
    P = G.players[p];
  $('#techInfo').innerHTML =
    `Você tem <b class="num" style="color:var(--gold)">★ ${P.stars}</b>. Custo: nível × número de cidades + 4${has(p, 'philosophy') ? ', com 33% de desconto da Filosofia' : ''}.`;
  const node = k => {
    const T2 = TECHS[k],
      done = has(p, k),
      av = !T2.p || has(p, T2.p),
      cost = techCost(p, k);
    const dis = done || !av || P.stars < cost || !canAct();
    return `<button class="tn ${done ? 'done' : ''}" data-t="${k}" ${dis ? 'disabled' : ''}><b>${T2.n}</b><small>${T2.u}</small><span class="c">${done ? 'Pesquisada' : av ? cost + ' ★' : 'Bloqueada'}</span></button>`;
  };
  const kids = k => Object.keys(TECHS).filter(c => TECHS[c].p === k);
  $('#tree').innerHTML = ROOTS.map(
    r =>
      `<div class="col">${node(r)}<div class="kids">${kids(r)
        .map(c => node(c) + (kids(c).length ? `<div class="kids">${kids(c).map(node).join('')}</div>` : ''))
        .join('')}</div></div>`
  ).join('');
}
$('#tree').addEventListener('click', e => {
  const b = e.target.closest('[data-t]');
  if (!b || !canAct()) return;
  act({ k: 'tech', tech: b.dataset.t });
});
function renderDiplo() {
  if (ME < 0) return;
  const my = canAct();
  $('#diploList').innerHTML = G.players
    .map((P, i) => {
      if (i === ME || !P.alive) return '';
      const war = atWar(ME, i);
      const inc = G.props.find(x => x.from === i && x.to === ME),
        out = G.props.find(x => x.from === ME && x.to === i);
      const embOut = G.emb.includes(embKey(ME, i)),
        embIn = G.emb.includes(embKey(i, ME));
      let btn = '';
      if (inc)
        btn += `<button class="act" data-d="answer" data-to="${i}" data-yes="1" ${my ? '' : 'disabled'}>Aceitar paz</button><button class="act" data-d="answer" data-to="${i}" data-yes="0" ${my ? '' : 'disabled'}>Recusar</button>`;
      else if (war)
        btn += `<button class="act" data-d="peace" data-to="${i}" ${my && !out && !peaceCooldown(ME, i) ? '' : 'disabled'}>${out ? 'Proposta enviada' : peaceCooldown(ME, i) ? 'Paz em espera' : 'Propor paz'}</button>`;
      else btn += `<button class="act" data-d="war" data-to="${i}" ${my ? '' : 'disabled'}>Declarar guerra</button>`;
      if (!embOut)
        btn += `<button class="act" data-d="embassy" data-to="${i}" ${my && canEmbassy(ME, i) ? '' : 'disabled'} title="Requer Diplomacia e conhecer a capital deles">Embaixada <span class="c">5★</span></button>`;
      return `<li><span class="swatch" style="background:${P.color}"></span><div style="flex:1;min-width:0"><b>${esc(pLabel(i))}</b><br><small>${war ? 'Em guerra' : 'Em paz'}${embOut ? ' · sua embaixada lá' : ''}${embIn ? ' · embaixada deles aqui' : ''}${P.ai ? ' · IA' : ''}</small></div><div class="acts" style="flex:0 1 auto;justify-content:flex-end">${btn}</div></li>`;
    })
    .join('');
}
$('#diploList').addEventListener('click', e => {
  const b = e.target.closest('[data-d]');
  if (!b || !canAct()) return;
  const d = b.dataset.d,
    to = +b.dataset.to;
  if (d === 'answer') act({ k: 'answer', from: to, yes: b.dataset.yes === '1' });
  else act({ k: d, to });
});
function renderTasks() {
  if (ME < 0) return;
  const P = G.players[ME];
  $('#taskList').innerHTML = Object.entries(TASKS)
    .map(([k, t]) => {
      const done = P.tasks.includes(k),
        built = done && !P.mons.includes(k);
      return `<li class="${done ? 'done' : ''}"><b>${t.n}</b><small>${t.d}</small><span>${!done ? 'Recompensa: ' + t.m : built ? t.m + ' erguido' : t.m + ' disponível: construa num campo livre'}</span></li>`;
    })
    .join('');
}
function showLevel() {
  if (!G || ME < 0) return;
  const pe = G.pendingLv.find(x => x.p === ME);
  if (!pe || !seatCanAct(ME) || !$('#curtain').hidden) {
    $('#level').hidden = true;
    return;
  }
  const c = G.cities[pe.c];
  const L = Math.min(c.level, 5);
  if (!$('#level').hidden && $('#lvChoices').dataset.c === String(pe.c)) return;
  $('#lvTitle').textContent = c.name + ' chegou ao nível ' + c.level;
  $('#lvSub').textContent = 'Escolha uma recompensa.';
  $('#lvChoices').dataset.c = pe.c;
  $('#lvChoices').innerHTML = REWARDS[L].map(
    (r, i) => `<button class="choice" data-c="${i}"><b>${r[0]}</b><small>${r[1]}</small></button>`
  ).join('');
  $('#level').hidden = false;
}
$('#lvChoices').addEventListener('click', e => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  const c = +$('#lvChoices').dataset.c;
  $('#level').hidden = true;
  $('#lvChoices').dataset.c = '';
  const a = { k: 'reward', c, ch: +b.dataset.c, seat: ME };
  if (NET && !NET.isHost()) NET.send({ t: 'act', a });
  else {
    if (applyAct(a)) pub();
    commit();
  }
});
let overShown = false;
function showOver() {
  overShown = true;
  const rows = ranking().map(i => ({ P: G.players[i], i, s: score(i), c: myCities(i).length }));
  const w = G.winner;
  const won = w === ME,
    wname = w >= 0 ? pLabel(w) : '';
  const why =
    {
      dom: 'eliminou todos os rivais',
      might: 'controla todas as capitais',
      mightTime: 'tinha mais capitais ao fim de ' + G.maxTurns + ' turnos',
      glory: 'atingiu ' + G.target + ' pontos',
      perf: 'fez mais pontos em 30 turnos',
      humans: 'sobreviveu quando os humanos caíram'
    }[G.why] || 'venceu';
  $('#ovTitle').textContent = won ? 'Vitória!' : w >= 0 ? wname + ' venceu' : 'Fim de jogo';
  $('#ovSub').textContent = w >= 0 ? (won ? 'Sua civilização ' : wname + ' ') + why + ', no turno ' + G.turn + '.' : '';
  $('#ovTable').innerHTML =
    '<table><tr><th>Civilização</th><th>Pontos</th><th>Cidades</th><th>Abates</th></tr>' +
    rows
      .map(
        r =>
          `<tr><td><span class="swatch" style="vertical-align:middle;background:${r.P.color}"></span> ${esc(pLabel(r.i))}${r.i === ME ? ' (você)' : ''}${r.P.ai ? ' · IA' : ''}</td><td class="num">${r.s}</td><td class="num">${r.c}</td><td class="num">${r.P.kills}</td></tr>`
      )
      .join('') +
    '</table>';
  $('#bAgain').hidden = !!(NET && !NET.isHost());
  $('#over').hidden = false;
  LS.del('coroas-save');
}
function centerOn(p) {
  const c = G.cities.find(c => c.owner === p && c.capital) || G.cities.find(c => c.owner === p);
  if (!c) return;
  cam.x = ((c.x - c.y) * TW) / 2;
  cam.y = ((c.x + c.y) * TH) / 2;
  dirty = true;
}
let lastTurnKey = '';
function onTurnChanged() {
  if (!G) return;
  if (!NET && !G.over && G.phase !== 'humans') {
    const P = G.players[G.cur];
    if (P && !P.ai && ME !== G.cur) {
      ME = G.cur;
      if (localHumans > 1) {
        SEL = null;
        $('#curTitle').textContent = 'Vez dos ' + P.name + (P.pname ? ' (' + P.pname + ')' : '');
        $('#curSub').textContent = 'Passe o computador. O mapa fica escondido até você começar.';
        $('#curtain').hidden = false;
      }
      centerOn(ME);
    }
  }
  busy = !seatCanAct(ME) || aiRunning;
  const key = G.turn + '_' + (G.phase === 'humans' ? 'h' : G.cur);
  if (seatCanAct(ME) && key !== lastTurnKey && !G.over) {
    lastTurnKey = key;
    turnStartPending = true;
    if (localHumans <= 1 || NET) centerOn(ME);
  }
  reselect();
  refresh();
}
$('#bCurtain').onclick = () => {
  $('#curtain').hidden = true;
  refresh();
};
function endTurnClick() {
  if (!canAct() || G.pendingLv.some(x => x.p === ME)) return;
  SEL = null;
  sumFrom[ME] = G.logId;
  act({ k: 'end' });
  refresh();
}
document.querySelectorAll('[data-close]').forEach(b =>
  b.addEventListener('click', () => {
    $('#' + b.dataset.close).hidden = true;
  })
);
$('#bTech').onclick = () => {
  renderTree();
  $('#techs').hidden = false;
};
$('#bDiplo').onclick = () => {
  renderDiplo();
  $('#diplo').hidden = false;
};
$('#bTasks').onclick = () => {
  renderTasks();
  $('#tasks').hidden = false;
};
$('#bHelp').onclick = $('#bHelp2').onclick = () => {
  $('#help').hidden = false;
};
$('#bGuide').onclick = () => {
  coachOn = true;
  LS.del('coroas-tut');
  renderCoach();
};
$('#bEnd').onclick = endTurnClick;
$('#bSumOk').onclick = () => {
  $('#summary').hidden = true;
};
$('#bAgain').onclick = () => {
  $('#over').hidden = true;
  overShown = false;
  if (NET) {
    NET.send({ t: 'reset' });
  } else {
    G = null;
    LS.del('coroas-save');
    $('#hud').hidden = true;
    $('#panel').hidden = true;
    $('#board').hidden = true;
    $('#start').hidden = false;
    paintLocal();
    dirty = true;
  }
};
