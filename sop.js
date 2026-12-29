/* SOP maker (29 Dec 2026). HTML from build_sop.py, which also holds the five examples (#spEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), EX = JSON.parse($('spEx').textContent), KEY = 'sop_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const US = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/.test(zone) || zone === 'UTC';
const PAPER = US || /^America\//.test(zone) ? 'Letter' : 'A4';
const fdate = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.toLocaleDateString(US ? 'en-US' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const HEAD = ['company', 'title', 'num', 'ver', 'start', 'review', 'by', 'ok', 'purpose', 'who', 'when', 'need', 'wrong', 'call'];
const MAX = 60;
const str = v => typeof v === 'string' ? v.slice(0, 1500) : '';
const step = o => ({ d: str(o && o.d), c: str(o && o.c), w: str(o && o.w) });
const change = o => ({ v: str(o && o.v), d: str(o && o.d), w: str(o && o.w), b: str(o && o.b) });
function make(o, ex, paper) {
  const S = { ex, paper }; HEAD.forEach(k => { S[k] = str(o && o[k]); });
  S.steps = (o && Array.isArray(o.steps) && o.steps.length ? o.steps.slice(0, MAX) : [null]).map(step);
  S.hist = (o && Array.isArray(o.hist) && o.hist.length ? o.hist.slice(0, MAX) : [null]).map(change);
  return S;
}
const example = (key, paper) => make(EX.find(x => x.key === key) || EX[0], (EX.find(x => x.key === key) || EX[0]).key, paper);
const empty = paper => make({ ver: '1.0' }, '', paper);
function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object' && Array.isArray(o.steps)) return make(o, EX.some(x => x.key === o.ex) ? o.ex : '', o.paper === 'A4' ? 'A4' : 'Letter'); } catch (e) {}
  return null;
}
/* something the reader typed, which an example or "Start again" would replace */
const own = () => !S.ex && (HEAD.some(k => S[k].trim() && !(k === 'ver' && S[k] === '1.0')) || S.steps.some(s => s.d || s.c || s.w) || S.hist.some(h => h.v || h.d || h.w || h.b));
const usedSteps = S => S.steps.filter(s => s.d.trim() || s.c.trim() || s.w.trim());
const usedHist = S => S.hist.filter(h => h.v.trim() || h.d || h.w.trim() || h.b.trim());
const needs = S => S.need.split('\n').map(x => x.trim()).filter(Boolean);

