/* Mileage log maker (Dec 29, 2026). HTML from build_mileage.py, which also holds the rates and the example (#mlData). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), D = JSON.parse($('mlData').textContent), KEY = 'ml_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const PAPER = !zone || /^(America\/|US\/|Pacific\/Honolulu|UTC)/.test(zone) || zone === 'UTC' ? 'Letter' : 'A4';
const LK = ['date', 'from', 'to', 'why', 'type', 'os', 'oe', 'mi', 'rt', 'toll'], HEAD = ['driver', 'vehicle', 'ostart', 'oend'], RK = ['r27', 'r26a', 'r26b', 'rkm'], NUM = ['os', 'oe', 'mi', 'toll'];
const TYPES = { business: 'Business', commute: 'Commute', personal: 'Personal' };
function line(o) { const r = {}; LK.forEach(k => { r[k] = o && o[k] != null ? String(o[k]) : ''; }); if (!TYPES[r.type]) r.type = 'business'; r.rt = o && (o.rt === true || o.rt === '1') ? '1' : ''; return r; }
const rates = () => ({ r27: D.rates.r27, r26a: D.rates.r26a, r26b: D.rates.r26b, rkm: '' });
function example() { const S = Object.assign({ year: '2027', unit: 'mi', paper: PAPER, ex: true, lines: D.ex.lines.map(line) }, rates()); HEAD.forEach(k => { S[k] = D.ex[k]; }); return S; }
function empty(S) { const R = { year: S.year, unit: S.unit, paper: S.paper, ex: false, lines: [line()] }; RK.forEach(k => { R[k] = S[k]; }); HEAD.forEach(k => { R[k] = ''; }); return R; }
function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.lines)) return null; const S = { year: o.year === '2026' ? '2026' : '2027', unit: o.unit === 'km' ? 'km' : 'mi', paper: o.paper === 'A4' || o.paper === 'Letter' ? o.paper : PAPER, ex: false, lines: o.lines.slice(0, 1000).map(line) }; const d = rates(); RK.forEach(k => { S[k] = typeof o[k] === 'string' ? o[k] : d[k]; }); HEAD.forEach(k => { S[k] = String(o[k] || ''); }); if (!S.lines.length) S.lines = [line()]; return S; } catch (e) { return null; }
}
/* ---------- numbers: miles are kept in hundredths, rates in ten-thousandths of a dollar, money in cents ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/[\s$]/g, ''); if (/^\d*,\d{1,2}$/.test(s) || /^0,\d+$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e10 ? n : null;
}
const h = x => x === null ? null : Math.round(x * 100);
const fmt = (c, d) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: 2 });
const money = c => '$' + fmt(c, 2);
const rate4 = t => { const n = read(t); return n === null || n > 100 ? null : Math.round(n * 10000); };
const rtext = r => '$' + (r / 10000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }); };
/* which rate box a line uses, by its date */
function rateKey(S, date) {
  if (S.unit === 'km') return 'rkm';
  if (!date) return S.year === '2027' ? 'r27' : 'r26b';
  const y = date.slice(0, 4); if (y === '2027') return 'r27'; if (y === '2026') return date.slice(5, 7) <= '06' ? 'r26a' : 'r26b'; return null;
}
function calc(S) {
  const unit = S.unit === 'km' ? 'km' : 'miles', one = S.unit === 'km' ? 'km' : 'mile', warn = [], groups = {};
  const T = { business: 0, commute: 0, personal: 0, tolls: 0, amount: 0, all: 0 };
  const L = S.lines.map((r, i) => {
    const n = 'Line ' + (i + 1), os = h(read(r.os)), oe = h(read(r.oe)), typed = h(read(r.mi)), toll = h(read(r.toll)), odo = os !== null && oe !== null;
    NUM.forEach(k => { if (r[k].trim() && read(r[k]) === null) warn.push(n + ': "' + r[k].slice(0, 14) + '" is not a number, so it is not counted.'); });
    let mi = null;
    if (odo) { if (oe < os) warn.push(n + ': the end odometer is lower than the start.'); else { mi = oe - os; if (typed !== null && typed !== mi) warn.push(n + ': the odometer readings are used, not the typed ' + unit + '.'); } }
    else { if (typed !== null) mi = typed * (r.rt ? 2 : 1); else if (os !== null || oe !== null) warn.push(n + ': type both odometer readings, or type the ' + unit + '.'); }
    const used = !!(r.date || r.from.trim() || r.to.trim() || r.why.trim() || mi !== null || toll !== null || os !== null || oe !== null);
    const biz = r.type === 'business', key = rateKey(S, r.date);
    if (mi !== null) { T[r.type] += mi; T.all += mi; }
    if (toll && !biz) warn.push(n + ': tolls and parking on a ' + r.type + ' trip are not added.');
    if (toll && biz) T.tolls += toll;
    if (mi !== null && biz) {
      if (!r.why.trim()) warn.push(n + ': write the business purpose.');
      if (!r.date) warn.push(n + ' has no date.');
      if (key === null) warn.push(n + ' is dated outside 2026 and 2027. Its ' + unit + ' are counted, but no rate is applied.');
      else groups[key] = (groups[key] || 0) + mi;
    }
    return { mi, odo, os, oe, toll, used, key };
  });
  const G = ['rkm', 'r26a', 'r26b', 'r27'].filter(k => groups[k] !== undefined).map(k => { const r = rate4(S[k]); const c = r === null ? 0 : Math.floor((groups[k] * r + 5000) / 10000); T.amount += c; return { k, mi: groups[k], rate: r, cents: c }; });
  const noRate = G.some(g => g.rate === null) || (S.unit === 'km' && rate4(S.rkm) === null);
  if (noRate) warn.unshift('Type your rate for one ' + one + ' to get the amount.');
  const a = h(read(S.ostart)), b = h(read(S.oend)); T.driven = null; T.share = null;
  ['ostart', 'oend'].forEach(k => { if (S[k].trim() && read(S[k]) === null) warn.push('Period odometer: "' + S[k].slice(0, 14) + '" is not a number.'); });
  if (a !== null && b !== null) {
    if (b <= a) warn.push('Period odometer: the end must be higher than the start.');
    else { T.driven = b - a; if (T.all > T.driven) warn.push('The trips add up to more ' + unit + ' than the odometer shows for the period. Check the readings.'); else T.share = Math.round(T.business / T.driven * 1000) / 10; }
  }
  let shown = G.filter(g => g.rate !== null).map(g => g.rate);
  if (!shown.length) { const r = rate4(S[rateKey(S, '')]); if (r !== null) shown = [r]; }
  return { L, T, G, warn, unit, one, noRate, shown: [...new Set(shown)] };
}
const rateText = C => C.shown.length ? C.shown.map(rtext).join(' and ') : 'none';
const amountText = C => C.noRate ? 'no rate' : money(C.T.amount);
/* ---------- the paper: preview, print and the blank PDFs ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, C = calc(S), T = C.T, u = C.unit;
  const rows = blank ? Array.from({ length: opt.rows || 25 }, () => null) : S.lines.map((r, i) => [r, C.L[i]]).filter(x => x[1].used);
  const dates = S.lines.map(r => r.date).filter(Boolean).sort();
  const period = blank || !dates.length ? '' : dates[0] === dates[dates.length - 1] ? fdate(dates[0]) : fdate(dates[0]) + ' to ' + fdate(dates[dates.length - 1]);
  const meta = (l, v, c) => `<div class="ml-m${c ? ' ' + c : ''}"><span>${l}</span><b>${blank ? '' : esc(v)}</b></div>`;
  const body = rows.map(x => {
    if (!x) return '<tr>' + '<td></td>'.repeat(9) + '</tr>';
    const r = x[0], c = x[1];
    return `<tr><td class="t">${esc(fdate(r.date))}</td><td class="t">${esc(r.from)}</td><td class="t">${esc(r.to)}</td><td class="t">${esc(r.why)}</td><td class="t">${TYPES[r.type]}</td><td>${c.os === null ? '' : fmt(c.os)}</td><td>${c.oe === null ? '' : fmt(c.oe)}</td><td>${c.mi === null ? '' : fmt(c.mi)}</td><td>${c.toll === null ? '' : fmt(c.toll, 2)}</td></tr>`;
  }).join('');
  const sum = (a) => `<div class="ml-ps">${a.map(x => `<div><span>${x[0]}</span><b>${blank ? '' : x[1]}</b></div>`).join('')}</div>`;
  const rateLine = !blank && C.G.length ? `<p class="ml-how">Amount: ${C.G.map(g => `${fmt(g.mi)} ${u} x ${g.rate === null ? 'no rate' : rtext(g.rate)}`).join(' + ')}${C.noRate ? '' : ' = ' + money(T.amount)}. Tolls and parking are not in this amount.</p>` : '';
  return `<div class="pp ml-pp${blank ? ' ml-blank' : ''}">
<div class="ml-top"><h2>MILEAGE LOG</h2><p>${blank ? 'Rate per ' + C.one + ': ____________' : 'Rate per ' + C.one + ': ' + rateText(C)}</p></div>
<div class="ml-meta">${meta('Driver', S.driver)}${meta('Vehicle', S.vehicle, 'w')}${meta('Period', period, 'w')}${meta('Odometer at start', S.ostart)}${meta('Odometer at end', S.oend)}</div>
<table><thead><tr><th class="t c1">Date</th><th class="t c2">From</th><th class="t c2">To (destination)</th><th class="t c3">Business purpose</th><th class="t c4">Type</th><th class="c5">Odometer start</th><th class="c5">Odometer end</th><th class="c6">${S.unit === 'km' ? 'Km' : 'Miles'}</th><th class="c6">Tolls, parking</th></tr></thead><tbody>${body}</tbody></table>
${sum([['Business ' + u, fmt(T.business)], ['Commute ' + u, fmt(T.commute)], ['Personal ' + u, fmt(T.personal)], ['Business share', T.share === null ? '' : T.share + '%'], ['Amount', amountText(C)], ['Tolls and parking', money(T.tolls)]])}
${blank ? '<p class="ml-how">Write each trip at or near the time you drive it. Type: B business, C commute, P personal. Keep toll and parking receipts.</p>' : rateLine}
</div>`;
}
const safe = s => { const t = String(s).replace(/[\t\r\n]+/g, ' '); return /^\s*[=+\-@]/.test(t) ? "'" + t : t; };
function table(S) {
  const C = calc(S), U = S.unit === 'km' ? 'km' : 'miles';
  const out = [['Date', 'From', 'To', 'Business purpose', 'Type', 'Odometer start', 'Odometer end', 'Typed ' + U, 'Round trip', U === 'km' ? 'Km' : 'Miles', 'Rate', 'Amount', 'Tolls and parking']];
  const n = v => v === null ? '' : String(v / 100);
  S.lines.forEach((r, i) => { const c = C.L[i]; if (!c.used) return; const rt = c.key ? rate4(S[c.key]) : null, biz = r.type === 'business' && c.mi !== null && rt !== null;
    out.push([r.date, safe(r.from), safe(r.to), safe(r.why), TYPES[r.type], n(c.os), n(c.oe), n(h(read(r.mi))), r.rt && !c.odo ? 'yes' : '', n(c.mi), biz ? String(rt / 10000) : '', biz ? (Math.round(c.mi * rt / 10000) / 100).toFixed(2) : '', c.toll === null ? '' : (c.toll / 100).toFixed(2)]); });
  return out;
}
function totals(S) {
  const C = calc(S), T = C.T, u = C.unit;
  const out = [['Business ' + u, fmt(T.business)], ['Commute ' + u, fmt(T.commute)], ['Personal ' + u, fmt(T.personal)], ['Rate per ' + C.one, rateText(C)], ['Amount for business ' + u, amountText(C)], ['Tolls and parking', money(T.tolls)]];
  if (T.share !== null) out.push(['Business share of all ' + u + ' driven', T.share + '%']);
  return out;
}
function copyText(S) {
  const head = ['Mileage log']; [['Driver', S.driver], ['Vehicle', S.vehicle], ['Odometer at start', S.ostart], ['Odometer at end', S.oend]].forEach(x => { if (x[1].trim()) head.push(x[0] + ': ' + safe(x[1])); });
  return head.concat('', table(S).map(r => r.join('\t')), '', totals(S).map(r => r[0] + ': ' + r[1])).join('\n');
}
const csv = S => table(S).map(r => r.map(v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\r\n') + '\r\n';
/* ---------- the page ---------- */
let S = load() || example();
const tool = $('maker'), view = $('mlView'), rowsBox = $('mlLines');
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
const unitWord = () => S.unit === 'km' ? 'km' : 'miles';
const fld = (i, k, label, v, cls, num, type) => `<label class="${cls || ''}"><span>${label}</span><input type="${type || 'text'}" data-k="${k}" id="ln${i}_${k}" value="${esc(v)}" autocomplete="off"${num ? ' inputmode="decimal"' : ''} maxlength="${num ? 13 : 100}"></label>`;
function drawLines() {
  rowsBox.innerHTML = S.lines.map((r, i) => `<fieldset class="ml-ln" data-i="${i}"><legend>Trip ${i + 1}</legend><button type="button" class="ml-x" aria-label="Remove line ${i + 1}">Remove</button>
<div class="ml-l1">${fld(i, 'date', 'Date', r.date, '', 0, 'date')}<label><span>Type</span><select data-k="type" id="ln${i}_type">${Object.keys(TYPES).map(k => `<option value="${k}"${r.type === k ? ' selected' : ''}>${TYPES[k]}</option>`).join('')}</select></label></div>
<div class="ml-l1 ml-ft">${fld(i, 'from', 'From', r.from)}${fld(i, 'to', 'To', r.to)}</div>
<div class="ml-l0">${fld(i, 'why', 'Business purpose', r.why)}</div>
<div class="ml-l3">${fld(i, 'os', 'Odometer start', r.os, '', 1)}${fld(i, 'oe', 'Odometer end', r.oe, '', 1)}${fld(i, 'mi', 'or ' + unitWord(), r.mi, '', 1)}</div>
<label class="ml-rt"><input type="checkbox" data-k="rt" id="ln${i}_rt"${r.rt ? ' checked' : ''}> <span>Round trip: double the typed ${unitWord()}</span></label>
<div class="ml-l3 ml-l2">${fld(i, 'toll', 'Tolls, parking $', r.toll, '', 1)}<div class="ml-out"><span>${S.unit === 'km' ? 'Km' : 'Miles'} counted</span><output></output></div></div></fieldset>`).join('');
}
function fit() { const p = view.firstElementChild; if (p && view.clientWidth) p.style.zoom = Math.min(1, view.clientWidth / 1000); }
function out() {
  const C = calc(S), T = C.T;
  const cell = (v, l, c) => `<div${c ? ' class="' + c + '"' : ''}><b${String(v).length > 9 ? ' class="long"' : ''}>${v}</b><span>${l}</span></div>`;
  $('mlSum').innerHTML = cell(fmt(T.business), 'business ' + C.unit) + cell(amountText(C), 'amount', 'main') + cell(rateText(C), 'a ' + C.one) + cell(money(T.tolls), 'tolls, parking') + (T.share === null ? '' : cell(T.share + '%', 'business share'));
  rowsBox.querySelectorAll('.ml-ln').forEach((f, i) => { const c = C.L[i]; f.querySelector('output').textContent = c.mi === null ? '0' : fmt(c.mi); f.querySelector('[data-k="rt"]').disabled = c.odo; });
  const w = $('mlWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 3).map(x => `<p>${esc(x)}</p>`).join('') + (C.warn.length > 3 ? `<p>And ${C.warn.length - 3} more.</p>` : '');
  view.innerHTML = paper(S); fit();
}
function draw() {
  tool.dataset.unit = S.unit; tool.dataset.year = S.year; press('mlYear', S.year); press('mlUnit', S.unit); press('mlPaper', S.paper);
  HEAD.concat(RK).forEach(k => { $('h_' + k).value = S[k]; });
  $('mlEg').hidden = !S.ex; drawLines(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('mlEg').hidden = true; $('mlMsg').textContent = ''; save(); if (!used) { used = true; ev('ml_use'); } }
function typed(e) {
  const t = e.target, f = t.closest('.ml-ln');
  if (f && t.dataset.k) S.lines[+f.dataset.i][t.dataset.k] = t.type === 'checkbox' ? (t.checked ? '1' : '') : t.value;
  else if (t.id && t.id.startsWith('h_')) S[t.id.slice(2)] = t.value; else return;
  changed(); out();
}
tool.addEventListener('input', typed); tool.addEventListener('change', typed);
tool.addEventListener('click', e => {
  const b = e.target.closest('button.ml-x'); if (!b) return; const i = +b.closest('.ml-ln').dataset.i; S.lines.splice(i, 1); if (!S.lines.length) S.lines = [line()]; changed(); drawLines(); out(); const next = rowsBox.querySelectorAll('.ml-x')[Math.min(i, S.lines.length - 1)]; if (next) next.focus();
});
const seg = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset.v); });
seg('mlYear', v => { S.year = v; save(); draw(); });
seg('mlUnit', v => { if (v === S.unit) return; S.unit = v; save(); draw(); $('mlMsg').textContent = v === 'km' ? 'Kilometers: type your own rate. Your numbers are not converted.' : 'Miles: your numbers are not converted.'; });
seg('mlPaper', v => { S.paper = v; save(); press('mlPaper', v); });
$('mlAdd').addEventListener('click', () => {
  const last = S.lines[S.lines.length - 1], r = line(); if (last) { r.date = last.date; if (last.oe.trim()) r.os = last.oe; }
  if (S.lines.length >= 1000) return; S.lines.push(r); changed(); drawLines(); out(); $('ln' + (S.lines.length - 1) + '_from').focus();
});
$('mlEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_driver').focus(); });
$('mlShow').addEventListener('click', () => { S = example(); try { localStorage.removeItem(KEY); } catch (e) {} draw(); $('mlMsg').textContent = 'The example is back.'; });
/* print: one sheet, a direct child of body, landscape */
function sheet(state, opt) {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('mlPage'); if (!st) { st = document.createElement('style'); st.id = 'mlPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${state.paper === 'A4' ? 'A4' : 'letter'} landscape;margin:9mm}`;
  s.innerHTML = paper(state, opt); return s;
}
let held = null;               // render_mileage.cjs prints an empty sheet instead of what is typed
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S)));
$('mlPrint').addEventListener('click', () => { sheet(S); ev('ml_print'); window.print(); });
let timer;
$('mlCopy').addEventListener('click', () => {
  const b = $('mlCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('ml_copy');
});
$('mlCsv').addEventListener('click', () => {
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + csv(S)], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = 'mileage-log.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); ev('ml_csv');
});
document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[PAPER === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', fit);
window.__ml = { state: () => S, calc: () => calc(S), read, example, sheet, hold: (a, o) => { held = [a, o]; sheet(a, o); } };
draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
