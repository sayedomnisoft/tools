/* Goods received note (GRN) generator, tools.gantry.work (14 Dec 2026).
   Same family as docmaker.js: shares "Your business" (dm_biz) and can load a purchase order made in the PO generator
   (dm_docs / dm_draft_po, or a "Turn into goods received note" hand-off). Everything stays in this browser:
   localStorage only, PDF through the browser's print window, CSV built as a Blob on the device. Nothing is uploaded. */
(function () {
'use strict';
const PAGES = { invoice: 'invoice-generator.html', quotation: 'quotation-generator.html', receipt: 'receipt-generator.html', po: 'purchase-order-generator.html', do: 'delivery-order-generator.html', grn: 'goods-received-note-generator.html' };
const NAMES = { invoice: 'Invoice', quotation: 'Quotation', receipt: 'Receipt', po: 'Purchase order', do: 'Delivery order', grn: 'Goods received note' };
const $ = id => document.getElementById(id);
const ev = (n, p) => { try { gtag('event', n, Object.assign({ doc_type: 'grn' }, p || {})); } catch (e) {} };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  getJ(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  setJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const blankNum = v => String(v == null ? '' : v).trim() === '';
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const fmt = x => { const r = Math.round(x * 1000) / 1000; return String(r); };
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }); };
const firstLine = s => String(s || '').split('\n')[0].trim();
const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const LINE = () => ({ d: '', u: '', o: '', dl: '', a: '', n: '' });

function nextNo() {
  const last = store.get('grn_last', '');
  const m = last.match(/^(.*?)(\d+)(\D*)$/);
  if (m) return m[1] + String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0') + m[3];
  return 'GRN-0001';
}
function blank() {
  return { no: nextNo(), date: iso(new Date()), time: now(), supplier: '', po: '', dono: '', inv: '', loc: '', by: '', chk: '',
    notes: 'Goods checked for quantity and visible condition on arrival. Rejected items are held for return; the supplier invoice is paid for accepted quantities only.', made: true, items: [LINE()] };
}
const BIZ0 = { name: '', addr: '', uen: '', gst: '', email: '', phone: '', pay: '', logo: '' };
let biz = Object.assign({}, BIZ0, store.getJ('dm_biz', {}));
let D = store.getJ('grn_draft', null) || blank();
if (!D.items || !D.items.length) D.items = [LINE()];

// ---------- purchase orders made in the PO generator ----------
function poList() {
  const out = [], seen = {};
  store.getJ('dm_docs', []).filter(d => d.t === 'po' && d.d).forEach(d => { if (!seen[d.no]) { seen[d.no] = 1; out.push(d.d); } });
  const dr = store.getJ('dm_draft_po', null);
  if (dr && dr.no && !seen[dr.no] && (dr.items || []).some(it => String(it.d || '').trim())) out.unshift(dr);
  return out;
}
function fromPO(po, how) {
  D = blank();
  D.supplier = po.party || ''; D.po = po.no || '';
  if (po.x && po.x.shipto) D.loc = firstLine(po.x.shipto);
  D.items = (po.items || []).filter(it => String(it.d || '').trim()).map(it => ({ d: it.d || '', u: it.u || '', o: it.q || '', dl: '', a: '', n: '' }));
  if (!D.items.length) D.items = [LINE()];
  save(); fill(); ev('grn_from_po', { how });
  toast('Loaded ' + (po.no || 'the PO') + '. Count what arrived, then fill in Delivered and Accepted.');
}
const ho = store.getJ('dm_handoff', null);
if (ho && ho.to === 'grn') {
  store.del('dm_handoff');
  setTimeout(() => fromPO({ no: ho.no, party: ho.party, items: ho.items }, 'handoff'), 0);
}

