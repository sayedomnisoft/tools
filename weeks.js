/* 2027 calendar with week numbers (30 Dec 2026). HTML: build_weeks.py. Dates are whole day numbers (UTC). Nothing is sent. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('wkBig')) return;
  var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var DAY = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function dn(y, m, d) { return Date.UTC(y, m - 1, d) / 864e5; }
  function obj(n) { return new Date(n * 864e5); }
  function year(n) { return obj(n).getUTCFullYear(); }
  function dow(n) { return obj(n).getUTCDay(); }
  function iso(n) { return obj(n).toISOString().slice(0, 10); }
  function md(n) { var x = obj(n); return MON[x.getUTCMonth()] + ' ' + x.getUTCDate(); }
  function mdy(n) { return md(n) + ', ' + year(n); }
  function wmd(n) { return DAY[dow(n)] + ', ' + md(n); }
  function span(f, l) { return wmd(f) + (year(f) === year(l) ? '' : ', ' + year(f)) + ' to ' + wmd(l) + ', ' + year(l); }
  function short(f, l) { return md(f) + (year(f) === year(l) ? '' : ', ' + year(f)) + ' to ' + mdy(l); }

  function monday(n) { return n - (dow(n) + 6) % 7; }
  function isoStart(y, w) { return monday(dn(y, 1, 4)) + 7 * (w - 1); }
  function isoCount(y) { return (isoStart(y + 1, 1) - isoStart(y, 1)) / 7; }
  function isoOf(n) { var y = year(monday(n) + 3), w = (monday(n) - isoStart(y, 1)) / 7 + 1; return { w: w, y: y, f: monday(n), l: monday(n) + 6 }; }
  function usOf(n) { var y = year(n); return usWeek(y, Math.floor((n - dn(y, 1, 1) + dow(dn(y, 1, 1))) / 7) + 1); }
  function usWeek(y, w) { var j = dn(y, 1, 1), s = j - dow(j) + 7 * (w - 1); return { w: w, y: y, f: Math.max(s, j), l: Math.min(s + 6, dn(y, 12, 31)) }; }
  function usCount(y) { var j = dn(y, 1, 1); return Math.floor((dn(y, 12, 31) - j + dow(j)) / 7) + 1; }
  var NAME = { iso: 'ISO', us: 'US' };
  var sys = 'iso', today;

  function clock() { var t = new Date(); return dn(t.getFullYear(), t.getMonth() + 1, t.getDate()); }
  function now() {
    var i = isoOf(today), u = usOf(today), r = sys === 'iso' ? i : u, o = sys === 'iso' ? u : i;
    $('wkBig').textContent = 'This is week ' + r.w;
    $('wkRange').textContent = '(' + short(r.f, r.l) + ')';
    $('wkOther').textContent = 'Today is ' + wmd(today) + ', ' + year(today) + '. ' + (sys === 'iso' ? 'US' : 'ISO') + ' week today: ' + o.w + '.';
    $('wkOther').hidden = false;
    $('wkRule').textContent = sys === 'iso' ? 'ISO week: Monday start, ISO 8601, known as the European week numbering system.' : "US week: Sunday start, week 1 holds January 1, Excel's WEEKNUM.";
    all('[data-a]').forEach(function (e) { e.classList.toggle('wk-on', e.getAttribute('data-a') <= iso(today) && iso(today) <= e.getAttribute('data-b')); });
  }
  function show(s) {
    sys = s;
    all('[data-sys]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sys') === s)); });
    all('[data-only]').forEach(function (e) { e.hidden = e.getAttribute('data-only') !== s; });
    now();
  }

  function copy(text, btn) {
    var was = btn.getAttribute('data-was') || btn.textContent; btn.setAttribute('data-was', was);
    var done = function (t) { btn.textContent = t; clearTimeout(btn.t); btn.t = setTimeout(function () { btn.textContent = was; }, 1800); };
    if (!navigator.clipboard) return done('Select and copy by hand');
    navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('Select and copy by hand'); });
  }
  function row(title, text, copyText, bad) {
    var d = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b');
    d.className = 'wk-r' + (bad ? ' wk-bad' : ''); b.textContent = title; p.appendChild(b); p.appendChild(document.createTextNode(text)); d.appendChild(p);
    if (copyText) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'jn-b wk-cp'; c.textContent = 'Copy'; c.setAttribute('data-copy', copyText);
      c.setAttribute('aria-label', 'Copy: ' + copyText); d.appendChild(c);
    }
    return d;
  }
  function weekRow(name, r) { var line = 'Week ' + r.w + ': ' + span(r.f, r.l); return row(name + ' week ' + r.w + ' of ' + r.y, line, line); }
  function fill(box, list) { box.textContent = ''; list.forEach(function (e) { box.appendChild(e); }); }

  function fromDate() {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('wkDate').value), n = m ? dn(+m[1], +m[2], +m[3]) : NaN;
    if (!m || +m[1] < 2000 || +m[1] > 2099 || iso(n) !== m[0]) return fill($('wkDateOut'), [row('Choose a date', 'Any day from 2000 to 2099.', '', true)]);
    fill($('wkDateOut'), [weekRow('ISO', isoOf(n)), weekRow('US', usOf(n))]);
  }
  function fromWeek() {
    var w = $('wkNum').value.trim(), y = $('wkYear').value.trim(), out = $('wkWeekOut');
    if (!/^\d{4}$/.test(y) || +y < 2000 || +y > 2099) return fill(out, [row('Check the year', 'Type a year from 2000 to 2099.', '', true)]);
    if (!/^\d{1,3}$/.test(w) || +w < 1) return fill(out, [row('Check the week number', 'Weeks are counted from 1. Type a whole number such as 12.', '', true)]);
    y = +y; w = +w;
    fill(out, ['iso', 'us'].map(function (s) {
      var max = s === 'iso' ? isoCount(y) : usCount(y);
      if (w > max) return row('No ' + NAME[s] + ' week ' + w + ' in ' + y, y + ' has only ' + max + ' ' + NAME[s] + ' weeks. Try a number from 1 to ' + max + '.', '', true);
      return weekRow(NAME[s], s === 'iso' ? { w: w, y: y, f: isoStart(y, w), l: isoStart(y, w) + 6 } : usWeek(y, w));
    }));
  }
  function listText() {
    var y = 2027, out = [(sys === 'iso' ? 'ISO' : 'US') + ' week numbers 2027'], w, r, max = sys === 'iso' ? isoCount(y) : usCount(y);
    for (w = 1; w <= max; w++) { r = sys === 'iso' ? { f: isoStart(y, w), l: isoStart(y, w) + 6 } : usWeek(y, w); out.push('Week ' + w + ': ' + span(r.f, r.l)); }
    return out.join('\n');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    if (b.hasAttribute('data-sys')) show(b.getAttribute('data-sys'));
    else if (b.hasAttribute('data-copy')) copy(b.getAttribute('data-copy'), b);
    else if (b.id === 'wkCopyList') copy(listText(), b);
    else if (b.id === 'wkPrint') window.print();
    else if (b.id === 'wkToday') { $('wkDate').value = iso(today); fromDate(); }
  });
  $('wkDate').addEventListener('input', fromDate);
  $('wkNum').addEventListener('input', fromWeek);
  $('wkYear').addEventListener('input', fromWeek);

  today = clock();
  all('.wk-sw, #wkPrint, #wkCopyList, #wkToday, .wk-cp').forEach(function (e) { e.hidden = false; });
  show('iso'); fromDate(); fromWeek();
  /* a tab left open over midnight */
  setInterval(function () { var t = clock(); if (t !== today) { today = t; now(); } }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { today = clock(); now(); } });
})();
