// Ações podem chegar da rede com qualquer conteúdo: tipos e faixas são conferidos antes de tudo.
function validAct(a) {
  if (!a || typeof a !== 'object' || typeof a.k !== 'string') return false;
  const int = v => Number.isInteger(v);
  const seat = v => int(v) && v >= 0 && v < G.players.length;
  if (!seat(a.seat)) return false;
  if (('x' in a || 'y' in a) && !(int(a.x) && int(a.y) && inb(a.x, a.y))) return false;
  for (const f of ['u', 'e', 'c']) if (f in a && !int(a[f])) return false;
  for (const f of ['to', 'from']) if (f in a && !(seat(a[f]) && a[f] !== a.seat)) return false;
  for (const f of ['type', 'id', 'tech']) if (f in a && typeof a[f] !== 'string') return false;
  if ('ch' in a && a.ch !== 0 && a.ch !== 1) return false;
  return true;
}
function applyAct(a) {
  if (!G || !validAct(a)) return false;
  const s = a.seat;
  if (!seatCanAct(s)) return false;
  const own = id => {
    const u = byId(id);
    return u && u.owner === s ? u : null;
  };
  switch (a.k) {
    case 'move': {
      const u = own(a.u);
      if (!u || !reachable(u).has(idx(a.x, a.y))) return false;
      moveUnit(u, a.x, a.y);
      break;
    }
    case 'attack': {
      const u = own(a.u),
        e = byId(a.e);
      if (!u || !e || !attackTargets(u).includes(e)) return false;
      doAttack(u, e);
      break;
    }
    case 'convert': {
      const u = own(a.u),
        e = byId(a.e);
      if (!u || !e || !convertTargets(u).includes(e)) return false;
      convert(u, e);
      break;
    }
    case 'capture': {
      const u = own(a.u);
      if (!u || !canCapture(u)) return false;
      capture(u);
      break;
    }
    case 'recover': {
      const u = own(a.u);
      if (!u || u.moved || u.attacked || u.hp >= u.maxhp) return false;
      recover(u);
      break;
    }
    case 'heal': {
      const u = own(a.u);
      if (!u || !healTargets(u).length) return false;
      healAround(u);
      break;
    }
    case 'disband': {
      const u = own(a.u);
      if (!u) return false;
      disband(u);
      break;
    }
    case 'train': {
      const c = G.cities[a.c];
      if (!c || !train(s, c, a.type)) return false;
      break;
    }
    case 'tile': {
      if (!doAction(s, a.x, a.y, findAction(s, a.id))) return false;
      break;
    }
    case 'tech': {
      if (!research(s, a.tech)) return false;
      break;
    }
    case 'reward': {
      const pe = G.pendingLv.find(x => x.c === a.c && x.p === s);
      if (!pe) return false;
      G.pendingLv = G.pendingLv.filter(x => x !== pe);
      applyReward(G.cities[a.c], a.ch);
      break;
    }
    case 'peace': {
      if (!proposePeace(s, a.to)) return false;
      break;
    }
    case 'answer': {
      if (!answerPeace(s, a.from, a.yes)) return false;
      break;
    }
    case 'war': {
      if (!declareWar(s, a.to)) return false;
      break;
    }
    case 'embassy': {
      if (!buildEmbassy(s, a.to)) return false;
      break;
    }
    case 'end': {
      if (G.pendingLv.some(x => x.p === s)) return false;
      if (G.phase === 'humans') {
        if (!G.ready.includes(s)) G.ready.push(s);
        if (allReady()) setTimeout(() => advance(), 0);
        break;
      }
      if (G.cur !== s) return false;
      setTimeout(() => advance(), 0);
      return true;
    }
    default:
      return false;
  }
  checkEnd();
  return true;
}
