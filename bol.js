/* Bill of lading maker (29 Dec 2026). HTML from build_bol.py, which also holds the example and the printed words (#blEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), EX = JSON.parse($('blEx').textContent), W = EX.words, KEY = 'bl_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const ev = n => { try { gtag('event', n); } catch (e) {} };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }); };
const HEAD = ['bol', 'date', 'shipper', 'consignee', 'carrier', 'trailer', 'seal', 'scac', 'pro', 'third', 'cod', 'instr'];
const OK = ['no', 'p', 'wt', 'ps'], FK = ['hq', 'ht', 'pq', 'pt', 'wt', 'hm', 'd', 'nmfc', 'cls'];
const CHOICE = { unit: ['us', 'metric'], paper: ['Letter', 'A4'], terms: ['prepaid', 'collect', 'third', ''], loaded: ['', 'shipper', 'driver'], counted: ['', 'shipper', 'pallets', 'pieces'] };
const row = (keys, o) => { const r = {}; keys.forEach(k => { r[k] = k === 'hm' ? !!(o && o[k]) : o && o[k] != null ? String(o[k]) : ''; }); return r; };
const order = o => row(OK, o), freight = o => row(FK, o);
function example(unit, keep) {
  const e = EX[unit], S = { unit, paper: keep ? keep.paper : 'Letter', logo: keep ? keep.logo : '', terms: 'prepaid', loaded: 'shipper', counted: 'shipper', swlc: false, ex: true, orders: e.orders.map(order), freight: e.freight.map(freight) };
  HEAD.forEach(k => { S[k] = e.head[k] || ''; }); S.date = today(); return S;
}
function empty(S) { const R = { unit: S.unit, paper: S.paper, logo: S.logo, terms: '', loaded: '', counted: '', swlc: false, ex: false, orders: [order()], freight: [freight()] }; HEAD.forEach(k => { R[k] = ''; }); R.date = today(); return R; }
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !Array.isArray(o.orders) || !Array.isArray(o.freight)) return null;
    const S = { logo: /^data:image\//.test(o.logo || '') ? o.logo : '', swlc: !!o.swlc, ex: false, orders: o.orders.slice(0, 200).map(order), freight: o.freight.slice(0, 200).map(freight) };
    for (const k in CHOICE) S[k] = CHOICE[k].includes(o[k]) ? o[k] : CHOICE[k][0];
    HEAD.forEach(k => { S[k] = String(o[k] || ''); }); if (!S.orders.length) S.orders = [order()]; if (!S.freight.length) S.freight = [freight()]; return S;
  } catch (e) { return null; }
}
/* ---------- numbers ---------- */
function read(t) {
  let s = String(t == null ? '' : t).replace(/\s/g, ''); if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,(?=\d{3}(\D|$))/g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n < 1e12 ? n : null;
}
const fmt = x => x.toLocaleString('en-US', { maximumFractionDigits: 2 });
const show = t => { const n = read(t); return n === null ? String(t).trim() : fmt(n); };
const money = t => { const n = read(String(t).replace(/^\s*\$/, '')); return n === null ? String(t).trim() : (/^\s*\$/.test(t) ? '$' : '') + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const U = u => u === 'us' ? 'lb' : 'kg';
const usedO = r => OK.some(k => r[k].trim()), usedF = r => FK.some(k => k === 'hm' ? r.hm : r[k].trim());
function calc(S) {
  const T = { hu: 0, pk: 0, wt: 0, opk: 0, owt: 0 }, warn = [], u = U(S.unit);
  const bad = (label, t) => { if (String(t).trim() && read(t) === null) warn.push(label + ': "' + String(t).slice(0, 14) + '" is not a number, so it is not counted.'); };
  S.orders.forEach((r, i) => { const l = 'Order line ' + (i + 1); bad(l, r.p); bad(l, r.wt); T.opk += read(r.p) || 0; T.owt += read(r.wt) || 0; });
  S.freight.forEach((r, i) => {
    const l = 'Freight line ' + (i + 1); bad(l, r.hq); bad(l, r.pq); bad(l, r.wt); T.hu += read(r.hq) || 0; T.pk += read(r.pq) || 0; T.wt += read(r.wt) || 0;
    if (usedF(r) && !r.d.trim()) warn.push(l + ' has no description of the freight.');
    if (usedF(r) && read(r.wt) === null && !r.wt.trim()) warn.push(l + ' has no weight.');
  });
  for (const k in T) T[k] = Math.round(T[k] * 100) / 100;
  const hm = S.freight.some(r => r.hm);
  if (T.opk && T.pk && T.opk !== T.pk) warn.push('Packages differ: ' + fmt(T.opk) + ' on the order lines, ' + fmt(T.pk) + ' on the freight lines.');
  if (T.owt && T.wt && T.owt !== T.wt) warn.push('Weight differs: ' + fmt(T.owt) + ' ' + u + ' on the order lines, ' + fmt(T.wt) + ' ' + u + ' on the freight lines.');
  if (hm) warn.unshift('Hazardous materials: this form alone is not enough. See 49 CFR part 172 subpart C.');
  if (S.terms === 'third' && !S.third.trim()) warn.push('Third party pays: type their name and address.');
  return { T, u, warn, hm };
}
/* ---------- the paper: preview, print and the blank PDFs ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, C = calc(S), T = C.T, u = C.u;
  const v = x => blank ? '' : esc(x), many = x => blank ? '' : nl(x), k = t => `<span class="k">${t}</span>`;
  const tick = (on, t) => `<span class="bp-tick"><i>${on && !blank ? 'X' : ''}</i>${t}</span>`;
  const orders = blank ? Array.from({ length: opt.orders || 5 }, () => order()) : S.orders.filter(usedO);
  const lines = blank ? Array.from({ length: opt.freight || 6 }, () => freight()) : S.freight.filter(usedF);
  while (!blank && orders.length < 3) orders.push(order());
  while (!blank && lines.length < 4) lines.push(freight());
  const tot = x => blank || !x ? '' : fmt(x), wt = x => blank || !x ? '' : fmt(x) + ' ' + u;
  return `<div class="bp${blank ? ' bp-blank' : ''}">
<div class="bp-top"><div>${S.logo && !blank ? `<img src="${esc(S.logo)}" alt="Logo">` : ''}<h2>BILL OF LADING</h2><p>${esc(W.kind)}</p></div><div class="bp-no"><div><span>BOL number</span><b>${v(S.bol)}</b></div><div><span>Date</span><b>${blank ? '' : esc(fdate(S.date))}</b></div></div></div>
<div class="bp-g"><div>${k('Ship from (shipper)')}${many(S.shipper)}</div><div>${k('Ship to (consignee)')}${many(S.consignee)}</div></div>
<div class="bp-c">${[['Carrier name', S.carrier], ['Trailer number', S.trailer], ['Seal number', S.seal], ['SCAC', S.scac], ['PRO number', S.pro]].map(a => `<div>${k(a[0])}<b>${v(a[1])}</b></div>`).join('')}</div>
<div class="bp-g bp-j"><div>${k('Third party freight bill to')}${many(S.third)}</div><div>${k('Special instructions')}${many(S.instr)}</div></div>
<div class="bp-g bp-j"><div>${k('Freight charge terms')}${tick(S.terms === 'prepaid', 'Prepaid')}${tick(S.terms === 'collect', 'Collect')}${tick(S.terms === 'third', 'Third party')}</div><div>${k('Cash on delivery: amount to collect')}<b>${blank ? '' : esc(money(S.cod))}</b></div></div>
<h3>Customer order information</h3>
<table class="bp-ord"><thead><tr><th>Order number</th><th class="n">Packages</th><th class="n">Weight${blank ? '' : ' ' + u}</th><th>Pallet or slip sheet</th></tr></thead><tbody>${orders.map(r => `<tr><td>${esc(r.no)}</td><td class="n">${esc(show(r.p))}</td><td class="n">${esc(show(r.wt))}</td><td>${esc(r.ps)}</td></tr>`).join('')}<tr class="bp-tot"><td>Total</td><td class="n">${tot(T.opk)}</td><td class="n">${wt(T.owt)}</td><td></td></tr></tbody></table>
<h3>Carrier information</h3>
<table class="bp-fr"><thead><tr><th>Handl. units</th><th>Unit type</th><th>Pack&shy;ages</th><th>Package type</th><th>Weight${blank ? '' : ' ' + u}</th><th>HM</th><th>Description of freight</th><th>NMFC no.</th><th>Class</th></tr></thead><tbody>${lines.map(r => `<tr><td class="n">${esc(show(r.hq))}</td><td>${esc(r.ht)}</td><td class="n">${esc(show(r.pq))}</td><td>${esc(r.pt)}</td><td class="n">${esc(show(r.wt))}</td><td>${r.hm ? 'X' : ''}</td><td>${esc(r.d)}</td><td>${esc(r.nmfc)}</td><td>${esc(r.cls)}</td></tr>`).join('')}<tr class="bp-tot"><td class="n">${tot(T.hu)}</td><td>Total</td><td class="n">${tot(T.pk)}</td><td></td><td class="n">${wt(T.wt)}</td><td></td><td></td><td></td><td></td></tr></tbody></table>
${C.hm && !blank ? `<p class="bp-hm">${esc(W.hm)}</p>` : ''}<p class="bp-st">${esc(W.receipt)}</p>
<div class="bp-by"><div><b>Trailer loaded by</b>${tick(S.loaded === 'shipper', 'Shipper')}${tick(S.loaded === 'driver', 'Driver')}</div><div><b>Freight counted by</b>${tick(S.counted === 'shipper', 'Shipper')}${tick(S.counted === 'pallets', 'Driver, pallets said to contain')}${tick(S.counted === 'pieces', 'Driver, pieces')}</div></div>
${S.swlc && S.loaded === 'shipper' && !blank ? `<p class="bp-sw">${esc(W.swlc)}</p>` : ''}
<div class="bp-sig"><div>${k('Shipper')}<div class="l"></div><small>Signature and date</small></div><div>${k('Carrier (driver)')}<div class="l"></div><small>Signature, date and pickup time</small></div></div>
<div class="bp-sig bp-rec"><div>${k('Received by consignee')}<div class="l"></div><small>Name, signature, date and time</small></div><div>${k('Shortage or damage at delivery')}<div class="l"></div><small>Write it here before signing</small></div></div>
</div>`;
}
const TERMS = { prepaid: 'Prepaid', collect: 'Collect', third: 'Third party', '': '' };
function copyText(S) {
  const C = calc(S), T = C.T, u = C.u, one = s => String(s).replace(/\s*\n\s*/g, ', ').replace(/\t/g, ' ');
  const safe = s => { const t = one(s); return /^[=+\-@]/.test(t) ? "'" + t : t; }, n = t => { const x = read(t); return x === null ? safe(t) : String(x); };
  const out = ['Bill of lading (straight, not negotiable)'], put = (l, v) => { if (v.trim()) out.push(l + ': ' + one(v)); };
  put('BOL number', S.bol); put('Date', fdate(S.date)); put('Ship from', S.shipper); put('Ship to', S.consignee); put('Carrier', S.carrier); put('Trailer', S.trailer); put('Seal', S.seal); put('SCAC', S.scac); put('PRO', S.pro);
  put('Freight charges', TERMS[S.terms]); put('Third party freight bill to', S.third); put('Cash on delivery', money(S.cod)); put('Special instructions', S.instr);
  out.push('', ['Order number', 'Packages', 'Weight ' + u, 'Pallet or slip sheet'].join('\t'));
  S.orders.filter(usedO).forEach(r => out.push([safe(r.no), n(r.p), n(r.wt), safe(r.ps)].join('\t')));
  out.push('', ['Handling units', 'Unit type', 'Packages', 'Package type', 'Weight ' + u, 'HM', 'Description', 'NMFC', 'Class'].join('\t'));
  S.freight.filter(usedF).forEach(r => out.push([n(r.hq), safe(r.ht), n(r.pq), safe(r.pt), n(r.wt), r.hm ? 'X' : '', safe(r.d), safe(r.nmfc), safe(r.cls)].join('\t')));
  out.push('', `Total: ${fmt(T.hu)} handling units, ${fmt(T.pk)} packages, ${fmt(T.wt)} ${u}`);
  if (C.hm) out.push(W.hm);
  return out.join('\n');
}
/* ---------- paste from a spreadsheet ---------- */
const NAMES = {
  order: [['no', /^(customer )?(order|po)( ?(no\.?|number|#))?$/], ['p', /^(packages|pkgs?( qty)?|qty|quantity|pieces|cartons)$/], ['wt', /^(total )?weight( ?\(?(kg|lb)s?\)?)?$/], ['ps', /^(pallet( or |\/)slip( sheet)?|pallet|slip)$/]],
  freight: [['hq', /^(handling units?( qty)?|hu( qty)?|handl\. units|units)$/], ['ht', /^(unit type|hu type|handling unit type)$/], ['pq', /^(packages|package qty|pkgs?( qty)?|qty|quantity|pieces)$/], ['pt', /^(package type|pkg type|packaging)$/], ['wt', /^(total )?weight( ?\(?(kg|lb)s?\)?)?$/], ['hm', /^(hm( ?\(x\))?|hazmat|hazardous)$/], ['d', /^(description( of freight)?|commodity( description)?|goods)$/], ['nmfc', /^nmfc( ?(no\.?|number|#))?$/], ['cls', /^(freight )?class$/]]
};
const isYes = s => /^(x|y|yes|true|1|hm)$/i.test(String(s).trim());
function parsePaste(text, kind) {
  let rows = String(text).replace(/\r/g, '').split('\n').filter(x => x.trim()).map(x => x.split('\t').map(c => c.trim()));
  if (!rows.length) return [];
  const names = rows[0].map(c => { const f = NAMES[kind].find(n => n[1].test(c.toLowerCase())); return f ? f[0] : null; });
  let map = null; if (names.filter(Boolean).length >= 2) { map = names; rows = rows.slice(1); }
  return rows.slice(0, 200).map(r => {
    const o = {}; let m = map;
    if (!m) m = kind === 'order' ? OK : r.length === 1 ? ['d'] : r.length === 2 ? ['d', 'wt'] : r.length === 3 ? ['pq', 'd', 'wt'] : FK;
    m.forEach((k, i) => { if (k && r[i] !== undefined) o[k] = k === 'hm' ? isYes(r[i]) : r[i].slice(0, 120); });
    return kind === 'order' ? order(o) : freight(o);
  });
}
/* ---------- the page ---------- */
let S = load() || example('us');
const tool = $('maker'), view = $('blView'), boxes = { order: $('blOrders'), freight: $('blFreight') }, KIND = { order: 'orders', freight: 'freight' }, MAKE = { order, freight };
const SEG = { blUnit: 'unit', blPaper: 'paper', blTerms: 'terms', blLoaded: 'loaded', blCounted: 'counted' };
const press = (id, v) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
const fld = (p, i, k, label, v, o) => { o = o || {}; return `<label class="${o.cls || ''}"><span>${label}</span><input type="text" data-k="${k}" id="${p}${i}_${k}" value="${esc(v)}" autocomplete="off"${o.num ? ' inputmode="decimal"' : ''} maxlength="${o.max || (o.num ? 13 : 30)}"${o.list ? ` list="${o.list}"` : ''}></label>`; };
function drawLines(kind) {
  const u = U(S.unit), L = S[KIND[kind]];
  boxes[kind].innerHTML = L.map((r, i) => {
    const head = `<fieldset class="bl-ln" data-i="${i}" data-kind="${kind}"><legend>${kind === 'order' ? 'Order' : 'Freight'} line ${i + 1}</legend><button type="button" class="bl-x" aria-label="Remove ${kind} line ${i + 1}">Remove</button>`;
    if (kind === 'order') return head + `<div class="bl-o">${fld('o', i, 'no', 'Order number', r.no)}${fld('o', i, 'p', 'Packages', r.p, { num: 1 })}${fld('o', i, 'wt', 'Weight ' + u, r.wt, { num: 1 })}<label><span>Pallet or slip sheet</span><select data-k="ps" id="o${i}_ps">${[''].concat(['Pallet', 'Slip sheet', 'Neither'], r.ps && !['Pallet', 'Slip sheet', 'Neither'].includes(r.ps) ? [r.ps] : []).map(x => `<option value="${esc(x)}"${x === r.ps ? ' selected' : ''}>${x ? esc(x) : 'Not stated'}</option>`).join('')}</select></label></div></fieldset>`;
    return head + `<div class="bl-f">${fld('f', i, 'd', 'Description of freight', r.d, { cls: 'bl-w2', max: 120 })}${fld('f', i, 'nmfc', 'NMFC (optional)', r.nmfc)}${fld('f', i, 'cls', 'Class (optional)', r.cls, { max: 6 })}${fld('f', i, 'hq', 'Handling units', r.hq, { num: 1 })}${fld('f', i, 'ht', 'Unit type', r.ht, { list: 'blHT', max: 20 })}${fld('f', i, 'pq', 'Packages', r.pq, { num: 1 })}${fld('f', i, 'pt', 'Package type', r.pt, { list: 'blPT', max: 20 })}${fld('f', i, 'wt', 'Weight ' + u, r.wt, { num: 1, cls: 'bl-w2' })}<label class="bl-chk bl-w2"><input type="checkbox" data-k="hm" id="f${i}_hm"${r.hm ? ' checked' : ''}><span>Hazardous (HM)</span></label></div></fieldset>`;
  }).join('');
}
function fit() { const p = view.firstElementChild, room = view.clientWidth; if (p && room) p.style.zoom = Math.min(1, room / 760); }
function out() {
  const C = calc(S), T = C.T, cell = (v, l) => `<div><b${v.length > 9 ? ' class="long"' : ''}>${v}</b><span>${l}</span></div>`;
  $('blSum').innerHTML = cell(fmt(T.hu), T.hu === 1 ? 'handling unit' : 'handling units') + cell(fmt(T.pk), T.pk === 1 ? 'package' : 'packages') + cell(fmt(T.wt), C.u + ' total');
  const w = $('blWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 4).map(x => `<p>${esc(x)}</p>`).join('') + (C.warn.length > 4 ? `<p>And ${C.warn.length - 4} more.</p>` : '');
  $('blSwlcRow').hidden = S.loaded !== 'shipper';
  view.innerHTML = paper(S); fit();
}
function draw() {
  for (const id in SEG) press(id, S[SEG[id]]);
  HEAD.forEach(k => { $('h_' + k).value = S[k]; });
  $('blSwlc').checked = S.swlc; $('blEg').hidden = !S.ex; $('blLogoOff').hidden = !S.logo; drawLines('order'); drawLines('freight'); out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('blEg').hidden = true; $('blMsg').textContent = ''; save(); if (!used) { used = true; ev('bl_use'); } }
function typed(e) {
  const t = e.target, f = t.closest('.bl-ln');
  if (f && t.dataset.k) S[KIND[f.dataset.kind]][+f.dataset.i][t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value;
  else if (t.id && t.id.startsWith('h_')) S[t.id.slice(2)] = t.value;
  else if (t.id === 'blSwlc') S.swlc = t.checked; else return;
  changed(); out();
}
tool.addEventListener('input', typed); tool.addEventListener('change', e => { if (e.target.matches('select, input[type=checkbox]')) typed(e); });
tool.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('bl-x')) {
    const f = b.closest('.bl-ln'), kind = f.dataset.kind, L = S[KIND[kind]], i = +f.dataset.i; L.splice(i, 1); if (!L.length) L.push(MAKE[kind]()); changed(); drawLines(kind); out();
    const next = boxes[kind].querySelectorAll('.bl-x')[Math.min(i, L.length - 1)]; if (next) next.focus(); return;
  }
  const kind = b.dataset.paste;
  if (kind) {
    const box = $('blPaste_' + kind), say = $('blSay_' + kind), rows = parsePaste(box.value, kind);
    if (!rows.length) { say.textContent = 'Nothing to add. Copy rows in your spreadsheet and paste them in the box.'; return; }
    const keep = S.ex ? [] : S[KIND[kind]].filter(kind === 'order' ? usedO : usedF); S[KIND[kind]] = keep.concat(rows).slice(0, 200); changed(); drawLines(kind); out(); box.value = ''; say.textContent = rows.length + (rows.length === 1 ? ' line added.' : ' lines added.'); ev('bl_paste');
  }
});
Object.keys(SEG).forEach(id => $(id).addEventListener('click', e => {
  const b = e.target.closest('button'), key = SEG[id]; if (!b || b.dataset.v === S[key]) return;
  if (key === 'unit') {
    if (S.ex) { S = example(b.dataset.v, S); draw(); } else { S.unit = b.dataset.v; save(); draw(); $('blMsg').textContent = 'Unit changed. Your numbers stay as you typed them, they are not converted.'; }
    return;
  }
  S[key] = b.dataset.v; if (key === 'paper') { press(id, S[key]); save(); return; }   // the paper size alone does not end the example
  changed(); press(id, S[key]); out();
}));
const add = kind => { const L = S[KIND[kind]]; L.push(MAKE[kind]()); changed(); drawLines(kind); out(); $((kind === 'order' ? 'o' : 'f') + (L.length - 1) + (kind === 'order' ? '_no' : '_d')).focus(); };
$('blAddOrder').addEventListener('click', () => add('order')); $('blAddFreight').addEventListener('click', () => add('freight'));
$('blEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_bol').focus(); });
$('blShow').addEventListener('click', () => { S = example(S.unit, S); try { localStorage.removeItem(KEY); } catch (e) {} draw(); $('blMsg').textContent = 'The example is back.'; });
$('blLogo').addEventListener('change', e => {
  e.stopPropagation(); const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type) || f.size > 8e6) { $('blMsg').textContent = 'Please choose a picture under 8 MB.'; return; }
  const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / (im.width || 480), 200 / (im.height || 200)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((im.width || 480) * k)); c.height = Math.max(1, Math.round((im.height || 200) * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.logo = c.toDataURL('image/png'); save(); $('blLogoOff').hidden = false; out(); }; im.onerror = () => { $('blMsg').textContent = 'This picture could not be read.'; }; im.src = r.result; }; r.readAsDataURL(f);
});
$('blLogoOff').addEventListener('click', () => { S.logo = ''; save(); $('blLogoOff').hidden = true; out(); });
/* print: one sheet, a direct child of body, and the page size that was chosen */
function sheet(state, opt) {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('blPage'); if (!st) { st = document.createElement('style'); st.id = 'blPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${state.paper === 'A4' ? 'A4' : 'letter'};margin:9mm}`;
  s.innerHTML = paper(state, opt); return s;
}
let held = null;               // render_bol.cjs prints an empty form instead of what is typed
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S)));
$('blPrint').addEventListener('click', () => { sheet(S); ev('bl_print'); window.print(); });
let timer;
$('blCopy').addEventListener('click', () => {
  const b = $('blCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('bl_copy');
});
window.addEventListener('resize', fit);
window.__bl = { state: () => S, calc: () => calc(S), read, parsePaste, copyText: () => copyText(S), sheet, example: u => example(u), hold: (a, o) => { held = [a, o]; sheet(a, o); } };
tool.insertAdjacentHTML('beforeend', ['blHT:Pallet,Skid,Crate,Drum,Tote,Bundle', 'blPT:Carton,Box,Bag,Drum,Pail,Roll,Piece'].map(x => { const a = x.split(':'); return `<datalist id="${a[0]}">${a[1].split(',').map(v => `<option value="${v}">`).join('')}</datalist>`; }).join(''));
draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
