/* Packing slip and packing list maker (29 Dec 2026). HTML from build_packing.py, which also holds the example (#plEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), EX = JSON.parse($('plEx').textContent), KEY = 'pl_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const US = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/.test(zone) || zone === 'UTC';
const PAPER = US || /^America\//.test(zone) ? 'Letter' : 'A4';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(US ? 'en-US' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const HEAD = ['from', 'to', 'buyer', 'order', 'invoice', 'date', 'transport', 'carrier', 'marks', 'note', 'thanks'], LK = ['c', 'n', 'code', 'd', 'o', 's', 'nw', 'gw', 'l', 'w', 'h'];
const line = o => { const r = {}; LK.forEach(k => { r[k] = o && o[k] != null ? String(o[k]) : ''; }); return r; };
function example(mode, unit) { const e = EX[unit], S = { mode, unit, paper: PAPER, logo: '', ex: true, lines: e.lines.map(line) }; HEAD.forEach(k => { S[k] = e.head[k] || ''; }); S.date = today(); return S; }
function empty(S) { const R = { mode: S.mode, unit: S.unit, paper: S.paper, logo: S.logo, ex: false, lines: [line()] }; HEAD.forEach(k => { R[k] = ''; }); R.date = today(); return R; }
function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.lines)) return null; const S = { mode: o.mode === 'list' ? 'list' : 'slip', unit: o.unit === 'metric' ? 'metric' : 'us', paper: ['A4', 'Letter', '46'].includes(o.paper) ? o.paper : PAPER, logo: /^data:image\//.test(o.logo || '') ? o.logo : '', ex: false, lines: o.lines.slice(0, 500).map(line) }; HEAD.forEach(k => { S[k] = String(o[k] || ''); }); if (!S.lines.length) S.lines = [line()]; return S; } catch (e) { return null; }
}
/* ---------- numbers ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/\s/g, ''); if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e12 ? n : null;
}
const fmt = (x, d) => x.toLocaleString('en-US', { maximumFractionDigits: d === undefined ? 2 : d });
const U = u => u === 'us' ? { wt: 'lb', len: 'in', vol: 'cu ft', div: 1728, dp: 2 } : { wt: 'kg', len: 'cm', vol: 'm\u00b3', div: 1000000, dp: 3 };
function calc(S) {
  const u = U(S.unit), seen = new Set(), T = { cartons: 0, ordered: 0, pieces: 0, left: 0, net: 0, gross: 0, volume: 0 }, warn = [];
  const L = S.lines.map((r, i) => {
    const o = read(r.o), s = read(r.s), nw = read(r.nw), gw = read(r.gw), l = read(r.l), w = read(r.w), h = read(r.h), c = r.c.trim(), used = !!(r.d.trim() || r.code.trim() || o !== null || s !== null);
    const m = c.match(/^(\d{1,6})\s*(?:-|to)\s*(\d{1,6})$/i), key = c.toLowerCase();
    let auto = !c ? 0 : m ? Math.max(0, m[2] - m[1] + 1) : seen.has(key) ? 0 : 1; if (c) seen.add(key);
    const n = read(r.n) === null ? auto : read(r.n), left = o === null ? null : Math.round((o - (s || 0)) * 100) / 100, size = l !== null && w !== null && h !== null, vol = size ? n * l * w * h / u.div : null;
    T.cartons += n; T.ordered += o || 0; T.pieces += s || 0; T.left += left > 0 ? left : 0; T.net += nw || 0; T.gross += gw || 0; T.volume += vol || 0;
    LK.forEach(k => { if (['o', 's', 'nw', 'gw', 'l', 'w', 'h', 'n'].includes(k) && r[k].trim() && read(r[k]) === null) warn.push('Line ' + (i + 1) + ': "' + r[k].slice(0, 14) + '" is not a number, so it is not counted.'); });
    if (left < 0) warn.push('Line ' + (i + 1) + ': more shipped than ordered.');
    if (S.mode === 'list') {
      if (used && !c) warn.push('Line ' + (i + 1) + ' has goods but no carton number.');
      if (size && !n) warn.push('Line ' + (i + 1) + ' has a size but 0 cartons, so its volume is not counted. Type the size on the first line of the carton.');
      if (!size && (l !== null || w !== null || h !== null)) warn.push('Line ' + (i + 1) + ': type length, width and height to get the volume.');
    }
    return { o, s, nw, gw, l, w, h, n, auto, left, size, vol, used: used || !!c || nw !== null || gw !== null };
  });
  for (const k in T) T[k] = Math.round(T[k] * 1e6) / 1e6;
  if (S.mode === 'list' && T.gross && T.gross < T.net) warn.push('Total gross weight is less than total net weight. Gross weight includes the carton.');
  return { L, T, u, warn };
}
const leftText = x => x === null ? '' : x < 0 ? fmt(-x) + ' over' : fmt(x);
const num = (x, d) => x === null ? '' : fmt(x, d);
/* ---------- the paper: preview, print, copy and the blank PDFs ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, list = S.mode === 'list', C = calc(S), u = C.u, T = C.T, small = S.paper === '46' && !list;
  const rows = blank ? Array.from({ length: opt.rows || 16 }, () => null) : S.lines.map((r, i) => [r, C.L[i]]).filter(x => x[1].used);
  const box = (label, v) => `<div class="pp-b"><span>${label}</span><div>${nl(v)}</div></div>`;
  const meta = (label, v) => blank || v ? `<div class="pp-m"><span>${label}</span><b>${blank ? '' : esc(v)}</b></div>` : '';
  const th = list ? ['Carton', 'Item', 'Ordered', 'Shipped', 'Still to come', 'Net ' + (blank ? 'weight' : u.wt), 'Gross ' + (blank ? 'weight' : u.wt), 'Size' + (blank ? '' : ' ' + u.len)] : ['Item', 'Ordered', 'Shipped', 'Still to come'];
  const item = r => (r.code ? `<small>${esc(r.code)}</small>` : '') + esc(r.d);
  const body = rows.map(x => {
    if (!x) return `<tr>${th.map(() => '<td></td>').join('')}</tr>`;
    const r = x[0], c = x[1];
    return list ? `<tr><td class="c">${esc(r.c)}</td><td class="t">${item(r)}</td><td>${num(c.o)}</td><td>${num(c.s)}</td><td>${leftText(c.left)}</td><td>${num(c.nw)}</td><td>${num(c.gw)}</td><td>${c.size ? [c.l, c.w, c.h].map(v => fmt(v)).join(' x ') : ''}</td></tr>`
      : `<tr><td class="t">${item(r)}</td><td>${num(c.o)}</td><td>${num(c.s)}</td><td>${leftText(c.left)}</td></tr>`;
  }).join('');
  const tot = v => blank ? '' : v;
  const foot = list ? `<tr class="pp-tot"><td class="t" colspan="2">Total</td><td>${tot(fmt(T.ordered))}</td><td>${tot(fmt(T.pieces))}</td><td>${tot(fmt(T.left))}</td><td>${tot(fmt(T.net))}</td><td>${tot(fmt(T.gross))}</td><td></td></tr>`
    : `<tr class="pp-tot"><td class="t">Total</td><td>${tot(fmt(T.ordered))}</td><td>${tot(fmt(T.pieces))}</td><td>${tot(fmt(T.left))}</td></tr>`;
  const sum = list ? `<div class="pp-sum">${[['Cartons', fmt(T.cartons)], ['Pieces', fmt(T.pieces)], ['Net weight', fmt(T.net) + ' ' + u.wt], ['Gross weight', fmt(T.gross) + ' ' + u.wt], ['Volume', fmt(T.volume, u.dp) + ' ' + u.vol]].map(a => `<div><span>${a[0]}</span><b>${blank ? '' : a[1]}</b></div>`).join('')}</div>` : '';
  const meta1 = list ? meta('Order no.', S.order) + meta('Invoice no.', S.invoice) + meta('Date of shipment', blank ? '' : fdate(S.date)) + meta('Transport', S.transport) + meta('Carrier', S.carrier)
    : meta('Order number', S.order) + meta('Date', blank ? '' : fdate(S.date));
  return `<div class="pp ${list ? 'pp-list' : 'pp-slip'}${small ? ' pp-46' : ''}${blank ? ' pp-blank' : ''}">
<div class="pp-top">${S.logo && !blank ? `<img src="${esc(S.logo)}" alt="Logo">` : '<i></i>'}<h2>${list ? 'PACKING LIST' : 'PACKING SLIP'}</h2></div>
<div class="pp-ad">${box(list ? 'From (seller and shipper)' : 'From', blank ? '' : S.from)}${box('Ship to', blank ? '' : S.to)}${list && (blank || S.buyer.trim()) ? box('Buyer, if not the same', blank ? '' : S.buyer) : ''}</div>
<div class="pp-ms">${meta1}</div>
${list && (blank || S.marks.trim()) ? `<div class="pp-mk">${meta('Package type and marks', S.marks) }</div>` : ''}
<table><thead><tr>${th.map((h, i) => `<th class="${list ? (i === 0 ? 'c' : i === 1 ? 't' : '') : (i === 0 ? 't' : '')}">${h}</th>`).join('')}</tr></thead><tbody>${body}${foot}</tbody></table>
${sum}${blank ? '<div class="pp-note"><span>Note</span></div><p class="pp-sign">Packed by ______________________ &nbsp; Date ____________</p>' : `${S.note.trim() ? `<div class="pp-note">${nl(S.note)}</div>` : ''}${S.thanks.trim() ? `<p class="pp-th">${nl(S.thanks)}</p>` : ''}`}
</div>`;
}
function copyText(S) {
  const C = calc(S), u = C.u, T = C.T, list = S.mode === 'list', one = s => String(s).replace(/\s*\n\s*/g, ', ').replace(/\t/g, ' ');
  const safe = s => { const t = one(s); return /^[=+\-@]/.test(t) ? "'" + t : t; };
  const out = [list ? 'Packing list' : 'Packing slip'], put = (l, v) => { if (v.trim()) out.push(l + ': ' + one(v)); };
  put('From', S.from); put('Ship to', S.to); if (list) put('Buyer', S.buyer); put('Order number', S.order); if (list) put('Invoice number', S.invoice); put(list ? 'Date of shipment' : 'Date', fdate(S.date)); if (list) { put('Transport', S.transport); put('Carrier', S.carrier); put('Marks', S.marks); }
  const H = list ? ['Carton no.', 'Item no.', 'Description', 'Ordered', 'Shipped', 'Net weight ' + u.wt, 'Gross weight ' + u.wt, 'Length ' + u.len, 'Width ' + u.len, 'Height ' + u.len, 'Cartons', 'Still to come'] : ['Item no.', 'Description', 'Ordered', 'Shipped', 'Still to come'];
  out.push('', H.join('\t'));
  S.lines.forEach((r, i) => { const c = C.L[i]; if (!c.used) return; const n = v => v === null ? '' : String(v);
    out.push((list ? [safe(r.c), safe(r.code), safe(r.d), n(c.o), n(c.s), n(c.nw), n(c.gw), n(c.l), n(c.w), n(c.h), n(c.n), n(c.left)] : [safe(r.code), safe(r.d), n(c.o), n(c.s), n(c.left)]).join('\t')); });
  if (list) out.push('', `Total: ${fmt(T.cartons)} cartons, ${fmt(T.pieces)} pieces, net ${fmt(T.net)} ${u.wt}, gross ${fmt(T.gross)} ${u.wt}, volume ${fmt(T.volume, u.dp)} ${u.vol}`);
  else out.push('', `Total: ${fmt(T.ordered)} ordered, ${fmt(T.pieces)} shipped, ${fmt(T.left)} still to come`);
  put('Note', S.note); if (S.thanks.trim()) out.push(one(S.thanks));
  return out.join('\n');
}
/* ---------- paste from a spreadsheet ---------- */
const ORDER = { slip: ['code', 'd', 'o', 's'], list: ['c', 'code', 'd', 'o', 's', 'nw', 'gw', 'l', 'w', 'h', 'n'] };
const NAMES = [['c', /^carton( ?(no\.?|number|#))?$/], ['n', /^(cartons|number of cartons|ctns)$/], ['code', /^(item( ?(no\.?|number|code|#))?|sku|code|part( ?(no\.?|number))?)$/], ['d', /^(description|product|goods|item name|name)$/], ['o', /^(ordered|order qty|qty ordered|quantity ordered)$/], ['s', /^(shipped|packed|qty|quantity|qty shipped|quantity shipped|pieces|pcs)$/], ['nw', /^net( weight| wt)?( ?\(?(kg|lb)s?\)?)?$/], ['gw', /^gross( weight| wt)?( ?\(?(kg|lb)s?\)?)?$/], ['l', /^length( ?\(?(cm|in)\)?)?$/], ['w', /^width( ?\(?(cm|in)\)?)?$/], ['h', /^height( ?\(?(cm|in)\)?)?$/], ['skip', /^(still to come|back ?order(ed)?|volume.*|total.*)$/]];
function parsePaste(text, mode) {
  let rows = String(text).replace(/\r/g, '').split('\n').filter(x => x.trim()).map(x => x.split('\t').map(c => c.trim()));
  if (!rows.length) return [];
  const names = rows[0].map(c => { const f = NAMES.find(n => n[1].test(c.toLowerCase())); return f ? f[0] : null; });
  let map = null; if (names.filter(Boolean).length >= 2) { map = names; rows = rows.slice(1); }
  return rows.slice(0, 500).map(r => {
    const o = {}; let m = map;
    if (!m) m = r.length === 1 ? ['d'] : r.length === 2 ? ['d', 's'] : r.length === 3 ? ['d', 'o', 's'] : ORDER[mode];
    m.forEach((k, i) => { if (k && k !== 'skip' && r[i] !== undefined) o[k] = r[i].slice(0, 200); });
    if (!m.includes('o') && o.s !== undefined) o.o = o.s;          // one quantity only: ordered and shipped are the same
    return line(o);
  });
}
/* ---------- the page ---------- */
let S = load() || example('slip', US ? 'us' : 'metric');
const tool = $('maker'), view = $('plView'), rowsBox = $('plLines');
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
const fld = (i, k, label, v, cls, mode) => `<label class="${cls || ''}"><span>${label}</span><input type="text" data-k="${k}" id="ln${i}_${k}" value="${esc(v)}" autocomplete="off"${mode ? ' inputmode="decimal"' : ''} maxlength="${k === 'd' ? 160 : mode ? 13 : 30}"></label>`;
function drawLines() {
  const list = S.mode === 'list', u = U(S.unit);
  rowsBox.innerHTML = S.lines.map((r, i) => `<fieldset class="pl-ln" data-i="${i}"><legend>Line ${i + 1}</legend><button type="button" class="pl-x" aria-label="Remove line ${i + 1}">Remove</button>
<div class="pl-l1">${fld(i, 'd', 'Description', r.d, 'pl-d')}${fld(i, 'code', 'Item no.', r.code)}</div>
<div class="pl-l2">${fld(i, 'o', 'Ordered', r.o, '', 1)}${fld(i, 's', 'Shipped', r.s, '', 1)}<div class="pl-out"><span>Still to come</span><output></output></div></div>
${list ? `<div class="pl-l3">${fld(i, 'c', 'Carton no.', r.c)}${fld(i, 'n', 'Cartons', r.n, '', 1)}${fld(i, 'nw', 'Net ' + u.wt, r.nw, '', 1)}${fld(i, 'gw', 'Gross ' + u.wt, r.gw, '', 1)}</div>
<div class="pl-l4">${fld(i, 'l', 'Length ' + u.len, r.l, '', 1)}${fld(i, 'w', 'Width ' + u.len, r.w, '', 1)}${fld(i, 'h', 'Height ' + u.len, r.h, '', 1)}</div>` : ''}</fieldset>`).join('');
}
function fit() {
  const p = view.firstElementChild; if (!p) return; const small = p.classList.contains('pp-46'), base = small ? 384 : 760, room = view.clientWidth;
  if (!room) return; p.style.zoom = Math.min(1, (small ? Math.min(room, 330) : room) / base);
}
function out() {
  const C = calc(S), T = C.T, u = C.u, list = S.mode === 'list';
  const cell = (v, l) => `<div><b${String(v).length > 9 ? ' class="long"' : ''}>${v}</b><span>${l}</span></div>`;
  $('plSum').innerHTML = list ? cell(fmt(T.cartons), T.cartons === 1 ? 'carton' : 'cartons') + cell(fmt(T.pieces), 'pieces') + cell(fmt(T.net), u.wt + ' net') + cell(fmt(T.gross), u.wt + ' gross') + cell(fmt(T.volume, u.dp), u.vol)
    : cell(fmt(T.ordered), 'ordered') + cell(fmt(T.pieces), 'shipped') + cell(fmt(T.left), 'still to come');
  rowsBox.querySelectorAll('.pl-ln').forEach((f, i) => { f.querySelector('output').textContent = leftText(C.L[i].left) || '0'; const n = f.querySelector('[data-k="n"]'); if (n) n.placeholder = String(C.L[i].auto); });
  const w = $('plWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 4).map(x => `<p>${esc(x)}</p>`).join('') + (C.warn.length > 4 ? `<p>And ${C.warn.length - 4} more.</p>` : '');
  view.innerHTML = paper(S); fit();
}
function draw() {
  tool.dataset.mode = S.mode; press('plMode', S.mode); press('plUnit', S.unit); press('plPaper', S.paper === '46' && S.mode === 'list' ? (PAPER) : S.paper);
  HEAD.forEach(k => { const e = $('h_' + k); if (e) e.value = S[k]; });
  $('plEg').hidden = !S.ex; $('plLogoOff').hidden = !S.logo; drawLines(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('plEg').hidden = true; $('plMsg').textContent = ''; save(); if (!used) { used = true; ev('pl_use'); } }
tool.addEventListener('input', e => {
  const t = e.target, f = t.closest('.pl-ln');
  if (f && t.dataset.k) S.lines[+f.dataset.i][t.dataset.k] = t.value; else if (t.id && t.id.startsWith('h_')) S[t.id.slice(2)] = t.value; else return;
  changed(); out();
});
tool.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('pl-x')) { const i = +b.closest('.pl-ln').dataset.i; S.lines.splice(i, 1); if (!S.lines.length) S.lines = [line()]; changed(); drawLines(); out(); const next = rowsBox.querySelectorAll('.pl-x')[Math.min(i, S.lines.length - 1)]; if (next) next.focus(); }
});
$('plMode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.v === S.mode) return; S.mode = b.dataset.v; if (S.mode === 'list' && S.paper === '46') S.paper = PAPER; save(); $('plMsg').textContent = ''; draw(); });
$('plUnit').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.v === S.unit) return;
  if (S.ex) { const p = S.paper, m = S.mode, logo = S.logo; S = example(m, b.dataset.v); S.paper = p; S.logo = logo; draw(); }
  else { S.unit = b.dataset.v; save(); draw(); $('plMsg').textContent = 'Units changed. Your numbers stay as you typed them, they are not converted.'; }
});
$('plPaper').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.paper = b.dataset.v; save(); press('plPaper', S.paper); out(); });
$('plAdd').addEventListener('click', () => { const r = line(), last = S.lines[S.lines.length - 1]; if (S.mode === 'list' && last) r.c = last.c && /^\d+$/.test(last.c.trim()) ? String(+last.c + 1) : ''; S.lines.push(r); changed(); drawLines(); out(); $('ln' + (S.lines.length - 1) + '_d').focus(); });
$('plPasteGo').addEventListener('click', () => {
  const rows = parsePaste($('plPaste').value, S.mode); if (!rows.length) { $('plPasteSay').textContent = 'Nothing to add. Copy rows in your spreadsheet and paste them in the box.'; return; }
  const keep = S.ex ? [] : S.lines.filter(r => LK.some(k => r[k].trim())); S.lines = keep.concat(rows).slice(0, 500); changed(); drawLines(); out(); $('plPaste').value = ''; $('plPasteSay').textContent = rows.length + (rows.length === 1 ? ' line added.' : ' lines added.'); ev('pl_paste');
});
$('plEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_from').focus(); });
$('plShow').addEventListener('click', () => { S = example(S.mode, S.unit); try { localStorage.removeItem(KEY); } catch (e) {} $('plMsg').textContent = 'The example is back.'; draw(); });
$('plLogo').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type) || f.size > 8e6) { $('plMsg').textContent = 'Please choose a picture under 8 MB.'; return; }
  const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / (im.width || 480), 200 / (im.height || 200)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((im.width || 480) * k)); c.height = Math.max(1, Math.round((im.height || 200) * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.logo = c.toDataURL('image/png'); save(); $('plLogoOff').hidden = false; out(); }; im.onerror = () => { $('plMsg').textContent = 'This picture could not be read.'; }; im.src = r.result; }; r.readAsDataURL(f);
});
$('plLogoOff').addEventListener('click', () => { S.logo = ''; save(); $('plLogoOff').hidden = true; out(); });
/* print: one sheet, a direct child of body, and the page size that was chosen */
function sheet(state, opt) {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('plPage'); if (!st) { st = document.createElement('style'); st.id = 'plPage'; document.head.appendChild(st); }
  const p = state.paper === '46' && state.mode === 'list' ? PAPER : state.paper;
  st.textContent = p === '46' ? '@page{size:4in 6in;margin:4mm}' : `@page{size:${p === 'A4' ? 'A4' : 'letter'};margin:12mm}`;
  s.innerHTML = paper(state, opt); return s;
}
let held = null;               // render_packing.cjs prints an empty form instead of what is typed
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S)));
$('plPrint').addEventListener('click', () => { sheet(S); ev('pl_print'); window.print(); });
let timer;
$('plCopy').addEventListener('click', () => {
  const b = $('plCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('pl_copy');
});
document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[PAPER === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', fit);
window.__pl = { state: () => S, calc: () => calc(S), read, parsePaste, copyText: () => copyText(S), sheet, example, hold: (a, o) => { held = [a, o]; sheet(a, o); } };
draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
