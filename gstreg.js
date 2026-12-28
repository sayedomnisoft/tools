/* GST registration check for Singapore: the two tests of IRAS and the dates (28 Dec 2026). HTML from build_gstreg.py. Test hooks: window.__gr. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }; if (!$('grS')) return;
  var LINE = 1000000, DAY = 864e5, URL_ = 'https://tools.gantry.work/gst-registration-calculator-singapore.html', used = 0, last = null;
  var MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var utc = function (y, m, d) { return new Date(Date.UTC(y, m, d)); }, iso = function (d) { return d.toISOString().slice(0, 10); }, day = function (d) { return d.getUTCDate() + ' ' + MO[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }, full = function (d) { return WD[d.getUTCDay()] + ' ' + day(d); };
  var today = function () { var t = window.__grToday ? new Date(window.__grToday + 'T00:00:00Z') : new Date(Date.now() + 8 * 36e5); return utc(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };   /* the date in Singapore */
  var S = function (v) { return 'S$' + Math.round(v).toLocaleString('en-SG'); }, num = function (el) { var v = parseInt(String(el.value).replace(/[.,]\d{1,2}$/, '').replace(/[^\d]/g, ''), 10); return isFinite(v) ? v : 0; };
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  /* rules: looking back = apply 1 to 30 January, GST from 1 March; looking ahead = 30 days, GST two months after the day (last day of the month if that day does not exist) */
  function back(y) { return { by: utc(y + 1, 0, 30), from: utc(y + 1, 2, 1), t: 'back' }; }
  function ahead(d) { var y = d.getUTCFullYear(), m = d.getUTCMonth() + 2, end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return { by: new Date(+d + 30 * DAY), from: utc(y, m, Math.min(d.getUTCDate(), end)), t: 'ahead' }; }
  function state() { var v = $('grD').value, d = /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T00:00:00Z') : null; return { y: +$('grY').value, s: num($('grS')), x: num($('grX')), f: num($('grF')), p: $('grP').value, d: d && !isNaN(d) ? d : null, e: $('grE').value }; }
  function decide(q) {
    var t = Math.max(0, q.s - q.x), b = t > LINE, big = q.f > LINE, a = big && q.p !== 'p', r = { t: t, f: q.f, b: b, a: a, big: big, y: q.y, k: '', c: null, late: false }, w = [];
    if (!q.s && !q.f) { r.k = 'empty'; return r; }
    if (b && !(!big && q.e)) w.push(back(q.y)); if (a && q.d) w.push(ahead(q.d));
    w.sort(function (m, n) { return m.from - n.from || m.by - n.by; });
    if (w.length) { r.c = w[0]; r.two = w.length > 1; r.late = today() > r.c.by; r.k = r.late ? 'late' : 'yes'; }
    else if (a && !q.d) r.k = 'date'; else if (b) r.k = 'out'; else if (big) r.k = 'plan'; else r.k = 'no';
    return r;
  }
  function next(q) { var y = Math.max(q.y + 1, today().getUTCFullYear()); return utc(y, 11, 31); }
  function li(i, a, b, c) { var l = $('grL').children[i]; l.hidden = !b; l.children[0].textContent = a || ''; l.children[1].textContent = b || ''; l.children[2].textContent = c || ''; }
  function two(d, i, a) { li(i, a, day(d), WD[d.getUTCDay()]); }
  function link(el, parts) { el.textContent = ''; parts.forEach(function (p) { if (typeof p === 'string') el.appendChild(document.createTextNode(p)); else { var a = document.createElement('a'); a.href = p[0]; a.textContent = p[1]; el.appendChild(a); } }); }
  function bars(q, r) {
    var sc = Math.max(1250000, 1.08 * r.t, 1.08 * r.f), B = $('grB'), v = [r.t, r.f]; B.style.setProperty('--l', (100 * LINE / sc).toFixed(2) + '%');
    [].forEach.call(B.querySelectorAll('.gr-b'), function (b, i) { var o = v[i] - LINE, e = b.querySelector('em'); b.querySelector('span').textContent = i ? 'Next 12 months' : String(q.y); b.querySelector('b').textContent = S(v[i]); e.className = o > 0 ? 'x' : ''; e.textContent = o > 0 ? S(o) + ' over the line' : o === 0 ? 'exactly on the line' : S(-o) + ' below'; b.querySelector('.u').style.width = 100 * Math.min(v[i], LINE) / sc + '%'; b.querySelector('.v').style.width = 100 * Math.max(0, o) / sc + '%'; b.className = 'gr-b' + (i && r.big && !r.a ? ' soft' : ''); });
  }
  function draw() {
    var q = state(), r, V = $('grV'), A = $('grA'), Q = $('grQ'), N = $('grN'), I = $('grI'), c, n = [];
    $('grPw').hidden = !(q.f > LINE); $('grDw').hidden = q.p === 'p'; $('grEw').hidden = !(Math.max(0, q.s - q.x) > LINE && q.f <= LINE);
    r = last = decide(q); r.q = q; c = r.c; bars(q, r); $('grL').hidden = false; I.hidden = false; r.ev = [];
    var set = function (cl, a, w, t) { V.className = 'gr-v ' + cl; A.textContent = a; A.className = w ? 'w' : ''; Q.textContent = t; };
    if (r.k === 'empty') { set('e', 'Your turn.', 1, 'Type your sales and you get a yes or a no.'); $('grL').hidden = true; I.hidden = true; n = ['Two numbers are enough: the sales of the whole year, and what you expect in the next 12 months.']; }
    else if (r.k === 'yes') {
      set('y', 'Yes.', 0, 'You must register for GST.'); two(c.by, 0, 'Apply by'); two(c.from, 1, 'GST starts on'); I.textContent = 'Put both dates in my calendar'; r.ev = [[c.by, 'Last day to apply for GST registration (IRAS)'], [c.from, 'GST registration starts: charge GST from today, check the letter from IRAS']];
      if (r.two) n = ['Both tests say yes, so the earlier start counts: ' + (c.t === 'back' ? 'the one for ' + q.y + '.' : 'the one from your contract or order.') + ' Do not charge GST before it starts.'];
      else if (c.t === 'back') n = ['Your sales in ' + q.y + ' are ' + S(r.t - LINE) + ' over the line. IRAS takes applications from 1 to 30 January ' + (q.y + 1) + '. Do not charge GST before it starts.'];
      else n = ['You can already show more than S$1 million for the next 12 months, so you do not wait for the end of the year. The 30 days started on ' + day(q.d) + '.'];
    } else if (r.k === 'late') {
      set('r', 'Yes, and late.', 1, 'Apply now and write that you are late.'); li(0, 'You had until', day(c.by), WD[c.by.getUTCDay()]); two(c.from, 1, 'GST counts from'); I.hidden = true;
      n = ['IRAS generally waives the fine and the penalty when you come forward by yourself. The GST on your sales since ' + day(c.from) + ' stays. ', ['#late', 'Work out how much that is'], '.'];
    } else if (r.k === 'out') {
      set('g', 'No,', 0, 'if your papers show why it will not happen again.'); two(next(q), 0, 'Look again on'); li(1, 'Or at once when', 'a big order', 'comes in'); I.textContent = 'Remind me on ' + day(next(q)); r.ev = [[next(q), 'GST check: add up the sales of this year']];
      n = [{ c: 'Keep the contract with its end date and the letters about it', d: 'Keep the decision of the owners or directors and the notice to staff or landlord', l: 'Keep the letter that took the licence or the brand away', s: 'Keep the decision to close and the notice to staff, suppliers or landlord' }[q.e] + ', plus a sum that shows S$1 million or less for the next 12 months. Not certain? Then register.'];
    } else if (r.k === 'plan') {
      set('o', 'Not yet.', 0, 'A plan alone does not count.'); $('grL').hidden = true; I.hidden = true;
      n = ['IRAS wants something in your hand: a signed contract, an accepted quotation or order, invoices with a fixed monthly fee, or 12 months close to S$1 million and rising. From the day you have it, you have 30 days to apply.'];
    } else if (r.k === 'date') { set('y', 'Yes.', 0, 'You must register for GST.'); $('grL').hidden = true; I.hidden = true; n = ['Type the day you signed, got the order or did the sum, and you get your two dates.']; }
    else {
      set('g', 'No.', 0, 'You do not have to register now.'); two(next(q), 0, 'Look again on'); li(1, 'Or at once when', 'a big order', 'comes in'); I.textContent = 'Remind me on ' + day(next(q)); r.ev = [[next(q), 'GST check: add up the sales of this year']];
      n = [(q.s ? r.t === LINE ? 'You are exactly on the line, and it has to be more than S$1 million. ' : 'In ' + q.y + ' you stayed ' + S(LINE - r.t) + ' below the line. ' : ''), 'You can still ', ['#choice', 'register by choice'], ', but look first whether it helps you.'];
    }
    link(N, n); r.n = n.map(function (p) { return typeof p === 'string' ? p : p[1]; }).join(''); return r;
  }
  function lines() {
    var r = last, q = r.q, l = ['GST registration check', '', 'Sales that count in ' + q.y + ': ' + S(r.t), 'Expected in the next 12 months: ' + S(r.f), 'Result: ' + $('grA').textContent + ' ' + $('grQ').textContent];
    if (r.c) l.push((r.late ? 'Had to apply by: ' : 'Apply by: ') + full(r.c.by), 'GST from: ' + full(r.c.from)); else if (r.ev.length) l.push('Look again on: ' + full(r.ev[0][0]));
    l.push('', 'Check yours: ' + URL_); return l.join('\n');
  }
  function ics() {
    var e = function (s) { return s.replace(/([,;\\])/g, '\\$1'); }, z = iso(new Date()).replace(/-/g, '') + 'T000000Z', o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Gantry//GST registration check//EN', 'CALSCALE:GREGORIAN'];
    last.ev.forEach(function (v, i) { o.push('BEGIN:VEVENT', 'UID:gst-' + iso(v[0]) + '-' + i + '@tools.gantry.work', 'DTSTAMP:' + z, 'DTSTART;VALUE=DATE:' + iso(v[0]).replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(new Date(+v[0] + DAY)).replace(/-/g, ''), 'SUMMARY:' + e(v[1]), 'DESCRIPTION:' + e(URL_), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(v[1]), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT'); });
    o.push('END:VCALENDAR'); return o.join('\r\n') + '\r\n';
  }
  function touch() { if (!used) { used = 1; track('gstreg_use', {}); } }
  function money(el, f) {
    el.addEventListener('input', function () { var end = el.selectionStart === el.value.length, v = num(el), raw = /^[\d,]*$/.test(el.value); if (end && raw) { el.value = el.value.replace(/\D/g, '') ? v.toLocaleString('en-SG') : ''; } touch(); f(); });
    el.addEventListener('blur', function () { el.value = el.value.replace(/\D/g, '') ? num(el).toLocaleString('en-SG') : ''; f(); });
  }
  ['grS', 'grX', 'grF'].forEach(function (i) { money($(i), draw); }); ['grY', 'grP', 'grD', 'grE'].forEach(function (i) { $(i).addEventListener('change', function () { touch(); draw(); }); }); $('grD').addEventListener('input', draw);
  var owe = function () { $('grR').textContent = S(num($('grO')) * 9 / 109); }; money($('grO'), owe);
  $('grI').addEventListener('click', function () { track('gstreg_share', { how: 'calendar', result: last.k }); var a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' })); a.download = 'gst-dates.ics'; document.body.appendChild(a); a.click(); a.remove(); });
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  $('grC').addEventListener('click', function () { var b = this, t = lines(), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy the result'; }, 1800); }; track('gstreg_share', { how: 'copy', result: last.k }); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { old(t); ok(); }); else { old(t); ok(); } });
  $('grW').addEventListener('click', function () { track('gstreg_share', { how: 'whatsapp', result: last.k }); window.open('https://wa.me/?text=' + encodeURIComponent(lines()), '_blank', 'noopener'); });
  [].forEach.call(document.querySelectorAll('[data-f]'), function (a) { a.addEventListener('click', function () { track('gstreg_file', { file: this.getAttribute('data-f') }); }); });
  if (!$('grD').value) $('grD').value = iso(today());
  window.__gr = { back: back, ahead: ahead, decide: decide, state: state, draw: draw, lines: lines, ics: ics, iso: iso, owed: function (v) { return Math.round(v * 9 / 109); } };
  draw(); owe();   /* also after "back", when the browser kept the old values */
})();
