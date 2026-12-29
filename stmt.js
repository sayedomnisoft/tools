/* Profit and loss and balance sheet makers (29 Dec 2026). HTML from build_statements.py, which also holds the example (#stEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), DATA = JSON.parse($('stEx').textContent), KIND = DATA.kind, PL = KIND === 'pl', KEY = 'st_' + KIND + '_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ev = n => { try { gtag('event', n); } catch (e) {} };
let Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const US = !Z || Z === 'UTC' || /^US\//.test(Z) || Z === 'Pacific/Honolulu' || /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana|Kentucky|North_Dakota)/.test(Z);
const CUR = US ? '$' : (() => {
  const M = { 'Asia/Singapore': 'S$', 'Asia/Kuala_Lumpur': 'RM', 'Asia/Kolkata': '₹', 'Asia/Calcutta': '₹', 'Asia/Manila': '₱', 'Asia/Jakarta': 'Rp', 'Asia/Dubai': 'AED ', 'Asia/Hong_Kong': 'HK$', 'Europe/London': '£', 'Europe/Zurich': 'CHF ', 'Africa/Johannesburg': 'R', 'Africa/Lagos': '₦', 'Africa/Nairobi': 'KSh ', 'Pacific/Auckland': 'NZ$' };
  if (M[Z]) return M[Z]; if (/^Australia\//.test(Z)) return 'A$'; if (/^Canada\/|^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton)/.test(Z)) return 'C$';
  if (/^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta)/.test(Z)) return '€'; return '$';
})();
const PAPER = US || /^America\//.test(Z) ? 'Letter' : 'A4';

/* ---------- the groups of each statement ---------- */
const GROUPS = PL
  ? [['sales', 'Sales', 'Add a sales line'], ['returns', 'Returns and discounts'], ['cogs', 'Cost of goods sold', 'Add a cost of goods line'], ['run', 'Running costs', 'Add a running cost'], ['interest', 'Interest'], ['tax', 'Tax']]
  : [['ca', 'Current assets, within a year', 'Add a current asset'], ['nca', 'Long term assets', 'Add a long term asset'], ['cl', 'What you owe within a year', 'Add a short term debt'], ['ncl', 'What you owe after a year', 'Add a long term debt'], ['eq', "Equity, the owner's share", 'Add an equity line']];
const FIXED = { returns: 1, interest: 1, tax: 1 };

const row = o => ({ n: String(o && o.n != null ? o.n : ''), v: [0, 1].map(i => String(o && o.v && o.v[i] != null ? o.v[i] : '')), fix: o && o.fix ? 1 : 0, neg: o && o.neg ? 1 : 0, yp: o && o.yp ? 1 : 0 });
function example() {
  const e = DATA.ex, S = { cur: CUR, two: false, biz: e.biz, l: e.labels.slice(), g: {}, ex: true };
  GROUPS.forEach(([k]) => { S.g[k] = e.groups[k].map(row); });
  if (!PL) S.two = true;
  return S;
}
function blankState() { const S = example(); S.ex = false; S.biz = ''; S.l = PL ? ['This period', 'Period before'] : ['Date', 'Earlier date']; GROUPS.forEach(([k]) => { S.g[k].forEach(r => { r.v = ['', '']; }); }); return S; }
function load(key) {
  try {
    const o = JSON.parse(localStorage.getItem(key)); if (!o || !o.g) return null;
    return o;
  } catch (e) { return null; }
}
function restore() {
  const o = load(KEY); if (!o) return null;
  const S = { cur: typeof o.cur === 'string' ? o.cur.slice(0, 5) : CUR, two: !!o.two, biz: String(o.biz || ''), l: [0, 1].map(i => String((o.l || [])[i] || '')), g: {}, ex: false };
  GROUPS.forEach(([k]) => { S.g[k] = (Array.isArray(o.g[k]) ? o.g[k] : []).slice(0, 100).map(row); if (FIXED[k] && !S.g[k].length) S.g[k] = [row(DATA.ex.groups[k][0])]; if (FIXED[k] && !Array.isArray(o.g[k])) S.g[k][0].v = ['', '']; });
  return S;
}

