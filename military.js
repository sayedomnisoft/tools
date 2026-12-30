/* Military time page: time now, converter, copy, print. HTML comes from build_military.py */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('mtIn')) return;
  var ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var words = function (n) { return n < 20 ? ONES[n] : ['twenty', 'thirty', 'forty', 'fifty'][Math.floor(n / 10) - 2] + (n % 10 ? '-' + ONES[n % 10] : ''); };
  var say = function (h, m) {
    var a = h === 0 && m === 0 ? 'zero' : h === 0 ? 'zero zero' : h < 10 ? 'zero ' + ONES[h] : words(h);
    return a + ' ' + (m === 0 ? 'hundred' : m < 10 ? 'oh ' + ONES[m] : words(m)) + ' hours';
  };
  var std = function (h, m) { return (h % 12 || 12) + ':' + pad(m) + ' ' + (h % 24 < 12 ? 'AM' : 'PM'); };
  function out(h, m, note) { return { mil: pad(h) + pad(m), std: std(h, m), say: say(h, m), dec: (h + m / 60).toFixed(2), note: note || '' }; }
  var HELP = 'Type a time such as 1625, 16:25 or 4:25 pm.';
  function read(text) {
    var bad = function (t) { return { error: t }; };
    var s = String(text).toLowerCase().replace(/\s+/g, ' ').trim();
    if (!s) return bad(HELP);
    if (s === 'noon' || s === 'midday') return out(12, 0);
    if (s === 'midnight') return out(0, 0, 'At the end of a day, midnight can be written 2400.');
    var ap = '', x = /^(.*?) ?([ap])\.? ?(m\.?)?$/.exec(s);
    if (x) { ap = x[2]; s = x[1]; }
    s = s.replace(/ ?(hours|hour|hrs|hr|h)$/, '').trim();
    var p = /^(\d{1,2}) ?[:.] ?(\d\d)$/.exec(s), h, m;
    if (p) { h = +p[1]; m = +p[2]; }
    else if (/^\d{3,4}$/.test(s)) { h = +s.slice(0, -2); m = +s.slice(-2); }
    else if (/^\d{1,2}$/.test(s)) {
      if (!ap) return bad('Is ' + s + ' in the morning or the evening? Add am or pm, or type four digits such as 0900.');
      h = +s; m = 0;
    } else return bad('Sorry, that does not look like a time. ' + HELP);
    if (m > 59) return bad('Minutes go from 00 to 59. An hour has 60 minutes, so ' + pad(m) + ' cannot be right.');
    if (ap) {
      if (h < 1 || h > 12) return bad('With am or pm the hour goes from 1 to 12. For ' + h + ', leave out am or pm.');
      return out(h % 12 + (ap === 'p' ? 12 : 0), m);
    }
    if (h === 24 && m === 0) return { mil: '2400', std: '12:00 AM', say: 'twenty-four hundred hours', dec: '24.00', note: '2400 is midnight at the end of a day. The next minute is 0001.' };
    if (h > 23) return bad('Military time runs from 0000 to 2359, and 2400 for the end of a day.');
    var note = '';
    if (!/^\d{3,4}$/.test(s) && h >= 1 && h <= 12 && s.charAt(0) !== '0') note = 'Read as ' + std(h, m) + '. For ' + std((h + 12) % 24, m) + ', add ' + (h === 12 ? 'am' : 'pm') + '.';
    return out(h, m, note);
  }
  window.mtRead = read;
  var KEYS = { mtMil: 'mil', mtStd: 'std', mtSay: 'say', mtDec: 'dec' };
  function show() {
    var r = read($('mtIn').value), msg = $('mtMsg');
    msg.textContent = r.error || r.note || 'Also try 16:25, 4:25 pm, 4 pm or 12 am.';
    msg.classList.toggle('bad', !!r.error);
    $('mtIn').setAttribute('aria-invalid', r.error ? 'true' : 'false');
    for (var id in KEYS) {
      var v = r.error ? '' : r[KEYS[id]], b = $(id + 'Cp');
      $(id).textContent = v || 'waiting';
      $(id).classList.toggle('empty', !v);
      b.setAttribute('data-copy', v); b.disabled = !v;
    }
  }
  function now() {
    var t = new Date(), h = t.getHours(), m = t.getMinutes(), el = $('mtNow');
    el.innerHTML = 'Time now<br><b>' + pad(h) + pad(m) + ' hours = ' + std(h, m) + '</b>';
  }
  $('mtIn').addEventListener('input', show);
  $('mtPrint').addEventListener('click', function () { window.print(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.mt-cp'); if (!b) return;
    var say2 = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
    if (!navigator.clipboard) return say2('No copy');
    navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () { say2('Copied'); }, function () { say2('No copy'); });
  });
  show(); now(); setInterval(now, 5000);
})();