// ---------- form ----------
$('app').innerHTML = `
<nav class="dm-tabs" aria-label="Document types">${Object.keys(PAGES).map(k => `<a href="${PAGES[k]}"${k === 'grn' ? ' class="on" aria-current="page"' : ''}>${NAMES[k]}</a>`).join('')}</nav>
<div class="dm">
 <div class="dm-form">
  <details id="bizBox"><summary>Your business <small>saved in this browser, shared with the other document makers</small></summary>
   <div class="g2">
    <div class="f wide"><label for="b_name">Business name</label><input type="text" id="b_name" data-b="name" placeholder="Example Trading Pte Ltd"></div>
    <div class="f wide"><label for="b_addr">Address</label><textarea id="b_addr" data-b="addr" rows="2" placeholder="10 Example Road, #01-01&#10;Singapore 123456"></textarea></div>
    <div class="f"><label for="b_uen">UEN / company no.</label><input type="text" id="b_uen" data-b="uen"></div>
    <div class="f"><label for="b_phone">Phone</label><input type="text" id="b_phone" data-b="phone"></div>
    <div class="f wide"><label for="logoIn">Logo <small>PNG or JPG; stays in your browser</small></label><input type="file" id="logoIn" accept="image/png,image/jpeg,image/webp"> <button type="button" id="logoRm" class="mini">Remove logo</button></div>
   </div>
  </details>
  <div class="sec grn-po"><label for="poPick">Start from a purchase order <small>made in the free PO generator on this browser</small></label>
   <select id="poPick"></select></div>
  <div class="sec"><h3>Receipt details</h3><div class="g2">
    <div class="f"><label for="d_no">GRN number</label><input type="text" id="d_no" data-d="no"></div>
    <div class="f"><label for="d_date">Date received</label><input type="date" id="d_date" data-d="date"></div>
    <div class="f"><label for="d_time">Time</label><input type="text" id="d_time" data-d="time" placeholder="14:30" inputmode="numeric"></div>
    <div class="f"><label for="d_po">Our PO no.</label><input type="text" id="d_po" data-d="po" placeholder="PO-0001"></div>
    <div class="f"><label for="d_dono">Supplier DO no.</label><input type="text" id="d_dono" data-d="dono" placeholder="from the delivery order"></div>
    <div class="f"><label for="d_inv">Supplier invoice no.</label><input type="text" id="d_inv" data-d="inv" placeholder="optional"></div>
    <div class="f wide"><label for="d_loc">Received at</label><input type="text" id="d_loc" data-d="loc" placeholder="Main store, loading bay 2"></div>
    <div class="f wide"><label for="d_supplier">Supplier</label><textarea id="d_supplier" data-d="supplier" rows="2" placeholder="Name&#10;Address or contact"></textarea></div>
  </div></div>
  <div class="sec"><h3>What arrived</h3>
    <p class="grn-tip">Count first, then type. Leave <b>Accepted</b> blank if everything delivered was accepted.</p>
    <div id="items"></div><button type="button" id="addLine" class="mini">+ Add line</button></div>
  <div class="sec"><div class="g2">
    <div class="f"><label for="d_by">Received by</label><input type="text" id="d_by" data-d="by" placeholder="Name"></div>
    <div class="f"><label for="d_chk">Checked by</label><input type="text" id="d_chk" data-d="chk" placeholder="Storekeeper or QC"></div>
    <div class="f wide"><label for="d_notes">Notes</label><textarea id="d_notes" data-d="notes" rows="3"></textarea></div></div>
    <label class="chk"><input type="checkbox" id="d_made" data-d="made"> Show a small "made with The Gantry free tools" line</label></div>
  <div id="sum" class="grn-sum" aria-live="polite"></div>
  <div class="dm-acts">
    <button class="b1" id="pdfBtn">Download PDF or print</button>
    <button id="csvBtn">Download CSV (Excel)</button>
    <button id="copyBtn">Copy as text</button>
    <button id="exBtn">Fill with example</button>
    <button id="newBtn">New GRN</button>
  </div>
  <div class="f"><label for="recent">Open a recent GRN</label><select id="recent"></select></div>
 </div>
 <div class="dm-prev"><div class="grn-scroll"><div class="paper grn-paper" id="paper"></div></div>
  <p class="hint">Live preview. "Download PDF" opens your browser's print window: choose <b>Save as PDF</b>. Everything stays in this browser; nothing is uploaded.</p></div>
</div>`;
const pr = document.createElement('div'); pr.id = 'printroot'; document.body.appendChild(pr);
const toastEl = document.createElement('div'); toastEl.className = 'toast hidden'; document.body.appendChild(toastEl);
function toast(m) { toastEl.textContent = m; toastEl.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.add('hidden'), 3200); }
if (!biz.name) $('bizBox').open = true;

