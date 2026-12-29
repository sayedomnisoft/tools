/* Inventory turnover ratio (29 Dec 2026). HTML: build_turnover.py. Test hook: window.__it. GA4: itr_use {part}, itr_copy {what}.
   Link: numbers of the calculator only, after # (c cost, r sales, g margin, a start, b end, p period, n own days, t target, u days|turns, s=1 sales mode). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('calculator'); if (!B || !$('itC')) return;
  var period = 'y', unit = 'days', used = {};
  var NAMES = { y: 'in 12 months', q: 'in the quarter', m: 'in the month' }, WORDS = { y: '12 months', q: 'one quarter', m: 'one month' };
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function use(part) { if (!used[part]) { used[part] = 1; track('itr_use', { part: part }); } }
  /* null = empty or not a number */
  function num(v) { v = String(v).replace(/[,\s$%]/g, ''); if (v === '' || !/^(\d+\.?\d*|\.\d+)$/.test(v)) return null; return parseFloat(v); }
  function round(v, d) { var f = Math.pow(10, d); return Math.round((v + Math.abs(v) * 1e-12) * f) / f; }
  function usd(v) { var a = Math.abs(v), w = a >= 1000 || Math.abs(a - Math.round(a)) < 0.005; return (v < -0.004 ? '-$' : '$') + a.toLocaleString('en-US', { minimumFractionDigits: w ? 0 : 2, maximumFractionDigits: w ? 0 : 2 }); }
  function turnsTxt(v) { if (v > 1e6) return 'over 1,000,000'; if (v > 0 && v < 0.01) return 'under 0.01'; return v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: v >= 100 ? 1 : 2 }); }
  function daysTxt(v) { if (v > 1e6) return 'over 1,000,000'; if (v > 0 && v < 0.1) return 'under 0.1'; return round(v, v < 10 ? 1 : 0).toLocaleString('en-US'); }
  function plural(t) { return t === '1' ? ' day' : ' days'; }
  /* the sums. days = days in the period, cogs/start/end at cost */
  function calc(cogs, a, b, days, target, tu) {
    var r = { avg: null, turns: null, perTurns: null, days: null, perDay: null, tStock: null, free: null, tDays: null };
    if (a === null || b === null || cogs === null || !days) return r;
    r.avg = (a + b) / 2; r.perDay = cogs / days;
    if (r.avg > 0) { r.perTurns = cogs / r.avg; r.turns = cogs * 365 / days / r.avg; if (cogs > 0) r.days = r.avg * days / cogs; }
    if (target !== null && target > 0 && cogs > 0) { r.tDays = tu === 'turns' ? 365 / target : target; r.tStock = r.perDay * r.tDays; r.free = r.avg - r.tStock; }
    return r;
  }
  function state() {
    var sales = $('itS').checked, days = period === 'y' ? 365 : period === 'q' ? 365 / 4 : period === 'm' ? 365 / 12 : num($('itN').value), r = num($('itR').value), g = num($('itM').value);
    var cogs = sales ? (r === null || g === null || g >= 100 ? null : r * (100 - g) / 100) : num($('itC').value);
    return { sales: sales, days: days || null, revenue: r, margin: g, cogs: cogs, a: num($('itA').value), b: num($('itB').value), target: num($('itT').value), unit: unit, period: period };
  }
  function set(el, parts) { el.textContent = ''; parts.forEach(function (p) { if (typeof p === 'string') el.appendChild(document.createTextNode(p)); else { var b = document.createElement('b'); b.textContent = p[0]; el.appendChild(b); } }); }
  function size(el) { var n = el.textContent.length; el.className = n > 10 ? 'xl' : n > 5 ? 'long' : ''; }
  var last = {};
  function draw() {
    var s = state(), r = calc(s.cogs, s.a, s.b, s.days, s.target, s.unit), T = $('itTurns'), D = $('itDays'), say = $('itSay'), why = '';
    $('itDw').hidden = period !== 'd'; $('itCw').hidden = s.sales; $('itSw').hidden = !s.sales;
    var pw = period === 'd' ? (s.days ? s.days.toLocaleString('en-US') + plural(String(s.days)) : 'your own days') : WORDS[period];
    Array.prototype.forEach.call(document.querySelectorAll('.it-per'), function (e) { e.textContent = period === 'd' ? 'in ' + pw : NAMES[period]; }); $('itPw').textContent = pw;
    if (s.sales) {
      var w = $('itW');
      if (s.margin !== null && s.margin >= 100) w.textContent = 'A gross margin of 100% or more means the goods cost nothing. Type a number below 100.';
      else if (s.cogs !== null) set(w, ['Cost of goods sold works out at ', [usd(s.cogs)], '. Never put sales in place of it: stock is at cost, so sales would make the ratio look too high.']);
      else w.textContent = 'Type your sales and your gross margin. Never use sales in place of cost: the ratio would look too high.';
    }
    if (!s.days) why = 'Type the number of days in your period.';
    else if (s.cogs === null) why = s.sales ? 'Type your sales and a gross margin below 100.' : 'Type your cost of goods sold.';
    else if (s.a === null || s.b === null) why = 'Type your stock at the start and at the end. Type 0 if there was none.';
    else if (r.avg === 0) why = 'Your average stock is 0, so there is no ratio. Type what the stock cost you.';
    T.textContent = r.turns === null ? '?' : turnsTxt(r.turns); D.textContent = r.days === null ? (r.turns === 0 ? 'no end' : '?') : daysTxt(r.days); size(T); size(D);
    if (why) say.textContent = why;
    else if (s.cogs === 0) say.textContent = 'Nothing was sold in this period, so the stock does not turn at all.';
    else if (r.days < 1) say.textContent = 'Your stock is sold and replaced more than once a day. Check the numbers.';
    else set(say, ['Your stock is sold and replaced about every ', [daysTxt(r.days) + plural(daysTxt(r.days))], '.']);
    $('itAvg').textContent = r.avg === null ? '?' : usd(r.avg); $('itAvgS').textContent = r.avg === null ? '' : '(' + usd(s.a) + ' + ' + usd(s.b) + ') / 2';
    var scaled = s.days && Math.abs(s.days - 365) > 1e-9;
    $('itTurnS').textContent = r.turns === null ? '' : usd(s.cogs) + ' / ' + usd(r.avg) + ' = ' + turnsTxt(r.perTurns) + (scaled ? ' in the period' : '');
    $('itDayS').textContent = r.days === null ? '' : usd(r.avg) + ' / ' + usd(s.cogs) + ' x ' + round(s.days, 2) + ' = ' + daysTxt(r.days) + plural(daysTxt(r.days));
    var sc = $('itScale'); sc.hidden = !(scaled && r.turns !== null);
    if (!sc.hidden) { var f = period === 'q' ? '4' : period === 'm' ? '12' : '365 / ' + round(s.days, 2); sc.textContent = 'The big figure is per year: ' + turnsTxt(r.perTurns) + ' turns in ' + pw + ' x ' + f + ' = ' + turnsTxt(r.turns) + '. It assumes the rest of the year runs at the same pace.'; }
    var F = $('itFree'), H = $('itHow'), tl = s.target === null ? '' : s.target.toLocaleString('en-US') + (unit === 'days' ? plural(String(s.target)) : ' turns a year'); F.className = 'it-free';
    if (why) { F.textContent = 'Fill in the numbers above first.'; H.textContent = ''; }
    else if (!(s.cogs > 0)) { F.textContent = 'With nothing sold, no target can be worked out.'; H.textContent = ''; }
    else if (!(s.target > 0)) { F.textContent = 'Type a target above 0.'; H.textContent = ''; }
    else {
      var diff = r.free;
      if (Math.abs(diff) < 0.5) set(F, ['You are at ', [tl], ' already.']);
      else if (diff > 0) set(F, ['Reaching ' + tl + ' frees about ', [usd(Math.round(diff))], '.']);
      else { F.className = 'it-free more'; set(F, [tl.charAt(0).toUpperCase() + tl.slice(1) + ' is slower than today: it puts about ', [usd(Math.round(-diff))], ' more money into stock.']); }
      H.textContent = (unit === 'turns' ? '365 / ' + s.target + ' = ' + round(r.tDays, 1) + ' days. ' : '') + 'Cost per day ' + usd(r.perDay) + ' x ' + round(r.tDays, 1) + ' days = ' + usd(r.tStock) + ' of stock. Today ' + usd(r.avg) + ', minus ' + usd(r.tStock) + ' = ' + usd(diff) + '.';
    }
    last = { s: s, r: r, why: why }; products(); return r;
  }
  /* by product */
  function rows() { return Array.prototype.map.call($('itRows').children, function (e, i) { return { name: e.querySelector('.it-n').value.trim() || 'Line ' + (i + 1), sold: num(e.querySelector('.it-s').value), stock: num(e.querySelector('.it-k').value) }; }); }
  function sortRows(list, days) {
    return list.filter(function (p) { return p.sold !== null || p.stock !== null; }).map(function (p) {
      var sold = p.sold || 0, stock = p.stock || 0, o = { name: p.name, stock: stock, sold: sold, turns: null, days: null };
      if (stock > 0) { o.turns = sold * 365 / days / stock; o.days = sold > 0 ? stock * days / sold : Infinity; } else if (sold > 0) o.days = 0;
      return o;
    }).filter(function (o) { return o.days !== null; }).sort(function (a, b) { return a.days === b.days ? b.stock - a.stock : a.days > b.days ? -1 : 1; });
  }
  function products() {
    var days = state().days, L = num($('itL').value), out = $('itOut'), P = $('itSlow'); out.textContent = '';
    if (!days) { P.textContent = 'Type the number of days in your period.'; return; }
    var list = sortRows(rows(), days), slow = 0, n = 0, all = 0;
    list.forEach(function (p) {
      var isSlow = L !== null && p.stock > 0 && p.days > L, tr = document.createElement('tr'); all += p.stock; if (isSlow) { slow += p.stock; n++; tr.className = 'slow'; }
      var th = document.createElement('th'); th.textContent = p.name; if (isSlow) { var m = document.createElement('em'); m.textContent = 'slow'; th.appendChild(m); } tr.appendChild(th);
      [p.turns === null ? '' : turnsTxt(p.turns), p.days === Infinity ? 'no sales' : p.stock ? daysTxt(p.days) : 'sold out', usd(p.stock)].forEach(function (t) { var td = document.createElement('td'); td.textContent = t; tr.appendChild(td); });
      out.appendChild(tr);
    });
    if (!list.length) P.textContent = 'Type cost sold and stock on at least one line.';
    else if (L === null) P.textContent = 'Type a number of days to mark slow items.';
    else set(P, [[usd(slow)], ' of ' + usd(all) + ' sits in ' + n + (n === 1 ? ' item' : ' items') + ' above ' + L.toLocaleString('en-US') + ' days.']);
  }
  /* link and copy */
  var KEYS = { c: 'itC', r: 'itR', g: 'itM', a: 'itA', b: 'itB', n: 'itN', t: 'itT' };
  function link() {
    var s = state(), q = []; Object.keys(KEYS).forEach(function (k) { if ((k === 'c' && s.sales) || ((k === 'r' || k === 'g') && !s.sales) || (k === 'n' && period !== 'd')) return; q.push(k + '=' + String(num($(KEYS[k]).value) === null ? '' : num($(KEYS[k]).value))); });
    q.push('p=' + period, 'u=' + unit); if (s.sales) q.push('s=1'); return 'https://tools.gantry.work/inventory-turnover-ratio.html#' + q.join('&');
  }
  function press(box, attr, v) { Array.prototype.forEach.call($(box).children, function (c) { c.setAttribute('aria-pressed', c.getAttribute(attr) === v ? 'true' : 'false'); }); }
  function load() {
    var h = location.hash.slice(1); if (h.indexOf('=') < 0) return false; var o = {}; h.split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) o[x.slice(0, i)] = x.slice(i + 1).slice(0, 14); });
    if (!('a' in o) && !('b' in o)) return false;
    Object.keys(KEYS).forEach(function (k) { if (k in o) { var v = num(o[k]); $(KEYS[k]).value = v === null ? '' : k === 'c' || k === 'r' || k === 'a' || k === 'b' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v); } });
    if (/^[yqmd]$/.test(o.p || '')) period = o.p; if (o.u === 'turns' || o.u === 'days') unit = o.u; $('itS').checked = o.s === '1'; press('itP', 'data-p', period); press('itU', 'data-u', unit); return true;
  }
  function text() {
    var s = last.s, r = last.r; if (last.why) return last.why;
    return 'Inventory turnover ratio: ' + (r.turns === null ? '?' : turnsTxt(r.turns)) + ' times per year. ' + $('itSay').textContent + ' Average stock ' + usd(r.avg) + ', cost of goods sold ' + usd(s.cogs) + ' ' + (period === 'd' ? 'in ' + s.days + ' days' : NAMES[period]) + '. ' + (r.free === null ? '' : $('itFree').textContent) + '\n' + link();
  }
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(el, t, back) { var done = function () { el.textContent = 'Copied'; setTimeout(function () { el.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  function changed() { use('calculator'); draw(); try { history.replaceState(null, '', '#' + link().split('#')[1]); } catch (e) {} }
  ['itC', 'itR', 'itM', 'itA', 'itB', 'itN', 'itT'].forEach(function (id) { $(id).addEventListener('input', changed); });
  $('itS').addEventListener('change', changed);
  $('itP').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; period = b.getAttribute('data-p'); press('itP', 'data-p', period); changed(); });
  $('itU').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var u = b.getAttribute('data-u'); if (u === unit) return; var v = num($('itT').value); unit = u; press('itU', 'data-u', u); if (v > 0) $('itT').value = String(round(365 / v, 1)); changed();
  });
  $('itRows').addEventListener('input', function () { use('products'); products(); }); $('itL').addEventListener('input', function () { use('products'); products(); });
  function addLine() {
    var box = $('itRows'), i = box.children.length; if (i >= 12) return; var e = box.children[0].cloneNode(true);
    Array.prototype.forEach.call(e.querySelectorAll('input'), function (f) { f.value = ''; f.setAttribute('value', ''); f.setAttribute('aria-label', f.getAttribute('aria-label').replace(/line \d+/, 'line ' + (i + 1))); });
    box.appendChild(e); if (i + 1 >= 12) $('itAdd').disabled = true; return e;
  }
  $('itAdd').addEventListener('click', function () { use('products'); var e = addLine(); if (e) e.querySelector('input').focus(); });
  $('itClr').addEventListener('click', function () { use('products'); Array.prototype.forEach.call($('itRows').querySelectorAll('input'), function (f) { f.value = ''; }); products(); });
  $('itCp').addEventListener('click', function () { put(this, text(), 'Copy the result'); track('itr_copy', { what: 'result' }); });
  $('itLk').addEventListener('click', function () { put(this, link(), 'Copy a link with these numbers'); track('itr_copy', { what: 'link' }); });
  $('itTx').addEventListener('click', function () { put(this, this.getAttribute('data-c'), 'Copy the three formulas'); track('itr_copy', { what: 'text' }); });
  Array.prototype.forEach.call(document.querySelectorAll('.cx-c'), function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('itr_copy', { what: 'formula' }); }); });
  window.addEventListener('hashchange', function () { if (load()) draw(); });
  load(); draw(); window.__it = { calc: calc, state: state, sortRows: sortRows, rows: rows, link: link, text: text, draw: draw };
})();
