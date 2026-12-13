var Engine = (function () {
  "use strict";

  // PumpSwap, pools canónicos cotizados en SOL. [desde, hasta, % total]. pump.fun/docs/fees
  var TIERS = [
    [0, 420, 1.25], [420, 1470, 1.20], [1470, 2460, 1.15], [2460, 3440, 1.10],
    [3440, 4420, 1.05], [4420, 9820, 1.00], [9820, 14740, 0.95], [14740, 19650, 0.90],
    [19650, 24560, 0.85], [24560, 29470, 0.80], [29470, 34380, 0.75], [34380, 39300, 0.70],
    [39300, 44210, 0.65], [44210, 49120, 0.60], [49120, 54030, 0.55], [54030, 58940, 0.525],
    [58940, 63860, 0.50], [63860, 68770, 0.475], [68770, 73681, 0.45], [73681, 78590, 0.425],
    [78590, 83500, 0.40], [83500, 88400, 0.375], [88400, 93330, 0.35], [93330, 98240, 0.325],
    [98240, Infinity, 0.30]
  ];

  function pumpFeePct(mcapSol) {
    for (var i = 0; i < TIERS.length; i++) {
      if (mcapSol < TIERS[i][1]) return TIERS[i][2];
    }
    return 0.30;
  }

  function num(v, lo, hi, def) {
    var n = Number(v);
    if (!isFinite(n)) return def;
    return Math.min(hi, Math.max(lo, n));
  }

  // Limpia y acota cada parámetro para que un valor raro no rompa el cálculo.
  function cleanParams(p) {
    return {
      capitalMxn: num(p.capitalMxn, 100, 1000000, 1000),
      solMxnAsk: num(p.solMxnAsk, 1, 1e6, 1142.30),
      solMxnBid: num(p.solMxnBid, 1, 1e6, 1141.48),
      solUsd: num(p.solUsd, 1, 1e5, 57.59),
      usdMxn: num(p.usdMxn, 1, 1000, 19.83),
      bitsoTakerPct: num(p.bitsoTakerPct, 0, 5, 0.78),
      bitsoSolWithdraw: num(p.bitsoSolWithdraw, 0, 1, 0.00078),
      speiOutMxn: num(p.speiOutMxn, 0, 1000, 0),
      baseFeeSol: num(p.baseFeeSol, 0, 0.01, 0.000005),
      priorityFeeSol: num(p.priorityFeeSol, 0, 0.05, 0.0001),
      phantomOn: !!p.phantomOn,
      phantomPct: num(p.phantomPct, 0, 5, 0.85),
      slipPct: num(p.slipPct, 0, 20, 0.5),
      rentSol: num(p.rentSol, 0, 0.01, 0.00203928),
      rentRecover: !!p.rentRecover,
      minVol1h: num(p.minVol1h, 0, 1e9, 40000),
      top10On: !!p.top10On,
      top10Max: num(p.top10Max, 1, 100, 25),
      sizePct: num(p.sizePct, 1, 100, 10),
      hardStopPct: num(p.hardStopPct, 0.5, 90, 8),
      trailActPct: num(p.trailActPct, 0.5, 500, 15),
      trailPct: num(p.trailPct, 0.5, 90, 10),
      cooldownMin: Math.round(num(p.cooldownMin, 0, 120, 0)),
      maxOpen: Math.round(num(p.maxOpen, 1, 10, 5)),
      goalOn: !!p.goalOn,
      goalPct: num(p.goalPct, 1, 10000, 100),
      giveBackOn: !!p.giveBackOn,
      giveBackPct: num(p.giveBackPct, 1, 100, 50),
      giveBackMinGainPct: num(p.giveBackMinGainPct, 0, 1000, 10),
      maxLossOn: !!p.maxLossOn,
      maxLossPct: num(p.maxLossPct, 1, 100, 30),
      poolFeeMult: num(p.poolFeeMult === undefined ? 1 : p.poolFeeMult, 0, 1, 1),
      trendOn: !!p.trendOn,
      trendMin: Math.round(num(p.trendMin, 5, 240, 60)),
      // Menos operaciones (0 o false = apagado, igual que antes)
      maxBuys: Math.round(num(p.maxBuys, 0, 1000, 0)),
      noRebuyAfterStop: !!p.noRebuyAfterStop,
      edgeMult: num(p.edgeMult, 0, 20, 0),
      // Esperar confirmación antes de salir por el stop fijo
      stopOnClose: !!p.stopOnClose,
      stopConfirmN: Math.round(num(p.stopConfirmN, 1, 30, 1)),
      minHoldMin: Math.round(num(p.minHoldMin, 0, 240, 0)),
      panicStopPct: num(p.panicStopPct, 1, 90, 25)
    };
  }

  // Entrada: MXN por SPEI a Bitso, compra SOL/MXN al precio de venta (ask) como taker, retiro de SOL a Phantom.
  function onRamp(P) {
    var feeMxn = P.capitalMxn * P.bitsoTakerPct / 100;
    var solBought = (P.capitalMxn - feeMxn) / P.solMxnAsk;
    var solArrive = Math.max(0, solBought - P.bitsoSolWithdraw);
    return {
      feeMxn: feeMxn,
      solBought: solBought,
      withdrawSol: P.bitsoSolWithdraw,
      solArrive: solArrive,
      usdArrive: solArrive * P.solUsd,
      mxnLost: P.capitalMxn - solArrive * P.solMxnBid
    };
  }

  // Salida: enviar SOL de Phantom a Bitso, vender SOL/MXN al precio de compra (bid) como taker, retiro por SPEI.
  function offRamp(P, sol) {
    var sendFee = P.baseFeeSol + P.priorityFeeSol;
    var solAtBitso = Math.max(0, sol - sendFee);
    var gross = solAtBitso * P.solMxnBid;
    var fee = gross * P.bitsoTakerPct / 100;
    return {
      sendFeeSol: sendFee,
      grossMxn: gross,
      feeMxn: fee,
      speiMxn: P.speiOutMxn,
      mxn: Math.max(0, gross - fee - P.speiOutMxn)
    };
  }

  function prepare(DATA) {
    var n = DATA.minutes;
    var W = Math.max(1, Math.round(3600 / DATA.step));
    return DATA.tokens.map(function (tk) {
      var byIdx = new Array(n);
      var vol = new Array(n);
      for (var i = 0; i < n; i++) { byIdx[i] = null; vol[i] = 0; }
      tk.candles.forEach(function (c) {
        var idx = Math.round((c[0] - DATA.firstTs) / DATA.step);
        if (idx >= 0 && idx < n) {
          byIdx[idx] = { o: c[1], h: c[2], l: c[3], c: c[4], v: c[5] };
          vol[idx] = c[5];
        }
      });
      // volumen móvil de 60 velas (1 h), incluido el minuto actual
      var vol1h = new Array(n), acc = 0;
      for (var j = 0; j < n; j++) {
        acc += vol[j];
        if (j >= W) acc -= vol[j - W];
        vol1h[j] = acc;
      }
      // último precio conocido en cada minuto
      var last = new Array(n), lp = null;
      for (var k = 0; k < n; k++) {
        if (byIdx[k]) lp = byIdx[k].c;
        last[k] = lp;
      }
      var lastPrice = null;
      for (var m = n - 1; m >= 0 && lastPrice === null; m--) if (byIdx[m]) lastPrice = byIdx[m].c;
      return { meta: tk, candle: byIdx, vol1h: vol1h, last: last, lastPrice: lastPrice };
    });
  }

  function reserveAt(T, price) {
    // Pool de producto constante: el lado en SOL crece con la raíz del precio.
    return T.meta.reserveUsd * Math.sqrt(price / T.lastPrice);
  }

  function mcapSolAt(T, price, P) {
    return T.meta.fdvUsd * (price / T.lastPrice) / P.solUsd;
  }

  function quoteBuy(T, price, usdIn, P) {
    var ph = P.phantomOn ? P.phantomPct / 100 : 0;
    var pf = pumpFeePct(mcapSolAt(T, price, P)) / 100 * P.poolFeeMult;
    var phantomUsd = usdIn * ph;
    var afterPh = usdIn - phantomUsd;
    var protoUsd = afterPh * pf;
    var a = afterPh - protoUsd;
    var Y = reserveAt(T, price) / 2;
    var tokensIdeal = a / price;
    var tokens = tokensIdeal * Y / (Y + a) * (1 - P.slipPct / 100);
    return {
      tokens: tokens, phantomUsd: phantomUsd, protoUsd: protoUsd, feePct: pf * 100,
      slipUsd: (tokensIdeal - tokens) * price
    };
  }

  // Costo de una operación completa (comprar y vender al mismo precio), en % del monto.
  function roundTripPct(T, price, usd, P, rentSol) {
    var netSol = P.baseFeeSol + P.priorityFeeSol;
    var b = quoteBuy(T, price, usd, P);
    var sl = quoteSell(T, price, b.tokens, P);
    var lost = usd - sl.usd + 2 * netSol * P.solUsd + (P.rentRecover ? 0 : (rentSol || 0) * P.solUsd);
    return lost / usd * 100;
  }

  function quoteSell(T, price, qty, P) {
    var ph = P.phantomOn ? P.phantomPct / 100 : 0;
    var g = qty * price;
    var Y = reserveAt(T, price) / 2;
    var out = g * Y / (Y + g) * (1 - P.slipPct / 100);
    var slipUsd = g - out;
    var pf = pumpFeePct(mcapSolAt(T, price, P)) / 100 * P.poolFeeMult;
    var protoUsd = out * pf;
    out -= protoUsd;
    var phantomUsd = out * ph;
    out -= phantomUsd;
    return { usd: out, phantomUsd: phantomUsd, protoUsd: protoUsd, slipUsd: slipUsd, feePct: pf * 100 };
  }

  function run(DATA, rawParams, useRules) {
    var P = cleanParams(rawParams);
    var toks = prepare(DATA);
    var n = DATA.minutes;
    var start = DATA.replayStart;
    var netSol = P.baseFeeSol + P.priorityFeeSol;
    var solReserve = 0.003; // SOL que se deja para comisiones de red

    var ramp = onRamp(P);
    var sol = ramp.solArrive;
    var baseEq = ramp.usdArrive;
    var positions = [];
    var accountOpen = {};
    var lastExit = {};
    var trades = [];
    var fills = [];
    var log = [];
    var eqSeries = [];
    var snaps = [];
    var counts = { scout: 0, filter: 0, filterPass: 0, analyst: 0, executor: 0, risk: 0, logger: 0 };
    var fees = { phantomUsd: 0, protoUsd: 0, networkUsd: 0, rentUsd: 0, slipUsd: 0 };
    var filterState = {};
    var lastRank = "";
    var peakEq = baseEq;
    var halted = null;
    var confirmMode = P.stopOnClose || P.stopConfirmN > 1 || P.minHoldMin > 0;
    var buys = 0;
    var stoppedOut = {};
    var lastEdgeLog = {};

    function L(i, agent, sym, msg) {
      log.push({ i: i, agent: agent, sym: sym, msg: msg });
      counts.logger++;
    }

    function rentValueUsd() {
      if (!P.rentRecover) return 0;
      var k = 0;
      for (var s in accountOpen) if (accountOpen[s]) k++;
      return k * Math.max(0, P.rentSol - P.baseFeeSol) * P.solUsd;
    }

    function equityAt(i) {
      var eq = sol * P.solUsd;
      positions.forEach(function (pos) {
        var T = toks[pos.t];
        var px = T.last[i];
        if (px) eq += quoteSell(T, px, pos.qty, P).usd - netSol * P.solUsd;
      });
      return eq + rentValueUsd();
    }

    function sell(i, pos, price, reason) {
      var T = toks[pos.t];
      var q = quoteSell(T, price, pos.qty, P);
      sol += q.usd / P.solUsd - netSol;
      fees.phantomUsd += q.phantomUsd;
      fees.protoUsd += q.protoUsd;
      fees.slipUsd += q.slipUsd;
      fees.networkUsd += netSol * P.solUsd;
      var proceeds = q.usd - netSol * P.solUsd;
      var pnl = proceeds - pos.costUsd;
      var tr = {
        sym: T.meta.sym, iIn: pos.iIn, iOut: i, pIn: pos.entry, pOut: price,
        costUsd: pos.costUsd, proceedsUsd: proceeds, pnlUsd: pnl,
        movePct: (price / pos.entry - 1) * 100, reason: reason
      };
      trades.push(tr);
      fills.push({ i: i, sym: T.meta.sym, side: "sell", price: price, usd: proceeds, pnl: pnl, reason: reason });
      lastExit[T.meta.sym] = i;
      if (reason === "stop" || reason === "pánico") stoppedOut[T.meta.sym] = true;
      counts.executor++;
      L(i, "executor", T.meta.sym, "Vende " + T.meta.sym + " a " + fmtPx(price) + " (" + signPct(tr.movePct) + " de precio). Resultado neto " + signUsd(pnl) + " tras comisiones.");
    }

    for (var i = start; i < n; i++) {
      // Risk: stops sobre las posiciones abiertas
      var still = [];
      for (var pi = 0; pi < positions.length; pi++) {
        var pos = positions[pi];
        var T = toks[pos.t];
        var c = T.candle[i];
        if (!c) { still.push(pos); continue; }
        var hard = pos.entry * (1 - P.hardStopPct / 100);
        var trail = pos.trailOn ? pos.peak * (1 - P.trailPct / 100) : -Infinity;
        var level = Math.max(hard, trail);
        var why = trail >= hard ? "trailing" : "stop";
        if (confirmMode && why === "stop") {
          // Espera: el stop fijo solo cuenta con velas cerradas, tras el tiempo mínimo,
          // salvo una caída extrema (stop de pánico) que vende de inmediato.
          var panic = pos.entry * (1 - P.panicStopPct / 100);
          if (c.l <= panic) {
            counts.risk++;
            L(i, "risk", T.meta.sym, "Caída extrema de -" + P.panicStopPct + "% en " + T.meta.sym + ": vende sin esperar confirmación.");
            sell(i, pos, Math.min(c.o, panic), "pánico");
            continue;
          }
          var heldMin = (i - pos.iIn) * DATA.step / 60;
          if (heldMin >= P.minHoldMin && c.c <= hard) pos.below = (pos.below || 0) + 1;
          else pos.below = 0;
          if (pos.below >= P.stopConfirmN) {
            counts.risk++;
            L(i, "risk", T.meta.sym, T.meta.sym + " cerró bajo el stop de -" + P.hardStopPct + "% " + pos.below + " vela(s) seguidas: vende al cierre.");
            sell(i, pos, c.c, "stop");
            continue;
          }
          if (c.h > pos.peak) pos.peak = c.h;
          if (!pos.trailOn && pos.peak >= pos.entry * (1 + P.trailActPct / 100)) {
            pos.trailOn = true;
            counts.risk++;
            L(i, "risk", T.meta.sym, T.meta.sym + " llegó a +" + P.trailActPct + "%. Se activa el trailing stop a " + P.trailPct + "% bajo el máximo.");
          }
          still.push(pos);
          continue;
        }
        if (c.o <= level) {
          counts.risk++;
          L(i, "risk", T.meta.sym, (why === "stop" ? "Stop de -" + P.hardStopPct + "%" : "Trailing stop") + " en " + T.meta.sym + ": la vela abrió por debajo, sale al precio de apertura.");
          sell(i, pos, c.o, why);
          continue;
        }
        if (c.l <= level) {
          counts.risk++;
          L(i, "risk", T.meta.sym, (why === "stop" ? "Stop de -" + P.hardStopPct + "%" : "Trailing stop a " + P.trailPct + "% bajo el máximo") + " en " + T.meta.sym + ".");
          sell(i, pos, level, why);
          continue;
        }
        if (c.h > pos.peak) pos.peak = c.h;
        if (!pos.trailOn && pos.peak >= pos.entry * (1 + P.trailActPct / 100)) {
          pos.trailOn = true;
          counts.risk++;
          L(i, "risk", T.meta.sym, T.meta.sym + " llegó a +" + P.trailActPct + "%. Se activa el trailing stop a " + P.trailPct + "% bajo el máximo.");
        }
        if (pos.trailOn) {
          var lvl2 = pos.peak * (1 - P.trailPct / 100);
          if (c.c <= lvl2) {
            counts.risk++;
            L(i, "risk", T.meta.sym, "Trailing stop en " + T.meta.sym + " al cierre de la vela.");
            sell(i, pos, c.c, "trailing");
            continue;
          }
        }
        still.push(pos);
      }
      positions = still;

      // Reglas de saldo
      var eq = equityAt(i);
      if (eq > peakEq) peakEq = eq;
      if (useRules && !halted) {
        var gain = (eq / baseEq - 1) * 100;
        var peakGain = (peakEq / baseEq - 1) * 100;
        var reason = null;
        if (P.goalOn && gain >= P.goalPct) reason = "Meta alcanzada: el saldo subió " + gain.toFixed(1) + "%. Se vende todo y se deja de operar.";
        else if (P.giveBackOn && peakGain >= P.giveBackMinGainPct && (eq - baseEq) <= (peakEq - baseEq) * (1 - P.giveBackPct / 100))
          reason = "Ya se había ganado " + peakGain.toFixed(1) + "% y se devolvió el " + P.giveBackPct + "% de esa ganancia. Se vende todo y se deja de operar.";
        else if (P.maxLossOn && gain <= -P.maxLossPct) reason = "Pérdida máxima: el saldo bajó " + (-gain).toFixed(1) + "%. Se vende todo y se deja de operar.";
        if (reason) {
          halted = { i: i, reason: reason };
          L(i, "logger", "", reason);
          positions.slice().forEach(function (pos2) {
            var px = toks[pos2.t].last[i];
            if (px) sell(i, pos2, px, "regla");
          });
          positions = [];
          eq = equityAt(i);
        }
      }

      if (!halted) {
        // Scout
        var seen = [];
        toks.forEach(function (T2, ti) { if (T2.candle[i]) seen.push(ti); });
        counts.scout += seen.length;
        if ((i - start) % Math.max(1, Math.round(900 / DATA.step)) === 0) L(i, "scout", "", "Revisa los pools en tendencia: " + seen.length + " con vela en este minuto.");

        // Filter
        var passed = [];
        seen.forEach(function (ti) {
          var T3 = toks[ti], m = T3.meta, why2 = [], codes = [];
          if (T3.vol1h[i] < P.minVol1h) codes.push("vol");
          if (m.mintRevoked !== true) codes.push("mint");
          if (!m.lpCanonical) codes.push("lp");
          if (P.top10On && !(m.top10 <= P.top10Max)) codes.push("top");
          var trendChg = null;
          if (P.trendOn) {
            var back = Math.max(1, Math.round(P.trendMin * 60 / DATA.step)), pc = null;
            for (var b = i - back; b >= Math.max(0, i - 2 * back); b--) if (T3.candle[b]) { pc = T3.candle[b].c; break; }
            if (pc === null) codes.push("trendna");
            else { trendChg = (T3.candle[i].c / pc - 1) * 100; if (trendChg <= 0) codes.push("trend"); }
          }
          if (T3.vol1h[i] < P.minVol1h) why2.push("volumen 1h de " + fmtUsd0(T3.vol1h[i]) + ", menor a " + fmtUsd0(P.minVol1h));
          if (m.mintRevoked === false) why2.push("el creador todavía puede crear más tokens");
          else if (m.mintRevoked !== true) why2.push("todavía no se revisa si el mint está revocado");
          if (!m.lpCanonical) why2.push("la liquidez no está quemada ni bloqueada");
          if (P.top10On && typeof m.top10 === "number" && m.top10 > P.top10Max) why2.push("los 10 mayores dueños tienen " + m.top10.toFixed(1) + "%");
          else if (P.top10On && typeof m.top10 !== "number") why2.push("todavía no hay datos de los mayores dueños");
          if (P.trendOn && trendChg === null) why2.push("no hay precio de hace " + P.trendMin + " min para ver la tendencia");
          else if (P.trendOn && trendChg <= 0) why2.push("va a la baja: " + trendChg.toFixed(1) + "% en " + P.trendMin + " min");
          counts.filter++;
          var key = codes.join(",") || "ok";
          if (filterState[m.sym] !== key) {
            filterState[m.sym] = key;
            L(i, "filter", m.sym, why2.length ? "Descarta " + m.sym + ": " + why2.join("; ") + "." : m.sym + " pasa los filtros (volumen 1h " + fmtUsd0(T3.vol1h[i]) + ").");
          }
          if (!why2.length) { passed.push(ti); counts.filterPass++; }
        });

        // Analyst
        passed.sort(function (a, b) { return toks[b].vol1h[i] - toks[a].vol1h[i]; });
        var rank = passed.map(function (ti) { return toks[ti].meta.sym; }).join(" > ");
        if (rank !== lastRank) {
          counts.analyst++;
          L(i, "analyst", "", rank ? "Orden por volumen 1h: " + rank + "." : "Ningún token pasa los filtros por ahora.");
          lastRank = rank;
        }

        // Executor
        passed.forEach(function (ti) {
          var T4 = toks[ti], m = T4.meta;
          if (positions.length >= P.maxOpen) return;
          for (var q = 0; q < positions.length; q++) if (positions[q].t === ti) return;
          if (lastExit[m.sym] !== undefined && i - lastExit[m.sym] < Math.max(1, Math.ceil(P.cooldownMin * 60 / DATA.step))) return;
          if (P.maxBuys && buys >= P.maxBuys) return;
          if (P.noRebuyAfterStop && stoppedOut[m.sym]) return;
          var price = T4.candle[i].c;
          var eqNow = equityAt(i);
          var size = eqNow * P.sizePct / 100;
          var rent = accountOpen[m.sym] ? 0 : P.rentSol;
          var maxUsd = (sol - netSol - rent - solReserve) * P.solUsd;
          if (maxUsd < 1) {
            L(i, "executor", m.sym, "No compra " + m.sym + ": no queda SOL suficiente para el tamaño y las comisiones.");
            return;
          }
          if (size > maxUsd) size = maxUsd;
          if (P.edgeMult > 0) {
            // Movimiento esperado: lo que subió en la última hora. Debe superar el costo de ida y vuelta.
            var cost = roundTripPct(T4, price, size, P, rent);
            var bk = Math.max(1, Math.round(3600 / DATA.step)), pc2 = null;
            for (var b2 = i - bk; b2 >= Math.max(0, i - 2 * bk); b2--) if (T4.candle[b2]) { pc2 = T4.candle[b2].c; break; }
            var mv = pc2 === null ? null : (price / pc2 - 1) * 100;
            if (mv === null || mv < cost * P.edgeMult) {
              if (lastEdgeLog[m.sym] !== i - 1) L(i, "executor", m.sym, "No compra " + m.sym + ": subió " + (mv === null ? "?" : mv.toFixed(1) + "%") + " en 1 h y la operación completa cuesta " + cost.toFixed(1) + "%.");
              lastEdgeLog[m.sym] = i;
              return;
            }
          }
          buys++;
          var qb = quoteBuy(T4, price, size, P);
          sol -= size / P.solUsd + netSol + rent;
          if (rent) { accountOpen[m.sym] = true; fees.rentUsd += rent * P.solUsd; }
          fees.phantomUsd += qb.phantomUsd;
          fees.protoUsd += qb.protoUsd;
          fees.slipUsd += qb.slipUsd;
          fees.networkUsd += netSol * P.solUsd;
          positions.push({ t: ti, qty: qb.tokens, entry: price, peak: price, trailOn: false, iIn: i, costUsd: size + netSol * P.solUsd });
          counts.executor++;
          fills.push({ i: i, sym: m.sym, side: "buy", price: price, usd: size });
          L(i, "executor", m.sym, "Compra " + m.sym + " por " + fmtUsd2(size) + " (" + P.sizePct + "% del saldo) a " + fmtPx(price) + ". Comisión del pool " + qb.feePct.toFixed(2) + "%" + (rent ? ", más el depósito de la cuenta del token" : "") + ".");
        });
      }

      eq = equityAt(i);
      eqSeries.push(eq);
      snaps.push({
        counts: Object.assign({}, counts),
        fees: Object.assign({}, fees),
        nTrades: trades.length,
        open: positions.map(function (pz) {
          var Tz = toks[pz.t];
          return { sym: Tz.meta.sym, entry: pz.entry, now: Tz.last[i], trailOn: pz.trailOn };
        })
      });
    }

    var openAtEnd = positions.map(function (pos) {
      var T = toks[pos.t];
      return { sym: T.meta.sym, iIn: pos.iIn, entry: pos.entry, now: T.last[n - 1] };
    });
    var finalEq = eqSeries[eqSeries.length - 1];
    var wins = trades.filter(function (t) { return t.pnlUsd > 0; }).length;
    var rentLost = P.rentRecover ? 0 : fees.rentUsd;
    return {
      params: P,
      ramp: ramp,
      startEqUsd: baseEq,
      eqSeries: eqSeries,
      snaps: snaps,
      finalEqUsd: finalEq,
      exit: offRamp(P, finalEq / P.solUsd),
      exitNoTrade: offRamp(P, ramp.solArrive),
      trades: trades,
      fills: fills,
      wins: wins,
      losses: trades.length - wins,
      openAtEnd: openAtEnd,
      fees: fees,
      rentLostUsd: rentLost,
      counts: counts,
      log: log,
      halted: halted
    };
  }

  function fmtPx(v) { return "$" + Number(v).toPrecision(4); }
  function fmtUsd0(v) { return "$" + Math.round(v).toLocaleString("en-US"); }
  function fmtUsd2(v) { return "$" + v.toFixed(2); }
  function signPct(v) { return (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%"; }
  // \u2060 (unión de palabras) evita que el renglón se parta entre el signo y "$" en pantallas angostas.
  function signUsd(v) { return (v >= 0 ? "+" : "−") + "\u2060$" + Math.abs(v).toFixed(2); }

  return { run: run, prepare: prepare, roundTripPct: roundTripPct, onRamp: onRamp, offRamp: offRamp, pumpFeePct: pumpFeePct, cleanParams: cleanParams, TIERS: TIERS };
})();
if (typeof module !== "undefined") module.exports = Engine;
