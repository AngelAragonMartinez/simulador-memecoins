var Live = (function () {
  "use strict";
  var API = "https://api.geckoterminal.com/api/v2";
  var B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  var SOL_MINT = "So11111111111111111111111111111111111111112";
  // Límite oficial del API sin clave: "~5 calls/min (dynamic, varies by server load)",
  // compartido por IP (docs.coingecko.com/docs/keyless-public-api, leído el 13 dic 2026).
  // Usamos 4 por minuto, separadas 12 s, para quedar por debajo aunque el límite baje.
  var MAX_CALLS_PER_MIN = 4;
  var MIN_GAP_MS = 12000;       // pausa mínima entre dos lecturas
  var TRENDING_EVERY_MS = 300000; // la lista de pools en tendencia se pide cada 5 min
  var INFO_RETRY_MS = 120000;   // si falla la lectura de dueños, se reintenta en 2 min
  var BACKOFF_MIN_MS = 60000;   // tras un 429 o un bloqueo: 1, 2, 4 y hasta 5 min
  var BACKOFF_MAX_MS = 300000;
  var WATCH = 3;
  var FETCH_TIMEOUT_MS = 20000;
  var MAX_WAIT_MS = 45000;      // lo más que una lectura espera su turno

  function addrOf(id) {
    if (typeof id !== "string") return null;
    var a = id.indexOf("solana_") === 0 ? id.slice(7) : id;
    return B58.test(a) ? a : null;
  }
  function fin(v) { var n = Number(v); return isFinite(n) ? n : null; }
  function cleanText(v, max) {
    return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, "").slice(0, max);
  }

  function create(opts) {
    var pools = {};          // dirección del pool -> datos
    var watch = [];          // pools que el Scout sigue ahora
    var calls = [];
    var backoffUntil = 0;
    var startTs = null;
    var lastTickOk = null;
    var rotate = 0;
    var lastCall = 0;
    var lastTrending = -Infinity;
    var backoffMs = BACKOFF_MIN_MS;
    var reading = null;      // qué se está leyendo ahora, para mostrar avance
    function hitLimit() {
      backoffUntil = opts.now() + backoffMs;
      backoffMs = Math.min(BACKOFF_MAX_MS, backoffMs * 2);
    }
    var sleep = opts.sleep || function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    function get(path) {
      var t = opts.now();
      calls = calls.filter(function (x) { return t - x < 60000; });
      if (t < backoffUntil) return Promise.reject(new Error("espera"));
      // Turno de la lectura: 12 s después de la anterior y sin pasar de 4 en cualquier ventana
      // de 60 s. Antes, si el minuto ya tenía lecturas, la página se rendía y el pool se quedaba
      // sin velas nuevas; ahora espera su turno, hasta 45 s como máximo.
      var at = Math.max(t, lastCall + MIN_GAP_MS);
      if (calls.length >= MAX_CALLS_PER_MIN) at = Math.max(at, calls[calls.length - MAX_CALLS_PER_MIN] + 60000);
      if (at - t > MAX_WAIT_MS) return Promise.reject(new Error("limite"));
      calls.push(at);
      var wait = at - t;
      lastCall = at;
      var timer = null;
      function done() { if (timer) { clearTimeout(timer); timer = null; } }
      return sleep(wait).then(function () {
        if (opts.now() < backoffUntil) throw new Error("espera");
        // Si GeckoTerminal no contesta en 20 s, la lectura se cancela para no dejar la página esperando.
        var ctl = typeof AbortController === "function" ? new AbortController() : null;
        timer = ctl ? setTimeout(function () { ctl.abort(); }, FETCH_TIMEOUT_MS) : null;
        return opts.fetch(API + path, {
          method: "GET", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
          headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined
        }).catch(function () {
          // El navegador no deja ver la respuesta (por ejemplo un 429 sin permiso CORS)
          // o no hay internet. Se trata como límite: pausa y luego se reintenta.
          hitLimit();
          throw new Error("bloqueo");
        });
      }).then(function (r) {
        if (r.status === 429) { hitLimit(); throw new Error("429"); }
        if (!r.ok) throw new Error("http " + r.status);
        backoffMs = BACKOFF_MIN_MS;
        return r.text();
      }).then(function (text) {
        done();
        if (text.length > 3000000) throw new Error("respuesta demasiado grande");
        return JSON.parse(text);
      }, function (e) {
        done();
        if (e && e.name === "AbortError") throw new Error("sin respuesta en 20 s");
        throw e;
      });
    }

    function why(e) {
      var m = e && e.message;
      if (m === "429" || m === "bloqueo" || m === "espera" || m === "limite")
        return "GeckoTerminal limitó las lecturas gratuitas";
      return String(m || e).slice(0, 40);
    }

    function parseTrending(json) {
      var inc = {};
      (Array.isArray(json && json.included) ? json.included : []).forEach(function (t) {
        if (t && t.type === "token" && t.attributes) inc[t.id] = t.attributes;
      });
      var out = [];
      (Array.isArray(json && json.data) ? json.data : []).forEach(function (p) {
        if (!p || !p.attributes || !p.relationships) return;
        var a = p.attributes, rel = p.relationships;
        var dex = rel.dex && rel.dex.data && rel.dex.data.id;
        var quote = addrOf(rel.quote_token && rel.quote_token.data && rel.quote_token.data.id);
        var baseId = rel.base_token && rel.base_token.data && rel.base_token.data.id;
        var mint = addrOf(baseId);
        var addr = addrOf(a.address);
        if (dex !== "pumpswap" || quote !== SOL_MINT || !mint || !addr) return;
        var tok = inc[baseId] || {};
        var vol = a.volume_usd || {};
        var rec = {
          pool: addr, mint: mint,
          sym: cleanText(tok.symbol || a.name || "?", 16) || "?",
          name: cleanText(tok.name || "", 32),
          priceUsd: fin(a.base_token_price_usd), reserveUsd: fin(a.reserve_in_usd),
          fdvUsd: fin(a.fdv_usd), mcapUsd: fin(a.market_cap_usd), h1: fin(vol.h1)
        };
        if (rec.priceUsd > 0 && rec.reserveUsd > 0 && rec.fdvUsd > 0 && rec.h1 !== null) out.push(rec);
      });
      return out;
    }

    function upsert(rec) {
      var p = pools[rec.pool];
      if (!p) {
        p = pools[rec.pool] = { pool: rec.pool, mint: rec.mint, sym: rec.sym, name: rec.name,
          top10: null, mintRevoked: null, freezeRevoked: null, infoNextAt: 0, candles: {} };
      }
      p.priceUsd = rec.priceUsd; p.reserveUsd = rec.reserveUsd; p.fdvUsd = rec.fdvUsd; p.h1 = rec.h1;
      p.mcapUsd = rec.mcapUsd > 0 ? rec.mcapUsd : null;
      return p;
    }

    function mergeOhlcv(p, json, lastComplete) {
      var list = json && json.data && json.data.attributes && json.data.attributes.ohlcv_list;
      if (!Array.isArray(list)) return 0;
      var k = 0;
      list.forEach(function (row) {
        if (!Array.isArray(row) || row.length < 6) return;
        var ts = fin(row[0]), o = fin(row[1]), h = fin(row[2]), l = fin(row[3]), c = fin(row[4]), v = fin(row[5]);
        if (ts === null || ts % 60 !== 0 || ts > lastComplete) return;
        if (!(o > 0 && h > 0 && l > 0 && c > 0) || v === null || v < 0) return;
        if (h < Math.max(o, c) || l > Math.min(o, c)) return;
        p.candles[ts] = [ts, o, h, l, c, v];
        k++;
      });
      return k;
    }

    function mergeInfo(p, json) {
      var a = json && json.data && json.data.attributes;
      if (!a) return;
      var top = a.holders && a.holders.distribution_percentage && fin(a.holders.distribution_percentage.top_10);
      p.top10 = top !== null && top >= 0 && top <= 100 ? top : null;
      p.mintRevoked = a.mint_authority === "no" ? true : (a.mint_authority ? false : null);
      p.freezeRevoked = a.freeze_authority === "no" ? true : (a.freeze_authority ? false : null);
    }

    // priority: direcciones de pools con posición abierta, que se revisan primero
    function tick(priority) {
      var nowS = Math.floor(opts.now() / 1000);
      var lastComplete = Math.floor(nowS / 60) * 60 - 60;
      var notes = [];
      var gotAny = false; // la hora de "última lectura" solo avanza si llegó algún dato real
      var needTrending = !watch.length || opts.now() - lastTrending >= TRENDING_EVERY_MS;
      reading = needTrending ? { what: "tendencia", i: 0, n: 0 } : null;
      var first = needTrending
        ? get("/networks/solana/trending_pools?include=base_token&page=1").then(function (json) { lastTrending = opts.now(); gotAny = true; return json; })
        : Promise.resolve(null);
      return first.then(function (json) {
        if (json === null) return;
        var recs = parseTrending(json);
        recs.sort(function (a, b) { return b.h1 - a.h1; });
        recs.forEach(upsert);
        watch = recs.slice(0, WATCH).map(function (r) { return r.pool; });
        if (!recs.length) notes.push("No hay pools de PumpSwap en tendencia ahora.");
      }).then(function () {
        // Primero los datos de dueños: sin ellos el Filter descarta la moneda.
        var t = opts.now();
        var need = watch.map(function (a) { return pools[a]; })
          .filter(function (p) { return p.mintRevoked === null && t >= p.infoNextAt; });
        // En el minuto que se pide la tendencia no se piden dueños: así las velas de los
        // 3 pools caben en el mismo minuto.
        if (!need.length || needTrending) return;
        var p = need[0];
        p.infoNextAt = t + INFO_RETRY_MS;
        reading = { what: "duenos", i: 0, n: 0 };
        return get("/networks/solana/tokens/" + p.mint + "/info").then(function (j) { mergeInfo(p, j); gotAny = true; })
          .catch(function (e) { notes.push("Sin datos de dueños de " + p.sym + ": " + why(e) + "."); });
      }).then(function () {
        var want = [];
        (priority || []).forEach(function (a) { if (pools[a] && want.indexOf(a) < 0) want.push(a); });
        var rest = watch.filter(function (a) { return want.indexOf(a) < 0; });
        // primero los que no tienen velas recientes
        rest.sort(function (a, b) { return lastTs(pools[a]) - lastTs(pools[b]); });
        rest.forEach(function (a) { want.push(a); });
        var failed = 0, i = 0;
        return want.reduce(function (pr, a) {
          return pr.then(function () {
            if (opts.now() < backoffUntil) return;
            i++; reading = { what: "velas", i: i, n: want.length };
            return get("/networks/solana/pools/" + a + "/ohlcv/minute?aggregate=1&limit=60&currency=usd")
              .then(function (j) { mergeOhlcv(pools[a], j, lastComplete); gotAny = true; })
              .catch(function (e) {
                // "limite" es el tope propio de la página: no es un error, se lee en el siguiente minuto.
                if (e && e.message === "limite") return;
                failed++; if (failed === 1) notes.push("Faltan velas de algún pool: " + why(e) + ".");
              });
          });
        }, Promise.resolve());
      }).then(function () {
        reading = null;
        if (startTs === null) startTs = lastComplete;
        if (gotAny) lastTickOk = opts.now();
        rotate++;
        return { ok: true, notes: notes };
      });
    }

    function countRecent() {
      var t = opts.now();
      return calls.filter(function (x) { return t - x < 60000; }).length;
    }
    function lastTs(p) {
      var m = 0;
      for (var k in p.candles) if (+k > m) m = +k;
      return m;
    }

    // Arma los datos con el mismo formato que la repetición
    function build() {
      var list = Object.keys(pools).map(function (a) { return pools[a]; })
        .filter(function (p) { return Object.keys(p.candles).length > 0; });
      if (!list.length || startTs === null) return null;
      var first = Infinity, last = -Infinity;
      list.forEach(function (p) {
        for (var k in p.candles) { var t = +k; if (t < first) first = t; if (t > last) last = t; }
      });
      if (last < startTs) return null;
      var seen = {};
      var tokens = list.map(function (p) {
        var sym = p.sym;
        if (seen[sym]) { seen[sym]++; sym = sym + " " + seen[sym]; } else seen[sym] = 1;
        var candles = Object.keys(p.candles).map(function (k) { return p.candles[k]; })
          .sort(function (a, b) { return a[0] - b[0]; });
        return {
          sym: sym, name: p.name, pool: p.pool, mint: p.mint, reserveUsd: p.reserveUsd, fdvUsd: p.fdvUsd,
          mcapUsd: p.mcapUsd, priceUsd: p.priceUsd, top10: p.top10, mintRevoked: p.mintRevoked, freezeRevoked: p.freezeRevoked, lpCanonical: true,
          watching: watch.indexOf(p.pool) >= 0, candles: candles
        };
      });
      return {
        firstTs: first, step: 60, minutes: Math.round((last - first) / 60) + 1,
        replayStart: Math.max(0, Math.round((Math.min(startTs, last) - first) / 60)), tokens: tokens
      };
    }

    return {
      tick: function (priority) {
        return tick(priority).then(null, function (e) { reading = null; throw e; });
      },
      build: build,
      status: function () { return { lastOk: lastTickOk, backoffUntil: backoffUntil, startTs: startTs, calls: countRecent(), reading: reading }; },
      _parseTrending: parseTrending
    };
  }

  return { create: create, API: API };
})();
if (typeof module !== "undefined") module.exports = Live;
