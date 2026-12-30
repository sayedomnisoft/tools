/* Barcode generator page (30 Dec 2026). HTML from build_barcode.py. Own encoders, no library. Nothing is sent anywhere. */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var ev = function (n) { try { gtag('event', n); } catch (e) {} };
var NAMES = { c128: 'Code 128', ean13: 'EAN-13', upca: 'UPC-A', ean8: 'EAN-8', c39: 'Code 39', itf14: 'ITF-14' };

/* ---------- encoders ---------- */
/* Code 128: bar and space widths of values 0 to 105, then the stop pattern */
var C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
  '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
  '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
  '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
  '114131 311141 411131 211412 211214 211232 2331112').split(' ');
/* shortest list of symbol values, switching between set B (any character) and set C (digit pairs) */
function c128values(s) {
  var n = s.length, best = [], i;
  best[n] = { b: { cost: 0, out: [] }, c: { cost: 0, out: [] } };
  var pair = function (k) { return /^\d\d$/.test(s.substr(k, 2)); };
  for (i = n - 1; i >= 0; i--) {
    var viaB = { cost: 1 + best[i + 1].b.cost, out: [['b', s.charCodeAt(i) - 32]].concat(best[i + 1].b.out) };
    var viaC = pair(i) ? { cost: 1 + best[i + 2].c.cost, out: [['c', +s.substr(i, 2)]].concat(best[i + 2].c.out) } : null;
    best[i] = {
      b: viaC && viaC.cost + 1 < viaB.cost ? { cost: viaC.cost + 1, out: viaC.out } : viaB,
      c: viaC && viaC.cost <= viaB.cost + 1 ? viaC : { cost: viaB.cost + 1, out: viaB.out }
    };
  }
  var startC = n && best[0].c.cost <= best[0].b.cost && pair(0), path = (startC ? best[0].c : best[0].b).out;
  var set = startC ? 'c' : 'b', vals = [startC ? 105 : 104];
  path.forEach(function (p) { if (p[0] !== set) { set = p[0]; vals.push(set === 'c' ? 99 : 100); } vals.push(p[1]); });
  var sum = vals[0]; for (i = 1; i < vals.length; i++) sum += i * vals[i];
  vals.push(sum % 103, 106);
  return vals;
}
/* widths string (bar, space, bar ...) to bars [x, width] */
function fromWidths(str) {
  var bars = [], x = 0;
  for (var i = 0; i < str.length; i++) { var w = +str[i]; if (i % 2 === 0) bars.push([x, w]); x += w; }
  return { bars: bars, len: x };
}
function mod10(digits) { /* digits without the check digit, weight 3 on the last one */
  var s = 0; for (var i = 0; i < digits.length; i++) s += +digits[digits.length - 1 - i] * (i % 2 ? 1 : 3);
  return (10 - s % 10) % 10;
}
var LCODE = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
var RCODE = LCODE.map(function (p) { return p.replace(/[01]/g, function (c) { return c === '0' ? '1' : '0'; }); });
var GCODE = RCODE.map(function (p) { return p.split('').reverse().join(''); });
var PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
function fromBits(bits, long) {
  var bars = [], i = 0;
  while (i < bits.length) {
    if (bits[i] !== '1') { i++; continue; }
    var j = i; while (bits[j] === '1' && long(j) === long(i)) j++;
    bars.push([i, j - i, long(i)]); i = j;
  }
  return { bars: bars, len: bits.length };
}
/* Code 39: nine elements (bar, space, bar ...), w = wide */
var C39C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%*';
var C39P = ('nnnwwnwnn wnnwnnnnw nnwwnnnnw wnwwnnnnn nnnwwnnnw wnnwwnnnn nnwwwnnnn nnnwnnwnw wnnwnnwnn nnwwnnwnn ' +
  'wnnnnwnnw nnwnnwnnw wnwnnwnnn nnnnwwnnw wnnnwwnnn nnwnwwnnn nnnnnwwnw wnnnnwwnn nnwnnwwnn nnnnwwwnn ' +
  'wnnnnnnww nnwnnnnww wnwnnnnwn nnnnwnnww wnnnwnnwn nnwnwnnwn nnnnnnwww wnnnnnwwn nnwnnnwwn nnnnwnwwn ' +
  'wwnnnnnnw nwwnnnnnw wwwnnnnnn nwnnwnnnw wwnnwnnnn nwwnwnnnn nwnnnnwnw wwnnnnwnn nwwnnnwnn nwnwnwnnn ' +
  'nwnwnnnwn nwnnnwnwn nnnwnwnwn nwnnwnwnn').split(' ');
