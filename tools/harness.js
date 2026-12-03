// Roda o código do jogo no Node, sem navegador, com um DOM falso mínimo.
// Usado pelos testes: cada contexto é um "navegador" isolado.
'use strict';
const vm = require('vm');
const http = require('http');
const { buildJs } = require('./build.js');

// Objeto que aceita qualquer leitura, escrita ou chamada (substitui elementos do DOM).
function fakeNode() {
  return new Proxy(function () {}, {
    get: (t, k) => {
      if (k === 'style' || k === 'dataset') return {};
      if (k === 'children') return [];
      if (k === 'classList') return { toggle() {}, add() {}, remove() {} };
      if (k === 'querySelectorAll') return () => [];
      if (k === 'getContext') return () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
      if (k === 'clientWidth') return 1280;
      if (k === 'clientHeight') return 800;
      if (k === 'hidden') return true;
      if (k === 'value') return '';
      if (k === Symbol.toPrimitive) return () => '';
      return fakeNode();
    },
    set: () => true,
    apply: () => fakeNode()
  });
}

// EventSource mínimo sobre http.get, para o teste de rede.
function makeEventSource(base) {
  return class {
    constructor(url) {
      this.req = http.get(base + url, res => {
        let buf = '';
        res.on('data', d => {
          buf += d;
          let i;
          while ((i = buf.indexOf('\n\n')) >= 0) {
            const chunk = buf.slice(0, i);
            buf = buf.slice(i + 2);
            for (const line of chunk.split('\n'))
              if (line.startsWith('data: ') && this.onmessage) this.onmessage({ data: line.slice(6) });
          }
        });
      });
      this.req.on('error', () => {});
    }
    close() {
      this.req.destroy();
    }
  };
}

// Expõe ao teste as funções e variáveis globais do jogo.
const EXPOSE = `;globalThis.api={get G(){return G},set G(v){G=v},get ME(){return ME},set ME(v){ME=v},get NET(){return NET},set NET(v){NET=v},
  get aiRunning(){return aiRunning},set localHumans(v){localHumans=v},
  newGame,advance,aiTurn,applyAct,act,endTurnClick,canAct,tileActions,reachable,myUnits,myCities,availTechs,techCost,has,score,
  netConnect,lanStartGame,pack,unpack,UNITS,TECHS,IMP,TASKS,
  draw,refresh,renderDiplo,renderTasks,renderTree,showOver,cam,mkUnit,reocc,T,inb,isWater,claim,trainable};
globalThis.lib=new Proxy({},{get:(t,k)=>typeof k==='string'?eval(k):undefined});`;
// lib.<nome> devolve qualquer função, constante ou variável global do jogo (ex.: lib.calc, lib.G).

function createGame({ base = null, fastTimers = false } = {}) {
  const mem = {};
  const session = {};
  const ctx = {
    console,
    document: { querySelector: () => fakeNode(), querySelectorAll: () => [], createElement: () => fakeNode() },
    addEventListener() {},
    requestAnimationFrame() {},
    innerWidth: 1400,
    devicePixelRatio: 1,
    location: base ? { protocol: 'http:', host: base.replace('http://', '') } : { protocol: 'file:' },
    performance: { now: () => Date.now() },
    setTimeout: fastTimers ? f => (Promise.resolve().then(f), 0) : setTimeout,
    setInterval: fastTimers ? () => 0 : setInterval,
    clearInterval,
    Promise,
    fetch: base ? (u, o) => fetch(base + u, o) : undefined,
    sessionStorage: { getItem: k => session[k] ?? null, setItem: (k, v) => (session[k] = String(v)) },
    localStorage: {
      getItem: k => mem[k] ?? null,
      setItem: (k, v) => (mem[k] = String(v)),
      removeItem: k => delete mem[k]
    },
    JSON,
    Math,
    Date,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Error,
    isNaN,
    Uint8Array,
    Float32Array,
    Int32Array
  };
  if (base) {
    const ES = makeEventSource(base);
    ctx.EventSource = function (u) {
      const e = new ES(u);
      ctx.eventSource = e;
      return e;
    };
  }
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(buildJs() + EXPOSE, ctx, { filename: 'jogo.js' });
  return ctx;
}

module.exports = { createGame };
