/* Profit margin by industry in Singapore (29 Dec 2026): find a trade, its bars, your shop next to them, the sortable table. HTML and figures: build_margins.py.
   Test hook: window.__mg (find, show, state, text). GA4: mg_trade {trade}, mg_use, mg_sort {by}, mg_copy {what}. Address with #furniture-shops opens that trade. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, J = $('mgData'); if (!J || !$('compare')) return;
  var D = JSON.parse(J.textContent), G = {}, T = {}, cur = 'retail-trade', used = false;
  D.g.forEach(function (g) { G[g.s] = g; });
  D.d.forEach(function (a) { T[a[0]] = { s: a[0], n: a[1], code: a[2], f: a[3], k: a[4], p: a[5] }; });
  var SIZE = { 1: ['All firms'], 2: ['Smaller firms', 'Bigger firms'], 3: ['Small firms', 'Middle firms', 'Big firms'], 4: ['Small firms', 'Middle firms', 'Larger firms', 'Biggest firms'] };
  var TL = { re: 'Rent of premises', fr: 'Freight and transport', wr: 'Wear of equipment' };
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function el(t, s, c) { var e = document.createElement(t); if (s !== undefined && s !== null) e.textContent = s; if (c) e.className = c; return e; }
  function I(v) { return Math.round(v).toLocaleString('en-US'); }
  function two(v) { return Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money(v) { return 'S$' + two(v); }
  function keep(k) { if (k < -999) return 'more than S$999 short'; return k < -.004 ? money(k) + ' short' : 'keep ' + money(k); }
  function nf(n, w) { return I(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function name(s) { return G[s] ? G[s].n : T[s].n; }

  /* ---- search ---- */
  function norm(t) { return String(t).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  var STOP = { and: 1, or: 1, the: 1, a: 1, of: 1, for: 1, my: 1, in: 1, singapore: 1, profit: 1, margin: 1, business: 1, company: 1 };
  function toks(q) { var a = norm(q).split(' ').filter(Boolean), b = a.filter(function (t) { return !STOP[t]; }); return b.length ? b : a; }
  function forms(t) { var f = [t]; if (t.length > 4 && /ies$/.test(t)) f.push(t.slice(0, -3) + 'y'); if (t.length > 3 && /s$/.test(t)) f.push(t.slice(0, -1)); return f; }
  /* 2: a whole word, 1: the start of a word, 0: no */
  function hit(words, t) { var best = 0; forms(t).forEach(function (f) { words.forEach(function (w) { if (w === f) best = 2; else if (best < 1 && f.length > 1 && w.indexOf(f) === 0) best = 1; }); }); return best; }
  function score(words, tk) { var sum = 0; for (var i = 0; i < tk.length; i++) { var h = hit(words, tk[i]); if (!h) return 0; sum += h; } return sum; }
  function find(q) {
    var tk = toks(q), found = {}; if (!tk.length) return [];
    function add(s, p) { if (found[s] === undefined || p > found[s]) found[s] = p; }
    var digits = /^\d{2,5}$/.test(norm(q)) ? norm(q) : '';
    if (digits) {
      D.g.map(function (g) { return [g.s, g.code, 2]; }).concat(D.d.map(function (a) { return [a[0], a[2], 1]; })).forEach(function (r) {
        String(r[1]).split(' ')[0].split(/[\/\-]/).forEach(function (c, i, all) { if (i && c.length < all[0].length) c = all[0].slice(0, all[0].length - c.length) + c; if (c && (c.indexOf(digits) === 0 || digits.indexOf(c) === 0)) add(r[0], c.length * 10 + r[2]); });
      });
    } else {
      D.syn.forEach(function (e, n) { var sc = score(e[0].split(' '), tk); if (sc) e[1].forEach(function (s, i) { add(s, 1000 * (sc / tk.length) + 500 - i * 10 - n * .01); }); });
      D.g.forEach(function (g) { var a = score(norm(g.n).split(' '), tk), b = score(norm(g.o).split(' '), tk); if (a) add(g.s, 1000 * (a / tk.length) + 300); else if (b) add(g.s, 1000 * (b / tk.length) + 100); });
      D.d.forEach(function (d) { var sc = score(norm(d[1]).split(' '), tk); if (sc) add(d[0], 1000 * (sc / tk.length) + 50); });
    }
    return Object.keys(found).sort(function (a, b) { return found[b] - found[a]; }).slice(0, 8);
  }

  /* ---- the answer ---- */
  function scale(v) { var lo = Math.max(-100, Math.min.apply(null, [0].concat(v))), hi = Math.min(100, Math.max.apply(null, [0].concat(v))); return [lo, Math.max(hi - lo, 15)]; }
  function bar(label, sub, k, sc, cls) {
    var li = el('li', null, (k < -.004 ? 'neg ' : 'pos ') + (cls || '')), p = el('p'), s = el('span'), tr = el('span', null, 'mg-tr'), i = el('i'), u = el('u');
    s.appendChild(el('b', label)); s.appendChild(el('small', sub)); p.appendChild(s); p.appendChild(el('strong', keep(k), keep(k).length > 16 ? 'long' : ''));
    var z = -sc[0] / sc[1] * 100, v = Math.max(sc[0], Math.min(k, sc[0] + sc[1])), w = Math.abs(v) / sc[1] * 100;
    i.style.left = (k < 0 ? z - w : z).toFixed(2) + '%'; i.style.width = w.toFixed(2) + '%'; u.style.left = z.toFixed(2) + '%'; tr.setAttribute('aria-hidden', 'true'); tr.appendChild(i); tr.appendChild(u); li.appendChild(p); li.appendChild(tr); return li;
  }
  function sub(c) { return (c[0] === 'all firms' ? '' : 'sales ' + c[0] + ' a year, ') + nf(c[1], 'firm'); }
  function num(v) { var t = String(v).replace(/[,\s$]|S\$/g, ''); if (t === '' || !/^\d*\.?\d*$/.test(t) || t === '.') return null; var n = parseFloat(t); return isFinite(n) ? n : null; }
  function mine() {
    var s = num($('mgS').value), c = num($('mgC').value), o = { s: s, c: c, k: null };
    if (s !== null && c !== null && s > 0) o.k = Math.round((s - c) / s * 10000) / 100;
    return o;
  }
  function figures() { return G[cur] ? G[cur].c.map(function (c) { return c[2]; }) : [T[cur].k].concat(G[T[cur].p] ? G[T[cur].p].c.map(function (c) { return c[2]; }) : []); }
  function draw() {
    var g = G[cur], d = T[cur], me = mine(), sc = scale(figures().concat(me.k === null ? [] : [me.k])), bars = $('mgBars'), wide = $('mgWide'), note = $('mgNote');
    $('mgName').textContent = name(cur); bars.textContent = ''; wide.textContent = ''; wide.hidden = !(d && G[d.p]);
    if (g) {
      $('mgOff').textContent = 'Official group: ' + g.o + (g.code ? ' (SSIC ' + g.code + ')' : '') + '. ' + nf(g.f, 'firm') + ', ' + D.year + '.';
      g.c.forEach(function (c, i) { bars.appendChild(bar(SIZE[g.c.length][i], sub(c), c[2], sc)); });
      note.textContent = g.note; note.hidden = !g.note;
    } else {
      $('mgOff').textContent = 'Official trade, SSIC ' + d.code + '. ' + nf(d.f, 'place') + ', ' + D.year + '.';
      bars.appendChild(bar('All places of this trade', 'small and big together, ' + nf(d.f, 'place'), d.k, sc));
      note.textContent = 'This trade is counted by place and is not split by size.'; note.hidden = false;
      var p = G[d.p];          /* health and other trades inside the very wide sectors get no group: it would compare unlike things */
      if (p) { var ul = el('ul', null, 'mg-bars'); wide.appendChild(el('h3', 'The wider group, split by size: ' + p.n)); p.c.forEach(function (c, i) { ul.appendChild(bar(SIZE[p.c.length][i], sub(c), c[2], sc)); }); wide.appendChild(ul); }
    }
    if (me.k !== null) bars.appendChild(bar('Your shop', 'your month', me.k, sc, 'me'));
    costs(g || G[d.p], !g); say(me);
  }
  function costs(g, wider) {
    var box = $('mgCost'); box.textContent = '';
    if (!g) { box.appendChild(el('p', 'The official tables give no cost lines for this trade.', 'mg-nc')); return; }
    if (!g.cc) { box.appendChild(el('p', 'The official tables give no cost lines for ' + (wider ? 'the wider group.' : 'this trade.'), 'mg-nc')); return; }
    var names = ['Goods and materials', 'Pay, with CPF'].concat(g.third ? [TL[g.third]] : [], ['Everything else']), ix = [0, 1].concat(g.third ? [2] : [], [3]);
    var hd = g.cc.map(function (c) { return c[0]; }), cl = g.cc.map(function (c) { return c[1]; });
    var t = el('table', null, 'mg-ct'), th = el('thead'), tr = el('tr'), tb = el('tbody'); t.appendChild(el('caption', 'Where the S$100 goes' + (wider ? ', wider group' : '')));
    tr.appendChild(el('td')); hd.forEach(function (h) { var c = el('th', h); c.scope = 'col'; tr.appendChild(c); }); th.appendChild(tr); t.appendChild(th);
    var top = cl.map(function (c) { return ix.slice(0, -1).reduce(function (a, j) { return c[j] > c[a] ? j : a; }, 0); });
    ix.forEach(function (j, n) { var r = el('tr'), h = el('th', names[n]); h.scope = 'row'; r.appendChild(h); cl.forEach(function (c, m) { r.appendChild(el('td', c[j].toFixed(1), j === top[m] ? 'top' : '')); }); tb.appendChild(r); });
    t.appendChild(tb); box.appendChild(t);
    if (hd.length === 1 && g.c.length > 1) box.appendChild(el('p', 'The official tables give these cost lines for all firms of the trade together, not by size.', 'mg-nc'));
  }
  function say(me) {
    var p = $('mgSay'); p.textContent = '';
    if (me.s === null && me.c === null) { p.textContent = 'Type both and your shop joins the bars.'; return; }
    if (me.s === null || !(me.s > 0)) { p.textContent = 'Type the sales of one month, more than zero.'; return; }
    if (me.c === null) { p.textContent = 'Now type the costs of the same month.'; return; }
    var diff = me.s - me.c, short = diff < 0, base = G[cur] ? G[cur].c[0][2] : T[cur].k, gap = Math.round((me.k - base) * 100) / 100;
    var who = G[cur] ? (G[cur].c.length > 1 ? (G[cur].c.length === 2 ? 'the smaller firms' : 'the small firms') : 'all firms') + ' of this trade together' : 'all places of this trade together';
    p.appendChild(el('b', me.k < -999 ? 'Your shop is more than S$999 short' : short ? 'Your shop is ' + money(me.k) + ' short' : 'Your shop keeps ' + money(me.k)));
    p.appendChild(document.createTextNode(' on every S$100. That is ' + (short ? 'S$' + I(-diff) + ' short' : 'S$' + I(diff) + ' kept') + ' this month. ' + (Math.abs(gap) < .005 ? 'The same as ' : me.k < -999 ? 'Far below ' : money(gap) + (gap > 0 ? ' more than ' : ' less than ')) + who + '.'));
  }
  function show(s, how) {
    if (!G[s] && !T[s]) return false;
    cur = s; draw();
    if (how !== 'load' && how !== 'hash') { try { history.replaceState(null, '', '#' + s); } catch (e) {} track('mg_trade', { trade: s }); }
    return true;
  }

  /* ---- the list under the search box ---- */
  var Q = $('mgQ'), L = $('mgList'), res = [], at = 0;
  function close() { L.hidden = true; Q.setAttribute('aria-expanded', 'false'); Q.removeAttribute('aria-activedescendant'); }
  function mark() { Array.prototype.forEach.call(L.children, function (li, i) { li.setAttribute('aria-selected', i === at && res.length ? 'true' : 'false'); }); if (res.length) { Q.setAttribute('aria-activedescendant', 'mgO' + at); var c = L.children[at]; if (c.offsetTop < L.scrollTop || c.offsetTop + c.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = c.offsetTop - 6; } }
  function list() {
    res = find(Q.value); at = 0; L.textContent = '';
    if (!toks(Q.value).length) { close(); return; }
    res.forEach(function (s, i) {
      var li = el('li', name(s)); li.id = 'mgO' + i; li.setAttribute('role', 'option'); li.setAttribute('data-s', s);
      li.appendChild(el('small', G[s] ? (G[s].c.length > 1 ? 'split by size of firm' : 'one figure for all firms') : 'detailed trade, SSIC ' + T[s].code)); L.appendChild(li);
    });
    if (!res.length) L.appendChild(el('li', 'No trade found. Try one simple word, or your SSIC code.'));
    L.hidden = false; L.scrollTop = 0; Q.setAttribute('aria-expanded', 'true'); mark();
  }
  function choose(s) { close(); Q.value = ''; Q.blur(); show(s); }
  Q.addEventListener('input', list);
  Q.addEventListener('focus', function () { if (Q.value) list(); });
  Q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); Q.value = ''; return; }
    if (L.hidden || !res.length) return;
    if (e.key === 'ArrowDown') { at = (at + 1) % res.length; mark(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { at = (at + res.length - 1) % res.length; mark(); e.preventDefault(); }
    else if (e.key === 'Enter') { choose(res[at]); e.preventDefault(); }
  });
  L.addEventListener('mousedown', function (e) { e.preventDefault(); });
  L.addEventListener('click', function (e) { var li = e.target.closest('li[data-s]'); if (li) choose(li.getAttribute('data-s')); });
  Q.addEventListener('blur', close);

  /* ---- your shop, copy ---- */
  ['mgS', 'mgC'].forEach(function (id) {
    var f = $(id);
    f.addEventListener('input', function () { if (!used) { used = true; track('mg_use'); } draw(); });
    f.addEventListener('change', function () { var v = num(f.value); if (v !== null) { var n = v.toLocaleString('en-US', { maximumFractionDigits: 2 }); if (n !== f.value) f.value = n; } });
  });
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(b, t, what) {
    if (b.textContent === 'Copied') return; var back = b.textContent, done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } track('mg_copy', { what: what });
  }
  function link() { return D.url + '#' + cur; }
  function text() {
    var me = mine(), o = [name(cur) + ', Singapore ' + D.year + ', out of every S$100 sold:'];
    if (G[cur]) G[cur].c.forEach(function (c) { o.push((c[0] === 'all firms' ? 'All firms' : 'Firms with sales ' + c[0]) + ': ' + keep(c[2])); });
    else o.push('All places of this trade: ' + keep(T[cur].k));
    if (me.k !== null) o.push('My shop: ' + keep(me.k));
    return o.join('\n') + '\n' + link();
  }
  $('mgCp').addEventListener('click', function () { put(this, text(), 'result'); });
  $('mgLk').addEventListener('click', function () { put(this, link(), 'link'); });
  $('mgCit').addEventListener('click', function () { put(this, this.getAttribute('data-c'), 'citation'); });

  /* ---- the table ---- */
  var TB = $('mgT').tBodies[0], SEL = $('mgSort'), HB = $('mgT').tHead.querySelectorAll('button');
  function val(tr, k) { var v = tr.getAttribute('data-' + k); return v === '' ? -Infinity : parseFloat(v); }
  function sort(k) {
    var rows = Array.prototype.slice.call(TB.rows);
    rows.sort(function (a, b) {
      var d = k === 'n' ? a.getAttribute('data-n').localeCompare(b.getAttribute('data-n')) : k === 'o' ? 0 : val(b, k) - val(a, k);
      return d || val(a, 'o') - val(b, 'o');
    });
    rows.forEach(function (r) { TB.appendChild(r); }); SEL.value = k;
    Array.prototype.forEach.call(HB, function (b) { if (b.getAttribute('data-s') === k) b.parentNode.setAttribute('aria-sort', k === 'n' ? 'ascending' : 'descending'); else b.parentNode.removeAttribute('aria-sort'); });
  }
  Array.prototype.forEach.call(HB, function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-s'); if (b.parentNode.hasAttribute('aria-sort')) k = 'o'; sort(k); track('mg_sort', { by: k }); }); });
  SEL.addEventListener('change', function () { sort(SEL.value); track('mg_sort', { by: SEL.value }); });

  /* ---- the address ---- */
  function byHash() { var h = location.hash.slice(1); if (h && show(h, 'hash')) $('compare').scrollIntoView(); }
  window.addEventListener('hashchange', byHash);
  draw(); byHash();
  /* a link to the trade already in the address still has to bring you up */
  document.addEventListener('click', function (e) { var a = e.target.closest('#table a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); byHash(); } });
  window.__mg = { find: find, show: show, text: text, state: function () { var m = mine(); return { trade: cur, s: m.s, c: m.c, k: m.k }; } };
})();
