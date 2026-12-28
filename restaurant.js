/* Restaurant profit margin in Singapore (28 Dec 2026): the bill of five kinds, the visitor's month against it, the chart, the table. HTML, figures: build_restaurant.py.
   Test hook: window.__rm (calc, state, set). GA4: rm_kind {kind}, rm_use, rm_year {year}, rm_copy {what}, rm_help {to}. Address with #cafes, #fast-food, #food-courts, #caterers, #restaurants opens that kind. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('compare'), J = $('rmData'); if (!B || !J) return;
  var D = JSON.parse(J.textContent), KEY = 'gt-rm', L = ['pe', 'go', 're', 'ot'], IX = { n: 0, mo: 1, pe: 2, go: 3, re: 4, ot: 5, be: 6, wr: 7, le: 8 }, NAME = { pe: 'people', go: 'food and drinks', re: 'rent', ot: 'everything else' }, EX = {}, kind = 0, touched = false, sent = {};
  var HASH = { cafes: 'cafes', 'fast-food': 'fastfood', 'food-courts': 'courts', caterers: 'caterers', restaurants: 'restaurants' };
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function num(v) { v = parseFloat(String(v).replace(/,/g, '').replace(/[^0-9.]/g, '')); return isFinite(v) ? v : 0; }
  function r2(v) { return Math.round((Math.abs(v) + 1e-9) * 100) / 100 * (v < 0 ? -1 : 1); }
  function two(v) { return Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function sg(v, plus) { return (v < -.004 ? '\u2212' : plus && v > .004 ? '+' : '') + two(v); }
  function I(v) { return Math.round(Math.abs(v)).toLocaleString('en-US'); }
  function W(v) { return Math.max(0, Math.min(100, v / D.top * 100)).toFixed(1) + '%'; }
  function V(v) { return Math.max(0, Math.min(1, v / D.top)).toFixed(4); }
  function row(y) { return D.kinds[kind].y[y || D.year]; }
  function avg(k) { return row()[IX[k]]; }
  function el(t, s) { var e = document.createElement(t); e.textContent = s; return e; }
  function fill(box, parts) { box.textContent = ''; parts.forEach(function (p) { box.appendChild(typeof p === 'string' ? document.createTextNode(p) : p); }); }
  function read() { var o = { s: num($('rm_s').value) }; L.forEach(function (k) { var t = $('rm_' + k).value.trim(); o[k] = t === '' ? null : num(t); }); return o; }
  /* the sums: every line per S$100 of sales, what is left before wear, the line that is most above the average */
  function calc(s) {
    var r = { of: {}, sum: 0, all: true, hot: null, gap: 0 }; if (!(s.s > 0)) return r;
    L.forEach(function (k) { if (s[k] === null) { r.all = false; return; } r.sum += s[k]; r.of[k] = r2(s[k] / s.s * 100); var g = r2(r.of[k] - avg(k)); if (g > .004 && g > r.gap) { r.gap = g; r.hot = k; } });
    r.left = r2((s.s - r.sum) / s.s * 100); return r;
  }
  function bill() {
    var v = row(), K = D.kinds[kind], b = $('rmBill'); $('rmN').textContent = I(v[0]) + ' ' + K.many + ' in Singapore, ' + D.year;
    ['pe', 'go', 're', 'ot', 'be', 'wr'].forEach(function (k) { var t = b.querySelector('tr[data-l="' + k + '"]'), i = t.querySelector('i'); t.lastChild.textContent = sg(v[IX[k]]); if (i) i.style.width = W(v[IX[k]]); });
    var t = $('rmTo'); t.className = 'rm-to ' + (v[8] < 0 ? 'neg' : 'pos'); t.lastChild.textContent = sg(v[8]); fill($('rmLn'), ['The average ' + K.one + ' sells ', el('b', 'S$' + I(v[1]) + ' a month'), '.']);
    Array.prototype.forEach.call($('rmK').children, function (c, i) { c.setAttribute('aria-pressed', i === kind ? 'true' : 'false'); });
  }
  function mine() {
    var s = read(), r = calc(s), K = D.kinds[kind], say = $('rmSay'), tip = $('rmTip'), be = avg('be');
    L.forEach(function (k) { var w = B.querySelector('.rm-row[data-l="' + k + '"]'), y = w.querySelector('.y'), a = w.querySelector('.a'); a.firstChild.style.setProperty('--v', V(avg(k))); a.lastChild.textContent = sg(avg(k)); y.firstChild.style.setProperty('--v', V(r.of[k] || 0)); y.lastChild.textContent = r.of[k] === undefined ? '?' : two(r.of[k]); w.classList.toggle('hot', r.hot === k); });
    if (!(s.s > 0)) { say.className = 'dc-say rm-say'; fill(say, [el('b', 'Type your sales'), el('span', 'of one month. Then the four lines below them.')]); tip.hidden = true; }
    else if (!r.all) { say.className = 'dc-say rm-say'; var miss = L.filter(function (k) { return s[k] === null; }); fill(say, [el('b', 'S$' + two(r.sum / s.s * 100) + ' so far'), el('span', 'of every S$100. Still missing: ' + miss.map(function (k) { return NAME[k]; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.')]); tip.hidden = true; }
    else {
      say.className = 'dc-say rm-say' + (r.left < 0 ? ' neg' : ''); fill(say, [el('b', r.left < 0 ? 'You are S$' + two(r.left) + ' short' : 'You keep S$' + two(r.left)), el('span', 'of every S$100. The average ' + K.one + ' keeps S$' + two(be) + '. Both before wear.')]);
      tip.hidden = false; tip.className = 'rm-tip' + (r.hot ? '' : ' ok');
      if (r.hot) fill(tip, ['Look at ', el('b', NAME[r.hot]), ' first. ' + (r.hot === 'pe' || r.hot === 'go' ? 'They take' : 'It takes') + ' S$' + two(r.gap) + ' more of every S$100 than the average. That is ', el('b', 'S$' + I(s[r.hot] - s.s * avg(r.hot) / 100) + ' a month'), '.']);
      else fill(tip, [el('b', 'No line of yours takes more than the average.'), ' Your next step is the price: see below.']);
    }
    $('rmLv').hidden = !(s.s > 0); $('rmA').textContent = '+S$' + I(s.s * .03); $('rmB').textContent = s.go ? '+S$' + I(s.go * .1) : '?'; $('rmC').textContent = s.pe ? '+S$' + I(s.pe * .05) : '?'; ['rmA', 'rmB', 'rmC'].forEach(function (i) { $(i).className = $(i).textContent.length > 9 ? 'long' : ''; });
    return r;
  }
  function draw() { bill(); mine(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ k: D.kinds[kind].k, v: ['s'].concat(L).map(function (k) { return $('rm_' + k).value; }) })); } catch (e) {} }
  function mark() { if (!touched) { touched = true; $('rmEx').hidden = true; $('rmCl').textContent = 'Clear'; track('rm_use'); } }
  function pick(k, quiet) { D.kinds.forEach(function (o, i) { if (o.k === k) kind = i; }); draw(); if (!quiet) { if (!sent[k]) { sent[k] = 1; track('rm_kind', { kind: k }); } if (touched) save(); } }
  $('rmK').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(b.getAttribute('data-k')); });
  ['s'].concat(L).forEach(function (k) {
    var f = $('rm_' + k); EX[k] = f.value;
    f.addEventListener('focus', function () { f.select(); }); f.addEventListener('input', function () { mark(); mine(); save(); });
    f.addEventListener('blur', function () { var t = f.value.trim(); if (t !== '') { var v = num(t), n = v.toLocaleString('en-US', { maximumFractionDigits: 2 }); if (n !== f.value) { f.value = n; if (touched) save(); } } });
  });
  $('rmCl').addEventListener('click', function () { mark(); ['s'].concat(L).forEach(function (k) { $('rm_' + k).value = ''; }); mine(); save(); $('rm_s').focus(); });
  /* copy */
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(b, t, what) { var back = b.textContent, done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); }; if (b.textContent === 'Copied') return; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } track('rm_copy', { what: what }); }
  function text() {
    var s = read(), r = calc(s), K = D.kinds[kind], o = []; if (!(s.s > 0) || !r.all) return 'https://tools.gantry.work/restaurant-profit-margin-singapore.html';
    o.push('Out of S$100 of sales: mine, and the average ' + K.one + ' in Singapore (' + D.year + ')'); L.forEach(function (k) { o.push(NAME[k].charAt(0).toUpperCase() + NAME[k].slice(1) + ': ' + two(r.of[k]) + ' / ' + sg(avg(k))); });
    o.push('Left before wear: ' + sg(r.left) + ' / ' + sg(avg('be'))); return o.join('\n') + '\nhttps://tools.gantry.work/restaurant-profit-margin-singapore.html';
  }
  $('rmCp').addEventListener('click', function () { put(this, text(), 'result'); });
  $('rmCit').addEventListener('click', function () { put(this, this.getAttribute('data-c'), 'citation'); }); $('rmBox').addEventListener('click', function () { put(this, this.getAttribute('data-c'), 'chart'); });
  $('rmLv').addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) track('rm_help', { to: a.getAttribute('href') }); });
  /* the chart: touch or hover a year */
  Array.prototype.forEach.call($('rmCh').querySelectorAll('svg'), function (v, n) {
    var X = D.x[n], P = D.py[n], G = v.querySelector('.h'), C = $('rmCc'), rest = C.textContent;
    function show(e) {
      var b = v.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * v.viewBox.baseVal.width, i = 0; X.forEach(function (q, j) { if (Math.abs(q - x) < Math.abs(X[i] - x)) i = j; });
      G.removeAttribute('hidden'); G.querySelector('path').setAttribute('transform', 'translate(' + X[i] + ' 0)'); var c = G.querySelectorAll('circle'); c[0].setAttribute('cx', X[i]); c[0].setAttribute('cy', P[0][i]); c[1].setAttribute('cx', X[i]); c[1].setAttribute('cy', P[1][i]);
      fill(C, [el('b', D.ty[i] + ': '), 'above S$10 million ', el('b', sg(D.big[i], true)), ', up to S$10 million ', el('b', sg(D.small[i], true)), '.']);
    }
    v.addEventListener('pointermove', show); v.addEventListener('pointerdown', show); v.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { G.setAttribute('hidden', ''); C.textContent = rest; } });
  });
  /* all years */
  var T = $('rmAll'), HD = Array.prototype.map.call(T.tHead.rows[0].cells, function (c) { return c.textContent.replace('Left before', 'Before'); });
  function year(y) { D.kinds.forEach(function (k, i) { var c = T.tBodies[0].rows[i].cells, v = k.y[y], a = [I(v[0]), sg(v[2]), sg(v[3]), sg(v[4]), sg(v[5]), sg(v[6]), sg(v[7]), sg(v[8])]; a.forEach(function (t, j) { c[j + 1].textContent = t; c[j + 1].setAttribute('data-h', HD[j + 1]); }); c[8].className = v[8] < 0 ? 'neg' : 'pos'; }); }
  year(D.year); $('rmY').addEventListener('change', function () { year(this.value); track('rm_year', { year: this.value }); });
  /* what was typed last time, the address, the first drawing */
  try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v && o.v.length === 5 && o.v.some(function (t) { return t; })) { ['s'].concat(L).forEach(function (k, i) { $('rm_' + k).value = String(o.v[i] || '').slice(0, 11); }); touched = true; $('rmEx').hidden = true; $('rmCl').textContent = 'Clear'; pick(o.k, true); } } catch (e) {}
  function byHash() { var h = HASH[location.hash.slice(1)]; if (h) { pick(h, true); B.scrollIntoView(); } }
  window.addEventListener('hashchange', byHash); byHash(); draw();
  window.__rm = { calc: calc, state: read, set: function (o) { Object.keys(o).forEach(function (k) { $('rm_' + k).value = o[k]; }); return mine(); }, pick: pick, text: text };
})();
