/* Overtime calculator (29 Dec 2026). HTML and tables: build_overtime.py. Test hook: window.__ot {read, calc, state}.
   The address keeps the inputs after the #. GA4: otc_use {mode}, otc_copy {what}, otc_table {rate}. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, B = $('calculator'); if (!B || !$('otRate')) return;
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var US = !Z || Z === 'UTC' || /^US\//.test(Z) || Z === 'Pacific/Honolulu' || /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat|Indiana|Kentucky|North_Dakota)/.test(Z);
  var CUR = US ? '$' : (function () {
    var M = { 'Asia/Singapore': 'S$', 'Asia/Kuala_Lumpur': 'RM', 'Asia/Kolkata': '₹', 'Asia/Calcutta': '₹', 'Asia/Manila': '₱', 'Asia/Jakarta': 'Rp', 'Asia/Dubai': 'AED ', 'Asia/Hong_Kong': 'HK$', 'Europe/London': '£', 'Europe/Zurich': 'CHF ', 'Africa/Johannesburg': 'R', 'Africa/Lagos': '₦', 'Africa/Nairobi': 'KSh ', 'Pacific/Auckland': 'NZ$' };
    if (M[Z]) return M[Z]; if (/^Australia\//.test(Z)) return 'A$'; if (/^Canada\/|^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton)/.test(Z)) return 'C$';
    if (/^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Zagreb|Malta)/.test(Z)) return '€'; return '$';
  })();
  var mode = 'h', mult = '1.5', used = false;

  /* 1,250.50  1250,5  $80 : a comma before exactly three digits is a thousands sign. A minus or letters only give null. */
  function read(t) {
    t = String(t == null ? '' : t).replace(/\u2212/g, '-'); if (/-\s*[\d.,]/.test(t)) return null;
    t = t.replace(/[^0-9.,]/g, ''); if (!/\d/.test(t)) return null;
    if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, ''); else if (/^\d{1,3}(\.\d{3})+,\d*$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '.');
    var i = t.indexOf('.'); if (i >= 0) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, '');
    var v = parseFloat(t); return isFinite(v) && v <= 999999999999 ? v : null;
  }
  function fmt(c) { var s = String(c), a; while (s.length < 3) s = '0' + s; a = s.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); return a + '.' + s.slice(-2); }
  function money(c) { return CUR + fmt(c); }
  function hrs(v) { return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function val(id) { return read($(id).value); }
  function times() { return mult === 'own' ? val('otOwn') : +mult; }

  /* All sums run in whole numbers (millionths), so no cent is lost in binary fractions. */
  var M = BigInt(1000000), ZERO = BigInt(0), TWO = BigInt(2), H = BigInt(100);
  function big(v) { var s = String(v); if (s.indexOf('e') >= 0) s = v.toFixed(6); var p = s.split('.'); return BigInt(p[0] + ((p[1] || '') + '000000').slice(0, 6)); }   /* String(v) gives back the typed digits */
  function half(n, d) { return (n * TWO + d) / (d * TWO); }   /* n / d, half up */

  /* {ok, rate, reg, ot, x} as numbers; otRate, rateC, base, pay, total in cents (BigInt); exact: both rates have at most 2 decimals */
  function calc() {
    var x = times(), rn, rd, reg, ot, base, R, O;   /* the hourly rate is rn / rd in millionths */
    if (mode === 's') {
      var sal = val('otSal'), hw = val('otHw'), per = $('otPer').value;
      if (sal === null || !hw || !big(hw)) return { ok: false, why: sal === null ? 'Type your salary.' : 'Type the hours a week that the salary covers.' };
      var wn = big(sal) * BigInt(per === 'm' ? 12 : 1), wd = BigInt(per === 'w' ? 1 : 52);
      R = big(hw); O = big(val('otOt') || 0); rn = wn * M; rd = wd * R; base = half(wn * H, wd * M);
    } else {
      var rate = val('otRate'); if (rate === null) return { ok: false, why: 'Type your hourly rate.' };
      if (mode === 't') { var t = val('otTot'), lim = val('otLim'); if (t === null || lim === null) return { ok: false, why: t === null ? 'Type your total hours.' : 'Type the hours after which overtime starts.' }; var tb = big(t), lb = big(lim); R = tb < lb ? tb : lb; O = tb > lb ? tb - lb : ZERO; }
      else { R = big(val('otReg') || 0); O = big(val('otOt') || 0); }
      rn = big(rate); rd = BigInt(1); base = half(rn * R * H, M * M);
    }
    if (x === null || x > 10) return { ok: false, why: 'Type your own number, for example 1.25. It can be up to 10.' };
    reg = Number(R) / 1e6; ot = Number(O) / 1e6;
    if (reg + ot > 10000) return { ok: false, why: 'One week has 168 hours. Check the hours.' };
    var X = big(x), pay = half(rn * X * O * H, rd * M * M * M);
    return { ok: true, rate: Number(rn / rd) / 1e6, reg: reg, ot: ot, x: x, rateC: half(rn * H, rd * M), otRate: half(rn * X * H, rd * M * M),
      exact: (rn * H) % (rd * M) === ZERO && (rn * X * H) % (rd * M * M) === ZERO, base: base, pay: pay, total: base + pay };
  }
  function size(e) { var L = e.textContent.length; e.classList.toggle('long', L > 11 && L <= 15); e.classList.toggle('xl', L > 15); }
  function draw() {
    var r = calc(), note = [];
    $('otTotal').textContent = r.ok ? money(r.total) : money(0); $('otRateOt').textContent = r.ok ? money(r.otRate) : money(0); $('otPay').textContent = r.ok ? money(r.pay) : money(0); $('otBase').textContent = r.ok ? money(r.base) : money(0);
    ['otTotal', 'otRateOt', 'otPay', 'otBase'].forEach(function (i) { size($(i)); });
    $('otHow').textContent = !r.ok ? '' : (mode === 's' ? 'Hourly rate ' + money(r.rateC) + ' from ' + hrs(r.reg) + ' h a week. Overtime: ' + hrs(r.ot) + ' h x ' + money(r.otRate) : hrs(r.reg) + ' h x ' + money(r.rateC) + ' + ' + hrs(r.ot) + ' h x ' + money(r.otRate));
    if (!r.ok) note.push(r.why);
    else {
      if (r.reg + r.ot > 168) note.push('One week has 168 hours. Check the hours.');
      if (!r.exact) note.push('Rates are shown rounded to 2 decimals. The pay uses the exact rate.');
      if (mode === 's' && r.reg < 40 && US) note.push('US federal law starts overtime after 40 hours. Hours up to 40 are paid at the plain rate.');
      if (r.x < 1.5 && US) note.push('US federal law asks for at least 1.5 times over 40 hours, if you are not exempt.');
    }
    $('otNote').textContent = note.join(' '); $('otNote').hidden = !note.length; $('otCopy').disabled = !r.ok;
    return r;
  }
  function show() {
    B.setAttribute('data-mode', mode); Array.prototype.forEach.call(B.querySelectorAll('.ot-fd'), function (f) { f.hidden = f.getAttribute('data-m').split(' ').indexOf(mode) < 0; });
    press('otMode', mode); press('otMult', mult); $('otOwnBox').hidden = mult !== 'own';
    $('otSg').hidden = !(Z === 'Asia/Singapore' && mode !== 'h');
  }
  function press(id, v) { Array.prototype.forEach.call($(id).children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); }); }
  function currency(c) { CUR = c; Array.prototype.forEach.call(B.querySelectorAll('.ot-cur'), function (i) { i.textContent = c.trim(); var box = i.parentNode.querySelector('input'); box.style.paddingLeft = (20 + i.offsetWidth || 34) + 'px'; }); }
  function pad() { currency(CUR); }

  /* ---- the address ---- */
  function hash() {
    var q = [], n = function (k, id) { var v = val(id); q.push(k + '=' + (v === null ? '' : v)); };
    if (mode === 's') { n('salary', 'otSal'); q.push('per=' + $('otPer').value); n('hw', 'otHw'); n('ot', 'otOt'); }
    else if (mode === 't') { n('rate', 'otRate'); n('h', 'otTot'); n('lim', 'otLim'); }
    else { n('rate', 'otRate'); n('reg', 'otReg'); n('ot', 'otOt'); }
    var x = times(); q.push('x=' + (x === null ? '' : x));
    try { history.replaceState(null, '', '#' + q.join('&')); } catch (e) {}
  }
  function fromHash() {
    var p = {}; String(location.hash).slice(1, 300).split('&').forEach(function (s) { var i = s.indexOf('='); if (i > 0) p[s.slice(0, i)] = s.slice(i + 1); });
    var F = { rate: 'otRate', reg: 'otReg', ot: 'otOt', h: 'otTot', lim: 'otLim', salary: 'otSal', hw: 'otHw' }, got = false;
    Object.keys(F).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(p, k) || !/^\d{1,12}(\.\d{1,6})?$/.test(p[k])) return; var v = +p[k]; if (k !== 'salary' && k !== 'rate' && v > 10000) return; $(F[k]).value = v.toLocaleString('en-US', { maximumFractionDigits: 6 }); got = true; });
    if (!got) return;
    if (/^[ymw]$/.test(p.per || '')) $('otPer').value = p.per;
    mode = p.salary !== undefined ? 's' : p.h !== undefined ? 't' : 'h';
    if (/^\d{1,2}(\.\d{1,3})?$/.test(p.x || '') && +p.x <= 10) { mult = +p.x === 1.5 ? '1.5' : +p.x === 2 ? '2' : 'own'; if (mult === 'own') $('otOwn').value = String(+p.x); }
  }
  function touched() { draw(); hash(); if (!used) { used = true; track('otc_use', { mode: mode }); } }

  Array.prototype.forEach.call(B.querySelectorAll('.ot-fd input, #otOwn, #otPer'), function (i) { i.addEventListener('input', touched); i.addEventListener('change', touched); if (i.tagName === 'INPUT') i.addEventListener('focus', function () { this.select(); }); });
  Array.prototype.forEach.call($('otMode').children, function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-v'); show(); pad(); touched(); }); });
  Array.prototype.forEach.call($('otMult').children, function (b) { b.addEventListener('click', function () { mult = b.getAttribute('data-v'); show(); touched(); if (mult === 'own') $('otOwn').focus(); }); });
  $('otCurIn').addEventListener('input', function () { var c = this.value.slice(0, 4).trim(); currency(c + (/[A-Za-z]$/.test(c) ? ' ' : '')); draw(); });
  $('otSgB').addEventListener('click', function () { $(mode === 's' ? 'otHw' : 'otLim').value = '44'; touched(); });

  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(b, t, back) { var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  function text() {
    var r = calc(); if (!r.ok) return '';
    return (mode === 's' ? 'Hourly rate from salary: ' + money(r.rateC) + ' (' + hrs(r.reg) + ' hours a week)\n' : '') +
      'Overtime rate: ' + money(r.otRate) + ' (' + r.x + ' x ' + money(r.rateC) + ')\nOvertime pay: ' + hrs(r.ot) + ' h = ' + money(r.pay) + '\nRegular pay: ' + hrs(r.reg) + ' h = ' + money(r.base) + '\nTotal for the week: ' + money(r.total) + ', before tax';
  }
  $('otCopy').addEventListener('click', function () { var t = text(); if (t) { put(this, t, 'Copy result'); track('otc_copy', { what: 'result' }); } });
  Array.prototype.forEach.call(document.querySelectorAll('.dc-f .cx-c'), function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('otc_copy', { what: 'formula' }); }); });
  $('otTable').tBodies[0].addEventListener('click', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return; if (mode === 's') mode = 'h'; $('otRate').value = tr.getAttribute('data-r').replace(/\.00$/, ''); show(); pad(); touched(); track('otc_table', { rate: tr.getAttribute('data-r') });
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; B.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  });
  window.addEventListener('hashchange', function () { if (!/=/.test(location.hash)) return; fromHash(); show(); pad(); draw(); });

  $('otCurIn').value = CUR.trim(); fromHash(); show(); pad(); draw();
  window.__ot = { read: read, calc: calc, state: function () { return { mode: mode, mult: mult, cur: CUR }; }, text: text };
})();
