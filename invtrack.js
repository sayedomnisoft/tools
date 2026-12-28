/* Invoice tracker page: the list, the message, copy buttons, the box after a download (28 Dec 2026). Texts window.IV come from build_invtrack.py.
   Test hooks: window.__iv (rows, sum, text, tsv, setToday). GA4: ivt_use, ivt_file, ivt_copy {what}, kit_offer_view, kit_offer_click {place}. */
(function () {
  'use strict';
  var D = window.IV, $ = function (id) { return document.getElementById(id); }, T = $('ivR'); if (!D || !T) return;
  var NM = ['', 'Friendly', 'Firm', 'Final'], MO = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), used = 0, cur = T.rows[0], now = mid(new Date());
  function mid(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function num(v) { v = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isFinite(v) ? Math.min(Math.round(v * 100) / 100, 1e8) : 0; }
  function N(v, full) { var d = full || Math.round(v * 100) % 100 ? 2 : 0; return v.toLocaleString('en-SG', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function show(d) { return d.getDate() + ' ' + MO[d.getMonth()] + ' ' + d.getFullYear(); }
  function read(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!m || +m[1] < 1990) return null; return new Date(+m[1], m[2] - 1, +m[3], 12); }
  function plus(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function one(tr) {
    var q = function (c) { return tr.querySelector('.' + c + ' input').value.trim(); }, due = read(q('d')), a = num(q('a')), off = due ? Math.round((due - now) / 864e5) : null, late = off === null || a <= 0 ? 0 : Math.max(0, -off);
    var st = late >= 30 ? 3 : late >= 14 ? 2 : late >= 3 ? 1 : 0;
    var say = !a ? 'No amount' : off === null ? 'Pick a date' : st ? NM[st] : late ? 'Late, wait' : off === 0 ? 'Due today' : off === 1 ? 'Due tomorrow' : 'Due in ' + off + ' days';
    return { tr: tr, n: q('n'), no: q('i'), due: due, a: a, off: off, late: late, st: st, say: say };
  }
  function rows() { return Array.prototype.map.call(T.rows, one); }
  function sum(L) { var s = { all: 0, late: 0, go: 0 }; L.forEach(function (x) { s.all += x.a; if (x.late) s.late += x.a; if (x.st) s.go++; }); s.all = Math.round(s.all * 100) / 100; s.late = Math.round(s.late * 100) / 100; return s; }
  function first(n) { return n.split('(')[0].trim() || 'there'; }
  function text(x) {
    if (!x.a) return 'Type an amount and this line gets its message.'; if (!x.due) return 'Pick a due date and this line gets its message.';
    if (!x.st) return 'Nothing to send yet. If the money is not there, the first reminder goes out on ' + show(plus(x.due, 3)) + ', three days after the due date.';
    var v = { name: first(x.n), invoice: x.no || '(number)', amount: 'S$' + N(x.a, true), due: show(x.due), days: x.late, us: $('ivUs').value.trim() || 'Your business' };
    return D.t[x.st - 1].replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; });
  }
  function draw() {
    var L = rows(), s = sum(L); if (!cur || !cur.isConnected) cur = T.rows[0];
    L.forEach(function (x, i) {
      var b = x.tr.querySelector('.s button'); b.textContent = x.say; b.className = 'iv-b s' + x.st; b.setAttribute('aria-label', x.say + ', read the message for ' + (x.n || 'line ' + (i + 1))); b.setAttribute('aria-pressed', x.tr === cur ? 'true' : 'false');
      x.tr.querySelector('.l b').textContent = x.late; x.tr.querySelector('.l i').textContent = x.late === 1 ? ' day late' : ' days late'; x.tr.classList.toggle('late', x.late > 0); x.tr.classList.toggle('on', x.tr === cur);
      [['n', 'Customer'], ['i', 'Invoice number'], ['d', 'Due date'], ['a', 'Still owed']].forEach(function (p) { x.tr.querySelector('.' + p[0] + ' input').setAttribute('aria-label', p[1] + ', line ' + (i + 1)); }); x.tr.querySelector('.x button').setAttribute('aria-label', 'Remove line ' + (i + 1));
    });
    $('ivA').textContent = 'S$' + N(s.all); $('ivB').textContent = 'S$' + N(s.late); $('ivC').textContent = s.go; $('ivA').closest('.iv-box').classList.toggle('long', Math.max($('ivA').textContent.length, $('ivB').textContent.length) > 10); $('ivN').textContent = L.length + ' open'; $('ivAdd').disabled = L.length >= 30;
    var c = one(cur), st = $('ivSt'); $('ivTo').textContent = first(c.n); st.textContent = c.say; st.className = 'iv-b s' + c.st; $('ivX').textContent = text(c); $('ivM').classList.toggle('none', !c.st); return s;
  }
  function touch() { if (!used) { used = 1; track('ivt_use'); } }
  function pick(tr) { cur = tr; draw(); }
  T.addEventListener('input', function (e) { touch(); var tr = e.target.closest('tr'); if (tr) cur = tr; draw(); });
  T.addEventListener('change', function (e) { if (e.target.closest('.a')) { var v = num(e.target.value); e.target.value = v ? N(v) : ''; } draw(); });
  T.addEventListener('focusin', function (e) { if (e.target.closest('.a') && e.target.select) e.target.select(); });
  T.addEventListener('click', function (e) {
    var s = e.target.closest('.s button'), b = e.target.closest('.x button');
    if (s) { touch(); pick(s.closest('tr')); if (window.innerWidth < 861) $('ivM').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    if (!b) return; touch(); var tr = b.closest('tr'), nx = tr.nextElementSibling || tr.previousElementSibling;
    if (T.rows.length > 1) { tr.remove(); if (nx) nx.querySelector('.n input').focus({ preventScroll: true }); } else { tr.querySelectorAll('input').forEach(function (i) { i.value = ''; }); } draw();
  });
  $('ivAdd').addEventListener('click', function () { if (T.rows.length >= 30) return; touch(); var tr = T.rows[0].cloneNode(true); tr.querySelectorAll('input').forEach(function (i) { i.value = ''; }); T.appendChild(tr); cur = tr; draw(); tr.querySelector('.n input').focus(); });
  $('ivUs').addEventListener('input', function () { touch(); draw(); });
  function tsv() { return [['Customer', 'Invoice', 'Due date', 'Still owed', 'Days late', 'Today'].join('\t')].concat(rows().map(function (x) { return [x.n, x.no, x.due ? show(x.due) : '', x.a, x.late, x.say].join('\t'); })).join('\n'); }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function copy(t, el, back) { var ok = function () { el.textContent = 'Copied'; clearTimeout(el._t); el._t = setTimeout(function () { el.textContent = back; }, 1700); $('ivLive').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); } }
  $('ivTab').addEventListener('click', function () { copy(tsv(), this, 'Copy the list'); track('ivt_copy', { what: 'list' }); });
  $('ivCp').addEventListener('click', function () { copy($('ivX').textContent, this, 'Copy the message'); track('ivt_copy', { what: 'message' }); });
  document.querySelectorAll('.cx-c').forEach(function (b) { b.addEventListener('click', function () { copy(b.getAttribute('data-c'), b.querySelector('span'), 'Copy'); track('ivt_copy', { what: 'formula' }); }); });
  document.querySelectorAll('[data-f]').forEach(function (a) { a.addEventListener('click', function () { track('ivt_file', { file: a.getAttribute('data-f') }); var n = $('cxNext'); if (n && n.hidden) { n.hidden = false; track('kit_offer_view', { place: 'after-download', theme: 'cash' }); } }); });
  document.querySelectorAll('[data-k]').forEach(function (a) { a.addEventListener('click', function () { track('kit_offer_click', { place: a.getAttribute('data-k'), theme: 'cash' }); }); });
  var pk = $('pack'); if (pk && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); track('kit_offer_view', { place: 'compare', theme: 'cash' }); } }, { threshold: 0.35 }); io.observe(pk); }
  function setToday(d) { now = mid(d); Array.prototype.forEach.call(T.rows, function (tr) { var o = tr.getAttribute('data-o'); if (o !== null) tr.querySelector('.d input').value = iso(plus(now, +o)); }); return draw(); }
  window.__iv = { rows: rows, sum: function () { return sum(rows()); }, text: function () { return text(one(cur)); }, tsv: tsv, setToday: setToday, draw: draw };
  setToday(now);
})();
