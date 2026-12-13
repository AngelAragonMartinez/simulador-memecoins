const E = require('../src/engine.js');
const D = JSON.parse(require('fs').readFileSync(process.argv[2] || __dirname + '/data.json'));
const base = { capitalMxn:1000, phantomOn:true, rentRecover:true, top10On:false, goalOn:true, giveBackOn:true, maxLossOn:true };
const run = (x, rules=true) => E.run(D, Object.assign({}, base, x), rules);
const fin = r => r.exit.mxn;
// 1) Desglose: quitar todo y añadir costos uno por uno
const zero = { phantomOn:false, slipPct:0, poolFeeMult:0, baseFeeSol:0, priorityFeeSol:0, rentSol:0, bitsoTakerPct:0, bitsoSolWithdraw:0, solMxnBid:1142.30 };
const steps = [
  ['Estrategia sola, sin ningún costo', zero],
  ['+ entrar y salir por Bitso', Object.assign({}, zero, { bitsoTakerPct:0.78, bitsoSolWithdraw:0.00078, solMxnBid:1141.48 })],
  ['+ comisión del pool', Object.assign({}, zero, { bitsoTakerPct:0.78, bitsoSolWithdraw:0.00078, solMxnBid:1141.48, poolFeeMult:1 })],
  ['+ slippage', Object.assign({}, zero, { bitsoTakerPct:0.78, bitsoSolWithdraw:0.00078, solMxnBid:1141.48, poolFeeMult:1, slipPct:0.5 })],
  ['+ red y depósitos', Object.assign({}, zero, { bitsoTakerPct:0.78, bitsoSolWithdraw:0.00078, solMxnBid:1141.48, poolFeeMult:1, slipPct:0.5, baseFeeSol:0.000005, priorityFeeSol:0.0001, rentSol:0.00203928 })],
  ['+ Phantom 0.85%', {}],
];
let prev = 1000;
for (const [n, x] of steps) { const r = run(x); console.log(n.padEnd(36), fin(r).toFixed(2), (fin(r)-prev).toFixed(2), 'trades', r.trades.length); prev = fin(r); }
// 2) Stops: qué pasó después
const r0 = run({});
const toks = E.prepare(D);
const bySym = {}; toks.forEach(t => bySym[t.meta.sym] = t);
let stops = 0, recovered = 0, wouldWin = 0;
for (const t of r0.trades) {
  const T = bySym[t.sym];
  const after = []; for (let i = t.iOut + 1; i <= Math.min(T.last.length - 1, t.iOut + 30); i++) if (T.candle[i]) after.push(T.candle[i].h);
  const maxAfter = Math.max(...after);
  if (t.reason === 'stop') { stops++; if (maxAfter >= t.pIn) recovered++; if (maxAfter >= t.pIn * 1.15) wouldWin++; }
  console.log(t.sym.padEnd(7), t.reason.padEnd(9), 'held', String(t.iOut - t.iIn).padStart(3), 'min', 'move', t.movePct.toFixed(1).padStart(6), '% net MXN', (t.pnlUsd*19.83).toFixed(2).padStart(7), 'max next30 vs entry', ((maxAfter/t.pIn-1)*100).toFixed(1));
}
console.log('stops', stops, 'volvió a la entrada en 30 min', recovered, 'llegó a +15% en 30 min', wouldWin);
const tradeGross = r0.trades.reduce((a,t)=>a+t.pnlUsd,0)*19.83;
console.log('neto cerradas MXN', tradeGross.toFixed(2), 'abiertas al final', r0.openAtEnd.map(o=>o.sym+' '+((o.now/o.entry-1)*100).toFixed(1)).join(', '));
// 3) Variantes
const V = [
  ['Como el video', {}],
  ['Swap en Jupiter (0.5%) en vez de Phantom', { phantomPct:0.5 }],
  ['Stop -15%, trailing tras +25% a 12%', { hardStopPct:15, trailActPct:25, trailPct:12 }],
  ['Espera 15 min para recomprar', { cooldownMin:15 }],
  ['Máx 2 posiciones', { maxOpen:2 }],
  ['Filtro top-10 ≤25% y vol ≥80k', { top10On:true, minVol1h:80000 }],
  ['Tamaño 5%', { sizePct:5 }],
  ['Tamaño 20%', { sizePct:20 }],
  ['Combinada: Jupiter + espera 15 + máx 2', { phantomPct:0.5, cooldownMin:15, maxOpen:2 }],
  ['Combinada + stop -15%', { phantomPct:0.5, cooldownMin:15, maxOpen:2, hardStopPct:15, trailActPct:25, trailPct:12 }],
  ['Solo si sube en la última hora', { trendOn:true }],
  ['Sube en 1h + Jupiter + espera 15 + máx 2 + 5%', { trendOn:true, phantomPct:0.5, cooldownMin:15, maxOpen:2, sizePct:5 }],
  ['No operar', { maxOpen:1, minVol1h:1e9 }],
];
for (const [n, x] of V) { const r = run(x); console.log(n.padEnd(42), fin(r).toFixed(2), 'trades', String(r.trades.length).padStart(3), 'win', r.wins+'/'+r.losses, 'fees MXN', ((r.fees.phantomUsd+r.fees.protoUsd+r.fees.networkUsd)*19.83).toFixed(1)); }
