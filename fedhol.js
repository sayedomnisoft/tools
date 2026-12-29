/* Federal holidays 2027: next day off, copy the list, print. HTML comes from build_fedhol.py */
(function () {
  var el = document.getElementById('fhData'); if (!el) return;
  var D = JSON.parse(el.textContent), next = document.getElementById('fhNext');
  var DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  var MON = 'January February March April May June July August September October November December'.split(' ');
  var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), hit = null;
  for (var i = 0; i < D.next.length && !hit; i++) {
    var p = D.next[i][0].split('-'), t = Date.UTC(+p[0], p[1] - 1, +p[2]);
    if (t >= today) hit = { t: t, iso: D.next[i][0], name: D.next[i][1] };
  }
  if (hit) {
    var d = new Date(hit.t), n = Math.round((hit.t - today) / 864e5);
    var when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
    next.textContent = 'Next: ';
    var b = document.createElement('b'); b.textContent = hit.name; next.appendChild(b);
    next.appendChild(document.createTextNode(', ' + DAY[d.getUTCDay()] + ', ' + MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear() + ', ' + when + '.'));
    var row = document.querySelector('.fh-main tr[data-d="' + hit.iso + '"]'); if (row) row.className = 'fh-nx';
  } else next.hidden = true;
  var copy = document.getElementById('fhCopy'), timer;
  function say(t) { copy.textContent = t; clearTimeout(timer); timer = setTimeout(function () { copy.textContent = 'Copy the list'; }, 2500); }
  copy.addEventListener('click', function () {
    var fail = function () { say('Copy did not work'); };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(D.copy).then(function () { say('Copied'); }, fail);
  });
  document.getElementById('fhPrint').addEventListener('click', function () { window.print(); });
})();
