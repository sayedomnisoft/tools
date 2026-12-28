/* InvoiceNow provider lists, searchable (28 Dec 2026). The lists are read from the tables on the page, families and exceptions from window.IN (build_irsp.py).
   Link to an answer from other pages: invoicenow-providers.html#find=netsuite
   GA4: irsp_look {type, how}, irsp_share {how}, irsp_list {what}, irsp_msg {how}. What somebody typed is never sent. */
(function () {
  'use strict';
  var I = window.IN; if (!I) return;
  var $ = function (i) { return document.getElementById(i); }, all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ev = function (n, p) { try { if (window.gtag) window.gtag('event', n, p || {}); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var low = function (s) { return String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9+\/]+/g, ' ').trim(); };
  var URL0 = 'https://tools.gantry.work/invoicenow-providers.html', D1 = '14 December 2026', D2 = '23 December 2026', G = I.g;

  /* ---- the lists ---- */
  var P = all('tr[data-p]').map(function (r) { var c = r.cells, b = c[1].querySelector('b'); return { t: 'p', no: +r.dataset.p, nm: c[2].textContent, sol: b.textContent, b: r.dataset.b, k: r.dataset.k || '' }; });
  var R = []; Object.keys(G).forEach(function (g) { all('#r-' + g + ' li').forEach(function (l) { var a = l.firstChild; R.push({ t: 'r', no: +l.dataset.r, nm: (a.textContent || '').trim(), g: g, el: l, sol: G[g][0] + (l.querySelector('small') ? ' ' + l.querySelector('small').textContent : ''), k: '' }); }); }); R.sort(function (a, b) { return a.no - b.no; });
  var A = all('tr[data-a]').map(function (r) { return { t: 'a', no: +r.dataset.a, nm: r.cells[1].querySelector('b').textContent, sol: r.cells[2].textContent === 'Singapore' ? 'Singapore' : 'Abroad', k: '' }; });
  var pBy = function (n) { return P.filter(function (p) { return p.no === n; })[0]; };
  var X = [];
  Object.keys(I.fam).forEach(function (f) { var v = I.fam[f]; X.push({ t: 'f', f: f, b: v[0], ven: v[1], m: v[2], k: { bc: 'microsoft dynamics d365 business central finance supply chain', b1: 'sap business one b1 hana', odoo: 'odoo erp' }[f] }); });
  P.forEach(function (p) { X.push(p); }); I.part.forEach(function (v) { X.push({ t: 'h', b: v[0], k: v[1], txt: v[2], no: v[3] }); }); X.push({ t: 'x', b: I.file[0], k: I.file[1] });
  I.no.forEach(function (v) { X.push({ t: 'n', b: v[0], k: v[1], txt: v[2] }); }); R.forEach(function (r) { X.push(r); });
  A.forEach(function (a) { var n = low(a.nm).split(' ').slice(0, 2).join(' '); if (!P.some(function (p) { return low(p.nm).indexOf(n) === 0; })) X.push(a); });
  X.forEach(function (x) { x.h = ' ' + low([x.b || '', x.sol || '', x.nm || '', x.k || ''].join(' ')) + ' '; x.l = low(x.b || x.nm); });

  function find(q) {
    var s = low(q).replace(/\b(pte|ltd|private|limited)\b/g, ' ').replace(/ +/g, ' ').trim(), w = s.split(' ').filter(Boolean), seen = {}; if (!w.length) return [];
    return X.map(function (x, i) {
      if (!w.every(function (t) { return x.h.indexOf(' ' + t) > -1; })) return null;
      var v = x.l === s ? 100 : x.l.indexOf(s) === 0 ? 80 : x.t !== 'r' && x.h.indexOf(' ' + s) > -1 ? 60 : 40; if (x.t === 'f') v = Math.max(v, 90); if (x.t === 'r' || x.t === 'a') v -= 25; if (x.t === 'p' && I.fam && Object.keys(I.fam).some(function (f) { return I.fam[f][2].indexOf(x.no) > -1; })) v -= 12;
      return [v, i, x];
    }).filter(Boolean).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).map(function (a) { return a[2]; }).filter(function (x) { var k = x.t + (x.nm || x.b) + (x.sol || ''); if (seen[k]) return false; seen[k] = 1; return true; });
  }

  /* ---- the answer ---- */
  var start = '<a href="/invoicenow-deadline.html">Look up the date you must start</a>. Set-up takes 3 months to a year, says IRAS.', free = 'take one of the <a href="#free">13 free packages</a>';
  var plain = function (h) { var d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  var dot = function (s) { return s.replace(/\.$/, '') + '.'; };
  function answer(x) {
    var n = x.t === 'p' ? x.b : '', f, r;
    if (x.t === 'p' && x.no === 57) return ['am', 'Stops soon', 'on 15 March 2027', 'Only until 15 March 2027.', 'OCBC Velocity is entry 57, but OCBC ends the service that day. Your first date comes earlier: switch off GST InvoiceNow by 12 February.', ['Do you send invoices from Velocity? <a href="#ocbc">Two dates, and how to move in time</a>.', 'You need another provider, for example ' + free.replace('take ', '') + '.', 'You can keep your OCBC account. Only the InvoiceNow service stops.'], 'OCBC ends InvoiceNow on Velocity on 15 March 2027. We have to switch off GST InvoiceNow there by 12 February and deregister our Peppol ID by 14 March. We need another provider before that.'];
    if (x.t === 'p') { r = I.res[x.no]; f = I.free[x.no]; var fam = Object.keys(I.fam).filter(function (k) { return I.fam[k][2].indexOf(x.no) > -1; })[0], who = fam ? x.nm : n;
      return ['ok', 'On the list', 'entry ' + x.no, 'Yes. ' + who + ' is on the list.', (fam ? 'Entry ' + x.no + ', with ' + dot(esc(x.sol)) : 'Entry ' + x.no + ', under ' + dot(esc(x.nm))) + (r ? ' ' + r[1] + ' more firms are listed as <a href="#r-' + r[0] + '">resellers of ' + (x.no > 65 && x.no < 68 ? 'Sage' : esc(n)) + '</a>.' : '') + (f ? ' There is a <a href="#free">free package</a> until ' + f + '.' : ''),
        ['Ask for your Peppol ID. ' + (r ? 'The provider or a reseller' : 'The company') + ' registers your UEN for you.', 'Switch on GST InvoiceNow' + (fam ? '' : ' in ' + esc(n)) + ', so that IRAS gets the data too.', start],
        who + ' is on IMDA\'s list of InvoiceNow providers (entry ' + x.no + ', list of ' + D1 + ').' + (f ? ' It has a free package until ' + f + '.' : '') + ' Next: ask for our Peppol ID, switch on GST InvoiceNow and look up our start date.']; }
    if (x.t === 'f') { var t = { bc: 'Microsoft itself is not on the list. ' + x.m.length + ' partner firms are, each with its own Dynamics entry.', b1: 'Six partner firms are listed for SAP Business One. SAP itself has entry 68, but for another product.', odoo: 'Odoo itself is not on the list. Three firms have Odoo in the name of their listed software.' }[x.f];
      return ['am', 'Via a partner', x.m.length + ' firms on the list', 'Yes, but only through a partner.', t, ['Look for the firm that looks after your system. Is it on the list? Ask it for your Peppol ID and to switch on GST InvoiceNow.', 'It is not there? Ask which access point it uses, and get the answer in writing.', start], x.b + ' is on IMDA\'s list only through partner firms (' + x.m.length + ' of them, list of ' + D1 + '). We have to ask our partner firm if it is one of them.']; }
    if (x.t === 'r') { var g = G[x.g], pr = Object.keys(I.res).filter(function (k) { return I.res[k][0] === x.g; })[0];
      return ['ok', 'On the list', 'as a reseller', 'Yes. ' + x.nm + ' sells ' + g[0] + '.', 'Entry ' + x.no + ' on the reseller list. The software on IMDA\'s list is ' + esc(g[0]) + ' itself, entry ' + pr + '.', ['Ask the firm for your Peppol ID and to switch on GST InvoiceNow in your ' + (x.g === 'sage' ? 'Sage' : esc(g[0])) + '.', 'Compare before you pay. <a href="#r-' + x.g + '">' + g[1] + ' firms</a> are listed for the same product.', start], x.nm + ' is on IMDA\'s reseller list for ' + g[0] + ' (entry ' + x.no + ', list of ' + D1 + ').']; }
    if (x.t === 'a') return ['am', 'Access point', 'entry ' + x.no + ' of ' + A.length, x.nm + ' is an access point.', 'An access point carries invoices for other software. This one is not on the list of solution providers.', ['Ask if your invoice software can send to it, and what the set-up costs.', 'Ask if it also passes your invoice data to IRAS.', start], x.nm + ' is an InvoiceNow access point (entry ' + x.no + ', IMDA list of ' + D2 + '), not a solution provider.'];
    if (x.t === 'h') return ['am', 'Ask first', 'not named on the list', 'Not under that name.', esc(x.txt), ['Ask in writing: is our edition covered by an entry on IMDA\'s list?', 'If the answer is no, move to an edition that is, or ' + free + '.', start], x.b + ' is not named on IMDA\'s InvoiceNow list of ' + D1 + '. We have to ask the vendor if our edition is covered.'];
    if (x.t === 'x') return ['no', 'Not enough', 'a PDF is not InvoiceNow', 'No. A file cannot travel through InvoiceNow.', 'InvoiceNow sends data from one system to the other. An invoice from Excel or Word, sent as a PDF, does not count.', ['Not registered for GST? Then you do not have to change anything.', 'Registered? You can ' + free + ' and type your invoices there.', start], 'Excel, Word and PDF invoices do not count for InvoiceNow. If we are registered for GST we need software on IMDA\'s list. 13 packages are free.'];
    if (x.t === 'n' && /^(DBS|UOB)$/.test(x.b)) return ['no', 'Not on the list', 'like most banks', 'No. ' + x.b + ' is not on the list.', esc(x.txt), ['Your bank does not have to be on it. Check the software you write your invoices with.', 'You have none? You can ' + free + '.', start], x.b + ' is not on IMDA\'s InvoiceNow list of ' + D1 + '. We have to check our invoice software instead.'];
    if (x.t === 'n') return ['no', 'Not on the list', 'we checked all 456 entries', 'No. ' + x.b + ' is not on the list.', (x.txt ? esc(x.txt) + ' ' : '') + 'You can keep it, but it needs a second system that sends the invoices.', ['Ask ' + esc(x.b) + ' in writing which <a href="#ap">access point</a> it works with in Singapore.', 'No clear answer? You can ' + free + ' and send from there.', start], x.b + ' is not on IMDA\'s InvoiceNow list of ' + D1 + '. To send InvoiceNow invoices we need an access point or a second system.'];
    return ['un', 'No match', 'try the company name', 'Nothing under this name.', 'The lists go by company, and many programs have another name than the firm behind them.', ['Look for the company name on the login page or on your last bill, and try that.', 'Still nothing? Ask the firm: which access point do you work with in Singapore?', 'No answer? You can ' + free + '.'], 'We did not find our software on IMDA\'s InvoiceNow list of ' + D1 + '. We have to ask the vendor which access point it uses.'];
  }

  /* ---- the sheet ---- */
  var row = function (r, c) { return '<div class="in-rw' + (c || '') + '"><i>' + (r.no ? r.no + '.' : '') + '</i><span>' + esc(r.nm) + '</span><b>' + esc(r.sol) + '</b></div>'; };
  function near(L, i, hit) { var a = Math.max(0, Math.min(i - 2, L.length - 5)); return L.slice(a, a + 5).map(function (r) { return row(r, r === L[i] && hit ? ' hit' : ''); }).join(''); }
  function sheet(x) {
    var T = 'InvoiceNow-Ready Solution Provider (IRSP)', L = P, d = D1, h;
    if (x.t === 'p') h = near(P, P.indexOf(x), 1);
    else if (x.t === 'h') h = near(P, P.indexOf(pBy(x.no)), 1);
    else if (x.t === 'r') { T += ' Reseller'; h = near(R, R.indexOf(x), 1); } else if (x.t === 'a') { T = 'Access Point Provider (AP)'; d = D2; h = near(A, A.indexOf(x), 1); }
    else if (x.t === 'f') { var m = x.m.map(pBy), k = m.length > 6 ? 5 : m.length; h = m.slice(0, k).map(function (r) { return row(r, ' hit many'); }).join('') + (m.length > k ? '<div class="in-rw more">and ' + (m.length - k) + ' more</div>' : ''); }
    else { var nm = x.t === 'x' ? 'Excel' : x.b || x.q, z = low(nm), i = 0; while (i < P.length && low(P[i].nm) < z) i++; var a = Math.max(0, Math.min(i - 2, P.length - 4)); L = P.slice(a, a + 4); h = L.map(function (r, j) { return (a + j === i ? gap(nm) : '') + row(r); }).join('') + (i >= a + L.length ? gap(nm) : ''); }
    return [T, d, h];
  }
  var gap = function (n) { return '<div class="in-rw gap"><i></i><span>No entry for</span><b>' + esc(n.length > 34 ? n.slice(0, 33) + '\u2026' : n) + '</b></div>'; };

  var cur = null, share = '';
  function show(x, how) {
    var a = answer(x), s = sheet(x), p = $('inP'), st = $('inS'); cur = x;
    p.innerHTML = '<div class="in-ph"><b>' + s[0] + '</b><span>Updated as of ' + s[1] + '</span></div><div class="in-pv"><div class="in-pl' + (how ? ' go' : '') + '">' + s[2] + '</div></div>';
    st.className = 'in-st ' + a[0]; st.innerHTML = '<b>' + a[1] + '</b><span>' + a[2] + '</span>'; if (how) { void st.offsetWidth; st.className += ' go'; }
    $('inV').innerHTML = '<h3>' + esc(a[3]) + '</h3><p>' + a[4] + '</p><ol>' + a[5].map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>';
    share = 'InvoiceNow check: ' + a[6] + '\n\nLook up any software: ';
    all('.in-d li.me').forEach(function (l) { l.classList.remove('me'); }); if (x.el) x.el.classList.add('me');
    if (how) ev('irsp_look', { type: { p: 'listed', f: 'partner', r: 'reseller', a: 'access_point', n: 'not_listed', h: 'ask', x: 'file' }[x.t] || 'unknown', how: how, item: x.t === 'u' || x.t === 'r' ? '' : (x.b || x.nm) });
  }

  /* ---- search box ---- */
  var q = $('inQ'), dd = $('inD'), hits = [], sel = 0, lab = function (x) { return x.t === 'p' ? 'entry ' + x.no + (x.b === x.nm ? '' : ', ' + x.nm) : x.t === 'f' ? x.m.length + ' partner firms' : x.t === 'r' ? 'reseller of ' + G[x.g][0] : x.t === 'a' ? 'access point, entry ' + x.no : x.t === 'u' ? '' : 'not on the list'; };
  function press(b) { all('.in-ch button').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); }); }
  function close() { dd.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
  function paint() {
    dd.innerHTML = hits.map(function (x, i) { return '<div class="in-o1" role="option" id="inO' + i + '" data-i="' + i + '" aria-selected="' + (i === sel) + '"><b style="font-weight:inherit">' + (x.t === 'u' ? 'Nothing under \u201c' + esc(x.q) + '\u201d' : esc(x.b || x.nm)) + '</b><span>' + esc(x.t === 'u' ? 'see what to do' : lab(x)) + '</span></div>'; }).join('');
    dd.hidden = !hits.length; q.setAttribute('aria-expanded', String(!!hits.length)); if (hits.length) q.setAttribute('aria-activedescendant', 'inO' + sel);
  }
  function look() { var t = q.value.trim(); if (t.length < 2) { hits = []; close(); return; } hits = find(t).slice(0, 7); if (!hits.length) hits = [{ t: 'u', q: t }]; sel = 0; paint(); }
  function pick(i, how) { var x = hits[i]; if (!x) return; if (x.t !== 'u') q.value = x.b || x.nm; press(null); show(x, how || 'typed'); close(); if (window.innerWidth < 941) { q.blur(); var y = $('inP').getBoundingClientRect(); if (y.top > window.innerHeight * .55 || y.top < 0) $('inP').scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  q.addEventListener('input', look); q.addEventListener('focus', function () { if (q.value && cur && q.value === (cur.b || cur.nm)) q.select(); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); if (dd.hidden) look(); pick(sel); } else if (e.key === 'Escape') close();
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; paint(); }
  });
  dd.addEventListener('mousedown', function (e) { e.preventDefault(); }); dd.addEventListener('click', function (e) { var o = e.target.closest('.in-o1'); if (o) pick(+o.dataset.i); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.in-s')) close(); });
  var by = function (t, n) { return X.filter(function (x) { return x.t === t && (x.b === n || x.no === n || x.f === n); })[0]; };
  var C = { 'Xero': ['p', 85], 'QuickBooks': ['p', 39], 'ABSS or MYOB': ['p', 9], 'AutoCount': ['p', 11], 'SAP Business One': ['f', 'b1'], 'Microsoft Dynamics': ['f', 'bc'], 'Odoo': ['f', 'odoo'], 'NetSuite': ['n', 'NetSuite'], 'Zoho Books': ['n', 'Zoho Books'], 'OCBC': ['p', 57], 'Excel': ['x', I.file[0]] };
  all('.in-ch button').forEach(function (b) { b.addEventListener('click', function () { var c = C[b.dataset.q]; q.value = ''; close(); press(b); show(by(c[0], c[1]), 'chip'); }); });

  /* ---- copy and share ---- */
  function copy(b, t) {
    var old = b.dataset.t || (b.dataset.t = b.textContent), ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = old; }, 1800); };
    var fall = function () { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) {} a.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fall); else fall();
  }
  var wa = function (t) { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }, ut = function (s) { return URL0 + '?utm_source=' + s + '&utm_medium=share&utm_campaign=irsp'; };
  $('inW').addEventListener('click', function () { ev('irsp_share', { how: 'whatsapp' }); wa(share + ut('whatsapp')); }); $('inC').addEventListener('click', function () { ev('irsp_share', { how: 'copy' }); copy(this, share + ut('copy')); });
  $('inMw').addEventListener('click', function () { ev('irsp_msg', { how: 'whatsapp' }); wa($('inM').value); }); $('inMc').addEventListener('click', function () { ev('irsp_msg', { how: 'copy' }); copy(this, $('inM').value); });
  all('[data-f]').forEach(function (a) { a.addEventListener('click', function () { ev('irsp_list', { what: a.dataset.f }); }); });

  /* ---- long tables start short ---- */
  all('table[data-more]').forEach(function (t) {
    var n = +t.dataset.more, r = all('tbody tr', t), b = document.createElement('button'), p = document.createElement('p'); r.slice(n).forEach(function (x) { x.classList.add('x'); }); t.classList.add('cut');
    b.type = 'button'; b.className = 'in-b'; b.textContent = 'Show all ' + r.length + ' entries'; p.className = 'in-more'; p.appendChild(b); t.after(p); b.addEventListener('click', function () { t.classList.remove('cut'); p.remove(); ev('irsp_list', { what: r.length === P.length ? 'all_irsp' : 'all_ap' }); });
  });

  /* ---- squares ---- */
  var O = ['sage', 'financio', 'jaz', 'autocount', 'sql'], tip = $('inTip'), old = tip.textContent;
  all('.in-bk').forEach(function (k, i) {
    var L = i < 3 ? R.filter(function (r) { return r.g === ['abss', 'xero', 'qbo'][i]; }) : [].concat.apply([], O.map(function (g) { return R.filter(function (r) { return r.g === g; }); })), u = all('u', k);
    k.addEventListener('mouseover', function (e) { var j = u.indexOf(e.target); if (j > -1 && L[j]) tip.textContent = L[j].nm + ', ' + L[j].sol; }); k.addEventListener('mouseleave', function () { tip.textContent = old; });
  });
  if (window.matchMedia && matchMedia('(hover: none)').matches) { old = 'Tap a product to see its firms.'; tip.textContent = old; }
  function open(h) { var d = /^#r-/.test(h) && document.querySelector(h); if (d && d.tagName === 'DETAILS') { d.open = true; return d; } }
  document.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#r-"]'); if (a && open(a.getAttribute('href'))) ev('irsp_list', { what: a.getAttribute('href').slice(3) }); });
  function hash() { var h = location.hash; if (open(h)) document.querySelector(h).scrollIntoView(); var m = /^#find=(.+)/.exec(h); if (m) { var t = ''; try { t = decodeURIComponent(m[1]); } catch (e) {} hits = find(t); if (hits.length) { q.value = hits[0].b || hits[0].nm; press(null); show(hits[0], 'link'); } else if (low(t).length > 1) { q.value = t; press(null); show({ t: 'u', q: t }, 'link'); } } }
  show(by('p', 85)); hash(); window.addEventListener('hashchange', hash);
  window.__in = { find: find, answer: answer, sheet: sheet, show: show, X: X, P: P, R: R, A: A, plain: plain, share: function () { return share; } };
})();
