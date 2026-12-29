/* Business days calculator (29 Dec 2026). Page and holiday lists: build_bizdays.py. Dates are whole day numbers (UTC), so clock changes cannot move them.
   Test hook: window.__bd {between, add, dn, iso, state}. GA4: bd_use {mode}, bd_copy {what}. Nothing typed is sent. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('calculator'); if (!B || !$('bdS')) return;
  var L = JSON.parse($('bdData').textContent), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WK = { std: [1, 0, 0, 0, 0, 0, 1], sun: [1, 0, 0, 0, 0, 0, 0], fs: [0, 0, 0, 0, 0, 1, 1], none: [0, 0, 0, 0, 0, 0, 0] }, CHIPS = [5, 10, 14, 30, 45, 60, 90];
  var mode = 'b', dir = 1, kind = 'b', own = [], sentence = '', used = {};
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function dn(t) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t || ''); if (!m || +m[1] < 1900 || +m[1] > 2200) return null; var v = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5; return iso(v) === t ? v : null; }
  function iso(d) { return new Date(d * 864e5).toISOString().slice(0, 10); }
  function dow(d) { return ((d + 4) % 7 + 7) % 7; }
  function year(d) { return new Date(d * 864e5).getUTCFullYear(); }
  function usStyle() { var h = $('bdH').value; return h === 'us' || (h === 'none' && /^en-US/i.test(navigator.language || '')); }
  function fmt(d, y, w) { var x = new Date(d * 864e5), dd = x.getUTCDate(), m = MON[x.getUTCMonth()], wd = DAY[x.getUTCDay()]; return usStyle() ? (w ? wd + ', ' : '') + m + ' ' + dd + (y ? ', ' + x.getUTCFullYear() : '') : (w ? wd + ' ' : '') + dd + ' ' + m + (y ? ' ' + x.getUTCFullYear() : ''); }
  function hol(d, o) { var k = iso(d), l = L[o.h]; if (l.d.hasOwnProperty(k)) return l.d[k]; return o.own && o.own.indexOf(k) >= 0 ? 'your day off' : null; }
  function covered(o, a, b) { return o.h === 'none' || (year(a) >= L[o.h].from && year(b) <= L[o.h].to); }
  function between(s, e, o) {   /* s, e day numbers; o = {f: count first day, w: weekend, h: list, own: [iso]} */
    var lo = Math.min(s, e), hi = Math.max(s, e), from = o.f ? lo : lo + 1, r = { lo: lo, hi: hi, from: from, rev: e < s, biz: 0, we: 0, hol: [], cal: Math.max(0, hi - from + 1) };
    r.ok = r.cal === 0 || covered(o, from, hi);
    for (var d = from; d <= hi; d++) { if (WK[o.w][dow(d)]) r.we++; else { var h = hol(d, o); if (h !== null) r.hol.push([d, h]); else r.biz++; } }
    return r;
  }
  function add(s, n, o) {   /* n may be negative; the start day is not counted */
    var step = n < 0 ? -1 : 1, left = Math.abs(n), d = s, r = { we: 0, hol: [], ok: true };
    while (left > 0) { d += step; if (!covered(o, d, d)) { r.ok = false; return r; } if (WK[o.w][dow(d)]) r.we++; else { var h = hol(d, o); if (h !== null) r.hol.push([d, h]); else left--; } }
    r.date = d; return r;
  }
  function opt() { return { f: $('bdF').checked, w: $('bdW').value, h: $('bdH').value, own: own }; }
  function plural(n, one) { return n.toLocaleString('en-US') + ' ' + one + (n === 1 ? '' : 's'); }
  function names(list, years) {
    var el = $('bdNames'); el.textContent = ''; if (!list.length) { el.textContent = 'No holidays or days off fall on a working day here.'; return; }
    var t = list.map(function (h) { return fmt(h[0], years, false) + ' (' + h[1] + ')'; });
    el.appendChild(document.createTextNode(plural(list.length, 'holiday') + ': ' + t.slice(0, 5).join(', ')));
    if (t.length > 5) { var d = document.createElement('details'), s = document.createElement('summary'); s.textContent = 'show ' + (t.length - 5) + ' more'; d.appendChild(s); d.appendChild(document.createTextNode(' ' + t.slice(5).join(', '))); el.appendChild(document.createTextNode(' ')); el.appendChild(d); }
  }
  function warn(t) { var w = $('bdWarn'); w.hidden = !t; w.textContent = t || ''; }
  function outside() { var l = L[$('bdH').value]; return 'The ' + l.n + ' holiday list here covers ' + l.from + ' to ' + l.to + ' only. Choose other dates, or "No public holidays" and add your own days off.'; }
  function big(t, c) { var e = $('bdBig'); e.textContent = t; e.className = 'bd-big' + (c ? ' ' + c : ''); }
  function stats(cal, we, ho) { $('bdCal').textContent = cal === null ? '-' : cal.toLocaleString('en-US'); $('bdWks').textContent = cal === null ? '-' : Math.floor(cal / 7).toLocaleString('en-US') + ' w ' + (cal % 7) + ' d'; $('bdWe').textContent = we === null ? '-' : we.toLocaleString('en-US'); $('bdHo').textContent = ho === null ? '-' : ho.toLocaleString('en-US'); }
  function left(o) { var p = []; if (o.w !== 'none') p.push('weekends'); if (o.h !== 'none') p.push('public holidays (' + L[o.h].n + ')'); if (own.length) p.push('my days off'); return p.length ? ', leaving out ' + p.join(' and ') : ''; }
  function idle(t) { big(t, 'txt'); $('bdWhen').textContent = ''; stats(null, null, null); $('bdNames').textContent = ''; sentence = ''; calendar(null); }
  function draw() {
    var o = opt(), l = L[o.h]; warn('');
    $('bdCover').textContent = (o.h === 'none' ? 'No public holidays are left out.' : 'The ' + l.n + ' list covers ' + l.from + ' to ' + l.to + '.') + ' Nothing you pick is sent to us.';
    $('bdFx').textContent = o.f ? 'On: the start date counts too, if it is a working day.' : 'Off: we count from the day after the start date, up to the end date.';
    $('bdB').hidden = mode !== 'b'; $('bdA').hidden = mode !== 'a'; $('bdSwL').hidden = mode !== 'b'; $('bdTabB').setAttribute('aria-pressed', mode === 'b'); $('bdTabA').setAttribute('aria-pressed', mode === 'a');
    each('[data-dir]', function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-dir') === dir); }); each('[data-kind]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind') === kind); });
    var nv = $('bdN').value.replace(/[,\s]/g, ''); each('[data-n]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-n') === nv); });
    if (mode === 'b') {
      $('bdKick').textContent = 'Business days'; var s = dn($('bdS').value), e = dn($('bdE').value); if (s === null || e === null) { idle('Fill in both dates'); return buttons(); }
      if (Math.abs(e - s) > 40000) { idle('Pick dates less than 100 years apart'); return buttons(); }
      var r = between(s, e, o), yrs = year(r.lo) !== year(r.hi);
      $('bdWhen').textContent = fmt(s, true, true) + ' to ' + fmt(e, true, true);
      var w = r.rev ? 'The end date is before the start date, so we counted from ' + fmt(r.lo, true, false) + ' to ' + fmt(r.hi, true, false) + '.' : '';
      if (!r.ok) { big('Outside our holiday list', 'txt'); stats(r.cal, r.we, null); $('bdNames').textContent = ''; warn((w ? w + ' ' : '') + outside()); sentence = ''; calendar(null); return buttons(); }
      big(r.biz.toLocaleString('en-US')); $('bdKick').textContent = r.biz === 1 ? 'Business day' : 'Business days'; stats(r.cal, r.we, r.hol.length); names(r.hol, yrs); warn(w);
      sentence = 'From ' + fmt(r.lo, true, true) + ' to ' + fmt(r.hi, true, true) + (o.f ? ', counting both days,' : ', not counting the first day,') + ' there ' + (r.biz === 1 ? 'is ' : 'are ') + plural(r.biz, 'business day') + ' (' + plural(r.cal, 'calendar day') + ')' + left(o) + '.';
      calendar({ a: r.lo, b: r.hi, from: r.from, to: r.hi, cal: false, o: o });
    } else {
      var st = dn($('bdS2').value), n = /^\d{1,5}$/.test(nv) ? +nv : null; $('bdKick').textContent = 'The date is';
      if (st === null || n === null || n > 36500) { idle(st === null ? 'Fill in the start date' : 'Type a number of days, up to 36500'); return buttons(); }
      var sign = n * dir, what = plural(n, (kind === 'b' ? 'business' : 'calendar') + ' day'), lead = what + (dir > 0 ? ' after ' : ' before ') + fmt(st, true, true);
      var res = kind === 'b' ? add(st, sign, o) : { date: st + sign, ok: true, we: 0, hol: [] };
      if (!res.ok) { big('Outside our holiday list', 'txt'); $('bdWhen').textContent = lead; stats(null, null, null); $('bdNames').textContent = ''; warn(outside()); sentence = ''; calendar(null); return buttons(); }
      var d = res.date; if (d < dn('1900-01-01') || d > dn('2200-12-31')) { idle('That date is too far away'); return buttons(); }
      big(fmt(d, true, true), 'date'); $('bdWhen').textContent = lead;
      if (kind === 'c') { var lo = Math.min(st, d), hi = Math.max(st, d), q = between(lo, hi, { f: false, w: o.w, h: o.h, own: own }); stats(Math.abs(sign), q.ok ? q.we : null, q.ok ? q.hol.length : null); if (q.ok) names(q.hol, year(lo) !== year(hi)); else $('bdNames').textContent = '';
        var off = WK[o.w][dow(d)] || (covered(o, d, d) && hol(d, o) !== null);
        if (!covered(o, d, d)) warn('This date is outside our holiday list, so we cannot say if it is a holiday.'); else if (off) { var nx = add(d, 1, o); warn('That day is a ' + (WK[o.w][dow(d)] ? 'weekend day' : 'holiday or day off') + '.' + (nx.ok ? ' The next business day is ' + fmt(nx.date, true, true) + '.' : '')); }
      } else { stats(Math.abs(d - st), res.we, res.hol.length); names(res.hol.slice().sort(function (a, b) { return a[0] - b[0]; }), year(st) !== year(d)); }
      sentence = what.charAt(0).toUpperCase() + what.slice(1) + (dir > 0 ? ' after ' : ' before ') + fmt(st, true, true) + ' is ' + fmt(d, true, true) + (kind === 'b' ? left(o) : '') + '.';
      calendar({ a: Math.min(st, d), b: Math.max(st, d), from: dir > 0 ? st + 1 : d, to: dir > 0 ? d : st - 1, cal: kind === 'c', o: o, st: st });
    }
    buttons();
  }
  function buttons() { $('bdCp').disabled = !sentence; fromToday(); }
  function calendar(c) {
    var box = $('bdCalBox'); box.textContent = ''; $('bdMore').textContent = ''; document.querySelector('.bd-calw').hidden = !c; if (!c) return;
    var x = new Date(c.a * 864e5), y = x.getUTCFullYear(), m = x.getUTCMonth(), z = new Date(c.b * 864e5), total = (z.getUTCFullYear() - y) * 12 + z.getUTCMonth() - m + 1, show = Math.min(total, 24), first = usStyle() ? 0 : 1, h = '';
    for (var i = 0; i < show; i++) {
      var f = Date.UTC(y, m + i, 1) / 864e5, len = Date.UTC(y, m + i + 1, 1) / 864e5 - f, mm = new Date(f * 864e5);
      h += '<div class="bd-m"><h3>' + MON[mm.getUTCMonth()] + ' ' + mm.getUTCFullYear() + '</h3><div class="bd-d">';
      for (var k = 0; k < 7; k++) h += '<b>' + DAY[(k + first) % 7].slice(0, 2) + '</b>';
      for (k = 0; k < (dow(f) - first + 7) % 7; k++) h += '<span></span>';
      for (var d = f; d < f + len; d++) {
        var cls = [], tip = [], n = covered(c.o, d, d) ? hol(d, c.o) : (c.o.own.indexOf(iso(d)) >= 0 ? 'your day off' : null), we = WK[c.o.w][dow(d)], inside = d >= c.from && d <= c.to;
        if (inside && c.cal) { cls.push('c'); if (we) cls.push('w'); if (n !== null) cls = ['h']; tip.push('counted'); if (we) tip.push('weekend'); }
        else if (n !== null) cls.push('h'); else if (we) cls.push('w'); else if (inside) { cls.push('c'); tip.push('counted'); }
        if (!c.cal && we) tip.push('weekend'); if (n !== null) tip.push(n);
        if (!inside && d === (c.st === undefined ? c.a : c.st)) { cls = ['s']; tip.push('start, not counted'); }
        h += '<i class="' + cls.join(' ') + '" title="' + fmt(d, true, true) + (tip.length ? ': ' + tip.join(', ') : '') + '">' + (d - f + 1) + '</i>';
      }
      h += '</div></div>';
    }
    box.innerHTML = h; box.scrollTop = 0; $('bdMore').textContent = total > show ? 'The calendar shows the first ' + show + ' of ' + total + ' months. The count above covers all of them.' : total > 3 ? 'Scroll inside the box for all ' + total + ' months.' : '';
  }
  function today() { var t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5; }
  function fromToday() {
    var t = today(), keep = $('bdH').value, rows = '';
    CHIPS.forEach(function (n) { rows += '<tr><th scope="row">' + n + '</th>' + ['us', 'ew', 'sg'].map(function (k) { var r = add(t, n, { w: 'std', h: k, own: [] }); if (!r.ok) return '<td>not yet listed</td>'; var x = new Date(r.date * 864e5); return '<td>' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()].slice(0, 3) + (x.getUTCFullYear() !== year(t) ? ' ' + x.getUTCFullYear() : '') + '</td>'; }).join('') + '</tr>'; });
    if ($('bdFrom').getAttribute('data-t') !== String(t)) { $('bdFrom').innerHTML = rows; $('bdFrom').setAttribute('data-t', t); var x = new Date(t * 864e5); $('bdFromP').textContent = 'From today, ' + x.getUTCDate() + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCFullYear() + ', with Saturday and Sunday off. Today is not counted.'; }
  }
  function each(q, f) { Array.prototype.forEach.call(B.querySelectorAll(q), f); }
  function drawOwn() {
    var ul = $('bdOl'); ul.textContent = ''; own.forEach(function (k) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = fmt(dn(k), true, false) + '  x'; b.setAttribute('aria-label', 'Remove ' + fmt(dn(k), true, false)); b.addEventListener('click', function () { own = own.filter(function (q) { return q !== k; }); drawOwn(); changed(); }); li.appendChild(b); ul.appendChild(li); });
    $('bdOwnN').textContent = own.length ? '(' + own.length + ')' : '';
  }
  function changed() { draw(); if (!used[mode]) { used[mode] = 1; track('bd_use', { mode: mode === 'b' ? 'between' : 'add' }); } }
  function start(k) { if (k === 'b') $('bdS2').value = $('bdS').value; else $('bdS').value = $('bdS2').value; }
  ['bdS', 'bdE', 'bdS2', 'bdN'].forEach(function (id) { $(id).addEventListener('input', changed); $(id).addEventListener('change', changed); });
  $('bdS').addEventListener('change', function () { start('b'); draw(); }); $('bdS2').addEventListener('change', function () { start('a'); });
  $('bdH').addEventListener('change', function () { drawOwn(); changed(); }); $('bdW').addEventListener('change', changed); $('bdF').addEventListener('change', changed);
  $('bdTabB').addEventListener('click', function () { mode = 'b'; changed(); }); $('bdTabA').addEventListener('click', function () { mode = 'a'; changed(); });
  each('[data-dir]', function (b) { b.addEventListener('click', function () { dir = +b.getAttribute('data-dir'); changed(); }); });
  each('[data-kind]', function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-kind'); changed(); }); });
  each('[data-n]', function (b) { b.addEventListener('click', function () { $('bdN').value = b.getAttribute('data-n'); changed(); }); });
  $('bdOa').addEventListener('click', function () { var v = $('bdOd').value; if (dn(v) === null) { $('bdOd').focus(); return; } if (own.indexOf(v) < 0 && own.length < 200) { own.push(v); own.sort(); } $('bdOd').value = ''; drawOwn(); changed(); });
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(b, t, back) { var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  function link() {
    var p = mode === 'b' ? ['m=b', 's=' + $('bdS').value, 'e=' + $('bdE').value, 'f=' + ($('bdF').checked ? 1 : 0)] : ['m=a', 's=' + $('bdS2').value, 'n=' + encodeURIComponent($('bdN').value), 'd=' + dir, 't=' + kind];
    p.push('w=' + $('bdW').value, 'h=' + $('bdH').value); if (own.length) p.push('o=' + own.join('.'));
    return location.origin + location.pathname + '#' + p.join('&');
  }
  $('bdCp').addEventListener('click', function () { if (sentence) { put(this, sentence, 'Copy the answer'); track('bd_copy', { what: 'sentence' }); } });
  $('bdLk').addEventListener('click', function () { put(this, link(), 'Copy a link'); track('bd_copy', { what: 'link' }); });
  Array.prototype.forEach.call(document.querySelectorAll('.dc-f .cx-c'), function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('bd_copy', { what: 'formula' }); }); });
  function visitor() {
    var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|Indiana\/|Indianapolis|Kentucky\/|Louisville|North_Dakota\/)|^Pacific\/Honolulu|^US\//.test(z)) return 'us';
    return z === 'Europe/London' ? 'ew' : z === 'Europe/Belfast' ? 'ni' : z === 'Asia/Singapore' ? 'sg' : 'none';
  }
  function load(h) {
    var q = {}; h.split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) { try { q[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); } catch (e) {} } });
    mode = q.m === 'a' ? 'a' : 'b'; if (dn(q.s) !== null) { $('bdS').value = q.s; $('bdS2').value = q.s; } if (dn(q.e) !== null) $('bdE').value = q.e; $('bdF').checked = q.f === '1';
    if (/^\d{1,5}$/.test(q.n || '')) $('bdN').value = q.n; dir = q.d === '-1' ? -1 : 1; kind = q.t === 'c' ? 'c' : 'b'; if (WK.hasOwnProperty(q.w || '')) $('bdW').value = q.w; if (L.hasOwnProperty(q.h || '')) $('bdH').value = q.h;
    own = (q.o || '').split('.').filter(function (k, i, a) { return dn(k) !== null && a.indexOf(k) === i; }).slice(0, 200).sort();
  }
  var T = today(); $('bdS').value = iso(T); $('bdS2').value = iso(T); $('bdE').value = iso(T + 30); $('bdH').value = visitor();
  if (window.__bdHash) load(window.__bdHash);
  window.addEventListener('hashchange', function () { if (/^#m=/.test(location.hash)) { load(location.hash.slice(1)); history.replaceState(null, '', location.pathname + location.search); drawOwn(); draw(); } });
  window.__bd = { between: between, add: add, dn: dn, iso: iso, state: function () { return { mode: mode, dir: dir, kind: kind, own: own.slice(), sentence: sentence }; }, link: link };
  drawOwn(); draw();
})();
