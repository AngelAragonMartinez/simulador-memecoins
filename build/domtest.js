const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const code = html.match(/<script>\n([\s\S]*?)<\/script>\s*<\/body>/)[1];
const noop = () => {};
const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 30 }) : k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : k === 'canvas' ? { height: 600 } : (k in t ? t[k] : noop), set: (t,k,v) => (t[k]=v, true) });
const all = [];
function El(tag) {
  const e = { tagName: tag, children: [], style: { setProperty: noop }, attrs: {}, listeners: {}, _text: '', dataset: {}, offsetWidth: 150,
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, setPointerCapture: noop,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 300 }), getContext: () => ctx,
    classList: { _s: new Set(), toggle(c, on) { on ? this._s.add(c) : this._s.delete(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    removeAttribute(k) { delete this.attrs[k]; },
    set textContent(v) { this._text = String(v); this.children = []; }, get textContent() { return this._text; } };
  all.push(e); return e;
}
const ids = {};
for (const mm of html.matchAll(/id="([^"]+)"/g)) ids[mm[1]] = El('x');
ids.cursor.value = '0';
const winBtns = [El('b'), El('b'), El('b')]; winBtns[0].dataset.win='60'; winBtns[1].dataset.win='120'; winBtns[2].dataset.win='0';
global.document = { getElementById: id => ids[id] || null, createElement: El, createElementNS: (ns, t) => El(t), documentElement: { dataset: {} }, visibilityState: 'visible', addEventListener: noop,
  createTextNode: t => ({ t }), createDocumentFragment: () => El('frag'), querySelectorAll: q => q === '.preset' ? ids.presets.children : winBtns };
global.getComputedStyle = () => ({ getPropertyValue: () => '#000' });
let liveFetch = null;
global.location = { hash: '#v=ha&c=ao&e=cap&t=light&x=<script>' }; const hist = []; global.history = { replaceState: (a, b, h) => hist.push(h) };
global.window = { addEventListener: noop, scrollTo: () => {}, matchMedia: () => ({ matches: false, addEventListener: () => {} }), devicePixelRatio: 2, fetch: (...a) => liveFetch(...a) };
global.ResizeObserver = class { observe() {} };
const intervals = []; global.setInterval = (f) => { intervals.push(f); return intervals.length; }; global.clearInterval = noop;
const timeouts = []; global.setTimeout = (f, ms) => { timeouts.push(f); return 1; }; global.clearTimeout = noop;
new Function(code)();
const txt = id => ids[id].textContent;
// avanzar la repetición hasta el final
for (let s = 0; s < 200 && intervals.length; s++) intervals[0]();
console.log('pnl why', txt('kPnlWhy'), '| monto', ids.amtIn.value);
console.log('saldo', txt('kSaldo'), '|', txt('kPnl'), txt('kPnlSub'), '|', txt('kSaldoSub'));
console.log('donut', txt('donutTxt'), 'W', txt('cW'), 'L', txt('cL'), txt('cFee'), txt('cSlip'), '|', txt('clock'));
console.log('agents', ids.agents.children.length, 'tabs', ids.tokTabs.children.length, 'log', ids.log.children[0] && ids.log.children[0].children.length, 'tok', ids.tokBody.children.length, 'tr', ids.trBody.children.length);
console.log(txt('ruleNote'));
// simular toque en la gráfica de precio
const pc = ids.priceCanvas;
pc.listeners.pointerdown[0]({ pointerId: 1, clientX: 200, pointerType: 'touch' });
pc.listeners.pointerup[0]({ pointerId: 1, clientX: 200, pointerType: 'touch', type: 'pointerup' });
console.log('tip price:', ids.priceTip.children.map(c => c.textContent).join(' / '));
// arrastre y pellizco
pc.listeners.pointerdown[0]({ pointerId: 1, clientX: 200, pointerType: 'touch' });
pc.listeners.pointermove[0]({ pointerId: 1, clientX: 120, pointerType: 'touch' });
pc.listeners.pointerdown[0]({ pointerId: 2, clientX: 250, pointerType: 'touch' });
pc.listeners.pointermove[0]({ pointerId: 2, clientX: 330, pointerType: 'touch' });
pc.listeners.pointerup[0]({ pointerId: 1, clientX: 120, type: 'pointerup' }); pc.listeners.pointerup[0]({ pointerId: 2, clientX: 330, type: 'pointerup' });
const ec = ids.eqCanvas;
ec.listeners.pointerdown[0]({ pointerId: 3, clientX: 280, pointerType: 'touch' });
ec.listeners.pointerup[0]({ pointerId: 3, clientX: 280, pointerType: 'touch', type: 'pointerup' });
console.log('tip eq:', ids.eqTip.children.map(c => c.textContent).join(' / '));
// cambiar de token
ids.tokTabs.children[2].listeners.click[0]();
console.log('tok info', txt('tokInfo'));
// modo en vivo con fetch que falla (como en el visor de Claude)
liveFetch = () => Promise.reject(new TypeError('Failed to fetch'));
ids.mLive.listeners.click[0]();
setImmediate(() => { console.log('live warn:', txt('liveWarn').slice(0, 90), '| status:', txt('statusLine').length ? 'ok' : 'vacío');
  ids.mReplay.listeners.click[0](); console.log('volvió a repetición', txt('modeTxt')); });
// lecciones
setImmediate(() => setImmediate(() => {
  const rows = ids.lsVars.children.map(tr => tr.children.map(td => td.textContent + (td.children.length ? '[' + td.children.map(c=>c.textContent).join(',') + ']' : '') + '{' + td.className + '}').join(' | '));
  console.log('break rows', ids.lsBreak.children.length, ids.lsBreak.children.map(tr => tr.children.map(td => td.textContent).join('=')).join('; '));
  rows.forEach(r => console.log('  ', r));
  const before = txt('kSaldo');
  ids.usePrudent.listeners.click[0]();
  for (let s = 0; s < 200 && intervals.length; s++) intervals[intervals.length - 1]();
  console.log('prudente: antes', before, 'después', txt('kSaldo'), '| ops', ids.trBody.children.length);
  ids.reset.listeners.click[0]();
  for (let s = 0; s < 200 && intervals.length; s++) intervals[intervals.length - 1]();
  console.log('reset', txt('kSaldo'));
  // monto: entradas malas no cambian nada; buenas reinician
  for (const bad of ['abc', '1e5', '-500', '50', '2000000', '<img src=x>', '1,00', '12.345', '']) {
    ids.amtIn.value = bad; ids.amtGo.listeners.click[0]();
    console.log('  monto', JSON.stringify(bad), '->', txt('amtMsg'), '| capital', txt('kCap'), '| rojo', ids.amtBox.classList.contains('bad'));
  }
  for (const good of ['2,500', '$ 10000', '100', '1,000,000', '1000 MXN']) {
    ids.amtIn.value = good; ids.amtGo.listeners.click[0]();
    for (let s = 0; s < 200 && intervals.length; s++) intervals[intervals.length - 1]();
    console.log('  monto', JSON.stringify(good), '->', txt('kCap'), txt('kSaldo'), txt('kPnlWhy'), '| campo', ids.amtIn.value);
  }
  ids.presets.children[1].listeners.click[0]();
  for (let s = 0; s < 200 && intervals.length; s++) intervals[intervals.length - 1]();
  console.log('  preset 1,000 ->', txt('kSaldo'), ids.presets.children[1].attrs['aria-pressed']);
  ids.themeBtn.listeners.click[0](); console.log('  tema', txt('themeBtn'), document.documentElement.dataset.theme);
  ids.themeBtn.listeners.click[0](); ids.themeBtn.listeners.click[0](); console.log('  tema', txt('themeBtn'), document.documentElement.dataset.theme);
}));
// preferencias en la dirección: solo valores permitidos, nada más
setImmediate(() => setImmediate(() => setImmediate(() => {
  const de = document.documentElement.dataset;
  console.log('prefs: tema', de.theme, 'colores', de.pal, 'estilo', ids.styleSel.value, 'escala', ids.scaleSel.value, '| etiqueta', txt('scaleTag'));
  ids.styleSel.listeners.change[0]({ target: { value: 'linea' } });
  ids.styleSel.listeners.change[0]({ target: { value: '<img onerror=x>' } });
  ids.themeBtn.listeners.click[0]();
  console.log('guardado en #:', hist[hist.length - 1], '| tema', de.theme);
  if (hist.some(h => /[<>]/.test(h))) { console.log('FALLA: valor no permitido en la dirección'); process.exit(1); }
})));
