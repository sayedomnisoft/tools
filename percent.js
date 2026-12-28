/* Percentage increase calculator (28 Dec 2026). HTML and tables: build_percent.py. Three boxes: the two that were typed last count, the third is the answer.
   Test hook: window.__pi {read, solve, state}. GA4: pci_use {answer}, pci_example, pci_copy. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('calculator'); if (!B || !$('piO')) return;
  var F = { o: $('piO'), p: $('piP'), n: $('piN') }, BOX = { o: $('piA'), p: $('piB'), n: $('piC') }, order = ['o', 'n', 'p'], used = {};   /* newest first; the last one is worked out */
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function read(t) {   /* 1,250.50  1250,5  $80  +25%  -20 : a comma before exactly three digits is a thousands sign */
    t = String(t == null ? '' : t).replace(/\u2212/g, '-').replace(/[^0-9.,\-]/g, ''); if (!/\d/.test(t)) return null; var neg = t.charAt(0) === '-'; t = t.replace(/-/g, '');
    if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+,\d*$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '.'); var i = t.indexOf('.'); if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, '');
    var v = parseFloat(t); return isFinite(v) ? (neg ? -v : v) : null;
  }
  function near(v, d) { var k = Math.pow(10, d), a = Math.abs(v), r = Math.round(a * k * (1 + 1e-13)) / k; return v < 0 ? -r : r; }
  function num(v) { var a = Math.abs(v), d = a === 0 || a >= 1 ? 2 : Math.min(8, 2 - Math.floor(Math.log(a) / Math.LN10)); v = near(v, d); if (v === 0) v = 0; return v.toLocaleString('en-US', { maximumFractionDigits: d }); }
  function pc(v) { return num(v).replace(/^-/, ''); }
  function full(v) { return near(v, 8).toLocaleString('en-US', { maximumFractionDigits: 8 }); }   /* a factor or a share: every digit that counts */
  function share(p) { return full(+num(Math.abs(p)).replace(/,/g, '') / 100); }   /* 30.43% -> 0.3043: the same digits as the percentage on the screen */
  function solve(q, s) {   /* q = the box to work out; s = {o, p, n} */
    if (q === 'p') return s.o === null || s.n === null || s.o <= 0 ? null : (s.n - s.o) / s.o * 100; if (q === 'n') return s.o === null || s.p === null ? null : s.o * (1 + s.p / 100); return s.n === null || s.p === null || s.p <= -100 ? null : s.n / (1 + s.p / 100);
  }
  function state() { var q = order[2], s = { o: read(F.o.value), p: read(F.p.value), n: read(F.n.value) }; s[q] = null; s[q] = solve(q, s); s.q = q; s.y = read($('piY').value); return s; }
  function size(e, a, b) { var L = String(e.value === undefined ? e.textContent : e.value).length; e.classList.toggle('long', L > a && L <= b); e.classList.toggle('xl', L > b); }
  function draw() {
    var s = state(), q = s.q, S = $('piS'), T = $('piT'), d, k; for (k in F) BOX[k].classList.toggle('is', k === q);
    F[q].value = s[q] === null ? '' : q === 'p' ? (near(s.p, 2) > 0 ? '+' : '') + num(s.p) : num(s[q]); for (k in F) size(F[k], k === 'p' ? 6 : 7, k === 'p' ? 9 : 11);
    var all = s.o !== null && s.n !== null && s.p !== null, good = all && s.o > 0 && s.n >= 0, G = $('piG'); S.className = '';
    if (!good) { S.className = 'txt'; if (q === 'p' && s.o !== null && s.n !== null) { S.textContent = 'No percentage here'; T.textContent = s.o === 0 ? 'The old number is 0. Say it with the two numbers: from 0 to ' + num(s.n) + '.' : 'With a number below 0, say the two numbers: from ' + num(s.o) + ' to ' + num(s.n) + '.'; } else if (s.p !== null && s.p <= -100 && q === 'o') { S.textContent = 'Nothing is left'; T.textContent = '100% less is 0. There is no way back from there.'; } else if (all) { S.textContent = 'Less than nothing'; T.textContent = 'More than 100% less gives a number below 0.'; } else { S.textContent = 'Fill in two boxes'; T.textContent = 'The third comes by itself.'; } }
    else { d = s.n - s.o; var P = near(s.p, 2); S.textContent = P === 0 && Math.abs(d) < 1e-12 ? 'No change' : pc(s.p) + '% ' + (d > 0 ? 'more' : 'less'); size(S, 10, 99); T.textContent = 'From ' + num(s.o) + ' to ' + num(s.n) + '. The difference is ' + num(Math.abs(d)) + '.'; }
    B.classList.toggle('none', !good); $('piCp').disabled = !good; $('piH').textContent = !good ? '' : q === 'p' ? num(Math.abs(d)) + ' / ' + num(s.o) + ' = ' + share(s.p) + ' = ' + pc(s.p) + '%' : q === 'n' ? num(s.o) + ' x ' + full(1 + s.p / 100) + ' = ' + num(s.n) : num(s.n) + ' / ' + full(1 + s.p / 100) + ' = ' + num(s.o);
    var b = good && s.n > 0 && Math.abs(d) > 1e-12 ? (s.o - s.n) / s.n * 100 : null; $('piK').textContent = b === null ? (good && s.n === 0 ? 'From 0 there is no way back in percent.' : good ? 'Nothing to do.' : '') : 'From ' + num(s.n) + ' to ' + num(s.o) + ' is ' + (d > 0 ? 'only ' : '') + pc(b) + '% ' + (d > 0 ? 'less' : 'more') + '.';
    var Y = $('piYo'), on = good && s.y !== null && s.y > 0 && s.y !== 1 && s.n > 0; Y.className = on ? '' : 'q'; Y.textContent = on ? pc((Math.pow(s.n / s.o, 1 / s.y) - 1) * 100) + '% ' + (d >= 0 ? 'more' : 'less') + ' every year' : 'for the average per year';
    if (good) picture(s.o, s.n, d); return s;
  }
  function picture(o, n, d) {
    var G = $('piG'), H = 100 / Math.max(o, n), room = 72, a = o * H * room / 100, b = n * H * room / 100, x = Math.abs(b - a), X = G.querySelector('.n .x'), K = G.querySelector('.n .k'), u = $('piGx'); G.classList.toggle('down', d < 0); G.classList.toggle('same', Math.abs(d) < 1e-12);
    G.querySelector('.o i').style.height = Math.max(a, 1) + '%'; K.style.height = (d >= 0 ? a : b) + '%'; X.style.height = x + '%'; u.textContent = Math.abs(d) < 1e-12 ? '' : (d > 0 ? '+' : '-') + num(Math.abs(d)); u.classList.toggle('up', x < 13); size(u, 8, 99);
    $('piGo').textContent = num(o); $('piGn').textContent = num(n); size($('piGo'), 9, 99); size($('piGn'), 9, 99); $('piGn').style.marginBottom = x < 13 && x > 0 ? '38px' : '';
  }
  function typed(k) { order = [k].concat(order.filter(function (q) { return q !== k; })); if (k === 'p' && order[1] === 'n' && !used.n) order = ['p', 'o', 'n']; used[k] = 1; var s = draw(); if (!used['=' + s.q]) { used['=' + s.q] = 1; track('pci_use', { answer: s.q === 'p' ? 'percent' : s.q === 'n' ? 'new' : 'old' }); } }
  Object.keys(F).forEach(function (k) { F[k].addEventListener('input', function () { typed(k); }); F[k].addEventListener('focus', function () { this.select(); }); }); $('piY').addEventListener('input', draw); $('piY').addEventListener('focus', function () { this.select(); });
  Array.prototype.forEach.call(B.querySelectorAll('.pi-e [data-o]'), function (b) { b.addEventListener('click', function () { F.o.value = b.getAttribute('data-o'); F.n.value = b.getAttribute('data-n'); $('piY').value = b.getAttribute('data-y'); order = ['o', 'n', 'p']; used = {}; draw(); track('pci_example', { what: b.textContent }); }); });
  function text() { var s = state(); if (s.o === null || s.n === null || s.p === null || s.o <= 0) return ''; var t = 'From ' + num(s.o) + ' to ' + num(s.n) + ' is ' + pc(s.p) + '% ' + (s.n >= s.o ? 'more' : 'less') + '.'; if (s.y > 0 && s.y !== 1 && s.n > 0) t += ' Over ' + num(s.y) + ' years that is ' + pc((Math.pow(s.n / s.o, 1 / s.y) - 1) * 100) + '% a year.'; return t; }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(b, t, back) { var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  $('piCp').addEventListener('click', function () { var t = text(); if (t) { put(this, t, 'Copy the sentence'); track('pci_copy', { what: 'sentence' }); } });
  Array.prototype.forEach.call(document.querySelectorAll('.dc-f .cx-c'), function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('pci_copy', { what: 'formula' }); }); });
  window.__pi = { read: read, num: num, solve: solve, state: state, text: text }; draw();
})();
