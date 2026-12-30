/* Xero plan and cost calculator (30 Dec 2026). The prices come from the JSON in the page (build_xeropc.py, F). Money in pence. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  if (!$('xpData')) return;
  var F = JSON.parse($('xpData').textContent);
  var NUMS = { inv: 'xpInv', bills: 'xpBil', pay: 'xpPay', exp: 'xpExp', proj: 'xpPro', paid: 'xpPd' };
  var BOOLS = { vat: 'xpVat', fx: 'xpFx', cis: 'xpCis' };
  function n(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function gbp(c) { var p = c % 100; return '£' + n(Math.floor(c / 100)) + (p ? '.' + (p < 10 ? '0' : '') + p : ''); }
  function vat(c) { return c + Math.floor((c * F.vatPct + 50) / 100); }
  function join(a) { return a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function whyNot(p, x) {
    var r = [];
    if (p.notVatOnly && x.vat) r.push('is only for businesses that are not VAT registered');
    if (p.inv !== null && x.inv > p.inv) r.push('stops at ' + p.inv + ' invoices a month');
    if (p.bills !== null && x.bills > p.bills) r.push(p.bills ? 'stops at ' + p.bills + ' bills a month' : 'has no bills');
    if (x.pay && p.payRate === null) r.push('has no payroll');
    else if (x.pay > F.payrollMax) r.push('runs payroll for up to ' + F.payrollMax + ' people only');
    if (x.exp && p.expRate === null) r.push('has no expense claims');
    if (x.fx && !p.fx) r.push('handles one currency only');
    if (x.proj && p.projIn === null) r.push('has no projects');
    if (x.cis && !p.cis) r.push('cannot send contractor CIS returns');
    if (x.paid && p.paid === null) r.push('cannot pay bills or wages');
    return r;
  }
  function bill(p, x) {
    var L = [[p.name + ' plan', p.price]];
    function extra(k, inc, rate, one, many) {
      if (k <= 0) return;
      var more = Math.max(0, k - inc), got = inc ? Math.min(k, inc) + ' included' : '';
      if (more) got = (got ? got + ', ' : '') + n(more) + ' x ' + gbp(rate);
      L.push([(k > 1 ? many : one) + ': ' + got, more * rate]);
    }
    if (p.payRate !== null) extra(x.pay, p.payIn, p.payRate, 'Payroll, 1 person', 'Payroll, ' + n(x.pay) + ' people');
    if (p.expRate !== null) extra(x.exp, p.expIn, p.expRate, 'Expense claims, 1 person', 'Expense claims, ' + n(x.exp) + ' people');
    if (p.projIn !== null) extra(x.proj, p.projIn, F.projFee, 'Projects, 1 person', 'Projects, ' + n(x.proj) + ' people');
    if (x.cis && p.cis) L.push(['Contractor CIS returns', F.cisFee]);
    if (p.paid !== null) extra(x.paid, p.paid, F.payFee, '1 bill or wage payment', n(x.paid) + ' bill or wage payments');
    return L;
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function read() {
    var x = {}, bad = '';
    Object.keys(NUMS).forEach(function (k) {
      var i = $(NUMS[k]), s = i.value.replace(/[\s,]/g, ''), label = document.querySelector('label[for="' + i.id + '"]').textContent;
      var ok = /^\d*$/.test(s) && Number(s) <= 1000000;
      i.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = label + ': type a whole number from 0 to 1,000,000.';
      x[k] = Number(s);
    });
    Object.keys(BOOLS).forEach(function (k) { x[k] = $(BOOLS[k]).querySelector('[aria-pressed="true"]').getAttribute('data-v') === '1'; });
    return bad ? { bad: bad } : x;
  }
  function draw() {
    var x = read(), top = $('xpPlan');
    $('xpE').hidden = !x.bad; $('xpOut').hidden = !!x.bad;
    if (x.bad) { $('xpE').textContent = x.bad; top.textContent = 'Check your numbers'; $('xpEx').textContent = ''; $('xpPer').textContent = ''; $('xpSub').textContent = 'See the note next to the boxes.'; return; }
    var rows = F.plans.map(function (p, i) {
      var why = whyNot(p, x), L = why.length ? [] : bill(p, x);
      return { p: p, i: i, why: why, lines: L, total: why.length ? null : L.reduce(function (a, l) { return a + l[1]; }, 0) };
    });
    var ok = rows.filter(function (r) { return !r.why.length; });
    var best = ok.slice().sort(function (a, b) { return a.total - b.total || b.i - a.i; })[0];
    var nxt = best && ok.filter(function (r) { return r.i > best.i; })[0];
    var B = $('xpBill'); B.textContent = '';
    if (best) {
      top.textContent = best.p.name; $('xpEx').textContent = gbp(best.total); $('xpPer').textContent = 'a month excl. VAT';
      $('xpSub').textContent = gbp(vat(best.total)) + ' with ' + F.vatPct + '% VAT. ' + gbp(best.total * 12) + ' a year excl. VAT.';
      best.lines.forEach(function (l) { var li = el('li'); li.appendChild(el('span', l[0])); li.appendChild(el('b', gbp(l[1]))); B.appendChild(li); });
      var b = rows[best.i - 1], why = 'There is no cheaper Xero plan.';
      if (b) why = b.why.length ? b.p.name + ' is not enough: it ' + join(b.why) + '.' : b.total > best.total ? b.p.name + ' also covers this, but with its extras it costs ' + gbp(b.total) + ' a month.' : b.p.name + ' costs the same here. ' + best.p.name + ' includes more.';
      $('xpWhy').textContent = why;
      if (nxt) { var d = nxt.total - best.total; $('xpNext').textContent = 'Next plan up: ' + nxt.p.name + ', ' + gbp(nxt.total) + ' a month, ' + (d ? gbp(d) + ' more' : 'the same money') + '. It adds ' + nxt.p.adds + '.'; }
      else $('xpNext').textContent = best.i < 4 ? 'There is no bigger Xero plan that changes this.' : 'This is the biggest Xero plan.';
    } else {
      top.textContent = 'No Xero plan'; $('xpEx').textContent = ''; $('xpPer').textContent = ''; $('xpSub').textContent = 'Xero payroll goes up to ' + F.payrollMax + ' people.';
      $('xpWhy').textContent = 'No plan covers this: Xero payroll goes up to ' + F.payrollMax + ' people.'; $('xpNext').textContent = '';
    }
    $('xpBill').hidden = !best; document.querySelector('.xp-h').hidden = !best;
    $('xpSimple').hidden = !(best && best.p.id === 'simple');
    $('xpIgn').hidden = !(best && best.p.id === 'ignite');
    $('xpVatN').hidden = !(best && x.vat);
    var T = $('xpAll'); T.textContent = '';
    rows.forEach(function (r) {
      var tr = el('tr', undefined, best && r.i === best.i ? 'on' : ''), th = el('th', r.p.name); th.scope = 'row'; th.appendChild(el('small', 'from ' + gbp(r.p.price))); tr.appendChild(th);
      var td = el('td'); td.appendChild(r.why.length ? el('span', 'No: it ' + join(r.why) + '.', 'no') : el('span', '\u2713 Covers it', 'yes')); tr.appendChild(td);
      var t = el('td', r.why.length ? undefined : gbp(r.total), 't'); if (r.why.length) t.appendChild(el('span', '\u2717', 'no')); tr.appendChild(t); T.appendChild(tr);
    });
  }
  Object.keys(NUMS).forEach(function (k) { $(NUMS[k]).addEventListener('input', draw); });
  Object.keys(BOOLS).forEach(function (k) {
    var g = $(BOOLS[k]);
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      draw();
    });
  });
  draw();
})();
