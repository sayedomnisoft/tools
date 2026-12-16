/* 16 Dec 2026: our own test browsers and screens must not count as visitors. Internal when navigator.webdriver is true,
   the host is localhost or 127.0.0.1, or localStorage gantry_internal is "1" (?internal=1 sets it, ?internal=0 clears it).
   Then GA4 is switched off for this page and the Clarity and LinkedIn ids are emptied below. Never throws. */
(function () {
  var internal = false;
  try {
    var q = /[?&]internal=([01])(&|$)/.exec(location.search);
    if (q) { try { if (q[1] === '1') localStorage.setItem('gantry_internal', '1'); else localStorage.removeItem('gantry_internal'); } catch (e) {} }
    var flag = false; try { flag = localStorage.getItem('gantry_internal') === '1'; } catch (e) {}
    internal = !!(navigator.webdriver || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || flag);
    if (internal) window['ga-disable-G-EW5Y0JHSF9'] = true;
  } catch (e) {}
  window.__gantryInternal = internal;
})();
/* tools.gantry.work site config. Edit the IDs here; nothing fires until an ID is filled in.
   Where to get each one:
   - linkedinPartnerId: LinkedIn Campaign Manager > Measure > Insight Tag > "I will install the tag myself" > the partner id in _linkedin_partner_id.
   - linkedinConversionId: Campaign Manager > Measure > Conversion tracking > "Book a call click" (event-specific, created 30 Oct 2026); fires on cal.com / review.html clicks via gantryLead().
   - metaPixelId: Meta Events Manager > Data sources > your Pixel > Settings > Pixel ID.
   - visitorId: company-level visitor identification. provider 'leadfeeder' needs the Leadfeeder/Dealfront tracker id (Settings > Tracking script, the id in ldfdr(...)); provider 'snitcher' needs the Snitcher site id (Install > the id in the snippet).
   - captureForm: the Tally form used by "Email me this result" (hidden fields tool, result, page).
   - checked: default "figures last checked" date shown in the trust strip; pages can override with <meta name="gantry-checked" content="YYYY-MM-DD">. */
window.GANTRY_CFG = {
  linkedinPartnerId: '9947994',
  linkedinConversionId: 30232532,
  metaPixelId: '',
  // Microsoft Clarity project id for tools.gantry.work (Clarity > Settings > Overview > Project ID). Added 7 Dec 2026.
  clarityId: 'zp6a9g3vt5',
  visitorId: { provider: '', id: '' },
  captureForm: 'X55QDY',
  checked: '2026-10-28',
  calLink: 'https://cal.com/sayed.r/20min'
};

try {
  if (window.__gantryInternal) { window.GANTRY_CFG.clarityId = ''; window.GANTRY_CFG.linkedinPartnerId = ''; window.GANTRY_CFG.linkedinConversionId = ''; }
} catch (e) {}
