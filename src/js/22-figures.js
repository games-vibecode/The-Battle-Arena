function figure(x, y, k, col, civ, o) {
  const C = CIV[civ];
  const skin = o.skin || C.skin,
    skin2 = shade(skin, -0.16);
  const tc = o.robeCol || col;
  const lt = shade(tc, 0.16),
    dk = shade(tc, -0.28);
  ctx.lineCap = 'round';
  if (!o.seated) {
    ctx.strokeStyle = '#3a3340';
    ctx.lineWidth = 2.2 * k;
    line(x - 2.2 * k, y, x - 2 * k, y - 6 * k);
    line(x + 2.2 * k, y, x + 2 * k, y - 6 * k);
  }
  const ty = o.seated ? y : y - 6 * k,
    top = ty - (o.robe ? 13 : 10) * k,
    by = o.robe ? y - 1 * k : ty;
  const hy = top - 4.2 * k;
  if (o.head === 'eagle') {
    const cs = ['#1fb38a', '#e94c3d', '#f2c14e', '#1f8fd6', '#1fb38a'];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.38;
      ctx.strokeStyle = cs[i];
      ctx.lineWidth = 2.4 * k;
      line(x, hy, x + Math.cos(a) * 11 * k, hy + Math.sin(a) * 11 * k);
    }
  }
  poly(
    [
      [x - 5 * k, by],
      [x - 4 * k, top],
      [x, top - 1 * k],
      [x, by]
    ],
    lt
  );
  poly(
    [
      [x, by],
      [x, top - 1 * k],
      [x + 4 * k, top],
      [x + 5 * k, by]
    ],
    dk
  );
  if (o.robe && o.robeCol) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6 * k;
    line(x - 3 * k, top + 1 * k, x + 2 * k, by);
  }
  const A = o.armor;
  if (A) {
    const cols = {
      lorica: ['#c9ced6', '#8f97a3'],
      mail: ['#a7aeb8', '#7d8590'],
      scale: ['#e0bd5a', '#b8923a'],
      lamellar: ['#3b3f4a', '#8f99a6'],
      cotton: ['#f3ede0', '#d6cbb4'],
      fur: ['#8a6a4a', '#6b5038']
    }[A];
    poly(
      [
        [x - 4.4 * k, ty - 4 * k],
        [x - 4 * k, top + 0.5 * k],
        [x + 4 * k, top + 0.5 * k],
        [x + 4.4 * k, ty - 4 * k]
      ],
      cols[0]
    );
    ctx.strokeStyle = cols[1];
    ctx.lineWidth = 0.9 * k;
    for (let i = 1; i < 4; i++) line(x - 4.2 * k, top + i * 1.9 * k, x + 4.2 * k, top + i * 1.9 * k);
    if (A === 'lamellar') {
      ctx.strokeStyle = '#b8322d';
      line(x, top + 0.5 * k, x, ty - 4 * k);
    }
  }
  poly(
    [
      [x - 4.2 * k, ty - 5 * k],
      [x + 4.2 * k, ty - 5 * k],
      [x + 4 * k, ty - 3.6 * k],
      [x - 4 * k, ty - 3.6 * k]
    ],
    civ === 'roman' ? '#8a5a30' : civ === 'chinese' ? '#b8322d' : '#5a4632'
  );
  hexa(x, hy, 3.7 * k, skin, skin2);
  if (o.beard) {
    const bc = o.beardCol || C.hair;
    poly(
      [
        [x - 3.6 * k, hy],
        [x + 3.6 * k, hy],
        [x + 2 * k, hy + 4.5 * k],
        [x, hy + 6 * k],
        [x - 2 * k, hy + 4.5 * k]
      ],
      bc
    );
  }
  const hc = C.hair;
  switch (o.head) {
    case 'galea':
      poly(
        [
          [x - 4.2 * k, hy - 0.3 * k],
          [x - 3.4 * k, hy - 4.2 * k],
          [x, hy - 5.4 * k],
          [x + 3.4 * k, hy - 4.2 * k],
          [x + 4.2 * k, hy - 0.3 * k]
        ],
        '#b9b1a0'
      );
      poly(
        [
          [x, hy - 5.4 * k],
          [x + 3.4 * k, hy - 4.2 * k],
          [x + 4.2 * k, hy - 0.3 * k],
          [x, hy - 0.3 * k]
        ],
        '#948a78'
      );
      ctx.strokeStyle = o.crest ? '#d6b04c' : shade(col, -0.1);
      ctx.lineWidth = (o.crest ? 3 : 2.2) * k;
      ctx.beginPath();
      ctx.arc(x, hy - 3.5 * k, 4 * k, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      if (o.crest) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2 * k;
        ctx.beginPath();
        ctx.arc(x, hy - 4.5 * k, 4.2 * k, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      break;
    case 'norse':
      poly(
        [
          [x - 4 * k, hy - 0.3 * k],
          [x, hy - 7.5 * k],
          [x, hy - 0.3 * k]
        ],
        '#c3c9d2'
      );
      poly(
        [
          [x, hy - 0.3 * k],
          [x, hy - 7.5 * k],
          [x + 4 * k, hy - 0.3 * k]
        ],
        '#8f97a3'
      );
      ctx.strokeStyle = '#8f97a3';
      ctx.lineWidth = 1.2 * k;
      line(x, hy - 0.5 * k, x, hy + 2.2 * k);
      break;
    case 'hood':
      poly(
        [
          [x - 4.6 * k, hy + 1.5 * k],
          [x, hy - 6.4 * k],
          [x, hy + 1.5 * k]
        ],
        civ === 'viking' ? '#8a6a4a' : lt
      );
      poly(
        [
          [x, hy + 1.5 * k],
          [x, hy - 6.4 * k],
          [x + 4.6 * k, hy + 1.5 * k]
        ],
        civ === 'viking' ? '#6b5038' : dk
      );
      break;
    case 'tiara':
      poly(
        [
          [x - 3.4 * k, hy - 1.5 * k],
          [x - 3 * k, hy - 10 * k],
          [x, hy - 10.5 * k],
          [x, hy - 1.5 * k]
        ],
        '#ecd08a'
      );
      poly(
        [
          [x, hy - 1.5 * k],
          [x, hy - 10.5 * k],
          [x + 3 * k, hy - 10 * k],
          [x + 3.4 * k, hy - 1.5 * k]
        ],
        '#c9a75a'
      );
      ctx.strokeStyle = '#b8923a';
      ctx.lineWidth = 0.7 * k;
      for (const d of [-1.7, 0, 1.7]) line(x + d * k, hy - 2 * k, x + d * k, hy - 10 * k);
      break;
    case 'magi':
      poly(
        [
          [x - 3.6 * k, hy - 1.5 * k],
          [x - 1 * k, hy - 11 * k],
          [x, hy - 11 * k],
          [x, hy - 1.5 * k]
        ],
        '#ffffff'
      );
      poly(
        [
          [x, hy - 1.5 * k],
          [x, hy - 11 * k],
          [x + 1 * k, hy - 11 * k],
          [x + 3.6 * k, hy - 1.5 * k]
        ],
        '#d8d2c6'
      );
      break;
    case 'spike':
      poly(
        [
          [x - 4.2 * k, hy - 0.3 * k],
          [x - 3 * k, hy - 4.5 * k],
          [x, hy - 9 * k],
          [x, hy - 0.3 * k]
        ],
        '#d6b04c'
      );
      poly(
        [
          [x, hy - 0.3 * k],
          [x, hy - 9 * k],
          [x + 3 * k, hy - 4.5 * k],
          [x + 4.2 * k, hy - 0.3 * k]
        ],
        '#a8863a'
      );
      break;
    case 'douli':
      poly(
        [
          [x - 8.5 * k, hy - 1 * k],
          [x, hy - 7.5 * k],
          [x, hy - 1 * k]
        ],
        '#e0bd72'
      );
      poly(
        [
          [x, hy - 1 * k],
          [x, hy - 7.5 * k],
          [x + 8.5 * k, hy - 1 * k]
        ],
        '#b8934a'
      );
      break;
    case 'chelm':
      poly(
        [
          [x - 4.2 * k, hy - 0.3 * k],
          [x - 3.4 * k, hy - 4 * k],
          [x, hy - 5.2 * k],
          [x, hy - 0.3 * k]
        ],
        '#4a505c'
      );
      poly(
        [
          [x, hy - 0.3 * k],
          [x, hy - 5.2 * k],
          [x + 3.4 * k, hy - 4 * k],
          [x + 4.2 * k, hy - 0.3 * k]
        ],
        '#2f343d'
      );
      ctx.fillStyle = '#d23a2a';
      ctx.beginPath();
      ctx.arc(x, hy - 6.3 * k, 1.6 * k, 0, 7);
      ctx.fill();
      break;
    case 'scholar':
      poly(
        [
          [x - 3.8 * k, hy - 1.5 * k],
          [x - 3.8 * k, hy - 5.5 * k],
          [x + 3.8 * k, hy - 5.5 * k],
          [x + 3.8 * k, hy - 1.5 * k]
        ],
        '#1d1d24'
      );
      ctx.strokeStyle = '#1d1d24';
      ctx.lineWidth = 1.2 * k;
      line(x - 6 * k, hy - 4.5 * k, x + 6 * k, hy - 4.5 * k);
      break;
    case 'jaguar':
      poly(
        [
          [x - 4.4 * k, hy + 1 * k],
          [x - 3.6 * k, hy - 4.6 * k],
          [x, hy - 6 * k],
          [x + 3.6 * k, hy - 4.6 * k],
          [x + 4.4 * k, hy + 1 * k],
          [x + 3 * k, hy - 1 * k],
          [x - 3 * k, hy - 1 * k]
        ],
        '#e6b23a'
      );
      ctx.fillStyle = '#2a1d12';
      for (const [a, b] of [
        [-2, -4],
        [1.5, -4.6],
        [-0.5, -2.6],
        [2.6, -2.2],
        [-3, -1.6]
      ]) {
        ctx.beginPath();
        ctx.arc(x + a * k, hy + b * k, 0.7 * k, 0, 7);
        ctx.fill();
      }
      poly(
        [
          [x - 3.6 * k, hy - 4.6 * k],
          [x - 3.2 * k, hy - 7 * k],
          [x - 1.6 * k, hy - 5.4 * k]
        ],
        '#e6b23a'
      );
      poly(
        [
          [x + 3.6 * k, hy - 4.6 * k],
          [x + 3.2 * k, hy - 7 * k],
          [x + 1.6 * k, hy - 5.4 * k]
        ],
        '#c99a2a'
      );
      break;
    case 'band':
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6 * k;
      line(x - 3.8 * k, hy - 1.6 * k, x + 3.8 * k, hy - 1.6 * k);
      ctx.strokeStyle = '#1fb38a';
      ctx.lineWidth = 1.6 * k;
      line(x + 2 * k, hy - 1.6 * k, x + 4 * k, hy - 9 * k);
      poly(
        [
          [x - 3.6 * k, hy - 1.6 * k],
          [x, hy - 4.4 * k],
          [x + 3.6 * k, hy - 1.6 * k]
        ],
        hc
      );
      break;
    case 'laurel':
      poly(
        [
          [x - 3.6 * k, hy - 1 * k],
          [x, hy - 4.4 * k],
          [x + 3.6 * k, hy - 1 * k]
        ],
        hc
      );
      ctx.strokeStyle = '#4f9a3a';
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      ctx.arc(x, hy, 4 * k, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      break;
    case 'cap':
      poly(
        [
          [x - 4 * k, hy - 0.8 * k],
          [x, hy - 5 * k],
          [x + 4 * k, hy - 0.8 * k]
        ],
        shade(col, -0.3)
      );
      break;
    case 'eagle':
      poly(
        [
          [x - 3.8 * k, hy - 1 * k],
          [x, hy - 5 * k],
          [x + 3.8 * k, hy - 1 * k]
        ],
        hc
      );
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4 * k;
      line(x - 3.8 * k, hy - 1.6 * k, x + 3.8 * k, hy - 1.6 * k);
      break;
    default:
      poly(
        [
          [x - 3.8 * k, hy - 1 * k],
          [x, hy - 4.8 * k],
          [x + 3.8 * k, hy - 1 * k]
        ],
        o.beardCol || hc
      );
  }
  return { hand: [x + 5 * k, ty - 5 * k], off: [x - 5.5 * k, ty - 5.5 * k], hy };
}
function weapon(kind, hx, hy, k, civ) {
  ctx.lineCap = 'round';
  switch (kind) {
    case 'gladius':
      ctx.strokeStyle = '#d5dae1';
      ctx.lineWidth = 2.2 * k;
      line(hx, hy, hx + 3 * k, hy - 10 * k);
      ctx.strokeStyle = '#d6b04c';
      ctx.lineWidth = 1.6 * k;
      line(hx - 1.5 * k, hy - 1 * k, hx + 1.5 * k, hy + 0.2 * k);
      break;
    case 'sword':
      ctx.strokeStyle = '#d5dae1';
      ctx.lineWidth = 2.2 * k;
      line(hx, hy, hx + 4 * k, hy - 15 * k);
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 1.8 * k;
      line(hx - 2 * k, hy - 0.6 * k, hx + 2 * k, hy + 0.6 * k);
      break;
    case 'axe':
      ctx.strokeStyle = '#7a4f2c';
      ctx.lineWidth = 1.6 * k;
      line(hx, hy + 2 * k, hx + 3 * k, hy - 13 * k);
      poly(
        [
          [hx + 2.4 * k, hy - 10 * k],
          [hx + 7 * k, hy - 13 * k],
          [hx + 7.5 * k, hy - 7 * k],
          [hx + 3 * k, hy - 8.4 * k]
        ],
        '#c3c9d2'
      );
      break;
    case 'spear':
    case 'lance': {
      const L = kind === 'lance' ? 26 : 22;
      ctx.strokeStyle = '#7a4f2c';
      ctx.lineWidth = 1.5 * k;
      line(hx - 2 * k, hy + 6 * k, hx + 4 * k, hy - L * k);
      poly(
        [
          [hx + 4 * k, hy - L * k],
          [hx + 3 * k, hy - (L - 4) * k],
          [hx + 6 * k, hy - (L - 3.4) * k]
        ],
        '#d5dae1'
      );
      break;
    }
    case 'ji':
      ctx.strokeStyle = '#b8322d';
      ctx.lineWidth = 1.6 * k;
      line(hx - 2 * k, hy + 6 * k, hx + 4 * k, hy - 22 * k);
      poly(
        [
          [hx + 4 * k, hy - 22 * k],
          [hx + 3 * k, hy - 18 * k],
          [hx + 5.6 * k, hy - 18.4 * k]
        ],
        '#d5dae1'
      );
      ctx.strokeStyle = '#d5dae1';
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      ctx.arc(hx + 5.5 * k, hy - 16 * k, 2.6 * k, -1.2, 1.4);
      ctx.stroke();
      break;
    case 'dao':
      ctx.strokeStyle = '#d5dae1';
      ctx.lineWidth = 2.6 * k;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + 6 * k, hy - 6 * k, hx + 4 * k, hy - 13 * k);
      ctx.stroke();
      ctx.strokeStyle = '#b8322d';
      ctx.lineWidth = 1.8 * k;
      line(hx - 1.6 * k, hy + 0.8 * k, hx + 1.6 * k, hy - 0.4 * k);
      break;
    case 'macuahuitl':
      poly(
        [
          [hx - 1 * k, hy + 1 * k],
          [hx + 1 * k, hy - 14 * k],
          [hx + 4 * k, hy - 14 * k],
          [hx + 2.4 * k, hy + 1 * k]
        ],
        '#8a5a30'
      );
      ctx.fillStyle = '#14141a';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(hx + 0.3 * k + i * 0.22 * k, hy - 2 * k - i * 2.6 * k, 0.8 * k, 0, 7);
        ctx.arc(hx + 4 * k - i * 0.3 * k, hy - 2.4 * k - i * 2.6 * k, 0.8 * k, 0, 7);
        ctx.fill();
      }
      break;
    case 'bow':
      ctx.strokeStyle = civ === 'persian' ? '#5a3a20' : '#8a5a2b';
      ctx.lineWidth = 1.8 * k;
      ctx.beginPath();
      ctx.arc(hx + 1 * k, hy - 3 * k, 8 * k, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = '#e9e2d0';
      ctx.lineWidth = 0.8 * k;
      line(
        hx + 1 * k + 8 * k * Math.cos(-1.2),
        hy - 3 * k + 8 * k * Math.sin(-1.2),
        hx + 1 * k + 8 * k * Math.cos(1.2),
        hy - 3 * k + 8 * k * Math.sin(1.2)
      );
      break;
    case 'crossbow':
      ctx.strokeStyle = '#7a4f2c';
      ctx.lineWidth = 2 * k;
      line(hx - 3 * k, hy, hx + 7 * k, hy - 4 * k);
      ctx.strokeStyle = '#5a3a20';
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      ctx.arc(hx + 6 * k, hy - 3.6 * k, 5 * k, -2.1, 0.9);
      ctx.stroke();
      break;
  }
}
function shieldOf(kind, sx, sy, k, col) {
  switch (kind) {
    case 'scutum':
      poly(
        [
          [sx - 3.6 * k, sy - 7 * k],
          [sx + 3.2 * k, sy - 8 * k],
          [sx + 3.2 * k, sy + 6 * k],
          [sx - 3.6 * k, sy + 7 * k]
        ],
        shade(col, -0.08)
      );
      poly(
        [
          [sx - 3.6 * k, sy - 7 * k],
          [sx - 2 * k, sy - 7.3 * k],
          [sx - 2 * k, sy + 6.8 * k],
          [sx - 3.6 * k, sy + 7 * k]
        ],
        shade(col, -0.38)
      );
      ctx.strokeStyle = '#d6b04c';
      ctx.lineWidth = 0.9 * k;
      line(sx - 0.2 * k, sy - 7.3 * k, sx - 0.2 * k, sy + 6.6 * k);
      ctx.fillStyle = '#d6b04c';
      ctx.beginPath();
      ctx.arc(sx - 0.2 * k, sy, 1.4 * k, 0, 7);
      ctx.fill();
      break;
    case 'round':
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.4 * k, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#f4ecd9';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, 5.4 * k, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, 5.4 * k, Math.PI, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6b4325';
      ctx.lineWidth = 1 * k;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.4 * k, 0, 7);
      ctx.stroke();
      ctx.fillStyle = '#a7aeb8';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 * k, 0, 7);
      ctx.fill();
      break;
    case 'spara':
      poly(
        [
          [sx - 3 * k, sy - 8 * k],
          [sx + 3 * k, sy - 8.5 * k],
          [sx + 3 * k, sy + 5 * k],
          [sx - 3 * k, sy + 5.5 * k]
        ],
        '#c9a66b'
      );
      ctx.strokeStyle = '#9a7a45';
      ctx.lineWidth = 0.7 * k;
      for (let i = -2; i <= 2; i++) line(sx + i * 1.2 * k, sy - 8 * k, sx + i * 1.2 * k, sy + 5.2 * k);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2 * k;
      line(sx - 3 * k, sy - 2 * k, sx + 3 * k, sy - 2.4 * k);
      break;
    case 'rattan':
      ctx.fillStyle = '#d4b37a';
      ctx.beginPath();
      ctx.arc(sx, sy, 5.2 * k, 0, 7);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6 * k, 0, 7);
      ctx.stroke();
      ctx.fillStyle = '#b8322d';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 * k, 0, 7);
      ctx.fill();
      break;
    case 'chimalli':
      ctx.strokeStyle = '#1fb38a';
      ctx.lineWidth = 1.2 * k;
      for (let i = -2; i <= 2; i++) line(sx + i * 1.6 * k, sy + 4 * k, sx + i * 1.8 * k, sy + 9 * k);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.2 * k, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#f4ecd9';
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.4 * k, 0, 7);
      ctx.stroke();
      ctx.fillStyle = '#e94c3d';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.4 * k, 0, 7);
      ctx.fill();
      break;
  }
}
function horse(x, y, k, civ, col) {
  const b = civ === 'persian' ? '#c79a62' : civ === 'viking' ? '#8a7a6a' : civ === 'chinese' ? '#6b4a32' : '#a8703f',
    d = shade(b, -0.2);
  ctx.strokeStyle = shade(b, -0.45);
  ctx.lineWidth = 1.8 * k;
  ctx.lineCap = 'round';
  for (const dx of [-7, -4, 4, 7]) line(x + dx * k, y, x + dx * k, y - 6 * k);
  poly(
    [
      [x - 9 * k, y - 6 * k],
      [x - 8 * k, y - 12 * k],
      [x + 7 * k, y - 12 * k],
      [x + 8 * k, y - 6 * k]
    ],
    b
  );
  poly(
    [
      [x - 9 * k, y - 6 * k],
      [x + 8 * k, y - 6 * k],
      [x + 7 * k, y - 8 * k],
      [x - 8 * k, y - 8 * k]
    ],
    d
  );
  poly(
    [
      [x + 6 * k, y - 12 * k],
      [x + 10 * k, y - 20 * k],
      [x + 14 * k, y - 18 * k],
      [x + 10 * k, y - 10 * k]
    ],
    b
  );
  poly(
    [
      [x + 10 * k, y - 20 * k],
      [x + 14 * k, y - 18 * k],
      [x + 15 * k, y - 15 * k]
    ],
    d
  );
  poly(
    [
      [x - 4 * k, y - 12.5 * k],
      [x + 3 * k, y - 12.5 * k],
      [x + 3.5 * k, y - 8 * k],
      [x - 4.5 * k, y - 8 * k]
    ],
    col
  );
  ctx.lineWidth = 1.4 * k;
  ctx.strokeStyle = shade(b, -0.45);
  line(x - 9 * k, y - 11 * k, x - 12 * k, y - 6 * k);
}
function drawBoat(civ, cx, y, col, ship) {
  const s = ship ? 1.25 : 1,
    C = CIV[civ];
  if (civ === 'viking') {
    poly(
      [
        [cx - 15 * s, y - 7],
        [cx + 15 * s, y - 7],
        [cx + 10 * s, y + 1],
        [cx - 10 * s, y + 1]
      ],
      '#6b4325'
    );
    poly(
      [
        [cx + 13 * s, y - 7],
        [cx + 18 * s, y - 15],
        [cx + 16 * s, y - 6]
      ],
      '#6b4325'
    );
    ctx.strokeStyle = '#6b4325';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 18 * s, y - 16, 2, 0, 4);
    ctx.stroke();
    ctx.fillStyle = col;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * 5 * s, y - 5, 1.8, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = '#4a2e18';
    ctx.lineWidth = 1.6;
    line(cx, y - 7, cx, y - 30 * s);
    poly(
      [
        [cx - 9 * s, y - 28 * s],
        [cx + 9 * s, y - 28 * s],
        [cx + 9 * s, y - 12],
        [cx - 9 * s, y - 12]
      ],
      col
    );
    ctx.fillStyle = '#f4ecd9';
    for (let i = -1; i <= 1; i += 2) ctx.fillRect(cx + i * 4 * s - 1.5, y - 28 * s, 3, 16 * s);
    return y - 32 * s;
  }
  if (civ === 'roman') {
    poly(
      [
        [cx - 14 * s, y - 7],
        [cx + 14 * s, y - 7],
        [cx + 10 * s, y + 1],
        [cx - 10 * s, y + 1]
      ],
      '#8a5a30'
    );
    poly(
      [
        [cx + 10 * s, y - 1],
        [cx + 17 * s, y],
        [cx + 10 * s, y + 1]
      ],
      '#c9a24a'
    );
    ctx.strokeStyle = '#c8a070';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) line(cx + i * 3.5 * s, y - 3, cx + i * 3.5 * s - 3, y + 4);
    ctx.strokeStyle = '#4a2e18';
    ctx.lineWidth = 1.6;
    line(cx, y - 7, cx, y - 29 * s);
    poly(
      [
        [cx - 9 * s, y - 27 * s],
        [cx + 9 * s, y - 27 * s],
        [cx + 8 * s, y - 12],
        [cx - 8 * s, y - 12]
      ],
      '#f4eee2'
    );
    ctx.fillStyle = col;
    ctx.fillRect(cx - 9 * s, y - 21 * s, 18 * s, 3 * s);
    return y - 31 * s;
  }
  if (civ === 'chinese') {
    poly(
      [
        [cx - 13 * s, y - 10],
        [cx + 12 * s, y - 7],
        [cx + 9 * s, y + 1],
        [cx - 10 * s, y + 1]
      ],
      '#9a5a2a'
    );
    poly(
      [
        [cx - 15 * s, y - 13],
        [cx - 9 * s, y - 11],
        [cx - 10 * s, y - 5],
        [cx - 14 * s, y - 6]
      ],
      '#b8322d'
    );
    ctx.strokeStyle = '#4a2e18';
    ctx.lineWidth = 1.6;
    line(cx, y - 8, cx, y - 30 * s);
    poly(
      [
        [cx - 1, y - 29 * s],
        [cx + 11 * s, y - 25 * s],
        [cx + 11 * s, y - 11],
        [cx - 1, y - 11]
      ],
      '#c8643b'
    );
    ctx.strokeStyle = '#7a3a1a';
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 5; i++)
      line(cx - 1, y - 11 - ((i * (18 * s - 11)) / 5) * 1.1, cx + 11 * s, y - 11 - ((i * (14 * s - 11)) / 5) * 1.1);
    ctx.fillStyle = col;
    ctx.fillRect(cx - 2, y - 34 * s, 4, 5);
    return y - 34 * s;
  }
  if (civ === 'persian') {
    poly(
      [
        [cx - 13 * s, y - 6],
        [cx + 14 * s, y - 8],
        [cx + 9 * s, y + 1],
        [cx - 10 * s, y + 1]
      ],
      '#9a6a3a'
    );
    ctx.strokeStyle = '#4a2e18';
    ctx.lineWidth = 1.6;
    line(cx - 2, y - 7, cx + 1, y - 27 * s);
    ctx.lineWidth = 1.2;
    line(cx - 10 * s, y - 10, cx + 8 * s, y - 30 * s);
    poly(
      [
        [cx - 9 * s, y - 11],
        [cx + 7 * s, y - 29 * s],
        [cx + 11 * s, y - 11]
      ],
      '#f4eee2'
    );
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    line(cx - 9 * s, y - 11, cx + 11 * s, y - 11);
    return y - 32 * s;
  }
  poly(
    [
      [cx - 15 * s, y - 5],
      [cx + 15 * s, y - 5],
      [cx + 11 * s, y + 1],
      [cx - 11 * s, y + 1]
    ],
    '#8a5a30'
  );
  poly(
    [
      [cx - 15 * s, y - 5],
      [cx + 15 * s, y - 5],
      [cx + 14 * s, y - 7],
      [cx - 14 * s, y - 7]
    ],
    col
  );
  const f = figure(cx - 2, y - 7, 0.8, col, civ, { seated: true, head: 'band' });
  ctx.strokeStyle = '#7a4f2c';
  ctx.lineWidth = 1.4;
  line(cx + 3, y - 16, cx + 9, y);
  if (ship) {
    ctx.strokeStyle = '#4a2e18';
    line(cx + 8, y - 6, cx + 8, y - 24);
    poly(
      [
        [cx + 8, y - 24],
        [cx + 16, y - 21],
        [cx + 8, y - 18]
      ],
      col
    );
  }
  return y - 26;
}
function drawUnit(u, cx, cy, alpha) {
  const P = G.players[u.owner],
    col = P.color,
    civ = civOf(u.owner);
  const done =
    u.owner === ME &&
    G.cur === ME &&
    !G.over &&
    u.moved &&
    (u.attacked || attackTargets(u).length === 0) &&
    !canCapture(u);
  const ga = (done ? 0.6 : 1) * (alpha == null ? 1 : alpha);
  ctx.globalAlpha = ga;
  const y = cy + 3;
  let topY = y - 26;
  ctx.fillStyle = 'rgba(20,40,60,.25)';
  ctx.beginPath();
  ctx.ellipse(cx, y, 12, 5, 0, 0, 7);
  ctx.fill();
  const o = outfit(civ, u.type);
  if (u.boat) {
    const lv = has(u.owner, 'naval') ? 2 : has(u.owner, 'navigation') ? 1 : 0;
    topY = drawBoat(civ, cx, y, col, lv > 0);
    if (lv === 2) {
      poly(
        [
          [cx - 15, y - 5],
          [cx + 15, y - 5],
          [cx + 13, y - 1],
          [cx - 13, y - 1]
        ],
        '#5c6370'
      );
      ctx.fillStyle = '#2a2d33';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(cx + i * 5.5, y - 3, 1.3, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = '#2a2d33';
      ctx.lineWidth = 2.4;
      line(cx + 4, y - 9, cx + 12, y - 12);
    }
  } else if (u.type === 'rider' || u.type === 'knight') {
    horse(cx - 1, y, 1, civ, col);
    const f = figure(cx - 2, y - 12, 0.85, col, civ, Object.assign(o, { seated: true }));
    if (o.shield) shieldOf(o.shield, f.off[0], f.off[1] + 2, 0.8, col);
    weapon(o.weapon, f.hand[0], f.hand[1], 0.9, civ);
    topY = y - 36;
  } else if (u.type === 'catapult') {
    const wood = civ === 'chinese' ? '#8a3a24' : '#6b4a2c';
    ctx.strokeStyle = wood;
    ctx.lineWidth = 2.4;
    line(cx - 11, y - 2, cx + 11, y - 2);
    line(cx - 8, y - 2, cx - 2, y - 14);
    line(cx + 6, y - 2, cx - 2, y - 14);
    ctx.lineWidth = 2;
    line(cx - 2, y - 12, cx + 12, y - 24);
    poly(
      [
        [cx + 10, y - 26],
        [cx + 15, y - 25],
        [cx + 13, y - 21]
      ],
      '#8a8f9c'
    );
    ctx.fillStyle = '#4a3a2a';
    for (const dx of [-9, 9]) {
      ctx.beginPath();
      ctx.arc(cx + dx, y - 1, 3, 0, 7);
      ctx.fill();
    }
    flag(cx - 8, y - 4, 13, col);
    topY = y - 28;
  } else {
    const k = u.type === 'giant' ? 1.65 : u.type === 'swords' ? 1.08 : 1;
    const f = figure(cx, y, k, col, civ, o);
    if (o.weapon) weapon(o.weapon, f.hand[0], f.hand[1], k, civ);
    if (o.shield) shieldOf(o.shield, f.off[0], f.off[1] + 1 * k, k * (o.big ? 1.3 : 1), col);
    if (u.type === 'sage') {
      ctx.strokeStyle = '#7a5a3a';
      ctx.lineWidth = 1.5;
      line(cx + 7, y, cx + 7, y - 24);
      ctx.fillStyle = '#bfe9ff';
      ctx.beginPath();
      ctx.arc(cx + 7, y - 26, 3.2, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(191,233,255,.35)';
      ctx.beginPath();
      ctx.arc(cx + 7, y - 26, 6, 0, 7);
      ctx.fill();
    }
    topY = y - (u.type === 'giant' ? 48 : 30);
  }
  ctx.globalAlpha = ga;
  if (u.hp <= 0) {
    ctx.globalAlpha = 1;
    return;
  }
  const hp = Math.max(0, Math.round(u.hp));
  const bx = cx + 12,
    byy = topY + 6;
  const w = hp > 9 ? 17 : 12;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(bx - w / 2, byy - 6, w, 12, 6);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hp <= u.maxhp * 0.35 ? '#d93a3a' : '#1d2b3a';
  ctx.font = '700 8.5px "Atkinson Hyperlegible",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hp, bx, byy + 0.5);
  if (u.vet) {
    ctx.fillStyle = '#f4b81e';
    ctx.font = '11px sans-serif';
    ctx.fillText('★', bx - 12, byy);
  }
  ctx.globalAlpha = 1;
}
