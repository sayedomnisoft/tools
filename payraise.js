/* Pay raise calculator. All sums run here, in the browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }; if (!$('calculator')) return;
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var CUR = Z === 'Asia/Singapore' ? 'S$' : Z === 'Europe/London' ? '£' : /^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Helsinki|Athens|Luxembourg|Tallinn|Riga|Vilnius|Ljubljana|Bratislava|Malta)$/.test(Z) ? '€' : '$';
  var PAGE = 'https://tools.gantry.work/pay-raise-calculator.html', MAX = 999999999999, SSR = 6.2 / 100, MEDR = 1.45 / 100, BASE = 192300;
  var UNITS = ['h', 'w', 'f', 's', 'm', 'y'], NAMES = { h: 'an hour', w: 'a week', f: 'every two weeks', s: 'a half month', m: 'a month', y: 'a year' }, SHORT = { h: 'hour', w: 'week', f: '2 weeks', s: 'half month', m: 'month', y: 'year' };
  var CHECK = { '52': 'w', '26': 'f', '24': 's', '12': 'm' };
  var used = {}, mode = 'p', R = null, K = null, C = null;
  function ev(n, p) { try { window.gtag && gtag('event', n, p); } catch (e) {} }
  function once(m) { if (!used[m]) { used[m] = 1; ev('pr_use', { mode: m }); } }
  function num(v) { var s = String(v).replace(/[,\s%]/g, '').replace(/S\$|[$£€]/, '').replace(/^\+/, ''); return /^-?(\d+(\.\d*)?|\.\d+)$/.test(s) ? +s : null; }
  function r2(v) { if (Math.abs(v) >= 1e13) return Math.round(v); var x = Math.round(Math.abs(v) * 100 + 1e-7) / 100; return v < 0 && x ? -x : x; }
  function fmt(v, keep, sym) { var x = r2(v), a = Math.abs(x), whole = Math.abs(a - Math.round(a)) < 1e-9; return (x < 0 ? '-' : '') + sym + a.toLocaleString('en-US', { minimumFractionDigits: whole && !keep ? 0 : 2, maximumFractionDigits: 2 }); }
  function cash(v) { return fmt(v, false, CUR); }
  function ucash(k, v) { return fmt(v, k === 'h' || k === 'w', CUR); }
  function plus(v, s) { return (r2(v) > 0 ? '+' : '') + s; }
  function plain(v) { return r2(v).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function put(id, t) { $(id).textContent = t; }
  function fail(e, out, msg) { $(e).hidden = !msg; put(e, msg); $(out).hidden = !!msg; }
  function read(id, what, kind) {
    var s = $(id).value.trim(), v;
    if (s === '') throw 'Type ' + what + '.';
    v = num(s);
    if (v === null) throw 'Type numbers only for ' + what + ', for example 25 or 1,250.50.';
    if (v < 0 && kind !== 'change') throw 'Type ' + what + ' as 0 or more.';
    if (Math.abs(v) > MAX) throw 'That number is too big for this page.';
    if (kind === 'hours' && (v > 168 || v === 0)) throw 'Type hours a week, above 0 and at most 168.';
    if (kind === 'weeks' && (v > 53 || v === 0)) throw 'Type weeks a year, above 0 and at most 53.';
    if (kind === 'people' && (v < 1 || v > 1000000 || v !== Math.floor(v))) throw 'Type the number of people as a whole number from 1 to 1,000,000.';
    return v;
  }
  function run(e, out, f) { try { var r = f(); fail(e, out, ''); return r; } catch (x) { if (typeof x !== 'string') throw x; fail(e, out, x); return null; } }
  /* the one calculation, the same as yearly() and split() in build_payraise.py */
  function yearly(p, per, h, w) { return p * { h: h * w, w: w, f: w / 2, s: 24, m: 12, y: 1 }[per]; }
  function split(y, h, w) { return { h: y / (h * w), w: y / w, f: y * 2 / w, s: y / 24, m: y / 12, y: y }; }
  function diff(a, b) { return r2(r2(b) - r2(a)); }
  // one line, always: the number gets smaller until it fits its box (S$ and large yearly sums on a phone)
  function fit(el) { var s = el.style; s.fontSize = s.whiteSpace = s.overflowWrap = ''; var f = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > el.clientWidth && f > 14) { f -= 1; s.fontSize = f + 'px'; } if (el.scrollWidth > el.clientWidth) { s.whiteSpace = 'normal'; s.overflowWrap = 'anywhere'; } }
  function size(el, t, base) { el.textContent = t; el.className = base + (t.length > 16 ? ' xl' : t.length > 9 ? ' long' : ''); fit(el); }
  window.addEventListener('resize', function () { document.querySelectorAll('.pr-big, .pr-mid').forEach(fit); });

  var draw;
  function labels(per) {
    document.querySelector('label[for=prAmt]').textContent = 'Raise amount, per ' + SHORT[per];
    document.querySelector('label[for=prNew]').textContent = 'New pay, per ' + SHORT[per];
  }
  draw = function () {
    var per = $('prPer').value, base = null; labels(per);
    R = run('prE', 'prOut', function () {
      var pay = read('prPay', 'your pay now'), h = read('prH', 'the hours a week', 'hours'), w = read('prW', 'the weeks a year', 'weeks'), now, p = null;
      base = { pay: pay, per: per, h: h, w: w };
      if (pay === 0) throw 'Type your pay now, above 0.';
      if (mode === 'p') { p = read('prPct', 'the raise in percent', 'change'); if (p < -100) throw 'A pay cut cannot be more than 100 percent.'; if (p > 100000) throw 'Type a percent of 100,000 or less.'; now = pay * (100 + p) / 100; }
      else if (mode === 'a') { var a = read('prAmt', 'the raise amount', 'change'); now = pay + a; if (now < 0) throw 'A pay cut cannot be more than your pay.'; p = a / pay * 100; }
      else { now = read('prNew', 'the new pay'); p = (now - pay) / pay * 100; }
      var o = split(yearly(pay, per, h, w), h, w), n = split(yearly(now, per, h, w), h, w), d = {};
      UNITS.forEach(function (k) { d[k] = diff(o[k], n[k]); put('prO' + k, ucash(k, o[k])); put('prN' + k, ucash(k, n[k])); put('prD' + k, plus(d[k], ucash(k, d[k]))); });
      var ck = CHECK[$('prPaid').value], c = d[ck], down = now < pay;
      put('prK', down ? 'This pay cut takes a year, before taxes' : 'The raise adds a year, before taxes');
      size($('prBig'), plus(d.y, cash(d.y)), 'pr-big'); size($('prChk'), plus(c, cash(c)), 'pr-mid');
      var say = 'A ' + plain(Math.abs(p)) + '% ' + (down ? 'pay cut' : 'raise') + ': ' + ucash('h', o.h) + ' to ' + ucash('h', n.h) + ' an hour.';
      put('prSay', say);
      return { pay: pay, now: now, per: per, h: h, w: w, p: p, o: o, n: n, d: d, check: c, say: say, down: down };
    });
    mine(base);
  };
  function mine(b) {
    var box = $('table'); if (!b || !b.pay) { box.hidden = true; return; } box.hidden = false;
    var o = split(yearly(b.pay, b.per, b.h, b.w), b.h, b.w), ck = CHECK[$('prPaid').value], rows = '';
    [2, 3, 4, 5, 6, 8, 10].forEach(function (p) {
      var n = split(yearly(b.pay * (100 + p) / 100, b.per, b.h, b.w), b.h, b.w);
      rows += '<tr><th scope="row">' + p + '%</th><td>' + ucash('h', n.h) + '</td><td>' + cash(n.y) + '</td><td><b>+' + cash(diff(o.y, n.y)) + '</b></td><td>+' + cash(diff(o[ck], n[ck])) + '</td></tr>';
    });
    $('prT').tBodies[0].innerHTML = rows;
    put('prTs', 'For your pay now of ' + ucash(b.per, b.pay) + ' ' + NAMES[b.per] + ', ' + plain(b.h) + ' hours a week, ' + plain(b.w) + ' weeks a year. Before taxes. It changes when you type above.');
  }
  function keep() {
    K = run('prE2', 'prOut2', function () {
      var a = read('prThen', 'your pay then'), b = read('prNow', 'your pay now');
      if (a === 0) throw 'Type your pay then, above 0.';
      var rose = (b - a) / a * 100, verb = rose < 0 ? 'fell ' : 'rose ', s = $('prInf').value.trim();
      if (s === '') { $('prKn').hidden = true; put('prKeep', 'Your pay ' + verb + plain(Math.abs(rose)) + '%. Type the price rise to see if it kept up.'); return { rose: rose }; }
      var i = read('prInf', 'the price rise', 'change'); if (i <= -100 || i > 100000) throw 'Type a price rise above -100 and at most 100,000 percent.';
      var need = a * (100 + i) / 100, gap = diff(need, b), real = (b / need - 1) * 100;
      $('prKn').hidden = false; put('prNeed', cash(need)); put('prGap', gap ? cash(Math.abs(gap)) + (gap > 0 ? ' ahead' : ' behind') : 'Level'); put('prReal', plus(real, plain(real)) + '%');
      var say = (gap > 0 ? 'Yes. Your pay is ahead of prices.' : gap < 0 ? 'No. Your pay is behind prices.' : 'Your pay is level with prices.') + ' Pay ' + verb + plain(Math.abs(rose)) + '%, prices ' + (i < 0 ? 'fell ' : 'rose ') + plain(Math.abs(i)) + '%.';
      put('prKeep', say);
      return { rose: rose, need: need, gap: gap, real: real };
    });
  }
  function usd(v) { return fmt(v, false, '$'); }
  function bill() {
    C = run('prE3', 'prOut3', function () {
      var pay = read('prCp1', 'the pay now per person'), r = read('prCr', 'the raise per person'), n = read('prCn', 'the number of people', 'people');
      var wg = r2(r * n), ss = r2(SSR * (Math.min(pay + r, BASE) - Math.min(pay, BASE)) * n), md = r2(MEDR * r * n), t = r2(wg + ss + md);
      put('prTot', usd(t)); put('prWg', usd(wg)); put('prSs', usd(ss)); put('prMd', usd(md));
      var say = usd(wg) + ' + ' + usd(ss) + ' + ' + usd(md) + ' = ' + usd(t) + ' a year, ' + usd(t / 12) + ' a month on average.';
      put('prSay3', say);
      return { t: t, say: say, n: n, pay: pay, r: r };
    });
  }

  function setMode(m) {
    if (m !== mode && R) {                       /* carry the same raise over to the other box */
      var to = m === 'p' ? 'prPct' : m === 'a' ? 'prAmt' : 'prNew', v = m === 'p' ? R.p : m === 'a' ? R.now - R.pay : R.now;
      $(to).value = String(r2(v));
    }
    mode = m;
    [['p', 'prPct'], ['a', 'prAmt'], ['n', 'prNew']].forEach(function (x) { var on = x[0] === m; $('prM' + x[0]).setAttribute('aria-pressed', on); $(x[1] + 'F').classList.toggle('off', !on); });
    draw();
  }
  ['p', 'a', 'n'].forEach(function (m) { $('prM' + m).addEventListener('click', function () { setMode(m); ev('pr_mode', { mode: m }); }); });
  function on(ids, f, what) { ids.forEach(function (i) { var el = $(i); el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { f(); once(what); }); }); }
  on(['prPay', 'prPer', 'prH', 'prW', 'prPct', 'prAmt', 'prNew', 'prPaid'], draw, 'raise');
  on(['prThen', 'prNow', 'prInf'], keep, 'prices');
  on(['prCp1', 'prCr', 'prCn'], bill, 'cost');
  $('prCur').value = CUR;
  $('prCur').addEventListener('change', function () { CUR = this.value; draw(); keep(); });
  $('prFill').addEventListener('click', function () {
    if (!R || R.down) { var e = $('prE3'); e.hidden = false; put('prE3', 'First type a raise in the calculator above.'); $('prOut3').hidden = true; return; }
    $('prCp1').value = plain(R.o.y); $('prCr').value = plain(R.d.y); bill();
  });
  function copy(t, btn, what) {
    var label = btn.getAttribute('data-l') || btn.textContent; btn.setAttribute('data-l', label);
    var done = function (ok) { btn.textContent = ok ? 'Copied' : 'Select the text'; setTimeout(function () { btn.textContent = label; }, 1500); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    ev('pr_copy', { what: what });
  }
  $('prCp').addEventListener('click', function () {
    if (!R) return;
    var t = R.say + '\n' + (R.down ? 'Change a year: ' : 'The raise adds a year: ') + plus(R.d.y, cash(R.d.y)) + '. Each paycheck: ' + plus(R.check, cash(R.check)) + '. Before taxes.\n';
    UNITS.forEach(function (k) { t += 'Per ' + SHORT[k] + ': ' + ucash(k, R.o[k]) + ' to ' + ucash(k, R.n[k]) + ' (' + plus(R.d[k], ucash(k, R.d[k])) + ')\n'; });
    copy(t + plain(R.h) + ' hours a week, ' + plain(R.w) + ' weeks a year.\n' + PAGE, this, 'result');
  });
  $('prCp3').addEventListener('click', function () { if (C) copy('Business cost of the raise, ' + plain(C.n) + ' people: ' + C.say + '\nUS employer Social Security 6.2% and Medicare 1.45% included. Unemployment tax, benefits and state rules not included.\n' + PAGE, this, 'cost'); });
  $('prCm1').addEventListener('click', function () { copy($('prM1').textContent, this, 'ask'); });
  $('prCm2').addEventListener('click', function () { copy($('prM2').textContent, this, 'announce'); });
  [].forEach.call(document.querySelectorAll('.cx-c'), function (b) {
    b.addEventListener('click', function () { var s = b.querySelector('span'); var done = function (ok) { s.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { s.textContent = 'Copy'; }, 1500); }; try { navigator.clipboard.writeText(b.getAttribute('data-c')).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } ev('pr_copy', { what: 'formula' }); });
  });
  draw(); keep(); bill();
})();
