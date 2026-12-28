/* Discount calculator: sale price, what is left for the seller, customers needed or customers who can leave (28 Dec 2026). HTML and tables: build_discount.py.
   Test hook: window.__dc (calc, state). GA4: dsc_use {mode}, dsc_copy {what}. Address with #raise opens the price increase side. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('calculator'); if (!B || !$('dcP')) return;
  var up = false, used = {}, keep = { off: { d: 20, x: 30 }, up: { d: 10, x: 10 } }, A = B.querySelectorAll('.dc-p.a i'), M = B.querySelectorAll('.dc-p.b i');
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function num(v) { v = String(v).replace(/,/g, '').replace(/[^0-9.]/g, ''); v = parseFloat(v); return isFinite(v) ? v : 0; }
  function c2(v) { return Math.round((v + 1e-9) * 100) / 100; }
  function usd(v) { var a = Math.abs(v), s = a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (v < -0.004 ? '-$' : '$') + s; }
  function big(v) { return Math.abs(v) >= 1000 || Math.abs(v - Math.round(v)) < 0.005 ? (v < -0.5 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US') : usd(v); }
  function I(v) { return v.toLocaleString('en-US'); }
  function six(v) { return Math.round(v * 1e6) / 1e6; }
  /* the sums: p price, d percent, k what one costs, n customers. need = customers for the same money, gone = customers who can leave */
  function calc(p, d, k, isUp, n) {
    var np = c2(p * (isUp ? 1 + d / 100 : 1 - d / 100)), k0 = c2(p - k), k1 = c2(np - k), r = { np: np, k0: k0, k1: k1, need: null, gone: null };
    if (k0 > 0 && k1 > 0) { if (isUp) r.gone = Math.floor(six(n * (1 - k0 / k1))); else r.need = Math.ceil(six(n * k0 / k1)); }
    return r;
  }
  function state() { return { up: up, p: c2(num($('dcP').value)), d: Math.min(num($('dcD').value), up ? 300 : 99), k: c2(num($('dcK').value)), x: Math.round(num($('dcX').value)) }; }
  function mark(kind, m, d) {   /* yellow line and cell in the two tables */
    var t = document.querySelector('.dc-t[data-k="' + kind + '"]'); if (!t) return; var H = t.tHead.rows[0].cells, col = -1, i, best = null, R = t.tBodies[0].rows;
    for (i = 1; i < H.length; i++) { var on = parseFloat(H[i].textContent) === d; H[i].classList.toggle('on', on); if (on) col = i; }
    for (i = 0; i < R.length; i++) { var v = +R[i].getAttribute('data-m'); if (Math.abs(v - m) <= 5 && (best === null || Math.abs(v - m) < Math.abs(best - m))) best = v; }
    for (i = 0; i < R.length; i++) { var hit = +R[i].getAttribute('data-m') === best; R[i].classList.toggle('on', hit); for (var c = 1; c < R[i].cells.length; c++) R[i].cells[c].classList.toggle('on', hit && c === col); }
  }
  function draw() {
    var s = state(), r = calc(s.p, s.d, s.k, up, 100), T, N, cls = '', i, red = 0, more = 0, over = false;
    $('dcOld').textContent = usd(s.p); var nw = $('dcNew'); nw.textContent = usd(r.np); nw.className = nw.textContent.length > 9 ? 'xl' : nw.textContent.length > 7 ? 'long' : ''; $('dcSave').textContent = up ? usd(r.np - s.p) + ' more for each one' : usd(s.p - r.np) + ' less for the customer';
    $('dcH').textContent = usd(s.p) + ' x ' + String(Math.round((up ? 100 + s.d : 100 - s.d) * 100) / 10000).replace(/^\d+(\.\d)?$/, function (t) { return t.length === 1 ? t + '.00' : t + '0'; }) + ' = ' + usd(r.np);
    if (!s.p) { N = 'Type a price'; T = 'Then the rest fills itself.'; }
    else if (r.k0 <= 0) { cls = 'bad'; if (up && r.k1 > 0) { N = 'Raise it'; T = 'Today you keep nothing of this sale. At ' + usd(r.np) + ' you keep ' + usd(r.k1) + '.'; cls = 'good'; } else { N = 'You keep nothing'; T = 'It costs you ' + usd(s.k) + ' and you get ' + usd(s.p) + '. ' + (up ? 'This increase is too small.' : 'A discount only makes the hole bigger.'); } }
    else if (up) { N = I(r.gone) + (r.gone === 1 ? ' customer can leave' : ' customers can leave'); T = 'out of 100, and you still earn the same.'; cls = 'good'; red = r.gone; }
    else if (r.need === null) { cls = 'bad'; N = 'No number helps'; T = r.k1 < 0 ? 'At ' + usd(r.np) + ' you pay ' + usd(-r.k1) + ' on top of every sale.' : 'At ' + usd(r.np) + ' nothing is left of the sale.'; over = true; }
    else { N = I(r.need) + ' customers'; T = 'instead of 100, to earn the same as before.'; more = r.need - 100; }
    $('dcN').textContent = N; $('dcT').textContent = T; $('dcSay').className = 'dc-say ' + cls; B.classList.toggle('never', over); B.classList.toggle('up', up);
    for (i = 0; i < 100; i++) A[i].className = i >= 100 - red ? 'o' : ''; for (i = 0; i < 300; i++) M[i].className = i < more ? 'y' : '';
    $('dcL1').textContent = up && red ? 'They stay' : 'Today'; $('dcV1').textContent = up ? 100 - red : 100; $('dcL2').textContent = more > 300 ? 'More that you must find (300 drawn)' : 'More that you must find'; $('dcV2').textContent = over ? 'no end' : I(more);
    var K = $('dcKp'); K.textContent = 'You keep '; var b = document.createElement('b'); b.textContent = usd(r.k1); K.appendChild(b); K.appendChild(document.createTextNode(' of each sale instead of ' + usd(r.k0) + '.')); K.style.visibility = s.p ? '' : 'hidden';
    var n1 = Math.max(0, up ? 100 - s.x : 100 + s.x), was = 100 * r.k0, now = n1 * r.k1, X = $('dcXo'); X.textContent = 'Then you earn '; b = document.createElement('b'); b.textContent = big(now); b.className = now < was - 0.004 ? 'r' : 'g'; X.appendChild(b); X.appendChild(document.createTextNode(Math.abs(now - was) < 0.005 ? ', the same as today.' : ' instead of ' + big(was) + '.'));
    var m = s.p ? 100 * r.k0 / s.p : 0; mark('off', m, up ? NaN : s.d); mark('up', m, up ? s.d : NaN);
    Array.prototype.forEach.call($('dcC').children, function (c) { c.setAttribute('aria-pressed', +c.getAttribute('data-v') === s.d ? 'true' : 'false'); }); return r;
  }
  function touch() { var k = up ? 'raise' : 'discount'; if (!used[k]) { used[k] = 1; track('dsc_use', { mode: k }); } }
  function mode(v) {
    if (v === up) return; var s = state(); keep[up ? 'up' : 'off'] = { d: s.d, x: s.x }; up = v; var o = keep[up ? 'up' : 'off'], L = up ? [5, 10, 15, 20, 25, 30] : [10, 15, 20, 25, 30, 50];
    $('dcOff').setAttribute('aria-pressed', up ? 'false' : 'true'); $('dcUp').setAttribute('aria-pressed', up ? 'true' : 'false'); $('dcDl').textContent = up ? 'Increase' : 'Discount'; $('dcR').setAttribute('aria-label', up ? 'Increase in percent' : 'Discount in percent'); $('dcR').max = up ? 50 : 75; $('dcXl').textContent = up ? 'Say this many leave:' : 'Say this many more come:';
    Array.prototype.forEach.call($('dcC').children, function (c, i) { c.setAttribute('data-v', L[i]); c.textContent = L[i] + '%'; }); $('dcD').value = o.d; $('dcR').value = o.d; $('dcX').value = o.x; draw();
  }
  function pct(v) { $('dcD').value = v; $('dcR').value = v; touch(); draw(); }
  $('dcOff').addEventListener('click', function () { touch(); mode(false); }); $('dcUp').addEventListener('click', function () { mode(true); touch(); });
  $('dcR').addEventListener('input', function () { pct(this.value); }); $('dcC').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pct(b.getAttribute('data-v')); });
  ['dcP', 'dcD', 'dcK', 'dcX'].forEach(function (id) { var f = $(id); f.addEventListener('input', function () { if (id === 'dcD') $('dcR').value = num(f.value) || 1; touch(); draw(); }); f.addEventListener('focus', function () { f.select(); }); });
  function text() {
    var s = state(), r = calc(s.p, s.d, s.k, up, 100), a = usd(s.p) + (up ? ' plus ' : ' minus ') + s.d + '% = ' + usd(r.np) + '. ';
    if (r.k0 <= 0) return a + 'One costs me ' + usd(s.k) + '.'; return a + 'One costs me ' + usd(s.k) + ', so I keep ' + usd(r.k1) + ' instead of ' + usd(r.k0) + '. ' + (up ? r.gone + ' of 100 customers can leave and I earn the same.' : r.need === null ? 'No number of customers makes up for it.' : 'I need ' + I(r.need) + ' customers instead of 100 to earn the same.') + '\nhttps://tools.gantry.work/discount-calculator.html' + (up ? '#raise' : '');
  }
  function put(b, t, back) { var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  $('dcCp').addEventListener('click', function () { put(this, text(), 'Copy the result'); track('dsc_copy', { what: 'result' }); });
  Array.prototype.forEach.call(document.querySelectorAll('.cx-c'), function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('dsc_copy', { what: 'formula' }); }); });
  if (/^#(raise|up)$/.test(location.hash)) { mode(true); setTimeout(function () { B.scrollIntoView({ block: 'start' }); }, 60); }
  window.addEventListener('hashchange', function () { if (/^#(raise|up)$/.test(location.hash)) { mode(true); B.scrollIntoView({ block: 'start' }); } });
  draw(); window.__dc = { calc: calc, state: state, text: text, draw: draw };
})();
