/* What changes for Singapore employers on 1 January 2027 (24 Dec 2026). Data and first view come from build_jan2027.py (window.JN); the sums here must match it: node render_jan2027.cjs compares both.
   GA4: jan_tick {k, n}, jan_share {how, n}, jan_tool {tool}, jan_file {f}. */
(function () {
  'use strict';
  var J = window.JN; if (!J) return;
  var $ = function (i) { return document.getElementById(i); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ev = function (n, p) { try { if (window.gtag) window.gtag('event', n, p || {}); } catch (e) {} };
  var S = function (v, d) { return 'S$' + Number(v).toLocaleString('en-SG', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var keys = J.c.map(function (c) { return c.k; }), my = [], URL0 = 'https://tools.gantry.work/singapore-employer-changes-2027.html', used = {};
  var tool = function (t) { if (!used[t]) { used[t] = 1; ev('jan_tool', { tool: t }); } };

  /* ---- the picker ---- */
  function paint() {
    var n = my.length, on = function (k) { return !n || my.indexOf(k) > -1; };
    all('#jnList button').forEach(function (b) { b.setAttribute('aria-pressed', String(my.indexOf(b.dataset.k) > -1)); });
    $('jnAll').classList.toggle('mine', n > 0);
    all('.jn-c').forEach(function (c) { c.classList.toggle('off', !on(c.dataset.k)); });
    all('#jnDo li').forEach(function (l) { l.classList.toggle('hid', !on(l.dataset.k)); });
    all('#jnDo h3').forEach(function (h) { h.classList.toggle('hid', !all('li:not(.hid)', h.nextElementSibling).length); });
    $('jnN').innerHTML = n ? '<b>' + n + '</b> of ' + keys.length + (n === 1 ? ' touches you' : ' touch you') : 'Tick what you have in your business';
    $('jnSee').hidden = !n; $('jnSee').textContent = n === 1 ? 'See it' : 'See my ' + n;
    $('jnDoT').textContent = n ? 'Your list: do this first' : 'Do this first';
    var h = n ? '#my=' + my.join(',') : ''; try { if (n || /^#my=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
  }
  function setMy(a) { my = keys.filter(function (k) { return a.indexOf(k) > -1; }); paint(); }
  $('jnList').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k, i = my.indexOf(k);
    if (i > -1) my.splice(i, 1); else my.push(k); setMy(my); ev('jan_tick', { k: k, n: my.length });
  });
  $('jnAll').addEventListener('click', function (e) { var b = e.target.closest('.jn-op'); if (b) { b.parentNode.classList.remove('off'); b.parentNode.querySelector('h2').setAttribute('tabindex', '-1'); b.parentNode.querySelector('h2').focus({ preventScroll: true }); } });
  $('jnSee').addEventListener('click', function () { var c = document.querySelector('.jn-c:not(.off)'); if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });

  /* ---- share ---- */
  function mine() { return J.c.filter(function (c) { return !my.length || my.indexOf(c.k) > -1; }); }
  function link(src) { return URL0 + '?utm_source=' + src + '&utm_medium=share&utm_campaign=jan2027' + (my.length ? '#my=' + my.join(',') : ''); }
  function text(src) {
    var m = mine(); return '1 January 2027: ' + (my.length ? m.length + (m.length === 1 ? ' change touches us' : ' changes touch us') : 'what changes for Singapore employers') + '\n\n' + m.map(function (c, i) { return (i + 1) + '. ' + c.s; }).join('\n') + '\n\nFigures and calculators: ' + link(src);
  }
  $('jnWa').addEventListener('click', function () { ev('jan_share', { how: 'whatsapp', n: my.length }); window.open('https://wa.me/?text=' + encodeURIComponent(text('whatsapp')), '_blank', 'noopener'); });
  $('jnCopy').addEventListener('click', function () {
    var b = this, t = text('copy'), old = b.dataset.t || (b.dataset.t = b.textContent), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = old; }, 1800); }; ev('jan_share', { how: 'copy', n: my.length });
    var fall = function () { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) {} a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fall); else fall();
  });
  function sheet() {
    var p = $('jnPrint') || document.body.appendChild(Object.assign(document.createElement('section'), { id: 'jnPrint' })), m = mine(), td = function (a) { return '<tr>' + a.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; };
    p.innerHTML = '<h1>1 January 2027: ' + (my.length ? 'our list' : 'what changes for employers') + '</h1><p>' + (my.length ? m.length + ' of the 9 changes touch us.' : 'The nine changes.') + ' Figures from the official pages, read 24 December 2026.</p>' +
      '<table><tr><th>What</th><th>Until 31 Dec 2026</th><th>From 1 Jan 2027</th></tr>' + m.map(function (c) { return td([c.t, c.o, '<b>' + c.n + '</b>']); }).join('') + '</table><h2>Do this first</h2><ul>' + all('#jnDo li:not(.hid) button span:last-child').map(function (s) { return '<li><span>' + s.innerHTML + '</span></li>'; }).join('') +
      '</ul><p class="f">A summary, not legal advice. Check the official page before you act. Sources and calculators: tools.gantry.work/singapore-employer-changes-2027.html</p>'; return p;
  }
  window.addEventListener('beforeprint', sheet);
  $('jnPr').addEventListener('click', function () { ev('jan_share', { how: 'print', n: my.length }); sheet(); window.print(); });
  all('[data-f]').forEach(function (a) { a.addEventListener('click', function () { ev('jan_file', { f: a.dataset.f }); }); });

  /* ---- to-do ticks stay on this device ---- */
  var done = []; try { done = JSON.parse(localStorage.getItem('jn27') || '[]'); } catch (e) {}
  all('#jnDo button').forEach(function (b, i) {
    b.setAttribute('aria-pressed', String(done.indexOf(i) > -1));
    b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true', k = done.indexOf(i); b.setAttribute('aria-pressed', String(on)); if (on) done.push(i); else done.splice(k, 1); try { localStorage.setItem('jn27', JSON.stringify(done)); } catch (e) {} });
  });
  (function () { var ms = Date.UTC(2026, 11, 31, 16) - Date.now(), d = Math.ceil(ms / 864e5), p = $('jnLeft'); p.hidden = false; if (ms <= 0) { p.textContent = 'due now'; p.className = 'jn-pill late'; $('jnBy').textContent = 'Was due by 31 December 2026'; } else p.textContent = d === 1 ? 'last day' : d > 60 ? '' : d + ' days left'; if (!p.textContent) p.hidden = true; })();

  /* ---- CPF: the team, 2026 against 2027 ---- */
  function cpf(b, y, w) {   /* rates in tenths of a percent, so the sums stay exact */
    var r = J.cpf[b][y], t, e; w = Math.min(Math.max(w, 0), 8000);
    if (w <= 50) return [0, 0]; if (w <= 500) { t = r[0] * w / 1000; e = 0; } else if (w <= 750) { t = r[0] * w / 1000 + r[2] * (w - 500) / 1000; e = r[2] * (w - 500) / 1000; } else { t = (r[0] + r[1]) * w / 1000; e = r[1] * w / 1000; }
    t = Math.floor(t + .5 + 1e-9); e = Math.floor(e + 1e-9); return [t - e, e];
  }
  var team = J.team.map(function (x) { return x.slice(); });
  function sums() { var o = { er: 0, ee: 0, back: 0, n: 0 }; team.forEach(function (p) { var a = cpf(p[0], 0, p[1]), b = cpf(p[0], 1, p[1]); p.er = b[0] - a[0]; p.ee = b[1] - a[1]; o.er += p.er; o.ee += p.ee; if (p[1] > 50) { o.back += Math.min(p[1], 8000) * .0025; o.n++; } }); return o; }
  function teamText(o) {
    if (!o.n) return 'Put in a wage to see the change.';
    return 'You pay <b>' + S(o.er) + ' more a month</b> from January, ' + S(o.er * 12) + ' for the year. About ' + S(o.back * 12) + ' of it comes back, so 2027 costs you about <b>' + S(o.er * 12 - o.back * 12) + '</b>. ' + (o.n === 1 ? 'Take-home pay falls by' : 'Together they take home') + ' <b>' + S(o.ee) + (o.n === 1 ? ' a month' : ' less a month') + '</b>.';
  }
  function teamRows(full) {
    var box = $('jnTm'), o = sums();
    if (full) {
      all('.p1', box).forEach(function (x) { x.remove(); });
      team.forEach(function (p, i) { var d = document.createElement('div'); d.className = 'p1'; d.innerHTML = J.row.replace(/%i/g, i + 1); d.querySelector('select').value = p[0]; d.querySelector('input').value = p[1] || ''; box.appendChild(d); });
    }
    all('.p1', box).forEach(function (d, i) { var p = team[i]; d.dataset.i = i; d.querySelector('.e').textContent = '+' + S(p.er); d.querySelector('.p').textContent = p.ee ? '\u2212' + S(p.ee) : S(0); });
    $('jnTo').innerHTML = teamText(o); $('jnAdd').hidden = team.length >= 30;
  }
  all('#jnTm .p1').forEach(function (d, i) { d.dataset.i = i; });
  $('jnTm').addEventListener('input', function (e) { var c = e.target.closest('.p1'); if (!c) return; var p = team[+c.dataset.i]; if (e.target.tagName === 'SELECT') p[0] = +e.target.value; else p[1] = Math.max(0, parseFloat(e.target.value) || 0); teamRows(); tool('cpf'); });
  $('jnTm').addEventListener('click', function (e) { var b = e.target.closest('.x'); if (!b) return; team.splice(+b.closest('.p1').dataset.i, 1); if (!team.length) team.push([0, 0]); teamRows(true); tool('cpf'); });
  $('jnAdd').addEventListener('click', function () { team.push([0, 0]); teamRows(true); var f = all('#jnTm input'); f[f.length - 1].focus(); tool('cpf'); });

  /* ---- pay rise: what comes back in 2027 ---- */
  function rise(pay, r, m) {
    var n = 13 - m, avg = r * n / 12, cost = r * n, c = 0, why = 'ok';
    if (avg + 1e-9 < 200) why = 'low'; else if (pay >= 3000) why = 'ceil'; else if (pay + avg > 4000) why = 'cut'; else c = .3 * (Math.min(pay + avg, 3000) - pay) * 12;
    return { avg: avg, cost: Math.round(cost), c: Math.round(c), net: Math.round(cost - c), why: why };
  }
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function riseTip(pay, r, m) {
    var x = rise(pay, r, m), need = Math.ceil(2400 / (13 - m) - 1e-9), y = rise(pay, need, m);
    if (pay >= 3000) return 'Nothing comes back here: the credit counts pay up to S$3,000 a month.';
    if (x.why === 'cut') return 'Nothing comes back here: the average pay after the rise must be S$4,000 or less.';
    if (x.why === 'ok') return '<b>' + S(x.c) + ' comes back</b> by March 2028, and you do not apply for it.' + (m === 1 ? ' Keep the new pay in 2028 and about ' + S(Math.round(x.c * 2 / 3)) + ' more follows.' : '');
    var s = m > 1 && r > 0 ? 'From ' + MON[m - 1] + ', the average over the year is only ' + S(Math.round(x.avg)) + '. ' : '';
    if (y.why !== 'ok' || need > 400) return s + 'Nothing comes back for 2027.';
    if (r > 0 && y.net < x.cost) return s + 'Make it <b>' + S(need) + '</b> and ' + S(y.c) + ' comes back. The year then costs you ' + S(y.net) + ', <b>' + S(x.cost - y.net) + ' less</b> than with ' + S(r) + '.';
    return s + 'From <b>' + S(need) + '</b> a month, 30% comes back: ' + S(y.c) + ' for the year.';
  }
  function chart(pay, r, m) {
    var g = $('jnCh'), W = Math.max(280, Math.round(g.getBoundingClientRect().width || 600)), H = W < 460 ? 196 : 218, l = 50, R = 12, t = 26, b = 32, n = 13 - m, x = function (v) { return l + (W - l - R) * v / 400; }, max = Math.max(3000, Math.ceil(rise(pay, 400, m).net / 1000) * 1000), y = function (v) { return t + (H - t - b) * (1 - v / max); };
    var need = 2400 / n, has = need <= 400 && rise(pay, Math.ceil(need - 1e-9), m).why === 'ok', o = '', f = function (v) { return v.toFixed(1); };
    for (var v = 0; v <= max; v += 1000) o += '<line x1="' + l + '" x2="' + (W - R) + '" y1="' + f(y(v)) + '" y2="' + f(y(v)) + '" stroke="' + (v ? '#e6e9f1' : '#aab1c8') + '"/><text x="' + (l - 8) + '" y="' + f(y(v) + 4) + '" text-anchor="end" font-size="12.5" fill="#474f6e">' + v.toLocaleString('en-SG') + '</text>';
    for (v = 0; v <= 400; v += W < 460 ? 200 : 100) o += '<text x="' + f(x(v)) + '" y="' + (H - 11) + '" text-anchor="' + (v === 400 ? 'end' : 'middle') + '" font-size="12.5" fill="#474f6e">' + (v ? 'S$' + v : '0') + '</text>';
    o += '<text x="0" y="12" font-size="12.5" font-weight="600" fill="#474f6e">What the rise costs you in 2027 (S$)</text>';
    if (has) {
      var top = need * n, low = rise(pay, need, m).net, r0 = low / n, end = 400, cap = Math.min(400, (3000 - pay) * 12 / n), pts = [[need, low]];
      if (cap > need && cap < 400) pts.push([cap, rise(pay, cap, m).net]); if (pay + 400 * n / 12 > 4000) end = Math.min(400, (4000 - pay) * 12 / n); pts.push([end, rise(pay, end - 1e-6, m).net]);
      o += '<rect x="' + f(x(r0)) + '" width="' + f(x(need) - x(r0)) + '" y="' + f(y(top)) + '" height="' + f(y(0) - y(top)) + '" fill="#fdf0ad"/>';
      o += '<path d="M' + f(x(0)) + ' ' + f(y(0)) + 'L' + f(x(need)) + ' ' + f(y(top)) + '" stroke="#141b3d" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M' + f(x(need)) + ' ' + f(y(top)) + 'V' + f(y(low)) + '" stroke="#141b3d" stroke-width="2" stroke-dasharray="3 5"/>';
      o += '<path d="M' + pts.map(function (p) { return f(x(p[0])) + ' ' + f(y(p[1])); }).join('L') + '" stroke="#1f7a4d" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      if (end < 400) o += '<path d="M' + f(x(end)) + ' ' + f(y(end * n)) + 'L' + f(x(400)) + ' ' + f(y(Math.min(max, 400 * n))) + '" stroke="#141b3d" stroke-width="2.5" fill="none"/>';
      if (x(400) - x(need) > 120) o += '<text x="' + f(x(need) + 9) + '" y="' + f(y(low * .5)) + '" font-size="13.5" font-weight="750" fill="#1f7a4d" stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke">From ' + S(Math.ceil(need - 1e-9)) + '<tspan x="' + f(x(need) + 9) + '" dy="17">money comes back</tspan></text>';
    } else o += '<path d="M' + f(x(0)) + ' ' + f(y(0)) + 'L' + f(x(400)) + ' ' + f(y(Math.min(max, 400 * n))) + '" stroke="#141b3d" stroke-width="2.5" fill="none"/>';
    var c = rise(pay, r, m).net; o += '<line x1="' + f(x(r)) + '" x2="' + f(x(r)) + '" y1="' + f(y(c)) + '" y2="' + f(y(0)) + '" stroke="#141b3d" stroke-width="1.5"/><circle cx="' + f(x(r)) + '" cy="' + f(y(c)) + '" r="8" fill="#ffe45c" stroke="#141b3d" stroke-width="2.5"/>';
    $('jnZone').textContent = has ? 'Yellow: a rise in this range costs you more than a rise of ' + S(Math.ceil(need - 1e-9)) + '.' : ''; g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.style.height = H + 'px'; g.innerHTML = o; g._x = function (px) { return Math.max(0, Math.min(400, Math.round((px - l) / (W - l - R) * 40) * 10)); };
  }
  function riseShow(first) {
    var pay = Math.max(0, parseFloat($('jnPay').value) || 0), r = +$('jnRi').value, m = +$('jnMo').value, x = rise(pay, r, m);
    $('jnRv').textContent = S(r); $('jnCost').textContent = S(x.net); $('jnBack').textContent = S(x.c); $('jnTip').innerHTML = riseTip(pay, r, m); chart(pay, r, m); $('jnRi').setAttribute('aria-valuetext', S(r) + ' a month'); if (!first) tool('rise');
  }
  ['jnPay', 'jnRi', 'jnMo'].forEach(function (i) { $(i).addEventListener('input', function () { riseShow(); }); });
  (function () { var g = $('jnCh'), dn = false, mv = function (e) { $('jnRi').value = g._x(e.clientX - g.getBoundingClientRect().left); riseShow(); }; g.style.cursor = 'ew-resize'; g.addEventListener('pointerdown', function (e) { dn = true; try { g.setPointerCapture(e.pointerId); } catch (x) {} mv(e); }); g.addEventListener('pointermove', function (e) { if (dn) mv(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { g.addEventListener(n, function () { dn = false; }); }); })();
  var lw = 0, fit = function () { var w = $('jnCh').getBoundingClientRect().width; if (w && Math.abs(w - lw) > 2) { lw = w; riseShow(true); } };
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('jnCh')); else window.addEventListener('resize', fit); fit();

  /* ---- Employment Pass and S Pass by age ---- */
  var P = { p: 'ep', z: 'all' };
  function pass() {
    var a = +$('jnAge').value, v = J[P.p][P.z][a - 23], n = P.p === 'ep' ? 'Employment Pass' : 'S Pass', d = v[1] - v[0];
    $('jnAv').textContent = a === 23 ? '23 or below' : a === 45 ? '45 or above' : a; $('jnP0').textContent = S(v[0]); $('jnP1').textContent = S(v[1]); $('jnAge').setAttribute('aria-valuetext', $('jnAv').textContent);
    $('jnPt').innerHTML = d ? n + ', ' + (P.z === 'fin' ? 'financial services' : 'all sectors except financial services') + ': <b>' + S(d) + ' more a month</b> than before.' : n + ', financial services: no change at this age.';
    all('.jn-seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(P[b.dataset.g] === b.dataset.v)); });
  }
  $('jnAge').addEventListener('input', function () { pass(); tool('pass'); });
  all('.jn-seg button').forEach(function (b) { b.addEventListener('click', function () { P[b.dataset.g] = b.dataset.v; pass(); tool('pass'); }); });

  /* ---- start: a shared list, or a link to one change ---- */
  var h = /^#my=([a-z,]+)$/.exec(location.hash); if (h) { setMy(h[1].split(',')); if (my.length) setTimeout(function () { $('jnPickT').scrollIntoView(); }, 60); }
  window.addEventListener('hashchange', function () { var m = /^#my=([a-z,]+)$/.exec(location.hash); if (m) setMy(m[1].split(',')); else { var s = location.hash && $(location.hash.slice(1)); if (s && s.classList.contains('off')) s.classList.remove('off'); } });
  window.__jn = { cpf: cpf, rise: rise, tip: riseTip, text: text, setMy: setMy, team: function (t) { team = t; teamRows(true); return $('jnTo').innerHTML; }, teamText: function () { return teamText(sums()); }, sheet: sheet };
})();
