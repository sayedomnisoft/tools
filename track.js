/* The Gantry tools: usage tracking for GA4 (G-EW5Y0JHSF9). Loaded on every tools page.
   - tool_view: which tool was opened (tool_name, tool_category)
   - tool_engaged: first real interaction with the tool (input, select, button)
   - lead_click / affiliate_click: review bookings and partner links
   - tool_limit_reached: third tool use recorded. Since 17 Nov 2026 nothing is locked: from the third use on, an animated
     "book the free 20 minutes" bar sits at the bottom of every tool page (sticky-book.js, data-page=tool) until a call is booked.
   - user property tool_interest: last tool category used (for GA4 audiences)
   Consent: EEA/UK/CH visitors are denied by default (set inline before GA config); everyone else can opt out here.
   Nothing typed into a tool is ever sent: only the tool name and the type of action. */
(function () {
  'use strict';
  var ID = 'G-EW5Y0JHSF9';
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') { window.gtag = function () { window.dataLayer.push(arguments); }; }
  var gtag = window.gtag;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Pages without the inline GA snippet: load GA here (consent defaults first).
  if (!document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
      region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'] });
    gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
    if (store.get('gantry_optout') === '1') gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID; document.head.appendChild(s);
    gtag('js', new Date()); gtag('config', ID);
  }

  var path = location.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '').replace(/(^|\/)index$/, '') || 'tools-home';

  /* 17 Nov 2026: partner sub-IDs. The last outside source (utm tags, else the referring site; kept 30 days) and the
     page are added to WATI links (sid2, PartnerStack) and Make links (affiliateSource) at click time, so each partner
     dashboard shows which channel and page a sign-up came from. /go/ (same site) reads the same stored source. */
  var SRC_KEY = 'gantry_src';
  function clean(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
  function srcFromRef(r) {
    var h = ''; try { h = new URL(r).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
    if (!h || h === 'tools.gantry.work') return '';
    var M = [[/youtube\.com$|youtu\.be$/, 'yt'], [/substack\.com$|^gantry\.work$/, 'ss'], [/(^|\.)google\./, 'google'], [/bing\.com$/, 'bing'],
      [/linkedin\.com$|^lnkd\.in$/, 'li'], [/^t\.co$|(^|\.)x\.com$|twitter\.com$/, 'x'], [/tiktok\.com$/, 'tt'],
      [/chatgpt\.com$|openai\.com$|perplexity\.ai$|claude\.ai$|gemini\.google/, 'ai'], [/duckduckgo|yahoo\.|ecosia|brave\.com$/, 'search']];
    for (var i = 0; i < M.length; i++) if (M[i][0].test(h)) return M[i][1];
    return 'ref-' + clean(h.split('.').slice(-2, -1)[0]);
  }
  (function () {
    var q = new URLSearchParams(location.search), us = q.get('utm_source'), uc = q.get('utm_campaign');
    var s = us ? clean(us).replace(/^youtube$/, 'yt') + (uc ? '-' + clean(uc) : '') : srcFromRef(document.referrer);
    if (s) store.set(SRC_KEY, JSON.stringify({ s: s.slice(0, 48), t: Date.now() }));
  })();
  function curSrc() { try { var o = JSON.parse(store.get(SRC_KEY) || 'null'); if (o && o.s && Date.now() - o.t < 30 * 864e5) return o.s; } catch (e) {} return 'direct'; }
  function tagPartner(u) {
    try {
      var x = new URL(u, location.href), src = curSrc(), pg = clean(path) || 'tools-home';
      if (x.hostname === 'affiliates.wati.io') { if (!x.searchParams.get('sid1')) x.searchParams.set('sid1', 'tools-' + pg); if (!x.searchParams.get('sid2')) x.searchParams.set('sid2', src); }
      else if (/(^|\.)make\.com$/.test(x.hostname) && x.searchParams.get('pc')) { if (!x.searchParams.get('affiliateSource')) x.searchParams.set('affiliateSource', (src + '_' + pg).slice(0, 64)); }
      else return u;
      return x.toString();
    } catch (e) { return u; }
  }
  var CAT = [
    [/^wati-/, 'guide'],
    [/health-check|erp-roi|erp-readiness|edge-grant|inventory-software-cost|month-end-close|cost-of-manual-work|progress-claim|job-costing|landed-cost|slow-moving|stock-take|systems-checklist/, 'erp'],
    [/invoicenow/, 'invoicenow'],
    [/invoice-generator|receipt|quotation|delivery-order|purchase-order|statement-of-account|ar-aging|invoice-due-date|invoice-chaser|dso/, 'finance_docs'],
    [/profit-margin|markup|gross-profit|break-even|price-increase|gst-calculator/, 'pricing'],
    [/make-credit|whatsapp|automation-help|blueprints/, 'automation'],
    [/timesheet/, 'hr'],
    [/^review/, 'review'],
    [/tools-home|privacy/, 'hub']
  ];
  var cat = 'other';
  for (var i = 0; i < CAT.length; i++) { if (CAT[i][0].test(path)) { cat = CAT[i][1]; break; } }
  // New tools can declare their category: <meta name="gantry-tool-category" content="erp">
  var metaCat = document.querySelector('meta[name="gantry-tool-category"]');
  if (metaCat && metaCat.content) cat = metaCat.content.trim().toLowerCase();
  var base = { tool_name: path, tool_category: cat };
  function ev(n, p) { try { var o = {}; for (var k in base) o[k] = base[k]; for (var j in (p || {})) o[j] = p[j]; gtag('event', n, o); } catch (e) {} }

  // ---- Hand-off to the review page (added 2026-10-20) ----
  // 1) Remember where this visit came from (e.g. a LinkedIn DM link ?utm_source=linkedin&utm_campaign=close).
  // 2) Tools call window.gantryResult('S$45,600 a year on month-end') when they show a result.
  // 3) Any click to review.html carries tool, result and the original campaign, so the review page can
  //    open with their number and prefill it into the booking notes. Nothing typed into a tool is sent:
  //    only the headline result the visitor already sees, and only when they click through to book.
  var sess = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };
  try {
    var q0 = new URLSearchParams(location.search);
    if (q0.get('utm_source') && !/^review/.test(path)) {
      sess.set('gantry_in', JSON.stringify({ s: q0.get('utm_source') || '', m: q0.get('utm_medium') || '', c: q0.get('utm_campaign') || '' }));
    }
  } catch (e) {}
  window.gantryResult = function (label) {
    if (!label) return;
    sess.set('gantry_result', JSON.stringify({ tool: path, label: String(label).slice(0, 120) }));
    ev('tool_result', { result_band: String(label).slice(0, 60) });
  };
  function decorate(a) {
    var h = a.getAttribute('href') || '';
    if (!/review\.html/.test(h) || /^review/.test(path)) return;
    try {
      var u = new URL(h, location.href);
      if (!/gantry\.work$|github\.io$|^localhost$|^127\.0\.0\.1$/.test(u.hostname) && u.hostname !== location.hostname) return;
      var p = u.searchParams;
      if (!p.get('utm_source')) p.set('utm_source', 'tools');
      if (!p.get('utm_medium')) p.set('utm_medium', path);
      p.set('tool', path);
      var r = JSON.parse(sess.get('gantry_result') || 'null');
      if (r && r.tool === path) p.set('result', r.label);
      var inc = JSON.parse(sess.get('gantry_in') || 'null');
      if (inc) { if (inc.s) p.set('in_src', inc.s); if (inc.m) p.set('in_med', inc.m); if (inc.c) p.set('in_camp', inc.c); }
      a.setAttribute('href', u.toString());
    } catch (e) {}
  }
  ['mousedown', 'touchstart', 'click', 'auxclick', 'keydown'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (a) decorate(a);
    }, true);
  });

  // ---- Three free uses, then the review page (added 2026-11-10; owner's rule: the tools are for people who raise a hand) ----
  // A "use" = a tool page where the visitor really did something (the same moment tool_engaged fires).
  // The same tool again within 30 minutes is the same use. Counted per browser in localStorage; nothing is sent.
  // After FREE_USES uses, the next use goes to review-limit.html (short video, three buttons: 2-minute video,
  // 20-minute slot, subscribe). The review pages set gantry_unlocked=1 when a
  // video is requested or a call is booked, and the tools stay open from then on. ?access=owner unlocks a browser.
  var FREE_USES = 3, REUSE_MS = 30 * 60 * 1000;
  var gated = cat !== 'hub' && cat !== 'review' && cat !== 'other' && cat !== 'guide' && !/automation-help/.test(path);
  function uses() { try { var a = JSON.parse(store.get('gantry_uses') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  // ?access=owner unlocks the owner's browser. ?access=subscriber is the link in the Substack welcome email (2026-11-10):
  // it reopens the tools on that browser and is counted once as tool_unlock.
  try {
    var acc = new URLSearchParams(location.search).get('access');
    if (acc === 'owner') store.set('gantry_unlocked', '1');
    if (acc === 'subscriber') {
      if (store.get('gantry_unlocked') !== '1') ev('tool_unlock', { via: 'subscriber' });
      store.set('gantry_unlocked', '1'); store.set('gantry_sub', '1');
      var un = document.createElement('div'); un.id = 'gantry-unlocked'; un.setAttribute('role', 'status');
      un.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9998;max-width:320px;background:#141c5c;color:#fff;border:1px solid rgba(242,207,110,.5);border-radius:10px;padding:8px 12px;font:13px/1.4 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.3)';
      un.innerHTML = '<b>Welcome, and thank you for subscribing.</b> Every tool, template and calculator here is free, with no limit.';
      (document.body || document.documentElement).appendChild(un);
      setTimeout(function () { if (un.parentNode) un.parentNode.removeChild(un); }, 9000);
    }
  } catch (e) {}
  var unlocked = store.get('gantry_unlocked') === '1';
  // 2026-11-17 (owner): never lock the tools. Uses are still counted for everyone; after FREE_USES the booking bar shows instead.
  var NO_LOCK = true;
  function bookBar() {
    try {
      if (!gated || store.get('gantry_booked') === '1' || document.getElementById('sticky') || document.querySelector('script[data-page="tool"]')) return;
      var sc = document.createElement('script'); sc.src = '/sticky-book.js'; sc.async = true;
      sc.setAttribute('data-page', 'tool'); sc.setAttribute('data-href', '/review-call.html?utm_source=tools&utm_medium=' + encodeURIComponent(path) + '&utm_campaign=tool_sticky'); sc.setAttribute('data-attn', '1');
      sc.setAttribute('data-title', 'Your free 20-min review');
      (document.body || document.documentElement).appendChild(sc);
    } catch (e) {}
  }
  function toLimit(n) {
    ev('tool_gate_redirect', { uses_count: n });
    var to = '/review-limit.html?utm_source=tools&utm_medium=' + encodeURIComponent(path) + '&utm_campaign=tool_limit&locked=1';
    setTimeout(function () { location.replace(to); }, 200);
  }
  if (gated && !unlocked && !NO_LOCK) {
    var u0 = uses(), last = u0[u0.length - 1];
    if (u0.length >= FREE_USES && !(last && last.t === path && (Date.now() - last.at) < REUSE_MS)) {
      try { document.documentElement.style.visibility = 'hidden'; } catch (e) {}
      toLimit(u0.length);
      return;
    }
  }
  function useNote(n) {
    try {
      var o = document.getElementById('gantry-uses'); if (o && o.parentNode) o.parentNode.removeChild(o);
      var d = document.createElement('div'); d.id = 'gantry-uses'; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9998;max-width:320px;background:#141c5c;color:#fff;border:1px solid rgba(242,207,110,.5);border-radius:10px;padding:8px 12px;font:13px/1.4 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.3)';
      if (NO_LOCK) return;
      d.innerHTML = n < FREE_USES ? 'Free use ' + n + ' of ' + FREE_USES
        : '<b>Free use ' + n + ' of ' + FREE_USES + '.</b> After this one you get three free ways to go further: a 2-minute video, a 20-minute slot, or new tools by email. <a href="/review-limit.html?utm_source=tools&utm_medium=' + encodeURIComponent(path) + '&utm_campaign=tool_limit" style="color:#f2cf6e;white-space:nowrap">See them</a> <button type="button" aria-label="Close" style="background:transparent;border:0;color:#fff;cursor:pointer;font-size:15px;padding:0 0 0 6px">&times;</button>';
      d.addEventListener('click', function (e) { if (e.target && e.target.tagName === 'BUTTON') d.parentNode.removeChild(d); });
      document.body.appendChild(d);
      if (n < FREE_USES) setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 6000);
    } catch (e) {}
  }
  // One use = one page load with a real interaction (the same tool again within 30 minutes is the same use),
  // or one run on a tool with a Calculate or Download button: those call window.gantryRun() before each run.
  var loadUse = false, runs = 0;
  function pushUse(a) {
    a.push({ t: path, at: Date.now() }); store.set('gantry_uses', JSON.stringify(a.slice(-20))); loadUse = true;
    if (a.length === FREE_USES) ev('tool_limit_reached');
    if (a.length <= FREE_USES) useNote(a.length);
    if (NO_LOCK && a.length >= FREE_USES) bookBar();
  }
  function countUse() {
    if (!gated || (unlocked && !NO_LOCK) || loadUse) return;
    var a = uses(), l = a[a.length - 1];
    if (l && l.t === path && (Date.now() - l.at) < REUSE_MS) return;
    pushUse(a);
  }
  // Returns true when the run may go ahead. The first run of a page load rides on the use that the first input already counted;
  // every later run is a use of its own. From the third use the booking bar shows (nothing is locked since 17 Nov 2026).
  window.gantryRun = function () {
    if (NO_LOCK) { if (gated && !loadUse) countUse(); return true; }
    if (!gated || unlocked) return true;
    runs++;
    if (runs === 1 && loadUse) return true;
    var a = uses();
    if (a.length >= FREE_USES) { toLimit(a.length); return false; }
    pushUse(a);
    return true;
  };

  if (NO_LOCK && gated && uses().length >= FREE_USES) { if (document.body) bookBar(); else document.addEventListener('DOMContentLoaded', bookBar); }

  ev('tool_view');
  if (cat !== 'hub' && cat !== 'other') { try { gtag('set', 'user_properties', { tool_interest: cat === 'guide' ? 'automation' : cat }); } catch (e) {} }

  var engaged = false;
  // Tools with form controls: 'use' = typing, choosing, clicking a control or dropping a file.
  // Information tools with no form controls (lists, provider pages, downloads): 'use' = opening a section,
  // clicking an outbound or download link. Brand, privacy and notice clicks never count.
  var hasControls = function () { var c = document.querySelectorAll('input:not([type=hidden]), select, textarea, [contenteditable]'); for (var i = 0; i < c.length; i++) { if (c[i].offsetParent && !c[i].closest('#gantry-notice')) return true; } return false; };
  function onEngage(e) {
    if (engaged) return;
    var t = e.target;
    if (!t || !t.closest || t.closest('#gantry-notice') || t.closest('.brand') || t.closest('a[href*="privacy"]')) return;
    var ctl = t.closest('input, select, textarea, button, [contenteditable], .drop, label');
    var link = t.closest('a[href]'), sum = t.closest('summary, details');
    if (ctl && !link) { engaged = true; ev('tool_engaged', { first_action: e.type }); countUse(); return; }
    if (e.type === 'click' && cat !== 'hub' && !hasControls() && (sum || (link && !/linkedin\.com/.test(link.getAttribute('href') || '')))) {
      engaged = true; ev('tool_engaged', { first_action: sum ? 'expand' : 'link' }); countUse();
    }
  }
  document.addEventListener('input', onEngage, true);
  document.addEventListener('change', onEngage, true);
  document.addEventListener('click', onEngage, true);

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    // 2026-11-10: on the review pages a link to review.html is the "back to the three options" link, not a new lead.
    if (/^review/.test(path) && /review\.html/.test(h) && !/cal\.com/.test(h)) return;
    // 17 Nov 2026: a partner link through /go/ is counted once, on the /go/ page (with the real partner address);
    // here it only gets its sub-IDs. Before this, both pages counted it and this page logged it as ".../go/".
    var gm = h.match(/\/go\/\?u=([^&#]+)/);
    if (gm) { var inner = decodeURIComponent(gm[1]), tagged = tagPartner(inner); if (tagged !== inner) a.setAttribute('href', h.replace(gm[1], encodeURIComponent(tagged))); return; }
    // 4 Dec 2026: free templates and open data downloads.
    // 28 Dec 2026: also the Python files (claude-blender.html) and the free game file (pile.html).
    if ((/\.(xlsx|csv|json|docx|pdf|py)(\?|#|$)/i.test(h) || /^\/game\/my-game\.html/.test(h)) && !/^https?:\/\/(?!tools\.gantry\.work)/.test(h)) { ev('template_download', { link_target: h.split('?')[0].slice(0, 90) }); return; }
    if (/cal\.com\/sayed\.r|review(-call)?\.html|automation-help/.test(h)) ev('lead_click', { link_target: h.split('?')[0].slice(0, 90) });
    else if (/affiliates\.wati|pc=gntrywk|make\.com|jotform\.com/.test(h)) { a.setAttribute('href', tagPartner(h)); ev('affiliate_click', { link_target: h.split('?')[0].slice(0, 90) }); }
    else if (/gantry\.work\/p\//.test(h)) ev('guide_click', { link_target: h.split('?')[0].slice(0, 90) });
  }, true);

  // 22 Dec 2026: every LinkedIn link click, on every page. gtag is mirrored to Clarity below, so this is also the
  // Clarity 'linkedin_click' event. Links that already send it from their own onclick are not counted twice.
  function onLinkedIn(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href*="linkedin.com"]') : null;
    if (!a || /linkedin_click/.test(a.getAttribute('onclick') || '')) return;
    try { window.gtag('event', 'linkedin_click', { page: location.pathname }); } catch (x) {}
  }
  document.addEventListener('click', onLinkedIn, true);
  document.addEventListener('auxclick', onLinkedIn, true);

  // One-time notice + permanent small privacy link.
  function ui() {
    var css = 'position:relative;box-sizing:border-box;width:calc(100% - 16px);max-width:760px;margin:8px auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 14px;background:#141c5c;color:#fff;border:1px solid rgba(242,207,110,.5);border-radius:10px;padding:8px 12px;font:13px/1.4 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;text-align:left';
    if (!store.get('gantry_notice')) {
      var d = document.createElement('div'); d.id = 'gantry-notice'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Privacy notice'); d.style.cssText = css;
      d.innerHTML = '<span style="flex:1 1 260px">Google cookies count visits and show Gantry ads elsewhere. Nothing you type is sent. <a href="/privacy.html" style="color:#f2cf6e">Privacy</a></span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-k="ok" style="background:#f2cf6e;color:#14142a;border:0;border-radius:8px;padding:7px 14px;font-weight:700;cursor:pointer">OK</button>' +
        '<button type="button" data-k="no" style="background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:8px;padding:7px 14px;cursor:pointer">Opt out</button></div>';
      /* 29 Dec 2026: one low row on phones, so that the tool itself stands on the first screen. */
      var ns = document.createElement('style'); ns.textContent = '@media (max-width:620px){#gantry-notice{flex-wrap:nowrap!important;gap:8px!important;padding:6px 8px 6px 12px!important}#gantry-notice>span{flex:1 1 0!important;min-width:0;font-size:12.5px!important;line-height:1.35!important}#gantry-notice>div{flex:0 0 auto!important;flex-wrap:nowrap!important;gap:6px!important}#gantry-notice button{min-height:44px!important;padding:0 11px!important;white-space:nowrap}}'; document.head.appendChild(ns);
      d.addEventListener('click', function (e) {
        var k = e.target && e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
        store.set('gantry_notice', '1');
        if (k === 'no') { store.set('gantry_optout', '1'); gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' }); try { if (window.clarity) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); } catch (x) {} }
        d.parentNode.removeChild(d);
      });
      /* 22 Dec 2026: at the top, in the page flow (it used to float over "Build the report"). A side-by-side body keeps it floating. */
      var bs = getComputedStyle(document.body);
      if (/flex/.test(bs.display) && /^row/.test(bs.flexDirection)) { d.style.position = 'fixed'; d.style.left = '8px'; d.style.right = '8px'; d.style.bottom = '8px'; d.style.width = 'auto'; d.style.zIndex = '9999'; document.body.appendChild(d); }
      else { if (/grid/.test(bs.display)) d.style.gridColumn = '1 / -1'; document.body.insertBefore(d, document.body.firstChild); }
    }
    // Privacy link: inside the page's last card when there is one. Appended straight to <body> it became a
    // side column on pages whose body is a flex row, squeezing the tool on phones (fixed 2026-10-20).
    var l = document.createElement('p'); l.className = 'gantry-privacy';
    l.innerHTML = '<a href="/privacy.html" style="color:inherit">Privacy and cookies</a>';
    var cards = document.querySelectorAll('.card, main, .wrap, .container');
    var host = cards.length ? cards[cards.length - 1] : null;
    if (host && host.offsetParent !== null) {
      l.style.cssText = 'text-align:center;font-size:12px;opacity:.7;margin:22px 0 0;width:100%';
      host.appendChild(l);
    } else {
      l.style.cssText = 'text-align:center;font-size:12px;opacity:.7;margin:18px auto 70px;width:100%;flex:0 0 100%;align-self:stretch';
      document.body.appendChild(l);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui); else ui();

  // ---- Retargeting and company identification (added 2026-10-28). Everything here is OFF until an id is
  // filled in /config.js, and all of it respects the opt-out above (nothing loads when gantry_optout=1). ----
  var cfg = window.GANTRY_CFG || {};
  var optedOut = store.get('gantry_optout') === '1';
  function addScript(src, attrs) { var s = document.createElement('script'); s.async = true; s.src = src; for (var k in (attrs || {})) s.setAttribute(k, attrs[k]); document.head.appendChild(s); return s; }
  if (!optedOut && cfg.linkedinPartnerId) {
    window._linkedin_partner_id = String(cfg.linkedinPartnerId);
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(window._linkedin_partner_id);
    addScript('https://snap.licdn.com/li.lms-analytics/insight.min.js');
  }
  if (!optedOut && cfg.metaPixelId) {
    (function (f, b, e, v, n, t) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = true; t.src = v; b.head.appendChild(t); })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', String(cfg.metaPixelId)); window.fbq('track', 'PageView');
  }
  if (!optedOut && cfg.visitorId && cfg.visitorId.id) {
    if (cfg.visitorId.provider === 'leadfeeder') {
      window.ldfdr = window.ldfdr || function () { (window.ldfdr._q = window.ldfdr._q || []).push([].slice.call(arguments)); };
      addScript('https://sc.lfeeder.com/lftracker_v1_' + cfg.visitorId.id + '.js');
    } else if (cfg.visitorId.provider === 'snitcher') {
      addScript('https://snid.snitcher.com/' + cfg.visitorId.id + '.js');
    }
  }
  // ---- Microsoft Clarity (added 2026-12-07): heatmaps, recordings, AI-citation and AI-agent reports. OFF until
  // cfg.clarityId is set; never loads after an opt-out. Privacy: everything a visitor types and every result area is
  // masked in recordings (data-clarity-mask), so "nothing you type is recorded" stays true. Every GA4 event is mirrored
  // as a Clarity event, the page's tool, category and traffic source are set as Clarity tags, and sessions that reach a
  // lead step are upgraded so Clarity always keeps their recording. ----
  if (!optedOut && cfg.clarityId) {
    (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', String(cfg.clarityId));
    var cl = function () { try { window.clarity.apply(null, arguments); } catch (e) {} };
    cl('set', 'tool_name', path); cl('set', 'tool_category', cat); cl('set', 'traffic_source', curSrc());
    if (/^review(-call)?$/.test(path)) cl('event', 'review_page');
    var MASK = 'input,textarea,select,[contenteditable],#result,#results,.result,.results,[data-result],#ladder,#prep,#money';
    var maskAll = function () { try { var m = document.querySelectorAll(MASK); for (var i = 0; i < m.length; i++) m[i].setAttribute('data-clarity-mask', 'true'); } catch (e) {} };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maskAll); else maskAll();
    // Only short labels go to Clarity tags, never the visitor's own figures (result_band is left out on purpose).
    var TAGS = ['band', 'choice', 'via', 'cta', 'step', 'method', 'offer', 'first_action'];
    var LEAD = /^(lead_click|review_booked|review_cta_click|video_requested|result_email_capture|report_next|report_share|report_print|sign_up)$/;
    var g0 = window.gtag;
    window.gtag = function () {
      try {
        if (arguments[0] === 'event' && arguments[1]) {
          var n = String(arguments[1]).slice(0, 60), p = arguments[2] || {};
          cl('event', n);
          for (var t = 0; t < TAGS.length; t++) if (p[TAGS[t]] != null) cl('set', TAGS[t], String(p[TAGS[t]]).slice(0, 40));
          if (LEAD.test(n)) cl('upgrade', n);
        }
      } catch (e) {}
      return g0.apply(this, arguments);
    };
    gtag = window.gtag;
  }
  // Lead events for the pixels, mirrored from GA4 lead_click and result_email_capture.
  window.gantryLead = function (kind) {
    try { if (window.lintrk && cfg.linkedinConversionId) window.lintrk('track', { conversion_id: cfg.linkedinConversionId }); } catch (e) {}
    try { if (window.fbq) window.fbq('track', 'Lead', { content_name: kind || 'lead' }); } catch (e) {}
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    var h = a ? (a.getAttribute('href') || '') : '';
    if (/^review/.test(path) && /review\.html/.test(h) && !/cal\.com/.test(h)) return;
    if (a && /cal\.com\/sayed\.r|review\.html/.test(h)) window.gantryLead('review_click');
  }, true);
})();

/* 30 Nov 2026 PageSpeed: the newsletter embed in the gate modal loads only when the modal opens (it pulled about 2.3 MB of Substack app on every tool page). */
(function () {
  function hydrate() {
    var fs = document.querySelectorAll('iframe[data-src]');
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      if (f.closest && f.closest('.hidden')) continue;
      f.src = f.getAttribute('data-src'); f.removeAttribute('data-src');
    }
  }
  function watch() {
    var g = document.getElementById('gate');
    if (!g || !window.MutationObserver) return;
    hydrate();
    new MutationObserver(hydrate).observe(g, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
