/* Estimate maker (29 Dec 2026). HTML from build_estimate.py, which also holds the example (#esEx). Nothing is sent anywhere.
   "Make it an invoice" writes a draft for invoice-generator.html (docmaker.js) into this browser only. */
(function () {
'use strict';
const $ = id => document.getElementById(id), EX = JSON.parse($('esEx').textContent), KEY = 'es_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const CA = /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton)$/.test(zone);
const US = !zone || zone === 'UTC' || /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/.test(zone);
const CUR = (() => {
  const m = [[/^Asia\/Singapore$/, 'S$'], [/^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/, '£'], [/^Europe\/Zurich$/, 'CHF'], [/^Europe\/(Warsaw|Prague|Budapest|Stockholm|Oslo|Copenhagen|Istanbul|Moscow|Kiev|Kyiv|Bucharest|Belgrade)$/, ''], [/^Europe\//, '€'], [/^Asia\/(Kolkata|Calcutta)$/, '₹'], [/^Asia\/(Kuala_Lumpur|Kuching)$/, 'RM'], [/^Asia\/Manila$/, '₱'], [/^Asia\/Hong_Kong$/, 'HK$'], [/^Africa\/Johannesburg$/, 'R'], [/^(America|Australia)\/|^Pacific\/(Auckland|Chatham)$/, '$']];
  if (US) return '$'; const f = m.find(x => x[0].test(zone)); return f ? f[1] : '';
})();
const PAPER = US || /^America\//.test(zone) ? 'Letter' : 'A4';
const LAB = US ? 'Labor' : 'Labour', TAXNAME = US ? 'Sales tax' : 'Tax';
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const plus30 = s => { const d = new Date(s + 'T00:00:00'); if (isNaN(d)) return ''; d.setDate(d.getDate() + 30); return iso(d); };
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(US ? 'en-US' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const HEAD = ['from', 'to', 'no', 'date', 'valid', 'job', 'terms', 'excl', 'note'], OPT = ['markup', 'tax', 'taxname', 'taxon', 'disc', 'lo', 'hi', 'cur'];
const line = o => ({ d: o && o.d != null ? String(o.d) : '', q: o && o.q != null ? String(o.q) : '', p: o && o.p != null ? String(o.p) : '' });
function example() {
  const S = { paper: PAPER, logo: '', ex: true, show: false, range: true, markup: EX.markup, tax: EX.tax, taxname: TAXNAME, taxon: EX.taxon, disc: EX.discount, lo: EX.lo, hi: EX.hi, cur: CUR, labour: EX.labour.map(line), materials: EX.materials.map(line), validSet: false };
  HEAD.forEach(k => { S[k] = EX.head[k] || ''; }); S.date = iso(new Date()); S.valid = plus30(S.date); return S;
}
function empty(O) {
  const S = { paper: O.paper, logo: O.logo, ex: false, show: false, range: false, markup: '', tax: '', taxname: O.taxname, taxon: 'materials', disc: '', lo: '5', hi: '10', cur: O.cur, labour: [line()], materials: [line()], validSet: false };
  HEAD.forEach(k => { S[k] = ''; }); S.date = iso(new Date()); S.valid = plus30(S.date); return S;
}
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.labour) || !Array.isArray(o.materials)) return null;
    const S = { paper: o.paper === 'A4' ? 'A4' : 'Letter', logo: /^data:image\//.test(o.logo || '') ? o.logo : '', ex: false, show: !!o.show, range: !!o.range, validSet: !!o.validSet };
    HEAD.concat(OPT).forEach(k => { S[k] = String(o[k] == null ? '' : o[k]); }); if (S.taxon !== 'all') S.taxon = 'materials';
    S.labour = o.labour.slice(0, 200).map(line); S.materials = o.materials.slice(0, 200).map(line); if (!S.labour.length) S.labour = [line()]; if (!S.materials.length) S.materials = [line()]; return S;
  } catch (e) { return null; }
}
/* ---------- numbers ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/\s|[$€£¥₹₱%]/g, ''); if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e12 ? n : null;
}
const r2 = x => Math.floor(x * 100 + 0.5 + 1e-7) / 100;
const m2 = x => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const g = x => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
const sym = c => { c = String(c || '').trim(); return c ? (/[$€£¥₹₱]$/.test(c) ? c : c + ' ') : ''; };
function calc(S) {
  const warn = [], val = (t, what) => { const v = read(t); if (v === null && String(t).trim()) warn.push(what + ': "' + String(t).slice(0, 14) + '" is not a number, so it is not counted.'); return v; };
  const mk = val(S.markup, 'Markup') || 0, rate = val(S.tax, 'Tax') || 0;
  const rows = (list, name, f) => list.map((r, i) => { const q = val(r.q, name + ' line ' + (i + 1)), p = val(r.p, name + ' line ' + (i + 1)); return f(r, q, p); });
  const used = r => !!(r.d.trim() || r.q !== null || r.p !== null);
  const L = rows(S.labour, LAB, (r, q, p) => ({ d: r.d, q, p, a: q === null || p === null ? null : r2(q * p) }));
  const M = rows(S.materials, 'Material', (r, q, p) => { const u = p === null ? null : r2(p * (1 + mk / 100)), both = q !== null && p !== null; return { d: r.d, q, cost: p, costa: both ? r2(q * p) : null, p: u, a: both ? r2(q * u) : null }; });
  const sum = (a, k) => r2(a.reduce((s, r) => s + (r[k] || 0), 0));
  const hours = sum(L, 'q'), labour = sum(L, 'a'), matcost = sum(M, 'costa'), matc = sum(M, 'a'), sub = r2(labour + matc), asked = val(S.disc, 'Discount') || 0, disc = Math.min(r2(asked), sub);
  if (asked > sub) warn.push('The discount is larger than the subtotal, so the total is 0.');
  const base = S.taxon === 'all' ? r2(sub - disc) : r2(matc - (sub ? r2(disc * matc / sub) : 0)), tax = r2(base * rate / 100), total = r2(sub - disc + tax);
  const step = total > 0 ? 5 * Math.pow(10, Math.max(0, Math.floor(Math.log10(total)) - 2)) : 5, lo = Math.min(val(S.lo, 'Low percent') || 0, 100), hi = val(S.hi, 'High percent') || 0;
  const rd = x => Math.round(x * 1e6) / 1e6, low = Math.floor(rd(total * (1 - lo / 100) / step)) * step, high = Math.ceil(rd(total * (1 + hi / 100) / step)) * step;
  return { L: L.map((r, i) => Object.assign(r, { used: used(r), i })), M: M.map((r, i) => Object.assign(r, { used: !!(r.d.trim() || r.q !== null || r.cost !== null), i })), mk, rate, hours, labour, matcost, markup: r2(matc - matcost), matc, sub, disc, base, tax, total, low, high, step, warn };
}
const taxLabel = (S, C) => (S.taxname.trim() || 'Tax') + ' ' + g(C.rate) + '%' + (S.taxon === 'materials' ? ' on materials' : '');
const rangeText = (S, C) => sym(S.cur) + g(C.low) + ' to ' + sym(S.cur) + g(C.high);
/* what the customer sees: material lines at cost plus one markup line, or with the markup inside each price */
function customer(S, C) {
  const mat = C.M.filter(r => r.used).map(r => ({ d: r.d, q: r.q, p: S.show ? r.cost : r.p, a: S.show ? r.costa : r.a }));
  return { lab: C.L.filter(r => r.used), mat, extra: S.show && C.markup > 0 ? { d: 'Materials markup ' + g(C.mk) + '%', a: C.markup } : null };
}
/* ---------- the paper: preview and print ---------- */
function paper(S) {
  const C = calc(S), K = customer(S, C), money = x => x === null ? '' : m2(x), n = x => x === null ? '' : g(x), s = sym(S.cur);
  const tr = r => `<tr><td>${esc(r.d)}</td><td>${n(r.q)}</td><td>${money(r.p)}</td><td>${money(r.a)}</td></tr>`;
  const table = (title, qh, ph, rows, label, total) => rows ? `<table><thead><tr><th>${title}</th><th>${qh}</th><th>${ph}</th><th>Amount</th></tr></thead><tbody>${rows}<tr class="ep-sub"><td colspan="3">${label}</td><td>${m2(total)}</td></tr></tbody></table>` : '';
  const lab = K.lab.map(tr).join(''), mat = K.mat.map(tr).join('') + (K.extra ? `<tr><td colspan="3">${esc(K.extra.d)}</td><td>${m2(K.extra.a)}</td></tr>` : '');
  const meta = [['Estimate no.', S.no], ['Date', fdate(S.date)], ['Valid until', fdate(S.valid)]].filter(x => x[1]).map(x => `<div><span>${x[0]}</span> <b>${esc(x[1])}</b></div>`).join('');
  const tl = (a, b, c) => `<div${c ? ' class="' + c + '"' : ''}><span>${a}</span><span>${b}</span></div>`;
  const text = (label, v) => v.trim() ? `<div class="ep-txt"><span class="ep-lbl">${label}</span>${nl(v)}</div>` : '';
  return `<div class="ep">
<div class="ep-top"><div class="ep-from">${S.logo ? `<img src="${esc(S.logo)}" alt="Logo">` : ''}<span class="ep-lbl">From</span>${nl(S.from)}</div><div class="ep-title"><h2>ESTIMATE</h2>${meta}</div></div>
<div class="ep-two"><div><span class="ep-lbl">For</span>${nl(S.to)}</div><div>${S.job.trim() ? `<span class="ep-lbl">Job</span>${nl(S.job)}` : ''}</div></div>
${table(LAB, 'Hours', 'Rate', lab, LAB + ' total', C.labour)}
${table('Materials', 'Qty', 'Price', mat, 'Materials total', C.matc)}
<div class="ep-tot">${tl('Subtotal', m2(C.sub))}${C.disc > 0 ? tl('Discount', '-' + m2(C.disc)) : ''}${C.rate > 0 ? tl(esc(taxLabel(S, C)), m2(C.tax)) : ''}${tl('Estimated total', s + m2(C.total), 'ep-grand')}${S.range && C.total > 0 ? `<div class="ep-range">Likely range: ${esc(rangeText(S, C))}</div>` : ''}</div>
${text('Payment terms', S.terms)}${text('Not included', S.excl)}${text('Please note', S.note)}
<div class="ep-sign"><div>Approved by (customer signature)</div><div>Date</div></div>
</div>`;
}
function copyText(S) {
  const C = calc(S), K = customer(S, C), one = s => String(s).replace(/\s*\n\s*/g, ', ').replace(/\t/g, ' ');
  const safe = s => { const t = one(s); return /^[=+\-@]/.test(t) ? "'" + t : t; };
  const out = ['Estimate ' + one(S.no)], put = (l, v) => { if (v.trim()) out.push(l + ': ' + one(v)); };
  put('From', S.from); put('For', S.to); put('Date', fdate(S.date)); put('Valid until', fdate(S.valid)); put('Job', S.job);
  const block = (title, q, p, rows, extra) => { if (!rows.length && !extra) return; out.push('', [title, q, p, 'Amount'].join('\t')); rows.forEach(r => out.push([safe(r.d), r.q === null ? '' : r.q, r.p === null ? '' : m2(r.p), r.a === null ? '' : m2(r.a)].join('\t'))); if (extra) out.push([extra.d, '', '', m2(extra.a)].join('\t')); };
  block(LAB, 'Hours', 'Rate', K.lab); block('Materials', 'Qty', 'Price', K.mat, K.extra);
  out.push('', 'Subtotal: ' + m2(C.sub)); if (C.disc > 0) out.push('Discount: -' + m2(C.disc)); if (C.rate > 0) out.push(taxLabel(S, C) + ': ' + m2(C.tax));
  out.push('Estimated total: ' + sym(S.cur) + m2(C.total)); if (S.range && C.total > 0) out.push('Likely range: ' + rangeText(S, C));
  put('Payment terms', S.terms); put('Not included', S.excl); put('Please note', S.note);
  return out.join('\n');
}
/* ---------- paste from a spreadsheet ---------- */
const NAMES = [['d', /^(description|item|task|work|material|materials|labou?r|name)$/], ['q', /^(qty|quantity|hours?|hrs?|hours or qty)$/], ['p', /^(rate|price|unit price|cost|cost price|your cost price)$/], ['skip', /^(amount|total|unit)$/]];
function parsePaste(text) {
  let rows = String(text).replace(/\r/g, '').split('\n').filter(x => x.trim()).map(x => x.split('\t').map(c => c.trim()));
  if (!rows.length) return [];
  const names = rows[0].map(c => { const f = NAMES.find(n => n[1].test(c.toLowerCase())); return f ? f[0] : null; });
  let map = null; if (names.filter(Boolean).length >= 2) { map = names; rows = rows.slice(1); }
  return rows.slice(0, 200).map(r => {
    const o = {}, m = map || (r.length === 2 ? ['d', 'p'] : ['d', 'q', 'p']);
    m.forEach((k, i) => { if (k && k !== 'skip' && r[i] !== undefined) o[k] = r[i].slice(0, k === 'd' ? 160 : 13); });
    if (!m.includes('q') || (!map && r.length === 2)) o.q = '1';
    return line(o);
  });
}
/* ---------- hand the lines to the invoice maker (same site, this browser only) ---------- */
function invoiceDraft(S) {
  const C = calc(S), items = [], push = (d, q, p) => items.push({ d, q: String(q), u: '', p: String(p) });
  C.L.filter(r => r.used).forEach(r => push(r.d + ' (hours)', r.q === null ? '' : r.q, r.p === null ? '' : r.p));
  C.M.filter(r => r.used).forEach(r => { const p = S.show ? r.cost : r.p; push(r.d, r.q === null ? '' : r.q, p === null ? '' : p); });
  if (S.show && C.markup > 0) push('Materials markup ' + g(C.mk) + '%', 1, C.markup);
  /* the invoice maker has one tax for all lines; tax on materials only goes in as its own line, so the total stays the same */
  const all = S.taxon === 'all' && C.rate > 0;
  if (!all && C.tax > 0) push(taxLabel(S, C), 1, C.tax);
  let no = 'INV-0001'; try { const m = (localStorage.getItem('dm_last_invoice') || '').match(/^(.*?)(\d+)(\D*)$/); if (m) no = m[1] + String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0') + m[3]; } catch (e) {}
  const date = iso(new Date());
  return { no, date, party: S.to, cur: S.cur, tax: all ? 'add' : 'none', rate: all ? String(C.rate) : '', discount: C.disc > 0 ? String(C.disc) : '', notes: 'Ref: Estimate ' + S.no + '\nPayment is due by the date above. Please quote the invoice number with your payment.', made: true, x: { due: plus30(date), poref: '' }, items: items.length ? items : [{ d: '', q: '1', u: '', p: '' }] };
}
/* ---------- the page ---------- */
let S = load() || example();
const tool = $('maker'), view = $('esView'), boxes = { labour: $('esLab'), materials: $('esMat') };
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
const fld = (id, k, label, v, num) => `<label><span>${label}</span><input type="text" data-k="${k}" id="${id}_${k}" value="${esc(v)}" autocomplete="off"${num ? ' inputmode="decimal"' : ''} maxlength="${num ? 13 : 160}"></label>`;
const KINDS = { labour: { pre: 'lab', name: LAB + ' line', q: 'Hours', p: 'Rate per hour' }, materials: { pre: 'mat', name: 'Material', q: 'Quantity', p: 'Your cost each' } };
function drawLines() {
  for (const kind in KINDS) {
    const K = KINDS[kind];
    boxes[kind].innerHTML = S[kind].map((r, i) => `<fieldset class="es-ln" data-kind="${kind}" data-i="${i}"><legend>${K.name} ${i + 1}</legend><button type="button" class="es-x" aria-label="Remove ${K.name.toLowerCase()} ${i + 1}">Remove</button>
<div class="es-l1">${fld(K.pre + i, 'd', 'Description', r.d)}</div>
<div class="es-l2">${fld(K.pre + i, 'q', K.q, r.q, 1)}${fld(K.pre + i, 'p', K.p, r.p, 1)}<div class="es-out"><span>Amount</span><output></output></div></div></fieldset>`).join('');
  }
}
function fit() { const p = view.firstElementChild; if (p && view.clientWidth) p.style.zoom = Math.min(1, view.clientWidth / 760); }
function out() {
  const C = calc(S), s = sym(S.cur);
  const cell = (v, l, c) => `<div class="${c || ''}"><b${String(v).length > (c ? 15 : 9) ? ' class="long"' : ''}>${esc(v)}</b><span>${l}</span></div>`;
  $('esSum').innerHTML = cell(s + m2(C.total), 'estimated total', 'es-big') + (S.range && C.total > 0 ? cell(s + g(C.low) + ' to ' + g(C.high), 'likely range', 'es-big') : '') + cell(m2(C.labour), LAB.toLowerCase() + ', ' + g(C.hours) + ' h') + cell(m2(C.matc), 'materials') + (C.markup > 0 ? `<div class="es-own">Your markup on materials: ${esc(s + m2(C.markup))}. ${S.show ? 'The customer sees it as its own line.' : 'Only you see it. It is inside the material prices.'}</div>` : '');
  for (const kind in KINDS) boxes[kind].querySelectorAll('.es-ln').forEach((f, i) => { const r = (kind === 'labour' ? C.L : C.M)[i], a = kind === 'labour' ? r.a : r.costa; f.querySelector('output').textContent = a === null ? '' : m2(a); });
  const w = $('esWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 4).map(x => `<p>${esc(x)}</p>`).join('') + (C.warn.length > 4 ? `<p>And ${C.warn.length - 4} more.</p>` : '');
  view.innerHTML = paper(S); fit();
}
function draw() {
  HEAD.forEach(k => { $('h_' + k).value = S[k]; }); OPT.forEach(k => { $('o_' + k).value = S[k]; }); $('o_show').checked = S.show; $('o_range').checked = S.range;
  press('esPaper', S.paper); $('esEg').hidden = !S.ex; $('esLogoOff').hidden = !S.logo; drawLines(); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let usedOnce = false;
function changed() { S.ex = false; $('esEg').hidden = true; $('esMsg').textContent = ''; save(); if (!usedOnce) { usedOnce = true; ev('es_use'); } }
function edit(e) {
  const t = e.target, f = t.closest('.es-ln');
  if (f && t.dataset.k) S[f.dataset.kind][+f.dataset.i][t.dataset.k] = t.value;
  else if (t.id === 'o_show') S.show = t.checked; else if (t.id === 'o_range') S.range = t.checked;
  else if (t.id && t.id.startsWith('h_')) { const k = t.id.slice(2); S[k] = t.value; if (k === 'valid') S.validSet = true; if (k === 'date' && !S.validSet) { S.valid = plus30(S.date); $('h_valid').value = S.valid; } }
  else if (t.id && t.id.startsWith('o_')) S[t.id.slice(2)] = t.value; else return;
  changed(); out();
}
tool.addEventListener('input', edit);
tool.addEventListener('change', e => { if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') edit(e); });
tool.addEventListener('click', e => {
  const b = e.target.closest('button.es-x'); if (!b) return; const f = b.closest('.es-ln'), kind = f.dataset.kind, i = +f.dataset.i;
  S[kind].splice(i, 1); if (!S[kind].length) S[kind] = [line()]; changed(); drawLines(); out(); const next = boxes[kind].querySelectorAll('.es-x')[Math.min(i, S[kind].length - 1)]; if (next) next.focus();
});
function add(kind) { S[kind].push(line()); changed(); drawLines(); out(); $(KINDS[kind].pre + (S[kind].length - 1) + '_d').focus(); }
$('esAddLab').addEventListener('click', () => add('labour'));
$('esAddMat').addEventListener('click', () => add('materials'));
$('esLabH').textContent = LAB; $('esAddLab').textContent = '+ Add a ' + LAB.toLowerCase() + ' line';
document.querySelector('.es-to [data-v="labour"]').textContent = LAB; $('o_taxon').options[1].textContent = LAB + ' and materials';
let pasteTo = 'materials';
document.querySelector('.es-more .es-to').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pasteTo = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
$('esPasteGo').addEventListener('click', () => {
  const rows = parsePaste($('esPaste').value); if (!rows.length) { $('esPasteSay').textContent = 'Nothing to add. Copy rows in your spreadsheet and paste them in the box.'; return; }
  const keep = S.ex ? [] : S[pasteTo].filter(r => r.d.trim() || r.q.trim() || r.p.trim()); if (S.ex) { S.labour = [line()]; S.materials = [line()]; }
  S[pasteTo] = keep.concat(rows).slice(0, 200); changed(); drawLines(); out(); $('esPaste').value = ''; $('esPasteSay').textContent = rows.length + (rows.length === 1 ? ' line added.' : ' lines added.') + (keep.length ? '' : ' The example lines are gone.'); ev('es_paste');
});
$('esPaper').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.paper = b.dataset.v; save(); press('esPaper', S.paper); files(); out(); });
$('esEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_from').focus(); });
$('esShow').addEventListener('click', () => { S = example(); try { localStorage.removeItem(KEY); } catch (e) {} draw(); files(); $('esMsg').textContent = 'The example is back.'; });
$('esLogo').addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type) || f.size > 8e6) { $('esMsg').textContent = 'Please choose a picture under 8 MB.'; return; }
  const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / (im.width || 480), 200 / (im.height || 200)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((im.width || 480) * k)); c.height = Math.max(1, Math.round((im.height || 200) * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.logo = c.toDataURL('image/png'); save(); $('esLogoOff').hidden = false; out(); }; im.onerror = () => { $('esMsg').textContent = 'This picture could not be read.'; }; im.src = r.result; }; r.readAsDataURL(f);
});
$('esLogoOff').addEventListener('click', () => { S.logo = ''; save(); $('esLogoOff').hidden = true; out(); });
/* print: one sheet, a direct child of body, and the page size that was chosen */
function sheet() {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('esPage'); if (!st) { st = document.createElement('style'); st.id = 'esPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${S.paper === 'A4' ? 'A4' : 'letter'};margin:10mm}`;
  s.innerHTML = paper(S); return s;
}
window.addEventListener('beforeprint', sheet);
$('esPrint').addEventListener('click', () => { sheet(); ev('es_print'); window.print(); });
const flash = (b, t) => { const was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = t; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 1600); };
const copy = (b, text) => { try { navigator.clipboard.writeText(text).then(() => flash(b, 'Copied'), () => flash(b, 'Copy did not work')); } catch (e) { flash(b, 'Copy did not work'); } };
$('esCopy').addEventListener('click', () => { copy($('esCopy'), copyText(S)); ev('es_copy'); });
document.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', () => { copy(b, $(b.dataset.say).textContent); ev('es_say'); }));
$('esInv').addEventListener('click', e => {
  try {
    const old = JSON.parse(localStorage.getItem('dm_draft_invoice') || 'null');
    if (old && (String(old.party || '').trim() || (old.items || []).some(i => String(i.d || '').trim())) && !window.confirm('The invoice maker already holds an invoice you started. Replace it with this estimate?')) { e.preventDefault(); return; }
    localStorage.removeItem('dm_handoff'); localStorage.setItem('dm_draft_invoice', JSON.stringify(invoiceDraft(S)));
    const biz = JSON.parse(localStorage.getItem('dm_biz') || '{}');
    if (!biz.name && S.from.trim()) { const l = S.from.trim().split('\n'); biz.name = l[0]; biz.addr = l.slice(1).join('\n'); if (S.logo) biz.logo = S.logo; localStorage.setItem('dm_biz', JSON.stringify(biz)); }
  } catch (x) { if (!window.confirm('This browser does not let the lines be carried over. Open the invoice maker and type them again?')) e.preventDefault(); }
  ev('es_invoice');
});
const files = () => document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[S.paper === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', fit);
window.__es = { state: () => S, calc: () => calc(S), read, parsePaste, copyText: () => copyText(S), invoiceDraft: () => invoiceDraft(S) };
files(); draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
