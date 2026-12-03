let coachOn = false;
const COACH = [
  [
    'Toque no seu guerreiro, na capital.',
    () => (SEL && SEL.u && SEL.u.owner === ME) || myUnits(ME).some(u => u.moved) || G.turn > 1
  ],
  ['Toque num ponto branco para mover o guerreiro.', () => myUnits(ME).some(u => u.moved) || G.turn > 1],
  [
    'Toque num recurso do seu território (frutas, animais, peixes) e colha.',
    () => myCities(ME).some(c => c.pop > 0 || c.level > 1)
  ],
  ['Abra Tecnologias e pesquise algo novo.', () => G.players[ME].techs.size > 1],
  ['Encerre o turno (botão amarelo ou Enter).', () => G.turn > 1],
  ['Leve uma unidade até uma aldeia e use Capturar no turno seguinte.', () => myCities(ME).length > 1]
];
function renderCoach() {
  const el = $('#coach');
  if (!coachOn || !G || ME < 0 || NET) {
    el.hidden = true;
    return;
  }
  const st2 = COACH.map(c => c[1]());
  if (st2.every(Boolean)) {
    coachOn = false;
    LS.set('coroas-tut', '1');
    el.hidden = true;
    toast('Guia concluído. Bom jogo!');
    return;
  }
  el.innerHTML =
    '<b>Primeiros passos</b><ol>' +
    COACH.map((c, i) => `<li class="${st2[i] ? 'ok' : ''}">${c[0]}</li>`).join('') +
    '</ol><button class="btn" id="bCoachX">Fechar guia</button>';
  el.hidden = false;
  $('#bCoachX').onclick = () => {
    coachOn = false;
    LS.set('coroas-tut', '1');
    el.hidden = true;
  };
}