// ---------- line maths ----------
function line(it) {
  const hasO = !blankNum(it.o), hasD = !blankNum(it.dl), hasA = !blankNum(it.a);
  const O = num(it.o), DL = num(it.dl), A = hasA ? num(it.a) : (hasD ? DL : 0);
  const rej = hasD ? Math.max(0, DL - A) : 0;
  const got = hasD ? DL : A;
  const counted = hasD || hasA;
  const short = counted && hasO && got < O ? O - got : 0, over = counted && hasO && got > O ? got - O : 0;
  let st = 'wait', label = 'Not counted yet';
  if (counted) {
    const parts = [];
    if (short) parts.push('Short ' + fmt(short));
    if (over) parts.push('Over ' + fmt(over));
    if (rej) parts.push(fmt(rej) + ' rejected');
    if (hasA && hasD && A > DL) { st = 'bad'; label = 'Accepted is more than delivered'; }
    else if (short || rej) { st = 'short'; label = parts.join(' · '); }
    else if (over) { st = 'over'; label = parts.join(' · '); }
    else { st = 'ok'; label = hasO ? 'Matches PO' : 'Received'; }
  }
  return { O, DL, A, rej, short, over, hasO, hasD, hasA, counted, st, label };
}
function summary() {
  const L = D.items.filter(it => String(it.d).trim()).map(line);
  const n = L.length, wait = L.filter(x => !x.counted).length, ok = L.filter(x => x.st === 'ok').length;
  const short = L.filter(x => x.short > 0).length, over = L.filter(x => x.over > 0).length, bad = L.filter(x => x.st === 'bad').length;
  const rej = L.reduce((s, x) => s + x.rej, 0);
  return { n, wait, ok, short, over, bad, rej };
}

// ---------- state <-> form ----------
function drawItems() {
  $('items').innerHTML = D.items.map((it, i) => {
    const L = line(it);
    return `<div class="gi" data-row="${i}">
    <div class="gi-top"><input type="text" data-i="${i}" data-k="d" placeholder="Item description" aria-label="Description, line ${i + 1}" value="${esc(it.d)}">
      <input type="text" data-i="${i}" data-k="u" placeholder="Unit" aria-label="Unit, line ${i + 1}" value="${esc(it.u)}" class="gi-u">
      <button type="button" class="x" data-rm="${i}" aria-label="Remove line ${i + 1}">×</button></div>
    <div class="gi-q">
      <label>Ordered<input type="number" step="any" min="0" inputmode="decimal" data-i="${i}" data-k="o" value="${esc(it.o)}" aria-label="Ordered, line ${i + 1}"></label>
      <label>Delivered<input type="number" step="any" min="0" inputmode="decimal" data-i="${i}" data-k="dl" value="${esc(it.dl)}" aria-label="Delivered, line ${i + 1}"></label>
      <label>Accepted<input type="number" step="any" min="0" inputmode="decimal" data-i="${i}" data-k="a" value="${esc(it.a)}" placeholder="${it.dl === '' ? '' : esc(it.dl)}" aria-label="Accepted, line ${i + 1}"></label>
    </div>
    <input type="text" data-i="${i}" data-k="n" placeholder="Remarks: damage, batch or expiry, reason for rejection" aria-label="Remarks, line ${i + 1}" value="${esc(it.n)}" class="gi-n">
    <span class="gst gst-${L.st}" data-st="${i}">${esc(L.label)}</span></div>`;
  }).join('');
}
function fill() {
  document.querySelectorAll('[data-b]').forEach(el => { el.value = biz[el.dataset.b] || ''; });
  document.querySelectorAll('[data-d]').forEach(el => { if (el.type === 'checkbox') el.checked = D[el.dataset.d] !== false; else el.value = D[el.dataset.d] == null ? '' : D[el.dataset.d]; });
  drawItems(); drawPOs(); drawRecent(); render();
}
function save() { store.setJ('dm_biz', biz); store.setJ('grn_draft', D); }
function updStatus() {
  D.items.forEach((it, i) => {
    const el = document.querySelector(`[data-st="${i}"]`); if (!el) return;
    const L = line(it); el.className = 'gst gst-' + L.st; el.textContent = L.label;
    const a = document.querySelector(`input[data-i="${i}"][data-k="a"]`); if (a) a.placeholder = it.dl === '' ? '' : it.dl;
  });
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.b) biz[el.dataset.b] = el.value;
  else if (el.dataset.d) D[el.dataset.d] = el.type === 'checkbox' ? el.checked : el.value;
  else if (el.dataset.i !== undefined && D.items[+el.dataset.i]) D.items[+el.dataset.i][el.dataset.k] = el.value;
  else return;
  save(); updStatus(); render();
});
document.addEventListener('change', e => { if (e.target.type === 'checkbox' && e.target.dataset.d) { D[e.target.dataset.d] = e.target.checked; save(); render(); } });
$('items').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  D.items.splice(+b.dataset.rm, 1); if (!D.items.length) D.items.push(LINE());
  drawItems(); save(); render();
});
$('addLine').onclick = () => { D.items.push(LINE()); drawItems(); save(); render(); const ins = $('items').querySelectorAll('input[data-k="d"]'); ins[ins.length - 1].focus(); };
$('logoIn').onchange = e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => { const img = new Image(); img.onload = () => {
    const s = Math.min(1, 480 / img.width, 200 / img.height), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    biz.logo = c.toDataURL('image/png'); save(); render(); ev('dm_logo');
  }; img.src = rd.result; };
  rd.readAsDataURL(f);
};
$('logoRm').onclick = () => { biz.logo = ''; $('logoIn').value = ''; save(); render(); };

