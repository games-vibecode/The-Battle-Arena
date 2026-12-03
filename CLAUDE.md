# Coroas de Ladrilho

Jogo de estratégia 4X por turnos no navegador (mecânicas no estilo The Battle of Polytopia, com nome, arte e civilizações próprios: Vikings, Romanos, Astecas, Persas, Chineses). Jogável sozinho, vários no mesmo computador, ou até 5 na rede local.

Decisões do usuário: interface em português; **sem som**; **só computador** (não gastar esforço com celular); a jogabilidade segue a base do Polytopia, mas a arte é original (nunca copiar a arte/marca dele).

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` (ou `PORT=8082 npm start`) | Servidor da LAN. Monta a página de `src/` a cada recarga: editou, recarregou. |
| `npm run build` | Gera `index.html` (arquivo único). Rode antes de publicar o link. |
| `npm test` | Tudo abaixo, em ~1,5 min. Rode depois de qualquer mudança. |
| `npm run test:unit` | 30 regras com resultado exato (combate, movimento, cidades, economia, diplomacia, espião, tarefas, fim de jogo, validação de ações, turnos simultâneos, mapas, relógio, salvamento). |
| `npm run test:rules -- 16` | N partidas inteiras simuladas (padrão 8) + teste de desenho de todas as unidades/construções. |
| `npm run test:security` | Servidor com senha sob abuso: senha errada, identidade inválida, corpo grande, configuração maliciosa, estado/ação de quem não é anfitrião, chat em excesso, sala lotada, cabeçalhos. |
| `npm run test:lan` | Rede no Node: 3 clientes, trapaças (ação por vaga alheia, estado falso), queda, IA assume, vaga reassumida, retomar partida salva. |
| `npm run test:browser` | Edge/Chrome real sem interface: partida solo pela interface, continuar salva, revezamento no mesmo PC. Falha em qualquer erro da página. |
| `npm run test:browser-lan` | Edge real controlado por CDP: 3 abas na sala, turnos simultâneos, chat, aba fechada, estados iguais. |
| `npm run shots` | Capturas de tela em `tools/out/vitrine-*.png`. Use para conferir mudanças visuais. |
| `npm run format` | Prettier em `src/`, `tools/`, `server.js`. |

O usuário mantém um servidor rodando na porta **8082**. Depois de mudar `server.js`, ele precisa ser reiniciado. Mudanças em `src/` só pedem recarregar a página.

## Estrutura

`index.html` é **gerado**. Não edite ele; edite `src/` e rode `npm run build`.

```
src/page.html        marcação (HUD, painéis, modais, menus, regras) com marcadores @include
src/style.css        estilos
src/js/              todos os arquivos rodam no MESMO escopo global, na ordem do prefixo
  00-data.js         tabelas do jogo: TRIBES, TECHS, UNITS, ACTIONS (construções), TASKS, REWARDS, MAPS
  01-state.js        variáveis globais (G, ME, NET, SEL...) e utilitários (idx, T, has, st, note, fx)
  02-diplomacy.js    paz, guerra, embaixadas
  03-tasks.js        tarefas e monumentos
  04-map.js          geração de mapa, biomas, newGame()
  05-units.js        movimento, combate, captura, espião
  06-economy.js      renda, população, níveis de cidade, tecnologias, ações de casa, treino
  07-score.js        pontuação e condições de vitória
  08-turns.js        fluxo de turnos (um por vez e simultâneo), advance()
  09-actions.js      applyAct(): TODA ação de jogador passa aqui e é validada
  10-ai.js           IA
  11-net-state.js    pack/unpack do estado, pub() para a rede, salvamento local
  20-terrain.js      arte do terreno (paleta por bioma, árvores, recursos)
  21-buildings.js    estilos por civilização: cidades, muralhas, construções, OUTFIT das unidades
  22-figures.js      bonecos, armas, escudos, cavalos, barcos, drawUnit()
  30-render.js       draw(): ordem de desenho, câmera, efeitos
  31-input.js        mouse/teclado, act(), seleção
  32-panels.js       HUD, painel inferior, placar, tecnologias, diplomacia, tarefas, fim de jogo
  33-guide.js        guia da primeira partida
  34-clock.js        relógio do turno e vigia do anfitrião (IA assume vagas fora da rede)
  35-menu-local.js   menu inicial e partida no mesmo computador, continuar partida salva
  36-lan-client.js   cliente da LAN (sala, eventos do servidor, assumir vaga, chat)
  99-boot.js         inicialização
