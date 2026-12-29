/* Time off request form (29 Dec 2026). HTML from build_timeoff.py, which also holds the example (#toEx). Nothing is sent anywhere. */
(function () {
'use strict';
const $ = id => document.getElementById(id), DATA = JSON.parse($('toEx').textContent), EX = DATA.ex, KINDS = DATA.kinds, KEY = 'to_draft_v1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ev = n => { try { gtag('event', n); } catch (e) {} };
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
const US = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Adak)|Pacific\/Honolulu|US\/)/.test(zone) || !zone || zone === 'UTC';
const PAPER = US || /^America\//.test(zone) ? 'Letter' : 'A4', LOC = US ? 'en-US' : 'en-GB';
const DAY = 86400000;
const parse = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(t); return +m[1] >= 1900 && d.getUTCDate() === +m[3] && d.getUTCMonth() === +m[2] - 1 ? t : null; };
const iso = t => new Date(t).toISOString().slice(0, 10);
const wd = t => new Date(t).getUTCDay() || 7;          // 1 = Monday, 7 = Sunday
const say = (s, o) => { const t = parse(s); return t === null ? '' : new Date(t).toLocaleDateString(LOC, Object.assign({ timeZone: 'UTC' }, o)); };
const shortD = s => say(s, { weekday: 'short', day: 'numeric', month: 'short' });
const paperD = s => say(s, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const longD = (s, year) => say(s, year ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' });
const TEXT = ['company', 'name', 'dept', 'boss', 'date', 'other', 'from', 'to', 'back', 'days', 'allowance', 'used', 'reason', 'cover', 'phone', 'remark', 'mname', 'mdate'];
const DEC = ['', 'yes', 'changes', 'no'];
function blankState(paper) { const S = { paper, ex: false, kind: '', halfStart: false, halfEnd: false, work: [1, 2, 3, 4, 5], dec: '' }; TEXT.forEach(k => { S[k] = ''; }); return S; }
function example() { const S = blankState(PAPER); S.ex = true; TEXT.forEach(k => { if (EX[k] !== undefined) S[k] = EX[k]; }); S.kind = EX.kind; return S; }
function empty(S) { const R = blankState(S.paper); R.work = S.work.slice(); R.kind = KINDS[0]; const d = new Date(); R.date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return R; }
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY)); if (!o || typeof o !== 'object' || !Array.isArray(o.work)) return null;
    const S = blankState(o.paper === 'A4' || o.paper === 'Letter' ? o.paper : PAPER);
    TEXT.forEach(k => { S[k] = String(o[k] || '').slice(0, 600); }); S.kind = KINDS.includes(o.kind) ? o.kind : KINDS[0];
    S.halfStart = !!o.halfStart; S.halfEnd = !!o.halfEnd; S.work = [1, 2, 3, 4, 5, 6, 7].filter(d => o.work.includes(d)); S.dec = DEC.includes(o.dec) ? o.dec : ''; return S;
  } catch (e) { return null; }
}
/* ---------- the rule ---------- */
function num(t) { const s = String(t || '').trim().replace(',', '.'); if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null; const n = Number(s); return n <= 3660 ? n : null; }
const r2 = x => Math.round(x * 100) / 100;
const nf = x => String(r2(x));
function calc(S) {
  const warn = [], f = parse(S.from), t = parse(S.to), works = x => S.work.includes(wd(x));
  let counted = 0, back = '', single = f !== null && f === t;
  if (!S.work.length) warn.push('Choose at least one working day.');
  if (f !== null && t !== null) {
    if (t < f) warn.push('The last day off is before the first day off.');
    else if ((t - f) / DAY > 3660) warn.push('These dates are more than 10 years apart. Check the year.');
    else {
      for (let x = f; x <= t; x += DAY) if (works(x)) counted++;
      let half = 0;
      if (single) { if ((S.halfStart || S.halfEnd) && works(f)) half = .5; if (S.halfStart && S.halfEnd) warn.push('For one half day, tick only one of the two boxes.'); }
      else half = (S.halfStart && works(f) ? .5 : 0) + (S.halfEnd && works(t) ? .5 : 0);
      if ((S.halfStart && !works(f)) || (S.halfEnd && !works(t))) warn.push('A half day on a day you do not work is not counted.');
      counted -= half;
      if (!counted && S.work.length) warn.push('There is no working day in these dates.');
      /* back at work: half a day at the end means back that same day at midday */
      if (S.halfEnd && works(t) && !(single && S.halfStart)) back = S.to;
      else if (S.work.length) { let x = t + DAY; while (!works(x)) x += DAY; back = iso(x); }
    }
  }
  const autoBack = back; if (parse(S.back) !== null) back = S.back;
  if (t !== null && parse(S.back) !== null && parse(S.back) < t) warn.push('The "back at work" date is before the last day off.');
  const typed = num(S.days); if (S.days.trim() && typed === null) warn.push('"' + S.days.slice(0, 14) + '" is not a number of days, so the counted number is used.');
  const days = typed === null ? counted : typed;
  const al = num(S.allowance), us = num(S.used);
  [['Allowance', S.allowance, al], ['Used so far', S.used, us]].forEach(x => { if (x[1].trim() && x[2] === null) warn.push(x[0] + ': "' + x[1].slice(0, 14) + '" is not a number.'); });
  const before = al === null ? null : r2(al - (us || 0)), after = before === null ? null : r2(before - days);
  if (after !== null && after < 0) warn.push('This is ' + nf(-after) + ' more than the days left.');
  return { counted, days, typed, back, autoBack, before, after, warn, single, ok: f !== null && t !== null && t >= f };
}
/* ---------- messages ---------- */
const WORD = { 'Vacation': 'vacation', 'Sick leave': 'sick leave', 'Personal': 'personal leave', 'Unpaid': 'unpaid leave', 'Family': 'family leave', 'Bereavement': 'bereavement leave', 'Jury duty': 'jury duty', 'Other': 'time off' };
const one = s => String(s).replace(/\s+/g, ' ').trim();
const stop = s => { const t = one(s); return /[.!?]$/.test(t) ? t : t + '.'; };
const word = S => S.kind === 'Other' && one(S.other) ? 'time off (' + one(S.other) + ')' : WORD[S.kind] || 'time off';
const daysWords = d => d === .5 ? 'half a day' : d === 1 ? '1 working day' : nf(d) + ' working days';
function range(S) {
  if (!S.from || parse(S.from) === null) return 'from [first day] to [last day]';
  if (S.from === S.to) return 'on ' + longD(S.from, true);
  return 'from ' + longD(S.from, S.from.slice(0, 4) !== String(S.to).slice(0, 4)) + ' to ' + (longD(S.to, true) || '[last day]');
}
const lead = S => S.kind === 'Sick leave' ? 'I am not well and need to take sick leave ' : S.kind === 'Jury duty' ? 'I have jury duty and will be away ' : S.kind === 'Bereavement' ? 'I need to take bereavement leave ' : 'I would like to take ' + word(S) + ' ';
function askText(S) {
  const C = calc(S), L = [lead(S) + range(S) + '.'];
  if (C.ok) {
    L.push('That is ' + daysWords(C.days) + '.');
    if (C.days >= 1) { if (S.halfStart && C.single) L.push('It is a half day: I leave at midday.'); else if (S.halfEnd && C.single) L.push('It is a half day: I am back at midday.'); else { if (S.halfStart) L.push('I leave at midday on the first day.'); if (S.halfEnd) L.push('I am back at midday on the last day.'); } }
    else if (C.days === .5) L.push(S.halfEnd ? 'I will be back at midday.' : 'I will leave at midday.');
    if (C.back && C.back !== S.to) L.push('I will be back at work on ' + longD(C.back) + '.');
  }
  if (one(S.cover)) L.push(one(S.cover) + ' will cover my work.');
  if (one(S.reason)) L.push('Reason: ' + stop(S.reason));
  if (one(S.phone)) L.push('While I am away you can reach me on ' + stop(S.phone));
  return 'Hi' + (one(S.boss) ? ' ' + one(S.boss) : '') + ',\n\n' + L.join(' ') + '\n\nThank you' + (one(S.name) ? ',\n' + one(S.name) : '.');
}
function answerText(S, a) {
  const C = calc(S), hi = 'Hi' + (one(S.name) ? ' ' + one(S.name).split(' ')[0] : '') + ',\n\n', what = word(S) + ' ' + range(S) + (C.ok ? ' (' + daysWords(C.days) + ')' : ''), rm = one(S.remark), sign = one(S.boss) ? '\n\n' + one(S.boss) : '';
  if (a === 'yes') return hi + 'Your ' + what + ' is approved. ' + (S.kind === 'Sick leave' ? 'Get well soon.' : S.kind === 'Vacation' ? 'Enjoy your time off.' : 'Thank you for letting me know.') + sign;
  if (a === 'changes') return hi + 'Yes to your ' + what + ', with one change: ' + (rm ? stop(rm) : '[write the change here].') + ' Please tell me if that works for you.' + sign;
  return hi + 'I cannot approve your ' + what + (rm ? '. ' + stop(rm) : ' because [give the reason].') + ' Can we look at other dates together?' + sign;
}
/* ---------- the paper: preview, print, the blank PDFs and the fillable PDF ---------- */
function paper(S, opt) {
  opt = opt || {}; const blank = opt.blank, mini = opt.mini, fill = opt.fields, C = calc(S);
  const df = k => fill ? ` data-f="${k}"` : '';
  const m = (k, label, v, cls) => `<div class="tp-m${cls ? ' ' + cls : ''}"><span>${label}</span><b${df(k)}>${blank ? '' : esc(v)}</b></div>`;
  const box = (k, label, on) => `<div class="tp-c${!blank && on ? ' on' : ''}"><i${df(k)}>${!blank && on ? 'X' : ''}</i>${label}</div>`;
  const other = !blank && S.kind === 'Other' && one(S.other) ? 'Other: ' + esc(one(S.other)) : 'Other';
  const kinds = KINDS.map((k, i) => box('k_' + i, k === 'Other' ? other : k, S.kind === k)).join('');
  const half = box('half_first', 'First day is a half day (leaving at midday)', S.halfStart) + box('half_last', 'Last day is a half day (back at midday)', S.halfEnd);
  const sig = (a, k, b, k2, v) => `<div class="tp-sg"><div${df(k)}>${a}</div><div${df(k2)}>${blank || !v ? b : b + ': ' + esc(paperD(v))}</div></div>`;
  const dec = box('dec_yes', 'Approved', S.dec === 'yes') + box('dec_changes', 'Approved with changes', S.dec === 'changes') + box('dec_no', 'Not approved', S.dec === 'no');
  const v = x => x === null ? '' : nf(x);
  const company = blank && !opt.keepCompany ? (fill ? '' : 'Company:') : esc(S.company);
  return `<div class="tp${mini ? ' mini' : ''}">
<div class="tp-top"><div class="tp-co"${df('company')} style="flex:1">${company}</div><h2>TIME OFF REQUEST</h2></div>
<div class="tp-g top">${m('employee', 'Employee', S.name)}${m('dept', 'Department', S.dept)}${m('to_manager', 'To (manager)', S.boss)}${m('reqdate', 'Date of request', paperD(S.date))}</div>
<div class="tp-h">Kind of leave</div><div class="tp-bx">${kinds}</div>
<div class="tp-g">${m('first', 'First day off', paperD(S.from), 't')}${m('last', 'Last day off', paperD(S.to), 't')}${m('back', 'Back at work on', paperD(C.back), 't')}</div>
<div class="tp-bx two">${half}</div>
<div class="tp-g">${m('days', 'Days requested', C.ok || C.typed !== null ? nf(C.days) : '', 't')}${m('left_before', 'Days left before', v(C.before), 't')}${m('left_after', 'Days left after', C.ok || C.typed !== null ? v(C.after) : '', 't')}
${m('reason', mini ? 'Reason (optional)' : 'Reason (optional, no medical details)', S.reason, mini ? 't' : 'w tall')}${m('cover', 'Who covers the work', S.cover, mini ? 't' : '')}${m('phone', 'Phone while away (optional)', S.phone, mini ? 't' : '')}</div>
${sig('Employee signature', 'sign', 'Date', 'sign_date', '')}
<div class="tp-mgr"><div class="tp-h">For the manager</div><div class="tp-bx three">${dec}</div>
<div class="tp-g">${m('remark', 'Remark', S.remark, mini ? 'w' : 'w tall')}</div>
<div class="tp-sg"><div${df('msign')}>Manager name and signature${!blank && one(S.mname) ? ': ' + esc(one(S.mname)) : ''}</div><div${df('mdate')}>Date${!blank && S.mdate ? ': ' + esc(paperD(S.mdate)) : ''}</div></div></div>
${mini ? '' : '<p class="tp-foot">Make your own form: tools.gantry.work/time-off-request-form.html</p>'}
</div>`;
}
/* ---------- the page ---------- */
let S = load() || example(), ans = 'yes';
const tool = $('maker'), view = $('toView');
const press = (id, test) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(test(b.dataset.v))));
function fit() { const p = view.firstElementChild; if (!p || !view.clientWidth) return; p.style.zoom = Math.min(1, view.clientWidth / 760); }
function out() {
  const C = calc(S), known = C.ok || C.typed !== null;
  const cell = (v, l, cls) => `<div class="${cls || ''}"><b${String(v).length > 16 ? ' class="long"' : ''}>${esc(v)}</b><span>${l}</span></div>`;
  $('toSum').innerHTML = cell(known ? nf(C.days) : '0', C.days === 1 ? 'working day off' : 'working days off', 'main') + cell(shortD(S.from) || 'not set', 'first day off') + cell(shortD(C.back) || 'not set', C.back && C.back === S.to ? 'back at midday' : 'back at work')
    + cell(C.after === null || !known ? 'not given' : nf(C.after), 'days left after', C.after !== null && C.after < 0 ? 'bad' : '');
  const w = $('toWarn'); w.hidden = !C.warn.length; w.innerHTML = C.warn.slice(0, 4).map(x => `<p>${esc(x)}</p>`).join('');
  $('h_days').placeholder = C.ok ? nf(C.counted) : '';
  $('toDaysNote').textContent = C.typed !== null ? 'Changed by hand. The page counts ' + nf(C.counted) + '.' : 'Counted from your dates and working days. Public holidays are not taken off.';
  if (!S.back) $('h_back').value = C.autoBack;
  $('toBackAuto').hidden = !S.back;
  $('toAsk').textContent = askText(S); $('toAnsText').textContent = answerText(S, ans);
  view.innerHTML = paper(S); fit();
}
function draw() {
  press('toPaper', v => v === S.paper); TEXT.forEach(k => { $('h_' + k).value = S[k]; });
  press('toKinds', v => v === S.kind); press('toWork', v => S.work.includes(+v)); press('toDec', v => v === S.dec); press('toAns', v => v === ans);
  $('toOtherBox').hidden = S.kind !== 'Other'; $('h_halfStart').checked = S.halfStart; $('h_halfEnd').checked = S.halfEnd; $('toEg').hidden = !S.ex; out();
}
function save() { if (S.ex) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let used = false;
function changed() { S.ex = false; $('toEg').hidden = true; $('toMsg').textContent = ''; save(); if (!used) { used = true; ev('to_use'); } }
function typed(e) {
  const t = e.target; if (!t.id || !t.id.startsWith('h_')) return; const k = t.id.slice(2);
  if (t.type === 'checkbox') S[k] = t.checked; else { if (S[k] === t.value) return; S[k] = t.value; }
  if (k === 'back' && !t.value && e.type === 'input') { changed(); return; }
  changed(); out();
}
tool.addEventListener('input', typed); tool.addEventListener('change', typed);
$('h_back').addEventListener('change', () => { if (!S.back) out(); });
const group = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) fn(b.dataset.v); });
group('toKinds', v => { S.kind = v; changed(); draw(); });
group('toWork', v => { const d = +v; S.work = S.work.includes(d) ? S.work.filter(x => x !== d) : S.work.concat(d).sort(); changed(); draw(); });
group('toDec', v => { S.dec = S.dec === v ? '' : v; if (S.dec) ans = S.dec; changed(); draw(); });
group('toAns', v => { ans = v; draw(); });
group('toPaper', v => { S.paper = v; save(); press('toPaper', x => x === v); });
$('toBackAuto').addEventListener('click', () => { S.back = ''; changed(); out(); $('h_back').focus(); });
$('toEmpty').addEventListener('click', () => { S = empty(S); save(); draw(); $('h_company').focus(); });
$('toShow').addEventListener('click', () => { S = example(); ans = 'yes'; try { localStorage.removeItem(KEY); } catch (e) {} $('toMsg').textContent = 'The example is back.'; draw(); });
/* print: one sheet, a direct child of body, and the paper size that was chosen */
function sheet(state, opt) {
  opt = opt || {};
  let s = $('sheet'); if (!s) { s = document.createElement('div'); s.id = 'sheet'; document.body.appendChild(s); }
  let st = $('toPage'); if (!st) { st = document.createElement('style'); st.id = 'toPage'; document.head.appendChild(st); }
  st.textContent = `@page{size:${state.paper === 'A4' ? 'A4' : 'letter'};margin:${opt.two ? '9mm 12mm' : '12mm'}}`;
  const one2 = () => paper(state, { blank: true, mini: true, keepCompany: true });
  s.innerHTML = opt.two ? one2() + '<div class="tp-cut"></div>' + one2() : paper(state, opt); shrink(s, state.paper === 'A4', opt.two); return s;
}
/* very long words make the form taller: make it a little smaller, so that it stays on one page */
function shrink(s, a4, isTwo) {
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + (a4 ? 703 : 725) + 'px';
  probe.innerHTML = s.innerHTML; probe.querySelectorAll('.tp').forEach(p => { p.style.width = 'auto'; p.style.padding = '0 1px'; }); document.body.appendChild(probe);
  const h = probe.offsetHeight, room = (a4 ? 1123 : 1056) - (isTwo ? 68 : 90) - 14; probe.remove();
  if (h > room) s.querySelectorAll('.tp, .tp-cut').forEach(p => { p.style.zoom = (room / h).toFixed(3); });
}
let held = null;                // render_timeoff.cjs prints an empty form instead of what is typed
let two = false;
window.addEventListener('beforeprint', () => (held ? sheet(held[0], held[1]) : sheet(S, { two })));
window.addEventListener('afterprint', () => { two = false; });
const print = (t, name) => { two = t; sheet(S, { two: t }); ev(name); window.print(); };
$('toPrint').addEventListener('click', () => print(false, 'to_print'));
$('toTwo').addEventListener('click', () => print(true, 'to_two'));
const timers = {};
function copyTo(b, text) {
  if (!b.dataset.l) b.dataset.l = b.textContent;
  const done = t => { b.textContent = t; clearTimeout(timers[b.id]); timers[b.id] = setTimeout(() => { b.textContent = b.dataset.l; }, 1600); };
  try { navigator.clipboard.writeText(text).then(() => done('Copied'), () => done('Copy did not work')); } catch (e) { done('Copy did not work'); }
}
$('toCopy').addEventListener('click', () => { copyTo($('toCopy'), askText(S)); ev('to_copy'); });
$('toCopyAsk').addEventListener('click', () => { copyTo($('toCopyAsk'), askText(S)); ev('to_copy'); });
$('toCopyAns').addEventListener('click', () => { copyTo($('toCopyAns'), answerText(S, ans)); ev('to_answer'); });
$('toPolCopy').addEventListener('click', () => { copyTo($('toPolCopy'), DATA.policy.map((t, i) => (i + 1) + '. ' + t).join('\n')); ev('to_policy'); });
document.querySelectorAll('a[data-a4]').forEach(a => { a.href = a.dataset[PAPER === 'A4' ? 'a4' : 'letter']; });
window.addEventListener('resize', fit);
window.__to = { state: () => S, calc: () => calc(S), calcOf: calc, blankState, askText: () => askText(S), answerText: a => answerText(S, a), paper, sheet, example, hold: (a, o) => { held = [a, o]; sheet(a, o); } };
draw();
if (document.fonts) document.fonts.ready.then(fit);
})();
