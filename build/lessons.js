// Calcula el desglose y la tabla de variantes para el panel, con el mismo motor.
const fs = require('fs');
const E = require('../src/engine.js');
const S = JSON.parse(fs.readFileSync(process.argv[2]));   // muestra: 3 h, 4 monedas
const V = JSON.parse(fs.readFileSync(process.argv[3]));   // validación: 5 h antes, BEAT y JOB
const base = { capitalMxn:1000, phantomOn:true, rentRecover:true, top10On:false, goalOn:true, giveBackOn:true, maxLossOn:true };
const run = (D, x) => E.run(D, Object.assign({}, base, x), true);
const r2 = v => Math.round(v * 100) / 100;
const zero = { phantomOn:false, slipPct:0, poolFeeMult:0, baseFeeSol:0, priorityFeeSol:0, rentSol:0, bitsoTakerPct:0, bitsoSolWithdraw:0, solMxnBid:1142.30 };
const bitso = Object.assign({}, zero, { bitsoTakerPct:0.78, bitsoSolWithdraw:0.00078, solMxnBid:1141.48 });
const pool = Object.assign({}, bitso, { poolFeeMult:1 });
const slip = Object.assign({}, pool, { slipPct:0.5 });
const net = Object.assign({}, slip, { baseFeeSol:0.000005, priorityFeeSol:0.0001, rentSol:0.00203928 });
const steps = [['La técnica sola, sin ningún costo', zero], ['Bitso: comprar y vender SOL', bitso], ['Comisión de los pools', pool],
  ['Slippage', slip], ['Red de Solana y depósitos', net], ['Comisión de Phantom', {}]];
let prev = 1000; const breakdown = [];
for (const [n, x] of steps) { const v = run(S, x).exit.mxn; breakdown.push([n, r2(v - prev)]); prev = v; }
const PRUDENT = { trendOn:true, phantomPct:0.5, cooldownMin:15, maxOpen:2, sizePct:5 };
const VARS = [
  ['Como el video', {}, ''],
  ['Swap en Jupiter (hasta 0.5%) en vez de Phantom', { phantomPct:0.5 }, 'general'],
  ['Compras más chicas, 5% en vez de 10%', { sizePct:5 }, 'general'],
  ['Comprar solo si subió en la última hora', { trendOn:true }, 'mixto'],
  ['Esperar 15 min para recomprar', { cooldownMin:15 }, 'mixto'],
  ['Máximo 2 posiciones', { maxOpen:2 }, 'mixto'],
  ['Stop −15% y trailing tras +25%', { hardStopPct:15, trailActPct:25, trailPct:12 }, 'sobreajuste'],
  ['Compras más grandes, 20%', { sizePct:20 }, 'general'],
  ['Prudente: subida 1 h + Jupiter + espera 15 + máx 2 + 5%', PRUDENT, 'general'],
  ['Máximo 5 compras en total', { maxBuys:5 }, 'mixto'],
  ['No recomprar un token que tocó su stop', { noRebuyAfterStop:true }, 'mixto'],
  ['Comprar solo si subió más del doble del costo', { edgeMult:2 }, 'mixto'],
  ['Una posición a la vez y solo salen los límites (−8% o trailing)', { maxOpen:1 }, 'mixto'],
  ['Stop confirmado con el cierre de la vela', { stopOnClose:true }, 'sobreajuste'],
  ['Esperar 10 min antes del stop (salvo caída de −25%)', { stopOnClose:true, minHoldMin:10 }, 'sobreajuste'],
  ['Operar menos y esperar confirmación, todo junto', { maxBuys:5, noRebuyAfterStop:true, edgeMult:2, stopConfirmN:2, minHoldMin:10 }, 'mixto'],
  ['No operar (solo entrar y salir)', { maxOpen:1, minVol1h:1e9 }, 'ref'],
];
const variants = VARS.map(([n, x, tag]) => {
  const a = run(S, x), b = run(V, x);
  return { name: n, tag, s: r2(a.exit.mxn), sT: a.trades.length, v: r2(b.exit.mxn), vT: b.trades.length };
});
// Costo de una operación completa con el tamaño del video (10% del saldo inicial), en cada moneda.
const P0 = E.cleanParams(base), sz = run(S, {}).startEqUsd * 0.10, rts = [];
for (const D of [S, V]) for (const T of E.prepare(D)) rts.push(E.roundTripPct(T, T.lastPrice, sz, P0, P0.rentSol));
const roundTrip = { min: r2(Math.min(...rts)), max: r2(Math.max(...rts)), sizeUsd: r2(sz) };
const out = { breakdown, sampleFinal: r2(prev), variants, prudent: PRUDENT, roundTrip };
fs.writeFileSync(process.argv[4], JSON.stringify(out));
console.log(JSON.stringify(out, null, 1));
