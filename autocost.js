/* Automation platform cost: n8n vs Make vs Zapier. Prices read 22 Dec 2026 (see the page's source list).
   Runs in the browser; also loaded by node when the page is built, so the worked examples use the same sums. */
(function (root) {
  'use strict';
  var EUR_USD = 1.0707; // European Central Bank reference rate, 21 Dec 2026
  // Zapier Professional, US$ a month: [tasks, billed yearly, billed monthly]
  var ZAP = [[750, 19.99, 29.99], [1500, 39, 58.5], [2000, 49, 73.5], [5000, 89, 133.5], [10000, 129, 193.5], [20000, 189, 283.5], [50000, 289, 433.5], [100000, 489, 733.5], [200000, 769, 1149], [300000, 1069, 1599], [400000, 1269, 1899], [500000, 1499, 2199], [750000, 1999, 2999], [1000000, 2199, 3299], [1500000, 2999, 4499], [1750000, 3199, 4799], [2000000, 3389, 5099]];
  // Make Core, US$ a month: [credits, billed yearly, billed monthly]
  var MAKE = [[10000, 9, 10.59], [20000, 16, 18.82], [40000, 29, 34.12], [80000, 55, 64.71], [150000, 99, 116.47]];
  // n8n Cloud, EUR a month: [executions, billed yearly, billed monthly, plan]
  var N8N = [[2500, 20, 24, 'Starter'], [10000, 50, 60, 'Pro'], [50000, 120, 144, 'Pro, 50,000 runs']];

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function usd(n) { return 'US$' + (n % 1 ? n.toFixed(2) : n.toLocaleString('en-US')); }
  function pick(t, n) { for (var i = 0; i < t.length; i++) if (t[i][0] >= n) return t[i]; return null; }

  function calc(o) {
    var runs = Math.max(0, Math.round(o.runs || 0)), steps = Math.max(1, Math.round(o.steps || 1)), wf = Math.max(1, Math.round(o.wf || 1));
    var yr = o.billing !== 'month', col = yr ? 1 : 2;
    var total = runs * wf, tasks = total * steps, credits = total * (steps + 1), out = [], t;

    var z = { key: 'zapier', name: 'Zapier', uses: fmt(tasks) + ' tasks' };
    if (tasks <= 100 && steps <= 1 && !o.premium) { z.cost = 0; z.plan = 'Free plan'; }
    else if ((t = pick(ZAP, tasks))) {
      z.cost = t[col]; z.plan = 'Professional, ' + fmt(t[0]) + ' tasks';
      if (tasks <= 100) z.note = o.premium ? 'Premium apps and webhooks need a paid plan.' : 'The free plan allows one action per Zap only.';
    } else { z.cost = null; z.plan = 'Above 2,000,000 tasks: contact Zapier'; }
    out.push(z);

    var m = { key: 'make', name: 'Make', uses: fmt(credits) + ' credits' };
    if (credits <= 1000 && wf <= 2) { m.cost = 0; m.plan = 'Free plan'; m.note = 'Free scenarios check no more often than every 15 minutes.'; }
    else if ((t = pick(MAKE, credits))) {
      m.cost = t[col]; m.plan = 'Core, ' + fmt(t[0]) + ' credits';
      if (credits <= 1000) m.note = 'The free plan allows 2 active scenarios only.';
      else if (t[0] > 10000 || !yr) m.note = 'This price was last read in September 2026. Check it on Make before you buy.';
    } else { m.cost = null; m.plan = 'Above 150,000 credits: not priced here'; m.note = 'Check the larger tiers on Make.'; }
    out.push(m);

    var n = { key: 'n8ncloud', name: 'n8n Cloud', uses: fmt(total) + ' executions' };
    if ((t = pick(N8N, total))) {
      n.eur = t[col]; n.cost = Math.round(t[col] * EUR_USD * 100) / 100; n.plan = t[3];
      n.note = '€' + t[col] + ' on n8n\'s page, converted to US dollars.';
    } else { n.cost = null; n.plan = 'Above 50,000 runs: Enterprise, contact n8n'; }
    out.push(n);

    var s = { key: 'n8nself', name: 'n8n on your own server', uses: fmt(total) + ' executions, no limit set by n8n' };
    if (o.selfhost) {
      s.cost = total <= 10000 ? 12 : total <= 100000 ? 24 : 48;
      s.plan = 'Community Edition, ' + (s.cost === 12 ? '2 GB' : s.cost === 24 ? '4 GB' : '8 GB') + ' server';
      s.note = 'Server estimate only. Your time for updates, backups and fixes is not included.';
    } else { s.cost = null; s.off = true; s.plan = 'Left out: you chose no self-hosting'; }
    out.push(s);

    var priced = out.filter(function (x) { return x.cost !== null; });
    var min = priced.length ? Math.min.apply(null, priced.map(function (x) { return x.cost; })) : null;
    out.forEach(function (x) {
      x.best = x.cost !== null && x.cost === min;
      x.price = x.cost === null ? (x.off ? 'Not compared' : 'Quote needed') : (x.key === 'n8ncloud' ? 'about ' : '') + usd(x.cost);
    });
    var best = out.filter(function (x) { return x.best; });
    var hosted = priced.filter(function (x) { return x.key !== 'n8nself'; }).sort(function (a, b) { return a.cost - b.cost; })[0];
    var verdict = best.length ? 'Cheapest: ' + best.map(function (x) { return x.name; }).join(' and ') + (min === 0 ? ', free' : ', ' + best[0].price + ' a month') : 'No list price for this volume';
    if (best.length && best[0].key === 'n8nself' && hosted) verdict += '. Cheapest without a server: ' + hosted.name + ', ' + hosted.price;
    return { runs: total, tasks: tasks, credits: credits, steps: steps, list: out, verdict: verdict };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = calc; return; }

  var $ = function (id) { return document.getElementById(id); }, sent = false;
  function read() {
    return { runs: +$('runs').value, steps: +$('steps').value, wf: +$('wf').value, premium: $('premium').value === 'yes', selfhost: $('selfhost').value === 'yes', billing: $('billing').value };
  }
  function draw(user) {
    var r = calc(read());
    $('verdict').textContent = r.verdict;
    $('volume').textContent = 'A month of ' + fmt(r.runs) + ' runs with ' + fmt(r.steps) + (r.steps === 1 ? ' step' : ' steps') + ' each.';
    $('cards').innerHTML = r.list.map(function (x) {
      return '<div class="ac-card' + (x.best ? ' best' : '') + (x.cost === null ? ' dim' : '') + '">' + (x.best ? '<span class="ac-tag">Cheapest</span>' : '') +
        '<h3>' + x.name + '</h3><p class="ac-price">' + x.price + (x.cost ? '<small> a month</small>' : '') + '</p>' +
        '<p class="ac-uses">' + x.uses + '</p><p class="ac-plan">' + x.plan + '</p>' + (x.note ? '<p class="ac-note">' + x.note + '</p>' : '') + '</div>';
    }).join('');
    if (user && !sent) { sent = true; try { gtag('event', 'autocost_calc_used'); } catch (e) {} }
  }
  ['runs', 'steps', 'wf', 'premium', 'selfhost', 'billing'].forEach(function (id) {
    $(id).addEventListener('input', function () { draw(true); });
    $(id).addEventListener('change', function () { draw(true); });
  });
  document.querySelectorAll('[data-ex]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-ex').split(',');
      $('runs').value = v[0]; $('steps').value = v[1]; $('wf').value = v[2]; $('premium').value = v[3];
      draw(true);
    });
  });
  draw(false);
})(this);