/* ---------- numbers ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/[\s$£€₹₱₦]|S\$|RM|Rp|AED|HK\$|CHF|KSh/g, ''), neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s[0] === '-' || s[0] === '\u2212') { neg = !neg; s = s.slice(1); }
  if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{2,3}(\D|$)|\d{2},)/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Math.round(Number(s) * 100) / 100; return n < 1e13 ? (neg ? -n : n) : null;
}
const r2 = x => Math.round(x * 100) / 100 || 0;
const cols = S => S.two ? [0, 1] : [0];
function decimals(S) { return GROUPS.some(([k]) => S.g[k].some(r => cols(S).some(i => { const n = read(r.v[i]); return n !== null && n % 1 !== 0; }))) ? 2 : 0; }
const fmt = (x, d) => (x || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const money = (S, x, d) => (x < 0 ? '-' : '') + S.cur + fmt(Math.abs(x), d);
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '';
const sum = (S, k, i) => r2(S.g[k].reduce((t, r) => t + (r.neg ? -1 : 1) * (read(r.v[i]) || 0), 0));
function calcPL(S, i) {
  const s = {}; ['sales', 'returns', 'cogs', 'run', 'interest', 'tax'].forEach(k => { s[k] = sum(S, k, i); });
  s.netSales = r2(s.sales - s.returns); s.gross = r2(s.netSales - s.cogs); s.op = r2(s.gross - s.run); s.net = r2(s.op - s.interest - s.tax);
  s.any = ['sales', 'returns', 'cogs', 'run', 'interest', 'tax'].some(k => S.g[k].some(r => read(r.v[i])));
  return s;
}
function calcBS(S, i) {
  const s = {}; ['ca', 'nca', 'cl', 'ncl', 'eq'].forEach(k => { s[k] = sum(S, k, i); });
  s.assets = r2(s.ca + s.nca); s.liab = r2(s.cl + s.ncl); s.le = r2(s.liab + s.eq); s.out = r2(s.assets - s.le);
  s.any = ['ca', 'nca', 'cl', 'ncl', 'eq'].some(k => S.g[k].some(r => read(r.v[i])));
  s.cr = s.cl > 0 ? s.ca / s.cl : null; s.de = s.eq > 0 ? s.liab / s.eq : null;
  return s;
}
const calc = (S, i) => (PL ? calcPL : calcBS)(S, i);
/* "of every 100": parts to one decimal that add up to exactly 100 */
function per100(s) {
  if (!(s.netSales > 0)) return null;
  const raw = [s.cogs, s.run, r2(s.interest + s.tax), s.net].map(x => 1000 * x / s.netSales), t = raw.map(Math.floor);
  let left = 1000 - t.reduce((a, b) => a + b, 0);
  raw.map((x, i) => [x - t[i], i]).sort((a, b) => b[0] - a[0]).forEach(p => { if (left > 0) { t[p[1]]++; left--; } });
  return t.map(x => x / 10);
}
const n1 = x => String(Math.round(x * 10) / 10);
function picture(S) {
  const s = calcPL(S, 0), p = per100(s);
  if (!p) return '<p class="pp-none">Type your sales to see how much of every 100 stays.</p>';
  const names = ['Cost of goods', 'Running costs', 'Interest and tax', p[3] < 0 ? 'Lost' : 'Stays with you'], cls = ['a', 'b', 'c', p[3] < 0 ? 'l' : 'd'];
  const scale = Math.max(100, Math.max(0, p[0]) + Math.max(0, p[1]) + Math.max(0, p[2])); let at = 0;
  const bars = p.map((v, i) => {
    let from = at, w = Math.max(0, v);
    if (i < 3) at += w; else if (v < 0) { from = 100; w = -v; }
    return `<div class="pp-bar ${cls[i]}"><span>${names[i]}</span><b>${n1(Math.abs(v))}</b><i><u style="margin-left:${(100 * from / scale).toFixed(2)}%;width:${(100 * w / scale).toFixed(2)}%"></u></i></div>`;
  }).join('');
  return `<h3>${p[3] >= 0 ? `Of every 100 you sell, <em>${n1(p[3])}</em> stays` : `For every 100 you sell, you lose <em>${n1(-p[3])}</em>`}</h3>${bars}`;
}
/* ---------- why it does not balance ---------- */
function hints(S, i) {
  const s = calcBS(S, i); if (!s.any || !s.out) return [];
  const d = Math.abs(s.out), out = [], dp = decimals(S);
  const all = []; GROUPS.forEach(([k]) => S.g[k].forEach(r => { const n = Math.abs(read(r.v[i]) || 0); if (n) all.push([r.n || 'a line without a name', n]); }));
  const same = all.find(x => Math.abs(x[1] - d) < .005), half = all.find(x => Math.abs(x[1] * 2 - d) < .005);
  if (half) out.push(`"${half[0]}" is exactly half the difference. It may be on the wrong side.`);
  else if (same) out.push(`"${same[0]}" is exactly ${fmt(d, dp)}. It may be missing from the other side, or typed twice.`);
  else if (Math.round(d * 100) % 900 === 0) out.push('The difference can be divided by 9. Look for two digits typed the wrong way round.');
  out.push("This year's profit is missing, or differs from your profit and loss statement.");
  out.push('Something was typed on one side only, for example a new loan or new equipment.');
  out.push("The owner's money put in, or taken out, is missing from equity.");
  return out.slice(0, 4);
}
const outText = s => s.out ? 'Out by ' + fmt(Math.abs(s.out), 2) : 'Balanced';
function ratioText(s) {
  return [['Current ratio', s.cr === null ? '-' : s.cr.toFixed(2), s.cr === null ? 'Type what you owe within a year to see it.' : `For every 1 you must pay within a year, you have ${s.cr.toFixed(2)} in cash and things that should turn into cash.`],
    ['Debt to equity', s.de === null ? '-' : s.de.toFixed(2), s.eq < 0 ? 'Equity is below zero: the business owes more than it owns.' : s.de === null ? "Type the owner's share to see it." : `For every 1 of the owner's share, the business owes ${s.de.toFixed(2)}.`]];
}

