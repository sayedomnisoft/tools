/* Cash flow statement maker (29 Dec 2026). HTML and the example (#cfEx) come from build_cashflow.py. Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), D = JSON.parse($('cfEx').textContent), KEY = 'cf_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ev = n => { try { gtag('event', n); } catch (e) {} };
let Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const US = !Z || Z === 'UTC' || /^US\//.test(Z) || Z === 'Pacific/Honolulu' || /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana|Kentucky|North_Dakota)/.test(Z);
const CUR = US ? '$' : (() => {
  const M = { 'Asia/Singapore': 'S$', 'Asia/Kuala_Lumpur': 'RM', 'Asia/Kolkata': '₹', 'Asia/Calcutta': '₹', 'Asia/Manila': '₱', 'Asia/Jakarta': 'Rp', 'Asia/Dubai': 'AED ', 'Asia/Hong_Kong': 'HK$', 'Europe/London': '£', 'Europe/Zurich': 'CHF ', 'Africa/Johannesburg': 'R', 'Africa/Lagos': '₦', 'Africa/Nairobi': 'KSh ', 'Pacific/Auckland': 'NZ$' };
  if (M[Z]) return M[Z]; if (/^Australia\//.test(Z)) return 'A$'; if (/^Canada\/|^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton)/.test(Z)) return 'C$';
  if (/^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta)/.test(Z)) return '€'; return '$';
})();
const PAPER = US || /^America\//.test(Z) ? 'letter' : 'A4';
const ALL = [].concat(D.ind, D.dir, D.inv, D.fin), BYK = {}; ALL.forEach(r => { BYK[r.k] = r; });
const METHOD = { ind: 'Indirect method', dir: 'Direct method' };

/* ---------- state ---------- */
function example() {
  const S = { cur: CUR, biz: D.biz, per: D.per, method: 'ind', v: {}, d: {}, open: String(D.open), bank: String(D.bank), ex: true };
  ALL.forEach(r => { S.v[r.k] = String(r.ex); if (r.t) S.d[r.k] = r.d; });
  return S;
}
function blankState() { const S = example(); S.ex = false; S.biz = ''; S.per = ''; S.open = ''; S.bank = ''; ALL.forEach(r => { S.v[r.k] = ''; if (r.t) S.d[r.k] = 'up'; }); return S; }
function restore() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !o.v) return null;
    const S = blankState(), str = x => String(x == null ? '' : x);
    S.cur = typeof o.cur === 'string' ? o.cur.slice(0, 5) : CUR; S.method = o.method === 'dir' ? 'dir' : 'ind';
    ['biz', 'per', 'open', 'bank'].forEach(k => { S[k] = str(o[k]).slice(0, 80); });
    ALL.forEach(r => { S.v[r.k] = str(o.v[r.k]).slice(0, 17); if (r.t) S.d[r.k] = o.d && o.d[r.k] === 'down' ? 'down' : 'up'; });
    return S;
  } catch (e) { return null; }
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
/* the signed cash effect of one line */
function eff(S, r) {
  const n = read(S.v[r.k]); if (n === null) return 0;
  if (r.t === 'pl') return r2(S.d[r.k] === 'down' ? -n : n);
  if (r.t === 'ud') return r2(Math.abs(n) * r.u * (S.d[r.k] === 'down' ? -1 : 1));
  return r2(Math.abs(n) * r.s);
}
const sum = (S, rows) => r2(rows.reduce((t, r) => t + eff(S, r), 0));
const has = (S, rows) => rows.some(r => read(S.v[r.k]) !== null);
function calc(S, method) {
  const m = method || S.method, s = {};
  s.ocf = sum(S, D[m]); s.icf = sum(S, D.inv); s.fin = sum(S, D.fin); s.net = r2(s.ocf + s.icf + s.fin);
  s.open = read(S.open) || 0; s.close = r2(s.open + s.net); s.bank = read(S.bank); s.diff = s.bank === null ? null : r2(s.close - s.bank);
  s.spent = Math.abs(read(S.v.buy) || 0); s.free = r2(s.ocf - s.spent);
  s.any = has(S, D[m]) || has(S, D.inv) || has(S, D.fin) || read(S.open) !== null;
  return s;
}
function decimals(S) { return ALL.map(r => S.v[r.k]).concat(S.open, S.bank).some(t => { const n = read(t); return n !== null && n % 1 !== 0; }) ? 2 : 0; }
const fmt = (x, d) => (x < 0 ? '-' : '') + Math.abs(x || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const money = (S, x, d) => (x < 0 ? '-' : '') + S.cur + fmt(Math.abs(x), d);
const label = (S, r) => r.t && S.d[r.k] === 'down' ? r.pd : r.pu;

/* ---------- the statement on paper: preview and print ---------- */
function paper(S, method) {
  const m = method || S.method, s = calc(S, m), d = decimals(S);
  const row = (n, v, cls) => `<tr${cls ? ` class="${cls}"` : ''}><th>${n}</th><td>${fmt(v, d)}</td></tr>`;
  const head = t => `<tr class="h"><th colspan="2">${t}</th></tr>`;
  const lines = rows => rows.map(r => !S.ex && read(S.v[r.k]) === null ? '' : row(label(S, r), eff(S, r))).join('');
  const body = head('Operating activities') + lines(D[m]) + row('Cash from operating activities', s.ocf, 't')
    + head('Investing activities') + lines(D.inv) + row('Cash from investing activities', s.icf, 't')
    + head('Financing activities') + lines(D.fin) + row('Cash from financing activities', s.fin, 't')
    + row('Net change in cash', s.net, 'm') + row('Opening cash', s.open) + row('Closing cash', s.close, 'end');
  const check = !s.any ? '<p><span>Closing cash and your bank balance</span><b>Nothing typed yet</b></p>'
    : s.diff === null ? '<p><span>Closing cash and your bank balance</span><b>Not checked</b>Type your real bank balance to check.</p>'
      : s.diff === 0 ? `<p class="yes"><span>Closing cash agrees with your bank balance</span><b>Agrees</b>Bank: ${fmt(s.bank, d)}. Difference: 0.</p>`
        : `<p class="no"><span>Closing cash does not agree with your bank balance</span><b>Out by ${fmt(Math.abs(s.diff), 2)}</b>Bank: ${fmt(s.bank, d)}. Closing cash is ${s.diff > 0 ? 'higher' : 'lower'}.</p>`;
  const free = `<p class="cf-free"><span>Free cash flow</span><b>${fmt(s.free, d)}</b>${esc(D.free)}: ${fmt(s.ocf, d)} minus ${fmt(s.spent, d)}.</p>`;
  return `<div class="pp c1 pp-cf">
<div class="pp-top"><h2>Cash flow statement</h2><p>${esc(S.biz)}</p><p class="s">${[S.per ? esc(S.per) : '', METHOD[m], S.cur.trim() ? 'Amounts in ' + esc(S.cur.trim()) : ''].filter(Boolean).join(' &middot; ')}</p></div>
<table><thead><tr><th>Line</th><th>Amount</th></tr></thead><tbody>${body}</tbody></table><div class="pp-check">${check}${free}</div></div>`;
}
function copyText(S) {
  const s = calc(S), safe = t => { const x = String(t).replace(/[\t\n]+/g, ' '); return /^[=+\-@]/.test(x) ? "'" + x : x; };
  const out = ['Cash flow statement, ' + METHOD[S.method].toLowerCase()]; if (S.biz.trim()) out.push(safe(S.biz)); if (S.per.trim()) out.push(safe(S.per));
  if (S.cur.trim()) out.push('Amounts in ' + S.cur.trim());
  const put = (n, v) => out.push(n + '\t' + v);
  const part = (t, rows, tn, tv) => { out.push('', t); rows.forEach(r => { if (read(S.v[r.k]) !== null) put(label(S, r), eff(S, r)); }); put(tn, tv); };
  part('Operating activities', D[S.method], 'Cash from operating activities', s.ocf); part('Investing activities', D.inv, 'Cash from investing activities', s.icf); part('Financing activities', D.fin, 'Cash from financing activities', s.fin);
  out.push(''); put('Net change in cash', s.net); put('Opening cash', s.open); put('Closing cash', s.close);
  if (s.bank !== null) { put('Bank balance', s.bank); put('Difference', s.diff); }
  put('Free cash flow', s.free);
  return out.join('\n');
}

/* ---------- the page ---------- */
let S = restore() || example();
const tool = $('maker'), view = $('cfView'), box = $('cfLines');
function explain(r) {
  const words = r.t && S.d[r.k] === 'down' ? r.dn : r.up, n = read(S.v[r.k]);
  const e = eff(S, r), d = n !== null && n % 1 !== 0 ? 2 : 0;
  return esc(words) + (e ? ` <b class="${e < 0 ? 'neg' : 'pos'}">Cash ${e < 0 ? 'minus' : 'plus'} ${fmt(Math.abs(e), d)}.</b>` : '');
}
function lineHTML(r) {
  const opts = r.t === 'pl' ? ['Profit', 'Loss'] : r.t === 'ud' ? ['Went up', 'Went down'] : null;
  const seg = opts ? `<div class="st-seg cf-dir" role="group" aria-label="${esc(r.n)}: which way">${['up', 'down'].map((v, i) => `<button type="button" data-d="${v}" aria-pressed="${S.d[r.k] === v}">${opts[i]}</button>`).join('')}</div>` : `<span class="cf-sign">${r.s > 0 ? 'added' : 'taken off'}</span>`;
  return `<div class="cf-ln" data-k="${r.k}"><label class="cf-n" for="v_${r.k}">${esc(r.n)}</label>${seg}<input type="text" id="v_${r.k}" data-f="v" value="${esc(S.v[r.k])}" maxlength="17" ${r.t === 'pl' ? '' : 'inputmode="decimal" '}autocomplete="off"><p id="e_${r.k}">${explain(r)}</p></div>`;
}
function cashHTML(id, name, words) { return `<div class="cf-ln cf-cash"><label class="cf-n" for="cf_${id}">${name}</label><input type="text" id="cf_${id}" data-c="${id}" value="${esc(S[id])}" maxlength="17" autocomplete="off"><p>${words}</p></div>`; }
function drawLines() {
  const part = (t, rows) => `<h2 class="st-h3">${t}</h2>${rows.map(lineHTML).join('')}`;
  box.innerHTML = part('Operating activities, ' + METHOD[S.method].toLowerCase(), D[S.method]) + part('Investing activities', D.inv) + part('Financing activities', D.fin)
    + '<h2 class="st-h3">Cash at the start, and the check</h2>' + cashHTML('open', 'Opening cash', 'Cash and bank balance on the first day of the period.') + cashHTML('bank', 'Real bank and cash balance', 'What the bank and the cash box show on the last day. It checks your statement.');
}
function out() {
  const s = calc(S), d = decimals(S);
  const cell = (v, l, cls) => `<div class="${cls || ''}"><b${String(v).length > 11 ? ' class="long"' : ''}>${esc(v)}</b><span>${l}</span></div>`;
  const first = !s.any ? cell('Type your figures', 'closing cash appears here', 'w')
    : s.diff === null ? cell(money(S, s.close, d), 'closing cash', 'w')
      : s.diff === 0 ? cell(money(S, s.close, d), 'closing cash, agrees with your bank', 'w yes')
        : cell(money(S, s.close, d), 'closing cash. Your bank differs by ' + esc(money(S, Math.abs(s.diff), 2)), 'w no');
  $('cfSum').innerHTML = first + cell(money(S, s.ocf, d), 'from operations') + cell(money(S, s.net, d), 'net change') + cell(money(S, s.free, d), 'free cash flow');
  const a = calc(S, 'ind'), b = calc(S, 'dir');
  $('cfWhy').innerHTML = has(S, D.ind) && has(S, D.dir) && a.ocf !== b.ocf
    ? `<div class="st-why" role="status"><h3>The two methods differ by ${fmt(Math.abs(r2(a.ocf - b.ocf)), 2)}.</h3><ul><li>Indirect: ${fmt(a.ocf, d)}. Direct: ${fmt(b.ocf, d)}.</li><li>From the same books they match, so check for a missing line.</li></ul></div>` : '';
  view.innerHTML = paper(S); $('cfHint').hidden = !(view.scrollWidth > view.clientWidth + 2);
}
const press = () => $('cfMethod').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.method)));
function draw() {
  press(); $('cf_biz').value = S.biz; $('cf_per').value = S.per;
  const c = $('cfCur'); c.value = S.cur; if (c.selectedIndex < 0) { S.cur = CUR; c.value = CUR; }
  $('cfEg').hidden = !S.ex; drawLines(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('cfEg').hidden = true; save(); if (!used) { used = true; ev('cf_use'); } }
/* a figure typed in one method must not sit beside example figures in the other one */
function dropOtherExample(k) {
  const mine = D.ind.some(r => r.k === k) ? 'ind' : D.dir.some(r => r.k === k) ? 'dir' : null; if (!mine) return;
  const other = D[mine === 'ind' ? 'dir' : 'ind'];
  if (other.every(r => S.v[r.k] === String(r.ex) && (!r.t || S.d[r.k] === r.d))) other.forEach(r => { S.v[r.k] = ''; if (r.t) S.d[r.k] = 'up'; });
}
tool.addEventListener('input', e => {
  const t = e.target; $('cfMsg').textContent = '';
  if (t.dataset.f === 'v') {
    const k = t.closest('.cf-ln').dataset.k; dropOtherExample(k); S.v[k] = t.value; $('e_' + k).innerHTML = explain(BYK[k]);
    const n = read(t.value); if (n !== null && n < 0 && BYK[k].t !== 'pl') $('cfMsg').textContent = 'Type it without a minus sign. The page puts the sign for you.';
  } else if (t.dataset.c) S[t.dataset.c] = t.value;
  else if (t.id === 'cf_biz') S.biz = t.value;
  else if (t.id === 'cf_per') S.per = t.value;
  else return;
  if (t.dataset.f || t.dataset.c) t.classList.toggle('bad', !!t.value.trim() && read(t.value) === null);
  changed(); out();
  const bad = box.querySelector('input.bad'); if (bad) $('cfMsg').textContent = '"' + bad.value.slice(0, 16) + '" is not a number, so it counts as zero.';
});
box.addEventListener('click', e => {
  const b = e.target.closest('button[data-d]'); if (!b) return;
  const f = b.closest('.cf-ln'), k = f.dataset.k; dropOtherExample(k); S.d[k] = b.dataset.d;
  f.querySelectorAll('button[data-d]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('e_' + k).innerHTML = explain(BYK[k]); changed(); out();
});
$('cfMethod').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; S.method = b.dataset.v; save(); press(); drawLines(); out();
  $('cfMsg').textContent = !S.ex && !has(S, D[S.method]) ? 'The ' + METHOD[S.method].toLowerCase() + ' lines are empty. Type money received and paid, or your own changes.' : '';
});
$('cfCur').addEventListener('change', () => { S.cur = $('cfCur').value; save(); out(); });
const startEmpty = () => { const cur = S.cur, m = S.method; S = blankState(); S.cur = cur; S.method = m; save(); draw(); $('cfMsg').textContent = ''; $('cf_biz').focus(); };
$('cfEmpty').addEventListener('click', startEmpty); $('cfClear').addEventListener('click', startEmpty);
$('cfShow').addEventListener('click', () => { const cur = S.cur, m = S.method; S = example(); S.cur = cur; S.method = m; try { localStorage.removeItem(KEY); } catch (e) {} draw(); $('cfMsg').textContent = 'The example is back.'; });
/* print: one sheet, a direct child of body (stmt.css hides the rest) */
function sheet() {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('cfPage'); if (!st) { st = document.createElement('style'); st.id = 'cfPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${PAPER};margin:12mm}`;
  s.innerHTML = paper(S);
}
window.addEventListener('beforeprint', sheet);
$('cfPrint').addEventListener('click', () => { sheet(); ev('cf_print'); window.print(); });
let timer;
$('cfCopy').addEventListener('click', () => {
  const b = $('cfCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('cf_copy');
});
window.addEventListener('resize', () => { $('cfHint').hidden = !(view.scrollWidth > view.clientWidth + 2); });
draw();
})();
