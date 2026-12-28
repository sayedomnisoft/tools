/* CPF contribution rates 2027: one person in dollars, 2026 next to 2027 (28 Dec 2026).
   Data window.CP comes from build_cpf2027.py: n = 2027, o = 2026, each {status: [[employer, employee, factor] in per mille, five ages]}.
   Test hooks: window.__cp (cpf, sdl, fund, state). */
(function () {
  'use strict';
  var D = window.CP, $ = function (id) { return document.getElementById(id); };
  if (!D || !$('cpW')) return;
  var st = { b: D.b, w: 3000, a: 0, s: 'full', f: '' };
  var fl = function (x) { return Math.floor(x + 1e-9); }, num = function (v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; };
  /* the steps printed on the CPF Board's own table: total to the nearest dollar, employee share rounded down, employer share = the rest */
  function cpf(r, ow, aw) {
    var T = ow + aw, o = Math.min(ow, 8000), a = Math.min(aw, Math.max(0, 102000 - 12 * o)), er = r[0], ee = r[1], f = r[2], t, e;
    if (T <= 50) return [0, 0];
    if (T <= 500) { t = er * T / 1000; e = 0; }
    else if (T <= 750) { e = f * (T - 500) / 1000; t = er * T / 1000 + e; }
    else { t = (er + ee) * (o + a) / 1000; e = ee * (o + a) / 1000; }
    t = fl(t + 0.5); e = fl(e); return [t - e, e];
  }
  function sdl(T) { return T <= 0 ? 0 : Math.min(11.25, Math.max(2, T * 0.0025)); }
  function fund(k, T) { if (!k || T <= 0) return 0; var l = D.shg[k]; for (var i = 0; i < l.length; i++) if (T <= l[i][0]) return l[i][1]; return 0; }
  function S(v, d) { return 'S$' + v.toLocaleString('en-SG', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function M(v) { v = Math.round(v * 100) / 100; return S(v, v % 1 ? 2 : 0); }
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  var used = 0;
  function calc() {
    var T = st.w + st.a, n = cpf(D.n[st.s][st.b], st.w, st.a), o = cpf(D.o[st.s][st.b], st.w, st.a), fu = fund(st.f, T);
    return { T: T, er: n[0], ee: n[1], er0: o[0], ee0: o[1], fund: fu, sdl: sdl(T), home: T - n[1] - fu, home0: T - o[1] - fu };
  }
  function bar(y, h, e, r) {
    var b = document.querySelector('.cp-b[data-y="' + y + '"]'), p = b.querySelectorAll('span'), v = [h, e, r];
    for (var i = 0; i < 3; i++) { p[i].style.flexGrow = Math.max(v[i], 1); p[i].querySelector('b').textContent = M(v[i]); }
  }
  function draw() {
    var c = calc(), d = c.home - c.home0, x = c.er - c.er0, D1 = $('cpD'), N = $('cpN');
    $('cpH').textContent = M(c.home); $('cpEr').textContent = S(c.er); $('cpEe').textContent = S(c.ee); $('cpTo').textContent = S(c.er + c.ee); $('cpSd').textContent = S(c.sdl, 2); $('cpCo').textContent = S(c.T + c.er + c.sdl, 2);
    $('cpFr').hidden = !c.fund; $('cpFu').textContent = S(c.fund, 2);
    D1.className = d ? '' : 'same'; D1.textContent = !c.T ? 'Type the monthly pay' : d ? S(-d) + ' less ' + (st.a ? 'this month' : 'a month') + ' than in 2026' : 'The same as in 2026';
    bar(2026, c.home0, c.ee0, c.er0); bar(2027, c.home, c.ee, c.er);
    var t = '', cap = Math.max(0, 102000 - 12 * Math.min(st.w, 8000));
    if (!c.T) t = '';
    else if (c.T <= 50) t = 'No CPF for pay up to S$50 a month.';
    else if (c.T <= 500) t = 'Up to S$500 a month only you pay CPF. Nothing comes out of the pay.';
    else if (st.a > cap) t = 'Only ' + S(cap) + ' of this bonus counts for CPF, if the monthly pay is the same all year. The limit for pay and bonus together is S$102,000 a year.';
    else if (st.a) t = 'The bonus counts in full. We assume the same monthly pay for all 12 months and no other bonus this year.';
    else if (st.w > 8000) t = 'CPF counts only the first S$8,000 of the monthly pay. The ceiling is the same as in 2026.';
    else if (c.T <= 750) t = 'Between S$500 and S$750 their share grows slowly from zero. Your share is the full rate.';
    else if (d || x) t = (x ? 'You pay ' + S(x) + ' more a month' : 'You pay the same as before') + (d ? ', and ' + S(-d) + ' less reaches their bank account. The money goes into their own CPF. Tell them before the January pay.' : '. Their share stays the same.');
    else if (st.s !== 'full') t = 'These rates did not change in 2027. The next step comes on the first day of the month after the anniversary of the PR date.';
    else t = 'Nothing changes for this age in 2027. The next change comes the month after the next birthday that ends an age group: 55, 60, 65 or 70.';
    N.textContent = t;
    return c;
  }
  function touch() { if (!used) { used = 1; track('cpf_use', { age: D.age[st.b], status: st.s }); } }
  function lines() {
    var c = calc(), l = ['CPF from January 2027, ' + D.age[st.b].toLowerCase() + (st.s === 'full' ? '' : ' (' + D.st[st.s] + ')'), '', 'Pay: ' + M(st.w)];
    if (st.a) l.push('Bonus: ' + M(st.a));
    l.push('Employee CPF: ' + S(c.ee));
    if (c.fund) l.push(st.f + ': ' + S(c.fund, 2));
    l.push('Take-home pay: ' + M(c.home), 'Employer CPF, on top: ' + S(c.er), 'Skills Development Levy, paid by the employer: ' + S(c.sdl, 2));
    if (c.home !== c.home0) l.push('', 'In 2026 the take-home pay was ' + M(c.home0) + '.');
    l.push('', 'Table for every age: https://tools.gantry.work/cpf-contribution-rates-2027.html'); return l.join('\n');
  }
  var ages = document.querySelectorAll('.cp-age button');
  for (var i = 0; i < ages.length; i++) ages[i].addEventListener('click', function () {
    st.b = +this.getAttribute('data-b'); for (var j = 0; j < ages.length; j++) ages[j].setAttribute('aria-pressed', ages[j] === this ? 'true' : 'false'); touch(); draw();
  });
  $('cpW').addEventListener('input', function () { st.w = num(this.value); touch(); draw(); });
  $('cpA').addEventListener('input', function () { st.a = num(this.value); touch(); draw(); });
  $('cpS').addEventListener('change', function () { st.s = this.value; touch(); draw(); });
  $('cpF').addEventListener('change', function () { st.f = this.value; touch(); draw(); });
  $('cpCopy').addEventListener('click', function () {
    var b = this, t = lines(), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy these lines'; }, 1800); };
    track('cpf_share', { how: 'copy' });
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); }
  });
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  $('cpWa').addEventListener('click', function () { track('cpf_share', { how: 'whatsapp' }); window.open('https://wa.me/?text=' + encodeURIComponent(lines()), '_blank', 'noopener'); });
  $('cpPr').addEventListener('click', function () {
    track('cpf_share', { how: 'print' }); var p = $('cpPrint'); if (!p) { p = document.createElement('div'); p.id = 'cpPrint'; document.body.appendChild(p); }
    var t = document.querySelector('.cp-l').cloneNode(true); t.className = '';
    p.innerHTML = '<h1>CPF from 1 January 2027, in dollars a month</h1><p>Citizens, and permanent residents from their 3rd year. First number: what the employer adds. Second number: what comes out of the pay. Above S$8,000 nothing more is added.</p>';
    p.appendChild(t); var f = document.createElement('p'); f.className = 'f'; f.textContent = 'Rates: CPF Board, table from 1 January 2027. Calculated by The Gantry, tools.gantry.work/cpf-contribution-rates-2027.html. A calculation aid: check your payroll with the CPF Board calculator.'; p.appendChild(f); window.print();
  });
  var dl = document.querySelectorAll('[data-f]'); for (var k = 0; k < dl.length; k++) dl[k].addEventListener('click', function () { track('cpf_file', { file: this.getAttribute('data-f') }); });
  window.__cp = { cpf: cpf, sdl: sdl, fund: fund, state: st, calc: calc, lines: lines, draw: draw };
  /* a browser that kept the old form values after "back" must show the right sums */
  st.w = num($('cpW').value); st.a = num($('cpA').value); st.s = $('cpS').value; st.f = $('cpF').value; draw();
})();