/* ---------- the statement on paper: preview, print and the blank PDFs ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, C = [calc(S, 0), calc(S, 1)], d = decimals(S), two = blank || S.two;
  const change = two && !blank, pc = PL && !two && !blank;
  const ncol = 1 + (two ? 1 : 0) + (change ? 1 : 0) + (pc ? 1 : 0);
  const num = x => blank ? '' : fmt(x, d);
  const cells = (a, b) => {
    let h = `<td>${a === null ? '' : num(a)}</td>`;
    if (two) h += `<td>${b === null ? '' : num(b)}</td>`;
    if (change) { const df = a === null && b === null ? null : r2((a || 0) - (b || 0)); h += `<td>${df === null ? '' : (df > 0 ? '+' : '') + fmt(df, d)}<small>${df !== null && b ? (df > 0 ? '+' : '') + (100 * df / Math.abs(b)).toFixed(1) + '%' : ''}</small></td>`; }
    if (pc) h += `<td class="p">${a === null ? '' : pct(a, C[0].netSales)}</td>`;
    return h;
  };
  const head = t => `<tr class="h"><th colspan="${ncol + 1}">${t}</th></tr>`;
  const big = t => `<tr class="big"><th colspan="${ncol + 1}">${t}</th></tr>`;
  const line = r => {
    const a = read(r.v[0]), b = read(r.v[1]);
    if (!blank && !S.ex && a === null && (!two || b === null)) return '';
    return `<tr><th>${esc(r.n)}</th>${cells(a === null ? (blank ? null : 0) : a, b === null ? (blank ? null : 0) : b)}</tr>`;
  };
  const lines = k => S.g[k].map(line).join('') + (blank && !FIXED[k] ? `<tr><th></th>${cells(null, null)}</tr>`.repeat(k === 'run' ? 2 : 1) : '');
  const total = (label, key, cls) => `<tr class="${cls || 't'}"><th>${label}</th>${cells(C[0][key], C[1][key])}</tr>`;
  const labels = S.l.map((x, i) => blank ? (PL ? ['This period', 'Period before'][i] : ['Date: ________', 'Date: ________'][i]) : esc(x || (i ? 'Before' : 'Now')));
  let body;
  if (PL) body = head('Sales') + lines('sales') + lines('returns') + total('Net sales', 'netSales') + head('Cost of goods sold') + lines('cogs') + total('Total cost of goods sold', 'cogs') + total('Gross profit', 'gross', 'm')
    + head('Running costs') + lines('run') + total('Total running costs', 'run') + total('Operating profit', 'op', 'm') + lines('interest') + lines('tax') + total('Net profit', 'net', 'end');
  else body = big('Assets') + head('Current assets') + lines('ca') + total('Total current assets', 'ca') + head('Long term assets') + lines('nca') + total('Total long term assets', 'nca') + total('Total assets', 'assets', 'm')
    + big('Liabilities and equity') + head('Due within a year') + lines('cl') + total('Total due within a year', 'cl') + head('Due after a year') + lines('ncl') + total('Total due after a year', 'ncl') + total('Total liabilities', 'liab')
    + head("Equity") + lines('eq') + total('Total equity', 'eq') + total('Total liabilities and equity', 'le', 'end');
  const th = ['Line', labels[0]].concat(two ? [labels[1]] : [], change ? ['Change'] : [], pc ? ['% of net sales'] : []);
  let foot = '';
  if (!PL) {
    if (!blank) {
      foot = '<div class="pp-check">' + cols(S).map(i => { const s = C[i]; return `<p class="${!s.any ? '' : s.out ? 'no' : 'yes'}"><span>${labels[i]}</span><b>${!s.any ? 'Nothing typed yet' : outText(s, d)}</b></p>`; }).join('') + '</div>';
      const t = ratioText(C[0]); foot += '<div class="pp-rat">' + t.map(x => `<p><span>${x[0]}</span><b>${x[1]}</b>${x[2]}</p>`).join('') + '</div>';
    } else foot = '<p class="pp-fill">Check: total assets equal total liabilities and equity. &nbsp; Current ratio ______ &nbsp; Debt to equity ______</p>';
  }
  return `<div class="pp ${PL ? 'pp-pl' : 'pp-bs'} c${ncol}${blank ? ' pp-blank' : ''}">
<div class="pp-top"><h2>${PL ? 'Profit and loss statement' : 'Balance sheet'}</h2><p>${blank ? 'Business: ______________________' : esc(S.biz)}</p><p class="s">${(blank ? [PL ? 'Period: ______________________' : ''] : [two ? '' : (PL ? 'Period: ' : 'As at ') + labels[0], S.cur.trim() ? 'Amounts in ' + esc(S.cur.trim()) : '']).filter(Boolean).join(' &middot; ')}</p></div>
<table><thead><tr>${th.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>${foot}</div>`;
}
function copyText(S) {
  const C = [calc(S, 0), calc(S, 1)], safe = s => { const t = String(s).replace(/[\t\n]+/g, ' '); return /^[=+\-@]/.test(t) ? "'" + t : t; };
  const two = S.two, out = [PL ? 'Profit and loss statement' : 'Balance sheet']; if (S.biz.trim()) out.push(safe(S.biz));
  if (S.cur.trim()) out.push('Amounts in ' + S.cur.trim());
  const put = (n, a, b) => out.push([n, a].concat(two ? [b] : []).join('\t'));
  out.push(''); put('Line', safe(S.l[0]), safe(S.l[1]));
  const lines = k => S.g[k].forEach(r => { const a = read(r.v[0]), b = read(r.v[1]); if (a === null && (!two || b === null)) return; put(safe(r.n), String(a || 0), String(b || 0)); });
  const total = (n, k) => put(n, String(C[0][k]), String(C[1][k]));
  if (PL) { lines('sales'); lines('returns'); total('Net sales', 'netSales'); lines('cogs'); total('Total cost of goods sold', 'cogs'); total('Gross profit', 'gross'); lines('run'); total('Total running costs', 'run'); total('Operating profit', 'op'); lines('interest'); lines('tax'); total('Net profit', 'net'); }
  else { lines('ca'); total('Total current assets', 'ca'); lines('nca'); total('Total long term assets', 'nca'); total('Total assets', 'assets'); lines('cl'); total('Total due within a year', 'cl'); lines('ncl'); total('Total due after a year', 'ncl'); total('Total liabilities', 'liab'); lines('eq'); total('Total equity', 'eq'); total('Total liabilities and equity', 'le');
    put('Check', C[0].any ? outText(C[0], decimals(S)) : '', C[1].any ? outText(C[1], decimals(S)) : ''); }
  return out.join('\n');
}

/* ---------- the page ---------- */
let S = restore() || example();
const tool = $('maker'), view = $('stView'), box = $('stGroups');
const press = v => $('stTwo').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
function lineHTML(k, r, i) {
  const name = r.fix ? `<p class="st-fixed">${esc(r.n)}</p>` : `<input type="text" class="st-n" data-f="n" value="${esc(r.n)}" maxlength="60" aria-label="Line name" placeholder="Name of the line" autocomplete="off">`;
  const signed = !PL && (r.yp || k === 'eq' || k === 'ca');
  const val = j => `<label class="st-v${j ? ' st-second' : ''}"><span>${esc(S.l[j] || (j ? 'Before' : 'Now'))}</span><input type="text" data-f="${j}" value="${esc(r.v[j])}" maxlength="17" ${signed || PL ? '' : 'inputmode="decimal" '}autocomplete="off" aria-label="${esc((r.n || 'Line') + ', ' + (S.l[j] || (j ? 'before' : 'now')))}"></label>`;
  return `<div class="st-ln" data-g="${k}" data-i="${i}">${name}${val(0)}${val(1)}${r.fix || r.yp ? '<i></i>' : `<button type="button" class="st-x" aria-label="Remove ${esc(r.n || 'line')}">&times;</button>`}</div>`;
}
function drawLines() {
  box.innerHTML = GROUPS.map(([k, title, add]) => `${FIXED[k] ? '' : `<h2 class="st-h3">${title}</h2>`}<div class="st-grp${FIXED[k] ? ' fx' : ''}">${S.g[k].map((r, i) => lineHTML(k, r, i)).join('')}</div>${add ? `<button type="button" class="st-add" data-add="${k}">+ ${add}</button>` : ''}`).join('');
}
function hintScroll() { $('stHint').hidden = !(view.scrollWidth > view.clientWidth + 2); }
function out() {
  const C = [calc(S, 0), calc(S, 1)], d = decimals(S), s = C[0];
  const cell = (v, l, cls) => `<div class="${cls || ''}"><b${String(v).length > 11 ? ' class="long"' : ''}>${esc(v)}</b><span>${l}</span></div>`;
  if (PL) {
    $('stSum').innerHTML = cell(money(S, s.net, d), s.net < 0 ? 'net loss' : 'net profit', 'w' + (s.net < 0 ? ' no' : '')) + cell(pct(s.net, s.netSales) || '-', 'of net sales') + cell(money(S, s.gross, d), 'gross profit' + (s.netSales ? ', ' + pct(s.gross, s.netSales) : ''));
    $('stPic').innerHTML = picture(S);
  } else {
    const bad = cols(S).filter(i => C[i].any && C[i].out);
    const w = bad.length ? C[bad[0]] : s;          // any date on show that is out turns the big tile red
    const first = bad.length ? cell(outText(w, d), (bad[0] ? 'on ' + esc(S.l[bad[0]] || 'the earlier date') + ': ' : '') + (w.out > 0 ? 'assets are higher than debts plus equity' : 'debts plus equity are higher than assets'), 'w no')
      : !s.any ? cell('Type your figures', 'the check appears here', 'w') : cell('Balanced', 'assets equal liabilities plus equity', 'w yes');
    $('stSum').innerHTML = first + cell(money(S, s.assets, d), 'total assets') + cell(money(S, s.eq, d), 'equity');
    $('stPic').innerHTML = bad.map(i => `<div class="st-why" role="status"><h3>${esc(S.l[i] || 'This date')}: ${outText(C[i], d)}. Likely causes:</h3><ul>${hints(S, i).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
  }
  view.innerHTML = paper(S); hintScroll();
}
function draw() {
  tool.dataset.two = S.two ? '2' : '1'; press(S.two ? '2' : '1'); $('h_biz').value = S.biz; $('h_l0').value = S.l[0]; $('h_l1').value = S.l[1];
  const c = $('stCur'); c.value = S.cur; if (c.selectedIndex < 0) { S.cur = CUR; c.value = CUR; }
  $('stEg').hidden = !S.ex; drawLines(); bring(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('stEg').hidden = true; $('stMsg').textContent = ''; save(); if (!used) { used = true; ev('st_use'); } }
tool.addEventListener('input', e => {
  const t = e.target, f = t.closest('.st-ln');
  if (f && t.dataset.f) { const r = S.g[f.dataset.g][+f.dataset.i]; if (t.dataset.f === 'n') r.n = t.value; else r.v[+t.dataset.f] = t.value; t.classList.toggle('bad', t.dataset.f !== 'n' && !!t.value.trim() && read(t.value) === null); }
  else if (t.id === 'h_biz') S.biz = t.value;
  else if (t.id === 'h_l0' || t.id === 'h_l1') { const j = +t.id.slice(-1); S.l[j] = t.value; box.querySelectorAll('.st-v' + (j ? '.st-second' : ':not(.st-second)') + ' span').forEach(x => { x.textContent = t.value || (j ? 'Before' : 'Now'); }); }
  else return;
  changed(); out();
  const bad = box.querySelector('input.bad'); if (bad) $('stMsg').textContent = '"' + bad.value.slice(0, 16) + '" is not a number, so it counts as zero.';
});
box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.add) {
    const k = b.dataset.add, l = S.g[k]; if (l.length >= 100) return;
    let at = l.length; while (at && l[at - 1].neg) at--;
    l.splice(at, 0, row()); changed(); drawLines(); out(); box.querySelector(`.st-ln[data-g="${k}"][data-i="${at}"] .st-n`).focus();
  } else if (b.classList.contains('st-x')) {
    const f = b.closest('.st-ln'), k = f.dataset.g, i = +f.dataset.i; S.g[k].splice(i, 1); changed(); drawLines(); out();
    const next = box.querySelectorAll(`.st-ln[data-g="${k}"] .st-x`); const to = next[Math.min(i, next.length - 1)] || box.querySelector(`[data-add="${k}"]`); if (to) to.focus();
  }
});
$('stTwo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.two = b.dataset.v === '2'; save(); tool.dataset.two = b.dataset.v; press(b.dataset.v); out(); });
$('stCur').addEventListener('change', () => { S.cur = $('stCur').value; save(); out(); });
const startEmpty = () => { const cur = S.cur, two = S.two; S = blankState(); S.cur = cur; S.two = two; save(); draw(); $('h_biz').focus(); };
$('stEmpty').addEventListener('click', startEmpty); $('stClear').addEventListener('click', startEmpty);
$('stShow').addEventListener('click', () => { const cur = S.cur; S = example(); S.cur = cur; try { localStorage.removeItem(KEY); } catch (e) {} draw(); $('stMsg').textContent = 'The example is back.'; });
/* balance sheet: bring this year's profit from the profit and loss saved on this device */
function plNet() {
  const o = load('st_pl_v1'); if (!o) return null;
  const tot = k => (Array.isArray(o.g[k]) ? o.g[k] : []).reduce((t, r) => t + (read(r && r.v && r.v[0]) || 0), 0);
  if (!['sales', 'cogs', 'run'].some(k => tot(k))) return null;
  return r2(tot('sales') - tot('returns') - tot('cogs') - tot('run') - tot('interest') - tot('tax'));
}
function bring() { const b = $('stBring'); if (b) b.hidden = plNet() === null || !S.g.eq.some(r => r.yp); }
if ($('stBring')) $('stBring').addEventListener('click', () => {
  const n = plNet(), r = S.g.eq.find(x => x.yp); if (n === null || !r) return;
  r.v[0] = String(n); changed(); drawLines(); out(); $('stMsg').textContent = "This year's profit is now " + fmt(n, n % 1 ? 2 : 0) + ', from your profit and loss.';
});
/* print: one sheet, a direct child of body */
function sheet(state, opt) {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('stPage'); if (!st) { st = document.createElement('style'); st.id = 'stPage'; document.head.appendChild(st); }
  const size = (opt && opt.paper) || PAPER;
  st.textContent = `@page{size:${size === 'A4' ? 'A4' : 'letter'};margin:12mm}`;
  s.innerHTML = paper(state, opt) + (PL && !(opt && opt.blank) && per100(calcPL(state, 0)) ? `<div class="st-pic">${picture(state)}</div>` : ''); return s;
}
let held = null;                       // render_statements.cjs prints an empty form instead of what is typed
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S)));
$('stPrint').addEventListener('click', () => { sheet(S); ev('st_print'); window.print(); });
let timer;
$('stCopy').addEventListener('click', () => {
  const b = $('stCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('st_copy');
});
document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[PAPER === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', hintScroll);
window.__st = { state: () => S, calc: i => calc(S, i || 0), read, per100, copyText: () => copyText(S), blank: blankState, hold: (a, o) => { held = [a, o]; sheet(a, o); } };
draw();
})();
