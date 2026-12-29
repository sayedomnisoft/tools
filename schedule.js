/* Work schedule maker (29 Dec 2026). HTML: build_schedule.py, zip: zipkit.js. Nothing is sent; the draft stays on the device (gt-ws).
   Test hook: window.__ws {parse, state, compute, gaps, text, csv, make, hold, paper}. GA4: ws_print, ws_copy {what}, ws_file {type}, ws_example {which}. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, T = $('ws'); if (!T) return;
  var G = window.gzk, EX = JSON.parse(T.getAttribute('data-ex')), CELLS = JSON.parse(T.getAttribute('data-cells')), FILE = T.getAttribute('data-file'), MAX = 15, BREAK_OVER = 360;
  var Z = ''; try { Z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var CA = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton)$/.test(Z);
  var US = !CA && (!Z || Z === 'UTC' || /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/.test(Z));
  var LETTER = US || CA || /^America\/(Mexico_City|Tijuana|Monterrey|Bogota|Caracas|Panama|Costa_Rica|Guatemala|Puerto_Rico|Santo_Domingo)$/.test(Z) || Z === 'Asia/Manila';
  var H12 = US || CA || /^(Australia\/|Asia\/(Singapore|Kuala_Lumpur|Kuching|Manila|Kolkata|Calcutta)|Pacific\/Auckland)/.test(Z);
  var CUR = US || CA || /^(Australia\/|Asia\/Singapore|Pacific\/Auckland)/.test(Z) ? '$' : '';
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------- dates: ISO text, counted in UTC so no clock change can move a day ---------- */
  function utc(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2])); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function add(s, n) { var d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function okDate(s) { return /^(19|20)\d\d-\d\d-\d\d$/.test(s) && iso(utc(s)) === s; }
  function nextMonday() { var n = new Date(), s = iso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))); return add(s, (8 - (utc(s).getUTCDay() || 7)) % 7); }
  function weekOf(s, first) { return add(s, -((utc(s).getUTCDay() - first + 7) % 7)); }
  function nice(s) { var d = utc(s); return US ? DAYS[d.getUTCDay()] + ', ' + MON[d.getUTCMonth()] + ' ' + d.getUTCDate() : DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }
  function short(s) { var d = utc(s); return US ? MON[d.getUTCMonth()] + ' ' + d.getUTCDate() : d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }

  /* ---------- a typed shift ---------- */
  var OFF = /^(off|o|x|-|rest|day off|rest day|not working)$/;
  function token(t) {
    var m = /^(?:(\d{1,2})[:.h](\d\d)|(\d{1,4}))\s*(?:([ap])m?)?$/.exec(t); if (!m) return null;
    var d = m[3], h = m[1] !== undefined ? +m[1] : d.length > 2 ? +d.slice(0, -2) : +d, mi = m[1] !== undefined ? +m[2] : d.length > 2 ? +d.slice(-2) : 0, suf = m[4] || '';
    if (mi > 59 || h > 24 || (h === 24 && mi)) return null;
    if (suf && (h < 1 || h > 12)) return null;
    var raw = m[1] !== undefined ? m[1] : d.length > 2 ? d.slice(0, -2) : d;
    var is24 = !suf && (h >= 13 || h === 0 || raw.charAt(0) === '0' || (d && d.length === 4));
    var opt = suf ? [(h % 12 + (suf === 'p' ? 12 : 0)) * 60 + mi] : is24 ? [(h % 24) * 60 + mi] : [(h % 12) * 60 + mi, (h % 12 + 12) * 60 + mi];
    return { h: h, mi: mi, suf: suf, is24: is24, opt: opt, colon: m[1] !== undefined };
  }
  function parse(text) {
    var raw = String(text == null ? '' : text).trim(); if (!raw) return { t: 'empty' };
    var x = raw.toLowerCase().replace(/[\u2012-\u2015\u2212]/g, '-').replace(/a\.m\.?/g, 'am').replace(/p\.m\.?/g, 'pm').replace(/\bnoon\b/g, '12pm').replace(/\bmidnight\b/g, '12am');
    if (OFF.test(x)) return { t: 'off', label: 'Off' };
    if (!/\d/.test(x)) { var l = /^(vac|vacation)$/.test(x) ? 'Vacation' : /^(hol|holiday)$/.test(x) ? 'Holiday' : /^pto$/.test(x) ? 'PTO' : /^sick$/.test(x) ? 'Sick' : raw.charAt(0).toUpperCase() + raw.slice(1); return { t: 'note', label: l.slice(0, 20) }; }
    var p = x.split(/\s*(?:-|\bto\b|\btill?\b|\buntil\b)\s*/); if (p.length !== 2) return { t: 'bad' };
    var a = token(p[0].trim()), b = token(p[1].trim()); if (!a || !b) return { t: 'bad' };
    var s, e, gap = function (from, to) { return ((to - from) % 1440 + 1440) % 1440 || 1440; }, best = function (L, f) { return L.slice().sort(function (i, j) { return f(i) - f(j); })[0]; };
    if (a.opt.length === 2 && b.opt.length === 2) { s = a.h >= 5 && a.h <= 11 ? a.opt[0] : a.h === 12 ? a.opt[1] : a.opt[1]; e = best(b.opt, function (v) { return gap(s, v); }); }
    else if (a.opt.length === 2) { e = b.opt[0]; s = best(a.opt, function (v) { return gap(v, e); }); }
    else if (b.opt.length === 2) { s = a.opt[0]; e = a.is24 && a.h >= 13 && b.colon ? (b.h % 24) * 60 + b.mi : best(b.opt, function (v) { return gap(s, v); }); }
    else { s = a.opt[0]; e = b.opt[0]; }
    if (s % 1440 === e % 1440) return { t: 'bad' };
    return { t: 'shift', s: s, e: s + gap(s, e) };
  }

  /* ---------- state ---------- */
  var S, uid = 1, undoState = null;
  function fresh() {
    return { eg: false, biz: '', date: nextMonday(), first: 1, people: [], days: {}, brkOn: true, brk: '30', over: '40', saved: [['Morning', '7a-3p'], ['Afternoon', '11a-7p'], ['Close', '2p-10p']], open: ['', '', '', '', '', '', ''], need: '2', clock: H12 ? '12' : '24', paper: LETTER ? 'letter' : 'a4', showPay: false };
  }
  function person(name, role, pay) { return { id: 'p' + (uid++), name: name || '', role: role || '', pay: pay || '' }; }
  function blank() { var s = fresh(), i; for (i = 0; i < 4; i++) s.people.push(person()); return s; }
  function week() { var a = [], f = weekOf(S.date, S.first), i; for (i = 0; i < 7; i++) a.push(add(f, i)); return a; }
  function get(p, d) { return (S.days[p.id] || {})[d] || ''; }
  function set(p, d, v) { var o = S.days[p.id] || (S.days[p.id] = {}); if (v) o[d] = v; else delete o[d]; }
  /* an example: shifts are listed Monday to Sunday and go onto the week that is on the screen */
  function example(k, keep) {
    var e = EX[k], s = keep ? S : fresh(); if (!keep) S = s;
    s.biz = e.biz; s.people = []; s.days = {}; s.open = e.open.slice(); s.need = String(e.need); s.over = '40'; s.brkOn = true; s.brk = '30'; s.saved = e.saved.map(function (q) { return q.slice(); });
    var W = week();
    e.people.forEach(function (r) { var p = person(r[0], r[1], r[2]); s.people.push(p); r[3].forEach(function (v, i) { var wd = (i + 1) % 7; W.forEach(function (d) { if (utc(d).getUTCDay() === wd) set(p, d, show12(v)); }); }); });
    s.eg = k;
  }
  function show12(v) { if (S.clock !== '24') return v; var q = parse(v); return q.t === 'shift' ? fmt(q.s) + '-' + fmt(q.e) : v; }

  /* ---------- the sums ---------- */
  function num(v, lo, hi, d) { var n = parseFloat(String(v).replace(/[,\s](?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/[^0-9.]/g, '')); return isFinite(n) && n >= lo && n <= hi ? n : d; }
  function rate(p) { return num(p.pay, 0.01, 99999, 0); }
  function brk() { return S.brkOn ? Math.round(num(S.brk, 0, 240, 30)) : 0; }
  function worked(q) { if (q.t !== 'shift') return 0; var len = q.e - q.s; return len - (len > BREAK_OVER ? Math.min(brk(), len) : 0); }
  function compute() {
    var W = week(), over = num(S.over, 0, 168, 40), C = { days: W.map(function () { return { min: 0, on: 0 }; }), people: [], min: 0, pay: 0, paid: 0, over: [], bad: [], long: [], shifts: 0, over16: 0 };
    S.people.forEach(function (p, i) {
      var r = { min: 0, pay: null, cells: [], any: false };
      W.forEach(function (d, j) { var q = parse(get(p, d)), m = worked(q); r.cells.push({ q: q, min: m }); if (q.t !== 'empty') r.any = true; if (q.t === 'shift') { C.days[j].on++; C.days[j].min += m; r.min += m; C.shifts++; if (q.e - q.s > 960) C.long.push((p.name || 'Person ' + (i + 1)) + ', ' + DAYS[utc(d).getUTCDay()]); } if (q.t === 'bad') C.bad.push((p.name || 'Person ' + (i + 1)) + ', ' + DAYS[utc(d).getUTCDay()] + ': "' + get(p, d) + '"'); });
      if (rate(p)) { r.pay = Math.round(r.min / 60 * rate(p) * 100 + 1e-7) / 100; C.pay += r.pay; if (r.min) C.paid++; }
      r.over = r.min > over * 60 + 1e-9; if (r.over) C.over.push(p.name || 'Person ' + (i + 1)); C.min += r.min; C.people.push(r);
    });
    C.pay = Math.round(C.pay * 100) / 100; C.limit = over; return C;
  }
  /* hours inside the opening hours with fewer than N people. A shift that runs past midnight also covers the next day. */
  function gaps() {
    var need = Math.round(num(S.need, 0, 99, 0)), W = week(), out = [], set_ = false; if (!need) return { need: 0, set: false, list: [] };
    W.forEach(function (d) {
      var wd = utc(d).getUTCDay(), o = parse(S.open[wd]); if (o.t !== 'shift') return; set_ = true;
      var L = []; S.people.forEach(function (p) { [[d, 0], [add(d, -1), -1440], [add(d, 1), 1440]].forEach(function (k) { var q = parse(get(p, k[0])); if (q.t === 'shift' && q.e + k[1] > o.s && q.s + k[1] < o.e) L.push([q.s + k[1], q.e + k[1]]); }); });
      var B = [o.s, o.e]; L.forEach(function (v) { v.forEach(function (t) { if (t > o.s && t < o.e && B.indexOf(t) < 0) B.push(t); }); }); B.sort(function (a, b) { return a - b; });
      var segs = [], i; for (i = 0; i < B.length - 1; i++) { var c = L.filter(function (v) { return v[0] <= B[i] && v[1] >= B[i + 1]; }).length; if (c >= need) continue; var last = segs[segs.length - 1]; if (last && last[1] === B[i] && last[2] === c) last[1] = B[i + 1]; else segs.push([B[i], B[i + 1], c]); }
      if (segs.length) out.push({ day: d, segs: segs });
    });
    return { need: need, set: set_, list: out };
  }

  /* ---------- how things are written ---------- */
  function fmt(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), n = ('0' + m % 60).slice(-2); if (S.clock === '24') return ('0' + h).slice(-2) + ':' + n; return (h % 12 || 12) + (n === '00' ? '' : ':' + n) + (h < 12 ? 'a' : 'p'); }
  function range(q) { return fmt(q.s) + '-' + fmt(q.e); }
  function cellText(q) { return q.t === 'shift' ? range(q) : q.t === 'off' || q.t === 'note' ? q.label : q.t === 'bad' ? '?' : ''; }
  function hrs(m) { return String(Math.round(m / 60 * 100) / 100); }
  function money(v) { return CUR + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function nm(p, i) { return p.name.trim() || 'Person ' + (i + 1); }
  function title() { var W = week(); return short(W[0]) + ' to ' + short(W[6]) + ' ' + utc(W[6]).getUTCFullYear(); }
  function used() { return S.people.map(function (p, i) { return { p: p, i: i }; }).filter(function (o) { return o.p.name.trim() || week().some(function (d) { return get(o.p, d); }); }); }

  function groupText() {
    var W = week(), L = [(S.biz.trim() ? S.biz.trim() + ': work schedule, ' : 'Work schedule, ') + title()];
    W.forEach(function (d) { var R = []; used().forEach(function (o) { var t = cellText(parse(get(o.p, d))); if (t) R.push(nm(o.p, o.i) + ': ' + t); }); if (R.length) L.push('', nice(d), R.join('\n')); });
    return L.length > 1 ? L.join('\n') : L[0] + '\n\nNo shifts yet.';
  }
  function oneText(id) {
    var C = compute(), W = week(), i = S.people.map(function (p) { return p.id; }).indexOf(id); if (i < 0) return '';
    var p = S.people[i], r = C.people[i], L = ['Hi ' + nm(p, i) + ', your schedule for ' + title() + (S.biz.trim() ? ' at ' + S.biz.trim() : '') + ':', ''];
    W.forEach(function (d, j) { var t = cellText(r.cells[j].q); L.push(nice(d) + ': ' + (t || 'Off')); });
    L.push('', 'Total: ' + hrs(r.min) + ' hours' + (brk() ? ' (unpaid breaks taken off)' : '')); return L.join('\n');
  }
  function csvText() {
    var C = compute(), W = week(), q = function (v) { v = String(v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var R = [['Name', 'Role'].concat(W, ['Hours', 'Pay per hour', 'Pay'])];
    used().forEach(function (o) { var r = C.people[o.i]; R.push([nm(o.p, o.i), o.p.role].concat(r.cells.map(function (c) { return cellText(c.q); }), [hrs(r.min), rate(o.p) || '', r.pay === null ? '' : r.pay.toFixed(2)])); });
    R.push(['Total', ''].concat(C.days.map(function (d) { return hrs(d.min); }), [hrs(C.min), '', C.pay ? C.pay.toFixed(2) : '']));
    return '\ufeff' + R.map(function (r) { return r.map(q).join(','); }).join('\r\n') + '\r\n';
  }

  /* ---------- the Excel file: our own blank workbook with this week typed into "Week 1" ---------- */
  function serial(s) { return Math.round(utc(s).getTime() / 864e5) + 25569; }
  function sheet(x) {
    var W = week(), clean = function (v) { return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, 60); };
    if (S.biz.trim()) x = G.cell(x, CELLS.biz, clean(S.biz.trim()));
    x = G.cell(x, CELLS.start, serial(W[0])); x = G.cell(x, CELLS.brk, brk()); x = G.cell(x, CELLS.over, num(S.over, 0, 168, 40));
    used().forEach(function (o, k) {
      var r = CELLS.row + k; x = G.cell(x, 'A' + r, clean(nm(o.p, o.i))); if (o.p.role.trim()) x = G.cell(x, 'B' + r, clean(o.p.role.trim())); if (rate(o.p)) x = G.cell(x, 'C' + r, rate(o.p));
      W.forEach(function (d, j) { var q = parse(get(o.p, d)), a = CELLS.cols[j * 2] + r, b = CELLS.cols[j * 2 + 1] + r; if (q.t === 'shift') { x = G.cell(x, a, (q.s % 1440) / 1440); x = G.cell(x, b, (q.e % 1440) / 1440); } else if (q.t === 'off' || q.t === 'note') x = G.cell(x, a, clean(q.label)); });
    });
    if (S.paper === 'a4') x = G.swap(x, 'paperSize="1"', 'paperSize="9"'); return x;
  }
  function make() {
    return fetch(FILE).then(function (r) { if (!r.ok) throw new Error('file ' + r.status); return r.arrayBuffer(); }).then(function (b) {
      var job = { 'xl/worksheets/sheet1.xml': sheet }; if (S.clock === '24' || !US) job['xl/styles.xml'] = function (x) { if (S.clock === '24') x = x.split('h:mm a/p').join('hh:mm'); if (!US) x = x.split('ddd mmm d').join('ddd d mmm').split('mmm d, yyyy').join('d mmm yyyy'); return x; };
      return G.patch(b, job, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    });
  }

  /* ---------- the paper: preview, print and the blank PDFs ---------- */
  function h(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function paper(o) {
    o = o || {}; var W = week(), C = compute(), pay = S.showPay && !o.blank && !o.hourly, head, rows = '', foot = '';
    var top = '<div class="pp-top"><div><h2>' + (o.hourly ? 'Weekly schedule' : 'Work schedule') + '</h2><p>' + (o.blank ? '' : h(S.biz.trim())) + '</p></div><div class="pp-wk">' + (o.blank ? (o.hourly ? 'Name <i></i> Week of <i></i>' : 'Business <i></i> Week of <i></i>') : 'Week of <b>' + h(title()) + '</b>') + '</div></div>';
    if (o.hourly) {
      var order = [1, 2, 3, 4, 5, 6, 0], t; head = '<tr><th class="t">Time</th>' + order.map(function (d) { return '<th>' + LONG[d] + '</th>'; }).join('') + '</tr>';
      for (t = 6; t < 22; t++) rows += '<tr><td class="t">' + (t % 12 || 12) + (t < 12 ? ' am' : ' pm') + '</td>' + '<td></td>'.repeat(7) + '</tr>';
      return '<div class="pp pp-blank pp-hr">' + top + '<table><thead>' + head + '</thead><tbody>' + rows + '</tbody></table><p class="pp-f">Free template from tools.gantry.work</p></div>';
    }
    head = '<tr><th class="t n">Name</th>' + W.map(function (d) { return '<th>' + (o.blank ? LONG[utc(d).getUTCDay()] + '<span></span>' : DAYS[utc(d).getUTCDay()] + '<span>' + h(short(d)) + '</span>') + '</th>'; }).join('') + '<th class="h">Hours</th>' + (pay ? '<th class="m">Pay</th>' : '') + '</tr>';
    if (o.blank) { for (var i = 0; i < (o.rows || 12); i++) rows += '<tr>' + '<td></td>'.repeat(9) + '</tr>'; }
    else {
      var U = used(); U.forEach(function (u) { var r = C.people[u.i]; rows += '<tr><td class="t n"><b>' + h(nm(u.p, u.i)) + '</b>' + (u.p.role.trim() ? '<small>' + h(u.p.role.trim()) + '</small>' : '') + '</td>' + r.cells.map(function (c) { return '<td' + (c.q.t === 'shift' ? '' : ' class="o"') + '>' + h(cellText(c.q)) + '</td>'; }).join('') + '<td class="h">' + hrs(r.min) + '</td>' + (pay ? '<td class="m">' + (r.pay === null ? '' : money(r.pay)) + '</td>' : '') + '</tr>'; });
      if (!U.length) rows = '<tr><td colspan="' + (pay ? 10 : 9) + '">No people yet.</td></tr>';
      foot = '<tfoot><tr><td class="t n">People on</td>' + C.days.map(function (d) { return '<td>' + d.on + '</td>'; }).join('') + '<td class="h">' + hrs(C.min) + '</td>' + (pay ? '<td class="m">' + money(C.pay) + '</td>' : '') + '</tr></tfoot>';
    }
    return '<div class="pp' + (o.blank ? ' pp-blank' : '') + (!o.blank && used().length > 11 ? ' pp-tight' : '') + (pay ? ' pp-pay' : '') + '">' + top + '<table><thead>' + head + '</thead><tbody>' + rows + '</tbody>' + foot + '</table><p class="pp-f">' + (o.blank ? 'Free template from tools.gantry.work' : (brk() ? 'Hours are after a ' + brk() + ' minute unpaid break on shifts over 6 hours. ' : '') + 'Made at tools.gantry.work') + '</p></div>';
  }
  var held = null;               /* render_schedule.cjs prints an empty form instead of what is typed */
  function toSheet() {
    var sh = $('sheet'); if (!sh) { sh = document.createElement('div'); sh.id = 'sheet'; document.body.appendChild(sh); }
    var st = $('wsPage'); if (!st) { st = document.createElement('style'); st.id = 'wsPage'; document.head.appendChild(st); }
    st.textContent = '@page{size:' + ((held ? held.paper : S.paper) === 'a4' ? 'A4' : 'letter') + ' landscape;margin:9mm}';
    sh.innerHTML = paper(held);
  }
  window.addEventListener('beforeprint', toSheet);

  /* ---------- the screen ---------- */
  var grid = $('wsGrid'), lastCell = null, dayTab = 0;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function drawGrid() {
    var W = week(); lastCell = null;
    $('wsHead').innerHTML = '<span>Name, role, pay per hour</span>' + W.map(function (d) { return '<span><b>' + DAYS[utc(d).getUTCDay()] + '</b>' + h(short(d)) + '</span>'; }).join('') + '<span>Week</span>';
    $('wsTabs').innerHTML = W.map(function (d, j) { return '<button type="button" data-tab="' + j + '" aria-pressed="' + (j === dayTab) + '"><b>' + DAYS[utc(d).getUTCDay()] + '</b>' + utc(d).getUTCDate() + '</button>'; }).join('');
    grid.innerHTML = ''; grid.setAttribute('data-day', dayTab);
    S.people.forEach(function (p, i) {
      var r = el('div', 'ws-p'); r.setAttribute('data-i', i); var n = i + 1;
      r.innerHTML = '<div class="ws-who"><input type="text" class="ws-n" data-f="name" maxlength="40" autocomplete="off" autocapitalize="words" placeholder="Name ' + n + '" aria-label="Name of person ' + n + '" value="' + h(p.name) + '"><input type="text" class="ws-ro" data-f="role" maxlength="30" autocomplete="off" placeholder="Role" aria-label="Role of person ' + n + '" value="' + h(p.role) + '"><input type="text" class="ws-pay" data-f="pay" maxlength="12" inputmode="decimal" autocomplete="off" placeholder="Pay/h" aria-label="Pay per hour of person ' + n + ', optional" value="' + h(p.pay) + '"></div>' +
        W.map(function (d, j) { return '<div class="ws-c" data-d="' + j + '"><input type="text" data-d="' + j + '" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="-" aria-label="Person ' + n + ', ' + nice(d) + '" value="' + h(get(p, d)) + '"><small></small></div>'; }).join('') +
        '<div class="ws-tot"><b></b><span></span></div>' +
        '<button type="button" class="ws-dots" data-a="more" aria-expanded="false" aria-label="More for person ' + n + '">&hellip;</button>' +
        '<div class="ws-ra"><button type="button" data-a="down"' + (i >= S.people.length - 1 && S.people.length >= MAX ? ' disabled' : '') + '>Copy week to next person</button><button type="button" data-a="del">Remove</button></div>';
      grid.appendChild(r);
    });
    $('wsAdd').disabled = S.people.length >= MAX; $('wsAdd').textContent = S.people.length >= MAX ? '15 people, the most' : '+ Add a person';
    var cd = $('wsClrDay'); cd.innerHTML = '<option value="">Clear a day</option>' + W.map(function (d, j) { return '<option value="' + j + '">Clear ' + h(nice(d)) + '</option>'; }).join('');
    update();
  }
  function update() {
    var C = compute(), W = week(), rows = grid.children, i, j;
    for (i = 0; i < rows.length; i++) {
      var r = C.people[i], p = S.people[i], cs = rows[i].querySelectorAll('.ws-c');
      for (j = 0; j < 7; j++) { var c = r.cells[j], q = c.q, sm = cs[j].lastChild, inp = cs[j].firstChild; cs[j].setAttribute('data-t', q.t); sm.textContent = q.t === 'shift' ? range(q) + ' \u00b7 ' + hrs(c.min) + ' h' : q.t === 'bad' ? 'not read' : q.t === 'note' || q.t === 'off' ? '0 h' : ''; inp.setAttribute('aria-invalid', q.t === 'bad'); }
      var tot = rows[i].querySelector('.ws-tot'); tot.innerHTML = '<b>' + hrs(r.min) + ' h</b><span>' + (r.over ? 'over ' + C.limit + ' h' : r.pay !== null ? money(r.pay) : '') + '</span>'; rows[i].classList.toggle('over', r.over);
      rows[i].setAttribute('data-min', r.min); rows[i].setAttribute('data-pay', r.pay === null ? '' : r.pay);
    }
    var total = hrs(C.min), pay = C.pay ? money(C.pay) : '';
    $('wsH').textContent = total; $('wsM').textContent = pay || 'no pay typed'; $('wsM').className = !pay ? 'no' : pay.length > 10 ? 'long' : '';
    $('wsMs').textContent = pay ? 'plain hours x pay' + (C.paid < used().filter(function (o) { return C.people[o.i].min; }).length ? ', ' + C.paid + ' people with pay' : '') : 'pay is optional';
    $('wsO').textContent = C.over.length; $('wsOs').textContent = 'over ' + C.limit + ' hours' + (C.over.length ? ': ' + C.over.join(', ') : ''); $('wsOb').className = C.over.length ? 'hot' : '';
    var g = gaps(), ng = 0; g.list.forEach(function (d) { ng += d.segs.length; });
    $('wsG').textContent = g.set ? ng : '?'; $('wsGs').textContent = g.set ? (ng === 1 ? 'gap' : 'gaps') + ' under ' + g.need + (g.need === 1 ? ' person' : ' people') : 'gaps: add opening hours'; $('wsGb').className = ng ? 'hot' : '';
    $('wsDays').innerHTML = W.map(function (d, k) { var x = C.days[k]; return '<div><span>' + DAYS[utc(d).getUTCDay()] + '</span><b>' + x.on + '</b><i>' + (x.on === 1 ? 'person' : 'people') + '</i><em>' + hrs(x.min) + ' h</em></div>'; }).join('');
    $('wsGapList').innerHTML = !g.set ? '' : ng ? '<p><b>Not enough people:</b> breaks are not counted here.</p><ul>' + g.list.map(function (d) { return '<li><b>' + h(nice(d.day)) + '</b> ' + d.segs.map(function (s) { return fmt(s[0]) + ' to ' + fmt(s[1]) + ' (' + s[2] + ' of ' + g.need + ')'; }).join(', ') + '</li>'; }).join('') + '</ul>' : '<p class="ok">Every open hour has at least ' + g.need + (g.need === 1 ? ' person.' : ' people.') + '</p>';
    var W_ = []; if (C.bad.length) W_.push('Not read, so not counted: ' + C.bad.slice(0, 4).join('; ') + (C.bad.length > 4 ? ' and ' + (C.bad.length - 4) + ' more' : '') + '. Type it like 9-5, 9:30-18:00 or 10a-6p.'); if (C.long.length) W_.push('Longer than 16 hours, please check: ' + C.long.slice(0, 4).join('; ') + '.');
    $('wsWarn').hidden = !W_.length; $('wsWarn').innerHTML = W_.map(function (t) { return '<p>' + h(t) + '</p>'; }).join('');
    $('wsWeek').textContent = title();
    var sel = $('wsOne'), cur = sel.value, U = used(); sel.innerHTML = U.map(function (o) { return '<option value="' + o.p.id + '">' + h(nm(o.p, o.i)) + '</option>'; }).join('') || '<option value="">Nobody yet</option>'; if (U.some(function (o) { return o.p.id === cur; })) sel.value = cur;
    $('wsMsg').textContent = groupText(); preview();
  }
  function preview() { var box = $('wsView'); box.innerHTML = paper(); var p = box.firstChild, w = box.clientWidth; if (!w) return; var z = Math.min(1, w / 1000); p.style.transform = 'scale(' + z + ')'; box.style.height = Math.ceil(p.offsetHeight * z) + 'px'; }
  function controls() {
    $('wsBiz').value = S.biz; $('wsDate').value = S.date; $('wsBrkOn').checked = S.brkOn; $('wsBrk').value = S.brk; $('wsBrk').disabled = !S.brkOn; $('wsOver').value = S.over; $('wsNeed').value = S.need; $('wsClock').value = S.clock; $('wsPaper').value = S.paper; $('wsShowPay').checked = S.showPay;
    Array.prototype.forEach.call(T.querySelectorAll('[data-first]'), function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-first') === S.first); });
    Array.prototype.forEach.call(T.querySelectorAll('[data-open]'), function (e) { e.value = S.open[+e.getAttribute('data-open')]; });
    Array.prototype.forEach.call(T.querySelectorAll('[data-sv]'), function (e) { e.value = S.saved[+e.getAttribute('data-sv')][1]; });
    chips(); $('wsEg').hidden = !S.eg;
  }
  function chips() { Array.prototype.forEach.call(T.querySelectorAll('[data-chip]'), function (b) { var s = S.saved[+b.getAttribute('data-chip')]; if (s) b.querySelector('span').textContent = s[1]; }); }
  function all() { controls(); drawGrid(); }
  function save() { if (S.eg) return; /* an example never writes over the kept schedule */ try { localStorage.setItem('gt-ws', JSON.stringify(S)); } catch (e) {} }
  function mine() { if (S.eg) { S.eg = false; $('wsEg').hidden = true; } }
  function changed() { mine(); save(); update(); }
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function say(t, undo) { $('wsSay').textContent = t; $('wsUndo').hidden = !undo; $('wsNote').hidden = !t; }
  function keepUndo() { undoState = JSON.stringify(S); }

  grid.addEventListener('input', function (e) {
    var t = e.target, row = t.closest('.ws-p'); if (!row) return; var p = S.people[+row.getAttribute('data-i')];
    if (t.hasAttribute('data-d')) set(p, week()[+t.getAttribute('data-d')], t.value); else p[t.getAttribute('data-f')] = t.value;
    changed();
  });
  grid.addEventListener('focusin', function (e) { if (e.target.hasAttribute('data-d') && e.target.tagName === 'INPUT') lastCell = e.target; });
  grid.addEventListener('keydown', function (e) {   /* Enter goes to the next person, same day */
    if (e.key !== 'Enter' || !e.target.hasAttribute('data-d')) return; e.preventDefault(); var row = e.target.closest('.ws-p').nextElementSibling; if (row) row.querySelector('input[data-d="' + e.target.getAttribute('data-d') + '"]').focus();
  });
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return; var row = b.closest('.ws-p'), i = +row.getAttribute('data-i'), p = S.people[i], a = b.getAttribute('data-a');
    if (a === 'more') { var on = row.classList.toggle('open'); b.setAttribute('aria-expanded', on); return; }
    keepUndo();
    if (a === 'del') { S.people.splice(i, 1); delete S.days[p.id]; if (!S.people.length) S.people.push(person()); mine(); save(); drawGrid(); say('Removed ' + nm(p, i) + '.', true); return; }
    if (a === 'down') { var next = S.people[i + 1]; if (!next) { next = person('', p.role, ''); S.people.push(next); } week().forEach(function (d) { set(next, d, get(p, d)); }); mine(); save(); drawGrid(); say('Copied the week of ' + nm(p, i) + ' to ' + nm(next, i + 1) + '.', true); }
  });
  $('wsTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; dayTab = +b.getAttribute('data-tab'); grid.setAttribute('data-day', dayTab); lastCell = null; Array.prototype.forEach.call(this.children, function (c, j) { c.setAttribute('aria-pressed', j === dayTab); }); });
  Array.prototype.forEach.call(T.querySelectorAll('[data-chip]'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () {
      if (!lastCell || !lastCell.isConnected || !lastCell.offsetParent) { say('Tap a day box first, then a saved shift.', false); return; }
      var k = b.getAttribute('data-chip'), v = k === 'off' ? 'Off' : S.saved[+k][1], cell = lastCell, row = cell.closest('.ws-p'); cell.value = v; set(S.people[+row.getAttribute('data-i')], week()[+cell.getAttribute('data-d')], v); changed(); say('', false);
      /* on to the next box: the next day on a wide screen, the next person on a phone */
      var next = window.matchMedia('(max-width: 899px)').matches ? (row.nextElementSibling && row.nextElementSibling.querySelector('input[data-d="' + cell.getAttribute('data-d') + '"]')) : (row.querySelector('input[data-d="' + (+cell.getAttribute('data-d') + 1) + '"]') || (row.nextElementSibling && row.nextElementSibling.querySelector('input[data-d="0"]')));
      if (next) { lastCell = next; if (window.matchMedia('(pointer: fine)').matches) next.focus(); else { Array.prototype.forEach.call(grid.querySelectorAll('.ws-next'), function (q) { q.classList.remove('ws-next'); }); next.classList.add('ws-next'); } }
    });
  });
  Array.prototype.forEach.call(T.querySelectorAll('[data-sv]'), function (e) { e.addEventListener('input', function () { S.saved[+e.getAttribute('data-sv')][1] = e.value.slice(0, 24); chips(); save(); }); });
  Array.prototype.forEach.call(T.querySelectorAll('[data-open]'), function (e) { e.addEventListener('input', function () { S.open[+e.getAttribute('data-open')] = e.value; changed(); }); });
  $('wsSame').addEventListener('click', function () { var v = S.open[1]; S.open = S.open.map(function () { return v; }); controls(); changed(); });
  $('wsBiz').addEventListener('input', function () { S.biz = this.value; changed(); });
  $('wsNeed').addEventListener('input', function () { S.need = this.value; changed(); });
  $('wsBrk').addEventListener('input', function () { S.brk = this.value; changed(); });
  $('wsOver').addEventListener('input', function () { S.over = this.value; changed(); });
  $('wsBrkOn').addEventListener('change', function () { S.brkOn = this.checked; $('wsBrk').disabled = !S.brkOn; changed(); });
  $('wsShowPay').addEventListener('change', function () { S.showPay = this.checked; save(); update(); });
  $('wsPaper').addEventListener('change', function () { S.paper = this.value; save(); });
  $('wsClock').addEventListener('change', function () { S.clock = this.value; if (S.eg) example(S.eg, true); save(); all(); });
  function setWeek(d) { if (!okDate(d)) return; var k = S.eg; S.date = d; if (k) example(k, true); else save(); $('wsDate').value = S.date; say('', false); drawGrid(); if (!S.eg && !week().some(function (x) { return S.people.some(function (p) { return get(p, x); }); })) say('This week is empty. Press "Copy last week" to start from it.', false); }
  $('wsDate').addEventListener('change', function () { setWeek(this.value); });
  $('wsPrev').addEventListener('click', function () { setWeek(add(weekOf(S.date, S.first), -7)); });
  $('wsNext').addEventListener('click', function () { setWeek(add(weekOf(S.date, S.first), 7)); });
  Array.prototype.forEach.call(T.querySelectorAll('[data-first]'), function (b) { b.addEventListener('click', function () { if (+b.getAttribute('data-first') === S.first) return; var w = weekOf(S.date, S.first); S.first = +b.getAttribute('data-first'); S.date = add(w, S.first === 1 ? 1 : -1); dayTab = 0; if (S.eg) example(S.eg, true); else save(); controls(); drawGrid(); }); });
  $('wsAdd').addEventListener('click', function () { if (S.people.length >= MAX) return; S.people.push(person()); mine(); save(); drawGrid(); grid.lastChild.querySelector('.ws-n').focus(); });
  $('wsLast').addEventListener('click', function () {
    var W = week(), n = 0; if (!S.people.some(function (p) { return W.some(function (d) { return get(p, add(d, -7)); }); })) { say('Last week is empty, so there is nothing to copy.', false); return; }
    keepUndo(); S.people.forEach(function (p) { W.forEach(function (d) { var v = get(p, add(d, -7)); set(p, d, v); if (v) n++; }); }); mine(); save(); drawGrid(); say('Copied last week: ' + n + (n === 1 ? ' box.' : ' boxes.'), true);
  });
  $('wsClr').addEventListener('click', function () { keepUndo(); var W = week(); S.people.forEach(function (p) { W.forEach(function (d) { set(p, d, ''); }); }); mine(); save(); drawGrid(); say('This week is cleared.', true); });
  $('wsClrDay').addEventListener('change', function () { if (this.value === '') return; var d = week()[+this.value]; keepUndo(); S.people.forEach(function (p) { set(p, d, ''); }); mine(); save(); drawGrid(); say(nice(d) + ' is cleared.', true); });
  function empty() { var keep = S; keepUndo(); S = blank(); ['date', 'first', 'clock', 'paper'].forEach(function (k) { S[k] = keep[k]; }); save(); all(); say('Empty. Type your names.', true); grid.querySelector('.ws-n').focus({ preventScroll: true }); }
  /* from an example, "my own team" means the schedule kept on this device, if there is one */
  $('wsOwn').addEventListener('click', function () { var o = stored(); if (!o) { empty(); return; } restore(o); all(); say('This is your own schedule again.', false); });
  $('wsEmpty').addEventListener('click', empty);
  $('wsUndo').addEventListener('click', function () { if (!undoState) return; S = JSON.parse(undoState); undoState = null; if (!S.eg) save(); all(); say('Undone.', false); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-load]'), function (b) { b.addEventListener('click', function () {
    var k = b.getAttribute('data-load'), keep = S; if (!S.eg) keepUndo(); S = fresh(); ['date', 'first', 'clock', 'paper'].forEach(function (x) { S[x] = keep[x]; }); example(k, true); all(); say('Loaded the ' + k + ' example.', !!undoState); track('ws_example', { which: k });
    T.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }); });
  function copy(t, b, what) { var was = b.getAttribute('data-l') || b.textContent; b.setAttribute('data-l', was); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = was; }, 1600); }, function () { window.prompt('Copy this text:', t); }); track('ws_copy', { what: what }); }
  $('wsCopy').addEventListener('click', function () { copy(groupText(), this, 'group'); });
  $('wsCopyOne').addEventListener('click', function () { var t = oneText($('wsOne').value); if (t) copy(t, this, 'one'); });
  $('wsPrint').addEventListener('click', function () { toSheet(); track('ws_print'); window.print(); });
  function give(blob, name) { if (G) G.give(blob, name); }
  $('wsXlsx').addEventListener('click', function () { track('ws_file', { type: 'xlsx' }); make().then(function (b) { give(b, 'work-schedule-' + week()[0] + '.xlsx'); }, function () { say('The Excel file could not be made here. Use CSV, or the blank Excel file below.', false); }); });
  $('wsCsv').addEventListener('click', function () { track('ws_file', { type: 'csv' }); give(new Blob([csvText()], { type: 'text/csv;charset=utf-8' }), 'work-schedule-' + week()[0] + '.csv'); });
  window.addEventListener('resize', preview); if (document.fonts) document.fonts.ready.then(preview);

  /* ---------- start ---------- */
  function stored() { var o = null; try { o = JSON.parse(localStorage.getItem('gt-ws')); } catch (e) {} return o && Array.isArray(o.people) && o.days && typeof o.days === 'object' ? o : null; }
  function restore(o) {
    S = fresh(); Object.keys(S).forEach(function (k) { if (o[k] !== undefined && typeof o[k] === typeof S[k]) S[k] = o[k]; }); S.eg = false;
    S.people = S.people.slice(0, MAX); S.people.forEach(function (p) { uid = Math.max(uid, +String(p.id).slice(1) + 1 || uid); }); if (!S.people.length) S = blank(); if (!okDate(S.date)) S.date = nextMonday();
    var old = add(nextMonday(), -200); Object.keys(S.days).forEach(function (id) { Object.keys(S.days[id]).forEach(function (d) { if (d < old) delete S.days[id][d]; }); });
  }
  var o = stored(); if (o) restore(o); else { S = fresh(); example('cafe', true); }
  window.__ws = { parse: parse, compute: compute, gaps: gaps, group: groupText, one: oneText, csv: csvText, make: make, paper: paper, state: function () { return S; }, week: week, hold: function (x) { held = x; toSheet(); } };
  all();
})();