var ITF = ['nnwwn', 'wnnnw', 'nwnnw', 'wwnnn', 'nnwnw', 'wnwnn', 'nwwnn', 'nnnww', 'wnnwn', 'nwnwn'];
/* n and w elements to bars, narrow = 2 units, wide = 5 */
function fromNW(str) {
  var bars = [], x = 0;
  for (var i = 0; i < str.length; i++) { var w = str[i] === 'w' ? 5 : 2; if (i % 2 === 0) bars.push([x, w]); x += w; }
  return { bars: bars, len: x };
}
function itfString(d) {
  var s = 'nnnn';
  for (var i = 0; i < d.length; i += 2) for (var k = 0; k < 5; k++) s += ITF[+d[i]][k] + ITF[+d[i + 1]][k];
  return s + 'wnn';
}
var NEED = { ean13: 13, upca: 12, ean8: 8, itf14: 14 };
/* text to {type, data, bars, len, ql, qr, note} or {error}. ql and qr are the quiet zones */
function encode(type, text) {
  var t = String(text == null ? '' : text), bad = function (m) { return { error: m }; }, note = '', e;
  if (NEED[type]) {
    var d = t.replace(/[\s\-]/g, ''), L = NEED[type], nm = NAMES[type];
    if (!d) return bad('Type ' + (L - 1) + ' digits for ' + nm + '.');
    if (!/^\d+$/.test(d)) return bad(nm + ' takes digits only. For letters, choose Code 128.');
    if (d.length !== L - 1 && d.length !== L) return bad(nm + ' needs ' + (L - 1) + ' digits (we add the check digit) or all ' + L + '. You typed ' + d.length + '.');
    var c = mod10(d.slice(0, L - 1));
    if (d.length === L && +d[L - 1] !== c) return bad('The last digit does not fit the others. The right check digit is ' + c + ', so the full number would be ' + d.slice(0, L - 1) + c + '. Please compare it with your source.');
    note = d.length === L ? 'The check digit ' + c + ' is correct.' : 'We added the check digit ' + c + '.';
    d = d.slice(0, L - 1) + c;
    if (type === 'itf14') { e = fromNW(itfString(d)); e.ql = e.qr = 24; }
    else if (type === 'ean8') {
      var bits = '101' + d.slice(0, 4).split('').map(function (x) { return LCODE[x]; }).join('') + '01010' + d.slice(4).split('').map(function (x) { return RCODE[x]; }).join('') + '101';
      e = fromBits(bits, function (i) { return i < 3 || (i >= 31 && i < 36) || i >= 64; }); e.ql = e.qr = 7;
    } else {
      var f = type === 'upca' ? '0' + d : d, upc = type === 'upca';
      var b = '101' + f.slice(1, 7).split('').map(function (x, i) { return (PARITY[f[0]][i] === 'L' ? LCODE : GCODE)[x]; }).join('') + '01010' + f.slice(7).split('').map(function (x) { return RCODE[x]; }).join('') + '101';
      e = fromBits(b, function (i) { return i < (upc ? 10 : 3) || (i >= 45 && i < 50) || i >= (upc ? 85 : 92); });
      e.ql = upc ? 9 : 11; e.qr = upc ? 9 : 7;
    }
    e.data = d;
  } else if (type === 'c39') {
    var u = t.toUpperCase();
    if (!u.trim()) return bad('Type a text or a number.');
    var wrong = u.replace(/[0-9A-Z\-. $\/+%]/g, '');
    if (wrong) return bad('Code 39 cannot hold "' + wrong[0] + '". It takes A to Z, 0 to 9, space and - . $ / + %. Choose Code 128 for other signs.');
    if (u.length > 30) return bad('Please use 30 characters or fewer for Code 39.');
    if (u !== t) note = 'Code 39 has capital letters only, so we changed yours to capitals.';
    e = fromNW(('*' + u + '*').split('').map(function (ch) { return C39P[C39C.indexOf(ch)]; }).join('n'));
    e.ql = e.qr = 20; e.data = u;
  } else {
    type = 'c128';
    if (!t.trim()) return bad('Type a text or a number.');
    var odd = t.replace(/[ -~]/g, '');
    if (odd) return bad('Code 128 here takes English letters, digits and common signs. It cannot hold "' + Array.from(odd)[0] + '".');
    if (t.length > 48) return bad('Please use 48 characters or fewer. Long codes are hard to scan.');
    e = fromWidths(c128values(t).map(function (v) { return C128[v]; }).join(''));
    e.ql = e.qr = 10; e.data = t;
  }
  e.type = type; e.note = note; return e;
}
/* ---------- drawing: one list of boxes and texts, used by SVG and canvas ---------- */
function layout(e, o) {
  var two = e.type === 'c39' || e.type === 'itf14', unit = two ? 2 : 1; /* one narrow bar */
  var w = e.len + e.ql + e.qr, ean = e.type === 'ean13' || e.type === 'upca' || e.type === 'ean8';
  var show = o.text !== false, fs = o.fs || (ean ? 10 : Math.max(10 * unit, Math.round(w / 18)));
  var barH = o.barH || (ean ? 66 : e.type === 'itf14' ? Math.round(w * 0.22) : Math.max(50 * unit, Math.round(w * 0.28)));
  var bearer = e.type === 'itf14' ? 8 : 0, top = o.pad === 0 ? 0 : 4 * unit, rects = [], texts = [];
  var y = top + bearer;
  e.bars.forEach(function (b) { rects.push([e.ql + b[0], y, b[1], barH + (ean && b[2] && show ? Math.round(fs * 0.55) : 0)]); });
  if (bearer) { rects.push([0, top, w, bearer], [0, y + barH, w, bearer]); }
  var base = y + barH + bearer + Math.round(fs * (ean ? 0.95 : 1.05));
  var put = function (x, s, size) { texts.push([x, base, s, size || fs]); };
  var digits = function (s, from) { for (var i = 0; i < s.length; i++) put(e.ql + from + 7 * i + 3.5, s[i]); };
  if (show) {
    var d = e.data;
    if (e.type === 'ean13') { put(e.ql - 6, d[0]); digits(d.slice(1, 7), 3); digits(d.slice(7), 50); }
    else if (e.type === 'upca') { put(4, d[0], fs * 0.8); digits(d.slice(1, 6), 10); digits(d.slice(6, 11), 50); put(w - 4, d[11], fs * 0.8); }
    else if (e.type === 'ean8') { digits(d.slice(0, 4), 3); digits(d.slice(4), 36); }
    else {
      var str = e.type === 'itf14' ? d.replace(/^(\d)(\d\d)(\d{5})(\d{5})(\d)$/, '$1 $2 $3 $4 $5') : d;
      put(w / 2, str, Math.min(fs, w * 0.94 / (str.length * 0.62)));
    }
  }
  var h = show ? base + Math.round(fs * 0.3) + (o.pad === 0 ? 0 : 2 * unit) : y + barH + bearer + top;
  return { w: w, h: h, rects: rects, texts: texts };
}
var FONT = 'Menlo, Consolas, "DejaVu Sans Mono", "Courier New", monospace';
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var r2 = function (n) { return Math.round(n * 100) / 100; };
function svg(d, size) {
  var path = d.rects.map(function (r) { return 'M' + r[0] + ' ' + r[1] + 'h' + r[2] + 'v' + r[3] + 'h-' + r[2] + 'z'; }).join('');
  var tx = d.texts.map(function (t) { return '<text x="' + r2(t[0]) + '" y="' + r2(t[1]) + '" font-size="' + r2(t[3]) + '" text-anchor="middle" xml:space="preserve">' + esc(t[2]) + '</text>'; }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + d.w + ' ' + d.h + '" ' + size + '><rect width="' + d.w + '" height="' + d.h + '" fill="#fff"/><path fill="#000" shape-rendering="crispEdges" d="' + path + '"/><g fill="#000" font-family="' + esc(FONT) + '">' + tx + '</g></svg>';
}
function canvas(d) {
  var s = Math.max(4, Math.ceil(1200 / d.w)), c = document.createElement('canvas'); c.width = d.w * s; c.height = d.h * s;
  var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  d.rects.forEach(function (r) { g.fillRect(r[0] * s, r[1] * s, r[2] * s, r[3] * s); });
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  d.texts.forEach(function (t) { g.font = (t[3] * s) + 'px ' + FONT; g.fillText(t[2], t[0] * s, t[1] * s); });
  return c;
}

/* ---------- label list ---------- */
var SHEETS = { l30: { page: 'letter', unit: 'in', pw: 8.5, ph: 11, w: 2.625, h: 1, cols: 3, rows: 10, left: 0.1875, top: 0.5, px: 2.75, py: 1 },
  l80: { page: 'letter', unit: 'in', pw: 8.5, ph: 11, w: 1.75, h: 0.5, cols: 4, rows: 20, left: 0.28125, top: 0.5, px: 2.0625, py: 0.5 },
  a24: { page: 'A4', unit: 'mm', pw: 210, ph: 297, w: 70, h: 37, cols: 3, rows: 8, left: 0, top: 0.5, px: 70, py: 37 },
  a65: { page: 'A4', unit: 'mm', pw: 210, ph: 297, w: 38.1, h: 21.2, cols: 5, rows: 13, left: 4.75, top: 10.7, px: 40.6, py: 21.2 } };
function cells(line) {
  if (line.indexOf('\t') >= 0) return line.split('\t').map(function (x) { return x.trim(); });
  var sep = line.indexOf(',') < 0 && line.indexOf(';') >= 0 ? ';' : ',', out = [], cur = '', q = false;
  for (var i = 0; i < line.length; i++) {
    var c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && !cur.trim()) { q = true; cur = ''; }
    else if (c === sep) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  if (out.length > 3) { /* commas inside the name */
    var last = out[out.length - 1], isPrice = /^\D{0,4}\d+(\.\d+)?$/.test(last) || last === '';
    out = [out[0], out.slice(1, isPrice ? -1 : out.length).join(', '), isPrice ? last : ''];
  }
  return out;
}
function pick(type, code) {
  if (type !== 'auto') return type;
  var k = { 8: 'ean8', 12: 'upca', 13: 'ean13' }[code.length];
  return k && /^\d+$/.test(code) && +code[code.length - 1] === mod10(code.slice(0, -1)) ? k : 'c128';
}
function parseList(text, type) {
  var items = [], problems = [];
  String(text).split(/\r\n|\r|\n/).forEach(function (line, i) {
    if (!line.trim()) return;
    var f = cells(line), code = (f[0] || '').trim();
    if (!items.length && /^(code|sku|barcode)$/i.test(code)) return;
    if (!code) { if (f.join('')) problems.push('Line ' + (i + 1) + ': no code, so no label.'); return; }
    if (/^\d(\.\d+)?E\+\d+$/i.test(code)) { problems.push('Line ' + (i + 1) + ': ' + code + ' is a number that Excel shortened. Format the column as text and type it again.'); return; }
    var k = pick(type, code), e = encode(k, code);
    if (e.error) { problems.push('Line ' + (i + 1) + ': ' + e.error); return; }
    if (type === 'auto' && k === 'c128' && /^(\d{12}|\d{13})$/.test(code)) problems.push('Line ' + (i + 1) + ': the last digit of ' + code + ' is not a correct check digit, so it prints as Code 128.');
    items.push({ e: e, name: (f[1] || '').trim(), price: (f[2] || '').trim(), line: i + 1 });
  });
  return { items: items, problems: problems };
}
var MIN_BAR = 0.19; /* mm: thinner narrow bars get a warning */
function labelHtml(it, S, o) {
  var mm = S.unit === 'in' ? 25.4 : 1, W = S.w * mm, H = S.h * mm, small = H < 25, tiny = H < 15;
  var padX = tiny ? 1.5 : 2.5, padY = tiny ? 0.6 : small ? 1.2 : 2.5;
  var fsName = tiny ? 2 : small ? 2.4 : 3.2, fsNum = tiny ? 1.9 : small ? 2.3 : 2.8, fsPrice = tiny ? 2.2 : small ? 2.6 : 4.2;
  var price = o.price && it.price ? (/^[\d.,]+$/.test(it.price) ? o.cur + it.price : it.price) : '', name = o.name ? it.name : '';
  var lines = small ? (name || price ? (tiny ? fsName : fsPrice) * 1.2 : 0) : (name ? fsName * 1.25 : 0) + (price ? fsPrice * 1.2 : 0);
  var e = it.e, total = e.len + e.ql + e.qr, mod = Math.min((W - 2 * padX) / total, e.type === 'c39' || e.type === 'itf14' ? 0.2 : 0.4);
  var boxH = H - 2 * padY - lines - 0.3, ean = e.type === 'ean13' || e.type === 'upca' || e.type === 'ean8';
  var fs = o.text ? Math.min(fsNum / mod, ean ? 10 : 1e9) : 0;
  var extra = (o.text ? fs * 1.35 : 0) + (e.type === 'itf14' ? 16 : 0);
  var barH = Math.max(8, Math.floor(Math.min(boxH / mod - extra, 22 / mod)));
  var d = layout(e, { barH: barH, fs: fs || 1, text: o.text, pad: 0 });
  var code = svg(d, 'width="' + r2(d.w * mod) + 'mm" height="' + r2(d.h * mod) + 'mm"');
  var thin = mod * (e.type === 'c39' || e.type === 'itf14' ? 2 : 1) < MIN_BAR || d.h * mod > boxH + 0.5;
  var f = function (n) { return 'style="font-size:' + n + 'mm"'; };
  var head = '', foot = '';
  if (small) { if (name || price) head = '<div class="bc-l1" ' + f(tiny ? fsName : fsPrice) + '><span ' + f(fsName) + '>' + esc(name) + '</span><b>' + esc(price) + '</b></div>'; }
  else { if (name) head = '<div class="bc-nm" ' + f(fsName) + '>' + esc(name) + '</div>'; if (price) foot = '<div class="bc-pr" ' + f(fsPrice) + '>' + esc(price) + '</div>'; }
  return { html: '<div class="bc-in" style="padding:' + padY + 'mm ' + padX + 'mm">' + head + code + foot + '</div>', thin: thin };
}
function sheetPages(items, key, o) {
  var S = SHEETS[key], per = S.cols * S.rows, u = S.unit, pages = [], thin = [], total = 0;
  var at = Math.min(per, Math.max(1, o.start || 1)) - 1, cur = '';
  var num = function (n) { return Math.round(n * 1e5) / 1e5 + u; };
  items.forEach(function (it) {
    var l = labelHtml(it, S, o); if (l.thin) thin.push(it.line);
    for (var k = 0; k < o.copies && total < 2000; k++, total++) {
      if (at === per) { pages.push(cur); cur = ''; at = 0; }
      var col = at % S.cols, row = Math.floor(at / S.cols);
      cur += '<div class="bc-lab' + (o.lines ? ' out' : '') + '" data-n="' + (at + 1) + '" data-line="' + it.line + '" style="left:' + num(S.left + col * S.px + o.dx / (u === 'in' ? 25.4 : 1)) + ';top:' + num(S.top + row * S.py + o.dy / (u === 'in' ? 25.4 : 1)) + ';width:' + num(S.w) + ';height:' + num(S.h) + '">' + l.html + '</div>';
      at++;
    }
  });
  if (cur) pages.push(cur);
  var ph = u === 'in' ? S.ph - 0.01 : S.ph - 0.2;
  return { pages: pages.map(function (p) { return '<div class="bc-page" style="width:' + num(S.pw) + ';height:' + num(ph) + '">' + p + '</div>'; }), total: total, thin: thin, per: per, S: S };
}
function ownCodes(start, count, prefix) {
  if (!/^\d{1,12}$/.test(start)) return { error: 'Type the start number with digits only, up to 12 of them.' };
  if (!/^\d+$/.test(count) || +count < 1 || +count > 500) return { error: 'Type how many numbers you need, from 1 to 500.' };
  if (/[^ -~]|,|;/.test(prefix) || prefix.length > 10) return { error: 'Use a prefix of up to 10 English letters, digits or dashes.' };
  var out = [];
  for (var i = 0; i < +count; i++) { var n = String(+start + i); while (n.length < start.length) n = '0' + n; out.push(prefix + n); }
  return { codes: out };
}
window.GantryBarcode = { encode: encode, layout: layout, svg: svg, png: function (type, text, show) { return canvas(layout(encode(type, text), { text: show !== false })).toDataURL('image/png'); }, c128values: c128values, mod10: mod10, parseList: parseList, SHEETS: SHEETS };

/* ---------- page ---------- */
if (!$('bcText')) return;
var current = null;
function one() {
  var type = $('bcType').value, e = encode(type, $('bcText').value), out = $('bcOut'), msg = $('bcMsg');
  current = e.error ? null : e;
  ['bcSvg', 'bcPng', 'bcCopy'].forEach(function (id) { $(id).disabled = !current; });
  msg.className = e.error ? 'bc-msg bad' : 'bc-msg';
  msg.textContent = e.error || e.note || NAMES[e.type] + ' is ready.';
  if (e.error) { out.innerHTML = '<p>No barcode yet.</p>'; return; }
  var d = layout(e, { text: $('bcNum').checked });
  out.innerHTML = svg(d, 'width="' + Math.round(d.w * Math.max(1.6, Math.min(3, 440 / d.w))) + '" role="img" aria-label="' + esc(NAMES[e.type] + ' barcode for ' + e.data) + '"');
}
function save(blob, name) {
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
}
function fileName(ext) { return 'barcode-' + current.type + '-' + (current.data.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'code') + '.' + ext; }
var pngBlob = function () { var c = canvas(layout(current, { text: $('bcNum').checked })); return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); };
$('bcSvg').onclick = function () { var d = layout(current, { text: $('bcNum').checked }); save(new Blob([svg(d, 'width="' + d.w * 4 + '" height="' + d.h * 4 + '"')], { type: 'image/svg+xml' }), fileName('svg')); ev('barcode_svg'); };
$('bcPng').onclick = function () { var n = fileName('png'); pngBlob().then(function (b) { save(b, n); }); ev('barcode_png'); };
if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
  $('bcCopy').hidden = false;
  $('bcCopy').onclick = function () {
    var done = function (t) { $('bcMsg').textContent = t; };
    try { navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob() })]).then(function () { done('Picture copied. Paste it where you need it.'); }, function () { done('Your browser did not allow copying. Download the PNG instead.'); }); }
    catch (x) { done('Your browser did not allow copying. Download the PNG instead.'); }
    ev('barcode_copy');
  };
}
$('bcText').oninput = one; $('bcNum').onchange = one;
var SAMPLE = { c128: 'SHELF-0042', ean13: '200012345678', upca: '21234567890', ean8: '2012345', c39: 'BIN A-17', itf14: '1200012345678' };
var lastType = $('bcType').value;
$('bcType').onchange = function () { var t = $('bcType').value; if ($('bcText').value === SAMPLE[lastType]) $('bcText').value = SAMPLE[t]; lastType = t; one(); };

