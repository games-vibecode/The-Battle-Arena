const cv = $('#cv'),
  ctx = cv.getContext('2d');
let dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.clientWidth * dpr;
  cv.height = cv.clientHeight * dpr;
  dirty = true;
}
addEventListener('resize', resize);
const wpos = (x, y) => [((x - y) * TW) / 2, ((x + y) * TH) / 2];
const fxAnims = [];
function unitPos(u, now) {
  let px = u.x,
    py = u.y;
  const a = anims.find(a => a.id === u.id);
  if (a) {
    const k = Math.min(1, (now - a.t0) / a.d);
    const e = k * (2 - k);
    px = a.fx + (a.tx - a.fx) * e;
    py = a.fy + (a.ty - a.fy) * e;
  }
  let ox = 0,
    oy = 0;
  for (const f of fxAnims) {
    if (f.id !== u.id) continue;
    const k = (now - f.t0) / f.d;
    if (k < 0 || k > 1) continue;
    if (f.k === 'atk') {
      const s = Math.sin(Math.PI * k) * 0.38;
      const [ax, ay] = wpos(f.dx, f.dy);
      ox += ax * s;
      oy += ay * s;
    } else {
      ox += Math.sin(k * 45) * 3.2 * (1 - k);
    }
  }
  return [px, py, ox, oy];
}
function viewMask() {
  if (!G || G.over || ME < 0) return null;
  const P = G.players[ME];
  if (!P || !P.alive) return null;
  return P.explored;
}
const viewerSeesUnit = u => ME < 0 || G.over || !G.players[ME].alive || seesUnit(ME, u);
function draw(now) {
  const W = cv.clientWidth,
    H = cv.clientHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H));
  g.addColorStop(0, '#7fd3f2');
  g.addColorStop(1, '#3f9fd6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (!G) return;
  for (let i = anims.length - 1; i >= 0; i--) if (now - anims[i].t0 > anims[i].d) anims.splice(i, 1);
  for (let i = fxAnims.length - 1; i >= 0; i--) if (now - fxAnims[i].t0 > fxAnims[i].d) fxAnims.splice(i, 1);
  for (let i = ghosts.length - 1; i >= 0; i--) if (now - ghosts[i].t0 > ghosts[i].d) ghosts.splice(i, 1);
  const z = cam.z;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
  const mask = viewMask(),
    vis = k => !mask || mask[k];
  const vx0 = cam.x - W / 2 / z - TW,
    vx1 = cam.x + W / 2 / z + TW,
    vy0 = cam.y - H / 2 / z - TH * 2,
    vy1 = cam.y + H / 2 / z + TH * 4;
  const order = [];
  for (let s = 0; s < G.w + G.h - 1; s++)
    for (let x = 0; x < G.w; x++) {
      const y = s - x;
      if (y < 0 || y >= G.h) continue;
      const [cx, cy] = wpos(x, y);
      if (cx < vx0 || cx > vx1 || cy < vy0 || cy > vy1) continue;
      order.push([x, y, cx, cy, idx(x, y)]);
    }
  for (const [x, y, cx, cy, k] of order) {
    const t = G.tiles[k];
    if (vis(k) && isWater(t)) drawWater(t, cx, cy, x, y);
  }
  for (const [x, y, cx, cy, k] of order) {
    const t = G.tiles[k];
    if (!vis(k)) drawFog(cx, cy, x, y);
    else if (!isWater(t)) drawLand(t, cx, cy, x, y);
  }
  for (const [x, y, cx, cy, k] of order) {
    const t = G.tiles[k];
    if (!vis(k) || t.terr == null) continue;
    const o = G.cities[t.terr].owner;
    if (o < 0) continue;
    const col = G.players[o].color;
    const oy = isWater(t) ? 4 : 0;
    dia(cx, cy + oy, TW, TH);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = col;
    ctx.fill();
    ctx.globalAlpha = 1;
    const V = [
      [cx, cy - TH / 2 + oy],
      [cx + TW / 2, cy + oy],
      [cx, cy + TH / 2 + oy],
      [cx - TW / 2, cy + oy]
    ];
    ctx.strokeStyle = shade(col, -0.1);
    ctx.lineWidth = 3;
    for (const [dx, dy, a, b] of [
      [1, 0, 1, 2],
      [0, 1, 2, 3],
      [-1, 0, 3, 0],
      [0, -1, 0, 1]
    ]) {
      const nx = x + dx,
        ny = y + dy;
      const same = inb(nx, ny) && T(nx, ny).terr != null && G.cities[T(nx, ny).terr].owner === o;
      if (same) continue;
      ctx.beginPath();
      ctx.moveTo(V[a][0], V[a][1]);
      ctx.lineTo(V[b][0], V[b][1]);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'round';
  for (const pass of [0, 1])
    for (const [x, y, cx, cy, k] of order) {
      const t = G.tiles[k];
      if (!vis(k) || !t.road) continue;
      ctx.strokeStyle = pass ? '#e0c08a' : '#9a7448';
      ctx.lineWidth = pass ? 3 : 5.5;
      let any = false;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx,
          ny = y + dy;
        if (!inb(nx, ny)) continue;
        const n = T(nx, ny);
        if (!(n.road || n.city != null)) continue;
        any = true;
        const [px, py] = wpos(nx, ny);
        line(cx, cy, (cx + px) / 2, (cy + py) / 2);
      }
      if (!any) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, pass ? 5 : 6.5, pass ? 2.5 : 3.3, 0, 0, 7);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
      }
    }
  if (SEL) {
    const [cx, cy] = wpos(SEL.x, SEL.y);
    dia(cx, cy, TW - 4, TH - 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (SEL.reach)
      for (const [k] of SEL.reach) {
        const [px, py] = wpos(k % G.w, (k / G.w) | 0);
        const oy = isWater(G.tiles[k]) ? 4 : 0;
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        ctx.strokeStyle = 'rgba(20,50,80,.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(px, py + oy, 5.5, 3, 0, 0, 7);
        ctx.fill();
        ctx.stroke();
      }
  }
  const byTile = new Map();
  const put = (k, v) => {
    if (!byTile.has(k)) byTile.set(k, []);
    byTile.get(k).push(v);
  };
  for (const u of G.units) {
    if (!vis(idx(u.x, u.y)) || !viewerSeesUnit(u)) continue;
    const [ux, uy, ox, oy] = unitPos(u, now);
    put(idx(Math.round(ux), Math.round(uy)), {
      u,
      ux,
      uy,
      ox,
      oy,
      a: u.owner === ME && !u.boat && UNITS[u.type].sk.includes('hide') ? 0.6 : 1
    });
  }
  for (const gh of ghosts) {
    if (!vis(idx(gh.x, gh.y))) continue;
    put(idx(gh.x, gh.y), {
      u: gh,
      ux: gh.x,
      uy: gh.y,
      ox: 0,
      oy: -((now - gh.t0) / gh.d) * 10,
      a: Math.max(0, 1 - (now - gh.t0) / gh.d)
    });
  }
  for (const [x, y, cx, cy, k] of order) {
    if (!vis(k)) continue;
    const t = G.tiles[k];
    const c = t.city != null ? G.cities[t.city] : null;
    if (c) drawCity(c, cx, cy, true);
    if (t.t === 'forest') drawTrees(cx, cy, x, y, t);
    if (t.t === 'mountain') drawMountain(cx, cy, x, y);
    if (t.imp) drawImp(t, cx, cy, x, y, ownerOfTile(t));
    if (t.res) drawRes(t, cx, cy, x, y);
    if (t.ruin) drawRuin(cx, cy);
    if (c) drawCity(c, cx, cy, false);
    const us = byTile.get(k);
    if (us)
      for (const d of us) {
        const [px, py] = wpos(d.ux, d.uy);
        drawUnit(d.u, px + d.ox, py + d.oy + (d.u.boat ? 4 : 0), d.a);
      }
  }
  if (SEL && SEL.targets)
    for (const e of SEL.targets) {
      const [cx, cy] = wpos(e.x, e.y);
      ctx.strokeStyle = '#ff4a4a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 16, 8, 0, 0, 7);
      ctx.stroke();
      if (SEL.u && SEL.u.type !== 'sage') {
        const r = calc(SEL.u, e);
        ctx.fillStyle = '#ff4a4a';
        ctx.beginPath();
        ctx.roundRect(cx - 18, cy + 6, 36, 14, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 9px "Atkinson Hyperlegible",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.kill ? 'mata' : '-' + r.dmg + (r.ret ? ' / ' + r.ret : ''), cx, cy + 13.5);
      }
    }
  ctx.textBaseline = 'middle';
  for (const c of G.cities) {
    if (!vis(idx(c.x, c.y)) || c.owner < 0) continue;
    const [cx, cy] = wpos(c.x, c.y);
    const col = G.players[c.owner].color;
    ctx.font = '700 9px "Atkinson Hyperlegible",sans-serif';
    const label = c.name + ' ' + c.level;
    const tw = ctx.measureText(label).width;
    const need = c.level + 1;
    const pw = need * 6;
    const w = Math.max(tw, pw) + 12;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy + TH / 2 + 4, w, 22, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.strokeText(label, cx, cy + TH / 2 + 11);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, cx, cy + TH / 2 + 11);
    for (let i = 0; i < need; i++) {
      ctx.beginPath();
      ctx.arc(cx - pw / 2 + 3 + i * 6, cy + TH / 2 + 20, 2.2, 0, 7);
      ctx.fillStyle = i < c.pop ? '#fff' : 'rgba(0,0,0,.25)';
      ctx.fill();
    }
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    const k = (now - f.t0) / 1000;
    if (k > 1) {
      floats.splice(i, 1);
      continue;
    }
    if (!vis(idx(f.x, f.y))) continue;
    const [cx, cy] = wpos(f.x, f.y);
    ctx.globalAlpha = 1 - k;
    ctx.font = '800 13px "Bricolage Grotesque",sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0c1a31';
    ctx.strokeText(f.text, cx, cy - 36 - k * 18);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, cy - 36 - k * 18);
    ctx.globalAlpha = 1;
  }
}
function loop(now) {
  if (dirty || anims.length || floats.length || fxAnims.length || ghosts.length) {
    draw(now);
    dirty = false;
  }
  requestAnimationFrame(loop);
}
