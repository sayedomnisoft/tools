/* OCBC ends InvoiceNow (28 Dec 2026): the plan day by day, ticks, calendar file, messages, free packages. The first view is also in the HTML from build_ocbc.py: keep both texts the same (test_ocbc.cjs compares them). */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, DAY = 864e5, URL_ = 'https://tools.gantry.work/ocbc-invoicenow-ending.html';
  var DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var at = function (s) { return new Date(s + 'T00:00:00Z'); }, iso = function (d) { return d.toISOString().slice(0, 10); }, add = function (d, n) { return new Date(+d + n * DAY); };
  var day = function (d) { return DN[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MN[d.getUTCMonth()]; }, sh = function (d) { return DN[d.getUTCDay()].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + MN[d.getUTCMonth()]; }, full = function (d) { return day(d) + ' ' + d.getUTCFullYear(); };
  var now = new Date(), TODAY = window.__ocToday ? at(window.__ocToday) : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  var GST = at('2027-02-12'), ID = at('2027-03-14'), PICK = { gst: '2027-02-02', inv: '2027-03-02' }, HOL = { '2027-01-01': 'New Year', '2027-02-08': 'Chinese New Year', '2027-03-10': 'Hari Raya Puasa', '2027-03-26': 'Good Friday' };
  var P1 = '<b>Invoices &gt; Manage &gt; GST InvoiceNow</b>', P2 = '<b>Invoices &gt; Manage &gt; PEPPOL registration</b>', DIR = '<a href="https://peppoldirectory.sg" target="_blank" rel="noopener">SG Peppol Directory</a>';
  var st = { u: 'gst', g: 'n', s: 'n', m: PICK.gst, own: 0, t: {} }, used = 0, KEY = 'gt-ocbc';
  function track(n, p) { if (window.gtag) { try { window.gtag('event', n, p || {}); } catch (e) {} } }
  function touch() { if (!used) { used = 1; track('ocbc_use', { use: st.u }); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  var days = function (n) { return n === 1 ? '1 day' : n + ' days'; };
  var gstReg = function () { return st.u === 'gst' || st.g === 'y'; };
  var by = function (d) { return +d <= +TODAY ? 'now' : 'by ' + sh(d); };

  function plan() {
    var m = at(st.m), over = +TODAY > +ID, split = st.u === 'gst' && +m > +GST && !over, S = [];
    if (st.u === 'unsure') return [
      { k: 'c1', t: 'Open the menu', w: 'now', x: 'Log in to Velocity and open ' + P2 + '.' },
      { k: 'c2', t: 'No ID there?', w: 'then you are done', x: 'The two dates are not about you, and nothing changes.' },
      { k: 'c3', t: 'There is one?', w: 'then one more look', x: 'Open ' + P1 + '. If it is on, choose the first answer on this page. If it is off, choose the second.' },
      { k: 'c4', t: 'No login at hand?', w: 'look from outside', x: 'Search for your company in the ' + DIR + '. If you find it there, it has an ID.' }];
    S.push({ k: 'pick', t: 'Choose the new provider', w: by(add(m, -18)), x: (st.s === 's'
      ? 'Look your accounting software up in the <a href="/invoicenow-providers.html">provider list</a> first. If it is there, let it take over, then nobody types an invoice twice. If not, take a <a href="#free">free package</a>.'
      : 'You typed your invoices in Velocity, so take one that works on a web page. ' + (gstReg() ? '<a href="#free">Link4 InvoiceExpress and DataPost</a> cost nothing until 31 March 2031 and need no accounting software.' : '<a href="#free">Link4 InvoiceExpress</a> needs no accounting software and costs nothing in the first year, for up to 20 e-invoices a month.')) + ' Send them the <a href="#words">' + (st.u === 'gst' ? 'five' : 'four') + ' questions</a>.' });
    S.push({ k: 'save', t: 'Save your old invoices', w: by(add(m, -7)), x: 'Every invoice you sent or received in Velocity, as a file on your own computer. The notice of the bank does not say how long you can still open them there. IRAS wants you to keep records for at least 5 years.' });
    S.push({ k: 'tell', t: 'Tell two groups of people', w: by(add(m, -7)), x: 'The Corppass admin of your company: they will get an e-mail from the registration and have 28 days to confirm it. Your customers and suppliers: ask for PDF invoices for a few days. <a href="#words">Copy the message</a>.' });
    if (split) S.splice(+add(m, -18) > +GST ? 0 : +add(m, -7) > +GST ? 1 : 3, 0, { k: 'off', t: 'Switch off GST InvoiceNow', w: by(GST), x: 'In Velocity under ' + P1 + '. This cannot wait for your moving day, the bank wants it by ' + day(GST) + '.' });
    if (over) S.push({ k: 'go', t: 'Ask OCBC to let go', w: 'now', x: 'The menu in Velocity has ended. Ask the bank to deregister your Peppol ID. The address on its InvoiceNow page was peppoladmin@ocbc.com.' });
    else S.push({ k: 'go', t: 'Let go in Velocity', w: sh(m) + ', morning', x: st.u === 'gst' && !split
      ? 'First ' + P1 + ': switch it off. Then ' + P2 + ': deregister. Do both on one day, because the new provider cannot start before the second one is done.'
      : 'Open ' + P2 + ' and deregister. The new provider cannot start before this is done.' });
    S.push({ k: 'reg', t: 'Register with the new provider', w: over ? 'as soon as the ID is free' : sh(m) + ', same day', x: 'Tell them your ID is free now, then confirm the e-mail from Corppass. The ID is made from your UEN, so for a normal company it stays the same.' });
    S.push(st.u === 'gst'
      ? { k: 'test', t: 'Test it, then close the gap', w: 'by ' + sh(add(m, 7)), x: 'Look yourself up in the ' + DIR + ', send one invoice to a customer who knows about it, and switch on GST InvoiceNow in the new program. Then enter the invoices from the days between. IRAS must have them when you file your GST return, at the latest on its due date.' }
      : { k: 'test', t: 'Test it, then tell everybody', w: 'by ' + sh(add(m, 7)), x: 'Look yourself up in the ' + DIR + ' and send one invoice to a customer who knows about it. If it arrives, write to your suppliers that e-invoices work again.' + (st.g === 'y' ? ' Sending your data to IRAS becomes compulsory later: <a href="/invoicenow-deadline.html">find your date</a>.' : '') });
    return S;
  }
  function verdict() {
    if (st.u === 'unsure') return { c: 'b', a: 'First look in Velocity.', q: 'It takes two minutes and tells you whether you have to do anything at all.' };
    var m = at(st.m), end = st.u === 'gst' ? GST : ID, n = Math.round((end - m) / DAY);
    if (+TODAY > +ID) return { c: 'r', a: 'OCBC has stopped.', q: 'If a new provider says that your ID is still taken, ask OCBC to release it. Then register with the new provider.', over: 1 };
    if (+m < +TODAY) return { c: 'r', a: 'That day has passed.', q: 'Take the next working day, and at the latest ' + day(end) + '.', bad: 1 };
    if (+m > +ID) return { c: 'r', a: 'Too late for the bank.', q: 'The last day to give back your Peppol ID is ' + day(ID) + '. Take an earlier day.', bad: 1 };
    if (st.u === 'gst' && +m > +GST) return { c: 'b', a: 'Move on ' + day(m) + '.', q: 'Possible, but GST InvoiceNow has to be switched off before that, by ' + day(GST) + '. Easier: do both on one day until then.' };
    return { c: '', a: 'Move on ' + day(m) + '.', q: n === 0 ? 'That is the last day of the bank for you. Take an earlier one if you can.' : 'That is ' + days(n) + ' before the last day of the bank for you, ' + day(end) + '.' };
  }
  function hint() {
    var m = at(st.m), w = m.getUTCDay();
    if (HOL[st.m]) return 'That is a public holiday, ' + HOL[st.m] + '. Take a working day, so that both providers can help you.';
    if (w === 0 || w === 6) return 'That is a ' + DN[w] + '. Take a working day, so that both providers can help you.';
    if (st.u === 'gst' && st.m === PICK.gst) return 'Our pick: after your GST return of 31 January, before the bank\'s last day.';
    if (st.u === 'inv' && st.m === PICK.inv) return 'Our pick: twelve days before the bank\'s last day, in case something goes wrong.';
    return 'A working day, good. Both providers can help you then.';
  }
  function words() {
    var d = day(at(st.m)), g = st.u === 'gst';
    return ['Hello, the InvoiceNow service of our bank ends on 15 March 2027 and we would like to move to you.\nUEN: [your UEN]\nRegistered for GST: ' + (gstReg() ? 'yes' : 'no') + '\n\n1. Which free package fits us, and what does it cost after that?\n2. Can we write invoices on a web page, or do we need software?\n3. We give up our Peppol ID at the bank on ' + d + '. Can you register us on the same day, and what do you need before?\n4. Who gets the Corppass e-mail, and when can we send the first invoice?' + (g ? '\n5. Who switches on GST InvoiceNow, and where do we see that IRAS received an invoice?' : ''),
      'Hello, on ' + d + ' we change the provider for our e-invoices (InvoiceNow).\n\nOur Peppol ID stays the same. For about a week from that day, please send your invoices as PDF to [your e-mail]. I will write to you as soon as e-invoices work again.\n\nNothing changes for payments: same bank account, same PayNow. If anybody writes to you with new bank details in our name, please call me first.'];
  }
  function setSeg(id, v) { [].forEach.call($(id).children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false'); }); }
  function packs(g) { setSeg('ocE', g); [].forEach.call($('ocF').children, function (r) { r.hidden = r.getAttribute('data-g') !== g; }); }
  function stage() { return st.t.reg ? 2 : st.t.go ? 1 : 0; }
  var WHO = ['Your Peppol ID is with OCBC. Only one provider can hold it at a time.', 'Nobody holds your Peppol ID now. Register with the new provider today.', 'Your Peppol ID is with the new provider. Now test it.'];
  function draw() {
    var v = verdict(), S = v.bad ? [] : plan(), un = st.u === 'unsure', all = !un && S.length && S.every(function (s) { return st.t[s.k]; }), k = stage(), W = words();
    setSeg('ocU', st.u); setSeg('ocG', st.g); setSeg('ocS', st.s); $('ocGw').hidden = st.u !== 'inv'; $('ocL3').hidden = $('ocS').hidden = un; $('ocM').hidden = $('ocH').hidden = un; document.querySelector('label[for=ocM]').hidden = un; $('ocM').value = st.m; $('ocH').textContent = hint();
    if (all) v = { c: 'g', a: 'Done, you have moved.', q: 'Your e-invoices go through the new provider now. Keep the files from Velocity for at least 5 years.' };
    $('ocV').className = 'oc-v' + (v.c ? ' ' + v.c : ''); $('ocA').textContent = v.a; $('ocQ').textContent = v.q;
    $('ocT').hidden = $('ocW').hidden = un || !!v.bad; $('ocT').setAttribute('data-s', k); $('ocW').textContent = all ? 'Your Peppol ID is with the new provider.' : WHO[k]; [].forEach.call($('ocT').querySelectorAll('b'), function (b, i) { b.className = i === k ? 'on' : ''; });
    $('ocP').innerHTML = S.map(function (s, i) { var on = !un && st.t[s.k]; return '<li' + (on ? ' class="done"' : '') + '><label>' + (un ? '' : '<input type="checkbox" data-k="' + s.k + '"' + (on ? ' checked' : '') + '>') + '<span class="n">' + (i + 1) + '</span><span class="h"><b>' + s.t + '</b><em>' + s.w + '</em></span></label><p>' + s.x.replace(/e-(?:invoices?|mail)/g, '<span class="nb">$&</span>') + '</p></li>'; }).join('');
    $('ocI').hidden = un || !!v.bad || !!v.over || all; $('ocC').hidden = $('ocX').hidden = !!v.bad; $('ocN').hidden = un || !!v.bad; $('ocM1').textContent = W[0]; $('ocM2').textContent = W[1];
  }
  function left() { [].forEach.call(document.querySelectorAll('.oc-left'), function (e) { var n = Math.round((at(e.getAttribute('data-d')) - TODAY) / DAY); e.textContent = n > 0 ? days(n) + ' left' : n === 0 ? 'Today is the last day' : 'Over since ' + days(-n); e.className = 'oc-left' + (n < 15 ? ' x' : ''); }); }
  var strip = function (h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  function lines(short) {
    var v = verdict(), l = [st.u === 'unsure' ? 'OCBC ends InvoiceNow on 15 March 2027. Do we use it?' : 'Our move away from OCBC InvoiceNow', ''];
    plan().forEach(function (s, i) { l.push((i + 1) + '. ' + s.t + ' (' + s.w + ')' + (short ? '' : '\n' + strip(s.x))); });
    if (st.u !== 'unsure') l.push('', 'Last days of the bank: ' + (st.u === 'gst' ? 'GST InvoiceNow off by ' + full(GST) + ', ' : '') + 'Peppol ID given back by ' + full(ID) + '.');
    l.push('', 'Plan: ' + URL_); return l.join('\n');
  }
  function events() {
    var m = at(st.m), E = [[add(m, -18), 'OCBC InvoiceNow: choose the new provider', 1], [add(m, -7), 'OCBC InvoiceNow: save the old invoices, tell customers and the Corppass admin', 1], [m, 'Move today: let go in Velocity, then register with the new provider', 1], [add(m, 7), 'Check that e-invoices work' + (st.u === 'gst' ? ' and IRAS gets the data' : ''), 1]];
    if (st.u === 'gst') E.push([GST, 'Last day at OCBC: switch off GST InvoiceNow', 7]); E.push([ID, 'Last day at OCBC: give back the Peppol ID', 7]);
    return E.filter(function (e) { return +e[0] >= +TODAY; }).sort(function (a, b) { return a[0] - b[0]; });
  }
  function ics() {
    var e = function (s) { return s.replace(/([,;\\])/g, '\\$1'); }, z = iso(new Date()).replace(/-/g, '') + 'T000000Z', c = function (d) { return iso(d).replace(/-/g, ''); }, o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Gantry//OCBC InvoiceNow move//EN', 'CALSCALE:GREGORIAN'];
    events().forEach(function (v, i) { o.push('BEGIN:VEVENT', 'UID:ocbc-' + iso(v[0]) + '-' + i + '@tools.gantry.work', 'DTSTAMP:' + z, 'DTSTART;VALUE=DATE:' + c(v[0]), 'DTEND;VALUE=DATE:' + c(add(v[0], 1)), 'SUMMARY:' + e(v[1]), 'DESCRIPTION:' + e(URL_), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(v[1]), 'TRIGGER:-P' + v[2] + 'D', 'END:VALARM', 'END:VEVENT'); });
    o.push('END:VCALENDAR'); return o.join('\r\n') + '\r\n';
  }
  function copy(t, b, back) {
    var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = back; }, 1800); }, old = function () { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); ok(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
  }
  function onSeg(id, f) { $(id).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) f(b.getAttribute('data-v')); }); }
  onSeg('ocU', function (v) { touch(); st.u = v; if (!st.own && PICK[v]) st.m = PICK[v]; if (v !== 'unsure') packs(gstReg() ? 'y' : 'n'); draw(); save(); });
  onSeg('ocG', function (v) { touch(); st.g = v; packs(v); draw(); save(); });
  onSeg('ocS', function (v) { touch(); st.s = v; draw(); save(); });
  onSeg('ocE', function (v) { packs(v); track('ocbc_pack', { gst: v }); });
  $('ocM').addEventListener('change', function () { if (!/^20\d\d-\d\d-\d\d$/.test(this.value)) { this.value = st.m; return; } touch(); st.m = this.value; st.own = 1; draw(); save(); });
  $('ocP').addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (!k) return; touch(); if (e.target.checked) st.t[k] = 1; else delete st.t[k]; track('ocbc_tick', { step: k, on: e.target.checked ? 1 : 0 }); draw(); save(); var f = $('ocP').querySelector('[data-k="' + k + '"]'); if (f) f.focus({ preventScroll: true }); });
  $('ocI').addEventListener('click', function () { track('ocbc_share', { how: 'calendar' }); var a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([ics()], { type: 'text/calendar' })); a.download = 'ocbc-invoicenow-move.ics'; document.body.appendChild(a); a.click(); a.remove(); });
  $('ocC').addEventListener('click', function () { track('ocbc_share', { how: 'copy' }); copy(lines(), this, 'Copy the plan'); });
  $('ocX').addEventListener('click', function () { track('ocbc_share', { how: 'whatsapp' }); window.open('https://wa.me/?text=' + encodeURIComponent(lines(1)), '_blank', 'noopener'); });
  [].forEach.call(document.querySelectorAll('.oc-msg button'), function (b) { b.addEventListener('click', function () { track('ocbc_share', { how: b.getAttribute('data-c') }); copy($(b.getAttribute('data-c')).textContent, b, 'Copy'); }); });
  [].forEach.call(document.querySelectorAll('.oc-t a'), function (a) { a.addEventListener('click', function () { track('ocbc_provider', { name: a.textContent }); }); });
  [].forEach.call(document.querySelectorAll('[data-f]'), function (a) { a.addEventListener('click', function () { track('ocbc_file', { what: a.getAttribute('data-f') }); }); });
  try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && /^(gst|inv|unsure)$/.test(o.u) && /^20\d\d-\d\d-\d\d$/.test(o.m)) { st.u = o.u; st.g = o.g === 'y' ? 'y' : 'n'; st.s = o.s === 's' ? 's' : 'n'; st.m = o.m; st.own = o.own ? 1 : 0; st.t = o.t && typeof o.t === 'object' ? o.t : {}; if (st.u !== 'unsure') packs(gstReg() ? 'y' : 'n'); } } catch (e) {}
  if (!st.own && +at(st.m) < +TODAY) { var d = add(TODAY, 1); while (d.getUTCDay() % 6 === 0 || HOL[iso(d)]) d = add(d, 1); st.m = iso(d); }
  $('ocM').min = iso(TODAY); left(); draw();
  window.__oc = { st: st, plan: plan, verdict: verdict, hint: hint, words: words, lines: lines, ics: ics, draw: draw, events: events, iso: iso };
})();
