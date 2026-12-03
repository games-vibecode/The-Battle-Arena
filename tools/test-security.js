// Testes de segurança do servidor: sobe um servidor temporário com senha e tenta abusar dele.
// Uso: npm run test:security
'use strict';
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const SENHA = 'segredo-de-teste';
const results = [];
const check = (name, cond) => results.push({ name, ok: !!cond });

// Abre um fluxo de eventos e guarda as mensagens recebidas.
function listen(base, cid, senha) {
  return new Promise(resolve => {
    const msgs = [];
    const req = http.get(`${base}/api/events?cid=${cid}&senha=${encodeURIComponent(senha)}`, res => {
      let buf = '';
      res.on('data', d => {
        buf += d;
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i);
          buf = buf.slice(i + 2);
          for (const line of chunk.split('\n')) if (line.startsWith('data: ')) msgs.push(JSON.parse(line.slice(6)));
        }
      });
      resolve({ status: res.statusCode, msgs, close: () => req.destroy() });
    });
    req.on('error', () => resolve({ status: 0, msgs, close() {} }));
  });
}

(async () => {
  const port = 22000 + ((Math.random() * 18000) | 0);
  const base = 'http://localhost:' + port;
  const save = path.join(os.tmpdir(), 'coroas-seg-' + port + '.json');
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), SENHA, SAVE_FILE: save },
    stdio: 'ignore'
  });
  const send = (cid, msg, senha = SENHA, raw) =>
    fetch(base + '/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: raw !== undefined ? raw : JSON.stringify({ cid, senha, msg })
    }).then(r => r.status);
  const open = [];
  try {
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch(base + '/api/ping')).ok) break;
      } catch (e) {}
      await sleep(100);
    }
    const ping = await (await fetch(base + '/api/ping')).json();
    check('ping avisa que a sala tem senha', ping.senha === true);

    const page = await fetch(base + '/');
    const csp = page.headers.get('content-security-policy') || '';
    check('página com Content-Security-Policy', /default-src 'none'/.test(csp) && /frame-ancestors 'none'/.test(csp));
    check('página não pode ser embutida (X-Frame-Options)', page.headers.get('x-frame-options') === 'DENY');
    check('nosniff na página', page.headers.get('x-content-type-options') === 'nosniff');

    check('eventos sem senha: 403', (await listen(base, 'semsenha01', '')).status === 403);
    check('eventos com senha errada: 403', (await listen(base, 'errada0001', 'x')).status === 403);
    check('enviar com senha errada: 403', (await send('errada0001', { t: 'join', name: 'x' }, 'x')) === 403);
    check('identidade inválida: 400', (await send('../etc', { t: 'join', name: 'x' })) === 400);
    check('corpo que não é JSON: 400', (await send(null, null, SENHA, '{isso não é json')) === 400);
    check('corpo acima de 2 MB: 413', (await send(null, null, SENHA, 'x'.repeat(2.2 * 1024 * 1024))) === 413);

    // anfitriã e convidada legítimas
    const host = await listen(base, 'anfitria001', SENHA);
    open.push(host);
    check('com a senha certa: 200', host.status === 200);
    await send('anfitria001', { t: 'join', name: 'Ana<script>' });
    const guest = await listen(base, 'convidada01', SENHA);
    open.push(guest);
    await send('convidada01', { t: 'join', name: 'Bia\u0007' });
    await sleep(300);
    const lobby = [...host.msgs].reverse().find(m => m.t === 'lobby').lobby;
    const ana = lobby.clients.find(c => c.cid === 'anfitria001');
    check(
      'nome sem < > nem caracteres de controle',
      ana.name === 'Anascript' && lobby.clients.find(c => c.cid === 'convidada01').name === 'Bia'
    );

    check('mensagem desconhecida: 400', (await send('convidada01', { t: 'endturn', seat: 0 })) === 400);
    check(
      'quem não entrou na sala não envia ação: 403',
      (await send('estranho001', { t: 'act', a: { k: 'end', seat: 0 } })) === 403
    );
    await send('anfitria001', {
      t: 'settings',
      settings: { size: 999, mode: '<x>', ai: 3, map: 'archi', extra: 'x'.repeat(5000) }
    });
    await sleep(200);
    const s = [...guest.msgs].reverse().find(m => m.t === 'lobby').lobby.settings;
    check(
      'configuração inválida da anfitriã é descartada',
      s.size === 14 && s.mode === 'dom' && s.ai === 3 && s.map === 'archi' && !('extra' in s)
    );
    await send('convidada01', { t: 'settings', settings: { size: 22 } });
    await sleep(200);
    check(
      'convidada não muda configuração',
      [...guest.msgs].reverse().find(m => m.t === 'lobby').lobby.settings.size === 14
    );

    check(
      'ação acima de 2 KB: 400',
      (await send('convidada01', { t: 'act', a: { k: 'x', lixo: 'x'.repeat(3000) } })) === 400
    );
    await send('convidada01', { t: 'act', a: { k: 'end', seat: 0 } });
    await sleep(200);
    check(
      'ação vai só para a anfitriã, com o remetente',
      host.msgs.some(m => m.t === 'act' && m.from === 'convidada01') && !guest.msgs.some(m => m.t === 'act')
    );
    await send('convidada01', { t: 'state', state: '{"seq":999}' });
    await sleep(200);
    check('convidada não publica estado', !host.msgs.some(m => m.t === 'state'));

    let limitedChat = 0;
    for (let i = 0; i < 12; i++) if ((await send('convidada01', { t: 'chat', text: 'oi ' + i })) === 429) limitedChat++;
    check('chat em excesso é barrado (429)', limitedChat >= 3);

    // inscrições em massa sem conexão não acumulam: a sala nunca passa de 40 registros
    for (let i = 0; i < 60; i++) await send('lotacao' + String(i).padStart(4, '0'), { t: 'join', name: 'x' });
    await sleep(300);
    const sizeAfterSpam = [...host.msgs].reverse().find(m => m.t === 'lobby').lobby.clients.length;
    check('inscrições em massa não passam de 40 registros (tem ' + sizeAfterSpam + ')', sizeAfterSpam <= 40);
    // com 40 pessoas conectadas de verdade, a 41ª é recusada
    for (let i = 0; i < 38; i++) open.push(await listen(base, 'conectado' + String(i).padStart(3, '0'), SENHA));
    const extra = await listen(base, 'excedente01', SENHA);
    open.push(extra);
    check('41ª conexão com a sala cheia: 503', extra.status === 503);
  } catch (e) {
    check('execução sem exceção: ' + e.message, false);
  } finally {
    for (const o of open) o.close();
    server.kill();
    require('fs').rmSync(save, { force: true });
  }
  for (const r of results) console.log((r.ok ? '  ok   ' : '  FALHOU ') + r.name);
  const fail = results.filter(r => !r.ok).length;
  console.log(`\nSegurança do servidor: ${results.length - fail}/${results.length} passaram.`);
  process.exit(fail ? 1 : 0);
})();