/* label sheet */
var KEY = 'bc_list_v1', EXAMPLE = $('bcList').value, pageStyle = document.createElement('style'); document.head.appendChild(pageStyle);
try { var saved = localStorage.getItem(KEY); if (saved && saved.trim()) $('bcList').value = saved; } catch (x) {}
var int = function (id, lo, hi, def) { var v = parseInt($(id).value, 10); return isNaN(v) ? def : Math.min(hi, Math.max(lo, v)); };
var dec = function (id) { var v = parseFloat($(id).value); return isNaN(v) ? 0 : Math.min(5, Math.max(-5, v)); };
var last = null;
function sheet() {
  var key = $('bcSheetKind').value, S = SHEETS[key], per = S.cols * S.rows;
  $('bcStart').max = per;
  var p = parseList($('bcList').value, $('bcLType').value);
  var o = { copies: int('bcCopies', 1, 500, 1), start: int('bcStart', 1, per, 1), name: $('bcShowName').checked, price: $('bcShowPrice').checked, text: true, cur: $('bcCur').value, lines: $('bcLines').checked, dx: dec('bcDx'), dy: dec('bcDy') };
  var r = sheetPages(p.items, key, o); last = r;
  $('sheet').innerHTML = r.pages.join('');
  pageStyle.textContent = '@page { size: ' + S.page + '; margin: 0; }';
  var warn = p.problems.slice(0, 8);
  if (p.problems.length > 8) warn.push('And ' + (p.problems.length - 8) + ' more lines with a problem.');
  if (r.thin.length) warn.push('Line ' + r.thin.slice(0, 6).join(', ') + ': the code is long for this label and may not scan. Use a shorter code or a bigger label.');
  if ($('bcStart').value && +$('bcStart').value > per) warn.push('This sheet has ' + per + ' labels, so we start at number ' + per + '.');
  if (r.total >= 2000) warn.push('We stop at 2,000 labels. Print the rest in a second round.');
  $('bcWarn').innerHTML = warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join(''); $('bcWarn').hidden = !warn.length;
  $('bcCount').textContent = r.total ? r.total.toLocaleString('en-US') + (r.total === 1 ? ' label on ' : ' labels on ') + r.pages.length + (r.pages.length === 1 ? ' sheet' : ' sheets') + (S.page === 'letter' ? ', US Letter.' : ', A4.') : 'No labels yet. Type at least one line.';
  $('bcPrint').disabled = !r.total;
  $('bcPrev').innerHTML = r.pages.length ? r.pages[0] : '';
  fit();
}
function fit() {
  var pg = $('bcPrev').firstChild; if (!pg) { $('bcPrev').style.height = '0'; return; }
  var k = Math.min(1, $('bcPrev').clientWidth / pg.offsetWidth);
  pg.style.transform = 'scale(' + k + ')'; $('bcPrev').style.height = Math.ceil(pg.offsetHeight * k) + 'px';
}
var timer;
function later() { clearTimeout(timer); timer = setTimeout(function () { sheet(); try { var v = $('bcList').value; if (v === EXAMPLE) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (x) {} }, 200); }
['bcList', 'bcCopies', 'bcStart', 'bcCur', 'bcDx', 'bcDy'].forEach(function (id) { $(id).addEventListener('input', later); });
['bcSheetKind', 'bcLType', 'bcShowName', 'bcShowPrice', 'bcLines'].forEach(function (id) { $(id).addEventListener('change', sheet); });
$('bcExample').onclick = function () { $('bcList').value = EXAMPLE; later(); };
$('bcClear').onclick = function () { $('bcList').value = ''; later(); $('bcList').focus(); };
$('bcPrint').onclick = function () { clearTimeout(timer); sheet(); ev('barcode_print'); window.print(); };
window.addEventListener('resize', fit);

/* number helper */
var made = [];
function numbers() {
  var r = ownCodes($('bcFrom').value.trim(), $('bcMany').value.trim(), $('bcPre').value.trim()), msg = $('bcNumMsg');
  made = r.codes || [];
  msg.textContent = r.error || ''; msg.hidden = !r.error;
  $('bcNums').value = made.join('\n');
  $('bcNumCopy').disabled = $('bcNumUse').disabled = !made.length;
}
['bcFrom', 'bcMany', 'bcPre'].forEach(function (id) { $(id).oninput = numbers; });
$('bcNumCopy').onclick = function () {
  var b = $('bcNumCopy');
  navigator.clipboard.writeText(made.join('\n')).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy the list'; }, 1500); }, function () { $('bcNums').select(); b.textContent = 'Press copy on your keyboard'; });
};
$('bcNumUse').onclick = function () {
  $('bcList').value = made.join('\n'); $('bcLType').value = 'c128'; later(); $('labels').scrollIntoView();
};
one(); sheet(); numbers();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
