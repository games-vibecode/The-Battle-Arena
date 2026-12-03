// Rede local em navegador de verdade: controla o Edge/Chrome pelo protocolo de depuração (CDP).
// Sobe um servidor temporário, abre 3 abas (Ana anfitriã, Bia, Caio), entra na sala pela interface,
// joga em turnos simultâneos, usa o chat, fecha a aba do Caio e confere: IA assume, estados iguais, nenhum erro.
// Sem Edge/Chrome instalado, o teste é pulado.  Uso: npm run test:browser-lan
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitHttp(url, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return r;
    } catch (e) {}
    await sleep(150);
  }
  throw new Error('não respondeu: ' + url);
}

// Cliente CDP mínimo para uma aba.
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = rej)));
  let id = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise(res => {
      const i = ++id;
      pending.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  return {
    send,
    async eval(expr) {
      const m = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (m.result && m.result.exceptionDetails)
        throw new Error(
          'erro na página: ' +
            JSON.stringify(m.result.exceptionDetails.exception || m.result.exceptionDetails).slice(0, 300)
        );
      return m.result && m.result.result ? m.result.result.value : undefined;
    },
    close: () => ws.close()
  };
}

const CATCH = `window.__errors=[];addEventListener('error',e=>__errors.push(e.message));
addEventListener('unhandledrejection',e=>__errors.push('promessa: '+(e.reason&&e.reason.message||e.reason)));
addEventListener('securitypolicyviolation',e=>__errors.push('bloqueado pela CSP: '+e.violatedDirective+' '+e.blockedURI));`;

// Joga um turno pela interface, se for a vez desta aba.
const PLAY = `(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  if(!G||G.over||!canAct())return 'espera';
  const u=myUnits(ME)[0];
  if(u){select({u});const k=[...reachable(u).keys()][0];if(k!=null)act({k:'move',u:u.id,x:k%G.w,y:(k/G.w)|0});await wait(150)}
  for(let j=0;j<10&&!document.querySelector('#level').hidden;j++){document.querySelector('#lvChoices .choice').click();await wait(150)}
  if(!document.querySelector('#summary').hidden)document.querySelector('#bSumOk').click();
  document.querySelector('#bEnd').click();
  return 'jogou';
})()`;

(async () => {
  const browser = BROWSERS.find(p => fs.existsSync(p));
  if (!browser) {
    console.log('Navegador (LAN): Edge/Chrome não encontrado, teste pulado.');
    process.exit(0);
  }
  const port = 21000 + ((Math.random() * 19000) | 0);
  const dbg = port + 1;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'coroas-perfil-'));
  const save = path.join(os.tmpdir(), 'coroas-teste-' + port + '.json');
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), SAVE_FILE: save, SENHA: 'turma123' },
    stdio: 'ignore'
  });
  const edge = spawn(
    browser,
    [
      '--headless=new',
      '--disable-gpu',
      '--remote-debugging-port=' + dbg,
      '--user-data-dir=' + profile,
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );
  const tabs = [];
  try {
    await waitHttp('http://localhost:' + port + '/api/ping');
    await waitHttp('http://127.0.0.1:' + dbg + '/json/version');
    const url = 'http://localhost:' + port + '/';
    for (const name of ['Ana', 'Bia', 'Caio']) {
      const t = await (await fetch('http://127.0.0.1:' + dbg + '/json/new?about:blank', { method: 'PUT' })).json();
      const c = await connect(t.webSocketDebuggerUrl);
      await c.send('Page.enable');
      await c.send('Page.addScriptToEvaluateOnNewDocument', { source: CATCH });
      await c.send('Page.navigate', { url });
      c.name = name;
      c.id = t.id;
      tabs.push(c);
    }
    const [A, B, C] = tabs;
    const ready = `new Promise(r=>{const f=()=>document.readyState==='complete'&&!document.querySelector('#lanOn').hidden?r(true):setTimeout(f,100);f()})`;
    for (const t of tabs) await t.eval(ready);
    // sala com senha: o campo aparece; senha errada é barrada com aviso e não abre a sala
    if (!(await C.eval(`!document.querySelector('#lanPassWrap').hidden`)))
      throw new Error('campo de senha não apareceu');
    await C.eval(
      `document.querySelector('#lanName').value='Caio';document.querySelector('#lanPass').value='errada';document.querySelector('#bJoin').click();true`
    );
    await sleep(800);
    const barred = await C.eval(
      `document.querySelector('#lobby').hidden&&document.querySelector('#toasts').textContent.includes('Senha da sala incorreta')`
    );
    if (!barred) throw new Error('senha errada não foi barrada pela interface');
    for (const t of tabs) await t.eval(`document.querySelector('#lanPass').value='turma123';true`);
    for (const [t, tribe] of [
      [A, 1],
      [B, 0],
      [C, 4]
    ]) {
      await t.eval(
        `document.querySelector('#lanName').value=${JSON.stringify(t.name)};document.querySelector('#bJoin').click();true`
      );
      await sleep(400);
      await t.eval(`document.querySelector('#lobbyTribes .tribe[data-i="${tribe}"]').click();true`);
      await sleep(300);
    }
    // a anfitriã configura pela interface: mapa pequeno, turnos simultâneos, 1 vaga de IA
    await A.eval(
      `(()=>{for(const s of ['#lSize button[data-v="11"]','#lSimul button[data-v="true"]','#lAi button[data-v="1"]','#lTimer button[data-v="0"]'])document.querySelector(s).click();return true})()`
    );
    await sleep(600);
    const startOk = await A.eval(`!document.querySelector('#bLanStart').disabled`);
    if (!startOk)
      throw new Error(
        'botão Começar desabilitado: ' + (await A.eval(`document.querySelector('#lobbyWhy').textContent`))
      );
    await A.eval(`document.querySelector('#bLanStart').click();true`);
    await sleep(1500);
    const seats = await B.eval(`G.players.map(P=>P.name+(P.ai?'(IA)':'('+P.pname+')')).join(', ')`);

    await A.eval(
      `document.querySelector('#bChat').click();document.querySelector('#chatIn').value='oi turma';document.querySelector('#chatbox').requestSubmit();true`
    );
    await sleep(800);
    // os avisos somem em 4,5 s, então o chat é conferido logo depois do envio
    const chat = await B.eval(`document.querySelector('#toasts').textContent.includes('Ana: oi turma')`);
    let dropped = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 90000) {
      const turn = await A.eval('G.turn');
      if (turn >= 8 || (await A.eval('G.over'))) break;
      for (const t of tabs) if (!t.closed) await t.eval(PLAY);
      if (!dropped && turn >= 3) {
        dropped = true;
        C.closed = true;
        C.close();
        await fetch('http://127.0.0.1:' + dbg + '/json/close/' + C.id);
      }
      await sleep(400);
    }
    await sleep(2500);
    const sig = `G.seq+'|'+G.turn+'|'+G.units.map(u=>u.id+'@'+u.x+','+u.y+':'+u.hp).join(';')`;
    const [sa, sb] = [await A.eval(sig), await B.eval(sig)];
    const aiTook = await A.eval(
      `G.log.some(e=>/A IA joga por/.test(e.text))||G.players.some(P=>P.pname==='Caio'&&!P.alive)`
    );
    const errs = [...(await A.eval('__errors')), ...(await B.eval('__errors'))];
    const turn = await A.eval('G.turn');
    console.log(
      'Navegador (LAN): assentos ' +
        seats +
        '; turno ' +
        turn +
        '; estados iguais=' +
        (sa === sb) +
        '; chat chegou=' +
        chat +
        '; IA assumiu o Caio=' +
        aiTook +
        '; erros=' +
        errs.length
    );
    if (errs.length) throw new Error('erros na página: ' + errs.slice(0, 3).join(' | '));
    if (sa !== sb) throw new Error('Ana e Bia terminaram com estados diferentes');
    if (turn < 4) throw new Error('a partida não avançou (turno ' + turn + ')');
    if (!aiTook) throw new Error('a IA não assumiu a vaga do Caio');
    if (!chat) throw new Error('a mensagem do chat não chegou à Bia');
    console.log('Navegador (LAN): OK (sala com senha; senha errada barrada pela interface)');
    process.exitCode = 0;
  } catch (e) {
    console.error('Navegador (LAN): FALHA ' + (e.stack || e));
    process.exitCode = 1;
  } finally {
    for (const t of tabs) if (!t.closed) t.close();
    edge.kill();
    server.kill();
    await sleep(500);
    fs.rmSync(profile, { recursive: true, force: true });
    fs.rmSync(save, { force: true });
  }
})();
