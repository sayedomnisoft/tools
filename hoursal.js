/* Hourly to salary calculator. All sums run here, in the browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, T = $('calculator'); if (!T) return;
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var CUR = Z === 'Asia/Singapore' ? 'S$' : Z === 'Europe/London' ? '£' : /^Europe\/(Zurich|Warsaw|Prague|Budapest|Stockholm|Oslo|Copenhagen|Istanbul|Moscow|Kiev|Kyiv|Bucharest|Belgrade)$/.test(Z) ? '' : /^Europe\//.test(Z) ? '€' : /^Asia\/(Kolkata|Calcutta)$/.test(Z) ? '₹' : /^Asia\/(Kuala_Lumpur|Kuching)$/.test(Z) ? 'RM' : Z === 'Asia/Manila' ? '₱' : Z === 'Asia/Hong_Kong' ? 'HK$' : Z === 'Africa/Johannesburg' ? 'R' : '$';
  var PAGE = 'https://tools.gantry.work/hourly-to-salary-calculator.html', MAXM = 999999999999;
  var used = {};
  function ev(n, p) { try { window.gtag && gtag('event', n, p); } catch (e) {} }
  function once(m) { if (!used[m]) { used[m] = 1; ev('hs_use', { mode: m }); } }
  function num(v) { var s = String(v).replace(/[,\s]/g, ''); if (CUR) s = s.split(CUR).join(''); s = s.replace(/^[$£€]/, ''); return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? +s : null; }
  function r2(v) { if (Math.abs(v) >= 1e12) return Math.round(v); var x = Math.round(Math.abs(v) * 100 + 1e-7) / 100; return v < 0 && x ? -x : x; }
  function nf(v) { var x = Math.abs(r2(v)), whole = Math.abs(x - Math.round(x)) < 1e-9; return x.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }); }
  function cash(v) { return (r2(v) < 0 ? '-' : '') + CUR + nf(v); }
  function plain(v) { return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function put(id, t) { $(id).textContent = t; }
  function big(el, t) { el.textContent = t; el.className = 'hs-big' + (t.length > 14 ? ' xl' : t.length > 8 ? ' long' : ''); }
  function fail(e, out, msg) { $(e).hidden = !msg; put(e, msg); $(out).hidden = !!msg; return !!msg; }
  /* each reader returns the number, or throws the sentence to show */
  function read(id, what, kind, empty) {
    var s = $(id).value.trim(), v;
    if (s === '' && empty !== undefined) return empty;
    if (s === '') throw 'Type ' + what + '.';
    v = num(s);
    if (v === null) throw 'Type numbers only for ' + what + ', for example 25 or 1,250.50.';
    if (kind === 'money' && v > MAXM) throw 'That number is too big for this page.';
    if (kind === 'hours' && v > 168) throw 'A week has only 168 hours. Type the hours of one week, for example 40.';
    if (kind === 'hours' && v === 0 && empty === undefined) throw 'Type hours above 0.';
    if (kind === 'weeks' && (v > 53 || v === 0)) throw 'Type paid weeks a year, above 0 and at most 53. A year has 52 weeks and a day or two.';
    if (kind === 'days' && (v > 7 || v === 0)) throw 'Type days a week, above 0 and at most 7.';
    if (kind === 'people' && (v < 1 || v > 1000000 || v !== Math.floor(v))) throw 'Type the number of people as a whole number from 1 to 1,000,000.';
    return v;
  }
  function run(e, out, f) { try { var r = f(); fail(e, out, ''); return r; } catch (x) { if (typeof x !== 'string') throw x; fail(e, out, x); return null; } }

  var A = null, B = null, C = null, D = null;
  function drawA() {
    A = run('hsEa', 'hsOutA', function () {
      var r = read('hsR', 'the pay per hour', 'money'), h = read('hsH', 'the hours a week', 'hours'), w = read('hsW', 'the paid weeks', 'weeks'),
          o = read('hsO', 'the overtime hours', 'hours', 0), x = o ? read('hsX', 'what overtime pays', 'money') : 0, d = read('hsD', 'the days a week', 'days');
      if (h + o > 168) throw 'A week has only 168 hours. Your hours and overtime together are more.';
      if (x > 10) throw 'Overtime pays x is a multiplier, for example 1.5 or 2. Type 10 or less.';
      var wk = r * h + r * x * o, y = wk * w;
      var sum = o ? '(' + cash(r) + ' x ' + plain(h) + ' + ' + cash(r) + ' x ' + plain(x) + ' x ' + plain(o) + ') x ' + plain(w) + ' = ' + cash(y) : cash(r) + ' x ' + plain(h) + ' x ' + plain(w) + ' = ' + cash(y);
      big($('hsY'), cash(y)); put('hsSa', sum);
      put('hsMo', cash(y / 12)); put('hsSm', cash(y / 24)); put('hs2w', cash(y / 26)); put('hsWk', cash(wk)); put('hsDy', cash(wk / d));
      return { r: r, h: h, w: w, o: o, x: x, d: d, y: y, wk: wk, sum: sum };
    });
  }
  var PER = { y: ['a year', 1], m: ['a month', 12], f: ['every two weeks', 26], w: ['a week', 0] };
  function drawB() {
    B = run('hsEb', 'hsOutB', function () {
      var p = read('hsP', 'the salary or pay', 'money'), per = $('hsPer').value, h = read('hsH2', 'the hours a week', 'hours'), w = read('hsW2', 'the paid weeks', 'weeks');
      var times = per === 'w' ? w : PER[per][1], y = p * times, hr = y / (h * w);
      var sum = cash(p) + (per === 'y' ? '' : ' x ' + plain(times)) + ' / (' + plain(h) + ' x ' + plain(w) + ') = ' + cash(hr);
      big($('hsHr'), cash(hr)); put('hsSb', sum);
      var a = null, s = $('hsA').value.trim(), av = num(s);
      if (s === '') put('hsRr', '-');
      else if (av === null || av === 0 || av > 168) put('hsRr', av > 168 ? 'Max 168 hours' : 'Check hours');
      else { a = av; put('hsRr', cash(y / (a * w))); }
      $('hsRr').style.fontSize = $('hsRr').textContent.length > 9 ? '22px' : '';
      return { p: p, per: per, h: h, w: w, y: y, hr: hr, a: a, sum: sum };
    });
  }
  function offer(k, hourly, days) {
    var n = 'offer ' + k, p = read('hs' + k + 'p', 'the pay of ' + n, 'money'), at = read('hs' + k + 'h', 'the hours of ' + n, 'hours'), l = +$('hs' + k + 'l').value,
        w = read('hs' + k + 'w', 'the paid weeks of ' + n, 'weeks'), b = read('hs' + k + 'b', 'the bonus of ' + n, 'money', 0);
    var worked = at - l * days / 60;
    if (worked <= 0) throw 'In offer ' + k + ' lunch takes all the hours at work. Check the hours.';
    var y = (hourly ? p * worked * w : p) + b;
    return { y: y, hy: worked * w, hr: y / (worked * w) };
  }
  function drawC() {
    C = run('hsEc', 'hsOutC', function () {
      var days = read('hsDays', 'the days at work', 'days'), a = offer('A', true, days), b = offer('B', false, days);
      put('hsAy', cash(a.y)); put('hsBy', cash(b.y)); put('hsAr', cash(a.hr)); put('hsBr', cash(b.hr)); put('hsAn', plain(r2(a.hy))); put('hsBn', plain(r2(b.hy)));
      var dy = r2(r2(b.y) - r2(a.y)), dh = r2(r2(b.hr) - r2(a.hr)), dn = r2(b.hy - a.hy), say = [];
      say.push(dy ? 'Offer ' + (dy > 0 ? 'B' : 'A') + ' pays ' + cash(Math.abs(dy)) + ' more a year.' : 'Both offers pay the same a year.');
      say.push(dh ? 'Offer ' + (dh > 0 ? 'B' : 'A') + ' pays ' + cash(Math.abs(dh)) + ' more for each hour of work.' : 'Both pay the same for each hour of work.');
      say.push(dn ? 'With offer ' + (dn > 0 ? 'B' : 'A') + ' you work ' + plain(Math.abs(dn)) + ' hours more a year.' : 'You work the same hours in both.');
      put('hsSay', say.join(' '));
      return { a: a, b: b, say: say.join(' ') };
    });
  }
  function drawD() {
    D = run('hsEd', 'hsOutD', function () {
      var u = read('hsUp', 'the raise per hour', 'money'), h = read('hsUh', 'the hours a week', 'hours'), w = read('hsUw', 'the paid weeks', 'weeks'), n = read('hsUn', 'the number of people', 'people');
      var y = u * h * w * n, sum = cash(u) + ' x ' + plain(h) + ' x ' + plain(w) + ' x ' + plain(n) + ' = ' + cash(y);
      put('hsUy', cash(y)); put('hsUm', cash(y / 12)); put('hsUe', cash(u * h * w)); put('hsUs', sum);
      return { y: y, sum: sum };
    });
  }

  var tab = 'a';
  function show(t, focus) {
    tab = t; ['a', 'b'].forEach(function (k) { var on = k === t, b = $('hsT' + k); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('hs' + k).hidden = !on; if (on && focus) b.focus(); });
  }
  ['a', 'b'].forEach(function (k) {
    var b = $('hsT' + k); b.addEventListener('click', function () { show(k); ev('hs_tab', { tab: k }); });
    b.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(k === 'a' ? 'b' : 'a', true); } });
  });
  function all() { drawA(); drawB(); drawC(); drawD(); }
  function on(ids, f, mode) { ids.forEach(function (i) { var el = $(i); el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { f(); once(mode); }); }); }
  $('hsCur').value = CUR;
  $('hsCur').addEventListener('input', function () { CUR = this.value.trim().slice(0, 4); all(); });
  on(['hsR', 'hsH', 'hsW', 'hsO', 'hsX', 'hsD'], drawA, 'hourly');
  on(['hsP', 'hsPer', 'hsH2', 'hsW2', 'hsA'], drawB, 'salary');
  on(['hsDays', 'hsAp', 'hsAh', 'hsAl', 'hsAw', 'hsAb', 'hsBp', 'hsBh', 'hsBl', 'hsBw', 'hsBb'], drawC, 'compare');
  on(['hsUp', 'hsUh', 'hsUw', 'hsUn'], drawD, 'raise');

  function link() {
    var q = [], add = function (k, id) { var v = num($(id).value); if (v !== null) q.push(k + '=' + v); };
    if (tab === 'a') { q.push('m=h'); add('r', 'hsR'); add('h', 'hsH'); add('w', 'hsW'); add('o', 'hsO'); add('x', 'hsX'); add('d', 'hsD'); }
    else { q.push('m=s'); add('p', 'hsP'); q.push('per=' + $('hsPer').value); add('h', 'hsH2'); add('w', 'hsW2'); add('a', 'hsA'); }
    return PAGE + '#' + q.join('&');
  }
  function text() {
    if (tab === 'a') return A ? A.sum + ' a year, before tax.\nPer month ' + cash(A.y / 12) + ', twice a month ' + cash(A.y / 24) + ', every two weeks ' + cash(A.y / 26) + ', week of work ' + cash(A.wk) + ', day ' + cash(A.wk / A.d) + '.\n' + link() : '';
    return B ? cash(B.p) + ' ' + PER[B.per][0] + ' is ' + cash(B.hr) + ' an hour before tax (' + plain(B.h) + ' hours, ' + plain(B.w) + ' weeks).' + (B.a ? ' With ' + plain(B.a) + ' hours really worked: ' + cash(B.y / (B.a * B.w)) + ' an hour.' : '') + '\n' + link() : '';
  }
  function copy(t, btn, label, what) {
    if (!t) return;
    var done = function (ok) { btn.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(function () { btn.textContent = label; }, 1500); };
    try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    ev('hs_copy', { what: what });
  }
  $('hsCp').addEventListener('click', function () { copy(text(), this, 'Copy the result', 'result'); });
  $('hsLink').addEventListener('click', function () { if ((tab === 'a' && A) || (tab === 'b' && B)) copy(link(), this, 'Copy a link with these numbers', 'link'); });
  $('hsCp2').addEventListener('click', function () { if (C) copy('Offer A: ' + cash(C.a.y) + ' a year, ' + cash(C.a.hr) + ' per hour of work.\nOffer B: ' + cash(C.b.y) + ' a year, ' + cash(C.b.hr) + ' per hour of work.\n' + C.say + '\nBefore tax. ' + PAGE, this, 'Copy the comparison', 'compare'); });
  $('hsCp3').addEventListener('click', function () { if (D) copy('A raise: ' + D.sum + ' extra pay a year, before payroll taxes and insurance.\n' + PAGE, this, 'Copy the result', 'raise'); });
  [].forEach.call(document.querySelectorAll('.cx-c'), function (b) {
    b.addEventListener('click', function () { var s = b.querySelector('span'); var done = function (ok) { s.textContent = ok ? 'Copied' : 'Select it'; setTimeout(function () { s.textContent = 'Copy'; }, 1500); }; try { navigator.clipboard.writeText(b.getAttribute('data-c')).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } ev('hs_copy', { what: 'formula' }); });
  });
  var dl = $('hsDl'); if (dl) dl.addEventListener('click', function () { ev('hs_download', { file: 'xlsx' }); });
  /* numbers come in after the # and are taken out of the address at once (see the script in the head) */
  function fromHash(h) {
    if (h === '#salary-to-hourly') { show('b'); return true; }
    if (!h || h.indexOf('=') < 0) return false;
    var q = {}; h.slice(1).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) q[p.slice(0, i)] = p.slice(i + 1).slice(0, 20); });
    var set = function (k, id) { if (q[k] !== undefined && num(q[k]) !== null) $(id).value = q[k]; };
    if (q.m === 's') { set('p', 'hsP'); if (PER.hasOwnProperty(q.per)) $('hsPer').value = q.per; set('h', 'hsH2'); set('w', 'hsW2'); $('hsA').value = ''; set('a', 'hsA'); show('b'); }
    else if (q.m === 'h') { set('r', 'hsR'); set('h', 'hsH'); set('w', 'hsW'); $('hsO').value = ''; set('o', 'hsO'); set('x', 'hsX'); set('d', 'hsD'); if (num($('hsO').value)) $('hsFold').open = true; show('a'); }
    else return false;
    return true;
  }
  show('a'); var came = fromHash(window.__hsHash || location.hash); all();
  if (came) T.scrollIntoView();
  window.addEventListener('hashchange', function () { var x = location.hash; if (x.indexOf('=') > 0) history.replaceState(null, '', location.pathname + location.search); if (fromHash(x)) { all(); T.scrollIntoView(); } });
})();
