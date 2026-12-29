/* 2027 payroll calendar maker (29 Dec 2026). Page: build_paycal.py, zip: zipkit.js. Dates are whole day numbers (UTC). Nothing is sent. */
(function () {
  'use strict';
  var el = document.getElementById('pcData'); if (!el) return;
  var DATA = JSON.parse(el.textContent), HOL = DATA.hol, $ = function (id) { return document.getElementById(id); };
  var DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  var MON = 'January February March April May June July August September October November December'.split(' ');
  function dn(y, m, d) { return Date.UTC(y, m - 1, d) / 864e5; }
  function obj(n) { return new Date(n * 864e5); }
  function iso(n) { return obj(n).toISOString().slice(0, 10); }
  function year(n) { return obj(n).getUTCFullYear(); }
  function dow(n) { return obj(n).getUTCDay(); }
  function full(n) { var x = obj(n); return DAY[x.getUTCDay()] + ', ' + MON[x.getUTCMonth()] + ' ' + x.getUTCDate() + (x.getUTCFullYear() === 2027 ? '' : ', ' + x.getUTCFullYear()); }
  function long(n) { var x = obj(n); return MON[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); }
  function short(n) { var x = obj(n); return MON[x.getUTCMonth()].slice(0, 3) + ' ' + x.getUTCDate() + (x.getUTCFullYear() === 2027 ? '' : ', ' + x.getUTCFullYear()); }
  var JAN1 = dn(2027, 1, 1), DEC31 = dn(2027, 12, 31);
  function biz(n) { var w = dow(n); return w > 0 && w < 6 && !HOL.hasOwnProperty(iso(n)); }
  function move(n, rule) { while (!biz(n)) n += rule === 'before' ? -1 : 1; return n; }
  function clampDay(y, m, d) { var x = obj(dn(y, m + 1, 0)); return dn(y, m, Math.min(d, x.getUTCDate())); }

  var S = { freq: 'b', first: dn(2027, 1, 8), a: 15, b: 31, m: 31, lag: 5, rule: 'before', lagTouched: false };
  var rows = [], problem = '';
  function scheduled() {
    var out = [], s, step, i, y, m;
    if (S.freq === 'w' || S.freq === 'b') {
      step = S.freq === 'w' ? 7 : 14; s = S.first; while (s - step >= JAN1) s -= step;
      for (s -= step; s <= DEC31 + step; s += step) out.push(s);
      return out;
    }
    for (i = -2; i <= 12; i++) {
      y = i < 0 ? 2026 : i === 12 ? 2028 : 2027; m = i < 0 ? 13 + i : i === 12 ? 1 : i + 1;
      if (S.freq === 's') out.push(clampDay(y, m, S.a), clampDay(y, m, S.b)); else out.push(clampDay(y, m, S.m));
    }
    return out;
  }
  function build() {
    var s = scheduled(), out = [], i, p;
    for (i = 1; i < s.length; i++) { p = move(s[i], S.rule); if (year(s[i]) === 2027 || year(p) === 2027) out.push({ s: s[i], p: p, from: s[i - 1] - S.lag + 1, to: s[i] - S.lag }); }
    return out;
  }
  function why(r) {
    if (r.p === r.s) return '';
    return 'Moved from ' + DAY[dow(r.s)].slice(0, 3) + ', ' + short(r.s) + ' (' + (HOL[iso(r.s)] || 'weekend') + ')' + (year(r.p) < 2027 ? '. Counts for 2026' : year(r.p) > 2027 ? '. Counts for 2028' : '');
  }
  function andList(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l.join(''); }
  function node(tag, text) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; }

  function read() {
    problem = '';
    if (S.freq === 'w' || S.freq === 'b') {
      var t = /^2027-01-(\d\d)$/.exec($('pcFirstDay').value);
      if (t && +t[1] >= 1 && +t[1] <= 31) S.first = dn(2027, 1, +t[1]); else problem = 'Choose a first payday in January 2027.';
    }
    S.a = +$('pcDayA').value; S.b = +$('pcDayB').value; S.m = +$('pcDayM').value;
    if (S.freq === 's' && S.b <= S.a) problem = 'The second payday must come after the first.';
    var l = $('pcLag').value.trim();
    if (/^\d{1,2}$/.test(l) && +l <= 31) S.lag = +l; else problem = problem || 'Type a number of days from 0 to 31.';
  }
  function hint() {
    var w = S.freq === 'w' || S.freq === 'b';
    $('pcHint').textContent = w ? (S.lag === 5 ? '5 days gives time to check hours and send the payroll. For a Friday payday the period then ends on Sunday.' : 'Each period ends ' + S.lag + (S.lag === 1 ? ' day' : ' days') + ' before its scheduled payday.')
      : (S.lag === 0 ? '0 days: each period ends on the scheduled payday, the usual way for salaries. Raise it if you pay hours after they are worked.' : 'Each period ends ' + S.lag + (S.lag === 1 ? ' day' : ' days') + ' before its scheduled payday.');
  }
  function draw() {
    read(); var body = $('pcRows'); body.textContent = '';
    var btns = ['pcXlsx', 'pcPrint', 'pcIcs', 'pcCopy'];
    btns.forEach(function (i) { $(i).disabled = !!problem; });
    if (problem) { rows = []; $('pcBig').textContent = problem; $('pcBig').className = 'pc-n pc-bad'; $('pcFirst').hidden = $('pcExtra').hidden = $('pcHeavy').hidden = true; sheet(); return; }
    hint(); rows = build();
    var in27 = rows.filter(function (r) { return year(r.p) === 2027; }), out = rows.filter(function (r) { return year(r.p) !== 2027; });
    $('pcBig').textContent = 'You have ' + in27.length + ' paydays in 2027'; $('pcBig').className = 'pc-n';
    $('pcFirst').hidden = false; $('pcFirst').textContent = 'First: ' + full(in27[0].p) + '. Last: ' + full(in27[in27.length - 1].p) + '.';
    var x = [];
    out.forEach(function (r) { x.push('The ' + short(r.s) + ' pay goes out on ' + full(r.p) + ' and counts for ' + year(r.p) + '.'); });
    if ((S.freq === 'w' || S.freq === 'b') && in27.length && S.first - (S.freq === 'w' ? 7 : 14) >= JAN1) x.push('Your cycle also has earlier January dates, so they are in the list.');
    $('pcExtra').hidden = !x.length; $('pcExtra').textContent = x.join(' ');
    var need = S.freq === 'w' ? 5 : S.freq === 'b' ? 3 : 0, heavy = [], m;
    if (need) for (m = 0; m < 12; m++) if (in27.filter(function (r) { return obj(r.p).getUTCMonth() === m; }).length >= need) heavy.push(MON[m]);
    $('pcHeavy').hidden = !heavy.length; $('pcHeavy').textContent = need + ' paydays in ' + andList(heavy) + '. Plan the cash early.';
    rows.forEach(function (r, i) {
      var tr = node('tr'), th = node('th', i + 1), td = node('td'), b = node('td'); th.scope = 'row';
      td.textContent = short(r.from) + ' to ' + short(r.to); b.appendChild(node('b', DAY[dow(r.p)].slice(0, 3) + ', ' + short(r.p)));
      if (why(r)) b.appendChild(node('small', why(r)));
      tr.appendChild(th); tr.appendChild(td); tr.appendChild(b); body.appendChild(tr);
    });
    sheet();
  }
  var NAMES = { w: 'Weekly', b: 'Biweekly', s: 'Semimonthly', m: 'Monthly' };
  function sheet() {
    var sh = $('sheet'); sh.textContent = ''; if (!rows.length) return;
    sh.className = rows.length > 40 ? 's-dense' : rows.length > 27 ? 's-mid' : '';
    sh.appendChild(node('p', NAMES[S.freq] + ' payroll calendar 2027')).className = 's-h';
    sh.appendChild(node('p', $('pcBig').textContent + '. A payday on a weekend or Federal Reserve bank holiday moves to the business day ' + S.rule + '.'));
    var t = node('table'), h = node('thead'), tr = node('tr'), tb = node('tbody');
    ['No.', 'Pay period', 'Payday', 'Note'].forEach(function (c) { tr.appendChild(node('th', c)); }); h.appendChild(tr); t.appendChild(h);
    rows.forEach(function (r, i) { var x = node('tr'); [i + 1, short(r.from) + ' to ' + short(r.to), DAY[dow(r.p)].slice(0, 3) + ', ' + short(r.p), why(r)].forEach(function (c) { x.appendChild(node('td', c)); }); tb.appendChild(x); });
    t.appendChild(tb); sh.appendChild(t);
    sh.appendChild(node('p', 'A calculation aid, not legal, tax or payroll advice. ' + DATA.url.replace('https://', '')));
  }

  function track(n) { if (window.gtag) { try { window.gtag('event', n, { freq: S.freq }); } catch (e) {} } }
  function give(blob, name) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); }
  function fileName(ext) { return NAMES[S.freq].toLowerCase() + '-payroll-calendar-2027.' + ext; }
  function table() {
    return [['No.', 'Period start', 'Period end', 'Payday', 'Weekday', 'Note']].concat(rows.map(function (r, i) { return [i + 1, r.from, r.to, r.p, DAY[dow(r.p)], why(r)]; }));
  }
  function tsv() { return table().map(function (l, i) { return l.map(function (c, k) { return i && k > 0 && k < 4 ? long(c).replace(/^(\w+) (\d+), (\d+)$/, function (z, mo, d, y) { return (MON.indexOf(mo) + 1) + '/' + d + '/' + y; }) : c; }).join('\t'); }).join('\n'); }
  function xlsx() {
    var esc = window.gzk.esc, enc = new TextEncoder(), X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = NS + 'spreadsheetml/2006/main', R = NS + 'officeDocument/2006/relationships';
    var data = table().map(function (l, i) {
      return '<row r="' + (i + 1) + '">' + l.map(function (c, k) {
        var ref = 'ABCDEF'.charAt(k) + (i + 1);
        if (i && k > 0 && k < 4) return '<c r="' + ref + '" s="1"><v>' + (c + 25569) + '</v></c>';   /* Excel day number */
        if (typeof c === 'number') return '<c r="' + ref + '"><v>' + c + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + (i ? '' : ' s="2"') + '><is><t>' + esc(c) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    var files = {
      '[Content_Types].xml': '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels': '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<workbook xmlns="' + M + '" xmlns:r="' + R + '"><sheets><sheet name="' + NAMES[S.freq] + ' 2027" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + R + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + R + '/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': '<styleSheet xmlns="' + M + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="mm/dd/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      'xl/worksheets/sheet1.xml': '<worksheet xmlns="' + M + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="6" customWidth="1"/><col min="2" max="5" width="15" customWidth="1"/><col min="6" max="6" width="60" customWidth="1"/></cols><sheetData>' + data + '</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="1" fitToHeight="0"/></worksheet>'
    };
    var list = Object.keys(files).map(function (n) { var d = enc.encode(X + files[n]); return { name: n, m: 0, data: d, size: d.length, crc: window.gzk.crc(d) }; });
    return new Blob(window.gzk.zip(list), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function fold(l) { var out = [], cur = ''; for (var i = 0; i < l.length; i++) { if ((cur + l[i]).length > 74) { out.push(cur); cur = ' '; } cur += l[i]; } out.push(cur); return out.join('\r\n'); }
  function ics() {
    var day = function (n) { return iso(n).replace(/-/g, ''); };
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Gantry//tools.gantry.work//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Paydays 2027'];
    rows.forEach(function (r, i) { L.push('BEGIN:VEVENT', 'UID:payday-' + day(r.s) + '-' + (i + 1) + '@tools.gantry.work', 'DTSTAMP:20261229T000000Z', 'DTSTART;VALUE=DATE:' + day(r.p), 'DTEND;VALUE=DATE:' + day(r.p + 1), 'SUMMARY:Payday', 'DESCRIPTION:' + ('Pay period ' + long(r.from) + ' to ' + long(r.to) + '.').replace(/,/g, '\\,'), 'TRANSP:TRANSPARENT', 'END:VEVENT'); });
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  }

  function press(attr, v) { Array.prototype.forEach.call(document.querySelectorAll('[data-' + attr + ']'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-' + attr) === v); }); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-freq]'), function (b) {
    b.addEventListener('click', function () {
      S.freq = b.getAttribute('data-freq'); press('freq', S.freq);
      Array.prototype.forEach.call(document.querySelectorAll('.pc-f[data-for]'), function (f) { f.hidden = f.getAttribute('data-for').indexOf(S.freq) < 0; });
      if (!S.lagTouched) $('pcLag').value = (S.freq === 'w' || S.freq === 'b') ? 5 : 0;
      draw();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-rule]'), function (b) { b.addEventListener('click', function () { S.rule = b.getAttribute('data-rule'); press('rule', S.rule); draw(); }); });
  ['pcFirstDay', 'pcDayA', 'pcDayB', 'pcDayM'].forEach(function (i) { $(i).addEventListener('input', draw); $(i).addEventListener('change', draw); });
  $('pcLag').addEventListener('input', function () { S.lagTouched = true; draw(); });
  $('pcXlsx').addEventListener('click', function () { track('pc_xlsx'); give(xlsx(), fileName('xlsx')); });
  $('pcIcs').addEventListener('click', function () { track('pc_ics'); give(new Blob([ics()], { type: 'text/calendar;charset=utf-8' }), fileName('ics')); });
  $('pcPrint').addEventListener('click', function () { track('pc_print'); window.print(); });
  var copy = $('pcCopy'), timer;
  function say(t) { copy.textContent = t; clearTimeout(timer); timer = setTimeout(function () { copy.textContent = 'Copy for Google Sheets'; }, 2500); }
  copy.addEventListener('click', function () {
    var fail = function () { say('Copy did not work'); };
    if (!navigator.clipboard) return fail();
    track('pc_copy'); navigator.clipboard.writeText(tsv()).then(function () { say('Copied, now paste'); }, fail);
  });
  /* a browser may restore form values after Back: show what the controls say */
  draw();
  window.addEventListener('pageshow', draw);
})();
