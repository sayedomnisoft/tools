/* Hours calculator. All sums run here, in the browser. Times are counted in whole minutes. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, T = $('calculator'); if (!T) return;
  var PAGE = 'https://tools.gantry.work/hours-calculator.html', KEY = 'gantry_hourscalc_v1';
  var h24 = false, tab = 'a', used = {}, A = null, B = null, C = null, loading = true;
  function ev(n, p) { try { window.gtag && gtag('event', n, p); } catch (e) {} }
  function once(m) { if (!used[m]) { used[m] = 1; ev('hc_use', { mode: m }); } }
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function group(n) { return n.toLocaleString('en-US'); }
  /* ---- reading what people type ---- */
  var BAD = 'Type a time such as 9, 915, 9:15, 9a, 9:15 pm or 17:40.';
  /* returns {t: minutes after midnight (1440 = 24:00), word: 'a' | 'p' | '' (typed am or pm), h24: the text is a 24 hour time} */
  function readTime(text, half, what) {
    var s = String(text).trim().toLowerCase().replace(/([ap])\.\s*m\.?/, '$1m');
    if (s === '') throw 'Type the ' + what + '.';
    if (s === 'noon') return { t: 720, word: 'p', h24: false };
    if (s === 'midnight') return { t: 0, word: 'a', h24: false };
    var suf = '', m = s.match(/^(.*?)\s*([ap])m?$/); if (m) { s = m[1]; suf = m[2]; }
    var h, mi = 0, x;
    if ((x = s.match(/^(\d{1,2})$/))) h = +x[1];
    else if ((x = s.match(/^(\d{1,2})(\d{2})$/))) { h = +x[1]; mi = +x[2]; }
    else if ((x = s.match(/^(\d{1,2})(?:\s*[:.h]\s*|\s+)(\d{2})$/))) { h = +x[1]; mi = +x[2]; }
    else if (/^\d{1,2}\s*[:.]\s*\d$/.test(s)) throw 'Type the minutes with two digits in the ' + what + ', for example 9:05.';
    else throw 'The ' + what + ' is not clear. ' + BAD;
    if (mi > 59) throw 'The ' + what + ' has ' + mi + ' minutes. Minutes go from 00 to 59.';
    if (h > 24 || (h === 24 && mi)) throw 'The ' + what + ' is not on the clock. Hours go from 0 to 23.';
    if (suf) {
      if (h < 1 || h > 12) throw 'With am or pm the hour is 1 to 12. Check the ' + what + '.';
      return { t: (h % 12) * 60 + mi + (suf === 'p' ? 720 : 0), word: suf, h24: false };
    }
    if (h24 || h === 0 || h > 12) return { t: h * 60 + mi, word: '', h24: true };
    return { t: (h % 12) * 60 + mi + (half === 'p' ? 720 : 0), word: '', h24: false };
  }
  /* a length of time: 7:45, 7h45, 7.75, 45m. Returns whole minutes, can carry its own minus. */
  function readDur(text) {
    var s = String(text).trim().toLowerCase(), sign = 1, x, v;
    if (/^[-+]/.test(s)) { if (s[0] === '-') sign = -1; s = s.slice(1).trim(); }
    if ((x = s.match(/^(\d{1,6}):(\d{2})$/)) && +x[2] < 60) v = +x[1] * 60 + +x[2];
    else if ((x = s.match(/^(\d{1,6})\s*(?:h|hr|hrs|hour|hours)\s*(\d{1,2})\s*(?:m|min|mins|minute|minutes)?$/)) && +x[2] < 60) v = +x[1] * 60 + +x[2];
    else if ((x = s.match(/^(\d{1,7})\s*(?:m|min|mins|minute|minutes)$/))) v = +x[1];
    else if ((x = s.match(/^(\d{1,6}(?:\.\d{0,4})?|\.\d{1,4})\s*(?:h|hr|hrs|hour|hours)?$/))) v = Math.round(+x[1] * 60);
    else throw '"' + String(text).trim().slice(0, 12) + '" is not clear. Type 7:45, 7h45, 7.75 or 45m.';
    if (v > 6000000) throw 'That is more than 100,000 hours. Type a smaller time.';
    return sign * v;
  }
  function readBreak(text) {
    var s = String(text).trim().toLowerCase(), x, v;
    if (s === '') return 0;
    if ((x = s.match(/^(\d{1,6})\s*(?:m|min|mins|minutes)?$/))) v = +x[1];
    else if ((x = s.match(/^(\d{1,2}):(\d{2})$/)) && +x[2] < 60) v = +x[1] * 60 + +x[2];
    else throw 'Type the break in whole minutes, for example 30.';
    return v;
  }
  /* ---- showing it ---- */
  function clock(t) { var h = Math.floor(t / 60) % 24, m = t % 60; if (h24) return (t === 1440 ? '24' : pad(h)) + ':' + pad(m); return (h % 12 || 12) + ':' + pad(m) + (h < 12 ? ' am' : ' pm'); }
  function hm(n) { var s = n < 0 ? '-' : '', a = Math.abs(n), h = Math.floor(a / 60), m = a % 60; return s + (m && !h ? m + ' min' : group(h) + ' h' + (m ? ' ' + m + ' min' : '')); }
  function clk(n) { var s = n < 0 ? '-' : '', a = Math.abs(n); return s + group(Math.floor(a / 60)) + ':' + pad(a % 60); }
  function dec(n) { var c = Math.floor((Math.abs(n) * 100 + 30) / 60); return (n < 0 && c ? '-' : '') + group(Math.floor(c / 100)) + '.' + pad(c % 100); }
  function bigSet(k, n) { var p = $(k + 'big'); $(k + 'hm').textContent = hm(n); $(k + 'dec').textContent = dec(n) + ' hours'; p.className = 'hc-big' + (hm(n).length > 12 ? ' long' : ''); }
  function msg(id, t) { $(id).textContent = t || ''; $(id).hidden = !t; }
  /* ---- time fields ---- */
  function field(w) { return w.querySelector('input'); }
  function paint(w, half) { all('.hc-ap button', w).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-h') === half); }); }
  function timeOf(w, what) {
    var r = readTime(field(w).value, w.getAttribute('data-half'), what);
    /* a typed am, pm or 24 hour time lights its own button; the chosen button (data-half) only changes on a press,
       so that "0" on the way to "05:00" cannot turn pm into am */
    paint(w, r.word || r.h24 ? (r.t % 1440 >= 720 ? 'p' : 'a') : w.getAttribute('data-half'));
    return r.t;
  }
  function put(w, t) { var h = Math.floor(t / 60) % 24, half = h < 12 ? 'a' : 'p'; w.setAttribute('data-half', half); paint(w, half); field(w).value = h24 ? (t === 1440 ? '24' : pad(h)) + ':' + pad(t % 60) : (h % 12 || 12) + ':' + pad(t % 60); }
  function setHalf(w, half) {
    var i = field(w), r = null; try { r = readTime(i.value, w.getAttribute('data-half'), 'time'); } catch (e) {}
    w.setAttribute('data-half', half); paint(w, half);
    if (r && (r.word || r.h24)) { var t = (r.t % 720) + (half === 'p' ? 720 : 0); i.value = ((Math.floor(t / 60) % 12) || 12) + ':' + pad(t % 60); }
  }
  /* ---- the sum of one shift ---- */
  var step = function () { return +$('hcRnd').value; };
  function round(t, n) { return n ? Math.floor((t + n / 2) / n) * n : t; }
  function shift(sw, ew, brk) {
    var s = timeOf(sw, 'start time'), e = timeOf(ew, 'end time'), b = readBreak(brk), n = step();
    var next = e < s; if (next) e += 1440;
    var rs = round(s, n), re = round(e, n), span = re - rs;
    if (b > span) throw 'The break (' + hm(b) + ') is longer than the shift (' + hm(span) + '). Check the times and the break.';
    return { s: rs, e: re, b: b, span: span, n: span - b, next: next, rounded: rs !== s || re !== e, same: s === e % 1440 && !next };
  }
  function sumLine(r) { return clock(r.s % 1440 === 0 && r.s ? 1440 : r.s % 1440) + ' to ' + clock(r.e === 1440 ? (h24 ? 1440 : 0) : r.e % 1440) + ' is ' + hm(r.span) + (r.b ? ', minus ' + hm(r.b) + ' break = ' + hm(r.n) : ''); }
  function drawA() {
    var w = all('#hca .hc-time');
    try { A = shift(w[0], w[1], $('hcB').value); } catch (x) { if (typeof x !== 'string') throw x; A = null; msg('hcEa', x); $('hcOa').hidden = true; return; }
    msg('hcEa', ''); $('hcOa').hidden = false;
    bigSet('hc', A.n); $('hcSum').textContent = sumLine(A); $('hcClk').textContent = clk(A.n); $('hcMin').textContent = group(A.n); $('hcFive').textContent = hm(A.n * 5);
    var note = [];
    if (A.next) note.push('Over midnight: the shift ends the next day.');
    if (A.same) note.push('Start and end are the same time. For a full 24 hours use "Add hours and minutes".');
    if (A.rounded) note.push('Times were rounded first.');
    msg('hcNote', note.join(' '));
  }
  function lines() { return all('#hcLines > li'); }
  function val(li, k) { return li.querySelector('input[data-k="' + k + '"]'); }
  function parts(li) { var w = all('.hc-time', li); return { li: li, name: val(li, 'n').value.trim(), sw: w[0], ew: w[1], s: field(w[0]).value.trim(), e: field(w[1]).value.trim(), b: val(li, 'b').value.trim() }; }
  function drawB() {
    var total = 0, rows = [], bad = 0;
    lines().forEach(function (li) {
      var p = parts(li), out = li.querySelector('.hc-res b'), small = li.querySelector('.hc-res small'), r;
      li.classList.remove('bad'); out.textContent = ''; small.textContent = '';
      if (!p.s && !p.e) return;
      try { r = shift(p.sw, p.ew, p.b); } catch (x) { if (typeof x !== 'string') throw x; bad++; li.classList.add('bad'); small.textContent = x; return; }
      total += r.n; out.textContent = hm(r.n); small.textContent = dec(r.n) + ' hours' + (r.next ? ', ends the next day' : '');
      rows.push({ name: p.name, r: r });
    });
    var rate = $('hcP').value.trim().replace(/^[$£€]/, '').replace(/,/g, ''), pay = null, perr = '';
    if (rate !== '') {
      if (!/^(\d{1,9}(\.\d*)?|\.\d+)$/.test(rate)) perr = 'Type the pay per hour as a number, for example 20 or 18.50.';
      else pay = Math.round(total * +rate / 60 * 100 + 1e-6) / 100;
    }
    bigSet('hcT', total); $('hcTsum').textContent = (rows.length === 1 ? '1 line' : rows.length + ' lines') + ', ' + clk(total) + ' as hours:minutes';
    $('hcPay').textContent = pay === null ? '-' : pay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    msg('hcEb', [bad ? (bad === 1 ? '1 line needs a check and is not counted.' : bad + ' lines need a check and are not counted.') : '', perr].join(' ').trim());
    B = { total: total, rows: rows, pay: pay, rate: rate, bad: bad };
    $('hcAdd').disabled = $('hcDup').disabled = lines().length >= 14;
  }
  function durs() { return all('#hcDurs > li'); }
  function drawC() {
    var total = 0, rows = [], err = '';
    durs().forEach(function (li) {
      var i = li.querySelector('input'), minus = li.querySelector('.hc-sign').getAttribute('aria-pressed') === 'true', out = li.querySelector('.hc-dv'), v;
      li.classList.remove('bad'); out.textContent = '';
      if (!i.value.trim()) return;
      try { v = readDur(i.value); } catch (x) { if (typeof x !== 'string') throw x; li.classList.add('bad'); err = err || x; return; }
      if (minus) v = -v; total += v; rows.push(v); out.textContent = hm(Math.abs(v));
    });
    msg('hcEc', err); $('hcOc').hidden = !!err; C = err ? null : { total: total, rows: rows };
    bigSet('hcD', total); $('hcDsum').textContent = rows.length === 1 ? '1 line' : rows.length + ' lines';
    var a = Math.abs(total); $('hcDclk').textContent = clk(total); $('hcDmin').textContent = group(total);
    $('hcDday').textContent = (total < 0 ? '-' : '') + group(Math.floor(a / 1440)) + ' d ' + hm(a % 1440);
    $('hcAddD').disabled = durs().length >= 30;
  }
  function rule() {
    var n = step();
    $('hcRule').hidden = !n || tab === 'c';
    if (n) $('hcRule').textContent = 'Rounding: each start and end time moves to the nearest ' + n + ' minutes (a half step goes up). The break is not rounded.';
  }
  function draw() { if (tab === 'a') drawA(); else if (tab === 'b') drawB(); else drawC(); rule(); save(); }
  function drawAll() { drawA(); drawB(); drawC(); rule(); }
  /* ---- the draft stays on this device ---- */
  function state() {
    var w = all('#hca .hc-time');
    return { v: 1, tab: tab, h24: h24 ? 1 : 0, r: $('hcRnd').value, a: [field(w[0]).value, w[0].getAttribute('data-half'), field(w[1]).value, w[1].getAttribute('data-half'), $('hcB').value],
      b: lines().map(function (li) { var p = parts(li); return [val(li, 'n').value, p.s, p.sw.getAttribute('data-half'), p.e, p.ew.getAttribute('data-half'), p.b]; }), p: $('hcP').value,
      c: durs().map(function (li) { return [li.querySelector('.hc-sign').getAttribute('aria-pressed') === 'true' ? '-' : '+', li.querySelector('input').value]; }) };
  }
  function save() { if (loading) return; try { localStorage.setItem(KEY, JSON.stringify(state())); } catch (e) {} }
  function str(v, n) { return String(v === undefined || v === null ? '' : v).slice(0, n || 12); }
  function halfOf(v, d) { return v === 'a' || v === 'p' ? v : d; }
  function setTime(w, v, half) { w.setAttribute('data-half', half); paint(w, half); field(w).value = v; }
  function setA(a) { var w = all('#hca .hc-time'); setTime(w[0], str(a[0]), halfOf(a[1], 'a')); setTime(w[1], str(a[2]), halfOf(a[3], 'p')); $('hcB').value = str(a[4], 6); }
  function renumber() {
    lines().forEach(function (li, i) { var n = i + 1; li.querySelector('.hc-l i').textContent = n; val(li, 'n').setAttribute('aria-label', 'Name of line ' + n); var f = all('.hc-time input', li); f[0].setAttribute('aria-label', 'Start, line ' + n); f[1].setAttribute('aria-label', 'End, line ' + n); val(li, 'b').setAttribute('aria-label', 'Break in minutes, line ' + n); li.querySelector('.hc-x').setAttribute('aria-label', 'Remove line ' + n); });
    durs().forEach(function (li, i) { var n = i + 1, b = li.querySelector('.hc-sign'), m = b.getAttribute('aria-pressed') === 'true'; b.textContent = m ? '\u2212' : '+'; b.setAttribute('aria-label', 'Line ' + n + ': ' + (m ? 'subtract' : 'add') + '. Press to change'); li.querySelector('input').setAttribute('aria-label', 'Time, line ' + n); li.querySelector('.hc-x').setAttribute('aria-label', 'Remove line ' + n); });
  }
  function addLine(v) {
    if (lines().length >= 14) return null;
    var li = $('hcTl').content.firstElementChild.cloneNode(true); $('hcLines').appendChild(li);
    if (v) { val(li, 'n').value = str(v[0], 30); var w = all('.hc-time', li); setTime(w[0], str(v[1]), halfOf(v[2], 'a')); setTime(w[1], str(v[3]), halfOf(v[4], 'p')); val(li, 'b').value = str(v[5], 6); }
    renumber(); return li;
  }
  function addDur(v) {
    if (durs().length >= 30) return null;
    var li = $('hcTd').content.firstElementChild.cloneNode(true); $('hcDurs').appendChild(li);
    if (v) { li.querySelector('.hc-sign').setAttribute('aria-pressed', v[0] === '-'); li.querySelector('input').value = str(v[1]); }
    renumber(); return li;
  }
  function setRows(b, c) {
    if (b) { $('hcLines').textContent = ''; b.slice(0, 14).forEach(addLine); if (!b.length) addLine(); }
    if (c) { $('hcDurs').textContent = ''; c.slice(0, 30).forEach(addDur); if (!c.length) addDur(); }
  }
  function setClock(on, convert) {
    if (convert && on !== h24) {
      var list = all('.hc-time').map(function (w) { try { return [w, readTime(field(w).value, w.getAttribute('data-half'), 'time').t]; } catch (e) { return null; } });
      h24 = on; list.forEach(function (x) { if (x) put(x[0], x[1]); });
    }
    h24 = on; document.body.classList.toggle('hc-24', on); $('hc12').setAttribute('aria-pressed', !on); $('hc24').setAttribute('aria-pressed', on);
  }
  function show(t, focus) {
    tab = t; ['a', 'b', 'c'].forEach(function (k) { var on = k === t, b = $('hcT' + k); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('hc' + k).hidden = !on; if (on && focus) b.focus(); });
    $('hcRndW').hidden = t === 'c'; T.querySelector('.hc-clock').hidden = t === 'c';
  }
  /* ---- link, copy ---- */
  function enc(s) { return encodeURIComponent(s).replace(/!/g, '%21').replace(/~/g, '%7E'); }
  function code(w) { try { var t = readTime(field(w).value, w.getAttribute('data-half'), 'time').t; return pad(Math.floor(t / 60)) + pad(t % 60); } catch (e) { return ''; } }
  function link() {
    var q = ['t=' + tab];
    if (tab === 'a') { var w = all('#hca .hc-time'); q.push('s=' + code(w[0]), 'e=' + code(w[1]), 'b=' + encodeURIComponent($('hcB').value.trim())); }
    else if (tab === 'b') {
      q.push('l=' + lines().map(function (li) { var p = parts(li); return !p.s && !p.e ? '' : [enc(p.name), code(p.sw), code(p.ew), enc(p.b)].join('~'); }).filter(Boolean).join('!'));
      if ($('hcP').value.trim()) q.push('p=' + encodeURIComponent($('hcP').value.trim()));
    } else q.push('d=' + (C ? C.rows.join(',') : ''));
    if (tab !== 'c') { if (step()) q.push('r=' + step()); if (h24) q.push('h=24'); }
    return PAGE + '#' + q.join('&');
  }
  function text() {
    var rnd = step() ? ' (times rounded to ' + step() + ' minutes)' : '';
    if (tab === 'a') return A ? sumLine(A) + (A.next ? ', ends the next day' : '') + '.\n' + hm(A.n) + ' = ' + dec(A.n) + ' hours' + rnd + '.' : '';
    if (tab === 'b') {
      if (!B || !B.rows.length) return '';
      return B.rows.map(function (x, i) { return (x.name || 'Line ' + (i + 1)) + ': ' + clock(x.r.s % 1440) + ' to ' + clock(x.r.e % 1440) + (x.r.b ? ', break ' + x.r.b + ' min' : '') + ' = ' + hm(x.r.n); }).join('\n') +
        '\nTotal: ' + hm(B.total) + ' = ' + dec(B.total) + ' hours' + rnd + '.' + (B.pay !== null ? '\nPay before tax: ' + $('hcPay').textContent + ' at ' + B.rate + ' an hour.' : '') + (B.bad ? '\nNot counted: ' + B.bad + ' line(s) to check.' : '');
    }
    return C && C.rows.length ? C.rows.map(function (v) { return (v < 0 ? '- ' : '+ ') + clk(Math.abs(v)); }).join('\n') + '\nTotal: ' + hm(C.total) + ' = ' + dec(C.total) + ' hours.' : '';
  }
  function copy(t, btn, label, what) {
    if (!t) return;
    var done = function (ok) { btn.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(function () { btn.textContent = label; }, 1500); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    ev('hc_copy', { what: what });
  }
  /* numbers come in after the # and are taken out of the address at once (see the script in the head) */
  function fromHash(h) {
    if (!h || h.indexOf('t=') < 0) return false;
    var q = {}; h.slice(1).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) q[p.slice(0, i)] = p.slice(i + 1).slice(0, 1500); });
    if (!/^[abc]$/.test(q.t || '')) return false;
    var dc = function (s) { try { return decodeURIComponent(s || ''); } catch (e) { return ''; } };
    var tm = function (s) { return /^\d{4}$/.test(s) ? s.slice(0, 2) + ':' + s.slice(2) : ''; };
    setClock(q.h === '24', true); $('hcRnd').value = /^(5|6|15)$/.test(q.r || '') ? q.r : '0';
    var was = h24, mk = function (s, d) { var v = tm(s); if (!v) return ['', d]; h24 = true; var t = readTime(v, d, 'time').t; h24 = was; var hh = Math.floor(t / 60) % 24; return [was ? v : (hh % 12 || 12) + ':' + pad(t % 60), hh < 12 ? 'a' : 'p']; };
    try {
      if (q.t === 'a') { var s = mk(q.s, 'a'), e = mk(q.e, 'p'); setA([s[0], s[1], e[0], e[1], dc(q.b)]); }
      else if (q.t === 'b') { setRows((q.l || '').split('!').filter(Boolean).map(function (x) { var f = x.split('~'), s = mk(f[1], 'a'), e = mk(f[2], 'p'); return [dc(f[0]), s[0], s[1], e[0], e[1], dc(f[3])]; })); $('hcP').value = str(dc(q.p), 15); }
      else setRows(null, (q.d || '').split(',').filter(function (x) { return /^-?\d{1,7}$/.test(x); }).map(function (x) { return [+x < 0 ? '-' : '+', clk(Math.abs(+x)).replace(/,/g, '')]; }));
    } catch (e) { h24 = was; }
    show(q.t); return true;
  }
  /* ---- events ---- */
  ['a', 'b', 'c'].forEach(function (k, i) {
    var b = $('hcT' + k); b.addEventListener('click', function () { show(k); draw(); ev('hc_tab', { tab: k }); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0; if (d) { e.preventDefault(); show('abc'[(i + d) % 3], true); draw(); } });
  });
  T.addEventListener('input', function (e) { if (e.target.tagName === 'INPUT') { draw(); once(tab); } });
  T.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var w = b.closest('.hc-time'), li = b.closest('li');
    if (b.hasAttribute('data-h')) { setHalf(w, b.getAttribute('data-h')); draw(); once(tab); }
    else if (b.classList.contains('hc-sign')) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); renumber(); draw(); }
    else if (b.classList.contains('hc-x')) {
      var list = li.parentNode, at = [].indexOf.call(list.children, li);
      li.remove(); if (!list.children.length) (list.id === 'hcLines' ? addLine : addDur)(); renumber(); draw();
      var next = list.children[Math.min(at, list.children.length - 1)]; next.querySelector('.hc-x').focus();
    }
  });
  $('hcRnd').addEventListener('change', function () { draw(); ev('hc_round', { step: this.value }); });
  $('hc12').addEventListener('click', function () { setClock(false, true); drawAll(); fromNow(); save(); });
  $('hc24').addEventListener('click', function () { setClock(true, true); drawAll(); fromNow(); save(); ev('hc_clock', { clock: 24 }); });
  $('hcAdd').addEventListener('click', function () { var li = addLine(); draw(); if (li) all('.hc-time input', li)[0].focus(); });
  $('hcDup').addEventListener('click', function () {
    var l = lines(), filled = l.filter(function (x) { var p = parts(x); return p.s || p.e; }); if (!filled.length) return;
    var p = parts(filled[filled.length - 1]), v = [val(p.li, 'n').value, p.s, p.sw.getAttribute('data-half'), p.e, p.ew.getAttribute('data-half'), p.b];
    var empty = l.filter(function (x) { var y = parts(x); return !y.s && !y.e && !y.name && !y.b; }).pop();
    if (empty && empty === l[l.length - 1]) empty.remove();
    addLine(v); draw();
  });
  $('hcClr').addEventListener('click', function () { setRows([]); $('hcP').value = ''; draw(); all('.hc-time input', lines()[0])[0].focus(); });
  $('hcAddD').addEventListener('click', function () { var li = addDur(); draw(); if (li) li.querySelector('input').focus(); });
  $('hcClrD').addEventListener('click', function () { setRows(null, []); draw(); durs()[0].querySelector('input').focus(); });
  $('hcDurs').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var li = e.target.closest('li').nextElementSibling || addDur(); if (li) li.querySelector('input').focus(); draw(); } });
  $('hcCp').addEventListener('click', function () { copy(text(), this, 'Copy the answer', 'answer'); });
  $('hcLink').addEventListener('click', function () { if (text()) copy(link(), this, 'Copy a link', 'link'); });
  all('.cx-c').forEach(function (b) {
    b.addEventListener('click', function () { var s = b.querySelector('span'); var done = function (ok) { s.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { s.textContent = 'Copy'; }, 1500); }; try { navigator.clipboard.writeText(b.getAttribute('data-c')).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } ev('hc_copy', { what: 'formula' }); });
  });
  $('hcDl').addEventListener('click', function () { ev('hc_download', { file: 'xlsx' }); });
  all('.hc-st button').forEach(function (b) {
    b.addEventListener('click', function () {
      var was = h24; h24 = false; var s = readTime(b.getAttribute('data-s'), 'a', 'start').t, e = readTime(b.getAttribute('data-e'), 'p', 'end').t; h24 = was;
      var w = all('#hca .hc-time'); put(w[0], s); put(w[1], e); $('hcB').value = b.getAttribute('data-b'); show('a'); draw(); T.scrollIntoView();
    });
  });
  /* ---- converter ---- */
  $('hcCm').addEventListener('input', function () {
    var s = this.value.trim(), v;
    if (!s) { $('hcCd').value = ''; msg('hcCe', ''); return; }
    try { v = /^\d{1,7}$/.test(s) ? +s : readDur(s); msg('hcCe', ''); $('hcCd').value = dec(v).replace(/,/g, ''); } catch (x) { if (typeof x !== 'string') throw x; $('hcCd').value = ''; msg('hcCe', 'Type minutes such as 45, or hours:minutes such as 7:45.'); }
    once('convert');
  });
  $('hcCd').addEventListener('input', function () {
    var s = this.value.trim();
    if (!s) { $('hcCm').value = ''; msg('hcCe', ''); return; }
    if (!/^(\d{1,6}(\.\d*)?|\.\d+)$/.test(s)) { $('hcCm').value = ''; msg('hcCe', 'Type decimal hours with a point, such as 7.75.'); return; }
    msg('hcCe', ''); $('hcCm').value = clk(Math.round(+s * 60)).replace(/,/g, ''); once('convert');
  });
  $('hcPr').addEventListener('click', function () { document.body.classList.add('hc-pc'); ev('hc_print', {}); window.print(); });
  window.addEventListener('afterprint', function () { document.body.classList.remove('hc-pc'); });
  /* ---- hours from now ---- */
  var NW = document.querySelector('#from-now .hc-time'), live = false, sign = 1;
  function amount() {
    var h = $('hcNh').value.trim().replace(/,/g, ''), m = $('hcNm').value.trim().replace(/,/g, '');
    if (h && !/^(\d{1,6}(\.\d*)?|\.\d+)$/.test(h)) throw 'Type the hours as a number, for example 8 or 1.5.';
    if (m && !/^\d{1,7}$/.test(m)) throw 'Type the minutes as a whole number, for example 30.';
    var v = Math.round((+h || 0) * 60) + (+m || 0); if (v > 6000000) throw 'That is more than 100,000 hours. Type a smaller number.';
    return v * sign;
  }
  function dayWord(d) { return d === 0 ? 'the same day' : d === 1 ? 'the next day' : d === -1 ? 'the day before' : d > 0 ? group(d) + ' days later' : group(-d) + ' days earlier'; }
  function fromNow() {
    var t, v;
    try { t = timeOf(NW, 'start time'); v = amount(); } catch (x) { if (typeof x !== 'string') throw x; msg('hcNe', x); $('hcNo').hidden = true; return; }
    msg('hcNe', ''); $('hcNo').hidden = false;
    if (live) {
      /* from the clock of this device: real time passes, so a clock change for daylight saving is counted */
      var now = new Date(); now.setSeconds(0, 0); var end = new Date(now.getTime() + v * 60000);
      var days = Math.round((Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
      $('hcNt').textContent = clock(end.getHours() * 60 + end.getMinutes());
      $('hcNd').textContent = (days === 0 ? 'today' : days === 1 ? 'tomorrow' : days === -1 ? 'yesterday' : dayWord(days)) + ', ' + end.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    } else {
      var sum = t + v, d = Math.floor(sum / 1440); $('hcNt').textContent = clock(((sum % 1440) + 1440) % 1440); $('hcNd').textContent = dayWord(d);
    }
  }
  function useNow() { var n = new Date(); put(NW, n.getHours() * 60 + n.getMinutes()); live = true; fromNow(); }
  NW.addEventListener('input', function () { live = false; fromNow(); once('fromnow'); });
  NW.addEventListener('click', function (e) { var b = e.target.closest('button[data-h]'); if (b) { live = false; setHalf(NW, b.getAttribute('data-h')); fromNow(); } });
  ['hcNh', 'hcNm'].forEach(function (i) { $(i).addEventListener('input', function () { fromNow(); once('fromnow'); }); });
  function way(s) { sign = s; $('hcPlus').setAttribute('aria-pressed', s > 0); $('hcMinus').setAttribute('aria-pressed', s < 0); fromNow(); }
  $('hcPlus').addEventListener('click', function () { way(1); }); $('hcMinus').addEventListener('click', function () { way(-1); });
  $('hcNow').addEventListener('click', useNow);
  setInterval(function () { if (live && !document.hidden) { var n = new Date(); put(NW, n.getHours() * 60 + n.getMinutes()); fromNow(); } }, 30000);
  /* ---- start ---- */
  show('a');
  var came = fromHash(window.__hcHash || location.hash);
  if (!came) {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && d.v === 1 && Array.isArray(d.a) && Array.isArray(d.b) && Array.isArray(d.c)) {
        setClock(!!d.h24, false); $('hcRnd').value = /^(5|6|15)$/.test(d.r) ? d.r : '0'; setA(d.a); setRows(d.b, d.c); $('hcP').value = str(d.p, 15); show(/^[abc]$/.test(d.tab) ? d.tab : 'a');
      }
    } catch (e) {}
  }
  drawAll(); useNow(); loading = false;
  if (came) T.scrollIntoView();
  window.addEventListener('hashchange', function () { var x = location.hash; if (x.indexOf('t=') < 0) return; history.replaceState(null, '', location.pathname + location.search); if (fromHash(x)) { drawAll(); save(); T.scrollIntoView(); } });
})();
