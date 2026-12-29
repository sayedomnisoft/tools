/* Expense report maker (29 Dec 2026). HTML from build_expense.py, which also holds the example (#xrEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), DATA = JSON.parse($('xrEx').textContent), EX = DATA.ex, CATS = DATA.cats, KEY = 'xr_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const z = re => re.test(zone);
const US = z(/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/) || !zone || zone === 'UTC';
const PAPER = US || z(/^America\//) ? 'Letter' : 'A4';
const CUR = US || z(/^(America|Australia)\//) || z(/^Pacific\/(Auckland|Chatham)$/) ? '$' : zone === 'Asia/Singapore' ? 'S$' : z(/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/) ? '£' : z(/^Europe\/Zurich$/) ? 'CHF' : z(/^Europe\/(Warsaw|Prague|Budapest|Stockholm|Oslo|Copenhagen|Istanbul|Moscow|Kiev|Kyiv|Bucharest|Belgrade)$/) ? '' : z(/^Europe\//) ? '€' : z(/^Asia\/(Kolkata|Calcutta)$/) ? '₹' : z(/^Asia\/(Kuala_Lumpur|Kuching)$/) ? 'RM' : zone === 'Asia/Manila' ? '₱' : zone === 'Asia/Hong_Kong' ? 'HK$' : zone === 'Africa/Johannesburg' ? 'R' : '';
const LOC = US ? 'en-US' : 'en-GB';
const fdate = (s, short) => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(LOC, short ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const HEAD = ['company', 'name', 'dept', 'from', 'to', 'purpose'], LK = ['date', 'merchant', 'cat', 'what', 'amt', 'pay', 'rec'];
const line = o => {
  o = o || {}; const r = { date: String(o.date || ''), merchant: String(o.merchant || ''), cat: CATS.includes(o.cat) ? o.cat : CATS[0], what: String(o.what || ''), amt: String(o.amt || ''), pay: o.pay === 'card' ? 'card' : 'own', rec: o.rec === 'no' ? 'no' : 'yes' }; return r;
};
function example() { const S = { paper: PAPER, cur: CUR, ex: true, lines: EX.lines.map(line), mi: { on: false, miles: '', rate: '' }, advance: EX.advance }; HEAD.forEach(k => { S[k] = EX.head[k] || ''; }); return S; }
function empty(S) { const R = { paper: S.paper, cur: S.cur, ex: false, lines: [line()], mi: { on: false, miles: '', rate: '' }, advance: '' }; HEAD.forEach(k => { R[k] = ''; }); return R; }
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.lines)) return null; const m = o.mi || {};
    const S = { paper: o.paper === 'A4' || o.paper === 'Letter' ? o.paper : PAPER, cur: String(o.cur == null ? CUR : o.cur).slice(0, 5), ex: false, lines: o.lines.slice(0, 300).map(line), mi: { on: !!m.on, miles: String(m.miles || ''), rate: String(m.rate || '') }, advance: String(o.advance || '') };
    HEAD.forEach(k => { S[k] = String(o[k] || ''); }); if (!S.lines.length) S.lines = [line()]; return S;
  } catch (e) { return null; }
}
/* ---------- numbers: money is summed in cents, so no rounding drift ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/\s/g, '').replace(/^(S\$|HK\$|RM|CHF|Rp|[$£€₹₱R])/i, '');
  if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e12 ? n : null;
}
const cents = x => x === null ? 0 : Math.round(x * 100 + 1e-6);
const fmt = c => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (c, cur) => (c < 0 ? '-' : '') + cur + (/[A-Za-z]$/.test(cur) ? ' ' : '') + fmt(Math.abs(c));
function calc(S) {
  const warn = [], cats = {}, T = { total: 0, card: 0, own: 0, advance: 0, bal: 0, mi: 0 }, miss = [];
  const bad = (v, where) => { if (v.trim() && read(v) === null) warn.push(where + ': "' + v.slice(0, 14) + '" is not a number, so it is not counted.'); };
  const L = S.lines.map((r, i) => {
    const a = read(r.amt), c = cents(a), used = !!(a !== null || r.merchant.trim() || r.what.trim());
    bad(r.amt, 'Line ' + (i + 1));
    T.total += c; if (r.pay === 'card') T.card += c; if (c) cats[r.cat] = (cats[r.cat] || 0) + c;
    if (used && r.rec === 'no') miss.push({ i, merchant: r.merchant.trim(), c });
    if (S.from && S.to && r.date && (r.date < S.from || r.date > S.to)) warn.push('Line ' + (i + 1) + ': the date is outside the period.');
    return { c, a, used };
  });
  const miles = S.mi.on ? read(S.mi.miles) : null, rate = S.mi.on ? read(S.mi.rate) : null;
  if (S.mi.on) { bad(S.mi.miles, 'Miles'); bad(S.mi.rate, 'Rate per mile'); if (miles && rate === null && !S.mi.rate.trim()) warn.push('Type your rate per mile to count the miles.'); }
  T.mi = miles !== null && rate !== null ? cents(miles * rate) : 0; T.total += T.mi;
  bad(S.advance, 'Cash advance'); T.advance = cents(read(S.advance));
  T.own = T.total - T.card; T.bal = T.own - T.advance;
  if (S.from && S.to && S.to < S.from) warn.unshift('The period ends before it starts.');
  const bycat = CATS.filter(k => cats[k]).map(k => [k, cats[k]]); if (T.mi) bycat.push(['Mileage', T.mi]);
  return { L, T, warn, miss, bycat, miles, rate };
}
const balLabel = b => b > 0 ? 'Pay back to the employee' : b < 0 ? 'Employee returns to the company' : 'Nothing to pay either way';
const missText = C => 'Receipts missing: ' + C.miss.length;
const miLabel = (S, C) => C.miles.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' miles x ' + S.cur + C.rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const payName = p => p === 'card' ? 'Company card' : 'Own money';
/* ---------- the paper: preview, print and the blank PDFs ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, C = calc(S), T = C.T, cur = S.cur;
  const m = v => blank ? '' : money(v, cur);
  const meta = (label, v, cls) => `<div class="pp-m${cls || ''}"><span>${label}</span><b>${blank ? '' : esc(v)}</b></div>`;
  const rows = blank ? Array.from({ length: opt.rows || 14 }, () => '<tr>' + '<td></td>'.repeat(7) + '</tr>').join('')
    : S.lines.map((r, i) => C.L[i].used ? `<tr><td>${esc(fdate(r.date, true))}</td><td>${esc(r.merchant)}</td><td>${esc(r.cat)}</td><td>${esc(r.what)}</td><td>${r.pay === 'card' ? 'Card' : 'Own'}</td><td${r.rec === 'no' ? ' class="no">No' : '>Yes'}</td><td class="n">${C.L[i].a === null ? '' : money(C.L[i].c, cur)}</td></tr>` : '').join('')
    + (T.mi ? `<tr><td></td><td>Own car</td><td>Mileage</td><td>${esc(miLabel(S, C))}</td><td>Own</td><td>Log</td><td class="n">${money(T.mi, cur)}</td></tr>` : '');
  const tr = (l, v, big) => `<tr${big ? ' class="big"' : ''}><td>${l}</td><td>${v}</td></tr>`;
  const cats = blank ? CATS.concat('Mileage').map(k => tr(k, '')).join('') : C.bycat.map(x => tr(x[0], money(x[1], cur))).join('');
  const tot = tr('All expenses', m(T.total)) + tr('Paid with company card', m(T.card)) + tr('Paid with own money', m(T.own)) + tr('Cash advance received', m(T.advance))
    + tr(blank ? 'To pay back (or to return)' : balLabel(T.bal), m(Math.abs(T.bal)), true);
  const mileBlank = blank ? '<p class="pp-rm">Mileage: ________ miles x rate ________ = ________ (add it to the lines)</p>' : '';
  const rm = blank ? '<p class="pp-rm">Receipts missing: ______</p>' : `<p class="pp-rm${C.miss.length ? ' bad' : ''}">${missText(C)}${C.miss.length ? ' (' + C.miss.map(x => esc(x.merchant || 'line ' + (x.i + 1)) + ' ' + money(x.c, cur)).join(', ') + ')' : ''}</p>`;
  return `<div class="pp${blank ? ' pp-blank' : ''}">
<div class="pp-top"><div class="pp-co">${blank ? 'Company:' : esc(S.company)}</div><h2>EXPENSE REPORT</h2></div>
<div class="pp-ms">${meta('Employee', S.name)}${meta('Department or job', S.dept)}${meta('Period', [fdate(S.from), fdate(S.to)].filter(Boolean).join(' to '))}${meta('Purpose', S.purpose, ' w')}</div>
<table class="pp-l"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>What it was for</th><th>Paid with</th><th>Receipt</th><th class="n">Amount${cur && blank ? '' : ''}</th></tr></thead><tbody>${rows}</tbody></table>
${mileBlank}
<div class="pp-f"><div><span class="pp-h">By category</span><table><tbody>${cats}</tbody></table></div><div><span class="pp-h">Totals</span><table><tbody>${tot}</tbody></table></div></div>
${rm}
<div class="pp-sg"><div>Employee signature</div><div>Date</div><div>Manager approval (name and signature)</div><div>Date</div></div>
</div>`;
}
/* ---------- copy and CSV ---------- */
const one = s => String(s).replace(/\s*[\r\n\t]+\s*/g, ' ');
const safe = s => { const t = one(s); return /^[=+\-@]/.test(t) ? "'" + t : t; };
const plain = c => (c / 100).toFixed(2);
function table(S, C) {
  const out = [['Date', 'Merchant', 'Category', 'What it was for', 'Paid with', 'Receipt', 'Amount']];
  S.lines.forEach((r, i) => { if (C.L[i].used) out.push([r.date, safe(r.merchant), r.cat, safe(r.what), payName(r.pay), r.rec === 'no' ? 'No' : 'Yes', C.L[i].a === null ? '' : plain(C.L[i].c)]); });
  if (C.T.mi) out.push(['', 'Own car', 'Mileage', miLabel(S, C), 'Own money', 'Log', plain(C.T.mi)]);
  return out;
}
function copyText(S) {
  const C = calc(S), T = C.T, cur = S.cur, out = ['Expense report'], put = (l, v) => { if (v.trim()) out.push(l + ': ' + one(v)); };
  put('Company', S.company); put('Employee', S.name); put('Department or job', S.dept); put('Period', [fdate(S.from), fdate(S.to)].filter(Boolean).join(' to ')); put('Purpose', S.purpose);
  out.push('', ...table(S, C).map(r => r.join('\t')), '');
  out.push('All expenses: ' + money(T.total, cur), 'Paid with company card: ' + money(T.card, cur), 'Paid with own money: ' + money(T.own, cur), 'Cash advance: ' + money(T.advance, cur), balLabel(T.bal) + ': ' + money(Math.abs(T.bal), cur));
  out.push('By category: ' + C.bycat.map(x => x[0] + ' ' + money(x[1], cur)).join(', '));
  out.push(missText(C) + (C.miss.length ? ' (' + C.miss.map(x => (x.merchant || 'line ' + (x.i + 1)) + ' ' + money(x.c, cur)).join(', ') + ')' : ''));
  return out.join('\n');
}
function csv(S) {
  return '\ufeff' + table(S, calc(S)).map(r => r.map(v => /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\r\n') + '\r\n';
}
/* ---------- the page ---------- */
let S = load() || example();
const tool = $('maker'), view = $('xrView'), rowsBox = $('xrLines');
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
const fld = (i, k, label, v, extra) => `<label class="f-${k === 'amt' ? 'amt' : k}"><span>${label}</span><input ${extra || 'type="text"'} data-k="${k}" id="ln${i}_${k}" value="${esc(v)}" autocomplete="off"></label>`;
const sel = (i, k, label, v, opts) => `<label class="f-${k}"><span>${label}</span><select data-k="${k}" id="ln${i}_${k}">${opts.map(o => `<option value="${esc(o[0])}"${o[0] === v ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
function drawLines() {
  rowsBox.innerHTML = S.lines.map((r, i) => `<fieldset class="xr-ln" data-i="${i}"><legend>Line ${i + 1}</legend><button type="button" class="xr-x" aria-label="Remove line ${i + 1}">Remove</button><div class="xr-lg">
${fld(i, 'date', 'Date', r.date, 'type="date"')}${fld(i, 'merchant', 'Merchant', r.merchant, 'type="text" maxlength="60"')}${fld(i, 'amt', 'Amount', r.amt, 'type="text" inputmode="decimal" maxlength="15"')}
${sel(i, 'cat', 'Category', r.cat, CATS.map(c => [c, c]))}${sel(i, 'pay', 'Paid with', r.pay, [['own', 'Own money'], ['card', 'Company card']])}${sel(i, 'rec', 'Receipt', r.rec, [['yes', 'Yes'], ['no', 'No']])}
${fld(i, 'what', 'What it was for', r.what, 'type="text" maxlength="120"')}</div></fieldset>`).join('');
}
function fit() { const p = view.firstElementChild; if (!p || !view.clientWidth) return; p.style.zoom = Math.min(1, view.clientWidth / 760); }
function out() {
  const C = calc(S), T = C.T, cur = S.cur;
  const cell = (v, l, cls) => `<div class="${cls || ''}"><span>${l}</span><b${String(v).length > 11 ? ' class="long"' : ''}>${esc(v)}</b></div>`;
  $('xrSum').innerHTML = cell(money(Math.abs(T.bal), cur), balLabel(T.bal), 'main') + cell(money(T.total, cur), 'all expenses') + cell(money(T.card, cur), 'company card') + cell(String(C.miss.length), 'receipts missing', C.miss.length ? 'bad' : '');
  const ms = $('xrMiss'); ms.hidden = !C.miss.length;
  ms.innerHTML = C.miss.length ? `<p>${missText(C)}. ${C.miss.slice(0, 4).map(x => 'Line ' + (x.i + 1) + (x.merchant ? ', ' + esc(x.merchant) : '') + ', ' + money(x.c, cur)).join('; ')}${C.miss.length > 4 ? '; and ' + (C.miss.length - 4) + ' more' : ''}.</p>` : '';
  rowsBox.querySelectorAll('.xr-ln').forEach((f, i) => f.classList.toggle('noreceipt', C.L[i].used && S.lines[i].rec === 'no'));
  $('xrMiOut').textContent = money(T.mi, cur);
  const w = $('xrWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 4).map(x => `<p>${esc(x)}</p>`).join('') + (C.warn.length > 4 ? `<p>And ${C.warn.length - 4} more.</p>` : '');
  view.innerHTML = paper(S); fit();
}
function drawMi() { $('xrMiBox').hidden = !S.mi.on; $('xrMiBtn').setAttribute('aria-expanded', String(S.mi.on)); $('xrMiBtn').textContent = S.mi.on ? 'Remove mileage' : '+ Add mileage (own car)'; $('mi_miles').value = S.mi.miles; $('mi_rate').value = S.mi.rate; }
function draw() {
  press('xrPaper', S.paper); HEAD.forEach(k => { $('h_' + k).value = S[k]; }); $('h_cur').value = S.cur; $('h_advance').value = S.advance;
  $('xrEg').hidden = !S.ex; drawMi(); drawLines(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('xrEg').hidden = true; $('xrMsg').textContent = ''; save(); if (!used) { used = true; ev('xr_use'); } }
function typed(e) {
  const t = e.target, f = t.closest('.xr-ln');
  if (f && t.dataset.k) S.lines[+f.dataset.i][t.dataset.k] = t.value;
  else if (t.id === 'mi_miles') S.mi.miles = t.value; else if (t.id === 'mi_rate') S.mi.rate = t.value;
  else if (t.id && t.id.startsWith('h_')) S[t.id.slice(2)] = t.value; else return;
  changed(); out();
}
tool.addEventListener('input', typed); tool.addEventListener('change', typed);
tool.addEventListener('click', e => {
  const b = e.target.closest('button.xr-x'); if (!b) return;
  const i = +b.closest('.xr-ln').dataset.i; S.lines.splice(i, 1); if (!S.lines.length) S.lines = [line()]; changed(); drawLines(); out();
  const next = rowsBox.querySelectorAll('.xr-x')[Math.min(i, S.lines.length - 1)]; if (next) next.focus();
});
$('xrPaper').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.paper = b.dataset.v; save(); press('xrPaper', S.paper); });
$('xrAdd').addEventListener('click', () => {
  if (S.lines.length >= 300) return; const last = S.lines[S.lines.length - 1];
  S.lines.push(line({ date: last ? last.date : '', pay: last ? last.pay : 'own' })); changed(); drawLines(); out(); $('ln' + (S.lines.length - 1) + '_merchant').focus();
});
$('xrMiBtn').addEventListener('click', () => { S.mi.on = !S.mi.on; changed(); drawMi(); out(); if (S.mi.on) $('mi_miles').focus(); });
$('xrEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_company').focus(); });
$('xrShow').addEventListener('click', () => { S = example(); try { localStorage.removeItem(KEY); } catch (e) {} $('xrMsg').textContent = 'The example is back.'; draw(); });
/* print: one sheet, a direct child of body, and the paper size that was chosen */
function sheet(state, opt) {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('xrPage'); if (!st) { st = document.createElement('style'); st.id = 'xrPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${state.paper === 'A4' ? 'A4' : 'letter'};margin:12mm}`;
  s.innerHTML = paper(state, opt); return s;
}
let held = null;               // render_expense.cjs prints an empty form instead of what is typed
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S)));
$('xrPrint').addEventListener('click', () => { sheet(S); ev('xr_print'); window.print(); });
const timers = {};
function copyTo(b, text, label) {
  const done = t => { b.textContent = t; clearTimeout(timers[b.id]); timers[b.id] = setTimeout(() => { b.textContent = label; }, 1600); };
  try { navigator.clipboard.writeText(text).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
}
$('xrCopy').addEventListener('click', () => { copyTo($('xrCopy'), copyText(S), 'Copy as text'); ev('xr_copy'); });
$('xrPolCopy').addEventListener('click', () => { copyTo($('xrPolCopy'), DATA.policy.map((t, i) => (i + 1) + '. ' + t).join('\n'), 'Copy the policy'); ev('xr_policy'); });
$('xrCsv').addEventListener('click', () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(S)], { type: 'text/csv;charset=utf-8' })); a.download = 'expense-report-' + (S.from || today()) + '.csv';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); ev('xr_csv');
});
document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[PAPER === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', fit);
window.__xr = { state: () => S, calc: () => calc(S), read, copyText: () => copyText(S), csv: () => csv(S), sheet, example, hold: (a, o) => { held = [a, o]; sheet(a, o); } };
draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
