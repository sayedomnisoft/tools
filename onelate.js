/* One late invoice, three emails. Used on the sales page of the Autopilot Pack (data-onelate="kit") and on the free
   reminder writer (data-onelate="free"). The wording and the days are the ones of Kit 1, preset "Services"
   (growth2026/product_s17/autopilot/kit1_get_paid/apps_script/KitData.gs): 3, 10 and 21 days after the due date, at least
   5 days between two reminders, sent in the morning. Nothing that is typed leaves the page. (30 Dec 2026) */
(function () {
  'use strict';
  var root = document.querySelector('[data-onelate]'); if (!root) return;
  var KIT = root.getAttribute('data-onelate') === 'kit', DAYS = [3, 10, 21], GAP = 5, DAY = 864e5;
  var CUR = [['SGD', 'S$', 'S$'], ['USD', '$', 'US$'], ['GBP', '\u00a3', '\u00a3'], ['EUR', '\u20ac', '\u20ac'], ['AUD', 'A$', 'A$'], ['CAD', 'C$', 'C$'], ['NZD', 'NZ$', 'NZ$'], ['MYR', 'RM', 'RM'], ['HKD', 'HK$', 'HK$'], ['INR', '\u20b9', '\u20b9'], ['AED', 'AED ', 'AED'], ['ZAR', 'R', 'R']];
  function ev(n, p) { try { if (window.gtag) window.gtag('event', n, p || {}); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  function guess() {
    var z = zone();
    if (KIT || /Singapore/.test(z)) return 'SGD';
    if (/Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Montreal|Regina|St_Johns/.test(z)) return 'CAD';
    if (/^America\/|^US\/|Honolulu/.test(z)) return 'USD';
    if (/London|Belfast|Jersey|Guernsey/.test(z)) return 'GBP';
    if (/^Australia\//.test(z)) return 'AUD';
    if (/Auckland/.test(z)) return 'NZD';
    if (/Kuala|Kuching/.test(z)) return 'MYR';
    if (/Hong_Kong/.test(z)) return 'HKD';
    if (/Kolkata|Calcutta/.test(z)) return 'INR';
    if (/Dubai/.test(z)) return 'AED';
    if (/Johannesburg/.test(z)) return 'ZAR';
    if (/^Europe\//.test(z)) return 'EUR';
    return 'USD';
  }
  /* days are whole numbers in the visitor's own calendar, so no clock change can move a date */
  function dayNo(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
  function parts(n) { var d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay() }; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function long(n, us) { var p = parts(n); return us ? MON[p.m] + ' ' + p.d + ', ' + p.y : p.d + ' ' + MON[p.m] + ' ' + p.y; }
  function short(n, us) { var p = parts(n), t = us ? WD[p.w] + ', ' + MON[p.m] + ' ' + p.d : WD[p.w] + ' ' + p.d + ' ' + MON[p.m]; return n - today > 300 ? t + ' ' + p.y : t; }
  function iso(n) { var p = parts(n); return p.y + '-' + ('0' + (p.m + 1)).slice(-2) + '-' + ('0' + p.d).slice(-2); }
  function money(x) { var a = Math.abs(x).toFixed(2).split('.'); return a[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + a[1]; }
  var today = dayNo(new Date());
  function when(n, us) { return n === today ? 'Today' : n === today + 1 ? 'Tomorrow' : short(n, us); }

  var T = {
    s: ['Friendly reminder: invoice {no} was due on {due}', 'Invoice {no} is {late} days overdue', 'Final reminder: {bal} overdue, invoice {no}'],
    b: ['Hi {who},\n\nHope all is well. A gentle reminder that invoice {no} for {bal} was due on {due}. If you have already paid, thank you, and please ignore this note.\n\n{pay} The invoice is attached for easy reference.\n\nThank you,\n{me}',
      'Hi {who},\n\nOur records show invoice {no} for {bal}, due on {due}, is still unpaid. Your total overdue balance with us is {bal}.\n\nCould you reply with the payment date within the next 3 working days? If something is wrong with the work or the invoice, tell me and I will sort it out quickly.\n\nRegards,\n{me}',
      'Dear {who},\n\nDespite our earlier reminders, invoice {no} for {bal}, due on {due}, is still unpaid. Your total overdue balance is {bal}.\n\nPlease arrange payment within 7 days of this email. If we do not hear from you, we will need to pause work on open projects until the account is settled. If you would like to agree a payment plan, reply to this email or call me{call} today.\n\nRegards,\n{me}'],
    w: 'Hi {who}, this is {biz}. Invoice {no} for {bal} was due on {due}. Could you let me know when payment will be made? Thank you!'
  };
  var NAME = ['Friendly', 'Firm', 'Final'], KEY = ['k1', 'k2', 'k3'], START = KIT ? 1 : 0, cur = 0, used = false;
  var id = function (s) { return 'ol-' + s; };
  function field(k, label, val, extra) { return '<label class="ol-f" for="' + id(k) + '"><span>' + label + '</span><input id="' + id(k) + '" type="text" autocomplete="off" value="' + esc(val) + '"' + (extra || '') + '></label>'; }
  root.classList.add('ol');
  root.innerHTML = '<div class="ol-in"><p class="ol-hint">Yellow cells are yours. We filled in an example.</p>' +
    field('who', 'Who owes you?', /^(SGD|MYR)$/.test(guess()) ? 'Mr Tan' : 'Alex', ' maxlength="40"') +
    '<label class="ol-f" for="' + id('amt') + '"><span>How much?</span><span class="ol-amt">' +
      (KIT ? '<b>S$</b>' : '<select id="' + id('cur') + '" aria-label="Currency">' + CUR.map(function (c) { return '<option value="' + c[0] + '">' + c[2] + '</option>'; }).join('') + '</select>') +
      '<input id="' + id('amt') + '" type="text" inputmode="decimal" autocomplete="off" maxlength="14" value="1,280.00"></span></label>' +
    '<label class="ol-f" for="' + id('due') + '"><span>When was it due?</span><input id="' + id('due') + '" type="date" value="' + iso(today - 12) + '"></label>' +
    (KIT ? '' : field('no', 'Invoice number', 'INV-0142', ' maxlength="24"')) +
    field('biz', 'Your business', 'Example Biz', ' maxlength="50"') +
    '<p class="ol-safe">What you type stays on this page.</p></div>' +
    '<div class="ol-out"><div class="ol-tabs" role="tablist" aria-label="The three reminders">' + NAME.map(function (n, i) {
      return '<button type="button" role="tab" id="' + id('t' + i) + '" class="ol-t ol-' + KEY[i] + '" aria-controls="' + id('mail') + '"><b>' + n + '</b><span></span></button>'; }).join('') + '</div>' +
    '<div class="ol-mail" id="' + id('mail') + '" role="tabpanel" tabindex="0"><p class="ol-to"></p><h3 class="ol-sub"></h3><div class="ol-body"></div>' +
      '<p class="ol-att">' + (KIT ? '<b>INV-0142.pdf</b> attached, with your PayNow QR' : 'Attach the invoice again before you send it') + '</p></div>' +
    '<div class="ol-act"><button type="button" class="ol-b" id="' + id('copy') + '">Copy this email</button><a class="ol-b" id="' + id('wa') + '" target="_blank" rel="noopener">Send it on WhatsApp</a></div>' +
    '<p class="ol-say" role="status"></p></div>';
  function el(s) { return document.getElementById(id(s)); }
  var tabs = [0, 1, 2].map(function (i) { return el('t' + i); }), curSel = el('cur');
  if (curSel) curSel.value = guess();
  function val(k, d) { var e = el(k), v = e ? e.value.replace(/\s+/g, ' ').trim() : ''; return v || d; }
  function read() {
    var c = CUR.filter(function (x) { return x[0] === (curSel ? curSel.value : 'SGD'); })[0], us = c[0] === 'USD';
    var a = parseFloat(el('amt').value.replace(/[^0-9.]/g, '')); if (!isFinite(a)) a = 0;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(el('due').value), due = m && +m[1] > 1999 ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : today - 12;
    /* the same rule as the sheet: the day the stage is reached, never before the next morning run (by hand: today), and never closer than GAP days */
    var go = [], last = null;
    DAYS.forEach(function (n) { var t = Math.max(due + n, today + START); if (last !== null) t = Math.max(t, last + GAP); go.push(t); last = t; });
    return { who: val('who', 'there'), bal: c[1] + money(a), due: long(due, us), dueN: due, no: val('no', 'INV-0142'), biz: val('biz', 'Your business'), us: us, go: go };
  }
  function fill(t, v, i, html) {
    var m = { who: v.who, bal: v.bal, due: v.due, no: v.no, late: String(v.go[i] - v.dueN), biz: v.biz };
    var me = KIT ? '[your name]\n' + v.biz : v.biz;
    var pay = KIT ? 'To pay, use PayNow UEN [your UEN] and put ' + v.no + ' as the reference.' : 'To pay, use the payment details on the invoice and put ' + v.no + ' as the reference.';
    if (!KIT) t = t.replace(/ Your total overdue balance(?: with us)? is \{bal\}\./, '').replace('we will need to pause work on open projects until the account is settled', 'we will have to put further work and orders on hold');
    t = t.replace('{pay}', pay).replace('{call}', KIT ? ' at [your number]' : '').replace('{me}', me.replace(v.biz, '{biz}'));
    if (!html) return t.replace(/\{(\w+)\}/g, function (_, k) { return m[k]; });
    return esc(t).replace(/\{(\w+)\}/g, function (_, k) { return '<mark>' + esc(m[k]) + '</mark>'; }).replace(/\[your [a-zA-Z]+\]/g, '<i>$&</i>');
  }
  function draw() {
    var v = read(), q = function (s) { return root.querySelector(s); };
    tabs.forEach(function (b, i) { b.setAttribute('aria-selected', i === cur ? 'true' : 'false'); b.tabIndex = i === cur ? 0 : -1; b.lastChild.textContent = when(v.go[i], v.us); });
    el('mail').setAttribute('aria-labelledby', id('t' + cur)); el('mail').className = 'ol-mail ol-' + KEY[cur];
    q('.ol-to').innerHTML = '<em>To <b>' + esc(v.who) + '</b></em><span>' + (KIT ? 'Goes out ' : 'Send it ') + esc(v.go[cur] <= today + 1 ? when(v.go[cur], v.us).toLowerCase() : 'on ' + short(v.go[cur], v.us)) + (KIT ? ', between 9 and 10 am' : '') + '</span>';
    q('.ol-sub').innerHTML = fill(T.s[cur], v, cur, true);
    q('.ol-body').innerHTML = fill(T.b[cur], v, cur, true).split('\n\n').map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
    el('wa').href = 'https://wa.me/?text=' + encodeURIComponent(fill(T.w, v, cur, false));
  }
  function say(t) { var s = root.querySelector('.ol-say'); s.textContent = t; clearTimeout(say.t); say.t = setTimeout(function () { s.textContent = ''; }, 6000); }
  root.addEventListener('input', function () { if (!used) { used = true; ev('try_invoice_type', { place: KIT ? 'kit' : 'free' }); } draw(); });
  root.addEventListener('focusin', function (e) { if (e.target.tagName === 'INPUT' && e.target.type === 'text') { var t = e.target; setTimeout(function () { try { t.select(); } catch (x) {} }, 0); } });
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { cur = i; draw(); ev('try_invoice_tab', { stage: NAME[i], place: KIT ? 'kit' : 'free' }); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); cur = (cur + d + 3) % 3; draw(); tabs[cur].focus(); });
  });
  el('copy').addEventListener('click', function () {
    var v = read(), t = 'Subject: ' + fill(T.s[cur], v, cur, false) + '\n\n' + fill(T.b[cur], v, cur, false);
    function done() { say(KIT ? 'Copied. The sheet would send it for you.' : 'Copied. Paste it into your email and attach the invoice.'); ev('try_invoice_copy', { stage: NAME[cur], place: KIT ? 'kit' : 'free' }); offer(); }
    function old() { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { say('Select the text and copy it by hand.'); } a.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, old); else old();
  });
  el('wa').addEventListener('click', function () { ev('try_invoice_whatsapp', { place: KIT ? 'kit' : 'free' }); offer(); });
  /* free page: once somebody has used an email, one quiet next step. The pack is made for Singapore, so others get the free tracker. */
  var offered = false;
  function offer() {
    if (KIT || offered) return; offered = true;
    var home = /^Asia\/(Singapore|Kuala_Lumpur|Kuching)$/.test(zone()), d = document.createElement('div'); d.className = 'ol-next';
    d.innerHTML = home ? '<p><b>Two more reminders to remember.</b> A sheet can send them for you: every morning it checks your invoices and emails the next reminder, until you record the payment.</p><a href="/autopilot/?utm_source=tools&amp;utm_medium=invoice-chaser&amp;utm_campaign=autopilot&amp;utm_content=after-copy">See the S$17 pack</a>'
      : '<p><b>Two more reminders to remember.</b> The free invoice tracker shows who has not paid yet, how late they are and which message is next.</p><a href="/invoice-tracker-template.html">Get the free tracker</a>';
    root.querySelector('.ol-out').appendChild(d);
    if (home) ev('kit_offer_view', { place: 'after-copy', theme: 'cash' }); else ev('next_offer_view', { place: 'after-copy', what: 'invoice-tracker' });
    d.querySelector('a').addEventListener('click', function () { ev(home ? 'kit_offer_click' : 'next_offer_click', { place: 'after-copy', theme: 'cash' }); });
  }
  draw();
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); ev('try_invoice_view', { place: KIT ? 'kit' : 'free' }); } }, { threshold: .4 }); io.observe(root); }
})();
