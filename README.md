# Coroas de Ladrilho

Estratégia por turnos no navegador: vikings, romanos, astecas, persas e chineses disputam a mesma ilha.

## Jogar na rede local

1. Instale o [Node.js](https://nodejs.org) (versão 18 ou mais nova) no computador que vai hospedar.
2. Nesta pasta, rode `npm install` (só na primeira vez) e depois `npm start`.
   Para escolher a porta: `PORT=8082 npm start` (no PowerShell: `$env:PORT=8082; npm start`).
3. O terminal mostra o endereço para os colegas, algo como `http://192.168.0.10:8080`. Todos abrem esse endereço no navegador, na mesma rede.
4. Se o Windows perguntar, permita o acesso do Node.js em rede privada.

A partida em andamento é salva em `sala-salva.json`. Se o servidor for reiniciado, o anfitrião pode retomá-la na sala.

## Segurança

O servidor foi feito para a **rede local**. Não o exponha na internet (não abra a porta no roteador): ele não tem contas de usuário.

- **Senha da sala:** em rede compartilhada (escola, trabalho, Wi-Fi público), suba com senha para que só os colegas entrem:
  `SENHA=minhasenha npm start` (no PowerShell: `$env:SENHA="minhasenha"; npm start`). O jogo pede a senha ao entrar.
- **Só neste computador:** `HOST=127.0.0.1 npm start` faz o servidor escutar apenas localmente.
- O anfitrião confere cada ação: ninguém joga pela vaga de outro, e só o anfitrião publica o estado da partida.
- O servidor limita conexões (40) e mensagens por pessoa, valida as configurações da sala e envia cabeçalhos de proteção (CSP, anti-iframe).

`npm run test:security` verifica essas proteções.

## Jogar sozinho ou no mesmo computador

Abra `index.html` direto no navegador, ou use o mesmo endereço do servidor e escolha "Neste computador".

## Desenvolvimento

O código fica em `src/` e o `index.html` é gerado por `npm run build`. Veja `CLAUDE.md` para a estrutura e os comandos de teste.
