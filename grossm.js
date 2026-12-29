/* Gross margin calculator. All sums run here, in the browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, T = $('calculator'); if (!T) return;
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var SG = Z === 'Asia/Singapore';
  var CUR = SG ? 'S$' : Z === 'Europe/London' ? '£' : /^Europe\/(Zurich|Warsaw|Prague|Budapest|Stockholm|Oslo|Copenhagen|Istanbul|Moscow|Kiev|Kyiv|Bucharest|Belgrade)$/.test(Z) ? '' : /^Europe\//.test(Z) ? '€' : /^Asia\/(Kolkata|Calcutta)$/.test(Z) ? '₹' : /^Asia\/(Kuala_Lumpur|Kuching)$/.test(Z) ? 'RM' : Z === 'Asia/Manila' ? '₱' : Z === 'Asia/Hong_Kong' ? 'HK$' : Z === 'Africa/Johannesburg' ? 'R' : /^Asia\/(Jakarta|Makassar|Jayapura|Pontianak)$/.test(Z) ? 'Rp' : '$';
  var PAGE = 'https://tools.gantry.work/gross-margin-calculator.html';
  var used = {};
  function ev(n, p) { try { window.gtag && gtag('event', n, p); } catch (e) {} }
  function once(m) { if (!used[m]) { used[m] = 1; ev('gm_use', { mode: m }); } }
  /* a number as typed: thousands commas and spaces allowed; anything else is not a number */
  function num(v) { var s = String(v).replace(/[,\s%]/g, ''); if (CUR) s = s.split(CUR).join(''); s = s.replace(/^[$£€]/, ''); return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? +s : null; }
  function val(id) { return num($(id).value); }
  function bad(id) { return $(id).value.trim() !== '' && val(id) === null; }
  function r2(v) { if (Math.abs(v) >= 1e12) return Math.round(v); var x = Math.round(Math.abs(v) * 100 + 1e-7) / 100; return v < 0 && x ? -x : x; }
  function nf(v) { var x = Math.abs(r2(v)), whole = Math.abs(x - Math.round(x)) < 1e-9; return x.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }); }
  function cash(v) { return (r2(v) < 0 ? '-' : '') + CUR + nf(v); }
  function pct(v) { var x = r2(v); return (x < 0 ? '-' : '') + Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%'; }
  function big(el, text, neg) { el.textContent = text; el.className = 'gm-big' + (text.length > 14 ? ' xl' : text.length > 7 ? ' long' : '') + (neg ? ' neg' : ''); }
  function put(id, t) { $(id).textContent = t; }

  /* ---- (a) gross margin ---- */
  var A = null;
  function cogsFold() {
    var ids = ['gmO', 'gmP', 'gmF', 'gmC2'], v = ids.map(val), any = ids.some(function (i) { return $(i).value.trim() !== ''; }), on = $('gmFold').open && any, c = $('gmC');
    c.readOnly = on;
    if (!on) { put('gmFs', 'Opening stock + purchases + freight in - closing stock.'); return true; }
    if (ids.some(bad)) { c.value = ''; put('gmFs', 'Type numbers only in the four stock boxes.'); return false; }
    var x = [v[0] || 0, v[1] || 0, v[2] || 0, v[3] || 0], t = x[0] + x[1] + x[2] - x[3];
    if (r2(t) < 0) { c.value = ''; put('gmFs', 'Closing stock is bigger than everything you had. Check the four numbers.'); return false; }
    c.value = nf(t); put('gmFs', nf(x[0]) + ' + ' + nf(x[1]) + ' + ' + nf(x[2]) + ' - ' + nf(x[3]) + ' = ' + nf(t));
    return true;
  }
  function drawA() {
    var foldOk = cogsFold(), s = val('gmS'), c = val('gmC'), err = '';
    if (bad('gmS') || bad('gmC')) err = 'Type numbers only, for example 10000 or 10,000.50.';
    else if (!foldOk) err = 'Check the stock numbers, then the cost appears.';
    else if (s === null || s === 0) err = 'Type your sales. A margin needs sales above 0.';
    else if (c === null) err = 'Type your cost of goods sold, or work it out from stock.';
    $('gmEa').hidden = !err; put('gmEa', err); $('gmOutA').hidden = !!err; $('gmWi').hidden = !!err;
    A = null; if (err) return;
    var g = s - c, m = g / s * 100; A = { s: s, c: c, g: g, m: m, k: c ? g / c * 100 : null };
    big($('gmM'), pct(m), r2(g) < 0);
    put('gmG', cash(g)); put('gmK', c ? pct(A.k) : 'no cost');
    var per = r2(m), say = per > 0 ? 'Of every ' + CUR + '100 you sell, ' + cash(per) + ' is left to pay rent, wages and you.' : per < 0 ? 'Of every ' + CUR + '100 you sell, you lose ' + cash(-per) + ' before you pay rent or wages. Your goods cost more than you sell them for.' : 'You sell at what the goods cost you. Nothing is left for rent, wages or you.';
    A.say = say; put('gmSay', say);
    [['gmW1', s * 1.05, c], ['gmW2', s, c * 1.05], ['gmW3', s, c * .95]].forEach(function (w) {
      var wg = w[1] - w[2], d = r2(r2(wg) - r2(g)), box = $(w[0]);
      box.querySelector('b').textContent = cash(wg);
      box.querySelector('[data-m]').textContent = 'margin ' + pct(wg / w[1] * 100);
      var i = box.querySelector('[data-d]'); i.textContent = d > 0 ? cash(d) + ' more than now' : d < 0 ? cash(-d) + ' less than now' : 'the same as now'; i.className = d > 0 ? 'up' : d < 0 ? 'down' : '';
    });
  }

  /* ---- (b) the price for a GP % ---- */
  var B = null;
  function drawB() {
    var c = val('gmIc'), g = val('gmGp'), t = $('gmTx').value.trim() === '' ? 0 : val('gmTx'), err = '';
    if (bad('gmIc') || bad('gmGp') || t === null) err = 'Type numbers only, for example 3.40 and 70.';
    else if (c === null || c === 0) err = 'Type what one costs you, above 0.';
    else if (g === null) err = 'Type the GP % you want.';
    else if (g >= 100) err = 'A GP of 100% or more is not possible: the item would have to cost you nothing. Type a number below 100.';
    $('gmEb').hidden = !err; put('gmEb', err); $('gmOutB').hidden = !!err;
    B = null; if (err) return;
    var before = c / (1 - g / 100), menu = before * (1 + t / 100);
    B = { c: c, g: g, t: t, before: before, menu: menu };
    big($('gmPm'), cash(menu));
    put('gmPml', t ? 'Price on the menu, with ' + pct(t) + ' tax in it' : 'Price on the menu');
    put('gmPb', cash(before)); put('gmPg', cash(before - c));
    B.say = 'One costs ' + cash(c) + '. For ' + pct(g) + ' GP, sell it at ' + cash(before) + (t ? ' before tax, ' + cash(menu) + ' with ' + pct(t) + ' tax' : '') + '.';
    put('gmSayB', B.say);
    [['gmR1', .95], ['gmR2', .99], ['gmR3', 0]].forEach(function (x) {
      var p = x[1] ? Math.ceil(menu - x[1] - 1e-9) + x[1] : Math.ceil(menu - 1e-9), net = p / (1 + t / 100), li = $(x[0]);
      li.querySelector('b').textContent = cash(p); li.querySelector('span').textContent = 'gives ' + pct((net - c) / net * 100) + ' GP';
    });
  }

  /* ---- (c) my products ---- */
  var MAX = 12, EXTRA = [['Coffee', '4.50', '0.90', '600'], ['Lunch set', '14.00', '8.40', '260'], ['Sandwich', '8.00', '3.60', '220'], ['Cake slice', '5.50', '1.40', '150'], ['Bottled water', '2.00', '0.40', '90']];
  var rows = $('gmRows'), C = null;
  function addRow(d) {
    var n = rows.children.length + 1; if (n > MAX) return;
    var el = document.createElement('div'); el.className = 'gm-row';
    el.innerHTML = [['n', 'Product', 'text', 40], ['p', 'Price', 'decimal', 13], ['c', 'Unit cost', 'decimal', 13], ['u', 'Units sold', 'decimal', 13]].map(function (f, i) {
      return '<div class="' + f[0] + '"><label for="gm' + f[0] + n + '">' + f[1] + '</label><input type="text" id="gm' + f[0] + n + '" data-k="' + f[0] + '" inputmode="' + f[2] + '" autocomplete="off" maxlength="' + f[3] + '" aria-label="' + f[1] + ', line ' + n + '"></div>';
    }).join('') + '<output class="g" data-l="GP %"></output><output class="m" data-l="Gross profit"></output>';
    rows.appendChild(el);
    if (d) [].forEach.call(el.querySelectorAll('input'), function (i, k) { i.value = d[k]; });
    $('gmAdd').hidden = rows.children.length >= MAX;
  }
  function drawC() {
    var list = [], part = 0;
    [].forEach.call(rows.children, function (el, i) {
      var q = el.querySelectorAll('input'), name = q[0].value.trim(), p = num(q[1].value), c = num(q[2].value), u = num(q[3].value), o = el.querySelectorAll('output');
      var gp = p !== null && c !== null && p > 0 ? (p - c) / p * 100 : null, money = p !== null && c !== null && u !== null ? (p - c) * u : null;
      o[0].textContent = gp === null ? '' : pct(gp); o[1].textContent = money === null ? '' : cash(money);
      o[0].className = 'g' + (gp !== null && r2(gp) < 0 ? ' neg' : ''); o[1].className = 'm' + (money !== null && r2(money) < 0 ? ' neg' : '');
      if (money !== null) list.push({ n: name || 'Line ' + (i + 1), p: p, c: c, u: u, gp: gp, money: money, i: i });
      else if (name || q[1].value.trim() || q[2].value.trim() || q[3].value.trim()) part++;
    });
    var total = list.reduce(function (s, x) { return s + x.money; }, 0), sales = list.reduce(function (s, x) { return s + x.p * x.u; }, 0);
    list.sort(function (a, b) { return b.money - a.money || a.i - b.i; });
    var ol = $('gmList'); ol.textContent = '';
    var top = list.length ? Math.max(list[0].money, 0) : 0;
    list.forEach(function (x) {
      x.share = r2(total) > 0 && x.money >= 0 ? x.money / total * 100 : null;
      var li = document.createElement('li'), add = function (t, s) { var e = document.createElement(t); e.textContent = s; li.appendChild(e); return e; };
      add('span', x.n); add('b', cash(x.money)); add('small', x.gp === null ? 'no price' : pct(x.gp) + ' GP'); add('small', x.share === null ? (x.money < 0 ? 'loses money' : '') : pct(x.share) + ' of all gross profit');
      var bar = add('i', ''), u = document.createElement('u'); u.style.width = (top > 0 && x.money > 0 ? x.money / top * 100 : 0) + '%'; bar.appendChild(u); ol.appendChild(li);
    });
    var rem = [];
    if (!list.length) rem.push('Fill in a price, a unit cost and the units sold on at least one line.');
    else {
      var first = list[0], overall = sales > 0 ? total / sales * 100 : null;
      if (r2(first.money) > 0) rem.push(first.n + ' brings the most money: ' + cash(first.money) + (first.share === null ? '.' : ', ' + pct(first.share) + ' of all gross profit.'));
      else rem.push('No line makes money. Check the prices and the costs.');
      if (list.length > 1 && overall !== null) {
        var low = list.filter(function (x) { return x !== first && x.gp !== null && x.gp > overall && x.share !== null && x.share < 100 / list.length; }).pop();
        if (low) rem.push(low.n + ' has a high margin (' + pct(low.gp) + ') but earns little: ' + cash(low.money) + ', ' + pct(low.share) + ' of the total.');
      }
      var lose = list.filter(function (x) { return r2(x.money) < 0; });
      if (lose.length) rem.push('Below cost: ' + lose.map(function (x) { return x.n; }).join(', ') + '.');
    }
    if (part) rem.push(part === 1 ? '1 line is not complete and is left out.' : part + ' lines are not complete and are left out.');
    put('gmRem', rem.join(' '));
    $('gmTot').hidden = !list.length;
    put('gmTot', 'All lines: sales ' + cash(sales) + ', gross profit ' + cash(total) + (sales > 0 ? ', GP ' + pct(total / sales * 100) : '') + '.');
    C = { list: list, rem: rem.join(' '), tot: $('gmTot').textContent };
  }

  /* ---- tabs, currency, link, copy ---- */
  var TABS = ['a', 'b', 'c'], tab = 'a';
  function show(t, focus) {
    tab = t; TABS.forEach(function (k) { var on = k === t, b = $('gmT' + k); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('gm' + k).hidden = !on; if (on && focus) b.focus(); });
    $('gmLink').hidden = t === 'c';
  }
  TABS.forEach(function (k, i) {
    var b = $('gmT' + k); b.addEventListener('click', function () { show(k); ev('gm_tab', { tab: k }); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? 2 : 0; if (d) { e.preventDefault(); show(TABS[(i + d) % 3], true); } });
  });
  function all() { drawA(); drawB(); drawC(); }
  $('gmCur').value = CUR;
  $('gmCur').addEventListener('input', function () { CUR = this.value.trim().slice(0, 4); all(); });
  ['gmS', 'gmC', 'gmO', 'gmP', 'gmF', 'gmC2'].forEach(function (i) { $(i).addEventListener('input', function () { drawA(); once('margin'); }); });
  $('gmFold').addEventListener('toggle', drawA);
  ['gmIc', 'gmGp', 'gmTx'].forEach(function (i) { $(i).addEventListener('input', function () { drawB(); once('price'); }); });
  rows.addEventListener('input', function () { drawC(); once('products'); });
  $('gmAdd').addEventListener('click', function () { addRow(); drawC(); var l = rows.lastElementChild.querySelector('input'); l.focus(); });
  $('gmClear').addEventListener('click', function () { rows.textContent = ''; for (var i = 0; i < 3; i++) addRow(); drawC(); rows.querySelector('input').focus(); });
  function link() {
    var q = [], add = function (k, id) { var v = val(id); if (v !== null) q.push(k + '=' + v); };
    if (tab === 'b') { q.push('m=b'); add('ic', 'gmIc'); add('gp', 'gmGp'); add('t', 'gmTx'); } else { add('s', 'gmS'); add('c', 'gmC'); }
    return PAGE + '#' + q.join('&');
  }
  function text() {
    if (tab === 'a') return A ? 'Sales ' + cash(A.s) + ', cost of goods sold ' + cash(A.c) + ': gross profit ' + cash(A.g) + ', gross margin ' + pct(A.m) + (A.k === null ? '' : ', markup ' + pct(A.k)) + '.\n' + link() : '';
    if (tab === 'b') return B ? B.say + '\n' + link() : '';
    return C && C.list.length ? C.list.map(function (x) { return x.n + ': ' + cash(x.money) + (x.gp === null ? '' : ', ' + pct(x.gp) + ' GP'); }).join('\n') + '\n' + C.tot + '\n' + PAGE : '';
  }
  function copy(t, btn, label, what) {
    if (!t) return;
    var done = function (ok) { btn.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(function () { btn.textContent = label; }, 1500); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    ev('gm_copy', { what: what });
  }
  $('gmCp').addEventListener('click', function () { copy(text(), this, 'Copy the result', 'result'); });
  $('gmLink').addEventListener('click', function () { if ((tab === 'a' && A) || (tab === 'b' && B)) copy(link(), this, 'Copy a link with these numbers', 'link'); });
  [].forEach.call(document.querySelectorAll('.cx-c'), function (b) {
    b.addEventListener('click', function () { var s = b.querySelector('span'); var done = function (ok) { s.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { s.textContent = 'Copy'; }, 1500); }; try { navigator.clipboard.writeText(b.getAttribute('data-c')).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } ev('gm_copy', { what: 'formula' }); });
  });
  var dl = $('gmDl'); if (dl) dl.addEventListener('click', function () { ev('gm_download', { file: 'xlsx' }); });
  /* numbers come in after the # and are taken out of the address at once (see the script in the head) */
  function read(h) {
    if (!h) return false;
    if (h === '#gp') { show('b'); return true; }
    if (h === '#products') { show('c'); return true; }
    if (h.indexOf('=') < 0) return false;
    var q = {}; h.slice(1).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) q[p.slice(0, i)] = p.slice(i + 1).slice(0, 20); });
    var set = function (k, id) { if (q[k] !== undefined && num(q[k]) !== null) $(id).value = q[k]; };
    if (q.m === 'b') { set('ic', 'gmIc'); set('gp', 'gmGp'); $('gmTx').value = ''; set('t', 'gmTx'); show('b'); }
    else { if (q.s === undefined && q.c === undefined) return false; $('gmFold').open = false; $('gmS').value = ''; $('gmC').value = ''; set('s', 'gmS'); set('c', 'gmC'); show('a'); }
    return true;
  }
  EXTRA.forEach(addRow);
  show('a'); var h = window.__gmHash || location.hash; var came = read(h); all();
  if (came) T.scrollIntoView();
  window.addEventListener('hashchange', function () { var x = location.hash; if (x.indexOf('=') > 0) history.replaceState(null, '', location.pathname + location.search); if (read(x)) { all(); T.scrollIntoView(); } });
})();
