const PAL = { field: '#a6d867', forest: '#86c95c', mountain: '#b3bd8f', water: '#5fcbef', ocean: '#3597d8' };
const SKIN = '#f2c79e',
  SKIN2 = '#d9a57a';
const _sc = {};
function shade(hex, f) {
  const key = hex + f;
  if (_sc[key]) return _sc[key];
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const m = f < 0 ? 0 : 255,
    k = Math.abs(f);
  r = Math.round(r + (m - r) * k);
  g = Math.round(g + (m - g) * k);
  b = Math.round(b + (m - b) * k);
  return (_sc[key] = `rgb(${r},${g},${b})`);
}
function poly(pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = fill;
  ctx.lineWidth = 0.6;
  ctx.stroke();
}
function line(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function hexa(x, y, r, a, b) {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const t = (Math.PI / 3) * i + Math.PI / 6;
    p.push([x + Math.cos(t) * r, y + Math.sin(t) * r * 0.92]);
  }
  poly([p[1], p[2], p[3], p[4], [x, y]], a);
  poly([p[4], p[5], p[0], p[1], [x, y]], b);
  poly([p[1], p[2], p[3], p[4]], a);
  poly([p[4], p[5], p[0], p[1]], b);
}
function prism(cx, cy, s, h, top, left, right) {
  const L = [cx - s, cy],
    R = [cx + s, cy],
    F = [cx, cy + s / 2],
    B = [cx, cy - s / 2];
  poly([[L[0], L[1] - h], [F[0], F[1] - h], F, L], left);
  poly([[F[0], F[1] - h], [R[0], R[1] - h], R, F], right);
  poly(
    [
      [B[0], B[1] - h],
      [R[0], R[1] - h],
      [F[0], F[1] - h],
      [L[0], L[1] - h]
    ],
    top
  );
}
function roof(cx, cy, s, h, ry, col) {
  const L = [cx - s - 1, cy - h],
    R = [cx + s + 1, cy - h],
    F = [cx, cy + s / 2 - h + 0.5],
    B = [cx, cy - s / 2 - h - 0.5],
    A = [cx, cy - h - ry];
  poly([B, R, A], shade(col, -0.15));
  poly([L, B, A], shade(col, 0.1));
  poly([L, F, A], shade(col, 0.22));
  poly([F, R, A], shade(col, -0.28));
}
function dia(cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}
function facets(cx, cy, x, y, base, amp) {
  const jx = (hash(x, y) - 0.5) * 10,
    jy = (hash(y, x) - 0.5) * 5,
    C = [cx + jx, cy + jy];
  const V = [
    [cx, cy - TH / 2],
    [cx + TW / 2, cy],
    [cx, cy + TH / 2],
    [cx - TW / 2, cy]
  ];
  poly([V[0], V[1], C], shade(base, amp * 0.6));
  poly([V[1], V[2], C], shade(base, -amp * 0.5));
  poly([V[2], V[3], C], base);
  poly([V[3], V[0], C], shade(base, amp));
}
function drawWater(t, cx, cy, x, y) {
  facets(cx, cy + 4, x, y, PAL[t.t], 0.07);
  if (hash(x, y) < 0.4) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 1.2;
    const ox = (hash(y, x) - 0.5) * 22,
      oy = (hash(x + 3, y) - 0.5) * 8;
    line(cx + ox - 5, cy + 4 + oy, cx + ox + 5, cy + 4 + oy);
  }
}
const BIOME = {
  viking: { field: '#d3e4da', forest: '#bcd5c6', mountain: '#c9ced8', side: '#8e9aa5' },
  roman: { field: '#bcd36c', forest: '#a2c661', mountain: '#c4bb92', side: '#b98d5a' },
  aztec: { field: '#88d055', forest: '#62bb48', mountain: '#a9b48a', side: '#9a7046' },
  persian: { field: '#ead08f', forest: '#dcc27c', mountain: '#d3b582', side: '#c79f62' },
  chinese: { field: '#a6d867', forest: '#86c95c', mountain: '#b3bd8f', side: '#b98d5a' }
};
function tileColor(t) {
  const B = t.b != null && TRIBES[t.b] ? BIOME[TRIBES[t.b].civ] : null;
  return B && B[t.t] ? B[t.t] : PAL[t.t];
}
function sideColor(t) {
  const B = t.b != null && TRIBES[t.b] ? BIOME[TRIBES[t.b].civ] : null;
  return t.t === 'mountain' ? '#9c8f74' : B ? B.side : '#b98d5a';
}
function drawLand(t, cx, cy, x, y) {
  const base = tileColor(t),
    s = 11;
  poly(
    [
      [cx - TW / 2, cy],
      [cx, cy + TH / 2],
      [cx, cy + TH / 2 + s],
      [cx - TW / 2, cy + s]
    ],
    shade(sideColor(t), -0.05)
  );
  poly(
    [
      [cx, cy + TH / 2],
      [cx + TW / 2, cy],
      [cx + TW / 2, cy + s],
      [cx, cy + TH / 2 + s]
    ],
    shade(sideColor(t), -0.3)
  );
  poly(
    [
      [cx - TW / 2, cy],
      [cx, cy + TH / 2],
      [cx, cy + TH / 2 + 3],
      [cx - TW / 2, cy + 3]
    ],
    shade(base, -0.12)
  );
  poly(
    [
      [cx, cy + TH / 2],
      [cx + TW / 2, cy],
      [cx + TW / 2, cy + 3],
      [cx, cy + TH / 2 + 3]
    ],
    shade(base, -0.3)
  );
  facets(cx, cy, x, y, base, 0.1);
}
function drawFog(cx, cy, x, y) {
  dia(cx, cy, TW + 1.5, TH + 1.5);
  ctx.fillStyle = '#e9f3f8';
  ctx.fill();
  const h = hash(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - 8 + h * 6, cy - 2, 13, 6, 0, 0, 7);
  ctx.ellipse(cx + 8 - h * 5, cy + 2, 11, 5, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,214,228,.55)';
  ctx.beginPath();
  ctx.ellipse(cx + h * 8 - 4, cy + 5, 10, 3, 0, 0, 7);
  ctx.fill();
}
function pine(px, py, k) {
  ctx.strokeStyle = '#7a4f2c';
  ctx.lineWidth = 2 * k;
  line(px, py, px, py - 4 * k);
  const tiers = [
    [py - 3 * k, 9 * k, 9 * k],
    [py - 9 * k, 7 * k, 9 * k]
  ];
  for (const [by, w, h] of tiers) {
    poly(
      [
        [px, by - h],
        [px - w, by],
        [px, by + 1.5 * k]
      ],
      '#3fa85a'
    );
    poly(
      [
        [px, by - h],
        [px, by + 1.5 * k],
        [px + w, by]
      ],
      '#2a7d45'
    );
  }
}
function palm(px, py, k) {
  ctx.strokeStyle = '#8a6136';
  ctx.lineWidth = 2.2 * k;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.quadraticCurveTo(px + 3 * k, py - 8 * k, px + 1 * k, py - 16 * k);
  ctx.stroke();
  const tx = px + 1 * k,
    ty = py - 16 * k;
  for (const [a, c] of [
    [-2.6, '#3f9a45'],
    [-1.9, '#2f7d3b'],
    [-0.6, '#3f9a45'],
    [-1.2, '#4fb35a'],
    [0.2, '#2f7d3b']
  ]) {
    poly(
      [
        [tx, ty],
        [tx + Math.cos(a) * 10 * k, ty + Math.sin(a) * 6 * k + 4 * k],
        [tx + Math.cos(a) * 6 * k, ty + Math.sin(a) * 4 * k + 1 * k]
      ],
      c
    );
  }
}
function broadleaf(px, py, k) {
  ctx.strokeStyle = '#6b4325';
  ctx.lineWidth = 2.2 * k;
  line(px, py, px, py - 7 * k);
  hexa(px, py - 12 * k, 7 * k, '#2f9a48', '#1f7238');
  hexa(px - 4 * k, py - 9 * k, 4.5 * k, '#3fb058', '#2a8a43');
}
function cypress(px, py, k) {
  ctx.strokeStyle = '#6b4325';
  ctx.lineWidth = 1.6 * k;
  line(px, py, px, py - 3 * k);
  poly(
    [
      [px, py - 22 * k],
      [px - 4 * k, py - 9 * k],
      [px - 3 * k, py - 2 * k],
      [px, py - 1 * k]
    ],
    '#3d7a3a'
  );
  poly(
    [
      [px, py - 22 * k],
      [px, py - 1 * k],
      [px + 3 * k, py - 2 * k],
      [px + 4 * k, py - 9 * k]
    ],
    '#2b5d2c'
  );
}
function snowpine(px, py, k) {
  pine(px, py, k);
  poly(
    [
      [px, py - 18 * k],
      [px - 3 * k, py - 13 * k],
      [px + 3 * k, py - 13 * k]
    ],
    '#ffffff'
  );
}
function drawTrees(cx, cy, x, y, t) {
  const pts = [
    [-12, 0],
    [8, -5],
    [0, 6],
    [14, 4]
  ];
  const n = 2 + (hash(x, y) < 0.6 ? 1 : 0) + (hash(y, x) < 0.3 ? 1 : 0);
  const civ = t && t.b != null && TRIBES[t.b] ? TRIBES[t.b].civ : 'chinese';
  const f = { viking: snowpine, persian: palm, aztec: broadleaf, roman: cypress }[civ] || pine;
  const list = pts.slice(0, n).sort((a, b) => a[1] - b[1]);
  for (const [dx, dy] of list) f(cx + dx, cy + dy, 0.85 + hash(x + dx, y) * 0.3);
}
function drawMountain(cx, cy, x, y) {
  const h = hash(x, y);
  const back = [cx + 11, cy - 10 - h * 4];
  poly([[cx + 2, cy + 3], back, [cx + 24, cy + 2]], '#8a8f9c');
  poly([back, [cx + 24, cy + 2], [cx + 15, cy + 5]], '#6b7080');
  const A = [cx - 3, cy - 27 - h * 4],
    L = [cx - 23, cy + 5],
    R = [cx + 19, cy + 6],
    F = [cx + 1, cy + 12];
  poly([L, A, F], '#a3a7b3');
  poly([F, A, R], '#7a7f8f');
  poly([A, [cx - 9, cy - 15], [cx - 5, cy - 17], [cx - 2, cy - 14]], '#ffffff');
  poly([A, [cx - 2, cy - 14], [cx + 2, cy - 17], [cx + 6, cy - 15]], '#dfe6ee');
}
function drawRes(t, cx, cy, x, y) {
  if (t.res === 'fruit') {
    hexa(cx - 3, cy - 5, 7, '#4fb35a', '#358a45');
    ctx.fillStyle = '#e5484d';
    for (const [a, b] of [
      [-6, -8],
      [-1, -4],
      [-5, -2],
      [1, -9]
    ]) {
      ctx.beginPath();
      ctx.arc(cx + a, cy + b, 1.7, 0, 7);
      ctx.fill();
    }
  } else if (t.res === 'crop') {
    ctx.strokeStyle = '#c8962e';
    ctx.lineWidth = 1.3;
    for (let i = -2; i <= 2; i++) {
      const px = cx + i * 4,
        py = cy + Math.abs(i);
      line(px, py, px + 1, py - 11);
      poly(
        [
          [px + 1, py - 11],
          [px - 1, py - 15],
          [px + 1, py - 18],
          [px + 3, py - 15]
        ],
        '#f0c24b'
      );
    }
  } else if (t.res === 'animal') {
    const px = cx - 2,
      py = cy + 2;
    ctx.strokeStyle = '#6b4325';
    ctx.lineWidth = 1.4;
    line(px - 5, py, px - 5, py - 6);
    line(px + 4, py, px + 4, py - 6);
    poly(
      [
        [px - 7, py - 6],
        [px - 6, py - 11],
        [px + 5, py - 11],
        [px + 6, py - 6]
      ],
      '#b0733f'
    );
    poly(
      [
        [px + 4, py - 11],
        [px + 7, py - 18],
        [px + 10, py - 17],
        [px + 8, py - 11]
      ],
      '#9a6034'
    );
    ctx.strokeStyle = '#5a3a20';
    line(px + 8, py - 18, px + 6, py - 22);
    line(px + 8, py - 18, px + 11, py - 21);
  } else if (t.res === 'fish') {
    const px = cx,
      py = cy + 3;
    poly(
      [
        [px - 8, py],
        [px - 1, py - 4],
        [px + 5, py],
        [px - 1, py + 4]
      ],
      '#f6a54a'
    );
    poly(
      [
        [px + 4, py],
        [px + 9, py - 4],
        [px + 9, py + 4]
      ],
      '#e3862b'
    );
    ctx.fillStyle = '#1d2b3a';
    ctx.beginPath();
    ctx.arc(px - 4, py - 1, 0.9, 0, 7);
    ctx.fill();
  } else if (t.res === 'whale') {
    const px = cx,
      py = cy + 5;
    ctx.fillStyle = '#2b4f73';
    ctx.beginPath();
    ctx.ellipse(px - 2, py, 11, 4, 0, Math.PI, 0);
    ctx.fill();
    poly(
      [
        [px + 8, py - 1],
        [px + 14, py - 7],
        [px + 12, py - 1],
        [px + 16, py - 4],
        [px + 12, py + 1]
      ],
      '#2b4f73'
    );
    ctx.strokeStyle = '#e8f7ff';
    ctx.lineWidth = 1.3;
    line(px - 6, py - 4, px - 8, py - 10);
    line(px - 6, py - 4, px - 4, py - 10);
  } else if (t.res === 'ore') {
    const px = cx + 10,
      py = cy + 4;
    poly(
      [
        [px - 6, py],
        [px - 4, py - 11],
        [px - 2, py]
      ],
      '#7fe3f0'
    );
    poly(
      [
        [px - 2, py],
        [px + 1, py - 15],
        [px + 4, py]
      ],
      '#4cc0d6'
    );
    poly(
      [
        [px + 3, py],
        [px + 5, py - 8],
        [px + 7, py]
      ],
      '#a98cf5'
    );
  }
}
