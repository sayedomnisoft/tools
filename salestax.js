/* Sales tax calculator page (30 Dec 2026). HTML from build_salestax.py. All money is in whole cents (BigInt). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('stA')) return;
  // text to a whole number with `places` decimals; null if it is not a plain positive number
  function num(text, places, max) {
    var s = String(text).replace(/[$%,\s]/g, ''), m = /^(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || !(m[1] || m[2])) return null;
    var f = (m[2] || '').replace(/0+$/, '');
    if (f.length > places) return null;
    var v = BigInt((m[1] || '0') + (f + '0000').slice(0, places));
    return v > BigInt(max) ? null : v;
  }
  var half = function (a, b) { return (2n * a + b) / (2n * b); };          // a / b, half up
  var money = function (c) { var s = String(c).padStart(3, '0'); return '$' + s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s.slice(-2); };
  var pct = function (u) { var s = String(u).padStart(5, '0'); return (s.slice(0, -4) + '.' + s.slice(-4)).replace(/\.?0+$/, '') + '%'; };  // u = percent x 10000
  var cents = function (t) { return num(t, 2, '99999999999999'); };
  var rate = function (t) { return num(t, 4, 1000000); };
  var MILLION = 1000000n, mode = 'add', last = null;
  var BAD_A = 'Type an amount such as 49.99 (at most 2 decimals, up to 12 digits).', BAD_R = 'Type a rate from 0 to 100, with at most 4 decimals, such as 7.25.';
  function work(m, a, r, t) {
    var A = cents(a);
    if (A === null) return { error: BAD_A };
    if (m === 'find') {
      var T = cents(t);
      if (T === null) return { error: 'Type the sales tax as an amount, such as 7.25.' };
      if (A === 0n) return { error: 'The price before tax must be more than zero.' };
      return { before: A, tax: T, total: A + T, rate: half(T * MILLION, A) };
    }
    var R = rate(r);
    if (R === null) return { error: BAD_R };
    if (m === 'out') { var b = half(A * MILLION, MILLION + R); return { before: b, tax: A - b, total: A, rate: R }; }
    var x = half(A * R, MILLION);
    return { before: A, tax: x, total: A + x, rate: R };
  }
  function show() {
    var w = work(mode, $('stA').value, $('stR').value, $('stT').value);
    last = w.error ? null : w;
    $('stMsg').textContent = w.error || (mode === 'find' ? 'Rate: ' + pct(w.rate) + '. Rounding to the cent can move it a little.' : '');
    $('stMsg').classList.toggle('bad', !!w.error);
    $('stB').textContent = w.error ? '...' : money(w.before);
    $('stX').textContent = w.error ? '...' : money(w.tax);
    $('stS').textContent = w.error ? '...' : money(w.total);
    $('stXl').textContent = 'Sales tax' + (w.error ? '' : ' (' + pct(w.rate) + ')');
    $('stCp').disabled = !!w.error;
  }
  function setMode(m) {
    mode = m;
    document.querySelectorAll('.st-m').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m ? 'true' : 'false'); });
    $('stAl').textContent = m === 'out' ? 'Total with tax ($)' : 'Price before tax ($)';
    $('stRw').hidden = m === 'find'; $('stTw').hidden = m !== 'find';
    show();
  }
  function copy(btn, text) {
    var was = btn.dataset.was || (btn.dataset.was = btn.textContent);
    var done = function (t) { btn.textContent = t; setTimeout(function () { btn.textContent = was; }, 1400); };
    if (!navigator.clipboard) return done('No copy');
    navigator.clipboard.writeText(text).then(function () { done('Copied'); }, function () { done('No copy'); });
  }
  var items = Array.prototype.slice.call($('stLines').children), rec = null;
  var val = function (li, c) { return li.querySelector(c); };
  function receipt() {
    var R = rate($('stRR').value), sub = 0n, taxable = 0n, lines = [], bad = 0;
    items.forEach(function (li, i) {
      var n = val(li, '.st-n').value.trim(), q = val(li, '.st-qy').value.trim(), p = val(li, '.st-p').value.trim(), tx = val(li, '[type=checkbox]').checked, o = val(li, 'output');
      o.textContent = ''; o.classList.remove('bad');
      if (!q && !p) return;
      var Q = q ? num(q, 3, 999999999) : 1000n, P = cents(p);
      if (Q === null || P === null) { bad = bad || i + 1; o.textContent = 'check'; o.classList.add('bad'); return; }
      var t = half(Q * P, 1000n);
      o.textContent = money(t); sub += t; if (tx) taxable += t;
      lines.push({ name: n || 'Item ' + (i + 1), qty: q || '1', price: money(P), total: money(t), tax: tx });
    });
    var error = bad ? 'Line ' + bad + ': type a quantity and a price as plain numbers.' : R === null ? BAD_R : '';
    var tax = error ? 0n : half(taxable * R, MILLION);
    rec = error ? null : { lines: lines, sub: money(sub), taxable: money(taxable), tax: money(tax), total: money(sub + tax), rate: pct(R) };
    $('stRm').textContent = error; $('stRm').classList.toggle('bad', !!error);
    [['stSub', 'sub'], ['stTxb', 'taxable'], ['stRt', 'tax'], ['stRs', 'total']].forEach(function (x) { $(x[0]).textContent = rec ? rec[x[1]] : '...'; });
    $('stPrint').disabled = $('stText').disabled = !rec || !lines.length;
    sheet();
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function sheet() {
    if (!rec) { $('sheet').innerHTML = '<p>Please correct the receipt before you print.</p>'; return; }
    $('sheet').innerHTML = '<h2>Receipt</h2><p>Date: ____________</p><table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>' +
      rec.lines.map(function (l) { return '<tr><td>' + esc(l.name) + (l.tax ? '' : ' (not taxed)') + '</td><td>' + esc(l.qty) + '</td><td>' + l.price + '</td><td>' + l.total + '</td></tr>'; }).join('') +
      '</tbody></table><table class="s-t"><tr><th>Subtotal</th><td>' + rec.sub + '</td></tr><tr><th>Taxable amount</th><td>' + rec.taxable + '</td></tr><tr><th>Sales tax (' + rec.rate + ')</th><td>' + rec.tax + '</td></tr><tr><th>Total</th><td><b>' + rec.total + '</b></td></tr></table>';
  }
  function asText() {
    return ['Receipt'].concat(rec.lines.map(function (l) { return l.name + ': ' + l.qty + ' x ' + l.price + ' = ' + l.total + (l.tax ? '' : ' (not taxed)'); }),
      ['Subtotal: ' + rec.sub, 'Taxable amount: ' + rec.taxable, 'Sales tax (' + rec.rate + '): ' + rec.tax, 'Total: ' + rec.total]).join('\n');
  }
  var shown = 3;
  function visible() { items.forEach(function (li, i) { li.hidden = i >= shown; }); $('stAdd').disabled = shown >= items.length; }
  ['stA', 'stR', 'stT'].forEach(function (i) { $(i).addEventListener('input', show); });
  $('stRR').addEventListener('input', receipt); $('stLines').addEventListener('input', receipt); $('stLines').addEventListener('change', receipt);
  $('stAdd').addEventListener('click', function () { if (shown < items.length) { shown++; visible(); val(items[shown - 1], '.st-n').focus(); } });
  $('stClear').addEventListener('click', function () {
    items.forEach(function (li) { li.querySelectorAll('input').forEach(function (x) { if (x.type === 'checkbox') x.checked = true; else x.value = ''; }); });
    shown = 3; visible(); receipt();
  });
  $('stPrint').addEventListener('click', function () { window.print(); });
  $('stText').addEventListener('click', function () { if (rec) copy(this, asText()); });
  $('stCp').addEventListener('click', function () { if (last) copy(this, 'Price before tax: ' + money(last.before) + '\nSales tax (' + pct(last.rate) + '): ' + money(last.tax) + '\nTotal: ' + money(last.total)); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.m) setMode(b.dataset.m);
    else if (b.dataset.copy) copy(b, b.dataset.copy);
    else if (b.dataset.rate) {
      $('stR').value = $('stRR').value = b.dataset.rate; if (mode === 'find') setMode('add'); else show(); receipt();
      $('calc').scrollIntoView({ block: 'start' });
    }
  });
  window.stWork = work;
  visible(); show(); receipt();
})();