server.js            servidor da LAN (Node puro): página, SSE /api/events, POST /api/send, salva sala-salva.json
tools/               build, testes, harness (roda o jogo no Node com DOM falso), vitrine
```

## Regras de arquitetura

1. **Estado único e serializável:** tudo da partida fica em `G` (sem referências a objetos de fora). `pack()/unpack()` tratam `Set` e `Uint8Array`. Unidades referenciam cidades por `id`, nunca por objeto.
2. **Ações passam por `act()` → `applyAct()`:** a interface nunca muda `G` direto. Na LAN o cliente manda a ação ao anfitrião, que valida, aplica e publica o estado com `pub()`. Nova ação = novo `case` em `applyAct` + chamada `act({k:...})` na interface.
3. **Avisos e efeitos viajam no estado:** use `note(p, texto)` (p = -1 para todos) e `fx()`/`float()`; cada cliente mostra o que é novo.
4. **Desenho não muda estado:** `20-*`, `21-*`, `22-*`, `30-*` só leem `G`.
5. **Conteúdo novo começa em `00-data.js`:** tecnologia (TECHS), unidade (UNITS + roupa em OUTFIT de `21-buildings.js`), construção (ACTIONS + desenho em `drawImp`), tarefa (TASKS).
6. **Ordem dos arquivos importa** só para `const`/`let` de nível superior usados ao carregar; funções podem ser chamadas de qualquer arquivo.
7. O link publicado (artifact) precisa de um único HTML sem scripts externos: por isso o `build` embute tudo.

## Segurança da rede

Modelo de ameaça: qualquer pessoa na mesma rede abre o endereço e manda mensagens; o anfitrião é quem entrou primeiro (pode ser qualquer um).

- Servidor: senha opcional (`SENHA`, comparação em tempo constante), `HOST` para escolher a interface, no máximo 40 clientes, limite de mensagens por cliente (chat à parte), corpo ≤ 2 MB, ação ≤ 2 KB, `cid` só `[a-z0-9]{4,32}`, nomes sem `<>` nem caracteres de controle, configurações da sala só de uma lista de valores, cabeçalhos CSP/X-Frame-Options/nosniff.
- `act` e `claim` vão **só para o anfitrião**, com `from` (cid do remetente); o anfitrião só aplica ação cuja vaga pertence a esse cid.
- `validAct()` (09-actions.js) confere tipos e faixas de toda ação antes de `applyAct`. Tabelas consultadas com chave vinda da rede usam `hasOwnProperty` (ex.: `research`).
- O servidor só aceita `state` vindo do anfitrião atual. Os clientes passam o estado por `sanitizeState()` (36-lan-client.js): cor e nome da civilização são refeitos localmente, porque viram HTML/estilo.
- Todo texto vindo de jogadores vai para a tela com `esc()` ou `textContent`. Ao criar painel novo, mantenha isso.
- O anfitrião não recebe de volta o estado que publica: qualquer mudança que afete a própria vaga dele (ex.: assumir vaga) precisa atualizar `ME` localmente.

## Problemas conhecidos

- Não testado em computadores físicos diferentes (só clientes no mesmo PC e abas do Edge).
- Espiões da IA se infiltram pouco (aparecem tarde, Diplomacia é nível 3).
