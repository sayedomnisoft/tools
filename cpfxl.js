/* CPF sheet page: the little sheet, copy buttons, the box after a download (28 Dec 2026). Data window.CX comes from build_cpfxl.py.
   Test hooks: window.__cx (cpf, sdl, rows, sum, tsv). GA4: cxl_use, cxl_file, cxl_copy, kit_offer_view, kit_offer_click {place}. */
(function () {
  'use strict';
  var D = window.CX, $ = function (id) { return document.getElementById(id); }, T = $('cxR');
  if (!D || !T) return;
  var fl = function (x) { return Math.floor(Math.round(x * 1e6) / 1e6); }, used = 0;
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function num(v) { v = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isFinite(v) ? Math.min(v, 1e6) : 0; }
  function cpf(k, w) {
    var r = D.r[k], t, e; if (!r || w <= 50) return [0, 0];
    if (w <= 500) { t = r[0] * w / 1000; e = 0; } else if (w <= 750) { e = r[2] * (w - 500) / 1000; t = r[0] * w / 1000 + e; } else { e = r[1] * Math.min(w, 8000) / 1000; t = (r[0] + r[1]) * Math.min(w, 8000) / 1000; }
    t = fl(t + 0.5); e = fl(e); return [t - e, e];
  }
  function sdl(w) { return w <= 0 ? 0 : Math.min(11.25, Math.max(2, w * 0.0025)); }
  function N(v) { v = Math.round(v * 100) / 100; var d = v % 1 ? 2 : 0; return v.toLocaleString('en-SG', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function rows() {
    return Array.prototype.map.call(T.rows, function (tr) {
      var g = tr.querySelector('select').value, w = num(tr.querySelector('.p input').value), c = cpf(g, w);
      return { tr: tr, n: tr.querySelector('.n input').value, g: g, w: w, er: c[0], ee: c[1], home: w - c[1], sdl: sdl(w) };
    });
  }
  function sum(L) { var s = { home: 0, er: 0, ee: 0, w: 0, sd: 0 }; L.forEach(function (x) { s.home += x.home; s.er += x.er; s.ee += x.ee; s.w += x.w; s.sd += x.sdl; }); s.sd = fl(s.sd); s.board = s.er + s.ee + s.sd; s.cost = s.w + s.er + s.sd; return s; }
  function draw() {
    var L = rows(), s = sum(L);
    L.forEach(function (x, i) {
      x.tr.querySelector('.r b').textContent = N(x.er); x.tr.querySelector('.e b').textContent = N(x.ee); x.tr.querySelector('.h b').textContent = N(x.home); x.tr.classList.toggle('up', x.g === '1' || x.g === '2');
      x.tr.querySelector('.n input').setAttribute('aria-label', 'Name, line ' + (i + 1)); x.tr.querySelector('select').setAttribute('aria-label', 'Age or status, line ' + (i + 1));
      x.tr.querySelector('.p input').setAttribute('aria-label', 'Pay this month in dollars, line ' + (i + 1)); x.tr.querySelector('.x button').setAttribute('aria-label', 'Remove line ' + (i + 1));
    });
    $('cxA').textContent = 'S$' + N(s.home); $('cxB').textContent = 'S$' + N(s.board); $('cxC').textContent = 'S$' + N(s.cost);
    $('cxN').textContent = L.length + (L.length === 1 ? ' person' : ' people'); $('cxAdd').disabled = L.length >= 30; return s;
  }
  function touch() { if (!used) { used = 1; track('cxl_use'); } }
  T.addEventListener('input', function () { touch(); draw(); });
  T.addEventListener('change', function (e) { if (e.target.closest('.p')) { var v = num(e.target.value); e.target.value = v ? N(v) : ''; } draw(); });
  T.addEventListener('focusin', function (e) { if (e.target.closest('.p') && e.target.select) e.target.select(); });
  T.addEventListener('click', function (e) {
    var b = e.target.closest('.x button'); if (!b) return; touch(); var tr = b.closest('tr'), nx = tr.nextElementSibling || tr.previousElementSibling;
    if (T.rows.length > 1) { tr.remove(); if (nx) nx.querySelector('.p input').focus({ preventScroll: true }); } else { tr.querySelector('.n input').value = ''; tr.querySelector('.p input').value = ''; }
    draw();
  });
  $('cxAdd').addEventListener('click', function () {
    if (T.rows.length >= 30) return; touch(); var tr = T.rows[0].cloneNode(true); tr.querySelector('.n input').value = ''; tr.querySelector('.p input').value = ''; tr.querySelector('select').value = '0'; T.appendChild(tr); draw(); tr.querySelector('.n input').focus();
  });
  function tsv() {
    var L = rows(), s = sum(L), o = [['Name', 'Age or status', 'Pay', 'CPF you add', 'CPF from their pay', 'Take-home pay'].join('\t')];
    L.forEach(function (x) { o.push([x.n, D.who.filter(function (w) { return w[0] === x.g; })[0][1], x.w, x.er, x.ee, Math.round(x.home * 100) / 100].join('\t')); });
    o.push(['Together', '', Math.round(s.w * 100) / 100, s.er, s.ee, Math.round(s.home * 100) / 100].join('\t')); return o.join('\n');
  }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function copy(t, el, back) { var ok = function () { el.textContent = 'Copied'; clearTimeout(el._t); el._t = setTimeout(function () { el.textContent = back; }, 1700); $('cxLive').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); } }
  $('cxCopy').addEventListener('click', function () { copy(tsv(), this, 'Copy the table'); track('cxl_copy', { what: 'table' }); });
  document.querySelectorAll('.cx-c').forEach(function (b) { b.addEventListener('click', function () { copy(b.getAttribute('data-c'), b.querySelector('span'), 'Copy'); track('cxl_copy', { what: 'formula' }); }); });
  /* after a download: say plainly what the free sheet leaves open */
  document.querySelectorAll('[data-f]').forEach(function (a) { a.addEventListener('click', function () {
    track('cxl_file', { file: a.getAttribute('data-f') }); var n = $('cxNext'); if (n && n.hidden) { n.hidden = false; track('kit_offer_view', { place: 'after-download', theme: 'pay' }); }
  }); });
  document.querySelectorAll('[data-k]').forEach(function (a) { a.addEventListener('click', function () { track('kit_offer_click', { place: a.getAttribute('data-k'), theme: 'pay' }); }); });
  var pk = $('pack'); if (pk && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); track('kit_offer_view', { place: 'compare', theme: 'pay' }); } }, { threshold: 0.35 }); io.observe(pk); }
  window.__cx = { cpf: cpf, sdl: sdl, rows: rows, sum: function () { return sum(rows()); }, tsv: tsv, draw: draw };
  draw();
})();
