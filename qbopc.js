/* QuickBooks Online plan and cost calculator (30 Dec 2026). The prices come from the JSON in the page (build_qbopc.py, F). Money in cents. */
(function () {
  var $ = function (i) { return document.getElementById(i); };
  if (!$('qpData')) return;
  var F = JSON.parse($('qpData').textContent);
  var NUMS = { inv: 'qpInv', users: 'qpUsr', banks: 'qpBnk', pay: 'qpPay' };
  var BOOLS = { acct: 'qpAcc', stock: 'qpStk', proj: 'qpPro', budget: 'qpBud' };
  var CHECK = $('qpChk').textContent;
  function n(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function usd(c) { var p = c % 100; return '$' + n(Math.floor(c / 100)) + (p ? '.' + (p < 10 ? '0' : '') + p : ''); }
  function off(c) { return c - Math.floor((c * F.offPct + 50) / 100); }
  function join(a) { return a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function people(k) { return k === 1 ? '1 person' : n(k) + ' people'; }
  function payCost(i, k) { var q = F.payroll[i]; return k ? q.base + q.each * k : 0; }
  function whyNot(p, x) {
    var r = [];
    if (x.users > p.users) r.push('has ' + p.users + ' user' + (p.users > 1 ? 's' : '') + ' only');
    if (x.acct && !p.acct) r.push('has no accountant access');
    if (p.inv !== null && x.inv > p.inv) r.push('stops at ' + p.inv + ' invoices a month');
    if (p.banks !== null && x.banks > p.banks) r.push('connects ' + p.banks + ' bank or card account' + (p.banks > 1 ? 's' : '') + ' only');
    if (x.stock && !p.more) r.push('has no inventory');
    if (x.proj && !p.more) r.push('has no project profitability');
    if (x.budget && !p.more) r.push('has no budgets');
    return r;
  }
  function bill(p, x) {
    var L = [[p.name + ' plan', p.price]], q = F.payroll[0];
    if (x.pay) L.push([q.name + ', monthly fee', q.base], ['Payroll, ' + people(x.pay) + ' x ' + usd(q.each), q.each * x.pay]);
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
    var x = read(), top = $('qpPlan');
    function head(plan, price, per, first, year) { top.textContent = plan; $('qpPrice').textContent = price; $('qpPer').textContent = per; $('qpFirst').textContent = first; $('qpYear').textContent = year; }
    $('qpE').hidden = !x.bad; $('qpOut').hidden = !!x.bad;
    if (x.bad) { $('qpE').textContent = x.bad; head('Check your numbers', '', '', 'See the note next to the boxes.', ''); return; }
    var rows = F.plans.map(function (p, i) {
      var L = bill(p, x), t = L.reduce(function (a, l) { return a + l[1]; }, 0), first = t - p.price + off(p.price);
      return { p: p, i: i, why: whyNot(p, x), lines: L, total: t, first: first, year: first * F.offMonths + t * (12 - F.offMonths) };
    });
    var ok = rows.filter(function (r) { return !r.why.length; }), best = ok[0], nxt = ok[1];
    var B = $('qpBill'); B.textContent = '';
    if (best) {
      head(best.p.name, usd(best.total), 'a month, full price', usd(best.first) + ' a month for the first 3 months.', usd(best.year) + ' in the first 12 months.');
      best.lines.forEach(function (l) { var li = el('li'); li.appendChild(el('span', l[0])); li.appendChild(el('b', usd(l[1]))); B.appendChild(li); });
      var b = rows[best.i - 1];
      $('qpWhy').textContent = b ? b.p.name + ' is not enough: it ' + join(b.why) + '.' : 'The Free plan covers what you typed, so the software costs $0. Intuit says: "Not a trial. Just free."';
      $('qpNext').textContent = nxt ? 'Next plan up: ' + nxt.p.name + ', ' + usd(nxt.total) + ' a month at full price, ' + usd(nxt.total - best.total) + ' more. It adds ' + nxt.p.adds + '.' : 'This is the biggest QuickBooks Online plan.';
    } else {
      var max = F.plans[F.plans.length - 1].users;
      head('No plan', '', '', 'The biggest plan has ' + max + ' users.', '');
      $('qpWhy').textContent = 'No QuickBooks Online plan covers this: Advanced has ' + max + ' users only.'; $('qpNext').textContent = '';
    }
    B.hidden = !best; document.querySelector('.qp-h').hidden = !best;
    $('qpChk').textContent = CHECK; $('qpChk').hidden = !(best && x.pay && !best.p.acct);
    var o = F.payOffer, pn = $('qpPn'); pn.hidden = !(best && x.pay);
    pn.textContent = x.pay ? 'Payroll is counted at the full price for every month. Intuit\'s offer showed ' + usd(o.base) + ' a month and ' + usd(o.each) + ' per employee for ' + o.months + ' months. For your team, Premium would be ' + usd(payCost(1, x.pay)) + ' a month and Elite ' + usd(payCost(2, x.pay)) + '.' : '';
    var T = $('qpAll'); T.textContent = '';
    rows.forEach(function (r) {
      var tr = el('tr', undefined, best && r.i === best.i ? 'on' : ''), th = el('th', r.p.name); th.scope = 'row'; th.appendChild(el('small', 'plan ' + usd(r.p.price))); tr.appendChild(th);
      var td = el('td'); td.appendChild(r.why.length ? el('span', 'No: it ' + join(r.why) + '.', 'no') : el('span', '\u2713 Covers it', 'yes')); tr.appendChild(td);
      var t = el('td', r.why.length ? undefined : usd(r.total), 't'); if (r.why.length) t.appendChild(el('span', '\u2717', 'no')); tr.appendChild(t); T.appendChild(tr);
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
