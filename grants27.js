/* InvoiceNow grant checker (29 Dec 2026). The 16 answers come from #grData, written by patch_grants_2026-12-29.py. */
(function () {
  'use strict';
  var box = document.getElementById('checker'), data = document.getElementById('grData');
  if (!box || !data) return;
  var R = JSON.parse(data.textContent), sent = false;
  function $(id) { return document.getElementById(id); }
  function pick(n) { var c = box.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ''; }
  function show(user) {
    var size = pick('grS'), key = size + '-' + pick('grW') + '-' + pick('grT'), r = R[key];
    if (!r) return;
    $('grA').textContent = r.a; $('grP').textContent = r.p; $('grW').textContent = r.w; $('grD').textContent = r.d; $('grB').textContent = r.b;
    $('grN').textContent = r.n; $('grN').hidden = !r.n;
    var res = box.querySelector('.gr-res');
    res.classList.toggle('no', r.a === 'S$0'); res.classList.toggle('both', !!r.p); res.classList.toggle('ask', !/^S\$/.test(r.a));
    var lk = $('grLk'); lk.textContent = '';
    r.l.forEach(function (l) {
      var a = document.createElement('a'); a.href = l[0]; a.textContent = l[1];
      if (/^https?:/.test(l[0])) { a.target = '_blank'; a.rel = 'noopener'; }
      lk.appendChild(a);
    });
    /* mark the grants this answer names in the table below */
    Array.prototype.forEach.call(document.querySelectorAll('#gt tr[data-k]'), function (tr) {
      tr.classList.toggle('hit', r.a !== 'S$0' && tr.getAttribute('data-k') === (size === 's' ? 'sme' : 'big'));
    });
    if (user && !sent && window.gtag) { sent = true; window.gtag('event', 'tool_use', { tool_name: 'invoicenow-grants', choice: key }); }
  }
  box.addEventListener('change', function () { show(true); });
  show(false);
  /* folds: a link to a folded part opens it; the software table is open on wide screens */
  function openHash() {
    var id = location.hash.slice(1), el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS' && !el.open) { el.open = true; el.scrollIntoView(); }
  }
  var sw = $('swFold');
  if (sw && window.matchMedia('(min-width: 861px)').matches) sw.open = true;
  window.addEventListener('hashchange', openHash);
  openHash();
})();
