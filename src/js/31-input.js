const ptrs = new Map();
let drag = null;
function toWorld(sx, sy) {
  const W = cv.clientWidth,
    H = cv.clientHeight;
  return [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
}
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, 1);
  drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
});
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.sx,
    dy = e.clientY - drag.sy;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (drag.moved) {
    cam.x = drag.cx - dx / cam.z;
    cam.y = drag.cy - dy / cam.z;
    cv.style.cursor = 'grabbing';
    dirty = true;
  }
});
cv.addEventListener('pointerup', e => {
  if (drag && !drag.moved) tap(e.clientX, e.clientY);
  drag = null;
  ptrs.delete(e.pointerId);
  cv.style.cursor = 'grab';
});
cv.addEventListener('pointercancel', () => {
  drag = null;
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const [bx, by] = toWorld(e.offsetX, e.offsetY);
    cam.z = Math.min(3, Math.max(0.5, cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    const [ax, ay] = toWorld(e.offsetX, e.offsetY);
    cam.x += bx - ax;
    cam.y += by - ay;
    dirty = true;
  },
  { passive: false }
);
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') {
    SEL = null;
    refresh();
  }
  if (e.key === 'Enter' && canAct() && $('#techs').hidden && $('#diplo').hidden) endTurnClick();
  const pan = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
  if (pan) {
    cam.x += pan[0] / cam.z;
    cam.y += pan[1] / cam.z;
    dirty = true;
  }
});
const canAct = () => !!G && seatCanAct(ME) && !aiRunning && $('#curtain').hidden && $('#level').hidden;
function act(a) {
  if (!canAct()) return;
  a.seat = ME;
  if (NET && !NET.isHost()) {
    NET.send({ t: 'act', a });
    return;
  }
  const ok = applyAct(a);
  if (ok) {
    if (a.k !== 'end') pub();
    commit();
  }
}
function tap(sx, sy) {
  if (!G) return;
  const [wx, wy] = toWorld(sx, sy);
  const a = wx / (TW / 2),
    b = wy / (TH / 2);
  const x = Math.round((a + b) / 2),
    y = Math.round((b - a) / 2);
  if (!inb(x, y)) return;
  if (canAct() && SEL && SEL.u && SEL.u.owner === ME && alive(SEL.u)) {
    const u = SEL.u;
    const tgt = (SEL.targets || []).find(e => e.x === x && e.y === y);
    if (tgt) {
      act({ k: u.type === 'sage' ? 'convert' : 'attack', u: u.id, e: tgt.id });
      return;
    }
    if (SEL.reach && SEL.reach.has(idx(x, y))) {
      act({ k: 'move', u: u.id, x, y });
      return;
    }
  }
  const mask = viewMask();
  const u = unitAt(x, y);
  const uv = u && (!mask || mask[idx(x, y)]) && viewerSeesUnit(u);
  if (SEL && SEL.x === x && SEL.y === y) {
    if (SEL.u) select({ x, y });
    else if (uv) select({ u });
    else select(null);
  } else select(uv ? { u } : { x, y });
}
function select(s) {
  SEL = s;
  if (SEL && SEL.u) {
    const u = SEL.u;
    SEL.x = u.x;
    SEL.y = u.y;
    const mine = u.owner === ME && canAct();
    SEL.reach = mine ? reachable(u) : null;
    SEL.targets = mine ? (u.type === 'sage' ? convertTargets(u) : attackTargets(u)) : null;
  }
  refresh();
}
function reselect() {
  if (!SEL) return;
  if (SEL.u) {
    const u = byId(SEL.u.id);
    if (u) select({ u });
    else select(null);
  } else select({ x: SEL.x, y: SEL.y });
}
function commit() {
  checkEnd();
  saveLocal();
  reselect();
  refresh();
}
