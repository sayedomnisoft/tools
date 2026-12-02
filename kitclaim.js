/* tools.gantry.work: printable starter kits beside the partner buttons (19 Nov 2026, conversion pass).
   Markup on the page: <div class="kc" data-kit="wati|make|jotform" data-next="<partner link through /go/>" data-next-label="..."></div>
   What it does: shows the kit (cover image, three things inside, one button). The button opens the existing "See your result"
   Tally form RWMRB9 (GantryGate in /vsl-main.js, hidden fields source = kit-<kit>, answers = kit name and page). When Tally reports
   the submission, the PDF link and the partner next step appear on the page. A browser that already sent the form before
   (localStorage gantry_lead) gets the download straight away. Nothing is emailed from here and no other data is sent.
   GA4: kit_view {kit}, kit_claim_click {kit}, kit_download {kit}, kit_next_click {kit}. lead_captured comes from /vsl-main.js. */
(function () {
  'use strict';
  var KITS = {
    wati: { name: 'The WATI 7-Day Trial Kit', pdf: '/kits/The-WATI-7-Day-Trial-Kit.pdf', img: '/kits/wati-kit-p1.jpg', pages: 3,
      items: ['The 30-minute preparation sheet: your top five customer questions and the numbers to beat',
        'One job a day for the 7 days, with a line to write each day\'s answer',
        'The eight-point go-live checklist to clear before the first payment'],
      extra: '<a href="/wati-free-trial-plan.html#icsBox">Put the 7 days in your calendar</a> as well.' },
    make: { name: 'The First Automation Kit for Make', pdf: '/kits/The-First-Automation-Kit-for-Make.pdf', img: '/kits/make-kit-p1.jpg', pages: 2,
      items: ['Five first jobs that usually fit the free plan, and how to pick yours',
        'The credit sum, worked through once and blank for your own job',
        'A seven-step build list and a one-page record for the scenario'],
      extra: 'Size your own job with <a href="/make-credit-calculator.html">the credit calculator</a>.' },
    /* 20 Nov 2026, ICP lead magnets (build_icp.py): no partner link, so no data-next and no disclosure */
    'icp-rescue': { name: 'The Stalled Project Rescue Checklist', pdf: '/kits/The-Stalled-Project-Rescue-Checklist.pdf', img: '/kits/system-project-rescue-checklist-p1.jpg', pages: 2,
      items: ['The 12 checks in three groups: ownership, data and balances, links and go-live', 'What to do for each unticked box, in restart order', 'A real rescue in outline, anonymised'],
      extra: 'Want to talk it through? <a href="/review.html?utm_source=tools&utm_medium=system-project-rescue-checklist&utm_campaign=icp-magnet&utm_content=kit">Free 20-minute look at your project</a>.' },
    'icp-close': { name: 'The Month-End Close Scorecard', pdf: '/kits/The-Month-End-Close-Scorecard.pdf', img: '/kits/month-end-close-scorecard-p1.jpg', pages: 2,
      items: ['The 10 questions to score your close with your team', 'What to fix for every weak answer', 'The close in the order that works'],
      extra: 'Want to talk it through? <a href="/review.html?utm_source=tools&utm_medium=month-end-close-scorecard&utm_campaign=icp-magnet&utm_content=kit">Free 20-minute look at your close</a>.' },
    'icp-parts': { name: 'The System Project Parts Checklist', pdf: '/kits/The-System-Project-Parts-Checklist.pdf', img: '/kits/system-project-parts-checklist-p1.jpg', pages: 2,
      items: ['The nine parts of a system project, to tick against your proposal', 'What each part covers, and the question to ask when it is missing', 'Five questions to ask before you sign'],
      extra: 'Want to talk it through? <a href="/review.html?utm_source=tools&utm_medium=system-project-parts-checklist&utm_campaign=icp-magnet&utm_content=kit">Free 20-minute look at your proposal</a>.' },
    'icp-migrate': { name: 'The Data Migration Readiness Test', pdf: '/kits/The-Data-Migration-Readiness-Test.pdf', img: '/kits/data-migration-readiness-test-p1.jpg', pages: 2,
      items: ['The 12 questions to score with your finance and operations leads', 'What to close before any load, for every weak answer', 'A 16,000-product migration in outline, anonymised'],
      extra: 'Want to talk it through? <a href="/review.html?utm_source=tools&utm_medium=data-migration-readiness-test&utm_campaign=icp-magnet&utm_content=kit">Free 20-minute look at your data</a>.' },
    jotform: { name: 'The Mobile Job Sheet Kit', pdf: '/kits/The-Mobile-Job-Sheet-Kit.pdf', img: '/kits/jotform-kit-p1.jpg', pages: 2,
      items: ['The field list: each line of the paper sheet and its Jotform element',
        'Which plan you need, worked out from your own visits a day',
        'The seven build steps and a first-week rollout on site'],
      extra: '' },
    /* 2 Dec 2026, family kits: one giveaway per tool family, offered under every tool result by /gantry-ui.js (FAMILY_KIT there).
       Printable kits are the weekly offer kits (growth2026/offer_posts/weekly/v2/<word>/); the three "prompt kits" are web pages (kits/build_kit.py). */
    paid: { name: 'The Get-Paid Kit', pdf: '/kits/The-Get-Paid-Kit.pdf', xlsx: '/kits/The-Get-Paid-Tracker.xlsx', img: '/kits/get-paid-kit-p1.jpg', pages: 3,
      items: ['Five checks on your own side before you chase anyone', 'Reminder wording for day 1, 7 and 14, a statement note and a call script', 'A stop-supply rule your sales team can live with'] },
    count: { name: 'The Year-End Stock Take Kit', pdf: '/kits/The-Year-End-Stock-Take-Kit.pdf', img: '/kits/year-end-stock-take-kit-p1.jpg', pages: 3,
      items: ['The count plan from two weeks out, and the freeze and cut-off note', 'A count sheet to print, with no system quantity column', 'How to turn the differences into dollars, and the three likeliest causes'] },
    claim: { name: 'The Job Money Tracker', pdf: '/kits/The-Job-Money-Tracker.pdf', xlsx: '/kits/The-Job-Money-Tracker.xlsx', img: '/kits/job-money-tracker-p1.jpg', pages: 3,
      items: ['One sheet per job: progress claims, variations and retention', 'The 20-minute routine to run a week before each claim', 'A worked fit-out example that finds the money not yet claimed'] },
    margin: { name: 'The Margin Leak Check', pdf: '/kits/The-Margin-Leak-Check.pdf', xlsx: '/kits/The-Margin-Leak-Check.xlsx', img: '/kits/margin-leak-check-p1.jpg', pages: 3,
      items: ['Four places margin leaks, and the five sums that catch them', 'A margin sheet for your best sellers, with a discount check and a cost-rise check', 'A worked example: S$3,098 a month of costs the price list never covered'] },
    match: { name: 'The Three-Way Match Check', pdf: '/kits/The-Three-Way-Match-Check.pdf', img: '/kits/three-way-match-p1.jpg', pages: 2,
      items: ['Seven checks in five minutes, before any supplier bill is paid', 'What to do when the order, the delivery and the invoice disagree', 'The month-end list that catches what slipped through'] },
    payroll: { name: '1 January 2027 on One Page', pdf: '/kits/1-January-2027-On-One-Page.pdf', xlsx: '/kits/January-2027-CPF-Cost-Sheet.xlsx', img: '/kits/january-2027-payroll-p1.jpg', pages: 3,
      items: ['The CPF change for staff aged above 55 to 65, from the official pages', 'Everything else dated 2027 for payroll and hiring', 'A sheet to cost the change for your own staff, no names needed'] },
    dates: { name: 'The 2027 Year-End Dates Sheet', pdf: '/kits/The-2027-Year-End-Dates-Sheet.pdf', img: '/kits/2027-year-end-dates-p1.jpg', pages: 3,
      items: ['Every filing and payment date from January to November 2027', 'How filing the tax estimate earlier spreads it over 10, 8 or 6 instalments', 'A worked example on an estimated tax of S$24,000'] },
    'erp-select': { name: 'The ERP Selection Kit', pdf: '/kits/erp-selection-kit.html', img: '/kits/erp-selection-kit-p1.jpg', web: '10 ready prompts',
      items: ['Write the brief, read every quote line and run demos on your own process', 'The money questions to settle before you sign anything', 'Ready to paste into any AI chat assistant, about 30 minutes per team'] },
    close5: { name: 'The 5-Day Close Playbook', pdf: '/kits/five-day-close-playbook.html', img: '/kits/five-day-close-playbook-p1.jpg', web: '10 ready prompts',
      items: ['Cut-off and bank, suppliers, stock and payroll, then the reports', 'A close order to work towards five working days', 'Ready to paste into any AI chat assistant, about 20 minutes per team'] },
    inow: { name: 'The InvoiceNow Ready Kit', pdf: '/kits/invoicenow-ready-kit.html', img: '/kits/invoicenow-ready-kit-p1.jpg', web: '8 ready prompts',
      items: ['Your date, your data, your process and your software, in that order', 'What has to change in your invoicing before your date', 'Ready to paste into any AI chat assistant, about 20 minutes per team'] }
  };
  /* 2 Dec 2026: what each kit is for, what it is, and how they use it (copy_patch.py). items: null keeps the KITS list. */
  var COPY = {
   "paid": {
    "fmt": "Free Excel sheet + guide",
    "cta": "Get the free sheet",
    "value": "Get paid faster by customers who pay late.",
    "items": [
     "See who to chase today",
     "Reminder messages, ready to send",
     "See how much cash is stuck"
    ],
    "how": "Paste in your unpaid invoices. The sheet shows what to do next."
   },
   "count": {
    "fmt": "Free printable checklist",
    "cta": "Get the free checklist",
    "value": "Count your stock right at year end.",
    "items": [
     "A step-by-step count plan",
     "A count sheet to print",
     "Turn missing stock into dollars"
    ],
    "how": "Print it and use it on count day."
   },
   "claim": {
    "fmt": "Free Excel sheet + guide",
    "cta": "Get the free sheet",
    "value": "Claim all the work you have done on each job.",
    "items": [
     "Track claims, extra work and retention",
     "See what you have not claimed yet",
     "Never miss a retention date"
    ],
    "how": "Type your numbers. The sheet does the sums."
   },
   "margin": {
    "fmt": "Free Excel sheet + guide",
    "cta": "Get the free sheet",
    "value": "Find the products that make you less money than you think.",
    "items": [
     "Your real margin after shipping and duty",
     "The right price for each product",
     "Check a discount before you give it"
    ],
    "how": "Type your numbers. The sheet does the sums."
   },
   "match": {
    "fmt": "Free printable checklist",
    "cta": "Get the free checklist",
    "value": "Stop paying for goods you did not get.",
    "items": [
     "7 quick checks before you pay a bill",
     "What to do when the papers do not match",
     "A short month-end check"
    ],
    "how": "Print it and check each bill before you pay."
   },
   "payroll": {
    "fmt": "Free Excel sheet + guide",
    "cta": "Get the free sheet",
    "value": "See what the 2027 CPF change costs you.",
    "items": [
     "Extra CPF cost, per person and in total",
     "The money you get back, and when",
     "How much less each person takes home"
    ],
    "how": "Pick each person's age group and type their pay. No names needed."
   },
   "dates": {
    "fmt": "Free printable date sheet",
    "cta": "Get the free date sheet",
    "value": "All your 2027 tax and filing dates on one page.",
    "items": [
     "Every key date from January to November",
     "How to spread your tax payments",
     "A worked example"
    ],
    "how": "Print it and add the dates to your calendar."
   },
   "erp-select": {
    "fmt": "Free AI prompts",
    "cta": "Get the free prompts",
    "value": "Choose the right business system without being sold to.",
    "items": [
     "Write down what you need, clearly",
     "Compare quotes line by line",
     "Know the full cost before you sign"
    ],
    "how": "Copy a prompt into ChatGPT, Claude or Gemini. It writes the first draft for you."
   },
   "close5": {
    "fmt": "Free AI prompts",
    "cta": "Get the free prompts",
    "value": "Close your books each month in fewer days.",
    "items": [
     "Checks for bank, suppliers and stock",
     "Find missing supplier bills",
     "Check the numbers before the report goes out"
    ],
    "how": "Copy a prompt into ChatGPT, Claude or Gemini. It writes the first draft for you."
   },
   "inow": {
    "fmt": "Free AI prompts",
    "cta": "Get the free prompts",
    "value": "Get ready for InvoiceNow before your start date.",
    "items": [
     "Find your InvoiceNow start date",
     "Clean up customer and tax details",
     "Questions to ask your software provider"
    ],
    "how": "Copy a prompt into ChatGPT, Claude or Gemini. It writes the first draft for you."
   },
   "wati": {
    "fmt": "Free printable plan",
    "cta": "Get the free plan",
    "value": "Test a shared WhatsApp inbox for 7 days before you pay.",
    "items": [
     "What to prepare before the trial",
     "One task for each of the 7 days",
     "A checklist before you go live"
    ],
    "how": "Keep it open during the trial."
   },
   "make": {
    "fmt": "Free printable guide",
    "cta": "Get the free guide",
    "value": "Build your first simple automation for free.",
    "items": [
     "5 easy first automations to pick from",
     "Check it fits the free plan",
     "Step-by-step build list"
    ],
    "how": "Keep it open while you build."
   },
   "jotform": {
    "fmt": "Free printable guide",
    "cta": "Get the free guide",
    "value": "Swap paper job sheets for a phone form with a signature.",
    "items": [
     "Which fields to include",
     "Which plan you need",
     "Build steps and a first-week plan"
    ],
    "how": "Keep it open while you build the form."
   },
   "icp-rescue": {
    "fmt": "Free printable checklist",
    "cta": "Get the free checklist",
    "value": "Restart a system project that has stalled.",
    "items": [
     "12 checks to find where it is stuck",
     "What to fix first",
     "A real example"
    ],
    "how": "Go through it with your project lead."
   },
   "icp-close": {
    "fmt": "Free printable scorecard",
    "cta": "Get the free scorecard",
    "value": "Find what slows down your month-end close.",
    "items": [
     "10 questions to score your close",
     "What to fix for each weak answer",
     "The best order for the close"
    ],
    "how": "Answer it with your finance team."
   },
   "icp-parts": {
    "fmt": "Free printable checklist",
    "cta": "Get the free checklist",
    "value": "Check a system quote for missing parts before you sign.",
    "items": [
     "The 9 parts every project needs",
     "What to ask when one is missing",
     "5 questions before you sign"
    ],
    "how": "Tick it against the quote on your desk."
   },
   "icp-migrate": {
    "fmt": "Free printable test",
    "cta": "Get the free test",
    "value": "Check your data is ready before moving to a new system.",
    "items": [
     "12 questions to score your data",
     "What to fix before you move it",
     "A real example"
    ],
    "how": "Answer it with your finance and operations leads."
   }
  };
  var PRIVACY = 'Used only to send it and reply to you. No newsletter. <a href="/privacy.html">Privacy</a>';

  /* 2 Dec 2026, the "kit is ready" step (Sayed: make sure nobody misses the download). After the form: a green ready box with one
     big Download button (download attribute, same site), an "open in a new tab" link, a save tip; the box scrolls into view, takes
     focus and flashes once. If the visitor scrolls away without opening it, a small bar at the top of the screen offers it again. */
  var IC_DL = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 8.5L10 13l4.5-4.5M4 16.5h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var IC_OPEN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4.5v11.5H16V12M11 4h5v5M16 4l-7 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var IC_TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3L15 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* 2 Dec 2026: kits whose pages are sums come with an Excel working sheet (kits/build_xlsx.py, every result a live formula).
     Their ready box leads with the sheet; the PDF guide is one small link under it. */
  var IC_XL = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3 8h14M3 12.5h14M8.5 8v9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  function ready(name, href, web, meta, xlsx) {
    var file = String(href).split('/').pop().split('?')[0];
    if (xlsx) {
      var xf = String(xlsx).split('/').pop();
      return '<div class="kc-ready" role="status">' +
        '<div class="kc-ready-top"><span class="kc-tick">' + IC_TICK + '</span><div><p class="kc-ok">Your kit is ready</p>' +
          '<p class="kc-ready-sub">' + esc(name) + '</p></div></div>' +
        '<a class="kc-dl" href="' + esc(xlsx) + '" download="' + esc(xf) + '" data-kc="dl">' + IC_XL + '<span>Download Excel</span></a>' +
        '<p class="kc-alt">All sums set up. Also: <a href="' + esc(href) + '" download="' + esc(file) + '" data-kc="dl">the PDF guide</a></p>' +
        '</div>';
    }
    return '<div class="kc-ready" role="status">' +
      '<div class="kc-ready-top"><span class="kc-tick">' + IC_TICK + '</span><div><p class="kc-ok">Your kit is ready</p>' +
        '<p class="kc-ready-sub">' + esc(name) + (meta ? ' · ' + esc(meta) : '') + '</p></div></div>' +
      (web
        ? '<a class="kc-dl" href="' + esc(href) + '" target="_blank" rel="noopener" data-kc="dl">' + IC_OPEN + '<span>Open the kit</span></a>'
        : '<a class="kc-dl" href="' + esc(href) + '" download="' + esc(file) + '" data-kc="dl">' + IC_DL + '<span>Download PDF</span></a>' +
          '<p class="kc-alt">Nothing happened? <a href="' + esc(href) + '" target="_blank" rel="noopener" data-kc="dl">Open it in a new tab</a></p>') +
      '</div>';
  }
  var nudge = null;
  function hideNudge() { if (nudge) nudge.hidden = true; }
  function showNudge(name, href, web, onGot) {
    if (!nudge) {
      nudge = document.createElement('div'); nudge.id = 'kc-nudge'; nudge.setAttribute('role', 'status'); document.body.appendChild(nudge);
    }
    var file = String(href).split('/').pop().split('?')[0];
    nudge.innerHTML = '<span class="kc-n-t"><b>Your kit is ready</b></span>' +
      '<a class="kc-n-a" href="' + esc(href) + '"' + (web ? ' target="_blank" rel="noopener"' : ' download="' + esc(file) + '"') + '>' + (web ? IC_OPEN + 'Open' : IC_DL + 'Download') + '</a>' +
      '<button type="button" class="kc-n-x" aria-label="Close">&times;</button>';
    nudge.hidden = false;
    nudge.querySelector('.kc-n-a').addEventListener('click', function () { ev('kit_download', { kit: name, via: 'nudge' }); onGot(); hideNudge(); });
    nudge.querySelector('.kc-n-x').addEventListener('click', function () { onGot(); hideNudge(); });
  }
  function shown(box, name, href, web) {
    var got = false, seen = false, btn = box.querySelector('.kc-dl');
    var mark = function () { got = true; hideNudge(); };
    [].forEach.call(box.querySelectorAll('a[data-kc="dl"]'), function (a) { a.addEventListener('click', mark); });
    var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    try { box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); } catch (e) {}
    try { btn.focus({ preventScroll: true }); } catch (e) {}
    box.classList.add('kc-flash'); setTimeout(function () { box.classList.remove('kc-flash'); }, 2600);
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (e) {
      if (got) { io.disconnect(); hideNudge(); return; }
      if (e[0].isIntersecting) { seen = true; hideNudge(); } else if (seen) showNudge(name, href, web, mark);
    }, { threshold: 0.15 });
    io.observe(box);
  }
  var ev = function (n, p) { try { window.gtag('event', n, p); } catch (e) {} };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function known() { try { return !!localStorage.getItem('gantry_lead'); } catch (e) { return false; } }
  var n = 0;
  function build(root) {
    if (root.__kc) return; root.__kc = true;
    var key = root.getAttribute('data-kit'), k = KITS[key]; if (!k) return;
    var id = 'kc' + (++n), next = root.getAttribute('data-next') || '', nextLabel = root.getAttribute('data-next-label') || '';
    var page = location.pathname.replace(/^\//, '').replace(/\.html$/, '') || 'home';
    /* family kits (2 Dec 2026): the box under a tool result carries the family, and the headline result is read at click time,
       because the ladder keeps the same box while the visitor changes their numbers */
    var family = root.getAttribute('data-family') || '';
    var info = function () { var o = { kit: key, page: page }; if (family) { o.family = family; o.tool_name = page; } return o; };
    var answers = function () {
      var r = root.getAttribute('data-result') || '';
      return 'Kit: ' + k.name + (family ? ' | family: ' + family : '') + ' | page: ' + page + (r ? ' | result: ' + r : '');
    };
    var what = k.web ? 'kit' : 'PDF';
    var c = COPY[key] || {};
    root.innerHTML =
      '<div class="kc-in">' +
        '<img class="kc-img" src="' + k.img + '" width="300" height="424" alt="Page 1 of ' + esc(k.name) + '" loading="lazy">' +
        '<div class="kc-body">' +
          '<p class="kc-eye">' + esc(c.fmt || (k.web ? 'Free kit, ' + k.web : k.xlsx ? 'Free Excel sheet and ' + k.pages + '-page PDF guide' : 'Free printable kit, ' + k.pages + ' pages')) + '</p>' +
          '<h2 class="kc-h" id="' + id + 'h">' + esc(k.name) + '</h2>' +
          (c.value ? '<p class="kc-value">' + esc(c.value) + '</p>' : '') +
          '<ul class="kc-list">' + (c.items || k.items).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
          (c.how ? '<p class="kc-how"><b>How you use it:</b> ' + esc(c.how) + '</p>' : '') +
          '<button type="button" class="kc-btn" id="' + id + 'b">' + esc(c.cta || 'Get the kit') + '</button>' +
          '<p class="kc-small">Name and work email, then it ' + (k.web ? 'opens' : 'downloads') + ' right here. ' + PRIVACY + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="kc-gate" id="' + id + 'g" hidden></div>' +
      '<div class="kc-done" id="' + id + 'd" hidden>' +
        ready(k.name, k.pdf, !!k.web, k.web ? k.web : k.pages + ' pages', k.xlsx) +
        (k.extra ? '<p class="kc-small">' + k.extra + '</p>' : '') +
        (next ? '<p class="kc-next-h">Next step, with the kit beside you:</p><a class="cta kc-next" href="' + esc(next) + '" target="_blank" rel="sponsored noopener" data-kc="next">' + esc(nextLabel || 'Start free') + '</a><p class="disc">Affiliate link: if you sign up through it, The Gantry may earn a commission at no extra cost to you.</p>' : '') +
      '</div>';
    root.setAttribute('aria-labelledby', id + 'h');
    var btn = document.getElementById(id + 'b'), gate = document.getElementById(id + 'g'), done = document.getElementById(id + 'd');
    function open() {
      root.querySelector('.kc-in').hidden = true; gate.hidden = true; done.hidden = false;
      shown(done, k.name, k.xlsx || k.pdf, !!k.web);
    }
    btn.addEventListener('click', function () {
      ev('kit_claim_click', info());
      if (known()) { open(); return; }
      if (window.GantryGate) {
        btn.disabled = true; gate.hidden = false;
        window.GantryGate.open('#' + id + 'g', { source: 'kit-' + key, answers: answers(), score: 'kit',
          title: 'One short form, then the kit opens here.', sub: 'Your name and work email, and a WhatsApp number if you prefer replies there. As soon as you send it, ' + (k.web ? 'a button to open the kit' : 'a Download button') + ' appears right here.',
          onCaptured: function () { btn.disabled = false; ev('kit_lead', info()); open(); } });
      } else {
        location.href = 'https://tally.so/r/RWMRB9?source=kit-' + key + '&answers=' + encodeURIComponent(answers()) + '&score=kit';
      }
    });
    done.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-kc]') : null; if (!a) return;
      ev(a.getAttribute('data-kc') === 'dl' ? 'kit_download' : 'kit_next_click', info());
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); ev('kit_view', info()); } }, { threshold: 0.4 }).observe(root);
  }
  function scan() { [].forEach.call(document.querySelectorAll('.kc[data-kit]'), build); }

  /* 2 Dec 2026: the printable PDFs linked from the open guide pages (Get-Paid, stock take, 13-week cash, December close, three-way
     match) go behind the same short form. The page text stays open to everyone and to search engines; only the click on a PDF link
     on this site asks for the form, once per browser. A PDF address opened directly (a LinkedIn reply, a bookmark) still works. */
  var pdfGate = null;
  function gateLink(a) {
    if (known() || !a) return false;
    var href = a.getAttribute('href') || '', file = href.split('/').pop().split('?')[0];
    var page = location.pathname.replace(/^\//, '').replace(/\.html$/, '') || 'home';
    var o = { kit: file.replace(/\.pdf$/i, ''), page: page, via: 'pdf_link' };
    ev('kit_claim_click', o);
    if (!window.GantryGate) return false;   /* no form script: let the link work rather than strand the visitor */
    if (pdfGate && pdfGate.parentNode) pdfGate.parentNode.removeChild(pdfGate);
    var host = document.createElement('div'); host.className = 'kc kc-pdfgate'; pdfGate = host;
    var g = document.createElement('div'); g.id = 'kcPdfGate'; host.appendChild(g);
    var small = document.createElement('p'); small.className = 'kc-small'; small.innerHTML = PRIVACY; host.appendChild(small);
    var block = a.closest('p, li, div, section') || a; block.parentNode.insertBefore(host, block.nextSibling);
    window.GantryGate.open('#kcPdfGate', { source: 'pdf-' + o.kit, answers: 'PDF: ' + file + ' | page: ' + page, score: 'kit',
      title: 'One short form, then the PDF is yours.', sub: 'Your name and work email, and a WhatsApp number if you prefer replies there. As soon as you send it, a Download button appears right here.',
      onCaptured: function () {
        ev('kit_lead', o);
        var nm = ''; for (var kk in KITS) if (KITS[kk].pdf === href) nm = KITS[kk].name;
        if (!nm) nm = { 'The-13-Week-Cash-Calendar.pdf': 'The 13-Week Cash Calendar', 'The-December-Close-Checklist.pdf': 'The December Close Checklist' }[file] || file.replace(/\.pdf$/i, '').replace(/-/g, ' ');
        var gx = { 'The-Get-Paid-Kit.pdf': '/kits/The-Get-Paid-Tracker.xlsx', 'The-13-Week-Cash-Calendar.pdf': '/kits/The-13-Week-Cash-Calendar.xlsx' }[file] || '';
        host.innerHTML = ready(nm, href, false, '', gx);
        [].forEach.call(host.querySelectorAll('a[data-kc="dl"]'), function (x) { x.addEventListener('click', function () { ev('kit_download', o); }); });
        shown(host, nm, gx || href, false);
      } });
    return true;
  }
  /* on window, capture phase: runs before the guide pages' own kit_pdf_download listener, so a gated click is not counted as a download */
  window.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a || a.closest('.kc')) return;
    if (!/^(\/|https:\/\/tools\.gantry\.work\/)?kits\/[^?#]+\.pdf($|[?#])/i.test(a.getAttribute('href') || '')) return;
    if (gateLink(a)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.GantryKits = { scan: scan, gateLink: gateLink, kits: KITS };   /* pages that write a box later (the WATI fit check result) call this again */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
