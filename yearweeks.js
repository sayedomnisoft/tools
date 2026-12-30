/* How many weeks in a year (30 Dec 2026). HTML: build_yearweeks.py. Dates are whole day numbers (UTC). Nothing is sent. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('ywLive')) return;
  var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  function dn(y, m, d) { return Date.UTC(y, m - 1, d) / 864e5; }
  function dow(n) { return (new Date(n * 864e5).getUTCDay() + 6) % 7; } /* Monday is 0 */
  function plural(n, w) { return n.toLocaleString('en-US') + ' ' + w + (n === 1 ? '' : 's'); }
  function weeks(n) { var w = Math.floor(n / 7), d = n % 7; return d ? plural(w, 'week') + ' and ' + plural(d, 'day') : plural(w, 'week'); }
  function num(x) { return (Math.round(x * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  /* days from a up to, not including, b that fall on the first `per` days of the week */
  function count(a, b, per) {
    var n = b - a, full = Math.floor(n / 7), c = full * per, i;
    for (i = a + full * 7; i < b; i++) if (dow(i) < per) c++;
    return c;
  }
  function out(box, big, text, bad) {
    var p = document.createElement('p'), q = document.createElement('p');
    p.className = 'yw-big'; p.textContent = big; q.textContent = text;
    box.textContent = ''; box.appendChild(p); box.appendChild(q); box.classList.toggle('yw-bad', !!bad);
    var b = document.querySelector('[data-from="' + box.id + '"]'); b.disabled = !!bad;
  }

  function live() {
    var t = new Date(), y = t.getFullYear(), now = dn(y, t.getMonth() + 1, t.getDate()), a = dn(y, 1, 1), n = dn(y + 1, 1, 1) - a, gone = now - a, left = n - gone;
    var short = function (d) { return Math.floor(d / 7) + ' wk ' + (d % 7) + ' d'; };
    $('ywLiveH').textContent = y + ' today: ' + weeks(n) + ' in the year';
    $('ywGone').textContent = short(gone); $('ywLeft').textContent = short(left); $('ywDays').textContent = String(left);
    $('ywGone').title = weeks(gone); $('ywLeft').title = weeks(left);
    $('ywLive').hidden = false;
    all('.yw-t tr[data-y]').forEach(function (r) { r.classList.toggle('yw-on', Number(r.getAttribute('data-y')) === y); });
  }

  function read(v) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || '');
    if (!m || +m[1] < 1900 || +m[1] > 2199) return null;
    return dn(+m[1], +m[2], +m[3]);
  }
  function between() {
    var a = read($('ywFrom').value), b = read($('ywTo').value), box = $('ywBetween');
    if (a === null || b === null) return out(box, 'Pick two dates', 'Both dates need a year from 1900 to 2199.', true);
    var back = b < a, x;
    if (back) { x = a; a = b; b = x; }
    if ($('ywIncl').checked) b += 1;
    var n = b - a;
    out(box, weeks(n), plural(n, 'calendar day') + ', ' + plural(count(a, b, 5), 'weekday') + ' Monday to Friday.' + (back ? ' The end date is before the start date, so the dates are counted the other way round.' : ''));
  }

  var holTouched = false;
  function value(id, lo, hi, whole) {
    var s = $(id).value.trim().replace(',', '.'), x = Number(s), ok = /^(\d+(\.\d*)?|\.\d+)$/.test(s) && x >= lo && x <= hi && (!whole || x % 1 === 0);
    $(id).setAttribute('aria-invalid', String(!ok));
    return ok ? x : null;
  }
  function fedCount(y) {
    var r = document.querySelector('.yw-main tr[data-y="' + y + '"]');
    return r ? r.cells[4].textContent : '11';
  }
  function work() {
    var y = Number($('ywYear').value), h = value('ywHours', 0, 24), d = value('ywPer', 1, 7, true), v = value('ywVac', 0, 52), o = value('ywHol', 0, 366, true), box = $('ywWork');
    if (h === null) return out(box, 'Check the hours', 'Hours a day: a number from 0 to 24.', true);
    if (d === null) return out(box, 'Check the days', 'Days a week: a whole number from 1 to 7.', true);
    if (v === null) return out(box, 'Check the vacation', 'Weeks of vacation: a number from 0 to 52.', true);
    if (o === null) return out(box, 'Check the holidays', 'Holidays: a whole number from 0 to 366.', true);
    var days = Math.max(0, count(dn(y, 1, 1), dn(y + 1, 1, 1), d) - v * d - o);
    days = Math.round(days * 100) / 100;
    var wks = (Math.round(days / d * 10) / 10).toLocaleString('en-US');
    out(box, num(days) + (days === 1 ? ' work day' : ' work days'), wks + ' work weeks and ' + num(days * h) + ' work hours in ' + y + '.');
  }

  function copy(btn, text) {
    var old = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', old);
    var done = function (m) { btn.textContent = m; setTimeout(function () { btn.textContent = old; }, 1600); };
    if (!navigator.clipboard) return done('Copy is blocked here');
    navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('Copy is blocked here'); });
  }

  ['ywFrom', 'ywTo', 'ywIncl'].forEach(function (id) { $(id).addEventListener('input', between); $(id).addEventListener('change', between); });
  ['ywHours', 'ywPer', 'ywVac', 'ywHol'].forEach(function (id) { $(id).addEventListener('input', function () { if (id === 'ywHol') holTouched = true; work(); }); });
  $('ywYear').addEventListener('change', function () { if (!holTouched) $('ywHol').value = fedCount($('ywYear').value); work(); });
  all('.yw-copy').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () { copy(b, all('#' + b.getAttribute('data-from') + ' p').map(function (p) { return p.textContent.replace(/\.?$/, '.'); }).join(' ')); });
  });
  var ct = $('ywCopyTab'); ct.hidden = false;
  ct.addEventListener('click', function () {
    copy(ct, all('.pccard .yw-main tr').map(function (r) { return Array.prototype.map.call(r.cells, function (c) { return c.textContent; }).join('\t'); }).join('\n'));
  });
  live(); between(); work();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) live(); });
})();
