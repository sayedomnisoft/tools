/* Inventory tracker page: the list, one message per supplier, copy buttons, the box after a download (28 Dec 2026). Texts window.SK come from build_stocktrack.py.
   Test hooks: window.__sk (rows, sum, text, tsv, pick). GA4: stk_use, stk_file, stk_copy {what}, kit_offer_view, kit_offer_click {place}. */
(function () {
  'use strict';
  var D = window.SK, $ = function (id) { return document.getElementById(id); }, T = $('skR'); if (!D || !T) return;
  var used = 0, cur = null, NONE = '\u0000';
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function r2(v) { return Math.round(v * 100) / 100; }
  function num(v) { v = String(v).replace(/[^0-9.]/g, ''); if (v === '' || v === '.') return null; v = parseFloat(v); return isFinite(v) ? Math.min(r2(v), 1e6) : null; }
  function N(v) { return v.toLocaleString('en-SG', { maximumFractionDigits: 2 }); }
  function inp(tr, c) { return tr.querySelector('.' + c + ' input'); }
  function one(tr) {
    var left = num(inp(tr, 'l').value) || 0, at = num(inp(tr, 'a').value), up = num(inp(tr, 'u').value), n = inp(tr, 'n').value.trim(), s = inp(tr, 'p').value.trim();
    var q = at === null || left > at ? 0 : Math.max(1, r2((up === null ? 2 * at : up) - left));          // the same rule as in the workbook
    return { tr: tr, n: n, s: s, left: left, at: at, up: up, q: q, k: q ? (left <= 0 ? 3 : 2) : at === null ? 4 : 0, say: q ? 'Order ' + N(q) : at === null ? 'Set a level' : 'OK' };
  }
  function rows() { return Array.prototype.map.call(T.rows, one); }
  function key(x) { return x.s ? x.s.toLowerCase() : NONE; }
  function groups(L) { var G = [], at = {}; L.forEach(function (x) { if (!x.q) return; var k = key(x); if (!(k in at)) { at[k] = G.length; G.push({ k: k, s: x.s, L: [] }); } G[at[k]].L.push(x); }); return G; }
  function sum(L) { return { go: L.filter(function (x) { return x.q; }).length, sup: groups(L).length, zero: L.filter(function (x) { return x.left <= 0; }).length }; }
  function text(g) {
    if (!g) return 'Nothing to order right now. Press a minus button a few times and watch the list change.';
    var us = $('skUs').value.trim() || 'Your business', fit = function (t) { return t.replace(/\{(\w+)\}/g, function (m, k) { return k === 'name' ? g.s : k === 'us' ? us : m; }); };
    return (g.s ? fit(D.open) : D.open.replace(' {name}', '')) + '\n' + g.L.map(function (x) { return N(x.q) + ' x ' + (x.n || '(item)'); }).join('\n') + '\n' + fit(D.close);
  }
  function draw() {
    var L = rows(), s = sum(L), G = groups(L), g = G.filter(function (x) { return x.k === cur; })[0] || G[0] || null; cur = g ? g.k : null;
    L.forEach(function (x, i) {
      var b = x.tr.querySelector('.s button'), was = b.textContent; b.textContent = x.say; b.className = 'iv-b s' + x.k; b.setAttribute('aria-label', x.say + ', ' + (x.n || 'line ' + (i + 1)) + (x.q ? ', read the message' : '')); if (was !== x.say && x.q && !/^Order/.test(was)) { x.tr.classList.remove('hit'); void x.tr.offsetWidth; x.tr.classList.add('hit'); }
      x.tr.classList.toggle('on', !!g && x.q > 0 && key(x) === g.k); x.tr.classList.toggle('zero', x.left <= 0); x.tr.querySelector('[data-d="-1"]').disabled = x.left <= 0;
      [['n', 'Item'], ['p', 'Supplier'], ['l', 'Left'], ['a', 'Order again at'], ['u', 'Fill up to']].forEach(function (p) { inp(x.tr, p[0]).setAttribute('aria-label', p[1] + ', line ' + (i + 1)); }); x.tr.querySelector('.x button').setAttribute('aria-label', 'Remove line ' + (i + 1)); x.tr.querySelector('[data-d="-1"]').setAttribute('aria-label', 'One less, line ' + (i + 1)); x.tr.querySelector('[data-d="1"]').setAttribute('aria-label', 'One more, line ' + (i + 1));
    });
    $('skA').textContent = s.go; $('skB').textContent = s.sup; $('skC').textContent = s.zero; $('skN').textContent = L.length + ' on the list'; $('skAdd').disabled = L.length >= 30;
    var P = $('skP'), foc = P.contains(document.activeElement); P.textContent = ''; G.forEach(function (x) { var b = document.createElement('button'), c = document.createElement('b'); b.type = 'button'; b.className = 'sk-p'; b.appendChild(document.createTextNode(x.s || 'No supplier named')); c.textContent = x.L.length; b.appendChild(c); b.setAttribute('aria-pressed', x === g ? 'true' : 'false'); b.addEventListener('click', function () { touch(); cur = x.k; draw(); }); P.appendChild(b); if (foc && x === g) b.focus(); });
    P.parentNode.style.visibility = G.length ? '' : 'hidden'; $('skX').textContent = text(g); $('skM').classList.toggle('none', !g); return s;
  }
  function touch() { if (!used) { used = 1; track('stk_use'); } }
  function tip(x) { var d = $('skDo'); if (d) { d.textContent = x; } }
  T.addEventListener('input', function (e) { touch(); var x = one(e.target.closest('tr')); if (x.q) cur = key(x); draw(); });
  T.addEventListener('change', function (e) { if (/^[lau]$/.test(e.target.closest('td').className)) { var v = num(e.target.value); e.target.value = v === null ? '' : String(v); } draw(); });
  T.addEventListener('focusin', function (e) { var td = e.target.closest('td'); if (e.target.select && td && /^[lau]$/.test(td.className)) e.target.select(); });
  T.addEventListener('click', function (e) {
    var d = e.target.closest('[data-d]'), s = e.target.closest('.s button'), b = e.target.closest('.x button'), tr = e.target.closest('tr'); if (!d && !s && !b) return; touch();
    if (d) {
      var i = inp(tr, 'l'), a = one(tr), v = Math.max(0, r2(a.left + +d.getAttribute('data-d'))); i.value = String(v); d.classList.remove('hint'); var x = one(tr); if (x.q) cur = key(x); draw();
      if (!a.q && x.q) { tip((x.n || 'This item') + ' joined the order: ' + N(x.left) + ' left, you order again at ' + N(x.at) + '.'); $('skLive').textContent = $('skDo').textContent; } else if (a.q && !x.q) tip((x.n || 'This item') + ' is off the order again.'); return;
    }
    if (s) { var y = one(tr); if (y.q) { cur = key(y); draw(); if (window.innerWidth < 861) $('skM').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } else if (y.at === null) inp(tr, 'a').focus(); return; }
    var nx = tr.nextElementSibling || tr.previousElementSibling; if (T.rows.length > 1) { tr.remove(); if (nx) inp(nx, 'n').focus({ preventScroll: true }); } else tr.querySelectorAll('input').forEach(function (i) { i.value = ''; }); draw();
  });
  $('skAdd').addEventListener('click', function () { if (T.rows.length >= 30) return; touch(); var tr = T.rows[0].cloneNode(true); tr.classList.remove('hit'); tr.querySelectorAll('.hint').forEach(function (b) { b.classList.remove('hint'); }); tr.querySelectorAll('input').forEach(function (i) { i.value = ''; }); T.appendChild(tr); draw(); inp(tr, 'n').focus(); });
  $('skUs').addEventListener('input', function () { touch(); draw(); });
  function tsv() { return [['Item', 'Supplier', 'Left', 'Order again at', 'Fill up to', 'Today'].join('\t')].concat(rows().map(function (x) { return [x.n, x.s, x.left, x.at === null ? '' : x.at, x.up === null ? '' : x.up, x.say].join('\t'); })).join('\n'); }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function copy(t, el, back) { var ok = function () { el.textContent = 'Copied'; clearTimeout(el._t); el._t = setTimeout(function () { el.textContent = back; }, 1700); $('skLive').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); } }
  $('skTab').addEventListener('click', function () { copy(tsv(), this, 'Copy the list'); track('stk_copy', { what: 'list' }); });
  $('skCp').addEventListener('click', function () { copy($('skX').textContent, this, 'Copy the message'); track('stk_copy', { what: 'message' }); });
  document.querySelectorAll('.cx-c').forEach(function (b) { b.addEventListener('click', function () { copy(b.getAttribute('data-c'), b.querySelector('span'), 'Copy'); track('stk_copy', { what: 'formula' }); }); });
  document.querySelectorAll('[data-f]').forEach(function (a) { a.addEventListener('click', function () { track('stk_file', { file: a.getAttribute('data-f') }); var n = $('cxNext'); if (n && n.hidden) { n.hidden = false; track('kit_offer_view', { place: 'after-download', theme: 'stock' }); } }); });
  document.querySelectorAll('[data-k]').forEach(function (a) { a.addEventListener('click', function () { track('kit_offer_click', { place: a.getAttribute('data-k'), theme: 'stock' }); }); });
  var pk = $('pack'); if (pk && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); track('kit_offer_view', { place: 'compare', theme: 'stock' }); } }, { threshold: 0.35 }); io.observe(pk); }
  window.__sk = { rows: rows, sum: function () { return sum(rows()); }, text: function () { return $('skX').textContent; }, tsv: tsv, draw: draw };
  draw(); T.rows[0].querySelector('[data-d="-1"]').classList.add('hint');
})();
