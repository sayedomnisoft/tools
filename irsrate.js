/* IRS mileage rate calculator (Dec 29, 2026). HTML and rates (#irData) from build_irsrate.py. Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), D = JSON.parse($('irData').textContent);
const ev = n => { try { gtag('event', n); } catch (e) {} };
const KIND = { b: 'business', m: 'medical', mv: 'moving', c: 'charity' };
function read(t) {
  let s = String(t).replace(/[\s$\u00a2]/g, ''); if (/^\d*,\d{1,2}$/.test(s) || /^0,\d+$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e9 ? n : null;
}
const usd = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dol = r => '$' + (r / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const amount = (miles, rate) => Math.floor((Math.round(miles * 100) * Math.round(rate * 100) + 5000) / 10000);   // whole cents, half up
let copy = '';
function out() {
  const t = $('irMiles').value, miles = read(t), when = D[$('irWhen').value], k = $('irKind').value, rate = when[k], et = $('irEmp').value.trim(), emp = read(et), eo = $('irEmpOut');
  eo.hidden = true; eo.textContent = ''; copy = '';
  if (miles === null) { $('irAmount').textContent = '$0.00'; $('irSum').textContent = t.trim() ? 'Type the miles as a number, up to 999,999,999.' : 'Type the miles.'; return; }
  const c = amount(miles, rate), m = miles.toLocaleString('en-US', { maximumFractionDigits: 2 }), sum = m + ' x ' + dol(rate) + ' = ' + usd(c);
  $('irAmount').textContent = usd(c); $('irSum').textContent = sum;
  copy = sum + ' (IRS ' + KIND[k] + ' rate, ' + m + (miles === 1 ? ' mile' : ' miles') + ' driven ' + (/^\d/.test(when.label) ? 'in ' : '') + when.label + ')';
  if (!et) return;
  eo.hidden = false;
  if (emp === null || emp > 1000) { eo.textContent = 'Type what your employer pays as cents a mile, for example 70.'; return; }
  if (emp > 0 && emp < 2) { eo.textContent = 'Type cents, not dollars: for 70 cents type 70.'; return; }
  const e = amount(miles, emp), d = e - c, line = 'Employer: ' + m + ' x ' + dol(emp) + ' = ' + usd(e) + (d === 0 ? ', the same as the IRS rate.' : ', ' + usd(Math.abs(d)) + (d > 0 ? ' more' : ' less') + ' than at the IRS rate.');
  eo.textContent = line; copy += '\n' + line;
}
['irMiles', 'irKind', 'irWhen', 'irEmp'].forEach(i => { $(i).addEventListener('input', out); $(i).addEventListener('change', out); });
let used = false; $('maker').addEventListener('input', () => { if (!used) { used = true; ev('ir_use'); } });
document.querySelectorAll('.ir-chips button').forEach(b => b.addEventListener('click', () => { $('irMiles').value = Number(b.dataset.m).toLocaleString('en-US'); out(); ev('ir_chip'); }));
let timer;
$('irCopy').addEventListener('click', () => {
  const b = $('irCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy the sum'; }, 1600); };
  if (!copy) return done('Type the miles first');
  try { navigator.clipboard.writeText(copy).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('ir_copy');
});
out();
})();
