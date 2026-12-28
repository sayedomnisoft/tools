/* Company cheques end on 31 December 2026 (28 Dec 2026). HTML and bank times (window.CQ) come from build_cheques.py.
   GA4: chq_check {who, bank, result}, chq_share {how}, chq_msg {m, how}, chq_file. Tests may set window.__cqNow (ms). */
(function () {
  'use strict';
  var B = window.CQ; if (!B) return;
  var $ = function (i) { return document.getElementById(i); }, all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var ev = function (n, p) { try { if (window.gtag) window.gtag('event', n, p || {}); } catch (e) {} };
  var now = function () { return window.__cqNow || Date.now(); }, DAY = 864e5, SG = 288e5, URL0 = 'https://tools.gantry.work/singapore-corporate-cheques-end-2026.html';
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MO = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* whole days in Singapore time, as numbers */
  var today = function () { return Math.floor((now() + SG) / DAY); }, dayOf = function (s) { var p = s.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]) / DAY; };
  var say = function (d, y) { var x = new Date(d * DAY); return WD[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MO[x.getUTCMonth()] + (y ? ' ' + x.getUTCFullYear() : ''); };
  var plain = function (d) { var x = new Date(d * DAY); return x.getUTCDate() + ' ' + MO[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  var six = function (d) { var x = new Date(d * DAY), y = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 6, 1)), n = new Date(Date.UTC(y.getUTCFullYear(), y.getUTCMonth() + 1, 0)).getUTCDate(); return Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), Math.min(x.getUTCDate(), n)) / DAY; };
  var H = { '10:00': '10 am', '11:00': '11 am', '11:30': '11.30 am' }, L31 = dayOf('2026-12-31'), L29 = dayOf('2026-12-29');
  var bank = function (k) { var b = B[k] || ['Your bank', '31', null]; return { k: k, name: b[0], day: b[1] === '29' ? L29 : L31, h: b[2] }; };
  /* the end of the last moment in ms: no hour known = end of that day */
  var end = function (b) { var t = b.h ? b.h.split(':') : [24, 0]; return b.day * DAY - SG + t[0] * 36e5 + t[1] * 6e4; };
  var plural = function (n) { return n === 'DBS and POSB' ? 'take' : 'takes'; };

  /* ---- the verdict ---- */
  function verdict(w, date, k) {
    var b = bank(k), d = dayOf(date), t = today(), over = now() >= end(b), lim = six(d), when = b.h ? say(b.day) + ', ' + H[b.h] : say(b.day), msg = ['#msg', 'Get the message to send'];
    if (w !== 'co') {
      var what = w === 'me' ? 'A person\'s cheque' : w === 'or' ? 'A cashier\'s order' : 'A US dollar cheque';
      if (t > lim) return ['old', 'no', 'Too old', 'older than 6 months', 'No. It is older than 6 months.', 'Banks take a cheque within 6 months of its date. Ask for another payment.', msg];
      if (k === 'smbc') return over ? ['smbc', 'no', 'Not at SMBC', 'stopped on 29 December', 'Not at SMBC. Try another bank.', 'SMBC took its last cheque and cashier\'s order on 29 December 2026.', null] : ['smbc', 'am', 'Hurry', 'SMBC stops on 29 December', 'Yes, but at SMBC only until Tuesday 29 December.', 'After that day SMBC takes no cheque and no cashier\'s order at all. Other banks carry on.', null];
      return [w, 'ok', 'Still good', 'also in 2027', 'Yes. ' + what + ' still works in 2027.', (d > t ? 'Bank it from ' + say(d, 1) + ', and ' : 'Bank it ') + 'within 6 months of its date' + (w === 'me' ? '.' : '. Each bank decides what it still offers, so ask ' + (B[k] ? b.name : 'yours') + ' first.'), null];
    }
    if (over && k === 'smbc' && now() < end(bank('dbs')) && d <= L31 && t <= lim) return ['smbc', 'am', 'Not at SMBC', 'it stopped on 29 December', 'Not at SMBC any more.', 'Most other banks take company cheques until Thursday 31 December, 11 am. If you have an account at one, go there. If not, ask for another payment.', msg];
    if (over) return ['over', 'no', 'Too late', 'you are still owed the money', 'No. The last moment was ' + when + '.', 'The cheque is finished, but you are still owed the money. Ask for PayNow or a transfer, and keep the cheque until it is in.', ['#after', 'What to do now']];
    if (t > lim) return ['old', 'no', 'Too old', 'older than 6 months', 'No. It is older than 6 months.', 'Banks take a cheque within 6 months of its date. Ask for another payment.', msg];
    if (d > L31) return ['never', 'no', 'Never paid', 'too early now, too late in 2027', 'No. This cheque can never be banked.', 'It is too early to bank it today, and from 1 January no bank takes a company cheque. Ask for another payment now.', msg];
    if (d > b.day) return ['smbc', 'no', 'Not at SMBC', 'stops on 29 December', 'Not at SMBC. It stops on Tuesday 29 December.', 'Bank it at another bank by Thursday morning, or ask for another payment.', msg];
    if (d > t) return ['window', 'am', d === b.day ? (b.h ? H[b.h] : 'One day') : 'Two chances', d === b.day ? 'on ' + say(d) : 'before ' + (b.h ? H[b.h] + ' on ' : '') + say(b.day), 'Only ' + (d === b.day ? 'on ' + say(d) + (b.h ? ', before ' + H[b.h] : '') : 'between ' + say(d) + ' and ' + when) + '.', 'No bank takes it before its date, and not after that morning. Put it in your calendar, or ask for PayNow instead.', msg];
    if (!b.h && k !== 'smbc' && t === b.day && now() >= end(bank('uob'))) return ['ring', 'am', 'Ring them', 'most banks have closed', 'Maybe. Ring your bank before you go.', 'It is the last day, and most banks took their last company cheque at 11 am. If it is too late, you are still owed the money.', ['#after', 'What to do then']];
    return ['yes', 'ok', 'Bank it now', 'by ' + (b.h ? H[b.h] + ' on ' : '') + say(b.day), 'Yes, if you bank it by ' + when + '.', (b.h ? b.name + ' ' + plural(b.name) + ' no company cheque after that.' : k === 'smbc' ? 'SMBC takes no cheque of any kind after that day.' : (B[k] ? 'The page of ' + b.name + ' gives no hour.' : 'Ask your bank for the hour.') + ' Be there by 10 am.') + ' Go ' + (t < b.day ? 'today if you can' : 'now') + ': a cheque that comes back has no second try.', null];
  }
  var W = 'co', used = 0;
  function show(hit) {
    var i = $('cqI').value || '2027-01-15', k = $('cqB').value, v = verdict(W, i, k), p = $('cqP'), st = $('cqSt'), y = i.split('-');
    p.className = 'cq-p ' + W; $('cqBy').textContent = W === 'me' ? 'A private person' : W === 'or' ? 'for Any Bank' : 'Example Trading Pte Ltd'; $('cqTi').textContent = W === 'or' ? 'Cashier\'s order' : '';
    $('cqAm').textContent = (W === 'us' ? 'US$' : 'S$') + ' 2,400.00'; $('cqCu').textContent = W === 'us' ? 'US dollars' : 'Singapore dollars';
    $('cqD').innerHTML = (y[2] + y[1] + y[0].slice(2)).split('').map(function (c) { return '<i>' + c + '</i>'; }).join('');
    st.className = 'cq-st ' + v[1]; st.innerHTML = '<b>' + v[2] + '</b><span>' + v[3] + '</span>'; if (hit) { void st.offsetWidth; st.className += ' hit'; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    $('cqV').innerHTML = '<h3>' + v[4] + '</h3><p>' + v[5] + '</p>' + (v[6] ? '<a class="cq-b m" href="' + v[6][0] + '">' + v[6][1] + '</a>' : '');
    if (hit) { clearTimeout(used); used = setTimeout(function () { ev('chq_check', { who: W, bank: k, result: v[0] }); }, 900); if (v[0] === 'never') msgSet(0); }
  }
  $('cqW').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; W = b.dataset.w; all('#cqW button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); show(1); });
  $('cqI').addEventListener('change', function () { show(1); }); $('cqB').addEventListener('change', function () { show(1); mark(); });

  /* ---- time left ---- */
  function days(b) { var d = b.day - today(); return d < 0 ? 'over' : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d + ' days'; }
  function left(ms) { if (ms <= 0) return 'over'; var h = Math.floor(ms / 36e5), d = Math.floor(h / 24); return d ? d + (d === 1 ? ' day' : ' days') + (h % 24 ? ' ' + (h % 24) + ' h' : '') : h ? h + ' h ' + Math.floor(ms / 6e4) % 60 + ' min' : Math.max(1, Math.floor(ms / 6e4)) + ' min'; }
  function tick() {
    all('.cq-left').forEach(function (s) { var b = bank(s.dataset.b), m = end(b) - now(); s.textContent = b.h ? left(m) : days(b); s.classList.toggle('near', m > 0 && m < 2 * DAY); s.classList.toggle('past', m <= 0); });
    var done = now() >= end(bank('uob')); $('cqOver').hidden = !done; if (done) $('cqDoT').textContent = 'Did you do all of this?';
  }
  function mark() { all('.cq-t tr[data-b]').forEach(function (r) { r.classList.toggle('me', r.dataset.b === $('cqB').value); }); }

  /* ---- copy and share ---- */
  function copy(b, t) {
    var old = b.dataset.t || (b.dataset.t = b.textContent), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = old; }, 1800); };
    var fall = function () { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) {} a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fall); else fall();
  }
  var wa = function (t) { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); };
  function list(src) { return 'Company cheques in Singapore end on Thursday 31 December 2026. Last moment to bank one:\n\nSMBC: Tuesday 29 Dec\nHL Bank: Thursday 10 am\nDBS, POSB, OCBC, Standard Chartered, Bank of China: Thursday 11 am\nUOB: Thursday 11.30 am\nOther banks: Thursday, ask for the hour\n\nA company cheque dated 2027 can never be banked. Ask for PayNow now.\n\nCheck your cheque: ' + URL0 + '?utm_source=' + src + '&utm_medium=share&utm_campaign=cheques'; }
  $('cqWa').addEventListener('click', function () { ev('chq_share', { how: 'whatsapp' }); wa(list('whatsapp')); });
  $('cqCp').addEventListener('click', function () { ev('chq_share', { how: 'copy' }); copy(this, list('copy')); });

  /* ---- the message ---- */
  var M = [function () { var d = dayOf($('cqI').value || '2027-01-15'), s = d > L31 ? plain(d) : '15 January 2027'; return 'Hi [name], your company cheque no. [number] for S$[amount] is dated ' + s + '. Banks in Singapore take no company cheques after 31 December 2026, so I can never bank it. Could you pay me by PayNow instead? Our UEN is [UEN]. I will give the cheque back to you. Thank you.'; },
    function () { return 'Hi [name], have you banked our cheque no. [number] for S$[amount]? Banks take company cheques only until Thursday 31 December, 11 am at most banks. If you cannot make it, tell me and I will pay you by PayNow or transfer. In that case please tear up the cheque and send me a photo of it. Thank you.'; },
    function () { return 'Hi [name], from 1 January 2027 banks in Singapore take no company cheques any more. Please pay our invoices by PayNow to our UEN [UEN], or by transfer to the account on the invoice. If you have already posted a cheque to us, please tell me today. Thank you.'; }], mi = 0, own = false;
  function msgSet(i) { mi = i; all('.cq-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.m === i)); }); $('cqM').value = M[i](); own = false; }
  all('.cq-tabs button').forEach(function (b) { b.addEventListener('click', function () { msgSet(+b.dataset.m); ev('chq_msg', { m: +b.dataset.m, how: 'open' }); }); });
  $('cqMw').addEventListener('click', function () { ev('chq_msg', { m: mi, how: 'whatsapp' }); wa($('cqM').value); });
  $('cqMc').addEventListener('click', function () { ev('chq_msg', { m: mi, how: 'copy' }); copy(this, $('cqM').value); });

  /* ---- ticks stay on this device ---- */
  var done = []; try { done = JSON.parse(localStorage.getItem('chq26') || '[]'); } catch (e) {}
  all('.cq-do button').forEach(function (b, i) {
    b.setAttribute('aria-pressed', String(done.indexOf(i) > -1));
    b.addEventListener('click', function () { var on = b.getAttribute('aria-pressed') !== 'true', k = done.indexOf(i); b.setAttribute('aria-pressed', String(on)); if (on) done.push(i); else done.splice(k, 1); try { localStorage.setItem('chq26', JSON.stringify(done)); } catch (e) {} });
  });
  all('[data-f]').forEach(function (a) { a.addEventListener('click', function () { ev('chq_file', { f: a.dataset.f }); }); });
  show(0); tick(); mark(); setInterval(tick, 30000);
  window.__cq = { v: verdict, left: left, tick: tick, show: show, end: function (k) { return end(bank(k)); } };
})();
