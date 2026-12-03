const CIV = {
  roman: { skin: '#e8b98f', hair: '#4a3020', wall: '#f4eee2', roof: '#c8643b', stone: '#ddd5c6', wood: '#8a5a30' },
  viking: { skin: '#f2d2b4', hair: '#d9973a', wall: '#7a5434', roof: '#7f9c3d', stone: '#8b6a45', wood: '#6b4325' },
  persian: { skin: '#d3a077', hair: '#2a1d18', wall: '#e5c993', roof: '#2fb0c0', stone: '#dcbf8c', wood: '#9a6a3a' },
  chinese: { skin: '#efc89f', hair: '#1f1a1a', wall: '#f5efe3', roof: '#2f5f66', stone: '#a3a8b0', wood: '#b8322d' },
  aztec: { skin: '#b97c4e', hair: '#1c1412', wall: '#e8d8b8', roof: '#c9a45a', stone: '#c9bca2', wood: '#7a5230' }
};
const OUTFIT = {
  roman: {
    warrior: { head: 'galea', weapon: 'gladius', shield: 'scutum' },
    archer: { head: 'cap', weapon: 'bow' },
    rider: { head: 'galea', weapon: 'spear' },
    knight: { head: 'galea', crest: 1, weapon: 'lance' },
    defender: { head: 'galea', weapon: 'spear', shield: 'scutum', big: 1 },
    swords: { head: 'galea', crest: 1, armor: 'lorica', weapon: 'gladius', shield: 'scutum' },
    sage: { head: 'laurel', robe: 1, robeCol: '#f4eee2' },
    giant: { head: 'galea', crest: 1, armor: 'lorica', weapon: 'spear', skin: '#c9974f' }
  },
  viking: {
    warrior: { head: 'norse', beard: 1, weapon: 'axe', shield: 'round' },
    archer: { head: 'hood', beard: 1, weapon: 'bow' },
    rider: { head: 'norse', beard: 1, weapon: 'axe' },
    knight: { head: 'norse', beard: 1, weapon: 'lance' },
    defender: { head: 'norse', beard: 1, weapon: 'spear', shield: 'round', big: 1 },
    swords: { head: 'norse', beard: 1, armor: 'mail', weapon: 'sword', shield: 'round' },
    sage: { head: 'hood', beard: 1, beardCol: '#eeeeee', robe: 1, robeCol: '#5b4a6b' },
    giant: { head: 'none', beard: 1, beardCol: '#ffffff', weapon: 'axe', skin: '#bfdff0', armor: 'mail' }
  },
  persian: {
    warrior: { head: 'tiara', beard: 1, weapon: 'spear', shield: 'spara' },
    archer: { head: 'tiara', beard: 1, weapon: 'bow' },
    rider: { head: 'tiara', beard: 1, weapon: 'bow' },
    knight: { head: 'spike', beard: 1, armor: 'scale', weapon: 'lance' },
    defender: { head: 'tiara', beard: 1, weapon: 'spear', shield: 'spara', big: 1 },
    swords: { head: 'spike', beard: 1, armor: 'scale', weapon: 'sword', shield: 'spara' },
    sage: { head: 'magi', beard: 1, robe: 1, robeCol: '#f4eee2' },
    giant: { head: 'tiara', beard: 1, armor: 'scale', weapon: 'spear' }
  },
  chinese: {
    warrior: { head: 'douli', weapon: 'ji' },
    archer: { head: 'chelm', weapon: 'crossbow' },
    rider: { head: 'chelm', weapon: 'ji' },
    knight: { head: 'chelm', armor: 'lamellar', weapon: 'lance' },
    defender: { head: 'chelm', weapon: 'dao', shield: 'rattan', big: 1 },
    swords: { head: 'chelm', armor: 'lamellar', weapon: 'dao', shield: 'rattan' },
    sage: { head: 'scholar', robe: 1, robeCol: '#3a5a8a', beard: 1, beardCol: '#e8e8e8' },
    giant: { head: 'chelm', armor: 'lamellar', weapon: 'ji', skin: '#c98a5a' }
  },
  aztec: {
    warrior: { head: 'eagle', weapon: 'macuahuitl', shield: 'chimalli' },
    archer: { head: 'band', weapon: 'bow' },
    rider: { head: 'band', weapon: 'spear' },
    knight: { head: 'jaguar', armor: 'cotton', weapon: 'lance' },
    defender: { head: 'jaguar', weapon: 'spear', shield: 'chimalli', big: 1 },
    swords: { head: 'jaguar', armor: 'cotton', weapon: 'macuahuitl', shield: 'chimalli' },
    sage: { head: 'eagle', robe: 1, robeCol: '#f0e6d0' },
    giant: { head: 'eagle', weapon: 'macuahuitl', skin: '#9a9488' }
  }
};
const civOf = p => (p < 0 ? null : TRIBES[G.players[p].tribe].civ);
const COMMON = { spy: { head: 'hood', robe: 1, robeCol: '#3a3a48' }, dagger: { head: 'hood', weapon: 'gladius' } };
Object.assign(OUTFIT.viking, { berserker: { head: 'none', beard: 1, armor: 'fur', weapon: 'axe', shield: 'round' } });
Object.assign(OUTFIT.roman, {
  legion: { head: 'galea', crest: 1, armor: 'lorica', weapon: 'gladius', shield: 'scutum', big: 1 }
});
Object.assign(OUTFIT.aztec, { jaguar: { head: 'jaguar', armor: 'cotton', weapon: 'macuahuitl', shield: 'chimalli' } });
Object.assign(OUTFIT.persian, {
  immortal: { head: 'tiara', beard: 1, armor: 'scale', weapon: 'spear', shield: 'spara', big: 1 }
});
Object.assign(OUTFIT.chinese, { crossbow: { head: 'chelm', armor: 'lamellar', weapon: 'crossbow' } });
function outfit(civ, type) {
  const o = OUTFIT[civ];
  return Object.assign({}, o[type] || COMMON[type] || o.warrior);
}
const IP = (cx, cy, a, b, sa, sb, h = 0) => [cx + sa * a - sb * b, cy + (sa * a + sb * b) * 0.5 - h];
function box(cx, cy, a, b, h, top, left, right, base = 0) {
  const c = (sa, sb, hh) => IP(cx, cy, a, b, sa, sb, hh + base);
  poly([c(-1, 1, h), c(1, 1, h), c(1, 1, 0), c(-1, 1, 0)], left);
  poly([c(1, 1, h), c(1, -1, h), c(1, -1, 0), c(1, 1, 0)], right);
  poly([c(-1, -1, h), c(1, -1, h), c(1, 1, h), c(-1, 1, h)], top);
}
function wallBox(cx, cy, a, b, h, col, base = 0) {
  box(cx, cy, a, b, h, shade(col, 0.08), shade(col, -0.06), shade(col, -0.24), base);
}
function gable(cx, cy, a, b, h, r, col, wall, base = 0, ov = 1.5) {
  const a2 = a + ov,
    b2 = b + ov,
    c = (sa, sb) => IP(cx, cy, a2, b2, sa, sb, h + base);
  const rL = IP(cx, cy, a2, 0, -1, 0, h + r + base),
    rR = IP(cx, cy, a2, 0, 1, 0, h + r + base);
  poly([c(-1, -1), c(1, -1), rR, rL], shade(col, -0.12));
  const e = [
    IP(cx, cy, a, b, 1, -1, h + base),
    IP(cx, cy, a, b, 1, 1, h + base),
    IP(cx, cy, a, 0, 1, 0, h + r - 1 + base)
  ];
  poly(e, shade(wall, -0.2));
  poly([c(-1, 1), c(1, 1), rR, rL], shade(col, 0.12));
  ctx.strokeStyle = shade(col, -0.35);
  ctx.lineWidth = 1;
  line(rL[0], rL[1], rR[0], rR[1]);
}
function hip(cx, cy, a, b, h, r, col, base = 0, ov = 1.5, curl = false) {
  const a2 = a + ov,
    b2 = b + ov,
    c = (sa, sb) => IP(cx, cy, a2, b2, sa, sb, h + base);
  const d = Math.max(0, a2 - b2);
  const rL = IP(cx, cy, d, 0, -1, 0, h + r + base),
    rR = IP(cx, cy, d, 0, 1, 0, h + r + base);
  poly([c(-1, -1), c(1, -1), rR, rL], shade(col, -0.1));
  poly([c(-1, -1), c(-1, 1), rL], shade(col, 0.2));
  poly([c(1, -1), c(1, 1), rR], shade(col, -0.3));
  poly([c(-1, 1), c(1, 1), rR, rL], shade(col, 0.08));
  if (curl) {
    ctx.strokeStyle = shade(col, -0.2);
    ctx.lineWidth = 1.4;
    for (const [sa, sb] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ]) {
      const p = c(sa, sb);
      line(p[0], p[1], p[0] + sa * 1.5 - sb * 1.5, p[1] - 3);
    }
  }
}
function dome(x, y, r, col) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.08, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = shade(col, 0.12);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.ellipse(x, y, r, r * 1.08, 0, -Math.PI / 2, 0);
  ctx.closePath();
  ctx.fillStyle = shade(col, -0.22);
  ctx.fill();
  ctx.strokeStyle = '#d6b04c';
  ctx.lineWidth = 1.2;
  line(x, y - r * 1.08, x, y - r * 1.08 - 4);
  ctx.fillStyle = '#d6b04c';
  ctx.beginPath();
  ctx.arc(x, y - r * 1.08 - 4.5, 1.2, 0, 7);
  ctx.fill();
}
function flag(x, y, h, col) {
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 1.2;
  line(x, y, x, y - h);
  poly(
    [
      [x, y - h],
      [x + 9, y - h + 3],
      [x, y - h + 6]
    ],
    col
  );
}

