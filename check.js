/* How to write a check: amount in words, sample drawing, converter, copy, print. HTML comes from build_check.py */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('ckAmt')) return;
  var ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  var TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  var two = function (n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10) - 2] + (n % 10 ? '-' + ONES[n % 10] : ''); };
  function words(n) {
    if (n === 0) return 'zero';
    var out = [];
    [[1000000, 'million'], [1000, 'thousand'], [1, '']].forEach(function (u) {
      var g = Math.floor(n / u[0]) % 1000;
      if (g >= 100) out.push(ONES[Math.floor(g / 100)] + ' hundred');
      if (g % 100) out.push(two(g % 100));
      if (g && u[1]) out.push(u[1]);
    });
    return out.join(' ');
  }
  /* text in, whole dollars and cents out, without floating point */
  function parse(text) {
    var s = String(text).trim().replace(/^\$\s*/, '').replace(/\s+/g, '');
    if (!s) return { error: 'Type an amount, such as 1,500 or 99.99.' };
    if (s.charAt(0) === '-') return { error: 'A check amount cannot be below zero.' };
    if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(s) || !/\d/.test(s)) return { error: 'Use digits, with commas every three digits and a dot before the cents, such as 1,234.56.' };
    var p = s.replace(/,/g, '').split('.'), d = p[0].replace(/^0+/, '') || '0', c = p[1] || '';
    if (c.length > 2) return { error: 'Cents have two digits at most, such as 12.50.' };
    if (d.length > 9) return { error: 'The most this page can write is 999,999,999.99.' };
    return { d: +d, c: +(c + '00').slice(0, 2) };
  }
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function text(r, style) {
    var w = words(r.d);
    if (style === 'check') return cap(w) + ' and ' + pad(r.c) + '/100';
    if (style === 'plain') return r.c ? w + ' point ' + pad(r.c).replace(/0$/, '').split('').map(function (x) { return ONES[+x]; }).join(' ') : w;
    return w + (r.d === 1 ? ' dollar' : ' dollars') + (r.c ? ' and ' + two(r.c) + (r.c === 1 ? ' cent' : ' cents') : '');
  }
  var numbers = function (r) { return String(r.d).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + pad(r.c); };
  window.ckWords = function (s, style) { var r = parse(s); return r.error ? '' : text(r, style || 'check'); };
  function result(input, msg, out, btn, value, help, r) {
    $(msg).textContent = r.error || help; $(msg).classList.toggle('bad', !!r.error);
    $(input).setAttribute('aria-invalid', r.error ? 'true' : 'false');
    $(out).textContent = value || 'waiting for an amount'; $(out).classList.toggle('empty', !value); $(btn).disabled = !value;
  }
  function drawn(id, value, hint) { var el = $(id); el.textContent = value || hint; el.classList.toggle('hint', !value); }
  function top() {
    var r = parse($('ckAmt').value), v = r.error ? '' : text(r, 'check');
    result('ckAmt', 'ckMsg', 'ckLine', 'ckCopy', v, 'For example 1,500 or 99.99.', r);
    drawn('dNum', r.error ? '' : numbers(r), '0.00'); drawn('dWords', v, 'Amount in words');
  }
  function conv() {
    var r = parse($('cvIn').value), style = document.querySelector('input[name=cvStyle]:checked').value;
    var v = r.error ? '' : text(r, style); if ($('cvCaps').checked) v = v.toUpperCase();
    result('cvIn', 'cvMsg', 'cvOut', 'cvCopy', v, 'From 0 to 999,999,999.99.', r);
  }
  function lines() { drawn('dPay', $('ckPay').value.trim(), 'Who you pay'); drawn('dMemo', $('ckMemo').value.trim(), ''); drawn('dDate', $('ckDate').value.trim(), ''); }
  $('ckAmt').addEventListener('input', top);
  ['ckPay', 'ckMemo', 'ckDate'].forEach(function (id) { $(id).addEventListener('input', lines); });
  ['cvIn', 'cvCaps'].forEach(function (id) { $(id).addEventListener('input', conv); });
  [].forEach.call(document.querySelectorAll('input[name=cvStyle]'), function (x) { x.addEventListener('change', conv); });
  $('cvCaps').addEventListener('change', conv);
  $('ckPrint').addEventListener('click', function () { window.print(); });
  [].forEach.call(document.querySelectorAll('.ck-cp'), function (b) {
    b.addEventListener('click', function () {
      var done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy words'; }, 1400); };
      if (!navigator.clipboard) return done('Cannot copy here');
      navigator.clipboard.writeText($(b.getAttribute('data-from')).textContent).then(function () { done('Copied'); }, function () { done('Cannot copy here'); });
    });
  });
  if (!$('ckDate').value) $('ckDate').value = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  top(); conv(); lines();
})();
