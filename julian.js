/* Julian date page: today, converter, batch helper, year table, copy, print. HTML comes from build_julian.py */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('jdLive')) return;
  var MON = 'January February March April May June July August September October November December'.split(' ');
  var DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  var pad = function (n, w) { return ('000' + n).slice(-w); };
  var utc = function (y, m, d) { return new Date(Date.UTC(y, m, d)); };
  var num = function (d) { return Math.round((d - utc(d.getUTCFullYear(), 0, 0)) / 864e5); };
  var len = function (y) { return num(utc(y, 11, 31)); };
  var sh = function (d) { return MON[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); };
  var okYear = function (y) { return y >= 1900 && y <= 2199; };
  function codes(d) {
    var n = pad(num(d), 3), y = d.getUTCFullYear();
    return [n, String(y % 10) + n, pad(y % 100, 2) + n, String(y) + n];
  }
  function today() { var t = new Date(); return utc(t.getFullYear(), t.getMonth(), t.getDate()); }
  function parse(v) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); if (!m || !okYear(+m[1])) return null;
    var d = utc(+m[1], m[2] - 1, +m[3]); return d.getUTCMonth() === m[2] - 1 ? d : null;
  }
  /* code -> {date, note} or {error}; year is used for 3 digits only */
  function read(text, year, now) {
    var c = String(text).replace(/[\s\-\u2010-\u2015]/g, ''), bad = function (t) { return { error: t }; };
    if (!c) return bad('Type a code, for example 27011.');
    if (!/^\d+$/.test(c)) return bad('A code here has digits only. Leave out letters and line numbers.');
    if ([3, 4, 5, 7].indexOf(c.length) < 0) return bad('Please type 3, 4, 5 or 7 digits. You typed ' + c.length + '.');
    var n = +c.slice(-3), y, thisYear = now.getUTCFullYear();
    if (n < 1) return bad('There is no day 000. Days start at 001.');
    if (n > 366) return bad('A year has 365 or 366 days, so there is no day ' + n + '. Check the last three digits.');
    function date() { return utc(y, 0, n); }
    if (c.length === 4) {
      var found = [];
      for (y = thisYear; y > thisYear - 80 && found.length < 2; y--)
        if (y % 10 === +c[0] && n <= len(y) && date() <= now) found.push(date());
      if (!found.length) return bad('Day 366 exists only in a leap year, and no year ending in ' + c[0] + ' is one. Check the code.');
      var gap = found[0].getUTCFullYear() - found[1].getUTCFullYear();
      return { date: found[0], note: 'This code has only the last digit of the year. We show the newest date that is not in the future. It could also be ' + sh(found[1]) + ', ' + (gap === 10 ? 'ten' : gap) + ' years earlier.' };
    }
    if (c.length === 3) y = /^\d{4}$/.test(String(year).trim()) ? +year : NaN;
    else y = c.length === 5 ? 2000 + +c.slice(0, 2) : +c.slice(0, 4);
    if (!okYear(y)) return bad(c.length === 3 ? 'Type a year from 1900 to 2199.' : 'The year in this code is not between 1900 and 2199.');
    if (n > len(y)) return bad(y + ' is not a leap year, so it has no day 366. It ends at day 365.');
    return { date: date(), note: 'Day ' + pad(n, 3) + ' of ' + y + '.' + (c.length === 5 ? ' A two-digit year is read as 20' + c.slice(0, 2) + '.' : '') };
  }
  window.GantryJulian = { codes: codes, read: read, num: num };

  function setCopy(btn, v) { btn.setAttribute('data-copy', v); btn.disabled = !v; }
  function chips(prefix, d) {
    for (var i = 0; i < 4; i++) {
      var b = $(prefix + i), v = d ? codes(d)[i] : '';
      b.textContent = v || '-'; setCopy(b.nextElementSibling, v);
    }
  }
  function res(el, before, bold, after) {
    el.textContent = before; var b = document.createElement('b'); b.textContent = bold; el.appendChild(b); el.appendChild(document.createTextNode(after));
  }
  function byDate() {
    var d = parse($('jdDate').value);
    if (d) res($('jdDateRes'), sh(d) + ' is day ', pad(num(d), 3), ' of ' + d.getUTCFullYear() + '.');
    else $('jdDateRes').textContent = 'Pick a date from 1900 to 2199.';
    chips('jdD', d);
  }
  function byCode() {
    var text = $('jdCode').value, c = text.replace(/[\s\-\u2010-\u2015]/g, '');
    $('jdYearBox').hidden = !/^\d{3}$/.test(c);
    var r = read(text, $('jdYear').value, today()), out = $('jdCodeRes');
    out.className = r.error ? 'jd-res bad' : 'jd-res';
    if (r.error) { out.textContent = r.error; $('jdCodeNote').textContent = ''; return; }
    res(out, c + ' is ', sh(r.date), ', a ' + DAY[r.date.getUTCDay()] + '.');
    $('jdCodeNote').textContent = r.note;
  }
  function batch() {
    var made = parse($('jdMade').value), s = $('jdShelf').value.trim(), msg = $('jdBatchMsg'), k = +$('jdKind').value, err = '';
    if (!made) err = 'Pick the day the goods were made.';
    else if (!/^\d+$/.test(s) || +s > 3650) err = 'Type the shelf life as a whole number of days, from 0 to 3650.';
    msg.textContent = err; msg.hidden = !err; $('jdBatchOut').hidden = !!err;
    if (err) return;
    var best = new Date(made.getTime() + s * 864e5);
    $('jdBatch').textContent = codes(made)[k]; setCopy($('jdBatchCp'), codes(made)[k]);
    $('jdMadeTxt').textContent = sh(made) + ', day ' + pad(num(made), 3);
    $('jdBest').textContent = sh(best); setCopy($('jdBestCp'), sh(best));
    $('jdBestTxt').textContent = 'Day ' + pad(num(best), 3) + ', code ' + codes(best)[k];
  }

  /* the year table and the print sheet */
  var year = 2027;
  function fill() {
    var t = today(), tables = [document.querySelector('.jd-g'), document.querySelector('.s-g')];
    tables.forEach(function (table) {
      var rows = table.tBodies[0].rows;
      for (var day = 1; day <= 31; day++) for (var m = 0; m < 12; m++) {
        var td = rows[day - 1].cells[m + 1], d = utc(year, m, day), ok = d.getUTCMonth() === m;
        td.textContent = ok ? pad(num(d), 3) : '';
        td.className = !ok ? 'jd-no' : (table.className === 'jd-g' && +d === +t ? 'jd-td' : '');
        if (td.className === 'jd-td') td.setAttribute('aria-current', 'date'); else td.removeAttribute('aria-current');
      }
      table.setAttribute('aria-label', 'Julian date calendar ' + year);
    });
    document.querySelectorAll('.jd-yr').forEach(function (e) { e.textContent = year; });
    $('jdLen').textContent = year + ' has ' + len(year) + ' days, so it ends at ' + len(year) + '.';
    $('jdSheetLen').textContent = len(year) + ' days.';
    document.querySelectorAll('.jd-years button').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.y === year ? 'true' : 'false'); });
  }
  /* on a narrow screen, bring today's month into view inside the table only */
  function showToday() {
    var box = $('jdScroll'), td = box.querySelector('.jd-td');
    box.scrollLeft = 0;
    if (td && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, td.offsetLeft - box.clientWidth + td.offsetWidth * 2);
  }

  var shown = 0;
  function live() {
    var t = today(); if (+t === shown) return;
    shown = +t;
    $('jdDay').textContent = 'Today is ' + DAY[t.getUTCDay()] + ', ' + MON[t.getUTCMonth()] + ' ' + t.getUTCDate() + ', ' + t.getUTCFullYear() + '.';
    $('jdNum').textContent = pad(num(t), 3); chips('jdT', t);
    $('jdLive').hidden = false; $('jdStatic').hidden = true;
    var iso = t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1, 2) + '-' + pad(t.getUTCDate(), 2);
    $('jdDate').value = iso; $('jdMade').value = iso; $('jdYear').value = t.getUTCFullYear(); $('jdCode').value = codes(t)[2];
    byDate(); byCode(); batch(); fill(); showToday();
  }
  live(); setInterval(live, 30000);
  document.addEventListener('visibilitychange', live);

  $('jdDate').addEventListener('input', byDate);
  $('jdCode').addEventListener('input', byCode); $('jdYear').addEventListener('input', byCode);
  ['jdMade', 'jdShelf', 'jdKind'].forEach(function (id) { $(id).addEventListener('input', batch); $(id).addEventListener('change', batch); });
  document.querySelectorAll('.jd-years button').forEach(function (b) {
    b.addEventListener('click', function () { year = +b.dataset.y; fill(); showToday(); });
  });
  $('jdPrint').addEventListener('click', function () { window.print(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.jd-cp'); if (!b) return;
    var say = function (t) { b.textContent = t; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = 'Copy'; }, 2000); };
    if (!navigator.clipboard) return say('No copy');
    navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () { say('Copied'); }, function () { say('No copy'); });
  });
})();
