/* 29 Dec 2026: due date table by term and invoice month. Same counting as calc.js: day 1 is the day after the invoice date. */
(function () {
  'use strict';
  var term = document.getElementById('dt27Term'), month = document.getElementById('dt27Month'), body = document.getElementById('dt27Body'), cap = document.getElementById('dt27Cap'), ctl = document.getElementById('dt27Ctl');
  if (!term || !month || !body) return;
  var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function day(y, m, d) { return new Date(Date.UTC(y, m, d)); }
  function plus(a, n) { return day(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() + n); }
  function monthEnd(a) { return day(a.getUTCFullYear(), a.getUTCMonth() + 1, 0); }
  function short(a) { return a.getUTCDate() + ' ' + M[a.getUTCMonth()].slice(0, 3); }
  function full(a) { return D[a.getUTCDay()] + ' ' + short(a) + ' ' + a.getUTCFullYear(); }
  function due(i, t) { return t === 'eom30' ? plus(monthEnd(i), 30) : t === 'then' ? monthEnd(plus(i, 30)) : plus(i, Number(t)); }
  function draw() {
    var p = month.value.split('-'), y = Number(p[0]), m = Number(p[1]) - 1, t = term.value, rows = '';
    var last = day(y, m + 1, 0).getUTCDate();
    for (var d = 1; d <= last; d++) {
      var i = day(y, m, d), u = due(i, t);
      rows += '<tr><td>' + short(i) + '</td><td>' + full(u) + '</td><td>' + full(plus(u, 1)) + '</td></tr>';
    }
    body.innerHTML = rows;
    cap.textContent = term.options[term.selectedIndex].getAttribute('data-cap') + ', invoices dated in ' + M[m] + ' ' + y;
  }
  var now = new Date(), key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  var keys = Array.prototype.map.call(month.options, function (o) { return o.value; });
  if (key > month.value) month.value = keys.indexOf(key) > -1 ? key : keys[keys.length - 1];
  term.addEventListener('change', draw);
  month.addEventListener('change', draw);
  ctl.hidden = false;
  draw();
})();
