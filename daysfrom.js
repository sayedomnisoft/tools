/* Days from today (30 Dec 2026). HTML comes from build_daysfrom.py. Dates are counted in UTC from the local calendar day, so daylight saving cannot shift them. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var each = function (s, f) { Array.prototype.forEach.call(document.querySelectorAll(s), f); };
  var HOL = JSON.parse($('dfData').textContent);
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAY = 86400000;
  var mk = function (y, m, d) { var x = new Date(Date.UTC(2000, 0, 1)); x.setUTCFullYear(y, m, d); return x.getTime(); };
  var today = function () { var n = new Date(); return mk(n.getFullYear(), n.getMonth(), n.getDate()); };
  var iso = function (t) { return new Date(t).toISOString().slice(0, 10); };
  var wd = function (t) { return WD[new Date(t).getUTCDay()]; };
  var mid = function (t) { var x = new Date(t); return MO[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); };
  var full = function (t) { return wd(t) + ', ' + mid(t); };
  var parse = function (v) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); if (!m || +m[1] < 1900 || +m[1] > 2199) return null; var t = mk(+m[1], m[2] - 1, +m[3]); return iso(t) === v ? t : null; };
  var num = function (v) { v = String(v).trim(); return /^\d{1,4}$/.test(v) && +v >= 1 && +v <= 3650 ? +v : null; };
  var weekend = function (t) { var d = new Date(t).getUTCDay(); return d === 0 || d === 6; };
  var covered = function (t) { var y = new Date(t).getUTCFullYear(); return y >= 2026 && y <= 2028; };
  var off = function (t, hol) { return weekend(t) || (hol && !!HOL[iso(t)]); };
  /* n business days from t; null when the holiday list does not reach far enough */
  function biz(t, n, dir, hol) { var left = n; while (left) { t += dir * DAY; if (hol && !covered(t)) return null; if (!off(t, hol)) left--; } return t; }
  function months(t, k) { var x = new Date(t), y = x.getUTCFullYear(), m = x.getUTCMonth() + k, last = new Date(mk(y, m + 1, 0)).getUTCDate(); return mk(y, m, Math.min(x.getUTCDate(), last)); }
  var days = function (n) { return n + (n === 1 ? ' day' : ' days'); };
  var label = function (n) { return n === 42 ? '6 weeks' : days(n); };
  var weeks = function (n) { var w = Math.floor(n / 7), r = n % 7; if (!w) return days(n); return w + (w === 1 ? ' week' : ' weeks') + (r ? ' and ' + days(r) : ''); };
  var track = function (e, p) { try { if (window.gantryTrack) window.gantryTrack(e, p); else if (window.gtag) window.gtag('event', e, p); } catch (x) {} };

  /* ---------- the answer from today ---------- */
  var n = 90, bad = false, sentence = '', date = null, now = today();
  var q = new URLSearchParams(location.search).get('days'), start = q === null ? null : num(q);
  if (start !== null) n = start;
  function draw() {
    now = today();
    var t = now + n * DAY;
    date = bad ? null : t;
    $('dfH1').textContent = 'What date is ' + label(n) + ' from today?';
    $('dfKick').textContent = bad ? 'Your number of days' : label(n) + ' from today is';
    $('dfBig').textContent = bad ? 'Check the number' : full(t);
    sentence = bad ? '' : label(n) + ' from today is ' + full(t) + '.';
    $('dfSub').textContent = bad ? '' : (n === 42 ? '42 days. ' : (n < 7 ? '' : weeks(n) + '. ')) + 'Today is ' + full(now) + '.';
    $('dfT').placeholder = label(n) + ' from ' + mid(now);
    $('dfIcs').disabled = $('dfCopy').disabled = bad;
    $('dfErr').hidden = !bad;
    $('dfN').setAttribute('aria-invalid', bad ? 'true' : 'false');
    each('.df-ch button', function (b) { b.setAttribute('aria-pressed', !bad && +b.getAttribute('data-n') === n ? 'true' : 'false'); });
    each('[data-row]', function (r) { var k = +r.getAttribute('data-row'); r.classList.toggle('on', !bad && k === n); });
    each('[data-d]', function (c) { c.textContent = mid(now + c.getAttribute('data-d') * DAY); });
    each('[data-w]', function (c) { c.textContent = wd(now + c.getAttribute('data-w') * DAY); });
    faq();
  }
  function faq() {
    var a = now + 90 * DAY, m = months(now, 3), gap = Math.round((m - now) / DAY), b = biz(now, 90, 1, true), w = biz(now, 90, 1, false);
    $('q90').textContent = '90 days from today is ' + full(a) + '.';
    $('qday').textContent = 'Example: 30 days from today, ' + mid(now) + ', ends on ' + full(now + 30 * DAY) + '. If today is day 1, it ends on ' + full(now + 29 * DAY) + '.';
    $('q3m').textContent = 'From today, 90 days gives ' + mid(a) + ' and 3 months gives ' + mid(m) + (gap === 90 ? ', the same day this time.' : ', which is ' + gap + ' days.');
    $('qbiz').textContent = (b === null ? '' : 'With US federal holidays left out, 90 business days from today is ' + full(b) + '. ') + 'With only weekends left out it is ' + full(w) + '.';
    $('q45').textContent = '45 days from today is ' + full(now + 45 * DAY) + '.';
  }
  $('dfN').addEventListener('input', function () { var v = this.value.trim(); if (!v) { bad = false; } else { var k = num(v); bad = k === null; if (!bad) n = k; } draw(); });
  each('.df-ch button', function (b) { b.addEventListener('click', function () { n = +b.getAttribute('data-n'); bad = false; $('dfN').value = ''; draw(); address(); track('df_pick', { days: n }); }); });
  $('dfN').addEventListener('change', function () { if (!bad) address(); });
  function address() { try { history.replaceState(null, '', location.pathname + (n === 90 ? '' : '?days=' + n) + location.hash); } catch (e) {} }

  /* ---------- another start date ---------- */
  var dir = 1, kind = 'c', sentence2 = '', date2 = null;
  $('dfS').value = iso(now);
  if (start !== null) $('dfN2').value = start;
  function calc() {
    var s = parse($('dfS').value), k = num($('dfN2').value), hol = $('dfH').checked, note = '';
    $('dfHL').hidden = kind !== 'b';
    date2 = null; sentence2 = '';
    var out = function (head, big, text) { $('dfRk').textContent = head; $('dfRes').textContent = big; $('dfNote').textContent = text; $('dfNote').hidden = !text; $('dfIcs2').disabled = $('dfCopy2').disabled = date2 === null; };
    if (s === null) return out('', 'Choose a start date', '');
    if (k === null) return out('', 'Check the number', 'Type a whole number from 1 to 3650.');
    var t = kind === 'c' ? s + dir * k * DAY : biz(s, k, dir, hol);
    if (t === null) return out('', 'Outside the holiday list', 'The US holiday list covers 2026 to 2028. Untick the holidays box to leave out weekends only.');
    var what = kind === 'b' ? k + (k === 1 ? ' business day' : ' business days') : days(k);
    var head = what + (dir > 0 ? ' after ' : ' before ') + mid(s) + ' is';
    date2 = t;
    sentence2 = head + ' ' + full(t) + (kind === 'b' ? (hol ? ' (weekends and US federal holidays left out)' : ' (weekends left out)') : '') + '.';
    var h = HOL[iso(t)];
    if (weekend(t) || h) {
      var x = t; do { x += DAY; } while (off(x, true));
      note = 'That is ' + (h ? h + ', a federal holiday' : 'a ' + wd(t)) + '. ' + (covered(x) ? 'The next business day is ' + full(x) + '.' : 'The next weekday is ' + full(x) + '. Holidays for that year are not in our list.');
    } else if (!covered(t)) note = 'Federal holidays are checked for 2026 to 2028 only.';
    out(head, full(t), note);
    $('dfT2').placeholder = what + (dir > 0 ? ' after ' : ' before ') + mid(s);
  }
  ['dfS', 'dfN2', 'dfH'].forEach(function (id) { $(id).addEventListener('input', calc); $(id).addEventListener('change', calc); });
  each('[data-dir]', function (b) { b.addEventListener('click', function () { dir = +b.getAttribute('data-dir'); each('[data-dir]', function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); calc(); }); });
  each('[data-kind]', function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-kind'); each('[data-kind]', function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); calc(); }); });

  /* ---------- calendar file and copy ---------- */
  var esc = function (s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/[\r\n]+/g, ' '); };
  /* lines of at most 75 bytes, as the calendar format asks */
  function fold(line) { var out = '', size = 0; Array.from(line).forEach(function (c) { var b = new TextEncoder().encode(c).length; if (size + b > 74) { out += '\r\n '; size = 1; } out += c; size += b; }); return out; }
  function ics(t, title) {
    var d = function (x) { return iso(x).replace(/-/g, ''); };
    var text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Gantry//Days from today//EN', 'BEGIN:VEVENT', 'UID:' + d(t) + '-' + Date.now() + '@tools.gantry.work',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''), 'DTSTART;VALUE=DATE:' + d(t), 'DTEND;VALUE=DATE:' + d(t + DAY), 'SUMMARY:' + esc(title), 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = 'date-' + iso(t) + '.ics';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    track('df_ics', {});
  }
  var title = function (id) { return $(id).value.trim() || $(id).placeholder; };
  $('dfIcs').addEventListener('click', function () { draw(); if (date !== null) ics(date, title('dfT')); });
  $('dfIcs2').addEventListener('click', function () { if (date2 !== null) ics(date2, title('dfT2')); });
  function old(t) { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  function put(el, t, back) { var done = function () { el.textContent = 'Copied'; setTimeout(function () { el.textContent = back; }, 1600); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { old(t); done(); }); else { old(t); done(); } }
  $('dfCopy').addEventListener('click', function () { draw(); if (sentence) { put(this, sentence, 'Copy the sentence'); track('df_copy', { what: 'sentence' }); } });
  $('dfCopy2').addEventListener('click', function () { if (sentence2) { put(this, sentence2, 'Copy the sentence'); track('df_copy', { what: 'custom' }); } });
  each('.df-f .cx-c', function (b) { b.addEventListener('click', function () { put(b.querySelector('span'), b.getAttribute('data-c'), 'Copy'); track('df_copy', { what: 'formula' }); }); });

  /* open the current month of the 2027 table */
  var d0 = new Date(now);
  if (d0.getUTCFullYear() === 2027) each('.df-m', function (m) { m.open = m.id === 'm' + (d0.getUTCMonth() + 1); });

  /* a tab left open over midnight */
  var seen = now;
  function tick() { var t = today(); if (t !== seen) { if (parse($('dfS').value) === seen) $('dfS').value = iso(t); seen = t; draw(); calc(); } }
  setInterval(tick, 30000); document.addEventListener('visibilitychange', tick); window.addEventListener('pageshow', tick);
  draw(); calc();
})();