function drawPOs() {
  const L = poList();
  $('poPick').innerHTML = '<option value="">' + (L.length ? 'Choose a PO…' : 'None yet: make one in the purchase order generator') + '</option>' +
    L.map((p, i) => `<option value="${i}">${esc(p.no)} · ${esc(fdate(p.date))} · ${esc(firstLine(p.party))}</option>`).join('');
}
$('poPick').onchange = e => { const p = poList()[+e.target.value]; if (p) fromPO(p, 'pick'); };

// ---------- preview ----------
function paperHTML() {
  const ph = (v, p) => v ? nl(v) : `<span class="ph">${esc(p)}</span>`;
  const lines = D.items.filter(it => String(it.d).trim());
  const meta = [['GRN no.', D.no], ['Date received', fdate(D.date) + (D.time ? ', ' + D.time : '')], ['Our PO no.', D.po], ['Supplier DO no.', D.dono], ['Supplier invoice no.', D.inv]].filter(m => String(m[1] || '').trim());
  const from = [biz.addr && nl(biz.addr), biz.uen && 'UEN: ' + esc(biz.uen), biz.phone && esc(biz.phone)].filter(Boolean).join('<br>');
  let h = `<div class="pp-top"><div class="pp-from">${biz.logo ? `<img src="${biz.logo}" alt="">` : ''}<b>${ph(biz.name, 'Your business name')}</b><br>${from || '<span class="ph">Address, UEN</span>'}</div>
    <div class="pp-title"><h2>GOODS RECEIVED NOTE</h2><table class="pp-meta">${meta.map(m => `<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td></tr>`).join('')}</table></div></div>`;
  h += `<div class="pp-parties"><div class="pp-party"><div class="pp-lbl">Supplier</div>${ph(D.supplier, 'Supplier name')}</div><div class="pp-party"><div class="pp-lbl">Received at</div>${D.loc ? esc(D.loc) : (biz.addr ? nl(biz.addr) : '<span class="ph">Store or site</span>')}</div></div>`;
  h += `<table class="pi grn-t"><thead><tr><th style="width:22px">#</th><th>Item</th><th class="r">Ordered</th><th class="r">Delivered</th><th class="r">Accepted</th><th class="r">Rejected</th><th>Remarks</th></tr></thead><tbody>`;
  h += lines.length ? lines.map((it, i) => {
    const L = line(it), u = it.u ? ` <span class="u">${esc(it.u)}</span>` : '';
    const rem = [it.n ? esc(it.n) : '', L.counted && L.st !== 'ok' ? `<b class="pst pst-${L.st}">${esc(L.label)}</b>` : ''].filter(Boolean).join('<br>');
    return `<tr><td>${i + 1}</td><td>${nl(it.d)}${u}</td><td class="r">${L.hasO ? esc(fmt(L.O)) : ''}</td><td class="r">${L.hasD ? esc(fmt(L.DL)) : ''}</td><td class="r">${L.counted ? esc(fmt(L.A)) : ''}</td><td class="r">${L.rej ? esc(fmt(L.rej)) : (L.hasD ? '0' : '')}</td><td>${rem}</td></tr>`;
  }).join('') : '<tr><td>1</td><td><span class="ph">Item description</span></td><td class="r"><span class="ph">10</span></td><td class="r"><span class="ph">10</span></td><td class="r"><span class="ph">10</span></td><td class="r"><span class="ph">0</span></td><td></td></tr>';
  h += '</tbody></table>';
  const S = summary();
  if (S.n) {
    const parts = [S.n + (S.n === 1 ? ' line' : ' lines')];
    if (S.ok) parts.push(S.ok + ' as ordered'); if (S.short) parts.push(S.short + ' short'); if (S.over) parts.push(S.over + ' over');
    if (S.rej) parts.push(fmt(S.rej) + ' units rejected'); if (S.wait) parts.push(S.wait + ' not counted');
    h += `<div class="pp-block grn-psum"><b>Summary:</b> ${esc(parts.join(', '))}.${(S.short || S.over || S.rej) ? ' Pay the supplier invoice for accepted quantities only.' : ''}</div>`;
  }
  if (D.notes) h += `<div class="pp-block"><div class="pp-lbl">Notes</div>${nl(D.notes)}</div>`;
  h += `<div class="pp-sign grn-sign"><div>Received by${D.by ? ': ' + esc(D.by) : ''}<br><small>name, signature</small></div><div>Checked by${D.chk ? ': ' + esc(D.chk) : ''}<br><small>name, signature</small></div><div>Date, time and company stamp</div></div>`;
  if (D.made !== false) h += '<div class="pp-made">Made with the free goods received note generator at tools.gantry.work</div>';
  return h;
}
function render() {
  $('paper').innerHTML = paperHTML();
  const S = summary(), el = $('sum');
  if (!S.n) { el.innerHTML = ''; el.className = 'grn-sum'; return; }
  const issue = S.short || S.over || S.rej || S.bad;
  el.className = 'grn-sum ' + (S.wait ? 'w' : issue ? 'x' : 'k');
  el.innerHTML = S.wait === S.n ? `<b>${S.n} ${S.n === 1 ? 'line' : 'lines'} to check.</b> Count what arrived and enter Delivered for each line.`
    : `<b>${S.ok} of ${S.n} ${S.n === 1 ? 'line matches' : 'lines match'}${S.short ? ', ' + S.short + ' short' : ''}${S.over ? ', ' + S.over + ' over' : ''}${S.rej ? ', ' + fmt(S.rej) + ' units rejected' : ''}${S.wait ? ', ' + S.wait + ' not counted' : ''}.</b> ` +
      (S.bad ? 'One line accepts more than was delivered: check it. ' : '') +
      (issue ? 'Tell the supplier today, keep rejected goods apart, and pay their invoice for the accepted quantities only.' : (S.wait ? '' : 'Everything matches. File this GRN with the PO and match the invoice to it.'));
}

