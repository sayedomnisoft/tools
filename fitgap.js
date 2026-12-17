/* ERP fit-gap analysis template, tools.gantry.work (17 Dec 2026).
   An editable table with live totals. Everything stays in this browser: localStorage only, CSV built as a Blob on the device,
   Copy to Sheets puts tab-separated text on the clipboard, Print uses the browser's print window. Nothing is uploaded. */
(function () {
'use strict';
var KEY = 'fg_rows_v1';
var $ = function (id) { return document.getElementById(id); };
var ev = function (n, p) { try { gtag('event', n, Object.assign({ tool_name: 'erp-fit-gap-template' }, p || {})); } catch (e) {} };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var PRI = ['Must', 'Nice'];
var FIT = ['', 'Fit', 'Partial', 'Gap'];
var DEC = ['', 'Standard setup', 'Configure', 'Customise', 'Change our process', 'Add-on or integration', 'Drop the requirement', 'Decide later'];
/* r requirement, d department, p must or nice, f fit, h how to close it, n days, o owner, c decision, ex = still an example row */
var EX = [
  ['Quote and invoice in SGD and USD, exchange rate fixed on the invoice date', 'Sales', 'Must', 'Fit', 'Standard multi-currency setting; choose the rate source', '0.5', 'Finance lead', 'Configure'],
  ['Customer-specific price lists with volume breaks', 'Sales', 'Must', 'Fit', 'Standard price lists', '1', 'Sales manager', 'Configure'],
  ['Credit limit that blocks a sales order once the customer is over the limit', 'Finance', 'Must', 'Partial', 'Standard only warns; add a simple approval step for the override', '3', 'Finance lead', 'Customise'],
  ['Stock by lot number with expiry date, first expiry picked first', 'Warehouse', 'Must', 'Fit', 'Turn on lot tracking and set the picking rule', '1', 'Warehouse lead', 'Configure'],
  ['Freight and duty added to item cost when goods are received', 'Purchasing', 'Must', 'Partial', 'Standard splits by value; splitting by weight needs a small extra rule', '4', 'Purchasing lead', 'Customise'],
  ['Three-way match of PO, goods received note and supplier invoice', 'Finance', 'Must', 'Fit', 'Standard matching; agree the tolerance', '1', 'AP clerk', 'Configure'],
  ['Multi-level bill of materials with by-products', 'Production', 'Must', 'Fit', 'Standard bill of materials; load the first ten products and test', '1.5', 'Production lead', 'Standard setup'],
  ['Routing that costs machine time and operator time at separate rates', 'Production', 'Nice', 'Partial', 'One rate per work centre is standard; two rates need a workaround', '2', 'Production lead', 'Decide later'],
  ['Print our existing delivery order layout, with the customer PO number on it', 'Warehouse', 'Must', 'Gap', 'New report template that matches the current layout', '3', 'IT', 'Customise'],
  ['Customer-specific carton labels with a barcode', 'Warehouse', 'Nice', 'Gap', 'Use label software outside the system, fed by an export', '5', 'IT', 'Add-on or integration'],
  ['Sales commission paid on money collected, not on invoices raised', 'Sales', 'Nice', 'Gap', 'Change the rule to commission on invoiced sales, or build a report from payments', '6', 'Sales manager', 'Change our process'],
  ['Month-end stock value report that agrees to the ledger, by warehouse', 'Finance', 'Must', 'Fit', 'Standard stock valuation report; check it on test data', '1', 'Finance lead', 'Configure']
];
function exRows() { return EX.map(function (a) { return { r: a[0], d: a[1], p: a[2], f: a[3], h: a[4], n: a[5], o: a[6], c: a[7], ex: true }; }); }
function blankRow() { return { r: '', d: '', p: 'Must', f: '', h: '', n: '', o: '', c: '', ex: false }; }
var store = {
  get: function () { try { var v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set: function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
};
var rows = store.get();
if (!Array.isArray(rows) || !rows.length) rows = exRows();
var saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(function () { store.set(rows); }, 150); }
var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n > 0 ? n : 0; };
var fmt = function (x) { return String(Math.round(x * 10) / 10); };

function opts(list, sel) {
  return list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === sel ? ' selected' : '') + '>' + esc(o || 'Choose') + '</option>'; }).join('');
}
function fitOpts(sel) {
  return FIT.map(function (o) { return '<option value="' + esc(o) + '"' + (o === sel ? ' selected' : '') + '>' + esc(o || 'Not rated') + '</option>'; }).join('');
}
function rowHtml(r, i) {
  return '<tr data-i="' + i + '">' +
    '<td class="c-r" data-l="Requirement">' + (r.ex ? '<span class="fg-ex">Example</span>' : '') + '<textarea data-k="r" rows="2" aria-label="Requirement ' + (i + 1) + '" placeholder="What the business needs">' + esc(r.r) + '</textarea></td>' +
    '<td class="c-d" data-l="Department"><input type="text" data-k="d" value="' + esc(r.d) + '" aria-label="Department, row ' + (i + 1) + '"></td>' +
    '<td class="c-p" data-l="Must or nice"><select data-k="p" aria-label="Must or nice, row ' + (i + 1) + '">' + opts(PRI, r.p) + '</select></td>' +
    '<td class="c-f" data-l="Fit, partial or gap"><select data-k="f" class="' + fitCls(r.f) + '" aria-label="Fit, partial or gap, row ' + (i + 1) + '">' + fitOpts(r.f) + '</select></td>' +
    '<td class="c-h" data-l="How to close it"><textarea data-k="h" rows="2" aria-label="How to close it, row ' + (i + 1) + '" placeholder="Setting, change, add-on or process">' + esc(r.h) + '</textarea></td>' +
    '<td class="c-n" data-l="Effort in days"><input type="number" data-k="n" min="0" step="any" inputmode="decimal" value="' + esc(r.n) + '" aria-label="Effort in days, row ' + (i + 1) + '"></td>' +
    '<td class="c-o" data-l="Owner"><input type="text" data-k="o" value="' + esc(r.o) + '" aria-label="Owner, row ' + (i + 1) + '"></td>' +
    '<td class="c-c" data-l="Decision"><select data-k="c" aria-label="Decision, row ' + (i + 1) + '">' + opts(DEC, r.c) + '</select></td>' +
    '<td class="c-x"><button type="button" class="fg-x" data-del="' + i + '" aria-label="Remove row ' + (i + 1) + '">&times;</button></td></tr>';
}
function fitCls(f) { return f === 'Fit' ? 'fit-fit' : f === 'Partial' ? 'fit-partial' : f === 'Gap' ? 'fit-gap' : ''; }
/* text boxes grow so no line is cut off */
function grow(ta) { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 2) + 'px'; }
function growAll() { var l = $('fgBody').querySelectorAll('textarea'); for (var i = 0; i < l.length; i++) grow(l[i]); }
$('fgBody').addEventListener('input', function (e) { if (e.target.tagName === 'TEXTAREA') grow(e.target); });
window.addEventListener('resize', growAll);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(growAll);
function render() {
  $('fgBody').innerHTML = rows.map(rowHtml).join('');
  growAll();
  $('fgNote').hidden = !rows.some(function (r) { return r.ex; });
  totals();
}
function calc() {
  var t = { n: rows.length, fit: 0, partial: 0, gap: 0, rated: 0, mustRated: 0, mustFit: 0, mustOpen: 0, days: 0, undecided: 0 };
  rows.forEach(function (r) {
    if (r.f === 'Fit') t.fit++; else if (r.f === 'Partial') t.partial++; else if (r.f === 'Gap') t.gap++;
    if (r.f) { t.rated++; if (r.p === 'Must') { t.mustRated++; if (r.f === 'Fit') t.mustFit++; } }
    if (r.f === 'Partial' || r.f === 'Gap') {
      t.days += num(r.n);
      if (r.p === 'Must') t.mustOpen++;
      if (!r.c || r.c === 'Decide later') t.undecided++;
    }
  });
  t.pct = t.rated ? Math.round(t.fit / t.rated * 100) : null;
  t.mustPct = t.mustRated ? Math.round(t.mustFit / t.mustRated * 100) : null;
  return t;
}
function totals() {
  var t = calc();
  var tile = function (k, v, hi) { return '<div class="fg-st' + (hi ? ' hi' : '') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>'; };
  $('fgStats').innerHTML =
    tile('Fit percentage', t.pct === null ? '<small>rate a row</small>' : t.pct + '<small>%</small>', true) +
    tile('Fit / partial / gap', t.fit + ' / ' + t.partial + ' / ' + t.gap) +
    tile('Gap days (partial and gap rows)', fmt(t.days), true) +
    tile('Must-haves still open', t.mustOpen) +
    tile('Must-haves that fit', t.mustPct === null ? '<small>none rated</small>' : t.mustPct + '<small>%</small>') +
    tile('Open rows with no decision', t.undecided);
}
function toast(msg) {
  var el = $('fgToast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 3200);
}

/* typing and choosing: update the data and the totals, never rebuild the rows (keeps the cursor where it is) */
function onEdit(ev0) {
  var el = ev0.target, tr = el.closest('tr'); if (!tr || !el.dataset.k) return;
  var i = +tr.dataset.i, k = el.dataset.k; if (!rows[i]) return;
  rows[i][k] = el.value;
  if (rows[i].ex) { rows[i].ex = false; var tag = tr.querySelector('.fg-ex'); if (tag) tag.remove(); $('fgNote').hidden = !rows.some(function (r) { return r.ex; }); }
  if (k === 'f') el.className = fitCls(el.value);
  totals(); save();
}
$('fgBody').addEventListener('input', onEdit);
$('fgBody').addEventListener('change', onEdit);
$('fgBody').addEventListener('click', function (e) {
  var b = e.target.closest('[data-del]'); if (!b) return;
  rows.splice(+b.dataset.del, 1); if (!rows.length) rows.push(blankRow());
  render(); save(); ev('fg_row_remove');
});
$('fgAdd').addEventListener('click', function () {
  rows.push(blankRow()); render(); save(); ev('fg_row_add');
  var ta = $('fgBody').querySelector('tr:last-child textarea'); if (ta) { ta.focus(); try { ta.scrollIntoView({ block: 'center' }); } catch (e) {} }
});
$('fgClear').addEventListener('click', function () {
  var anyEx = rows.some(function (r) { return r.ex; });
  if (anyEx) rows = rows.filter(function (r) { return !r.ex; });
  else if (!window.confirm('Remove every row? This clears the table in this browser.')) return;
  if (!rows.length) rows = [blankRow()];
  render(); save(); toast('Cleared. Add your own requirements.'); ev('fg_clear');
});
$('fgReset').addEventListener('click', function () {
  var own = rows.filter(function (r) { return !r.ex && (r.r || r.h || r.o || r.d); });
  if (own.length && !window.confirm('Replace your table with the 12 examples?')) return;
  rows = exRows(); render(); save(); toast('The 12 examples are back.'); ev('fg_reset');
});

/* exports */
var HEAD = ['Requirement', 'Department', 'Must or nice', 'Fit, partial or gap', 'How to close it', 'Effort in days', 'Owner', 'Decision'];
function dataRows() {
  return rows.filter(function (r) { return r.r || r.d || r.h || r.o || r.f || r.n || r.c; }).map(function (r) { return [r.r, r.d, r.p, r.f, r.h, r.n, r.o, r.c]; });
}
function summaryLines() {
  var t = calc();
  return ['Fit percentage: ' + (t.pct === null ? 'not rated' : t.pct + '%'), 'Fit / partial / gap: ' + t.fit + ' / ' + t.partial + ' / ' + t.gap,
    'Gap days (partial and gap rows): ' + fmt(t.days), 'Must-haves still open: ' + t.mustOpen, 'Open rows with no decision: ' + t.undecided];
}
function tsv() {
  var clean = function (s) { return String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' ').trim(); };
  return [HEAD].concat(dataRows()).map(function (r) { return r.map(clean).join('\t'); }).join('\n');
}
function csvCell(v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
$('fgCopy').addEventListener('click', function () {
  var txt = tsv();
  var done = function () { toast('Copied. Click a cell in Google Sheets and paste.'); ev('fg_copy', { rows: dataRows().length }); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { window.prompt('Copy this text, then paste it into Sheets:', txt); });
  else window.prompt('Copy this text, then paste it into Sheets:', txt);
});
$('fgCsv').addEventListener('click', function () {
  var all = [HEAD].concat(dataRows());
  var blob = new Blob(['﻿' + all.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'erp-fit-gap-analysis.csv';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  toast('CSV downloaded. It opens in Excel and Google Sheets.'); ev('fg_csv', { rows: dataRows().length });
});
function buildPrint() {
  var d = new Date(), ds = d.toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' });
  var body = dataRows().map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('');
  $('fgPrintWrap').innerHTML = '<p>Prepared ' + esc(ds) + ' with the free template at tools.gantry.work/erp-fit-gap-template.html</p>' +
    '<p>' + summaryLines().map(esc).join(' &middot; ') + '</p>' +
    '<table><thead><tr>' + HEAD.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>';
}
window.addEventListener('beforeprint', buildPrint);
$('fgPrint').addEventListener('click', function () { buildPrint(); ev('fg_print', { rows: dataRows().length }); window.print(); });

render();
})();
