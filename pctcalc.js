/* Percentage calculator (29 Dec 2026). All sums run here, in the browser, with whole numbers (BigInt fractions), so there is no 0.1 + 0.2 dust. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, C = $('calculator'); if (!C || typeof BigInt !== 'function') return;
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var CUR = Z === 'Asia/Singapore' ? 'S$' : Z === 'Europe/London' ? '£' : /^Europe\/(Zurich|Warsaw|Prague|Budapest|Stockholm|Oslo|Copenhagen|Istanbul|Moscow|Kiev|Kyiv|Bucharest|Belgrade)$/.test(Z) ? '' : /^Europe\//.test(Z) ? '€' : /^Asia\/(Kolkata|Calcutta)$/.test(Z) ? '₹' : /^Asia\/(Kuala_Lumpur|Kuching)$/.test(Z) ? 'RM' : Z === 'Asia/Manila' ? '₱' : Z === 'Asia/Hong_Kong' ? 'HK$' : Z === 'Africa/Johannesburg' ? 'R' : '$';
  var used = {};
  function ev(n, p) { try { window.gtag && gtag('event', n, p); } catch (e) {} }
  function once(m) { if (!used[m]) { used[m] = 1; ev('pt_use', { mode: m }); } }

  /* ---- fractions ---- */
  var N0 = BigInt(0), N1 = BigInt(1), N2 = BigInt(2), N10 = BigInt(10);
  function F(n, d) { if (d < N0) { n = -n; d = -d; } return { n: n, d: d }; }
  function I(x) { return F(BigInt(x), N1); }
  var H = I(100), ONE = I(1);
  function add(a, b) { return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return F(a.n * b.n, a.d * b.d); }
  function div(a, b) { return F(a.n * b.d, a.d * b.n); }
  function sign(a) { return a.n > N0 ? 1 : a.n < N0 ? -1 : 0; }
  function cmp(a, b) { return sign(sub(a, b)); }
  function scaled(q, dp) { var p = N1, i; for (i = 0; i < dp; i++) p *= N10; var a = (q.n < N0 ? -q.n : q.n) * p; return { v: (a * N2 + q.d) / (q.d * N2), p: p, exact: a % q.d === N0 }; }
  function round(q, dp) { var s = scaled(q, dp); return F(q.n < N0 ? -s.v : s.v, s.p); }
  function group(s) { return s.replace(/\B(?=(\d{3})+$)/g, ','); }
  function fmt(q, dp) {
    var s = scaled(q, dp), w = (s.v / s.p).toString(), f = (s.v % s.p).toString();
    while (f.length < dp) f = '0' + f;
    f = f.replace(/0+$/, '');
    return (q.n < N0 && s.v !== N0 ? '-' : '') + group(w) + (f ? '.' + f : '');
  }
  /* answer: up to 4 decimals; a tiny number that is not 0 never shows as 0 */
  function ans(q) { var s = scaled(q, 4); if (s.v === N0 && q.n !== N0) return q.n < N0 ? 'between -0.0001 and 0' : 'less than 0.0001'; return fmt(q, 4); }
  function about(q) { return (scaled(q, 4).exact ? '' : 'about ') + ans(q); }
  function full(q) { return fmt(q, 10); }
  function par(q) { return sign(q) < 0 ? '(' + full(q) + ')' : full(q); }

  /* ---- reading what people type ---- */
  function bad(s) { return 'I cannot read "' + s.slice(0, 20) + '" as a number. Type it like 1250.50, 1,250.50 or 1.250,50.'; }
  function parse(raw) {
    var s = String(raw).trim().replace(/[\u2212\u2013]/g, '-').replace(/[\u00a0\u202f]/g, ' ');
    if (CUR && !/[\d.,+\-%\s]/.test(CUR)) s = s.split(CUR).join('');
    s = s.replace(/(S\$|HK\$|RM|[$£€₹₱])/g, '').replace(/%\s*$/, '').trim();
    var sg = 1, m = /^([+-])\s*/.exec(s); if (m) { if (m[1] === '-') sg = -1; s = s.slice(m[0].length); }
    if (s.indexOf(' ') >= 0) { if (!/^\d{1,3}( \d{3})+([.,]\d+)?$/.test(s)) throw bad(raw); s = s.replace(/ /g, ''); }
    if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) throw bad(raw);
    var dots = s.split('.').length - 1, commas = s.split(',').length - 1, dec = '', grp = '';
    if (dots && commas) { dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ','; grp = dec === '.' ? ',' : '.'; if ((dec === '.' ? dots : commas) > 1) throw bad(raw); }
    else if (dots > 1) grp = '.';
    else if (commas > 1) grp = ',';
    else if (commas === 1) { if (/^[1-9]\d{0,2},\d{3}$/.test(s)) grp = ','; else dec = ','; }
    else if (dots === 1) dec = '.';
    var ip = s, fp = '';
    if (dec) { var i = s.lastIndexOf(dec); ip = s.slice(0, i); fp = s.slice(i + 1); }
    if (grp) { var g = grp === '.' ? '\\.' : ','; if (!new RegExp('^[1-9]\\d{0,2}(' + g + '\\d{3})+$').test(ip)) throw bad(raw); ip = ip.split(grp).join(''); }
    ip = ip.replace(/^0+(?=\d)/, '');
    if (ip.length > 15 || fp.length > 10) throw 'That number is too long. Use at most 15 digits before the decimal mark and 10 after it.';
    var d = N1, k; for (k = 0; k < fp.length; k++) d *= N10;
    return F(BigInt(sg) * BigInt((ip || '0') + fp), d);
  }

  /* ---- the six sentences ---- */
  var SENT = {
    1: function (a, b) { var r = div(mul(a, b), H); return [ans(r), full(a) + ' / 100 x ' + par(b) + ' = ' + about(r), full(a) + '% of ' + full(b) + ' = ' + about(r)]; },
    2: function (a, b) { if (!sign(b)) throw 'You cannot take a share of 0. Type a whole that is not 0.'; var r = mul(div(a, b), H); return [ans(r) + '%', full(a) + ' / ' + par(b) + ' x 100 = ' + about(r) + '%', full(a) + ' is ' + about(r) + '% of ' + full(b)]; },
    3: function (a, b) { var r = div(mul(a, add(H, b)), H); return [ans(r), full(a) + ' + ' + par(a) + ' x ' + par(b) + ' / 100 = ' + about(r), full(a) + ' plus ' + full(b) + '% = ' + about(r)]; },
    4: function (a, b) { var r = div(mul(a, sub(H, b)), H); return [ans(r), full(a) + ' - ' + par(a) + ' x ' + par(b) + ' / 100 = ' + about(r), full(a) + ' minus ' + full(b) + '% = ' + about(r)]; },
    5: function (a, b) { if (sign(a) <= 0) throw 'From 0 or a number below 0 there is no percent that makes sense. Start above 0.'; var r = mul(div(sub(b, a), a), H), p = sign(r) > 0 ? '+' : ''; return [p + ans(r) + '%', '(' + full(b) + ' - ' + full(a) + ') / ' + full(a) + ' x 100 = ' + (scaled(r, 4).exact ? '' : 'about ') + p + ans(r) + '%', 'From ' + full(a) + ' to ' + full(b) + ': ' + (scaled(r, 4).exact ? '' : 'about ') + p + ans(r) + '%']; },
    6: function (a, b) { if (cmp(b, I(-100)) <= 0) throw 'After a drop of 100% or more, the number before cannot be worked out. Type a percent above -100.'; var r = div(mul(a, H), add(H, b)); return [ans(r), full(a) + ' / (100 ' + (sign(b) < 0 ? '- ' + full(mul(b, I(-1))) : '+ ' + full(b)) + ') x 100 = ' + about(r), full(a) + ' is the price after ' + (sign(b) > 0 ? '+' : '') + full(b) + '%. Before it was ' + about(r)]; }
  };
  var TEXT = {};
  function size(el, t) { el.classList.toggle('long', t.length > 9); el.classList.toggle('xl', t.length > 15); }
  function draw(k) {
    var x = $('pt' + k + 'a'), y = $('pt' + k + 'b'), A = $('ptA' + k), S = $('ptS' + k), t = '-', sum = '', err = false;
    TEXT[k] = '';
    [x, y].forEach(function (el) { el.removeAttribute('aria-invalid'); });
    if (!x.value.trim() || !y.value.trim()) sum = 'Type both numbers.';
    else {
      var v = [x, y].map(function (el) { try { return parse(el.value); } catch (e) { if (typeof e !== 'string') throw e; el.setAttribute('aria-invalid', 'true'); sum = sum || e; return null; } });
      if (v[0] && v[1]) { try { var r = SENT[k](v[0], v[1]); t = r[0]; sum = r[1]; TEXT[k] = r[2]; } catch (e) { if (typeof e !== 'string') throw e; sum = e; err = true; } }
      else err = true;
    }
    A.textContent = t; size(A, t); S.textContent = sum; S.classList.toggle('bad', err);
  }

  /* ---- money ---- */
  function cash(q) { var s = fmt(q, 2); if (/\.\d$/.test(s)) s += '0'; return s.charAt(0) === '-' ? '-' + CUR + s.slice(1) : CUR + s; }
  function cents(q) { return round(q, 2); }
  function read(id, what, o) {
    o = o || {}; var s = $(id).value.trim(), v;
    if (s === '') { if (o.empty !== undefined) return I(o.empty); throw 'Type ' + what + '.'; }
    v = parse(s);
    if (sign(v) < 0) throw 'Type ' + what + ' as 0 or more.';
    if (o.max !== undefined && cmp(v, I(o.max)) > 0) throw 'Type ' + what + ' of ' + o.max + ' or less.';
    return v;
  }
  function put(id, t) { $(id).textContent = t; }
  function big(k, t) { var el = $('ptB-' + k); el.textContent = t; size(el, t); }
  var MONEY = {
    tax: function () {
      var out = $('ptTaxMode').value === 'out', a = read('ptTaxA', 'the price'), r = read('ptTaxR', 'the tax rate', { max: 1000 }), net, tax, tot, sum;
      if (out) { tot = cents(a); net = cents(div(mul(a, H), add(H, r))); tax = sub(tot, net); sum = cash(a) + ' / (1 + ' + full(r) + ' / 100) = ' + cash(net); }
      else { net = cents(a); tot = cents(div(mul(a, add(H, r)), H)); tax = sub(tot, net); sum = cash(a) + ' + ' + cash(a) + ' x ' + full(r) + ' / 100 = ' + cash(tot); }
      put('ptK-tax', out ? 'Price before tax' : 'Price with tax'); big('tax', cash(out ? net : tot)); put('ptM-tax', sum);
      put('ptTaxNetL', out ? 'Price with tax' : 'Before tax'); put('ptTaxNet', cash(out ? tot : net)); put('ptTaxTax', cash(tax));
      return 'Before tax ' + cash(net) + ', tax at ' + full(r) + '% ' + cash(tax) + ', with tax ' + cash(tot) + '.';
    },
    off: function () {
      var p = read('ptOffP', 'the price'), a = read('ptOffA', 'the percent off', { max: 100 }), b = read('ptOffB', 'the second percent', { max: 100, empty: 0 });
      var fin = cents(div(mul(div(mul(p, sub(H, a)), H), sub(H, b)), H)), saved = sub(cents(p), fin), tog = sub(H, div(mul(sub(H, a), sub(H, b)), H));
      var sum = cash(p) + ' x (1 - ' + full(a) + ' / 100)' + (sign(b) ? ' x (1 - ' + full(b) + ' / 100)' : '') + ' = ' + cash(fin);
      big('off', cash(fin)); put('ptM-off', sum); put('ptOffS', cash(saved)); put('ptOffT', ans(tog) + '% off');
      var note = sign(a) && sign(b) ? full(a) + '% then ' + full(b) + '% is ' + ans(tog) + '% off, not ' + full(add(a, b)) + '%.' : '';
      put('ptOffN', note); $('ptOffN').hidden = !note;
      return 'Price ' + cash(p) + ', ' + ans(tog) + '% off: you pay ' + cash(fin) + ' and save ' + cash(saved) + '.';
    },
    tip: function () {
      var a = read('ptTipA', 'the bill'), r = read('ptTipR', 'the tip', { max: 1000, empty: 0 }), n = read('ptTipN', 'the number of people', { max: 1000 });
      if (n.n % n.d !== N0 || cmp(n, ONE) < 0) throw 'Type the number of people as a whole number from 1 to 1000.';
      var tot = cents(div(mul(a, add(H, r)), H)), tip = sub(tot, cents(a)), c = scaled(tot, 2).v, k = n.n / n.d, lo = c / k, extra = c % k, each = div(tot, F(k, N1));
      big('tip', cash(each)); put('ptM-tip', '(' + cash(a) + ' + ' + full(r) + '%) / ' + full(n) + ' = ' + cash(each)); put('ptTipT', cash(tip)); put('ptTipS', cash(tot));
      var split = extra ? 'To the cent: ' + extra + (extra === N1 ? ' pays ' : ' pay ') + cash(F(lo + N1, BigInt(100))) + ' and ' + (k - extra) + (k - extra === N1 ? ' pays ' : ' pay ') + cash(F(lo, BigInt(100))) + '.' : (k > N1 ? 'It splits evenly to the cent.' : '');
      put('ptTipX', split); $('ptTipX').hidden = !split;
      return 'Bill ' + cash(a) + ', tip ' + cash(tip) + ', total ' + cash(tot) + ', ' + full(n) + (k === N1 ? ' person' : ' people') + '. ' + (extra ? split : 'Each pays ' + cash(each) + '.');
    },
    com: function () {
      var s = read('ptComS', 'the sales'), r = read('ptComR', 'the commission', { max: 100 }), f = read('ptComF', 'the fixed pay', { empty: 0 });
      var c = cents(div(mul(s, r), H)), pay = add(c, cents(f)), left = sub(cents(s), c);
      big('com', cash(c)); put('ptM-com', cash(s) + ' x ' + full(r) + ' / 100 = ' + cash(c)); put('ptComP', cash(pay)); put('ptComL', cash(left));
      return 'Sales ' + cash(s) + ', commission ' + full(r) + '% = ' + cash(c) + (sign(f) ? ', with fixed pay ' + cash(pay) : '') + '.';
    },
    mar: function () {
      var c = read('ptMarC', 'your cost'), p = read('ptMarP', 'the selling price');
      if (!sign(p)) throw 'A margin needs a selling price above 0.';
      var g = sub(p, c), m = mul(div(g, p), H), ms = fmt(m, 2) + '%', u = sign(c) ? fmt(mul(div(g, c), H), 2) + '%' : 'none, cost is 0';
      big('mar', ms); put('ptM-mar', '(' + cash(p) + ' - ' + cash(c) + ') / ' + cash(p) + ' x 100 = ' + ms); put('ptMarG', cash(g)); put('ptMarU', u);
      return 'Cost ' + cash(c) + ', price ' + cash(p) + ': profit ' + cash(g) + ', margin ' + ms + ', markup ' + u + '.';
    },
    sh: function () {
      var lines = $('ptShIn').value.split(/[\n;]+/).map(function (l) { return l.trim(); }).filter(Boolean);
      if (!lines.length) throw 'Type or paste your amounts, one on each line.';
      if (lines.length > 12) throw 'That is ' + lines.length + ' amounts. This list takes 12. Add small ones together.';
      var rows = lines.map(function (l, i) {
        var name = '', val = l, m = /^(.*[^\d\s.,+\-].*?|.*\t.*?)[\s:=]+([^\s:=]+)$/.exec(l);
        if (m && /\d/.test(m[2]) && (/[A-Za-z\u00c0-\u024f]/.test(m[1]) || l.indexOf('\t') >= 0)) { name = m[1].replace(/[\s:=]+$/, ''); val = m[2]; }
        var v; try { v = parse(val); } catch (e) { throw 'Line ' + (i + 1) + ': ' + e; }
        if (sign(v) < 0) throw 'Line ' + (i + 1) + ': use amounts of 0 or more.';
        return { name: name || 'Amount ' + (i + 1), v: v };
      });
      var tot = rows.reduce(function (t, r) { return add(t, r.v); }, I(0));
      if (!sign(tot)) throw 'All amounts are 0, so there is no share to work out.';
      var U = BigInt(10000), left = U, plain = N0;
      rows.forEach(function (r, i) { var q = div(mul(r.v, F(U, N1)), tot); r.i = i; r.fl = q.n / q.d; r.rest = F(q.n % q.d, q.d); left -= r.fl; plain += scaled(q, 0).v; });
      var order = rows.slice().sort(function (a, b) { return cmp(b.rest, a.rest) || a.i - b.i; }), j;
      for (j = 0; j < Number(left); j++) order[j].fl += N1;
      var body = $('ptShB'); body.textContent = '';
      rows.forEach(function (r) {
        var tr = document.createElement('tr'), th = document.createElement('th'), a = document.createElement('td'), b = document.createElement('td'), s = document.createElement('b');
        th.scope = 'row'; th.textContent = r.name; a.textContent = cash(r.v); r.share = fmt(F(r.fl, BigInt(100)), 2) + '%'; s.textContent = r.share; b.appendChild(s); tr.appendChild(th); tr.appendChild(a); tr.appendChild(b); body.appendChild(tr);
      });
      put('ptShTot', cash(tot)); put('ptShSum', cash(tot));
      var same = plain === U && rows.every(function (r) { return r.fl === scaled(div(mul(r.v, F(U, N1)), tot), 0).v; });
      put('ptShN', same ? 'Shares are rounded to 2 decimals. Here the rounded shares add up to 100 by themselves.' : 'Shares are rounded to 2 decimals. Plain rounding would add up to ' + fmt(F(plain, BigInt(100)), 2) + '%. So each share is cut at 2 decimals first, and the 0.01s still missing go to the shares that lost the most. The total is 100%.');
      return rows.map(function (r) { return r.name + '\t' + cash(r.v) + '\t' + r.share; }).join('\n') + '\nTotal\t' + cash(tot) + '\t100%';
    }
  };
  var MT = {};
  function drawM(k) {
    var e = $('ptE-' + k), o = $('ptO-' + k);
    try { MT[k] = MONEY[k](); e.hidden = true; e.textContent = ''; o.hidden = false; }
    catch (x) { if (typeof x !== 'string') throw x; MT[k] = ''; e.textContent = x; e.hidden = false; o.hidden = true; }
  }

  /* ---- wiring ---- */
  function copy(t, btn, label, what) {
    if (!t) return;
    var done = function (ok) { btn.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(function () { btn.textContent = label; }, 1500); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    ev('pt_copy', { what: what });
  }
  var KS = [1, 2, 3, 4, 5, 6];
  KS.forEach(function (k) {
    ['a', 'b'].forEach(function (s) { var el = $('pt' + k + s); el.addEventListener('input', function () { draw(k); once('s' + k); }); el.addEventListener('focus', function () { this.select(); }); });
  });
  [].forEach.call(C.querySelectorAll('.pt-cp'), function (b) { b.addEventListener('click', function () { copy(TEXT[b.dataset.k], b, 'Copy', 'sentence'); }); });
  [].forEach.call(C.querySelectorAll('.pt-em'), function (b) { b.addEventListener('click', function () { var k = b.dataset.k; $('pt' + k + 'a').value = ''; $('pt' + k + 'b').value = ''; draw(+k); $('pt' + k + 'a').focus(); }); });
  var tab = 'tax', TK = ['tax', 'off', 'tip', 'com', 'mar', 'sh'];
  function show(t, focus) {
    tab = t; TK.forEach(function (k) { var on = k === t, b = $('ptT-' + k); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('ptP-' + k).hidden = !on; if (on && focus) b.focus(); });
  }
  TK.forEach(function (k, i) {
    var b = $('ptT-' + k); b.addEventListener('click', function () { show(k); ev('pt_tab', { tab: k }); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show(TK[(i + d + TK.length) % TK.length], true); } });
    [].forEach.call($('ptP-' + k).querySelectorAll('input, select, textarea'), function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { drawM(k); once(k); }); });
  });
  $('ptCur').value = CUR;
  $('ptCur').addEventListener('input', function () { CUR = this.value.trim().slice(0, 4); TK.forEach(drawM); });
  $('ptCpM').addEventListener('click', function () { copy(MT[tab], this, 'Copy the result', tab); });
  [].forEach.call(document.querySelectorAll('.cx-c'), function (b) {
    b.addEventListener('click', function () { var s = b.querySelector('span'); var done = function (ok) { s.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { s.textContent = 'Copy'; }, 1500); }; try { navigator.clipboard.writeText(b.getAttribute('data-c')).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } ev('pt_copy', { what: 'formula' }); });
  });
  var dl = $('ptDl'); if (dl) dl.addEventListener('click', function () { ev('pt_download', { file: 'xlsx' }); });
  show('tax'); KS.forEach(draw); TK.forEach(drawM);
})();
