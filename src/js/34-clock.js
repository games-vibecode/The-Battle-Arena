let offSince = 0,
  watchBusy = false;
setInterval(async () => {
  if (!G || G.over || watchBusy) return;
  updateTimer();
  const r = remaining();
  if (G.timer && canAct() && r <= 0) {
    toast('O tempo acabou. Turno encerrado.');
    endTurnClick();
    return;
  }
  const host = !NET || NET.isHost();
  if (!host || aiRunning) return;
  watchBusy = true;
  try {
    if (G.phase === 'humans') {
      for (const p of humanSeats())
        if (!G.ready.includes(p) && !seatOnline(G.players[p])) {
          aiRunning = true;
          try {
            await playAI(p, true);
          } finally {
            aiRunning = false;
          }
          G.cur = -2;
          G.ready.push(p);
          pub();
        }
      if (allReady() || (G.timer && r < -3)) await advance();
      return;
    }
    if (!NET) return;
    const P = G.players[G.cur];
    if (!P) return;
    if (P.ai) {
      if (Date.now() - lastStateAt > 5000) {
        aiRunning = true;
        try {
          await aiTurn(G.cur);
        } finally {
          aiRunning = false;
        }
        await advance();
      }
      return;
    }
    if (G.cur !== ME && !seatOnline(P)) {
      offSince = offSince || Date.now();
      if (Date.now() - offSince > 12000) {
        offSince = 0;
        aiRunning = true;
        try {
          await playAI(G.cur, true);
        } finally {
          aiRunning = false;
        }
        await advance();
      }
    } else offSince = 0;
    if (G.cur !== ME && G.timer && r < -6) await advance();
  } finally {
    watchBusy = false;
  }
}, 1000);