/* ---------- the paper: preview and print ---------- */
function paper(S) {
  const steps = usedSteps(S), hist = usedHist(S), watch = steps.some(s => s.w.trim()), need = needs(S);
  const meta = (l, v) => `<div><span>${l}</span><b>${esc(v)}</b></div>`;
  const sec = (l, v) => v.trim() ? `<section><h3>${l}</h3><p>${nl(v.trim())}</p></section>` : '';
  const rows = (steps.length ? steps : [step()]).map((s, i) => `<tr><td class="n">${i + 1}</td><td>${nl(s.d)}</td><td>${nl(s.c)}</td>${watch ? `<td>${nl(s.w)}</td>` : ''}</tr>`).join('');
  return `<article class="pp">
${S.ex ? '<p class="pp-ex">Example. Change it to fit your place before you use it.</p>' : ''}
<header><p class="pp-co"><span>${esc(S.company)}</span><span>${esc([S.num, S.ver && 'Version ' + S.ver].filter(Boolean).join(', '))}</span></p>
<p class="pp-kind">Standard operating procedure</p><h2${S.title.trim() ? '' : ' class="ph"'}>${esc(S.title.trim() || 'Title of the procedure')}</h2></header>
<div class="pp-meta">${meta('SOP number', S.num)}${meta('Version', S.ver)}${meta('Starts', fdate(S.start))}${meta('Next look', fdate(S.review))}${meta('Written by', S.by)}${meta('Approved by', S.ok)}</div>
${sec('Purpose', S.purpose)}${sec('Who does it', S.who)}${sec('When it is done', S.when)}
${need.length ? `<section><h3>What you need</h3><ul>${need.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
<section><h3>Steps</h3><table class="pp-steps${watch ? ' w' : ''}"><thead><tr><th class="n">No.</th><th>Do this</th><th>You know it is right when</th>${watch ? '<th>Watch out</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></section>
${sec('If something goes wrong', S.wrong)}${sec('Who to call', S.call)}
${hist.length ? `<section><h3>Change history</h3><table class="pp-hist"><thead><tr><th>Version</th><th>Date</th><th>What changed</th><th>By whom</th></tr></thead><tbody>${hist.map(h => `<tr><td>${esc(h.v)}</td><td>${esc(fdate(h.d))}</td><td>${nl(h.w)}</td><td>${esc(h.b)}</td></tr>`).join('')}</tbody></table></section>` : ''}
</article>`;
}
function copyText(S) {
  const one = s => String(s).replace(/\s*\n\s*/g, ' ').trim(), out = ['STANDARD OPERATING PROCEDURE', one(S.title) || 'Title of the procedure'];
  if (S.ex) out.push('Example. Change it to fit your place before you use it.');
  out.push('');
  [['Company', S.company], ['SOP number', S.num], ['Version', S.ver], ['Starts', fdate(S.start)], ['Next look', fdate(S.review)], ['Written by', S.by], ['Approved by', S.ok]].forEach(a => { if (a[1].trim()) out.push(a[0] + ': ' + one(a[1])); });
  const sec = (l, v) => { if (v.trim()) out.push('', l.toUpperCase(), v.trim()); };
  sec('Purpose', S.purpose); sec('Who does it', S.who); sec('When it is done', S.when); sec('What you need', needs(S).map(x => '- ' + x).join('\n'));
  const steps = usedSteps(S); if (steps.length) { out.push('', 'STEPS'); steps.forEach((s, i) => { out.push((i + 1) + '. ' + one(s.d)); if (s.c.trim()) out.push('   Right when: ' + one(s.c)); if (s.w.trim()) out.push('   Watch out: ' + one(s.w)); }); }
  sec('If something goes wrong', S.wrong); sec('Who to call', S.call);
  const hist = usedHist(S); if (hist.length) { out.push('', 'CHANGE HISTORY'); hist.forEach(h => out.push([h.v, fdate(h.d), one(h.w), h.b].filter(Boolean).join(' | '))); }
  return out.join('\n');
}

/* ---------- the page ---------- */
let S = load() || example('open', PAPER);
const tool = $('maker'), view = $('spView'), stepsBox = $('spSteps'), histBox = $('spHist');
const area = (i, k, label, v, rows, kind) => `<label><span>${label}</span><textarea data-${kind}="${k}" id="${kind}${i}_${k}" rows="${rows}" maxlength="400">\n${esc(v)}</textarea></label>`;
function drawSteps() {
  const n = S.steps.length;
  stepsBox.innerHTML = S.steps.map((s, i) => `<fieldset class="sp-st" data-i="${i}"><legend>Step ${i + 1}</legend>
<div class="sp-mv"><button type="button" data-act="up" aria-label="Move step ${i + 1} up"${i ? '' : ' disabled'}>&uarr; Up</button><button type="button" data-act="down" aria-label="Move step ${i + 1} down"${i < n - 1 ? '' : ' disabled'}>&darr; Down</button><button type="button" data-act="del" class="x" aria-label="Delete step ${i + 1}">Delete</button></div>
${area(i, 'd', 'Do this', s.d, 2, 'step')}${area(i, 'c', 'You know it is right when', s.c, 2, 'step')}${area(i, 'w', 'Watch out (optional)', s.w, 1, 'step')}</fieldset>`).join('');
  $('spAdd').disabled = n >= MAX;
}
function drawHist() {
  const inp = (i, k, label, v, type) => `<label class="sp-h-${k}"><span>${label}</span><input type="${type || 'text'}" data-hist="${k}" id="hist${i}_${k}" value="${esc(v)}"${type ? '' : ' maxlength="200"'} autocomplete="off"></label>`;
  histBox.innerHTML = S.hist.map((h, i) => `<fieldset class="sp-hi" data-i="${i}"><legend>Change ${i + 1}</legend><button type="button" class="sp-x" data-act="delh" aria-label="Delete change ${i + 1}">Delete</button>${inp(i, 'v', 'Version', h.v)}${inp(i, 'd', 'Date', h.d, 'date')}${inp(i, 'w', 'What changed', h.w)}${inp(i, 'b', 'By whom', h.b)}</fieldset>`).join('');
  $('spAddHist').disabled = S.hist.length >= MAX;
}
/* every box is as tall as what is in it, so no typed line is hidden */
function grow(t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = (t.scrollHeight + 3) + 'px'; }
const growAll = () => tool.querySelectorAll('textarea').forEach(grow);
function fit() { const p = view.firstElementChild; if (p && view.clientWidth) p.style.zoom = Math.min(1, view.clientWidth / 760); }
function out() {
  const n = usedSteps(S).length;
  $('spCount').textContent = n + (n === 1 ? ' step' : ' steps');
  $('spState').textContent = S.ex ? 'This is an example. Type over it to make it yours.' : 'Your own SOP. Saved on this device as you type.';
  tool.querySelectorAll('[data-ex]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ex === S.ex)));
  view.innerHTML = paper(S); fit();
}
function draw() {
  HEAD.forEach(k => { $('h_' + k).value = S[k]; });
  $('spPaper').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.paper)));
  drawSteps(); drawHist(); out(); growAll();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = ''; save(); if (!used) { used = true; ev('sop_use'); } }

/* a question inside the page, asked once, before typed work is replaced */
let yes = null, from = null;
function ask(text, label, fn, opener) { $('spAskText').textContent = text; $('spYes').textContent = label; yes = fn; from = opener; $('spAsk').hidden = false; $('spNo').focus({ preventScroll: true }); $('spAsk').scrollIntoView({ block: 'center' }); }
function shut() { $('spAsk').hidden = true; yes = null; }
$('spNo').addEventListener('click', () => { shut(); if (from) from.focus(); });
$('spYes').addEventListener('click', () => { const fn = yes; shut(); if (fn) fn(); });
$('spAsk').addEventListener('keydown', e => { if (e.key === 'Escape') $('spNo').click(); });

function useExample(key, opener) {
  const go = () => { S = example(key, S.paper); save(); draw(); view.scrollTop = 0; ev('sop_example'); };
  if (own()) ask('Replace what you typed with this example?', 'Yes, load the example', go, opener); else { shut(); go(); }
}
document.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => { useExample(b.dataset.ex, b); if (!tool.contains(b)) tool.scrollIntoView(); }));
$('spAgain').addEventListener('click', e => ask('Start again with an empty SOP? What is in the form now will be removed.', 'Yes, start again', () => { S = empty(S.paper); save(); draw(); view.scrollTop = 0; $('h_title').focus(); }, e.currentTarget));

tool.addEventListener('input', e => {
  const t = e.target, f = t.closest('fieldset');
  if (t.dataset.step) S.steps[+f.dataset.i][t.dataset.step] = t.value;
  else if (t.dataset.hist) S.hist[+f.dataset.i][t.dataset.hist] = t.value;
  else if (t.id.startsWith('h_')) S[t.id.slice(2)] = t.value;
  else return;
  if (t.tagName === 'TEXTAREA') grow(t);
  changed(); out();
});
tool.addEventListener('click', e => {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const i = +b.closest('fieldset').dataset.i, act = b.dataset.act;
  if (act === 'delh') { S.hist.splice(i, 1); if (!S.hist.length) S.hist = [change()]; changed(); drawHist(); out(); histBox.querySelectorAll('.sp-x')[Math.min(i, S.hist.length - 1)].focus(); return; }
  if (act === 'del') { S.steps.splice(i, 1); if (!S.steps.length) S.steps = [step()]; changed(); drawSteps(); growAll(); out(); stepsBox.querySelectorAll('[data-act="del"]')[Math.min(i, S.steps.length - 1)].focus(); return; }
  const j = act === 'up' ? i - 1 : i + 1; if (j < 0 || j >= S.steps.length) return;
  const y = b.getBoundingClientRect().top;
  S.steps.splice(j, 0, S.steps.splice(i, 1)[0]); changed(); drawSteps(); growAll(); out();
  /* the button stays under the finger or mouse, on the step that moved */
  const card = stepsBox.children[j], same = card.querySelector(`[data-act="${act}"]`);
  (same.disabled ? card.querySelector(`[data-act="${act === 'up' ? 'down' : 'up'}"]`) : same).focus({ preventScroll: true });
  window.scrollBy({ top: same.getBoundingClientRect().top - y, behavior: 'instant' });
});
$('spAdd').addEventListener('click', () => { if (S.steps.length >= MAX) return; S.steps.push(step()); changed(); drawSteps(); growAll(); out(); $('step' + (S.steps.length - 1) + '_d').focus(); });
$('spAddHist').addEventListener('click', () => { if (S.hist.length >= MAX) return; S.hist.push(change()); changed(); drawHist(); out(); $('hist' + (S.hist.length - 1) + '_v').focus(); });
$('spPaper').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.paper = b.dataset.v; save(); $('spPaper').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); out(); });

/* print: one sheet, a direct child of body, with SOP number, version and page numbers in the page margin */
const css = s => '"' + String(s).replace(/[\u0000-\u001f]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
function sheet() {
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('spPage'); if (!st) { st = document.createElement('style'); st.id = 'spPage'; document.head.appendChild(st); }
  const id = [S.num, S.ver && 'Version ' + S.ver].filter(Boolean).join(', ');
  st.textContent = `@page{size:${S.paper === 'A4' ? 'A4' : 'letter'};margin:12mm 12mm 16mm;@bottom-left{content:${css(id)};font:8pt Arial,sans-serif;color:#5a6282}@bottom-right{content:"Page " counter(page) " of " counter(pages);font:8pt Arial,sans-serif;color:#5a6282}}`;
  s.innerHTML = paper(S); return s;
}
window.addEventListener('beforeprint', sheet);
$('spPrint').addEventListener('click', () => { sheet(); ev('sop_print'); window.print(); });
let timer;
$('spCopy').addEventListener('click', () => {
  const b = $('spCopy'), done = t => { b.textContent = t; clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Copy as text'; }, 1600); };
  try { navigator.clipboard.writeText(copyText(S)).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
  ev('sop_copy');
});
let wide = window.innerWidth;
window.addEventListener('resize', () => { fit(); if (window.innerWidth !== wide) { wide = window.innerWidth; growAll(); } });
window.__sop = { state: () => S, copyText: () => copyText(S) };
draw();
if (document.fonts) document.fonts.ready.then(() => { fit(); growAll(); });
})();