function civHouse(civ, px, py, lv, col, i) {
  const C = CIV[civ];
  switch (civ) {
    case 'roman': {
      const h = 5 + lv * 0.6;
      wallBox(px, py, 5, 4, h, C.wall);
      hip(px, py, 5, 4, h, 4, C.roof);
      break;
    }
    case 'viking': {
      const h = 3.5 + lv * 0.4;
      wallBox(px, py, 7, 3.5, h, C.wall);
      gable(px, py, 7, 3.5, h, 7, i % 2 ? '#c9a45a' : C.roof, C.wall);
      ctx.strokeStyle = '#4a2e18';
      ctx.lineWidth = 1.2;
      const t = IP(px, py, 8.5, 0, 1, 0, h + 7);
      line(t[0], t[1], t[0] + 2, t[1] - 3);
      line(t[0], t[1], t[0] - 2, t[1] - 3);
      break;
    }
    case 'persian': {
      const h = 6 + lv * 0.5;
      wallBox(px, py, 5, 5, h, C.wall);
      const t = IP(px, py, 5, 5, -1, 1, h),
        f = IP(px, py, 5, 5, 1, 1, h);
      ctx.strokeStyle = shade(C.wall, -0.15);
      ctx.lineWidth = 1.4;
      line(t[0], t[1] - 1, f[0], f[1] - 1);
      if (i % 2 === 0) dome(px, py - h, 3.6, C.roof);
      else {
        const a = IP(px, py, 5, 5, 0, 1, 2);
        ctx.fillStyle = '#5a4030';
        ctx.beginPath();
        ctx.ellipse(a[0], a[1] - 2, 1.4, 2.6, 0, 0, 7);
        ctx.fill();
      }
      break;
    }
    case 'chinese': {
      const h = 5 + lv * 0.4;
      wallBox(px, py, 5, 4, h, C.wall);
      ctx.strokeStyle = C.wood;
      ctx.lineWidth = 1.3;
      for (const s of [-1, 1]) {
        const b = IP(px, py, 5, 4, s, 1, 0);
        line(b[0], b[1], b[0], b[1] - h);
      }
      hip(px, py, 5, 4, h, 4.5, C.roof, 0, 3, true);
      break;
    }
    case 'aztec': {
      const h = 5 + lv * 0.4;
      wallBox(px, py, 4.5, 4.5, h, C.wall);
      const l = IP(px, py, 4.5, 4.5, -1, 1, h - 1.5),
        f = IP(px, py, 4.5, 4.5, 1, 1, h - 1.5),
        r = IP(px, py, 4.5, 4.5, 1, -1, h - 1.5);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(...l);
      ctx.lineTo(...f);
      ctx.lineTo(...r);
      ctx.stroke();
      if (i % 2) hip(px, py, 4.5, 4.5, h, 6, C.roof, 0, 1.5);
      else box(px, py, 4.8, 4.8, 1, shade(C.stone, 0.1), shade(C.stone, -0.05), shade(C.stone, -0.2), h);
      break;
    }
  }
}
function landmark(civ, px, py, lv, col, cap, sc = 1) {
  const C = CIV[civ],
    L = Math.min(lv, 6);
  switch (civ) {
    case 'roman': {
      box(px, py, 10 * sc, 8 * sc, 2, C.stone, shade(C.stone, -0.08), shade(C.stone, -0.25));
      const h = (8 + L * 1.6) * sc;
      wallBox(px, py, 7 * sc, 5 * sc, h, C.wall, 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      for (let k = -1; k <= 1; k += 0.5) {
        const b = IP(px, py, 8.5 * sc, 6.5 * sc, k, 1, 2);
        line(b[0], b[1], b[0], b[1] - h);
      }
      ctx.strokeStyle = shade(C.wall, -0.3);
      ctx.lineWidth = 0.6;
      for (let k = -1; k <= 1; k += 0.5) {
        const b = IP(px, py, 8.5 * sc, 6.5 * sc, k, 1, 2);
        line(b[0] + 1, b[1], b[0] + 1, b[1] - h);
      }
      gable(px, py, 8 * sc, 6.5 * sc, h + 2, 5 * sc, C.roof, '#ffffff', 0, 0.8);
      if (cap) {
        const t = IP(px, py, 0, 0, 0, 0, h + 7 * sc + 2);
        ctx.fillStyle = '#d6b04c';
        ctx.beginPath();
        ctx.arc(t[0], t[1], 2.4, 0, 7);
        ctx.fill();
        flag(t[0] + 7, t[1] + 6, 12, col);
      }
      break;
    }
    case 'persian': {
      const h = (7 + L * 1.3) * sc;
      wallBox(px, py, 8 * sc, 8 * sc, h, C.wall);
      const a = IP(px, py, 8 * sc, 8 * sc, 0, 1, 0);
      ctx.fillStyle = '#3a6fa8';
      ctx.beginPath();
      ctx.moveTo(a[0] - 3.5 * sc, a[1] - 0.5);
      ctx.lineTo(a[0] - 3.5 * sc, a[1] - h * 0.55);
      ctx.quadraticCurveTo(a[0], a[1] - h * 0.85, a[0] + 3.5 * sc, a[1] - h * 0.55);
      ctx.lineTo(a[0] + 3.5 * sc, a[1] - 0.5);
      ctx.closePath();
      ctx.fill();
      for (const s of [-1, 1]) {
        const tp = IP(px, py, 8 * sc, 8 * sc, s > 0 ? 1 : -1, s > 0 ? -1 : 1, 0);
        wallBox(tp[0], tp[1] - 1, 1.8 * sc, 1.8 * sc, h + 5 * sc, C.wall);
        dome(tp[0], tp[1] - 1 - h - 5 * sc, 2.2 * sc, C.roof);
      }
      dome(px, py - h, (5.5 + L * 0.5) * sc, C.roof);
      if (cap) flag(px + 10 * sc, py - h + 2, 16, col);
      break;
    }
    case 'viking': {
      const h = (4 + L * 0.7) * sc;
      wallBox(px, py, 11 * sc, 5 * sc, h, C.wall);
      ctx.fillStyle = col;
      for (let k = -0.7; k <= 0.71; k += 0.35) {
        const b = IP(px, py, 11 * sc, 5 * sc, k, 1, h * 0.55);
        ctx.beginPath();
        ctx.arc(b[0], b[1], 1.7 * sc, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#bfc4cc';
        ctx.beginPath();
        ctx.arc(b[0], b[1], 0.6 * sc, 0, 7);
        ctx.fill();
        ctx.fillStyle = col;
      }
      gable(px, py, 11 * sc, 5 * sc, h, (9 + L) * sc, C.roof, C.wall);
      ctx.strokeStyle = '#4a2e18';
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        const t = IP(px, py, 12.5 * sc, 0, s, 0, h + (9 + L) * sc);
        line(t[0], t[1], t[0] + 3 * s, t[1] - 5);
        line(t[0], t[1], t[0] - 1 * s, t[1] - 5);
      }
      if (cap) {
        const t = IP(px, py, 0, 0, 0, 0, h + (9 + L) * sc);
        flag(t[0], t[1], 12, col);
      }
      break;
    }
    case 'chinese': {
      const n = Math.min(L, 5) + 1;
      let base = 0;
      box(px, py, 9 * sc, 9 * sc, 2, C.stone, shade(C.stone, -0.08), shade(C.stone, -0.25));
      base = 2;
      for (let i = 0; i < n; i++) {
        const s = (7 - i * 0.9) * sc,
          h = 4.2 * sc;
        wallBox(px, py, s, s, h, i === 0 ? C.wall : '#b8322d', base);
        hip(px, py, s, s, h, 2.2 * sc, C.roof, base, 2.6 * sc, true);
        base += h + 2 * sc;
      }
      ctx.strokeStyle = '#d6b04c';
      ctx.lineWidth = 1.4;
      line(px, py - base, px, py - base - 6);
      if (cap) flag(px + 9 * sc, py - 6, 16, col);
      break;
    }
    case 'aztec': {
      const n = Math.min(L, 5) + 1;
      let base = 0;
      for (let i = 0; i < n; i++) {
        const s = (10 - i * 1.5) * sc,
          h = 3 * sc;
        wallBox(px, py, s, s, h, C.stone, base);
        base += h;
      }
      const st = IP(px, py, 10 * sc, 10 * sc, 0, 1, 0),
        tp = IP(px, py, (10 - (n - 1) * 1.5) * sc, (10 - (n - 1) * 1.5) * sc, 0, 1, base);
      ctx.strokeStyle = shade(C.stone, 0.18);
      ctx.lineWidth = 3.2 * sc;
      line(st[0], st[1], tp[0], tp[1]);
      ctx.strokeStyle = shade(C.stone, -0.25);
      ctx.lineWidth = 0.6;
      for (let k = 0; k < 6; k++) {
        const q = k / 6;
        line(
          st[0] + (tp[0] - st[0]) * q - 1.6 * sc,
          st[1] + (tp[1] - st[1]) * q,
          st[0] + (tp[0] - st[0]) * q + 1.6 * sc,
          st[1] + (tp[1] - st[1]) * q
        );
      }
      wallBox(px, py, 3 * sc, 3 * sc, 4 * sc, '#f0e6d0', base);
      box(px, py, 3.6 * sc, 3.6 * sc, 1.4 * sc, col, shade(col, -0.05), shade(col, -0.25), base + 4 * sc);
      if (cap) flag(px + 5 * sc, py - base - 5 * sc, 12, col);
      break;
    }
  }
}
function civWalls(civ, c, cx, cy, back) {
  const C = CIV[civ];
  const W = [
    [cx - TW / 2 + 6, cy],
    [cx, cy - TH / 2 + 3],
    [cx + TW / 2 - 6, cy],
    [cx, cy + TH / 2 - 3]
  ];
  const seg = (a, b) => {
    if (civ === 'viking') {
      ctx.strokeStyle = C.wood;
      ctx.lineWidth = 2;
      for (let k = 0; k <= 1.0001; k += 1 / 9) {
        const x = a[0] + (b[0] - a[0]) * k,
          y = a[1] + (b[1] - a[1]) * k;
        line(x, y, x, y - 8);
        poly(
          [
            [x - 1, y - 8],
            [x, y - 10],
            [x + 1, y - 8]
          ],
          C.wood
        );
      }
      return;
    }
    const col = civ === 'persian' ? '#d6b57d' : civ === 'chinese' ? '#8f959e' : civ === 'aztec' ? C.stone : '#d8d0c2',
      h = civ === 'chinese' ? 8 : 6;
    poly([[a[0], a[1] - h], [b[0], b[1] - h], b, a], shade(col, -0.12));
    poly(
      [
        [a[0], a[1] - h],
        [b[0], b[1] - h],
        [b[0], b[1] - h - 1.5],
        [a[0], a[1] - h - 1.5]
      ],
      shade(col, 0.12)
    );
    if (civ !== 'aztec')
      for (let k = 0; k < 1; k += 1 / 6) {
        const x = a[0] + (b[0] - a[0]) * k,
          y = a[1] + (b[1] - a[1]) * k;
        poly(
          [
            [x, y - h - 1.5],
            [x + (b[0] - a[0]) / 12, y + (b[1] - a[1]) / 12 - h - 1.5],
            [x + (b[0] - a[0]) / 12, y + (b[1] - a[1]) / 12 - h - 4],
            [x, y - h - 4]
          ],
          shade(col, 0.05)
        );
      }
  };
  if (back) {
    seg(W[0], W[1]);
    seg(W[1], W[2]);
  } else {
    seg(W[3], W[0]);
    seg(W[2], W[3]);
  }
}
function drawCity(c, cx, cy, back) {
  if (c.owner < 0) {
    if (back) return;
    const spots = [
      [-8, -3],
      [8, -2],
      [0, 6]
    ];
    for (const [dx, dy] of spots) {
      prism(cx + dx, cy + dy, 5, 5, '#e8dcc4', '#d4c6a8', '#b5a584');
      roof(cx + dx, cy + dy, 5, 5, 6, '#c9a45a');
    }
    return;
  }
  const civ = civOf(c.owner),
    col = G.players[c.owner].color;
  if (c.walls) civWalls(civ, c, cx, cy, true);
  if (back) return;
  const lv = c.level;
  const spots = [
    [0, -4],
    [-15, 1],
    [14, 0],
    [-4, 9],
    [-20, 7],
    [19, 7],
    [7, -12],
    [-9, -12]
  ];
  const n = Math.min(lv + 2, 8);
  const list = spots
    .slice(0, n)
    .map((p, i) => [...p, i])
    .sort((a, b) => a[1] - b[1]);
  for (const [dx, dy, i] of list) {
    if (i === 0) landmark(civ, cx + dx, cy + dy, lv, col, c.capital);
    else civHouse(civ, cx + dx, cy + dy, lv, col, i);
  }
  if (c.walls) civWalls(civ, c, cx, cy, false);
}
function drawImp(t, cx, cy, x, y, own) {
  const col = own >= 0 ? G.players[own].color : '#c9a86a';
  const civ = own >= 0 ? civOf(own) : 'roman';
  const C = CIV[civ];
  if (t.imp === 'farm') {
    ctx.save();
    dia(cx, cy, TW - 8, TH - 4);
    ctx.clip();
    if (civ === 'chinese') {
      ctx.fillStyle = '#8fd3c4';
      ctx.fillRect(cx - 40, cy - 20, 80, 40);
      ctx.strokeStyle = '#5aa85a';
      ctx.lineWidth = 2;
      for (let i = -4; i <= 4; i++) line(cx + i * 7 - 20, cy - 12, cx + i * 7 + 20, cy + 12);
      ctx.strokeStyle = '#d9efe9';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) line(cx + i * 14 - 24, cy + 12, cx + i * 14 + 24, cy - 12);
    } else if (civ === 'aztec') {
      ctx.strokeStyle = '#4f9a3a';
      ctx.lineWidth = 3;
      for (let i = -3; i <= 3; i++) line(cx + i * 9 - 20, cy - 12, cx + i * 9 + 20, cy + 12);
      ctx.fillStyle = '#f2c64b';
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) {
          ctx.beginPath();
          ctx.arc(cx + i * 9 + j * 8, cy + j * 4, 1.2, 0, 7);
          ctx.fill();
        }
    } else {
      ctx.strokeStyle = '#e8c25a';
      ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) line(cx + i * 9 - 20, cy - 12, cx + i * 9 + 20, cy + 12);
      ctx.strokeStyle = '#cf9f34';
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) line(cx + i * 9 - 18, cy - 12, cx + i * 9 + 22, cy + 12);
    }
    ctx.restore();
  } else if (t.imp === 'mine') {
    poly(
      [
        [cx - 1, cy + 9],
        [cx + 1, cy - 3],
        [cx + 9, cy - 3],
        [cx + 11, cy + 7]
      ],
      '#6b4a2c'
    );
    poly(
      [
        [cx + 2, cy + 8],
        [cx + 3, cy],
        [cx + 8, cy],
        [cx + 9, cy + 6]
      ],
      '#1e1b1f'
    );
  } else if (t.imp === 'lumber') {
    civHouse(civ, cx + 3, cy + 1, 1, col, 1);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2.4;
    line(cx - 15, cy + 5, cx - 7, cy + 9);
    line(cx - 14, cy + 2, cx - 6, cy + 6);
  } else if (t.imp === 'port') {
    poly(
      [
        [cx - 14, cy + 4],
        [cx + 2, cy - 4],
        [cx + 10, cy],
        [cx - 6, cy + 8]
      ],
      '#b07a3f'
    );
    ctx.strokeStyle = '#7a4f2c';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) line(cx - 14 + i * 4, cy + 4 - i * 2, cx - 6 + i * 4, cy + 8 - i * 2);
    flag(cx + 8, cy, 11, col);
  } else if (t.imp === 'temple') landmark(civ, cx, cy + (isWater(t) ? 5 : 2), 2, col, false, 0.8);
  else if (t.imp === 'monument') {
    box(cx, cy + 3, 8, 8, 3, '#d9d2c4', '#c4bcab', '#a69e8d');
    box(cx, cy + 3, 5, 5, 4, col, shade(col, -0.1), shade(col, -0.3), 3);
    wallBox(cx, cy + 3, 2.6, 2.6, 22, '#f2c84b', 7);
    poly(
      [
        [cx - 2.6, cy - 26],
        [cx, cy - 31],
        [cx + 2.6, cy - 26],
        [cx, cy - 24.7]
      ],
      '#ffe38a'
    );
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(cx, cy - 33, 1.8, 0, 7);
    ctx.fill();
  } else if (t.imp === 'market') {
    civHouse(civ, cx + 6, cy - 2, 1, col, 2);
    for (let i = 0; i < 3; i++) {
      const px = cx - 12 + i * 7,
        py = cy + 4 + i * 2;
      ctx.strokeStyle = '#7a4f2c';
      ctx.lineWidth = 1;
      line(px - 3, py, px - 3, py - 7);
      line(px + 3, py, px + 3, py - 7);
      poly(
        [
          [px - 5, py - 7],
          [px + 5, py - 7],
          [px + 3, py - 11],
          [px - 3, py - 11]
        ],
        i % 2 ? '#f4ecd9' : col
      );
      ctx.fillStyle = ['#e94c3d', '#f2c14e', '#4fb35a'][i];
      ctx.beginPath();
      ctx.arc(px, py - 2, 1.8, 0, 7);
      ctx.fill();
    }
  } else if (t.imp === 'windmill') {
    if (civ === 'persian') {
      wallBox(cx, cy + 2, 4, 4, 16, C.wall);
      box(cx, cy + 2, 4.4, 4.4, 3, C.wall, shade(C.wall, -0.1), '#5a4030', 16);
    } else {
      wallBox(cx, cy + 2, 5, 5, 15, civ === 'viking' ? C.wall : '#f3efe6');
      hip(cx, cy + 2, 5, 5, 15, 6, C.roof);
      ctx.strokeStyle = '#7a5a3a';
      ctx.lineWidth = 2;
      const hx = cx - 3,
        hy = cy - 12;
      line(hx - 10, hy - 8, hx + 10, hy + 8);
      line(hx - 10, hy + 8, hx + 10, hy - 8);
    }
  } else if (t.imp === 'forge') {
    wallBox(cx, cy + 3, 9, 7, 8, civ === 'viking' ? C.wall : '#8d8f99');
    poly(
      [
        [cx - 6, cy - 2],
        [cx - 2, cy],
        [cx - 2, cy + 5],
        [cx - 6, cy + 3]
      ],
      '#ff9a3c'
    );
    wallBox(cx + 5, cy - 1, 2.5, 2.5, 12, '#6b6e7a', 4);
  } else if (t.imp === 'sawmill') {
    civHouse(civ, cx - 2, cy + 3, 2, col, 1);
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 3, 5, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#8b919b';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
function drawRuin(cx, cy) {
  prism(cx - 8, cy + 2, 3, 12, '#d6d0c4', '#bdb6a8', '#9e9789');
  prism(cx + 6, cy - 2, 3, 6, '#d6d0c4', '#bdb6a8', '#9e9789');
  prism(cx + 1, cy + 6, 3, 9, '#d6d0c4', '#bdb6a8', '#9e9789');
  poly(
    [
      [cx - 10, cy - 11],
      [cx + 3, cy - 15],
      [cx + 3, cy - 12],
      [cx - 10, cy - 8]
    ],
    '#c9c2b4'
  );
  poly(
    [
      [cx + 9, cy + 8],
      [cx + 13, cy + 6],
      [cx + 14, cy + 9]
    ],
    '#a9a294'
  );
}
