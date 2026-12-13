const E = require('../src/engine.js');
const D = JSON.parse(require('fs').readFileSync(__dirname + '/data.json'));
const base = {capitalMxn:1000, phantomOn:true, rentRecover:true, top10On:false, goalOn:true, giveBackOn:true, maxLossOn:true};
for (const [label, extra] of [['default',{}],['sin top10',{top10On:false}],['sin phantom',{phantomOn:false, top10On:false}]]) {
  for (const rules of [true,false]) {
    const r = E.run(D, Object.assign({}, base, extra), rules);
    console.log(label, rules?'con':'sin', 'start', r.startEqUsd.toFixed(2), 'final', r.finalEqUsd.toFixed(2), 'mxn', r.exit.mxn.toFixed(2), 'trades', r.trades.length, r.wins+'/'+r.losses, 'open', r.openAtEnd.map(o=>o.sym).join(','), 'halt', r.halted && r.halted.reason, 'fees', JSON.stringify(Object.fromEntries(Object.entries(r.fees).map(([k,v])=>[k,+v.toFixed(3)]))));
  }
}
const r = E.run(D, Object.assign({}, base, {top10On:false}), true);
r.log.slice(0,40).forEach(l=>console.log(l.i, l.agent, l.msg));
console.log('noTrade', r.exitNoTrade.mxn.toFixed(2), r.ramp);
