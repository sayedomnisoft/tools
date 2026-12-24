/* Leave planner on singapore-public-holidays-2027.html (24 Dec 2026). Same rules as build_holidays2027.py, compared by render_holidays2027.cjs.
   The page is complete without this file; it only answers taps. Nothing is stored or sent, the plan travels in the part of the link after #. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, plan = $('phPlan'); if (!plan) return;
  var ev = function (n, p) { try { gtag('event', n, p || {}); } catch (e) {} };
  var MON = 'January February March April May June July August September October November December'.split(' '), DAY = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');
  var DMS = 864e5, T0 = Date.UTC(2027, 0, 1), NYE = 366;                      /* day numbers from 1 Jan 2027 = 0; 366 = Sun 2 Jan 2028 */
  var n = function (k) { return Math.round((Date.UTC(2027, +k.slice(0, 2) - 1, +k.slice(2)) - T0) / DMS); };
  var u = function (i) { return new Date(T0 + i * DMS); }, wd = function (i) { return DAY[u(i).getUTCDay()]; }, p2 = function (x) { return (x < 10 ? '0' : '') + x; };
  var key = function (i) { return i > 364 ? '' : p2(u(i).getUTCMonth() + 1) + p2(u(i).getUTCDate()); };
  var PH = '0101 0206 0207 0310 0326 0501 0517 0520 0809 1028 1225'.split(' '), LIEU = '0208', SAT = ['0209', '0503', '1227'];
  var W = function (s) { return s ? s.split(' ') : []; };
  var SLOTS = [["New Year's Day", 'Fri 1 Jan', ['']], ['Chinese New Year', 'Sat 6 to Mon 8 Feb', ['', '0209 0210 0211 0212']], ['Hari Raya Puasa', 'Wed 10 Mar', ['', '0311 0312', '0308 0309 0311 0312']],
    ['Good Friday', 'Fri 26 Mar', ['', '0322 0323 0324 0325']], ['Labour Day', 'Sat 1 May', ['', '0503']], ['Hari Raya Haji and Vesak Day', 'Mon 17 and Thu 20 May', ['', '0521', '0518 0519 0521']],
    ['National Day', 'Mon 9 Aug', ['', '0810 0811 0812 0813']], ['Deepavali', 'Thu 28 Oct', ['', '1029', '1025 1026 1027 1029']], ['Christmas Day', 'Sat 25 Dec', ['', '1227', '1227 1228 1229 1230 1231']]];
  SLOTS.forEach(function (s) { s[2] = s[2].map(W); });
  var ANCH = ['0101', '0206 0207 0208', '0310', '0326', '0501', '0517 0520', '0809', '1028', '1225'].map(function (s) { return W(s).map(n); });
  var st = '001002010', lieu = false, esc = function (s) { return s.replace(/'/g, '&#x27;'); };

  function runs(leave) {
    var off = {}, i, a = -1, out = []; PH.concat(LIEU, leave, lieu ? SAT : []).forEach(function (k) { off[n(k)] = 1; });
    for (i = 0; i <= NYE + 1; i++) { var o = i <= NYE && (off[i] || /^S/.test(wd(i))); if (o) { if (a < 0) a = i; } else if (a >= 0) { if (i - a >= 3) out.push([a, i - 1]); a = -1; } }
    return out;
  }
  var cost = function (l) { return l.filter(function (k) { return !(lieu && SAT.indexOf(k) >= 0); }); };
  var leave = function () { var l = []; SLOTS.forEach(function (s, i) { l = l.concat(s[2][+st[i]]); }); return cost(l).sort(); };
  var slotRuns = function (i, c) { return runs(SLOTS[i][2][c]).filter(function (r) { return ANCH[i].some(function (x) { return r[0] <= x && x <= r[1]; }); }); };
  var m3 = function (i) { return MON[u(i).getUTCMonth()].slice(0, 3); }, dn = function (i) { return u(i).getUTCDate(); };
  var span = function (a, b) { return m3(a) === m3(b) ? wd(a) + ' ' + dn(a) + ' to ' + wd(b) + ' ' + dn(b) + ' ' + m3(b) : wd(a) + ' ' + dn(a) + ' ' + m3(a) + ' to ' + wd(b) + ' ' + dn(b) + ' ' + m3(b); };
  function daysTxt(ks) { var p = ks.map(function (k) { return wd(n(k)) + ' ' + dn(n(k)); }), l = p.pop(); return (p.length ? p.join(', ') + ' and ' : '') + l + ' ' + m3(n(ks[ks.length - 1])); }
  function line(i, c) {
    var lv = cost(SLOTS[i][2][c]), r = slotRuns(i, c); if (!r.length) return i === 2 || i === 7 ? 'One day off, no long break.' : 'A normal weekend.';
    return (lv.length ? 'Take ' + daysTxt(lv) + '. ' : '') + 'Off ' + r.map(function (x) { return span(x[0], x[1]); }).join(' and ') + '.' + (lv.length || i ? '' : ' No leave needed.');
  }
  function strip(i, c) {
    return slotRuns(i, c).map(function (r) { var o = '', d, k, cl; for (d = r[0]; d <= r[1]; d++) { k = key(d);
      cl = PH.indexOf(k) >= 0 || k === LIEU || (!k && dn(d) === 1) ? 'h' : lieu && SAT.indexOf(k) >= 0 ? 'g' : SLOTS[i][2][c].indexOf(k) >= 0 ? 'v' : ''; o += '<i' + (cl ? ' class=' + cl : '') + '>' + wd(d)[0] + '<b>' + dn(d) + '</b></i>'; } return o; }).join('<u></u>');
  }
  function opt(i, c) {
    var l = cost(SLOTS[i][2][c]).length, t = slotRuns(i, c).map(function (r) { return r[1] - r[0] + 1; }).join(' + ');
    return '<button type="button" data-s="' + i + '" data-c="' + c + '" aria-pressed="' + (+st[i] === c) + '">' + (t ? '<b>' + t + ' days</b>' : i === 2 || i === 7 ? '<b>1 day</b>' : '<b>Weekend</b>') + '<span>' + (l ? l + ' leave' : 'no leave') + '</span></button>';
  }
  function rows() {
    return SLOTS.map(function (s, i) { var o = '', q = 0; s[2].forEach(function (x, c) { if (!(lieu && c === 1 && (i === 4 || i === 8))) { o += opt(i, c); q++; } });
      return '<li><h4>' + esc(s[0]) + ' <span>' + s[1] + '</span></h4>' + (q > 1 ? '<div class="ph-opt" role="group" aria-label="' + esc(s[0]) + '">' + o + '</div>' : '') + '<div class="ph-sq" aria-hidden="true">' + strip(i, +st[i]) + '</div><p>' + line(i, +st[i]) + '</p></li>'; }).join('');
  }
  function sum() { var r = runs(leave()), t = 0, mx = 0; r.forEach(function (x) { var l = x[1] - x[0] + 1; t += l; if (l > mx) mx = l; }); return { l: leave().length, d: t, b: r.length, m: mx, r: r }; }
  function show(focus) {
    if (lieu) st = st.split('').map(function (c, i) { return (i === 4 || i === 8) && c === '1' ? '0' : c; }).join('');
    var s = sum(), lv = leave();
    $('phL').textContent = s.l; $('phD').textContent = s.d; $('phB').textContent = 'in ' + s.b + ' breaks, the longest ' + s.m + ' days'; $('phRows').innerHTML = rows();
    [].forEach.call($('phYear').querySelectorAll('td[data-d]'), function (td) {
      var k = td.getAttribute('data-d'), i = n(k), c = [], was = / ?\bv\b/.test(td.className);
      if (PH.indexOf(k) >= 0) c.push('h'); else if (k === LIEU) c.push('l'); else if (lieu && SAT.indexOf(k) >= 0) c.push('g'); else if (lv.indexOf(k) >= 0) c.push('v'); else if (/^S/.test(wd(i))) c.push('w');
      s.r.forEach(function (r) { if (r[0] <= i && i <= r[1]) { c.push('r'); if (i === r[0]) c.push('rs'); if (i === r[1]) c.push('re'); } });
      if (/\bs\b/.test(td.className)) c.push('s'); if (c.indexOf('v') >= 0 && !was) c.push('pop'); td.className = c.join(' ');
    });
    [].forEach.call(plan.querySelectorAll('[data-pick]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === st)); });
    plan.classList.toggle('lieu', lieu); $('phLieu').setAttribute('aria-pressed', String(lieu));
    if (focus) { var f = plan.querySelector(focus); if (f) f.focus({ preventScroll: true }); }
  }
  plan.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-s')) { var i = +b.getAttribute('data-s'), c = b.getAttribute('data-c'); st = st.slice(0, i) + c + st.slice(i + 1); show('[data-s="' + i + '"][data-c="' + c + '"]'); ev('ph_plan', { how: 'break', leave: sum().l, off: sum().d }); }
    else if (b.hasAttribute('data-pick')) { st = b.getAttribute('data-pick'); show(); ev('ph_plan', { how: 'pick', leave: sum().l, off: sum().d }); }
  });
  $('phLieu').onclick = function () { lieu = !lieu; show(); ev('ph_plan', { how: 'saturday', leave: sum().l, off: sum().d }); };
  $('phSchool').onclick = function () { var on = $('phYear').classList.toggle('sch'); plan.classList.toggle('school', on); this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'School holidays are shown' : 'Show school holidays'; ev('ph_school', { on: on }); };

  /* share: the plan is only in the link */
  var url = function (src) { return 'https://tools.gantry.work/singapore-public-holidays-2027.html?utm_source=' + src + '&utm_medium=share&utm_campaign=ph2027#plan=' + st + (lieu ? 'b' : ''); };
  var say = function () { var s = sum(); return s.l ? s.l + ' days of leave, ' + s.d + ' days off in 2027' : 'Singapore public holidays 2027'; };
  $('phWa').onclick = function () { ev('ph_share', { to: 'whatsapp' }); window.open('https://wa.me/?text=' + encodeURIComponent(say() + '. Here are the dates: ' + url('whatsapp')), '_blank', 'noopener'); };
  $('phCopy').onclick = function () { var b = this, t = url('copy'), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy the link'; }, 1800); }; ev('ph_share', { to: 'copy' });
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { prompt('Copy:', t); }); else prompt('Copy:', t); };
  $('phIcs').onclick = function () {
    var lv = leave(), s = sum(), g = []; ev('ph_share', { to: 'ics' }); lv.forEach(function (k) { var i = n(k), l = g[g.length - 1]; if (l && l[1] === i - 1) l[1] = i; else g.push([i, i]); });
    if (!g.length) { this.textContent = 'Pick some leave first'; var b = this; setTimeout(function () { b.textContent = 'Leave days to my calendar'; }, 1800); return; }
    var q = function (i) { return u(i).toISOString().slice(0, 10).replace(/-/g, ''); }, now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Gantry//tools.gantry.work//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:My leave 2027'];
    g.forEach(function (x) { var r = s.r.filter(function (y) { return y[0] <= x[0] && x[1] <= y[1]; })[0]; L.push('BEGIN:VEVENT', 'UID:leave-' + q(x[0]) + '@tools.gantry.work', 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + q(x[0]), 'DTEND;VALUE=DATE:' + q(x[1] + 1), 'SUMMARY:Leave' + (r ? ' (off ' + span(r[0], r[1]) + ')' : ''), 'END:VEVENT'); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.concat('END:VCALENDAR').join('\r\n') + '\r\n'], { type: 'text/calendar' })); a.download = 'my-leave-2027.ics'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 900);
  };
  [].forEach.call(document.querySelectorAll('[data-ph]'), function (a) { a.addEventListener('click', function () { ev('ph_file', { kind: a.getAttribute('data-ph') }); }); });

  /* the long table under the salary fields folds away */
  var pl = $('phList'); if (pl) { var det = document.createElement('details'); det.className = 'ph-more'; det.innerHTML = '<summary>What each of the 11 holidays means for your staff</summary>'; pl.parentNode.insertBefore(det, pl); det.appendChild(pl); }

  /* a shared plan */
  var h = /plan=([0-2]{9})(b?)/.exec(location.hash); if (h && h[1].split('').every(function (c, i) { return +c < SLOTS[i][2].length; })) { st = h[1]; lieu = !!h[2]; show(); setTimeout(function () { plan.scrollIntoView(); }, 60); }

  /* today in Singapore: what comes next, what is over */
  var now = new Date(Date.now() + 288e5), t = Math.round((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - T0) / DMS);
  var inn = function (x) { return x === 0 ? 'today' : x === 1 ? 'tomorrow' : 'in ' + x + ' days'; }, li = [].slice.call(document.querySelectorAll('.ph-list li'));
  if (t <= -7 && t > -40) { $('phNext').innerHTML = 'Next: <b>Christmas Day</b>, Friday 25 December 2026, ' + inn(-7 - t) + '.'; $('phNext').hidden = false; }
  li.forEach(function (x) { if (n(x.getAttribute('data-d')) < t) x.className += ' past'; });
  var nx = li.filter(function (x) { return n(x.getAttribute('data-d')) >= t; })[0];
  if (nx && n(nx.getAttribute('data-d')) - t < 100) nx.querySelector('h3').insertAdjacentHTML('beforeend', '<span class="ph-pill">' + inn(n(nx.getAttribute('data-d')) - t) + '</span>');
  window.__ph = { set: function (s, l) { st = s; lieu = !!l; show(); }, rows: rows, sum: sum };
})();