// ---------- recent GRNs ----------
function drawRecent() {
  const docs = store.getJ('grn_docs', []);
  $('recent').innerHTML = '<option value="">' + (docs.length ? 'Choose…' : 'None yet: they appear here after you download') + '</option>' + docs.map((d, i) => `<option value="${i}">${esc(d.no)} · ${esc(fdate(d.date))} · ${esc(d.sup || '')}</option>`).join('');
}
$('recent').onchange = e => { const d = store.getJ('grn_docs', [])[+e.target.value]; if (!d) return; D = JSON.parse(JSON.stringify(d.d)); save(); fill(); ev('grn_reopen'); };
function record() {
  const docs = store.getJ('grn_docs', []).filter(d => d.no !== D.no);
  docs.unshift({ no: D.no, date: D.date, sup: firstLine(D.supplier), d: D });
  store.setJ('grn_docs', docs.slice(0, 60));
  const last = store.get('grn_last', ''), m1 = last.match(/(\d+)\D*$/), m2 = String(D.no).match(/(\d+)\D*$/);
  if (m2 && (!m1 || parseInt(m2[1], 10) >= parseInt(m1[1], 10))) store.set('grn_last', D.no);
}

// ---------- actions ----------
function preparePrint() { pr.innerHTML = '<div class="paper grn-paper">' + paperHTML() + '</div>'; }
window.addEventListener('beforeprint', preparePrint);
$('pdfBtn').onclick = () => {
  if (window.gantryRun && !window.gantryRun()) return;
  preparePrint(); record(); drawRecent(); ev('grn_print');
  const old = document.title, who = firstLine(D.supplier);
  document.title = 'GRN ' + D.no + (who ? ' - ' + who : '');
  window.print();
  setTimeout(() => { document.title = old; }, 1500);
};
const csvCell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
$('csvBtn').onclick = () => {
  if (window.gantryRun && !window.gantryRun()) return;
  const rows = [['Goods received note', D.no], ['Date received', D.date, D.time], ['Supplier', firstLine(D.supplier)], ['Our PO no.', D.po], ['Supplier DO no.', D.dono], ['Supplier invoice no.', D.inv], ['Received at', D.loc], ['Received by', D.by], ['Checked by', D.chk], [],
    ['#', 'Item', 'Unit', 'Ordered', 'Delivered', 'Accepted', 'Rejected', 'Status', 'Remarks']];
  D.items.filter(it => String(it.d).trim()).forEach((it, i) => { const L = line(it); rows.push([i + 1, it.d, it.u, L.hasO ? fmt(L.O) : '', L.hasD ? fmt(L.DL) : '', L.counted ? fmt(L.A) : '', L.hasD ? fmt(L.rej) : '', L.label, it.n]); });
  if (D.notes) rows.push([], ['Notes', D.notes]);
  const blob = new Blob(['﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (String(D.no || 'GRN').replace(/[^\w.-]+/g, '_')) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  record(); drawRecent(); ev('grn_csv'); toast('CSV saved. It opens in Excel or Google Sheets.');
};
$('copyBtn').onclick = async () => {
  const out = ['GOODS RECEIVED NOTE ' + D.no + ' · ' + fdate(D.date) + (D.time ? ' ' + D.time : '')];
  if (biz.name) out.push('Received by: ' + biz.name + (D.loc ? ', ' + D.loc : ''));
  if (D.supplier) out.push('Supplier: ' + firstLine(D.supplier));
  if (D.po) out.push('PO: ' + D.po); if (D.dono) out.push('Supplier DO: ' + D.dono);
  out.push('');
  D.items.filter(it => String(it.d).trim()).forEach((it, i) => { const L = line(it); out.push((i + 1) + '. ' + it.d + (it.u ? ' (' + it.u + ')' : '') + ': ordered ' + (L.hasO ? fmt(L.O) : '?') + ', delivered ' + (L.hasD ? fmt(L.DL) : '?') + ', accepted ' + (L.counted ? fmt(L.A) : '?') + (L.rej ? ', rejected ' + fmt(L.rej) : '') + ' · ' + L.label + (it.n ? ' · ' + it.n : '')); });
  const txt = out.join('\n');
  try { await navigator.clipboard.writeText(txt); toast('Copied. Paste into email or WhatsApp to the supplier.'); } catch (e) { prompt('Copy this text:', txt); }
  ev('grn_copy');
};
$('newBtn').onclick = () => { if (String(D.no).trim() && D.items.some(it => String(it.d).trim())) record(); D = blank(); save(); fill(); ev('grn_new'); toast('New GRN ' + D.no); };
$('exBtn').onclick = () => {
  if (!biz.name) biz = Object.assign(biz, { name: 'Example Trading Pte Ltd', addr: '10 Example Road, #01-01\nSingapore 123456', uen: '201912345K', phone: '+65 6123 4567' });
  D.supplier = 'Example Supplies Pte Ltd\n8 Supplier Lane, Singapore 456789'; D.po = 'PO-0042'; D.dono = 'DO-7781'; D.loc = 'Main store, loading bay 2';
  D.by = 'Ahmad (storekeeper)'; D.chk = 'Mei Ling (operations)';
  D.items = [{ d: 'A4 copier paper, 80gsm, box of 5 reams', u: 'box', o: '20', dl: '20', a: '18', n: '2 boxes water-damaged, returned with driver' },
    { d: 'Toner cartridge, black', u: 'pcs', o: '4', dl: '3', a: '', n: '1 to follow, per driver' },
    { d: 'Archive box, A4', u: 'pcs', o: '50', dl: '50', a: '', n: '' }];
  save(); fill(); ev('grn_example');
};
['guideBtn', 'reviewLink'].forEach(id => { const a = $(id); if (a) a.addEventListener('click', () => ev('dm_cta', { cta: id })); });

fill(); save();
})();
