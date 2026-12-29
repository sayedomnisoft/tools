/* 29 Dec 2026: "you give notice on, your last day is" table. Same counting as calc.js (the notice date is day 1). */
(function () {
  'use strict';
  var month = document.getElementById('np27Month'), body = document.getElementById('np27Body'), cap = document.getElementById('np27Cap'), ctl = document.getElementById('np27Ctl');
  var buttons = document.querySelectorAll('#np27Sw button');
  if (!month || !body) return;
  var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var len = '1m';
  function day(y, m, d) { return new Date(Date.UTC(y, m, d)); }
  function full(a) { return D[a.getUTCDay()] + ' ' + a.getUTCDate() + ' ' + M[a.getUTCMonth()].slice(0, 3) + ' ' + a.getUTCFullYear(); }
  function end(g, code) {
    var n = parseInt(code, 10), u = code.slice(-1), y = g.getUTCFullYear(), m = g.getUTCMonth(), d = g.getUTCDate();
    if (u !== 'm') return day(y, m, d + (u === 'w' ? 7 * n : n) - 1);
    var last = day(y, m + n + 1, 0).getUTCDate();
    return d > last ? day(y, m + n, last) : day(y, m + n, d - 1);
  }
  function draw() {
    var p = month.value.split('-'), y = Number(p[0]), m = Number(p[1]) - 1, rows = '', label = '';
    var last = day(y, m + 1, 0).getUTCDate();
    for (var d = 1; d <= last; d++) { var g = day(y, m, d); rows += '<tr><td>' + full(g) + '</td><td>' + full(end(g, len)) + '</td></tr>'; }
    body.innerHTML = rows;
    Array.prototype.forEach.call(buttons, function (b) { var on = b.getAttribute('data-len') === len; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) label = b.textContent; });
    cap.textContent = label + ' notice given in ' + M[m] + ' ' + y;
  }
  var now = new Date(), key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  var keys = Array.prototype.map.call(month.options, function (o) { return o.value; });
  if (key > month.value) month.value = keys.indexOf(key) > -1 ? key : keys[keys.length - 1];
  Array.prototype.forEach.call(buttons, function (b) { b.addEventListener('click', function () { len = b.getAttribute('data-len'); draw(); }); });
  month.addEventListener('change', draw);
  ctl.hidden = false;
  draw();
})();
