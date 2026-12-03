// Gera capturas de tela de uma cena de vitrine (todas as civilizações, unidades e construções).
// Uso: npm run shots   -> tools/out/vitrine-*.png  (precisa do Edge ou do Chrome instalado)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { buildPage } = require('./build.js');

const OUT = path.join(__dirname, 'out');
const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];

// Cena montada dentro da página, depois que o jogo inicia. focus = índice do jogador a centralizar (-1 = mapa todo).
const scene = (focus, zoom) => `
document.querySelector('#start').hidden = true;
newGame({ seats: [0,1,2,3,4].map(t => ({ tribe: t, human: t === 0 })), size: 18, mode: 'dom', diff: 'normal', timer: 0, target: 6000, map: 'pangea' });
G.cur = 0; ME = 0; localHumans = 1; busy = false;
for (const P of G.players) P.techs = new Set(Object.keys(TECHS));
G.players[0].explored.fill(1);
G.units = [];
const imps = ['temple', 'market', 'farm', 'windmill', 'monument', 'sawmill', 'forge', 'lumber'];
G.players.forEach((P, p) => {
  const cap = G.cities.find(c => c.owner === p && c.capital);
  cap.level = 6; cap.walls = true;
  const order = ['warrior','archer','rider','defender','swords','knight','catapult','sage','spy', trainable(p).find(k => UNITS[k].civ), 'giant'];
  let i = 0;
  for (let r = 1; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cap.x + dx, y = cap.y + dy;
    if (!inb(x, y)) continue;
    const t = T(x, y);
    if (t.city != null) continue;
    if (isWater(t)) { if (!unitAt(x, y)) mkUnit('warrior', p, x, y, cap.id).boat = true; continue; }
    if (i < order.length && t.t !== 'mountain') { mkUnit(order[i++], p, x, y, cap.id); continue; }
    if (!t.imp && t.t === 'field') { t.res = null; t.imp = imps[(x + y) % imps.length]; t.mon = 'explorer'; t.tb = 1; t.road = true; }
  }
  G.units.filter(u => u.owner === p).forEach((u, k) => { u.vet = k % 3 === 0; u.hp = Math.max(3, u.hp - (k % 4) * 2); });
});
reocc();
const f = G.cities.find(c => c.owner === ${focus} && c.capital);
cam.x = ${focus < 0 ? '(G.w / 2 - G.h / 2) * 32' : '(f.x - f.y) * 32'};
cam.y = ${focus < 0 ? '(G.w / 2 + G.h / 2) * 16' : '(f.x + f.y) * 16'};
cam.z = ${zoom};
startHud(); refresh(); dirty = true;`;

const browser = BROWSERS.find(p => fs.existsSync(p));
fs.mkdirSync(OUT, { recursive: true });
const page = buildPage();
const shots = [['mapa', -1, 0.7], ...[0, 1, 2, 3, 4].map(i => ['civ' + i, i, 2.3])];
for (const [name, focus, zoom] of shots) {
  const html = '<!doctype html><meta charset="utf-8">' + page.replace('resize();', 'resize();' + scene(focus, zoom));
  const file = path.join(OUT, 'vitrine-' + name + '.html');
  fs.writeFileSync(file, html);
  if (!browser) continue;
  const png = path.join(OUT, 'vitrine-' + name + '.png');
  execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1400,900',
      '--virtual-time-budget=3000',
      '--screenshot=' + png,
      'file:///' + file.replace(/\\/g, '/')
    ],
    { stdio: 'ignore' }
  );
  console.log(png);
}
if (!browser) console.log('Nenhum Edge/Chrome encontrado: abra os arquivos .html de tools/out no navegador.');
