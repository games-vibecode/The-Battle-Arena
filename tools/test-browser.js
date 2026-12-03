// Teste no navegador de verdade (Edge/Chrome sem interface): joga pela interface e falha em qualquer erro da página.
// Cenários: partida solo com painéis e recompensas; dois humanos no mesmo computador (tela de espera);
// continuar partida salva. Sem Edge/Chrome instalado, o teste é pulado.
// Uso: npm run test:browser
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { buildPage } = require('./build.js');

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];
const OUT = path.join(__dirname, 'out');

// Captura erros antes do jogo carregar.
const CATCH = `<script>window.__errors=[];addEventListener('error',e=>__errors.push(e.message));
addEventListener('unhandledrejection',e=>__errors.push('promessa: '+(e.reason&&e.reason.message||e.reason)));</script>`;

// Roteiro executado dentro da página depois da inicialização.
const SCRIPT = `
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const click = s => { const el = document.querySelector(s); if (!el) throw new Error('não achei ' + s); el.click(); };
  const until = async (cond, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (cond()) return; await wait(100); } throw new Error('tempo esgotado esperando a vez'); };
  async function playTurns(n) {
    for (let t = 0; t < n && !G.over; t++) {
      await until(() => G.over || canAct() || !document.querySelector('#curtain').hidden);
      if (!document.querySelector('#curtain').hidden) click('#bCurtain');
      if (G.over) break;
      const u = myUnits(ME)[0];
      if (u) {
        select({ u });
        const k = [...reachable(u).keys()][0];
        if (k != null) act({ k: 'move', u: u.id, x: k % G.w, y: (k / G.w) | 0 });
      }
      const c = myCities(ME)[0];
      if (c) { select({ x: c.x, y: c.y }); const b = document.querySelector('#panel button[data-a="train"]:not([disabled])'); if (b) b.click(); }
      for (const [open, close] of [['#bTech', 'techs'], ['#bDiplo', 'diplo'], ['#bTasks', 'tasks'], ['#bHelp', 'help']]) {
        click(open); await wait(30); click('[data-close="' + close + '"]');
      }
      const tb = document.querySelector('#tree .tn:not([disabled])'); if (tb) tb.click();
      for (let j = 0; j < 10 && !document.querySelector('#level').hidden; j++) { click('#lvChoices .choice'); await wait(30); }
      if (!document.querySelector('#summary').hidden) click('#bSumOk');
      click('#bEnd');
      await wait(50);
    }
  }
  const log = [];
  try {
    await wait(300);
    // 1) partida solo
    Object.assign(OPT, { humans: 1, ai: 3, size: 14, map: 'continents', mode: 'dom', timer: 0 });
    paintLocal(); click('#bStart');
    await playTurns(4);
    log.push('solo turno ' + G.turn);
    // 2) continuar partida salva (o jogo salva no início do seu turno e a cada ação)
    await until(() => canAct());
    const turn = G.turn, units = G.units.length;
    G = null; document.querySelector('#hud').hidden = true; document.querySelector('#start').hidden = false; paintLocal();
    if (document.querySelector('#bContinue').hidden) throw new Error('botão de continuar não apareceu');
    click('#bContinue'); await wait(500);
    if (!G || G.turn !== turn || G.units.length !== units) throw new Error('partida salva voltou diferente');
    log.push('continuou turno ' + G.turn);
    await playTurns(1);
    // 3) dois humanos no mesmo computador
    Object.assign(OPT, { humans: 2, ai: 1, size: 11, map: 'pangea' });
    G = null; paintLocal(); click('#bStart');
    await until(() => !document.querySelector('#curtain').hidden);
    await playTurns(4);
    log.push('revezamento turno ' + G.turn);
    draw(performance.now());
    document.title = 'RESULTADO ' + (__errors.length ? 'falha erros: ' + __errors.slice(0, 3).join(' | ') : 'ok ' + log.join('; '));
  } catch (e) {
    document.title = 'RESULTADO falha ' + e.message + ' | ' + log.join('; ') + ' | erros: ' + __errors.slice(0, 3).join(' | ');
  }
})();`;

const browser = BROWSERS.find(p => fs.existsSync(p));
if (!browser) {
  console.log('Navegador: Edge/Chrome não encontrado, teste pulado.');
  process.exit(0);
}
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, 'teste-navegador.html');
const page = buildPage()
  .replace('<canvas', CATCH + '<canvas')
  .replace('resize();', 'resize();' + SCRIPT);
fs.writeFileSync(file, '<!doctype html><meta charset="utf-8">' + page);
let dom = '';
try {
  dom = execFileSync(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--window-size=1400,900',
      '--virtual-time-budget=120000',
      '--dump-dom',
      'file:///' + file.replace(/\\/g, '/')
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 180000, maxBuffer: 64 * 1024 * 1024 }
  );
} catch (e) {
  dom = String(e.stdout || '');
}
const m = dom.match(/<title>(RESULTADO[^<]*)<\/title>/);
const result = m
  ? m[1]
  : 'RESULTADO falha: o roteiro não terminou (título: ' + ((dom.match(/<title>([^<]*)/) || [])[1] || 'nenhum') + ')';
console.log('Navegador: ' + result.replace('RESULTADO ', ''));
process.exit(/RESULTADO ok/.test(result) ? 0 : 1);
