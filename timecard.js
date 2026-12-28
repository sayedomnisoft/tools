/* Time card calculator (28 Dec 2026). HTML and tables: build_timecard.py. All sums run in whole minutes.
   Test hook: window.__tc {raw, fix, day, week, state, set}. Saved in this browser only (localStorage gt-tcc).
   GA4: tcc_use, tcc_rule {rule}, tcc_print {what}, tcc_copy, tcc_csv {what}, tcc_next, tcc_example. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('tcc'); if (!B || !$('tcW0')) return;
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }

  /* ---- where is the visitor? sets the first values only ---- */
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var US = !Z || Z === 'UTC' || /^US\//.test(Z) || Z === 'Pacific/Honolulu' || /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana|Kentucky|North_Dakota)/.test(Z);
  var CUR = US ? '$' : (function () {
    var M = { 'Asia/Singapore': 'S$', 'Asia/Kuala_Lumpur': 'RM', 'Asia/Kolkata': '₹', 'Asia/Calcutta': '₹', 'Asia/Manila': '₱', 'Asia/Jakarta': 'Rp', 'Asia/Dubai': 'AED ', 'Asia/Hong_Kong': 'HK$', 'Europe/London': '£', 'Europe/Zurich': 'CHF ', 'Africa/Johannesburg': 'R', 'Africa/Lagos': '₦', 'Africa/Nairobi': 'KSh ', 'Pacific/Auckland': 'NZ$' };
    if (M[Z]) return M[Z]; if (/^Australia\//.test(Z)) return 'A$'; if (/^Canada\/|^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton)/.test(Z)) return 'C$';
    if (/^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta)/.test(Z)) return '€'; return '$';
  })();
  var H24 = false; if (!US) { try { var ro = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions(); H24 = ro.hour12 === false; } catch (e) {} }

  /* ---- 1. reading a time: 8, 830, 8:30, 8.30, 5p, 5:30 pm, 17:30, 1730, noon ---- */
  function raw(t, h24) {   /* {h: 1 to 12, m, ap: 'a' | 'p' | '' when it is still open} */
    t = String(t == null ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); if (!t) return null;
    if (t === 'noon') return { h: 12, m: 0, ap: 'p' }; if (t === 'midnight') return { h: 12, m: 0, ap: 'a' };
    var q = t.match(/^(\d{1,2})(?: ?[:.,h ] ?(\d{1,2}))? ?(?:([ap])\.? ?(?:m\.?)?)?$/) || t.match(/^(\d{1,2})(\d\d) ?(?:([ap])\.? ?(?:m\.?)?)?$/); if (!q) return null;
    var h = +q[1], m = q[2] ? +q[2] : 0, ap = q[3] || ''; if (m > 59 || h > 24) return null;
    if (h === 24) h = 0; if (h > 12) { ap = 'p'; h -= 12; } else if (h === 0) { ap = 'a'; h = 12; } else if (!ap && h24 && /^0/.test(t)) ap = 'a';
    return { h: h, m: m, ap: ap };
  }
  function at(q, ap) { return (q.h % 12 + (ap === 'p' ? 12 : 0)) * 60 + q.m; }
  /* AM or PM when nobody said it. Start: 5 to 11 is morning, 12 to 4 is afternoon. Later times: the next one on the clock; an end less than an hour after the start means twelve hours more (7 to 7). */
  function fix(q, prev, end, h24) {
    if (!q) return null; if (q.ap) return at(q, q.ap);
    if (prev === null) return at(q, q.h === 12 || (!h24 && q.h < 5) ? 'p' : 'a');
    var a = at(q, 'a'), p = at(q, 'p'), da = (a - prev + 1440) % 1440, dp = (p - prev + 1440) % 1440, near = da < dp ? a : p, far = da < dp ? p : a;
    return end && Math.min(da, dp) < 60 ? far : near;
  }
  function rd(t, n) { return n > 1 ? Math.floor((t + Math.floor(n / 2)) / n) * n : t; }

  /* ---- 2. one day. d = {a start, b end, o lunch out, i lunch in} as raw() gives them, l lunch in minutes ---- */
  function day(d, S) {
    var r = { net: 0, done: false, warn: '', s: fix(d.a, null, false, S.h24), o: null, i: null, e: null, lunch: 0, gross: 0 };
    if (r.s === null) { if (d.b) { r.e = fix(d.b, 480, true, S.h24); r.warn = 'start'; } return r; }
    var P = S.punch && d.o && d.i, s = r.s, O = 0, I = 0, E;
    if (S.punch && d.o) { r.o = fix(d.o, s, false, S.h24); O = s + (r.o - s + 1440) % 1440; }
    if (S.punch && d.i) { r.i = fix(d.i, r.o === null ? s : r.o, false, S.h24); I = O + (r.i - r.o + 1440) % 1440; }
    if (!d.b) return r;
    r.e = P ? fix(d.b, r.i, false, S.h24) : fix(d.b, s, true, S.h24); E = P ? I + (r.e - r.i + 1440) % 1440 : s + (r.e - s + 1440) % 1440;
    r.gross = rd(E, S.round) - rd(s, S.round); r.lunch = P ? rd(I, S.round) - rd(O, S.round) : S.punch ? 0 : Math.max(0, d.l || 0); r.net = r.gross - r.lunch; r.done = true;
    if (S.punch && !P && (d.o || d.i)) r.warn = 'half'; if (r.net < 0 || (E === s)) { r.warn = E === s ? 'same' : 'lunch'; r.net = 0; } else if (E - s > 840) r.warn = 'long';
    return r;
  }

  /* ---- 3. one workweek: regular, overtime, double time for each day, in the order they are worked ---- */
  function week(M, rule, own) {   /* M = 7 numbers in minutes. own = {w: hours a week, d: hours a day, x} */
    var W = 2400, D = 0, T = 0, reg = 0, out = [], i, all = M.length === 7 && M.every(function (m) { return m > 0; });
    if (rule === 'none') return sum(M.map(function (m) { return [m, 0, 0]; }));
    if (rule === 'ca') { D = 480; T = 720; } else if (rule === 'day8') D = 480; else if (rule === 'own') { W = own.w > 0 ? Math.round(own.w * 60) : 1e9; D = own.d > 0 ? Math.round(own.d * 60) : 0; }
    if (rule === 'co') { var a = go(2400, 0, 0), b = go(1e9, 720, 0); return a.o >= b.o ? a : b; }   /* the calculation that pays more */
    return go(W, D, T);
    function go(W, D, T) {
      reg = 0; out = [];
      for (i = 0; i < M.length; i++) {
        var m = M[i], r = m, o = 0, x = 0;
        if (rule === 'ca' && all && i === 6) { r = 0; o = Math.min(m, 480); x = m - o; }
        else { if (T && m > T) { x = m - T; m = T; r = m; } if (D && m > D) { o = m - D; r = D; } if (reg + r > W) { var over = Math.min(r, reg + r - W); o += over; r -= over; } }
        reg += r; out.push([r, o, x]);
      }
      return sum(out);
    }
    function sum(L) { var z = { r: 0, o: 0, x: 0, days: L }; L.forEach(function (d) { z.r += d[0]; z.o += d[1]; z.x += d[2]; }); z.t = z.r + z.o + z.x; return z; }
  }

  /* ---- 4. the page ---- */
  var KEY = 'gt-tcc', DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], blank = function () { return { a: '', b: '', o: '', i: '', l: '' }; };
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function first() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (US ? d.getDay() : (d.getDay() + 6) % 7)); return iso(d); }
  function fresh() { var L = []; for (var k = 0; k < 14; k++) L.push(blank()); return { v: 1, name: '', first: first(), weeks: 1, punch: false, h24: H24, rule: US ? 'fed' : 'none', ow: '40', od: '', ox: '1.5', round: 0, rate: '', cur: CUR, lunch: '30', d: L, team: [] }; }
  var S = fresh(); try { var old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && old.v === 1 && old.d && old.d.length === 14) { Object.keys(S).forEach(function (k) { if (old[k] !== undefined) S[k] = old[k]; }); if (!has(S.d) && !S.name) S.first = first(); } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function has(L) { return L.some(function (d) { return d.a || d.b || d.o || d.i; }); }
  function n(v) { v = parseFloat(String(v).replace(',', '.').replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
  function c2(v) { return Math.round(v * 100 + 1e-6) / 100; }
  function dec(m) { return (Math.round(m / 60 * 100 + 1e-6) / 100).toFixed(2); }
  function hm(m) { return Math.floor(m / 60) + ' h ' + ('0' + m % 60).slice(-2); }
  function long(m) { var h = Math.floor(m / 60), k = m % 60; return h + (h === 1 ? ' hour' : ' hours') + (k ? ' ' + k + (k === 1 ? ' minute' : ' minutes') : ''); }
  function cash(v) { return S.cur + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function clock(t, h24, whole) { if (t === null || t === undefined) return ''; t = (t % 1440 + 1440) % 1440; var h = Math.floor(t / 60), m = ('0' + t % 60).slice(-2); return h24 ? ('0' + h).slice(-2) + ':' + m : (h % 12 || 12) + ':' + m + (whole ? (h < 12 ? ' AM' : ' PM') : ''); }
  function date(k) { var p = S.first.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + k, 12); return isNaN(d) ? new Date() : d; }
  function short(d) { try { return d.toLocaleDateString(US ? 'en-US' : undefined, { month: 'short', day: 'numeric' }); } catch (e) { return iso(d); } }
  function parsed(d, C) { return { a: raw(d.a, C.h24), b: raw(d.b, C.h24), o: raw(d.o, C.h24), i: raw(d.i, C.h24), l: d.l === '' ? (d.a && d.b ? n(C.lunch) : 0) : n(d.l) }; }
  function count(C) {   /* everything the page shows, from one card */
    var N = C.weeks * 7, days = [], W = [], k, own = { w: n(C.ow), d: n(C.od), x: n(C.ox) || 1.5 }, x = C.rule === 'own' ? own.x : 1.5, R = n(C.rate), z = { r: 0, o: 0, x: 0 };
    for (k = 0; k < N; k++) days.push(day(parsed(C.d[k], C), C));
    for (k = 0; k < C.weeks; k++) { var w = week(days.slice(k * 7, k * 7 + 7).map(function (d) { return d.net; }), C.rule, own); W.push(w); z.r += w.r; z.o += w.o; z.x += w.x; }
    return { days: days, W: W, r: z.r, o: z.o, x: z.x, t: z.r + z.o + z.x, rate: R, ox: x, pr: c2(z.r / 60 * R), po: c2(z.o / 60 * R * x), px: c2(z.x / 60 * R * 2), get pay() { return c2(this.pr + this.po + this.px); } };
  }

  /* rows: the second week is a copy of the first table */
  var T0 = $('tcW0'), T1 = T0.cloneNode(true); T1.id = 'tcW1'; T1.hidden = true; T0.parentNode.insertBefore(T1, T0.nextSibling);
  var ROW = [].concat([].slice.call(T0.tBodies[0].rows), [].slice.call(T1.tBodies[0].rows)), F = {};
  ROW.forEach(function (tr, k) {
    tr.setAttribute('data-n', k); F[k] = { tr: tr, day: tr.querySelector('.tc-dn'), date: tr.querySelector('.tc-dt'), h: tr.querySelector('.tc-hd'), hs: tr.querySelector('.tc-hs'), bar: tr.querySelector('.tc-bar'), f: {}, ap: {} };
    [].forEach.call(tr.querySelectorAll('input'), function (x) { F[k].f[x.getAttribute('data-k')] = x; }); [].forEach.call(tr.querySelectorAll('.tc-ap'), function (x) { F[k].ap[x.getAttribute('data-k')] = x; });
  });
  var RT = { fed: 'Over 40 hours in one week are paid 1.5 times.', ca: 'Over 8 hours a day or 40 a week: 1.5 times. Over 12 a day: double. Seventh day in a row: 1.5 times from the first hour.', day8: 'Over 8 hours a day or 40 a week are paid 1.5 times.', co: 'Over 12 hours a day or 40 a week are paid 1.5 times, whichever is more.', own: 'Overtime starts after these hours:' };
  var KN = { a: 'start', o: 'lunch out', i: 'lunch in', b: 'end' }, used = false, undo = null, isEx = false;
  function names() {
    ROW.forEach(function (tr, k) { var d = date(k), dn = DN[d.getDay()], f = F[k]; f.day.textContent = dn.slice(0, 3); f.date.textContent = short(d);
      Object.keys(f.f).forEach(function (q) { f.f[q].setAttribute('aria-label', dn + ' ' + short(d) + (q === 'l' ? ', lunch in minutes' : ', ' + KN[q])); }); });
  }
  function put(f, k, key, v) { if (document.activeElement !== f.f[key]) f.f[key].value = v; }
  function show() {      /* writes the state into the boxes */
    $('tcName').value = S.name; $('tcFirst').value = S.first; $('tcRate').value = S.rate; $('tcRule').value = S.rule; $('tcRound').value = String(S.round); $('tcLunch').value = S.lunch; $('tcOw').value = S.ow; $('tcOd').value = S.od; $('tcOx').value = S.ox; $('tcCur').value = S.cur.trim();
    press('tcWk1', S.weeks === 1); press('tcWk2', S.weeks === 2); press('tcMin', !S.punch); press('tcPun', S.punch); press('tc12', !S.h24); press('tc24', S.h24); names(); draw(true);
  }
  function press(id, on) { $(id).setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function draw(all) {
    var C = count(S), k, f, r, w, ov = -1, wN = [];
    B.classList.toggle('punch', S.punch); B.classList.toggle('h24', S.h24); B.classList.toggle('own', S.rule === 'own'); T1.hidden = S.weeks < 2; [].forEach.call(B.querySelectorAll('.tc-wn'), function (c, j) { c.textContent = S.weeks < 2 ? 'Day' : 'Week ' + (j + 1); });
    for (k = 0; k < S.weeks * 7; k++) {
      f = F[k]; r = C.days[k]; w = C.W[Math.floor(k / 7)].days[k % 7]; var tm = { a: r.s, o: r.o, i: r.i, b: r.e };
      Object.keys(tm).forEach(function (q) { var t = tm[q], bad = S.d[k][q] && t === null; if (all) put(f, k, q, t === null ? S.d[k][q] : clock(t, S.h24)); f.f[q].classList.toggle('bad', !!bad); var b = f.ap[q]; b.textContent = t === null ? (q === 'a' ? 'AM' : 'PM') : t < 720 ? 'AM' : 'PM'; b.classList.toggle('off', t === null); b.disabled = t === null; });
      if (all || document.activeElement !== f.f.l) put(f, k, 'l', S.d[k].l === '' ? (S.d[k].a && S.d[k].b ? S.lunch : '') : S.d[k].l);
      f.h.textContent = r.done ? dec(r.net) : ''; f.hs.textContent = r.done ? hm(r.net) : ''; f.tr.classList.toggle('on', r.done);
      f.bar.style.cssText = '--r:' + w[0] / 9.6 + '%;--o:' + (w[0] + w[1]) / 9.6 + '%;--x:' + (w[0] + w[1] + w[2]) / 9.6 + '%'; if (ov < 0 && w[1] + w[2] > 0) ov = k;
      if (r.warn) wN.push([k, r]);
    }
    [T0, T1].forEach(function (t, j) { var c = C.W[j]; t.querySelector('.tc-wt').textContent = c ? dec(c.t) : '0.00'; });
    var any = C.t > 0; B.classList.toggle('any', any); B.classList.toggle('paid', C.rate > 0);
    $('tcT').textContent = dec(C.t); $('tcT').className = dec(C.t).length > 5 ? 'long' : ''; $('tcTl').textContent = any ? long(C.t) : 'Type a start and an end time.';
    line('R', C.r, C.rate, C.pr); line('O', C.o, C.rate * C.ox, C.po); line('X', C.x, C.rate * 2, C.px); $('tcLX').hidden = !C.x; $('tcLO').hidden = S.rule === 'none'; $('tcOl').textContent = 'Overtime x ' + C.ox; $('tcPay').textContent = cash(C.pay); $('tcPl').hidden = !(C.rate > 0 && any);
    $('tcRt').textContent = RT[S.rule] || ''; $('tcRt').hidden = !RT[S.rule]; $('tcWhen').hidden = ov < 0; if (ov >= 0) $('tcWhen').textContent = 'Overtime starts on ' + DN[date(ov).getDay()] + (S.weeks > 1 ? ' of week ' + (ov < 7 ? 1 : 2) : '') + '.';
    warn(wN); $('tcCa').hidden = !(Z === 'America/Los_Angeles' && S.rule === 'fed'); $('tcCs').textContent = S.cur.trim() || '$'; same();
    if (any && !used && !isEx) { used = true; track('tcc_use', { rule: S.rule }); } [].forEach.call(B.querySelectorAll('[data-need]'), function (b) { b.disabled = !any; });
    save(); return C;
  }
  function line(q, m, rate, pay) { $('tcL' + q + 'h').textContent = dec(m); $('tcL' + q + 'p').textContent = rate > 0 ? cash(pay) : ''; $('tcL' + q + 'r').textContent = rate > 0 && m > 0 ? 'x ' + S.cur + (Math.abs(rate * 100 - Math.round(rate * 100)) < 1e-6 ? rate.toFixed(2) : String(Math.round(rate * 10000) / 10000)) : ''; }
  function warn(L) {
    var X = $('tcWarn'); X.textContent = ''; X.hidden = !L.length; L.slice(0, 3).forEach(function (a) {
      var k = a[0], r = a[1], p = document.createElement('p'), dn = DN[date(k).getDay()], t = r.warn === 'start' ? dn + ' has an end but no start.' : r.warn === 'half' ? dn + ': lunch needs both times, out and in.' : r.warn === 'lunch' ? dn + ': lunch is longer than the shift.' : r.warn === 'same' ? dn + ' starts and ends at the same time.' : dn + ' is ' + long(r.gross) + ' long. Is that right?';
      p.textContent = t + ' '; if (r.warn === 'long') { var alt = (r.e + 720) % 1440, g = (alt - r.s + 1440) % 1440; if (g > 30 && g <= 840) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Make the end ' + clock(alt, S.h24, true); b.onclick = function () { S.d[k].b = clock(alt, false, true); draw(true); }; p.appendChild(b); } } X.appendChild(p); });
  }
  function src() { for (var k = 0; k < S.weeks * 7; k++) if (S.d[k].a && S.d[k].b) return k; return -1; }
  function same() { var k = src(), b = $('tcSame'); b.disabled = k < 0; b.textContent = k < 0 ? 'Same times Mon to Fri' : 'Copy ' + DN[date(k).getDay()].slice(0, 3) + ' to the empty weekdays'; }

  /* typing */
  ROW.forEach(function (tr, k) {
    ['a', 'o', 'i', 'b'].forEach(function (q) {
      var x = F[k].f[q]; x.addEventListener('input', function () { isEx = false; S.d[k][q] = x.value; draw(false); });
      x.addEventListener('focus', function () { x.select(); }); x.addEventListener('blur', function () { tidy(k, q); });
      F[k].ap[q].addEventListener('click', function () { var r = day(parsed(S.d[k], S), S), t = { a: r.s, o: r.o, i: r.i, b: r.e }[q]; if (t === null) return; S.d[k][q] = clock((t + 720) % 1440, false, true); draw(true); });
    });
    var l = F[k].f.l; l.addEventListener('input', function () { S.d[k].l = l.value.replace(/[^0-9]/g, '') || (l.value === '' ? '' : '0'); draw(false); }); l.addEventListener('focus', function () { l.select(); }); l.addEventListener('blur', function () { draw(true); });
  });
  function tidy(k, q) { var r = day(parsed(S.d[k], S), S), t = { a: r.s, o: r.o, i: r.i, b: r.e }[q], x = F[k].f[q]; if (t !== null) { x.value = clock(t, S.h24); var g = raw(S.d[k][q], S.h24); if (g && g.ap) S.d[k][q] = clock(t, false, true); else if (g) S.d[k][q] = g.h + ':' + ('0' + g.m).slice(-2); } draw(false); }
  B.addEventListener('keydown', function (e) {   /* Enter goes on: start, end, next day; arrows up and down stay in the column */
    var x = e.target; if (!x.matches || !x.matches('.tc-tb input')) return; var k = +x.closest('tr').getAttribute('data-n'), q = x.getAttribute('data-k'), order = S.punch ? ['a', 'o', 'i', 'b'] : ['a', 'b'], j = order.indexOf(q), to = null, last = S.weeks * 7 - 1;
    if (e.key === 'Enter') to = j < 0 ? (k < last ? [k + 1, 'a'] : null) : j < order.length - 1 ? [k, order[j + 1]] : k < last ? [k + 1, order[0]] : null; else if (e.key === 'ArrowDown' && k < last) to = [k + 1, q]; else if (e.key === 'ArrowUp' && k > 0) to = [k - 1, q]; else return;
    e.preventDefault(); if (to) F[to[0]].f[to[1]].focus(); else x.blur();
  });

  /* settings */
  function bind(id, ev, fn) { $(id).addEventListener(ev, fn); }
  bind('tcName', 'input', function () { S.name = this.value; save(); }); bind('tcFirst', 'change', function () { if (/^\d{4}-\d\d-\d\d$/.test(this.value)) { S.first = this.value; names(); draw(false); } });
  bind('tcRate', 'input', function () { S.rate = this.value; draw(false); }); bind('tcRule', 'change', function () { S.rule = this.value; track('tcc_rule', { rule: S.rule }); draw(false); }); bind('tcCaB', 'click', function () { S.rule = 'ca'; $('tcRule').value = 'ca'; track('tcc_rule', { rule: 'ca' }); draw(false); });
  bind('tcRound', 'change', function () { S.round = +this.value; draw(true); }); bind('tcLunch', 'input', function () { S.lunch = this.value.replace(/[^0-9]/g, '') || '0'; draw(true); }); bind('tcCur', 'input', function () { S.cur = this.value.slice(0, 4) + (/[A-Za-z]$/.test(this.value) ? ' ' : ''); draw(false); });
  [['tcOw', 'ow'], ['tcOd', 'od'], ['tcOx', 'ox']].forEach(function (a) { bind(a[0], 'input', function () { S[a[1]] = this.value; draw(false); }); });
  bind('tcWk1', 'click', function () { S.weeks = 1; show(); }); bind('tcWk2', 'click', function () { S.weeks = 2; show(); }); bind('tcMin', 'click', function () { S.punch = false; show(); }); bind('tcPun', 'click', function () { S.punch = true; show(); });
  bind('tc12', 'click', function () { S.h24 = false; show(); }); bind('tc24', 'click', function () { S.h24 = true; show(); });

  /* buttons under the card */
  bind('tcSame', 'click', function () { var k = src(), j, q; if (k < 0) return; for (j = 0; j < S.weeks * 7; j++) { var wd = date(j).getDay(), d = S.d[j]; if (wd > 0 && wd < 6 && !d.a && !d.b) { for (q in d) d[q] = S.d[k][q]; } } draw(true); });
  bind('tcEx', 'click', function () { S.d = fresh().d; isEx = true; [['8:00', '16:30'], ['7:55', '16:40'], ['8:00', '16:30'], ['8:10', '17:45'], ['8:00', '16:00']].forEach(function (t, j) { for (var k = 0, c = -1; k < 7; k++) { var wd = date(k).getDay(); if (wd > 0 && wd < 6) c++; if (c === j && wd > 0 && wd < 6) { S.d[k].a = t[0]; S.d[k].b = t[1]; S.d[k].o = '12:00'; S.d[k].i = '12:30'; break; } } }); if (!S.rate) S.rate = '18'; show(); track('tcc_example'); });
  bind('tcClr', 'click', function () { var b = this; if (undo) { S.d = undo; undo = null; b.textContent = 'Clear'; draw(true); return; } if (!has(S.d)) return; undo = S.d; S.d = fresh().d; isEx = false; b.textContent = 'Undo'; draw(true); setTimeout(function () { undo = null; b.textContent = 'Clear'; }, 12000); });

  /* results to take away */
  function period(C) { var p = C.first.split('-'), a = new Date(+p[0], +p[1] - 1, +p[2], 12), b = new Date(+p[0], +p[1] - 1, +p[2] + C.weeks * 7 - 1, 12); return short(a) + ' to ' + short(b) + ', ' + b.getFullYear(); }
  function text() { var C = count(S); return (S.name ? S.name + ', ' : '') + period(S) + ': ' + dec(C.t) + ' hours (' + long(C.t) + ')' + (C.o + C.x ? '. Regular ' + dec(C.r) + ', overtime ' + dec(C.o) + (C.x ? ', double time ' + dec(C.x) : '') : '') + (C.rate > 0 ? '. Pay before taxes ' + cash(C.pay) : '') + '.'; }
  function copy(b, t) { var was = b.textContent, ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = was; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { byHand(t); ok(); }); else { byHand(t); ok(); } }
  function byHand(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  bind('tcCopy', 'click', function () { copy(this, text()); track('tcc_copy'); });
  function cell(v) { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v) && !/^-?\d/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }
  function file(name, rows) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function slug(t) { return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function sheet(C) {   /* one card as lines for Excel */
    var keep = S; S = C; var R = count(C), out = R.days.map(function (r, k) { var w = R.W[Math.floor(k / 7)].days[k % 7]; return [C.name, iso(date(k)), DN[date(k).getDay()], clock(r.s, C.h24, true), C.punch ? clock(r.o, C.h24, true) : '', C.punch ? clock(r.i, C.h24, true) : '', clock(r.e, C.h24, true), r.done ? r.lunch : '', r.done ? dec(r.net) : '', r.done ? dec(w[0]) : '', r.done ? dec(w[1]) : '', r.done ? dec(w[2]) : '']; });
    out.push([C.name, '', 'Total', '', '', '', '', '', dec(R.t), dec(R.r), dec(R.o), dec(R.x)]); if (R.rate > 0) out.push([C.name, '', 'Pay before taxes', '', '', '', '', '', R.pay.toFixed(2), R.pr.toFixed(2), R.po.toFixed(2), R.px.toFixed(2)]); S = keep; return out;
  }
  var HEAD = ['Name', 'Date', 'Day', 'Start', 'Lunch out', 'Lunch in', 'End', 'Lunch in minutes', 'Hours', 'Regular', 'Overtime', 'Double time'];
  bind('tcCsv', 'click', function () { file('time-card-' + (slug(S.name) ? slug(S.name) + '-' : '') + S.first + '.csv', [HEAD].concat(sheet(S))); track('tcc_csv', { what: 'card' }); });

  /* paper: one card per page, filled or empty */
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function paper(C, empty) {
    var keep = S; S = C; var R = count(C), P = el('section', 'tp' + (empty ? ' e' + C.weeks : '')), h = el('div', 'tp-h'), k, w; h.appendChild(el('b', '', 'Time card')); [['Name', empty ? '' : C.name], [C.weeks > 1 ? 'Pay period' : 'Week', empty ? '' : period(C)]].forEach(function (a) { var p = el('p'); p.appendChild(el('span', '', a[0])); p.appendChild(el('i', '', a[1])); h.appendChild(p); }); P.appendChild(h);
    var T = el('table'), H = el('tr'); ['Day', 'Start', C.punch || empty ? 'Lunch out' : 'Lunch', C.punch || empty ? 'Lunch in' : '', 'End', 'Hours'].forEach(function (t) { if (t) H.appendChild(el('th', '', t)); }); T.appendChild(el('thead')).appendChild(H); var Y = T.appendChild(el('tbody'));
    for (w = 0; w < C.weeks; w++) { for (k = w * 7; k < w * 7 + 7; k++) { var r = R.days[k], tr = el('tr'), d = date(k); tr.appendChild(el('th', '', DN[d.getDay()] + (empty ? '' : ', ' + short(d)))); var L = empty ? ['', '', '', '', ''] : C.punch ? [clock(r.s, C.h24, true), clock(r.o, C.h24, true), clock(r.i, C.h24, true), clock(r.e, C.h24, true), r.done ? dec(r.net) : ''] : [clock(r.s, C.h24, true), r.done ? r.lunch + ' min' : '', clock(r.e, C.h24, true), r.done ? dec(r.net) : '']; L.forEach(function (t) { tr.appendChild(el('td', '', t)); }); Y.appendChild(tr); }
      var s = el('tr', 'w'), c = el('th', '', C.weeks > 1 ? 'Week ' + (w + 1) : 'Total hours'); c.colSpan = (C.punch || empty ? 5 : 4); s.appendChild(c); s.appendChild(el('td', '', empty ? '' : dec(R.W[w].t))); Y.appendChild(s); }
    P.appendChild(T); var U = el('div', 'tp-t'); (empty ? [['Regular hours', ''], ['Overtime hours', ''], ['Total', '']] : [['Regular hours', dec(R.r)], ['Overtime hours', dec(R.o)]].concat(R.x ? [['Double time', dec(R.x)]] : [], [['Total hours', dec(R.t)]], R.rate > 0 ? [['Pay before taxes', cash(R.pay)]] : [])).forEach(function (a) { var p = el('p'); p.appendChild(el('span', '', a[0])); p.appendChild(el('b', '', a[1])); U.appendChild(p); }); P.appendChild(U);
    var G = el('div', 'tp-s'); ['Employee signature and date', 'Manager signature and date'].forEach(function (t) { G.appendChild(el('p', '', t)); }); P.appendChild(G); P.appendChild(el('p', 'tp-f', 'tools.gantry.work/time-card-calculator')); S = keep; return P;
  }
  function print(L, what) { var X = $('tcPrint'); X.textContent = ''; L.forEach(function (p) { X.appendChild(p); }); document.body.classList.add('tc-pr'); track('tcc_print', { what: what }); window.print(); }
  window.addEventListener('afterprint', function () { document.body.classList.remove('tc-pr'); });
  bind('tcPrt', 'click', function () { print([paper(S)], 'card'); });
  [].forEach.call(document.querySelectorAll('[data-blank]'), function (b) { b.addEventListener('click', function () { var C = fresh(); C.weeks = +b.getAttribute('data-blank'); C.first = '2027-01-0' + (US ? 3 : 4); C.punch = true; print([paper(C, true)], 'blank'); }); });

  /* the whole team, one after the other */
  function team() {
    var X = $('tcTeam'), Y = $('tcTb'), t = 0, o = 0, p = 0; X.hidden = !S.team.length; Y.textContent = '';
    S.team.forEach(function (C, k) { var keep = S; S = C; var R = count(C); S = keep; t += R.t; o += R.o + R.x; p += R.pay; var tr = el('tr'), a = el('td'), b1 = el('button', '', 'Open'), b2 = el('button', '', 'Delete'); tr.appendChild(el('th', '', C.name)); tr.appendChild(el('td', '', dec(R.t))); tr.appendChild(el('td', '', dec(R.o + R.x))); tr.appendChild(el('td', '', R.rate > 0 ? cash(R.pay) : ''));
      b1.type = b2.type = 'button'; b1.setAttribute('aria-label', 'Open the card of ' + C.name); b2.setAttribute('aria-label', 'Delete the card of ' + C.name); b1.onclick = function () { S.team.splice(k, 1); if (has(S.d)) S.team.splice(k, 0, card()); load(C); }; b2.onclick = function () { S.team.splice(k, 1); team(); save(); }; a.appendChild(b1); a.appendChild(b2); tr.appendChild(a); Y.appendChild(tr); });
    $('tcTt').textContent = dec(t); $('tcTo').textContent = dec(o); $('tcTp').textContent = p > 0 ? cash(c2(p)) : ''; $('tcTn').textContent = S.team.length === 1 ? '1 time card' : S.team.length + ' time cards';
  }
  function card() { var C = JSON.parse(JSON.stringify(S)); delete C.team; C.name = C.name.trim() || 'Person ' + (S.team.length + 1); return C; }
  function load(C) { var L = S.team; S = JSON.parse(JSON.stringify(C)); S.team = L; show(); team(); B.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  bind('tcNext', 'click', function () { var c = card(); S.team.push(c); S.name = ''; S.d = fresh().d; isEx = false; show(); team(); $('tcName').focus(); track('tcc_next', { n: S.team.length }); });
  bind('tcTc', 'click', function () { var L = [HEAD]; S.team.forEach(function (C) { L = L.concat(sheet(C)); }); file('time-cards-' + S.team[0].first + '.csv', L); track('tcc_csv', { what: 'team' }); });
  bind('tcTr', 'click', function () { print(S.team.map(function (C) { return paper(C); }), 'team'); });

  [].forEach.call(document.querySelectorAll('.tc-fx .cx-c'), function (b) { b.addEventListener('click', function () { var s = b.querySelector('span'), was = s.textContent; var ok = function () { s.textContent = 'Copied'; setTimeout(function () { s.textContent = was; }, 1500); }, t = b.getAttribute('data-c'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { byHand(t); ok(); }); else { byHand(t); ok(); } track('tcc_copy', { what: 'formula' }); }); });
  $('tcRule').value = S.rule; show(); team();
  window.__tc = { raw: raw, fix: fix, day: day, week: week, count: function (C) { return count(C || S); }, state: function () { return S; }, set: function (C) { S = C; show(); team(); }, fresh: fresh, text: text, sheet: function (C) { return sheet(C || S); }, us: US };
})();
