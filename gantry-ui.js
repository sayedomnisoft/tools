/* tools.gantry.work shared UI (added 2026-10-28, light look and booking places 2026-11-17).
   1. Header: "The Gantry" wordmark (home) and a small outlined "Book 20 min" button.
   2. Trust line under the page title: who built this and when the figures were last checked.
   3. Next-step ladder under every result: "Book the free 20 minutes" is the primary button; under it, (a) email me this result +
      the 1-page fix plan (Tally, optional, never a gate) and (b) a 2-minute video on this number. Calculators on calc.js call
      GantryLadder.render(); hand-built tools get it attached automatically when their result box appears.
   4. Tidy page order: the tool column, then a booking card, related tools, the short answer, the long guide folded into a
      <details>, the byline and a quiet footer. Booking-only CTA blocks (.auto with nothing but review links) step aside for the card.
   GA4: review_cta_click {cta: tool_header | tool_card | tool_ladder, tool_name, page: 'tool'} on every booking click.
   Nothing typed into a tool is sent. The email form carries only the address, the company (optional) and the headline result.
   Skipped on review*, privacy and go/ pages; the home page (tools-home) carries its header and card in the HTML (build_hub.py). */
(function () {
  'use strict';
  var cfg = window.GANTRY_CFG || {};
  var FORM = cfg.captureForm || 'X55QDY';
  var path = location.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '').replace(/(^|\/)index$/, '') || 'tools-home';
  var SKIP = /^(review|privacy|go(\/|$))/.test(path);
  var FRAMED = false; try { FRAMED = window.top !== window.self; } catch (e) { FRAMED = true; }
  /* 4 Dec 2026: embed view (?embed=1). The tool alone, a small credit, noindex (canonical already points to the main page) */
  var EMBED = /[?&]embed=1(&|$)/.test(location.search);
  if (EMBED) FRAMED = true;
  var EMBED_TOOLS = /^(invoice-due-date-calculator|gst-calculator|dso-calculator|whatsapp-api-cost-calculator|overtime-calculator-singapore|annual-leave-calculator-singapore|notice-period-calculator-singapore|progress-claim-calculator|price-increase-calculator|markup-calculator)$/;
  var $ = function (id) { return document.getElementById(id); };
  var ev = function (n, p) { try { window.gtag('event', n, Object.assign({ tool_name: path }, p || {})); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function niceDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? parseInt(m[3], 10) + ' ' + M[parseInt(m[2], 10) - 1] + ' ' + m[1] : iso; }
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 6h18v12H3zM3 7l9 7 9-7"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>';
  function bookUrl(campaign, extra) {
    return '/review-call.html?utm_source=tools&utm_medium=' + encodeURIComponent(path) + '&utm_campaign=' + campaign + (extra || '');
  }
  function track(a, cta) { a.addEventListener('click', function () { ev('review_cta_click', { cta: cta, page: 'tool' }); }); }

  /* ---- 1. Header ---- */
  function header() {
    if (SKIP || FRAMED || $('gt-top') || !document.body) return;
    var h = document.createElement('header'); h.id = 'gt-top'; h.className = 'gt-top noprint';
    h.innerHTML = '<a class="gt-mark" href="/index.html" aria-label="The Gantry, all free tools">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" d="M3 21V4h18v17M3 9h18M8 9v5M16 9v5"/></svg>The Gantry</a>' +
      '<a class="gt-hbtn" href="' + bookUrl('tool_header') + '">Book 20 min</a>';
    document.body.insertBefore(h, document.body.firstChild);
    track(h.querySelector('.gt-hbtn'), 'tool_header');
    /* the old "THE GANTRY · TOOLS" line at the top of the column is now the header */
    var b = document.querySelector('.brand');
    if (b && /gantry/i.test(b.textContent) && b === firstContent(b.parentNode)) b.classList.add('gt-home');
    document.documentElement.classList.add('gt-ui');
  }
  function firstContent(p) { var c = p && p.firstElementChild; while (c && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(c.tagName)) c = c.nextElementSibling; return c; }

  /* ---- 2. Trust line ---- */
  function trust() {
    if (SKIP || $('gantry-trust')) return;
    var h1 = document.querySelector('h1'); if (!h1) return;
    var meta = document.querySelector('meta[name="gantry-checked"]');
    var checked = niceDate((meta && meta.content) || cfg.checked || '');
    var d = document.createElement('div'); d.id = 'gantry-trust'; d.className = 'trust';
    d.innerHTML = '<img src="/sayed-320.jpg" alt="" width="28" height="28" loading="lazy">' +
      '<div class="trust-t"><b>Built by <a href="/about-sayed.html" style="color:inherit">Sayed Rashid</a></b>, ex-auditor, 38 systems live.' +
      (checked ? ' <span class="tr-chk">Figures checked ' + esc(checked) + '.</span>' : '') + '</div>';
    var after = h1.nextElementSibling && h1.nextElementSibling.classList.contains('sub') ? h1.nextElementSibling : h1;
    after.parentNode.insertBefore(d, after.nextSibling);
  }

  /* ---- 2b. "Connect with Sayed" card and Health Check link (22 Dec 2026) ----
     The second option after the booking step under a result, and on the review pages before booking.
     LinkedIn clicks are counted in /track.js (linkedin_click). */
  var liStyled = false;
  function liStyle() {
    if (liStyled) return; liStyled = true;
    var st = document.createElement('style');
    st.textContent = '.gt-li{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:14px;border:1px solid #dfe2ea;border-radius:12px;background:#fff;color:#141b3d;text-align:left;box-sizing:border-box}' +
      '.gt-li img{flex:none;width:52px;height:52px;border-radius:50%;object-fit:cover;margin:0}' +
      '.gt-li p{flex:1 1 150px;margin:0;padding:0;max-width:none;font:400 14.5px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;color:#141b3d}' +
      '.gt-li a.gt-li-btn,.gt-li a.gt-li-btn:visited{flex:1 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px 16px;box-sizing:border-box;border:1.5px solid #0a66c2;border-radius:10px;background:#fff;color:#0a66c2;font:700 15px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;text-decoration:none}' +
      '.gt-li a.gt-li-btn:hover{background:#eef5fc;color:#084e96}.gt-li a.gt-li-btn svg{width:18px;height:18px;flex:none;fill:currentColor}' +
      '@media(min-width:560px){.gt-li a.gt-li-btn{flex:0 0 auto}}' +
      '.gt-li-after{margin:14px 0 4px}.gt-li-after ~ .gt-li-after{display:none}' +
      '.gt-li-wrap{margin-top:24px;margin-bottom:32px}.gt-li-wrap .gt-li{max-width:760px;margin:0 auto}' +
      'a.gt-hc,a.gt-hc:visited{display:block;margin:12px 0 0;padding:6px 0;font-size:14.5px;line-height:1.45;font-weight:600;color:#1f3fbf;text-decoration:underline;text-underline-offset:3px}' +
      'a.gt-ap,a.gt-ap:visited{display:block;margin:14px 0 0;padding:12px 14px;border:1px solid #e3d36b;border-radius:12px;background:#fbf1b0;color:#141b3d;font:400 15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;text-align:left;text-decoration:none}' +
      'a.gt-ap em{display:block;margin-top:4px;font-style:normal;font-weight:700;color:#1f3fbf}a.gt-ap:hover em{text-decoration:underline}' +
      'body:has(#bookedPanel:not([hidden])) .gt-li-wrap{display:none}@media print{.gt-li,a.gt-hc,a.gt-ap{display:none!important}}';
    document.head.appendChild(st);
  }
  var IN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>';
  function liCard(what) {
    liStyle();
    return '<div class="gt-li noprint"><img src="/sayed-160.jpg" alt="Sayed Rashid" width="52" height="52" loading="lazy">' +
      '<p>I\'m Sayed. I set up these systems for Singapore businesses. Connect on LinkedIn and send me your ' + what + ' if you want a second pair of eyes.</p>' +
      '<a class="gt-li-btn" href="https://www.linkedin.com/in/sayedomni/" target="_blank" rel="noopener">' + IN + 'Connect on LinkedIn</a></div>';
  }
  function hcLink() {
    if (path === 'health-check') return '';
    return '<a class="gt-hc" data-k="health" href="/health-check/?utm_source=tools&amp;utm_medium=' + encodeURIComponent(path) + '&amp;utm_campaign=tool_ladder">Which process is leaking the most? Take the 60-second Health Check</a>';
  }
  /* The tools whose next step is the paid Autopilot Pack (S$17): its card stands above the booking card there (section 7). */
  var AP_TOOLS = {
    'invoice-chaser': 'cash', 'ar-aging-report': 'cash', 'dso-calculator': 'cash', 'invoice-due-date-calculator': 'cash', 'statement-of-account-generator': 'cash', 'invoice-generator': 'cash',
    'invoice-tracker-template': 'cash', 'free-invoice-template': 'cash', 'gst-registration-calculator-singapore': 'cash', 'cpf-contribution-rates-2027': 'pay', 'cpf-calculator-excel': 'pay', 'payslip-generator-singapore': 'pay', 'overtime-calculator-singapore': 'pay', 'timesheet-calculator': 'pay', 'annual-leave-calculator-singapore': 'leave', 'sick-leave-calculator-singapore': 'leave',
    'inventory-tracker-template': 'stock', 'restaurant-profit-margin-singapore': 'stock', 'reorder-point-calculator': 'stock', 'stock-take-variance-calculator': 'stock', 'purchase-order-generator': 'stock'
  };
  function nextLink() { return kitTheme() && AP_TOOLS[path] ? '' : hcLink(); }   /* 24 Dec 2026: the kit now has its own card right under the tool (section 7) */
  /* the review pages: one card near the booking step, visible before anything is booked */
  var REVIEW_SPOT = { 'review': ['section[aria-labelledby="callH"]', 1], 'review-call': ['section.book-wrap', 1], 'review-video': ['section.zone-sec', 1], 'review-tools': ['section.tools-sec', 0] };
  function reviewCard() {
    var spot = REVIEW_SPOT[path]; if (!spot || FRAMED || document.querySelector('.gt-li-wrap')) return;
    var at = document.querySelector(spot[0]); if (!at) return;
    var d = document.createElement('div'); d.className = 'wrap gt-li-wrap'; d.innerHTML = liCard('question');
    at.parentNode.insertBefore(d, spot[1] ? at.nextSibling : at);
  }

  /* ---- 3. Ladder ---- */
  var FIX = {
    'cost-of-manual-work': function () { return 'The first fix most 10 to 30 person firms make is one shared record for orders, so the same line is never typed twice.'; },
    'month-end-close': function () { return 'The first fix is usually recording stock and invoices as they happen, so finance stops rebuilding the month from files.'; },
    'erp-readiness': function () { return 'Your next step depends on the weakest area: data first, then process, then the system.'; },
    'health-check': function () { return 'The one leak above is where the first fix goes. Everything else can wait a quarter.'; },
    'progress-claim-calculator': function () { return 'Most claim delays are admin, not disputes: make "stage reached on site" and "claim ready" the same event.'; },
    'job-costing-calculator': function () { return 'A gap in week six is a warning you can act on; the same gap at handover is a write-off.'; },
    'slow-moving-stock-calculator': function () { return 'Clear the dead band first: the cash comes back once, and the provision stops growing.'; },
    'stock-take-variance-calculator': function () { return 'Variance clusters on a few SKUs. Fix how those are received and picked before counting more often.'; },
    'landed-cost-calculator': function () { return 'If your selling price was set from the supplier price alone, your margin is thinner than your reports say.'; },
    'dso-calculator': function () { return 'Reminders on day 7 and a statement each month usually bring DSO back to your terms within two cycles.'; },
    'edge-grant-calculator': function () { return 'Apply before you sign anything; a signed quote or deposit makes the cost ineligible.'; }
  };
  /* ---- 3a. Family kits (2 Dec 2026) ----
     Every tool family has one giveaway (kit content and the form live in /kitclaim.js). Under a result the kit takes the place of
     the old "email me this result + the 1-page fix plan" button. Everyday calculators lead with the kit; the diagnostic tools,
     where a call is the natural next step, keep "Book the free 20 minutes" first and offer the kit under it. Nothing is ever locked.
     A page that already carries its own kit box (partner and ICP pages) keeps it; the ladder then points to that box.
     GA4: kit_offer_shown {kit, family, intent}; kitclaim.js adds kit_view, kit_claim_click, kit_lead, kit_download with family. */
  var FAMILY_KIT = {
    'health-check': 'erp-select:start', 'singapore-sme-systems-checklist': 'erp-select:start', 'erp-readiness': 'erp-select:start', 'erp-roi': 'erp-select:start',
    'inventory-software-cost-calculator': 'erp-select:start', 'edge-grant-calculator': 'erp-select:grants',
    'singapore-employer-changes-2027': 'payroll:hr',
    'cpf-contribution-rates-2027': 'payroll:hr', 'cpf-calculator-excel': 'payroll:hr',
    'invoice-tracker-template': 'paid:cash', 'free-invoice-template': 'paid:cash', 'invoice-chaser': 'paid:cash', 'ar-aging-report': 'paid:cash', 'dso-calculator': 'paid:cash', 'invoice-due-date-calculator': 'paid:cash',
    'statement-of-account-generator': 'paid:cash', 'invoice-generator': 'paid:cash', 'receipt-generator': 'paid:cash',
    'month-end-close': 'close5:cash', 'singapore-business-deadlines-2027': 'dates:cash', 'gst-registration-calculator-singapore': 'dates:cash',
    'inventory-tracker-template': 'count:stock', 'stock-take-variance-calculator': 'count:stock', 'reorder-point-calculator': 'count:stock', 'slow-moving-stock-calculator': 'count:stock',
    'landed-cost-calculator': 'margin:stock',
    'job-costing-calculator': 'claim:jobs', 'progress-claim-calculator': 'claim:jobs', 'quotation-generator': 'claim:jobs',
    'discount-calculator': 'margin:margin', 'profit-margin-calculator': 'margin:margin', 'markup-calculator': 'margin:margin', 'gross-profit-calculator': 'margin:margin',
    'break-even-calculator': 'margin:margin', 'price-increase-calculator': 'margin:margin', 'gst-calculator': 'margin:margin', 'restaurant-margin-checklist': 'margin:margin', 'restaurant-profit-margin-singapore': 'margin:margin',
    'purchase-order-generator': 'match:docs', 'delivery-order-generator': 'match:docs', 'goods-received-note-generator': 'match:docs', 'three-way-match-guide': 'match:docs',
    'payslip-generator-singapore': 'payroll:hr', 'annual-leave-calculator-singapore': 'payroll:hr', 'sick-leave-calculator-singapore': 'payroll:hr',
    'overtime-calculator-singapore': 'payroll:hr', 'notice-period-calculator-singapore': 'payroll:hr', 'timesheet-calculator': 'payroll:hr',
    'singapore-public-holidays-2027': 'payroll:hr',
    'invoicenow-deadline': 'inow:grants', 'invoicenow-explained': 'inow:grants', 'invoicenow-software': 'inow:grants', 'invoicenow-free': 'inow:grants',
    'invoicenow-grants': 'inow:grants', 'invoicenow-providers': 'inow:grants', 'ocbc-invoicenow-ending': 'inow:grants',
    'erp-fit-gap-template': 'erp-select:start', 'n8n-vs-make-vs-zapier-cost-calculator': 'make:automation'
  };
  var HIGH_INTENT = /^(health-check|singapore-sme-systems-checklist|erp-readiness|erp-roi|inventory-software-cost-calculator|edge-grant-calculator|month-end-close|invoicenow-software)$/;
  function familyKit() { var v = FAMILY_KIT[path]; if (!v) return null; var p = v.split(':'); return { key: p[0], family: p[1], high: HIGH_INTENT.test(path) }; }
  function pageKit() { var all = document.querySelectorAll('.kc[data-kit]'); for (var i = 0; i < all.length; i++) if (!all[i].classList.contains('kc-family')) return all[i]; return null; }
  var kitAssets = false;
  function ensureKits() {
    if (window.GantryKits) { window.GantryKits.scan(); return; }
    if (kitAssets) return; kitAssets = true;
    if (!document.querySelector('link[href*="kitclaim.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/kitclaim.css'; document.head.appendChild(l); }
    var add = function (src) { var s = document.createElement('script'); s.src = src; s.async = false; document.head.appendChild(s); };
    if (!window.GantryGate && !document.querySelector('script[src*="vsl-main.js"]')) add('/vsl-main.js');
    if (!document.querySelector('script[src*="kitclaim.js"]')) add('/kitclaim.js');
  }
  function kitBox(k) {
    var d = document.createElement('div'); d.className = 'kc kc-family';
    d.setAttribute('data-kit', k.key); d.setAttribute('data-family', k.family);
    return d;
  }
  var offerSent = false;
  function offerShown(k, where) { if (offerSent) return; offerSent = true; ev('kit_offer_shown', { kit: k.key, family: k.family, intent: k.high ? 'high' : 'low', place: where }); }

  function tallySrc(result) {
    return 'https://tally.so/embed/' + FORM + '?alignLeft=1&hideTitle=1&dynamicHeight=1&tool=' + encodeURIComponent(path) + '&result=' + encodeURIComponent(String(result || '').slice(0, 140)) + '&page=' + encodeURIComponent(location.href.split('?')[0]);
  }
  var tallyLoading = false;
  function loadTally(frame) {
    if (window.Tally) { try { window.Tally.loadEmbeds(); } catch (e) {} return; }
    if (tallyLoading) return; tallyLoading = true;
    var s = document.createElement('script'); s.src = 'https://tally.so/widgets/embed.js'; s.async = true;
    s.onload = function () { try { window.Tally.loadEmbeds(); } catch (e) {} };
    s.onerror = function () { frame.src = frame.getAttribute('data-tally-src'); };
    document.head.appendChild(s);
  }
  function render(host, o) {
    if (!host) return;
    o = o || {};
    var result = o.result || '';
    var fix = o.fix || (FIX[path] ? FIX[path](result) : 'Tell me which number surprised you and I will show you the first fix.');
    var rq = '&tool=' + encodeURIComponent(path) + (result ? '&result=' + encodeURIComponent(result.slice(0, 120)) : '');
    var vurl = '/review.html?offer=video&utm_source=tools&utm_medium=' + encodeURIComponent(path) + rq;
    var curl = bookUrl('tool_ladder', rq);
    var first = !host.firstChild;
    host.className = 'ladder';
    var fk = familyKit(), own = pageKit();
    if (fk || own) { renderKit(host, { fix: fix, result: result, vurl: vurl, curl: curl, first: first, fk: fk, own: own }); return; }
    host.innerHTML = '<p class="ladder-fix">' + esc(fix) + '</p>' +
      '<div class="ladder-steps">' +
      '<a class="ls ls-call" data-k="call" href="' + curl + '">Book the free 20 minutes ' + ARROW + '</a>' +
      liCard('result') +
      '<div class="ls-alt"><button type="button" class="ls ls-email" data-k="email">' + MAIL + '<span>Email me this result + the 1-page fix plan</span></button>' +
      '<a class="ls" data-k="video" href="' + vurl + '">' + PLAY + '<span>Get a 2-minute video on this number</span></a></div></div>' + nextLink() +
      '<div class="ladder-form" hidden><iframe data-tally-src="' + tallySrc(result) + '" loading="lazy" title="Email me this result" style="width:100%;border:0;min-height:300px;background:#fff;border-radius:12px"></iframe>' +
      '<p class="ladder-thanks" hidden><b>Sent.</b> Your result and the one-page fix plan are on their way. If you would rather talk it through, the booking button above still works.</p></div>' +
      '<p class="ladder-note">' + 'All free. ' + 'Nothing you typed is sent; the email form carries only your address, your company and the headline result.</p>';
    var form = host.querySelector('.ladder-form'), frame = host.querySelector('iframe');
    host.querySelector('.ls-email').addEventListener('click', function () {
      var open = form.hidden; form.hidden = !open;
      if (open) { loadTally(frame); ev('result_email_open', { result_band: result.slice(0, 60) }); setTimeout(function () { try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }, 150); }
    });
    host.querySelectorAll('a.ls, a.gt-hc, a.gt-ap').forEach(function (a) { a.addEventListener('click', function () { ev('ladder_click', { step: a.getAttribute('data-k'), result_band: result.slice(0, 60) }); }); });
    track(host.querySelector('.ls-call'), 'tool_ladder');
    if (first) ev('ladder_shown', { result_band: result.slice(0, 60) });
    host._gantryResult = result;
  }
  /* the ladder when the tool has a family kit, or the page its own kit box */
  function renderKit(host, o) {
    var fk = o.fk, own = o.own, high = !fk || fk.high, result = o.result;
    /* a recalculation redraws the ladder: the same kit box is moved back in, so a half-filled form is never lost */
    var keep = host.querySelector('.kc-family') || (fk ? document.querySelector('.kc-family[data-kit="' + fk.key + '"]') : null);
    var call = '<a class="ls' + (high ? ' ls-call' : '') + '" data-k="call" href="' + o.curl + '">' + (high ? 'Book the free 20 minutes ' + ARROW : ARROW + '<span>Or book the free 20 minutes</span>') + '</a>';
    var video = '<a class="ls" data-k="video" href="' + o.vurl + '">' + PLAY + '<span>Get a 2-minute video on this number</span></a>';
    var toOwn = own ? '<a class="ls" data-k="kit" href="#' + (own.id || (own.id = 'gt-own-kit')) + '">' + MAIL + '<span>Get the free kit for this</span></a>' : '';
    var slot = fk && !own ? '<div class="kc-slot"></div>' : '';
    host.innerHTML = '<p class="ladder-fix">' + esc(o.fix) + '</p>' +
      (high ? '<div class="ladder-steps">' + call + liCard('result') + '<div class="ls-alt">' + (toOwn || video) + (toOwn ? video : '') + '</div></div>' + nextLink() + (slot ? '<p class="ladder-or">Or start with the free kit</p>' + slot : '')
            : slot + '<div class="ladder-steps ladder-after-kit"><div class="ls-alt">' + call + video + '</div>' + liCard('result') + toOwn + '</div>' + nextLink()) +
      '<p class="ladder-note">' + 'All free. ' + 'Nothing you typed is sent. The kit form carries only your name, work email, company and the headline result.</p>';
    if (slot) {
      var s = host.querySelector('.kc-slot'), box = keep || kitBox(fk);
      box.setAttribute('data-result', String(result || '').slice(0, 120));
      s.parentNode.replaceChild(box, s);
      ensureKits();
      offerShown(fk, 'ladder');
    }
    host.querySelectorAll('a.ls, a.gt-hc, a.gt-ap').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var k = a.getAttribute('data-k');
        ev('ladder_click', { step: k, result_band: String(result).slice(0, 60) });
        if (k === 'kit' && own) { e.preventDefault(); try { own.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (x) {} }
      });
    });
    var c = host.querySelector('a[data-k="call"]'); if (c) track(c, 'tool_ladder');
    if (o.first) ev('ladder_shown', { result_band: String(result).slice(0, 60) });
    host._gantryResult = result;
  }
  window.addEventListener('message', function (e) {
    var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
    if (!d || d.event !== 'Tally.FormSubmitted') return;
    var hosts = document.querySelectorAll('.ladder'); if (!hosts.length) return;
    hosts.forEach(function (h) { var t = h.querySelector('.ladder-thanks'), f = h.querySelector('iframe'); if (t) { t.hidden = false; } if (f) f.style.display = 'none'; });
    var r = hosts[0]._gantryResult || '';
    ev('result_email_capture', { result_band: r.slice(0, 60) });
    try { window.gantryLead && window.gantryLead('email_capture'); } catch (x) {}
    try { localStorage.setItem('nl_subscribed', '1'); } catch (x) {}
  });

  /* ---- 3b. Auto-attach on hand-built tools ---- */
  function headline() {
    try { var r = JSON.parse(sessionStorage.getItem('gantry_result') || 'null'); if (r && r.tool === path) return r.label; } catch (e) {}
    var v = $('verdict'); return v ? v.textContent.trim().slice(0, 120) : '';
  }
  function autoAttach() {
    if ($('ladder')) return; // calc.js pages render their own
    var box = $('result') || $('results'); if (!box) return;
    var host = document.createElement('div'); host.id = 'ladder';
    var cta = box.querySelector('a.cta'); if (cta) box.insertBefore(host, cta); else box.appendChild(host);
    /* the result box's own "book a review" button repeats the ladder's first step: the ladder carries it now */
    if (cta && /review(-call)?\.html/.test(cta.getAttribute('href') || '') && !/offer=/.test(cta.getAttribute('href') || '')) cta.classList.add('gt-dup-cta');
    var show = function () { if (box.classList.contains('hidden') || box.hidden) return; render(host, { result: headline() }); };
    new MutationObserver(function () { show(); }).observe(box, { attributes: true, attributeFilter: ['class', 'hidden'] });
    show();
  }
  function pending() {
    var h = $('ladder'), last = window.__gantryLast;
    if (h && !h.firstChild && last && last.result) { if (window.gantryResult) window.gantryResult(last.result); render(h, { result: last.result }); }
  }

  /* ---- 4. Booking card and page order ---- */
  function bookCard() {
    var d = document.createElement('section'); d.id = 'gt-book'; d.className = 'gt-book noprint'; d.setAttribute('aria-labelledby', 'gtBookH');
    d.innerHTML = '<h2 id="gtBookH">Want a second pair of eyes on this?</h2>' +
      '<p class="gt-b-l">' + (path === 'discount-calculator' || path === 'price-increase-calculator' || path === 'price-increase-letter' ? 'Bring your price list to a free 20-minute call. We look at what each product leaves you, and which price can go up.' : path === 'restaurant-profit-margin-singapore' ? 'Bring last month\'s figures to a free 20-minute call. We look at which line takes too much, and what to change first.' : path === 'inventory-tracker-template' ? 'Bring your stock list to a free 20-minute call. We look at what runs out, what stands still, and at which numbers to order again.' : path === 'invoice-tracker-template' ? 'Bring your list of late invoices to a free 20-minute call. We look at who pays late, why, and what to change.' : path === 'cpf-contribution-rates-2027' || path === 'cpf-calculator-excel' ? 'Bring one payslip to a free 20-minute call. We check the 2027 figures together and look at how your payroll runs.' : path === 'singapore-employer-changes-2027' ? 'Bring your list to a free 20-minute call. We go through what each change means for your payroll.' : path === 'singapore-corporate-cheques-end-2026' ? 'Bring your list of cheques to a free 20-minute call. We go through how you pay and get paid without them.' : path === 'gst-registration-calculator-singapore' ? 'Bring your two numbers to a free 20-minute call. We go through what has to change in your invoices, prices and stock list before GST starts.' : path === 'ocbc-invoicenow-ending' ? 'Bring the name of your accounting software to a free 20-minute call. We go through which provider fits and how your invoices get into the books.' : path === 'invoicenow-providers' ? 'Bring the name of your software to a free 20-minute call. We go through the list and what to ask the firm.' : 'Bring this number to a free 20-minute call. You leave with three fixes, ranked by payoff.') + '</p>' +
      '<a class="gt-b-btn" href="' + bookUrl('tool_card') + '">Book the free 20 minutes ' + ARROW + '</a>' +
      '<p class="gt-b-fine">Real examples, not slides.</p>' +
      '<div class="gt-b-who"><img src="/sayed-320.jpg" alt="Sayed Rashid" width="40" height="40" loading="lazy"><span><b>Sayed Rashid</b> · Ex-auditor · 38 systems live</span></div>';
    track(d.querySelector('.gt-b-btn'), 'tool_card');
    return d;
  }
  function onlyBooking(el) {
    var a = el.querySelectorAll('a[href]'); if (!a.length) return false;
    for (var i = 0; i < a.length; i++) if (!/review(-call)?\.html/.test(a[i].getAttribute('href'))) return false;
    return true;
  }
  function kids(card, sel) { return Array.prototype.filter.call(card.children, function (c) { return c.matches(sel); }); }
  function tidy() {
    if (SKIP || FRAMED || $('gt-book')) return;
    var card = document.querySelector('body > .card') || document.querySelector('.card') || document.querySelector('body > main, body > .wrap'); if (!card) return;
    var after = document.createElement('div'); after.className = 'gt-after';
    card.parentNode.insertBefore(after, card.nextSibling);
    var mw = getComputedStyle(card).maxWidth; if (mw && mw !== 'none' && parseFloat(mw) > 300) after.style.maxWidth = Math.min(parseFloat(mw), 900) + 'px';
    kids(card, '.auto').forEach(function (a) { if (onlyBooking(a)) a.classList.add('gt-dup'); });
    /* 2 Dec 2026: a page with no result box (guides, lists) gets its family kit just above the booking card */
    var fk = familyKit();
    if (fk && !pageKit() && !$('ladder') && !$('result') && !$('results')) { after.appendChild(kitBox(fk)); ensureKits(); offerShown(fk, 'page'); }
    /* the printable PDFs on the open guide pages go behind the same short form (kitclaim.js) */
    if (document.querySelector('a[href*="kits/"][href$=".pdf"]')) ensureKits();
    var book = bookCard(); if (!document.querySelector('meta[name="gantry-book"][content="no"]')) after.appendChild(book);   /* 28 Dec 2026: pages for workers and shops abroad (time card) do not offer a call in Singapore */
    /* 22 Dec 2026: a tool without a result ladder (reports, document makers, guides) gets the Connect card right after the booking card */
    if (!$('ladder') && !$('result') && !$('results')) {
      var li = document.createElement('div'); li.className = 'gt-li-after noprint'; li.innerHTML = (hasMeet() ? '' : liCard('result')) + nextLink(); after.appendChild(li);   /* 28 Dec 2026: one LinkedIn box a page is enough, the big one stands at the foot */
      var who = book.querySelector('.gt-b-who'); if (who) who.parentNode.removeChild(who);   /* one photo of Sayed is enough */
    }
    var move = function (sel) { kids(card, sel).forEach(function (el) { after.appendChild(el); }); };
    /* on a tool page the short answer and the long guide come after the tool; on a guide page the text is the page and stays put */
    var tool = Array.prototype.filter.call(card.querySelectorAll('#app, #form, #quiz, #intro, #inputBox, #ckf, .pc, .dm, input:not([type=hidden]), select, textarea'),
      function (el) { return !el.closest('.guide, .answer, .auto'); })[0] || null;
    move('.related');
    if (tool) move('.answer:not(button)');
    kids(card, '.guide').forEach(function (g) {
      var long = tool && !g.contains(tool) && (g.textContent || '').replace(/\s+/g, ' ').length > 700;
      if (!long) return;
      /* 17 Nov 2026: a partner box (Make, WATI, Jotform) stays visible under the booking card instead of folding away with the guide */
      Array.prototype.forEach.call(g.querySelectorAll('.aff-box'), function (b) { after.appendChild(b); });
      var det = document.createElement('details'); det.className = 'gt-more';
      var h = g.querySelector('h2'), lead = h ? h.textContent.trim() : 'How it works';
      det.innerHTML = '<summary>' + esc(lead.length > 64 ? 'How it works, worked examples and questions' : lead + ', with examples and questions') + '</summary>';
      det.appendChild(g); after.appendChild(det);
      if (location.hash && g.querySelector(location.hash.replace(/[^#\w-]/g, ''))) det.open = true;
      det.addEventListener('toggle', function () { if (det.open) ev('guide_open'); });
    });
    move('.byline');
    kids(card, 'p.noprint').forEach(function (p) { if (/Privacy/.test(p.textContent)) { p.removeAttribute('style'); p.className = 'gt-privacy-note noprint'; after.appendChild(p); } });
    footer(after);
  }
  function footer(after) {
    if ($('gt-foot')) return;
    var f = document.createElement('footer'); f.id = 'gt-foot'; f.className = 'gt-foot noprint';
    f.innerHTML = '<span>The Gantry · Singapore</span><nav aria-label="More from The Gantry"><a href="/index.html">All free tools</a><a href="https://www.gantry.work/subscribe?utm_source=tools&amp;utm_medium=footer">One useful email a week, free</a><a href="/about-sayed.html">About Sayed</a><a href="/privacy.html">Privacy</a></nav>';
    after.parentNode.insertBefore(f, after.nextSibling);
    /* the small "Privacy and cookies" link from /track.js: one privacy link in the footer is enough */
    var move = function () { document.querySelectorAll('.gantry-privacy').forEach(function (l) { if (l.parentNode) l.parentNode.removeChild(l); }); };
    move(); document.addEventListener('DOMContentLoaded', move);
  }

  /* ---- 5. Embeds (4 Dec 2026) ---- */
  function refHost() { try { return document.referrer ? new URL(document.referrer).hostname : 'direct'; } catch (e) { return 'unknown'; } }
  function embedMode() {
    var de = document.documentElement; de.classList.add('gt-embed');
    var m = document.querySelector('meta[name=robots]'); if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); } m.content = 'noindex, follow';
    var st = document.createElement('style');
    st.textContent = '.gt-embed #gt-top,.gt-embed #gantry-trust,.gt-embed .gt-after,.gt-embed #gt-foot,.gt-embed .aff-box,.gt-embed .guide,.gt-embed .answer,.gt-embed .related,.gt-embed .byline,.gt-embed .auto,.gt-embed #baseFooter,.gt-embed .gate,.gt-embed #ladder,.gt-embed .disc,.gt-embed .kc,.gt-embed .gt-embed-box,.gt-embed .gantry-privacy,.gt-embed #waCta,.gt-embed .brand,.gt-embed .card>p:not(.sub),.gt-embed #gantry-notice{display:none!important}' +
      '.gt-embed body{margin:0;padding:8px;background:transparent}.gt-embed .card{margin:0 auto;box-shadow:none}' +
      '.gt-embed-credit{font:13px/1.4 system-ui,sans-serif;color:#555;text-align:center;padding:10px 0 4px}.gt-embed-credit a{color:inherit;font-weight:600}';
    document.head.appendChild(st);
    var host = refHost();
    var c = document.createElement('p'); c.className = 'gt-embed-credit';
    c.innerHTML = 'Free tool by <a href="https://tools.gantry.work/' + esc(path) + '.html?utm_source=embed&amp;utm_medium=' + encodeURIComponent(host) + '" target="_blank" rel="nofollow noopener">The Gantry</a>';
    document.body.appendChild(c);
    ev('embed_load', { embed_host: host });
    var send = function () { try { window.parent.postMessage({ gantryEmbed: path, h: Math.ceil(document.documentElement.scrollHeight) + 4 }, '*'); } catch (e) {} };
    send(); window.addEventListener('load', send);
    try { new ResizeObserver(send).observe(document.body); } catch (e) { setInterval(send, 1500); }
  }
  function embedCode() {
    var h1 = document.querySelector('h1'), t = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : 'Free calculator';
    var u = 'https://tools.gantry.work/' + path + '.html';
    return '<iframe src="' + u + '?embed=1" title="' + t.replace(/"/g, '&quot;') + '" width="100%" height="760" loading="lazy" data-gantry="' + path + '" style="border:1px solid #e3e3e3;border-radius:10px;max-width:760px"></iframe>\n' +
      '<script>addEventListener("message",function(e){if(e.origin==="https://tools.gantry.work"&&e.data&&e.data.gantryEmbed){document.querySelectorAll(\'iframe[data-gantry="\'+e.data.gantryEmbed+\'"]\').forEach(function(f){f.style.height=e.data.h+"px"})}});<\/script>\n' +
      '<p style="font-size:13px">Free calculator by <a href="' + u + '" rel="nofollow">The Gantry</a></p>';
  }
  function embedBox() {
    if (SKIP || FRAMED || !EMBED_TOOLS.test(path) || $('gt-embed-box')) return;
    var d = document.createElement('details'); d.id = 'gt-embed-box'; d.className = 'gt-embed-box noprint';
    d.innerHTML = '<summary>Add this calculator to your site</summary>' +
      '<p>Free for your blog, intranet or client portal. Paste this code where you want the calculator to appear. It resizes itself and works on phones.</p>' +
      '<textarea readonly rows="5" aria-label="Embed code"></textarea><button type="button">Copy code</button>';
    var ta = d.querySelector('textarea'); ta.value = embedCode();
    var btn = d.querySelector('button');
    btn.addEventListener('click', function () {
      ta.select(); var ok = false;
      try { navigator.clipboard.writeText(ta.value); ok = true; } catch (e) {}
      if (!ok) try { ok = document.execCommand('copy'); } catch (e) {}
      btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy code'; }, 2000);
      ev('embed_code_copy');
    });
    d.addEventListener('toggle', function () { if (d.open) ev('embed_box_open'); });
    var st = document.createElement('style');
    st.textContent = '.gt-embed-box{margin:16px 0 4px;border:1px solid #e3e3e3;border-radius:10px;padding:10px 14px;background:#fafafa}' +
      '.gt-embed-box summary{cursor:pointer;font-weight:600;font-size:15px}.gt-embed-box p{font-size:14px;margin:8px 0;color:#444}' +
      '.gt-embed-box textarea{width:100%;box-sizing:border-box;font:12px/1.4 ui-monospace,Menlo,monospace;padding:8px;border:1px solid #d6d6d6;border-radius:8px;resize:vertical}' +
      '.gt-embed-box button{margin-top:8px;padding:8px 14px;border-radius:8px;border:1px solid #222;background:#fff;font-weight:600;cursor:pointer}';
    document.head.appendChild(st);
    var app = $('app'), lines = $('lines');
    if (app) { app.parentNode.insertBefore(d, app.nextSibling); return; }
    var box = (lines && lines.closest('.box')) || $('results') || $('result');
    var wrap = box && box.parentNode && box.parentNode.parentNode ? box.parentNode : box;
    if (wrap && wrap.parentNode) { wrap.parentNode.insertBefore(d, wrap.nextSibling); return; }
    var card = document.querySelector('.card'); if (card) card.appendChild(d);
  }


  /* ---- 7. The Autopilot Pack: easy to find, never in the way (24 Dec 2026, asked for by Sayed) ----
     a. a small yellow button in the header of every page, b. ONE card with an example sheet that does its job once when it scrolls
     into view, c. on the home page a live example in the yellow strip and one line under the matching topics. No pop-up, no bar.
     What may be said: growth2026/product_s17/kit_card/RULE_AND_FACTS.md. The sales page passes the utm words to Stripe with the order.
     d. after somebody downloads a free file (28 Dec 2026): one quiet box under the button says what the file leaves to them.
     GA4: kit_offer_view, kit_offer_click {place: header | card | strip | topic | after-download, theme}. */
  var KIT = {
    cash: { h: 'Or let a sheet do the chasing', p: 'It checks every invoice each morning and emails the reminder from your own Gmail: friendly, then firm, then final. It stops when you record the payment.',
      bar: ['Invoices', 'Every morning'], wait: 'Checking', rows: [['Kopi Corner', '3 days late'], ['Lim Renovation', '14 days late'], ['Tan Bros Trading', '30 days late']],
      go: [[500, 0, 'Friendly email sent', 'f'], [1100, 1, 'Firm email sent', 'm'], [1700, 2, 'Final email sent', 'x'], [3700, 0, 'Paid, reminders stop', 'ok']] },
    pay: { h: 'Or let a sheet do the payslips', p: 'It works out overtime, leave and CPF at the 2027 rates. You approve, and each person gets a PDF payslip by email. It is a calculation aid, so check CPF against the CPF Board\'s calculator.',
      bar: ['January payroll', 'Approved by you'], wait: 'Ready', rows: [['Cook', '12 h overtime'], ['Cashier', '2 days of leave'], ['Driver', 'Basic pay']],
      go: [[600, 0, 'Payslip emailed', 'ok'], [1200, 1, 'Payslip emailed', 'ok'], [1800, 2, 'Payslip emailed', 'ok']] },
    stock: { h: 'Or let a sheet watch the shelf', p: 'Each order from your order form comes off your stock by itself. Every morning you get an email of what is low and how much to order. One click makes the purchase order.',
      bar: ['Stock', 'Every morning'], wait: 'Checking', rows: [['Oat milk 1L', '4 left'], ['Paper cups 12oz', '150 left'], ['Arabica beans 1kg', '2 left']],
      go: [[500, 0, 'Low, in your email', 'm'], [1100, 1, 'Low, in your email', 'm'], [1700, 2, 'Low, in your email', 'm'], [3500, 0, 'Order sent by you', 'ok']] },
    wa: { h: 'Only chasing payments on WhatsApp?', p: 'A Google Sheet lists who is late and writes each message for you. You press send. The reminder emails go out by themselves.',
      bar: ['Invoices', 'WhatsApp'], wait: 'Writing', rows: [['Kopi Corner', '3 days late'], ['Lim Renovation', '14 days late'], ['Tan Bros Trading', '30 days late']],
      go: [[500, 0, 'Message ready', 'f'], [1100, 1, 'Message ready', 'f'], [1700, 2, 'Message ready', 'f'], [3300, 0, 'Sent by you', 'ok']] },
    any: { h: 'Doing the same admin every month?', p: 'Three Google Sheets can take over the repeat jobs: chase late payers, work out payslips and watch your stock. They run on a free Gmail account.',
      bar: ['Your three sheets', 'On autopilot'], wait: 'Checking', rows: [['Late payers', '3 invoices'], ['Payslips', '6 people'], ['Low stock', '3 items']],
      go: [[600, 0, 'Reminders emailed', 'ok'], [1300, 1, 'Payslips emailed', 'ok'], [2000, 2, 'List emailed to you', 'ok']] }
  };
  KIT.leave = { h: 'Or let a sheet keep the leave', p: 'Staff ask for leave on a form and you press approve. The sheet keeps every balance and works out each payslip. It is a calculation aid, so check CPF against the CPF Board\'s calculator.', bar: KIT.pay.bar, wait: KIT.pay.wait, rows: KIT.pay.rows, go: KIT.pay.go };
  KIT.erp = { h: 'Not ready for a new system yet?', p: 'Three Google Sheets can cover late payers, payslips and low stock in the meantime. They run on a free Gmail account, with no monthly fee.', bar: KIT.any.bar, wait: KIT.any.wait, rows: KIT.any.rows, go: KIT.any.go };
  function kitTheme() {
    if (AP_TOOLS[path]) return AP_TOOLS[path];
    if (/^(receipt|quotation)-generator$|^get-paid-kit$|^statutory-demand|^13-week|^singapore-corporate-cheques/.test(path)) return 'cash';
    if (/^notice-period|^singapore-public-holidays|^singapore-employer-changes|^cpf-/.test(path)) return 'pay';
    if (/slow-moving|obsolete-stock|stock-take|goods-received|delivery-order|landed-cost|marketplace-payout|three-way-match|restaurant-margin/.test(path)) return 'stock';
    if (/^wati|^whatsapp/.test(path)) return 'wa';
    if (/erp|system|data-migration|edge-grant|inventory-software/.test(path)) return 'erp';
    return 'any';
  }
  function kitUrl(place) { return '/autopilot/?utm_source=tools&utm_medium=' + encodeURIComponent(path === 'tools-home' ? 'home' : path) + '&utm_campaign=autopilot&utm_content=' + place; }
  function kitClick(a, place, theme) { a.addEventListener('click', function () { ev('kit_offer_click', { place: place, theme: theme }); }); }
  var CALM = false; try { CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var kitStyled = false;
  function kitStyle() {
    if (kitStyled) return; kitStyled = true;
    var st = document.createElement('style'), F = 'var(--font,"Schibsted Grotesk",system-ui,sans-serif)', S = 'var(--serif,"Source Serif 4",Georgia,serif)';
    st.textContent = '.gt-hr{display:inline-flex;align-items:center;gap:8px}' +
      'a.gt-kbtn,a.gt-kbtn:visited{display:inline-flex;align-items:center;min-height:40px;padding:0 13px;box-sizing:border-box;border:1.5px solid #e3d36b;border-radius:10px;background:#fbf1b0;color:#141b3d;font:700 15px/1 ' + F + ';letter-spacing:-.01em;text-decoration:none;white-space:nowrap}' +
      'a.gt-kbtn:hover{background:#ffe45c;color:#141b3d}a.gt-kbtn .gk-w{margin-right:6px}a.gt-kbtn .gk-n{display:none}' +
      '@media(max-width:560px){a.gt-kbtn{padding:0 10px;font-size:14.5px}a.gt-kbtn .gk-w{display:none}a.gt-kbtn .gk-n{display:inline;margin-left:4px}}' +
      '.gt-mark{white-space:nowrap}@media(max-width:560px){.gt-top{gap:10px}.gt-hr{gap:6px}a.gt-kbtn{padding:0 9px}.gt-hr a.gt-hbtn{padding:0 10px;font-size:14.5px}}' +
      '@media(max-width:374px){.gt-mark,.gt-mark:visited{font-size:15px;gap:6px}.gt-mark svg{width:18px;height:18px}.gt-hr a.gt-hbtn,a.gt-kbtn{font-size:13.5px;padding:0 8px}}' +
      '.gt-kit{display:flex;flex-wrap:wrap;gap:22px 26px;align-items:center;margin:40px 0 8px;padding:26px 24px;background:#fffdf0;border:1px solid #eadf9a;border-radius:16px;color:#141b3d;text-align:left}' +
      '.gt-kit .gk-t{flex:1 1 250px;min-width:0}.gt-kit .gk-s{flex:1 1 250px;min-width:0}' +
      '.gt-kit h2{margin:0 0 10px;font:800 clamp(1.35rem,1.2rem + .8vw,1.6rem)/1.14 ' + F + ';letter-spacing:-.03em;color:#141b3d;max-width:18ch}' +
      '.gt-kit .gk-t p{margin:0 0 16px;font:400 16.5px/1.5 ' + S + ';color:#3a4263;max-width:44ch}' +
      'a.gk-b,a.gk-b:visited{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border-radius:12px;background:#141b3d;color:#fff;font:700 16px/1 ' + F + ';text-decoration:none}' +
      'a.gk-b:hover{background:#1f3fbf;color:#fff}a.gk-b svg{width:18px;height:18px}' +
      '.gt-kit .gk-t p.gk-f{margin:12px 0 0;font:500 14px/1.45 ' + F + ';color:#474f6e}' +
      '.gk-s{border:1px solid #d5d9e4;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 16px 30px -22px rgba(20,27,61,.55);font-family:' + F + '}' +
      '.gk-bar{display:flex;justify-content:space-between;gap:10px;padding:9px 12px;background:#1f7a4d;color:#fff;font-size:13.5px;font-weight:700;line-height:1.3}.gk-bar span{font-weight:500}' +
      '.gk-r{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:52px;padding:6px 12px;border-top:1px solid #e6e8ef;box-sizing:border-box}' +
      '.gk-r b{display:block;font-size:14.5px;line-height:1.25;color:#141b3d}.gk-r small{display:block;font-size:13px;line-height:1.3;color:#5a6280}' +
      '.gk-c{flex:none;padding:5px 10px;border-radius:999px;background:#eef0f5;color:#5a6280;font-size:13px;font-weight:700;line-height:1.2;transition:background-color .35s,color .35s}' +
      '.gk-c.f{background:#fbf1b0;color:#141b3d}.gk-c.m{background:#ffe0c7;color:#8a3405}.gk-c.x{background:#fbdcde;color:#9b1f2b}.gk-c.ok{background:#d9f2e3;color:#14613b}' +
      '.gk-e{padding:7px 12px;border-top:1px solid #e6e8ef;background:#f8f9fc;font-size:12.5px;color:#5a6280}' +
      '.gt-dl{display:flex;flex-wrap:wrap;align-items:center;gap:14px 24px;margin:16px 0 6px;padding:16px 18px 17px;border-radius:14px;background:#fbf1b0;color:#141b3d;text-align:left}.gt-dl p{flex:1 1 260px;margin:0!important;font:450 16px/1.5 ' + F + ';color:#141b3d;max-width:60ch}.gt-dl b{font-weight:750}' +
      '.ap-live{display:inline-flex;align-items:center;gap:8px;margin-top:10px;padding:5px 11px;border-radius:999px;background:#fff;color:#141b3d;font-size:14px;line-height:1.35;transition:opacity .25s}.ap-live i{flex:none;width:8px;height:8px;border-radius:50%;background:#1f7a4d}.ap-live.off{opacity:0}' +
      'a.ht-kit,a.ht-kit:visited{display:block;margin:16px 0 0;padding:12px 14px;border-radius:12px;background:#fbf1b0;color:#141b3d;font:400 15.5px/1.45 ' + F + ';text-decoration:none}a.ht-kit b{color:#1f3fbf;white-space:nowrap}a.ht-kit:hover b{text-decoration:underline}' +
      '@media(max-width:480px){.gt-kit{padding:20px 16px;gap:18px}a.gk-b{width:100%;justify-content:center;box-sizing:border-box}}' +
      '@media(prefers-reduced-motion:reduce){.gk-c,.ap-live{transition:none}}@media print{.gt-kit,a.gt-kbtn,a.ht-kit,.gt-dl{display:none!important}}';
    document.head.appendChild(st);
  }
  function whenSeen(el, share, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } }); }, { threshold: share });
    io.observe(el);
  }
  function kitHeader() {
    var b = document.querySelector('.gt-top .gt-hbtn'); if (SKIP || FRAMED || !b || document.querySelector('.gt-kbtn')) return;
    kitStyle();
    var w = document.createElement('span'), a = document.createElement('a'); w.className = 'gt-hr'; a.className = 'gt-kbtn'; a.href = kitUrl('header');
    a.setAttribute('aria-label', 'The Autopilot Pack: three Google Sheets, S$17 once');
    a.innerHTML = '<span class="gk-w">Autopilot Pack</span>S$17<span class="gk-n">pack</span>';
    b.parentNode.insertBefore(w, b); w.appendChild(a); w.appendChild(b); kitClick(a, 'header', kitTheme());
  }
  function kitCard() {
    if (SKIP || FRAMED || path === 'tools-home' || $('gt-kit') || document.querySelector('a[href*="/autopilot/"]:not(.gt-kbtn)')) return;
    var after = document.querySelector('.gt-after'), book = $('gt-book'); if (!after || !book || book.parentNode !== after) return;
    kitStyle();
    var th = kitTheme(), K = KIT[th], d = document.createElement('section');
    d.id = 'gt-kit'; d.className = 'gt-kit noprint'; d.setAttribute('aria-labelledby', 'gtKitH');
    d.innerHTML = '<div class="gk-t"><h2 id="gtKitH">' + esc(K.h) + '</h2><p>' + esc(K.p) + '</p><a class="gk-b" href="' + esc(kitUrl('card')) + '">See it work ' + ARROW + '</a>' +
      '<p class="gk-f">The Autopilot Pack: 3 Google Sheets, S$17 once. Full refund within 14 days.</p></div>' +
      '<div class="gk-s" aria-hidden="true"><div class="gk-bar">' + esc(K.bar[0]) + '<span>' + esc(K.bar[1]) + '</span></div>' +
      K.rows.map(function (r) { return '<div class="gk-r"><div><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></div><span class="gk-c">' + esc(K.wait) + '</span></div>'; }).join('') + '<div class="gk-e">Example data</div></div>';
    /* on the late payment, payroll and stock pages the card is the natural next step; elsewhere the free call comes first */
    if (/^(cash|pay|leave|stock)$/.test(th)) after.insertBefore(d, book);
    else { var li = kids(after, '.gt-li-after')[0] || book; after.insertBefore(d, li.nextSibling); }
    kitClick(d.querySelector('.gk-b'), 'card', th);
    var c = d.querySelectorAll('.gk-c'), set = function (g) { c[g[1]].textContent = g[2]; c[g[1]].className = 'gk-c ' + g[3]; };
    whenSeen(d.querySelector('.gk-s'), 0.6, function () { K.go.forEach(function (g) { if (CALM) set(g); else setTimeout(function () { set(g); }, g[0]); }); });
    whenSeen(d, 0.4, function () { ev('kit_offer_view', { place: 'card', theme: th }); });
  }
  var AFTER = {
    cpf: 'It works out CPF, but it does not write payslips. A second sheet can: it makes each payslip as a PDF and emails it after you approve the month.',
    pay: 'This one is filled in by hand, one person at a time. A second sheet does the whole team: it works out overtime, leave and CPF, and emails each payslip after you approve the month.',
    leave: 'You type every day of leave yourself. In a second sheet your staff ask on a form, you press approve, and the balance changes by itself.',
    stock: 'This one is filled in by hand. A second sheet watches your stock: orders from your order form come off by themselves, and every morning an email tells you what is low.',
    cash: 'This one shows the money that should come in. A second sheet chases what is late: friendly at 3 days, firm at 14, final at 30. It stops when you record the payment.',
    inv: 'An invoice asks once. A second sheet asks again: friendly at 3 days late, firm at 14, final at 30. It stops when you record the payment.',
    time: 'This one is typed by hand. A second sheet takes the clocked shifts, works out overtime, leave and CPF, and emails each payslip after you approve the month.',
    rise: 'The new price only helps when it is paid. A sheet can ask for it: friendly at 3 days late, firm at 14, final at 30. It stops when you record the payment.',
    any: 'Three other sheets take over the monthly jobs: chase late payers, work out payslips and watch your stock.'
  };
  function kitAfterDownload() {
    if (SKIP || FRAMED || EMBED || $('cxNext')) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[download][href*="/templates/"], a[download][href*="/kits/"]'); if (!a) return;
      var f = a.getAttribute('href'), th = /payslip|cpf|timesheet-template/i.test(f) ? 'pay' : /leave-tracker/i.test(f) ? 'leave' : /stock|purchase-order|goods-received|packing|lading/i.test(f) ? 'stock' : /cash|paid|invoice-template|profit-and-loss|balance-sheet/i.test(f) ? 'cash' : 'any', inv = /invoice-template/i.test(f), time = /timesheet-template/i.test(f), rise = /price-increase/i.test(f), home = true; try { home = /^Asia\/(Singapore|Kuala_Lumpur|Kuching)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (x) {}
      var box = $('gt-dl'), host = a.closest('.tpl') || a.closest('.xl-box') || a.closest('section, p, div') || a.parentNode; if (box) { if (box.getAttribute('data-t') === th && host.contains(box)) return; box.remove(); }
      kitStyle(); box = document.createElement('div'); box.id = 'gt-dl'; box.className = 'gt-dl noprint'; box.setAttribute('data-t', th);
      if (/work-schedule|weekly-schedule|hourly-schedule/i.test(f) && !home) { box.innerHTML = '<p><b>Your file is in your downloads.</b> The schedule is the plan. The free timesheet template records the hours people really worked.</p><a class="gk-b" href="/timesheet-template.html">Get the timesheet ' + ARROW + '</a>'; host.appendChild(box); ev('next_offer_view', { place: 'after-download', what: 'timesheet' }); return; }
    if (inv && !home) { box.innerHTML = '<p><b>Your file is in your downloads.</b> An invoice asks once. The free invoice tracker shows who has not paid yet, and which message to send.</p><a class="gk-b" href="/invoice-tracker-template.html">Get the free tracker ' + ARROW + '</a>'; host.appendChild(box); ev('next_offer_view', { place: 'after-download', what: 'invoice-tracker' }); return; }   /* the pack is made for Singapore */
      if (rise && !home) { box.innerHTML = '<p><b>Your letter is in your downloads.</b> From that day the new price has to stand on your invoice too. The free invoice template takes two minutes.</p><a class="gk-b" href="/free-invoice-template.html">Get the invoice template ' + ARROW + '</a>'; host.appendChild(box); ev('next_offer_view', { place: 'after-download', what: 'invoice-template' }); return; }
      if (time && !home) { box.innerHTML = '<p><b>Your file is in your downloads.</b> Do you send your hours to a customer? The free hourly invoice has a line for each date, with hours and rate.</p><a class="gk-b" href="/free-invoice-template.html#hours">Get the hourly invoice ' + ARROW + '</a>'; host.appendChild(box); ev('next_offer_view', { place: 'after-download', what: 'hourly-invoice' }); return; }
      box.innerHTML = '<p><b>Your file is in your downloads.</b> ' + esc(/cpf/i.test(f) ? AFTER.cpf : inv ? AFTER.inv : time ? AFTER.time : rise ? AFTER.rise : AFTER[th]) + '</p><a class="gk-b" href="' + esc(kitUrl('after-download')) + '">See the S$17 pack ' + ARROW + '</a>';
      if (host.matches('p')) host.parentNode.insertBefore(box, host.nextSibling); else if (host.matches('.xl-box')) host.parentNode.insertBefore(box, host.nextSibling); else host.appendChild(box);
      kitClick(box.querySelector('.gk-b'), 'after-download', th); ev('kit_offer_view', { place: 'after-download', theme: th });
    });
  }
  function kitHome() {
    if (path !== 'tools-home') return;
    kitStyle();
    var s = document.querySelector('a.ap-strip'), t = s && s.querySelector('span');
    if (t && !s.querySelector('.ap-live')) {
      s.href = kitUrl('strip'); kitClick(s, 'strip', 'any');
      var L = ['Example: reminder sent to Kopi Corner', 'Example: 6 payslips emailed today', 'Example: oat milk is low, order today'];
      var v = document.createElement('span'); v.className = 'ap-live'; v.innerHTML = '<i></i><span></span>'; v.lastChild.textContent = L[0]; t.appendChild(document.createElement('br')); t.appendChild(v);
      if (!CALM) { var n = 0, tm = setInterval(function () { n++; v.classList.add('off'); setTimeout(function () { v.lastChild.textContent = L[n % 3]; v.classList.remove('off'); }, 260); if (n >= 6) clearInterval(tm); }, 3200); }
    }
    var T = { cash: ['Tired of chasing by hand? A sheet emails the reminders every morning, until you record the payment.', 'S$17 once &rarr;'],
      stock: ['Want to know before it runs out? A sheet emails you every morning what is low and how much to order.', 'S$17 once &rarr;'],
      docs: ['Payslips for the whole team? A sheet works them out and emails each person after you approve.', 'S$17 once &rarr;'] };
    Object.keys(T).forEach(function (k) {
      var p = $('ht-p-' + k); if (!p || p.querySelector('.ht-kit')) return;
      var a = document.createElement('a'); a.className = 'ht-kit'; a.href = kitUrl('topic-' + k); a.innerHTML = T[k][0] + ' <b>' + T[k][1] + '</b>'; p.appendChild(a); kitClick(a, 'topic', k);
    });
  }

  /* ---- 6. Click-to-play video (16 Dec 2026, repair 10) ----
     One of our own long videos under the result. Nothing is requested from YouTube until the visitor clicks:
     the box is plain text on a styled background, then the privacy-enhanced player (youtube-nocookie.com) replaces it.
     Fixed 16:9 box, so nothing moves on click. Not in embed view. Add a page here only once its video is public. */
  var VIDEO_OF = {
    "month-end-close": "rV1L_7qVKog", "month-end-close-scorecard": "rV1L_7qVKog", "december-close-checklist": "rV1L_7qVKog", "three-way-match-guide": "gvABSMIsAL4", "purchase-order-generator": "gvABSMIsAL4", "goods-received-note-generator": "gvABSMIsAL4", "reorder-point-calculator": "ULgEID9NLGQ",
    "year-end-stock-take-checklist": "atXXbSZclfM", "stock-take-variance-calculator": "atXXbSZclfM", "data-migration-readiness-test": "oO9xoxzPfWM", "system-project-rescue-checklist": "oHW1FsHAKV0", "system-project-parts-checklist": "oHW1FsHAKV0", "make-credit-calculator": "uVzDmgP0MlA", "make-templates": "uVzDmgP0MlA", "invoice-chaser": "6SwDvQLBAmc", "wati-free-trial-plan": "3IeY6Y-ihu0", "wati-fit-check": "UJqAuxCqrRQ", "wati-guide": "UJqAuxCqrRQ", "wati-pricing-singapore": "_nHNlhrUkGM", "whatsapp-api-cost-calculator": "9NUsrlCRACI", "jotform-job-sheet": "yupSLVgpF7s"};
  var VIDEOS = {"uVzDmgP0MlA": [614, "Make.com Tutorial for Beginners: Build 3 Automations (Free Templates)"], "rV1L_7qVKog": [104, "Month End Close Process: How to Close in Days, Not Weeks"], "gvABSMIsAL4": [145, "Three Way Matching in Accounts Payable: PO, Goods Received Note and Invoice (Animated)"], "atXXbSZclfM": [325, "Year End Stock Take Procedures: How to Run the Count Step by Step"],
    "ULgEID9NLGQ": [168, "Reorder Point Formula: With Safety Stock, Worked Example"], "oO9xoxzPfWM": [111, "ERP Data Migration Checklist: Why Master Data Comes First (16,000 Products)"], "oHW1FsHAKV0": [122, "Why ERP Projects Stall: The 3 Boring Parts Nobody Owns (Animated Explainer)"], "Hb4ka20L8dE": [129, "Make.com Free Plan Limits 2026: What 1,000 Credits Really Get You (Animated Guide)"], "6SwDvQLBAmc": [111, "Xero Overdue Invoice Reminders, Automated at 7, 14 and 30 Days: 5 Steps (Make.com)"], "3IeY6Y-ihu0": [114, "WATI Free Trial (7 Days): What You Can Test Each Day and What Needs a Paid Plan"], "UJqAuxCqrRQ": [138, "WhatsApp Business API vs WhatsApp Business App: Which Do You Need? (Animated Guide)"], "_nHNlhrUkGM": [146, "WATI Pricing 2026 Explained: Plan Fee vs WhatsApp Message Charges (Singapore)"], "9NUsrlCRACI": [97, "WhatsApp Business API Pricing 2026 in Singapore: 300 Order Updates + 1 Promotion, Priced"], "yupSLVgpF7s": [122, "Jotform Work Order Form: Make One on the Free Plan"]};
  function videoBox() {
    var id = VIDEO_OF[path]; if (!id || SKIP || FRAMED || EMBED || $('gt-video-box') || !VIDEOS[id]) return;
    var secs = VIDEOS[id][0], title = VIDEOS[id][1], mins = Math.max(1, Math.round(secs / 60));
    var len = Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2);
    var d = document.createElement('section'); d.id = 'gt-video-box'; d.className = 'gt-video-box noprint'; d.setAttribute('aria-labelledby', 'gtVideoH');
    d.innerHTML = '<h2 id="gtVideoH">Watch it done (' + mins + (mins === 1 ? ' minute' : ' minutes') + ')</h2>' +
      '<div class="gt-v-frame"><button type="button" class="gt-v-play" aria-label="Play video: ' + esc(title) + ', ' + len + '">' +
      '<span class="gt-v-ico">' + PLAY + '</span><span class="gt-v-t">' + esc(title) + '</span><span class="gt-v-len" aria-hidden="true">' + len + '</span></button></div>';
    var st = document.createElement('style');
    st.textContent = '.gt-video-box{margin:20px 0;max-width:100%}.gt-video-box h2{font-size:18px;margin:0 0 8px}' +
      '.gt-v-frame{position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#141c5c}' +
      '.gt-v-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
      '.gt-v-play{position:absolute;inset:0;width:100%;height:100%;border:0;margin:0;padding:16px;cursor:pointer;color:#fff;font:inherit;text-align:left;' +
      'display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:10px;background:linear-gradient(135deg,#141c5c,#2a3a9c)}' +
      '.gt-v-play:hover{filter:brightness(1.08)}.gt-v-play:focus-visible{outline:3px solid #ffd24a;outline-offset:-4px}' +
      '.gt-v-ico svg{width:52px;height:52px;display:block}.gt-v-t{font-weight:700;font-size:16px;line-height:1.35;max-width:34em}' +
      '.gt-v-len{font-size:13px;opacity:.85}@media(max-width:480px){.gt-v-t{font-size:14px}.gt-v-ico svg{width:40px;height:40px}.gt-v-play{padding:12px}}';
    document.head.appendChild(st);
    d.querySelector('.gt-v-play').addEventListener('click', function () {
      var fr = d.querySelector('.gt-v-frame'), f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1';
      f.title = title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.setAttribute('allowfullscreen', '');
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      fr.textContent = ''; fr.appendChild(f); f.focus();
      ev('video_play', { video_id: id, video_title: title.slice(0, 80) });
    });
    /* 17 Dec 2026: never below the page footer. A page can name its own spot (VIDEO_AFTER); otherwise the old order applies,
       and whatever was chosen is moved above the byline or footer if it landed after them. */
    var own = VIDEO_AFTER[path] && document.querySelector(VIDEO_AFTER[path]);
    var anchor = $('gt-embed-box');
    var app = $('app'), lines = $('lines');
    var box = (lines && lines.closest('.box')) || $('results') || $('result');
    var wrap = box && box.parentNode && box.parentNode.parentNode ? box.parentNode : box;
    if (own && own.parentNode) own.parentNode.insertBefore(d, own.nextSibling);
    else if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(d, anchor.nextSibling);
    else if (app) app.parentNode.insertBefore(d, app.nextSibling);
    else if (wrap && wrap.parentNode) wrap.parentNode.insertBefore(d, wrap.nextSibling);
    else { var card = document.querySelector('.card'); if (card) card.appendChild(d); }
    var stop = null;
    Array.prototype.forEach.call(document.querySelectorAll('.card .byline, .card .footer, .card #baseFooter'), function (x) {
      if (x.closest('.gate, #gate, .hidden')) return;
      if (!stop || (stop.compareDocumentPosition(x) & 2)) stop = x;   /* earliest in the page */
    });
    if (!stop) stop = $('gt-foot');
    if (stop && stop.parentNode && (stop.compareDocumentPosition(d) & 4)) stop.parentNode.insertBefore(d, stop);
  }
  var VIDEO_AFTER = { 'year-end-stock-take-checklist': '.kt-steps', 'make-templates': '.mt-get + .disc' };

  /* ---- 8. "Meet Sayed" band at the end of every page (28 Dec 2026) ----
     Sayed, 28 Dec 2026: "make them easily connect with me or subscribe to substack". Two clear choices, once per page, right above the footer. */
  function hasMeet() { return !(SKIP || FRAMED || /^(autopilot|about-sayed|health-check|embeds?)(\/|$)/.test(path)); }
  function meetBand() {
    if (!hasMeet() || $('gt-meet')) return;
    var foot = $('gt-foot') || $('baseFooter') || document.querySelector('body > footer, .wrap > footer, main > footer, footer'); if (!foot || !foot.parentNode) return;
    var st = document.createElement('style');
    st.textContent = '#gt-meet{box-sizing:border-box;display:grid;grid-template-columns:76px minmax(0,1fr);gap:4px 18px;align-items:center;max-width:760px;margin:36px auto 24px;padding:22px;border-radius:18px;background:#eef1fb;color:#141b3d;text-align:left}' +
      '#gt-meet img{grid-row:1 / span 2;width:76px;height:76px;margin:0;border-radius:50%;object-fit:cover;background:#fff}' +
      '#gt-meet h2{margin:0;padding:0;border:0;font:800 22px/1.2 "Schibsted Grotesk",system-ui,-apple-system,Segoe UI,sans-serif;color:#141b3d;text-align:left}' +
      '#gt-meet p{margin:0;padding:0;max-width:none;font:400 16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:#2b335c;text-align:left}' +
      '#gt-meet div{grid-column:1 / -1;display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
      '#gt-meet a,#gt-meet a:visited{flex:1 1 220px;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:10px 18px;box-sizing:border-box;border-radius:12px;border:2px solid #0a66c2;background:#0a66c2;color:#fff;font:700 16.5px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;text-decoration:none}' +
      '#gt-meet a:hover{background:#084e96;border-color:#084e96}#gt-meet a svg{flex:none;width:20px;height:20px;fill:currentColor}' +
      '#gt-meet a.gt-meet-l,#gt-meet a.gt-meet-l:visited{background:#fff;border-color:#141b3d;color:#141b3d}#gt-meet a.gt-meet-l:hover{background:#fbf1b0}' +
      '#gt-meet a:focus-visible{outline:3px solid #ffe45c;outline-offset:2px}' +
      '@media(max-width:479px){#gt-meet{grid-template-columns:60px minmax(0,1fr);gap:8px 14px;padding:18px 16px;margin:28px 12px 20px;border-radius:16px}#gt-meet img{grid-row:1;width:60px;height:60px}#gt-meet p{grid-column:1 / -1}#gt-meet div{margin-top:8px}}@media print{#gt-meet{display:none!important}}';
    document.head.appendChild(st);
    var d = document.createElement('section'); d.id = 'gt-meet'; d.className = 'noprint'; d.setAttribute('aria-label', 'Meet Sayed');
    d.innerHTML = '<img src="/sayed-160.jpg" alt="Sayed Rashid" width="76" height="76" loading="lazy"><h2>Hi, I\'m Sayed.</h2>' +
      '<p>I set up systems for Singapore businesses. Stuck on something? Ask me on LinkedIn. Once a week there is also a free letter: what worked, what broke, and the numbers.</p>' +
      '<div><a class="gt-meet-c" href="https://www.linkedin.com/in/sayedomni/" target="_blank" rel="noopener">' + IN + 'Connect on LinkedIn</a>' +
      '<a class="gt-meet-l" href="https://www.gantry.work/subscribe?utm_source=tools&amp;utm_medium=' + encodeURIComponent(path) + '&amp;utm_campaign=meet">' + MAIL + 'Get the free letter</a></div>';
    foot.parentNode.insertBefore(d, foot);
    /* the older one-line version of the same invitation, right above: one is enough */
    Array.prototype.forEach.call(document.querySelectorAll('.byline'), function (b) { if (b.querySelector('a[href*="linkedin.com/in/"]')) b.style.display = 'none'; });
    d.querySelector('.gt-meet-c').addEventListener('click', function () { ev('meet_click', { cta: 'linkedin' }); });
    d.querySelector('.gt-meet-l').addEventListener('click', function () { ev('meet_click', { cta: 'letter' }); });
  }

  function init() { if (EMBED) { embedMode(); return; } header(); trust(); reviewCard(); embedBox(); videoBox(); autoAttach(); pending(); tidy(); kitHeader(); kitCard(); kitHome(); kitAfterDownload(); meetBand(); }
  window.GantryLadder = { render: render, trust: trust };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* 29 Dec 2026: Substack puts a full-screen sign-up page over the magazine's home page for every new visitor and has no switch for it.
     A click from here goes past it. The address in the page stays clean for search engines. */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var m = /^https:\/\/www\.gantry\.work\/?(\?[^#]*)?$/.exec(a.getAttribute('href') || ''); if (!m || /no_cover=/.test(m[1] || '')) return;
    a.href = 'https://www.gantry.work/' + (m[1] ? m[1] + '&' : '?') + 'no_cover=true';
  }, true);
})();
