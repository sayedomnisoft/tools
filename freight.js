/* Freight class calculator: rows, density, class, distance to the next class, copy, print. HTML comes from build_freight.py */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var list = $('frRows'); if (!list) return;
  // density from (lb per cu ft, lower value included), class
  var SCALE = [[0, 400], [1, 300], [2, 250], [4, 175], [6, 125], [8, 100], [10, 92.5], [12, 85], [15, 70], [22.5, 65], [30, 60], [35, 55], [50, 50]];
  var IN = 2.54, LB = 0.45359237, EPS = 1e-9, unit = 'us';
  var step = function (d) { var i = 0; while (i + 1 < SCALE.length && d >= SCALE[i + 1][0] - EPS) i++; return i; };
  var fmt = function (n, max) { return n.toLocaleString('en-US', { maximumFractionDigits: max == null ? 2 : max }); };
  // two decimals, more only if rounding would jump over a border
  var dens = function (d) { for (var k = 2; k < 7; k++) { var s = d.toFixed(k); if (step(+s) === step(d)) return (+s).toLocaleString('en-US', { minimumFractionDigits: k, maximumFractionDigits: k }); } return String(Math.floor(d * 1e6) / 1e6); };
  var up = function (n, p) { return Math.ceil(n * p - 1e-7) / p; };
  function val(t) {
    var s = t.trim();
    if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d*)?$|^\.\d+$/.test(s)) return NaN;
    return +s.replace(/,/g, '');
  }
  // after a unit switch the box shows a rounded number, the exact one is kept until the box is edited
  var get = function (i) { return i.getAttribute('data-shown') === i.value ? +i.getAttribute('data-exact') : val(i.value); };
  function read(li) {
    var r = {}, bad = '';
    [].forEach.call(li.querySelectorAll('input'), function (i) {
      var k = i.getAttribute('data-k'), v = get(i), ok;
      if (k === 'q') ok = v >= 1 && v <= 999 && v === Math.floor(v);
      else ok = v > 0 && v <= (k === 'k' ? 100000 : 2000) * (unit === 'si' ? (k === 'k' ? LB : IN) : 1) + EPS;
      i.classList.toggle('bad', !ok); i.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = k === 'q' ? 'How many: type a whole number from 1 to 999.' : k === 'k' ? 'Weight: type a number above 0, up to ' + (unit === 'si' ? '45,359 kg.' : '100,000 lb.') : 'Size: type numbers above 0, up to ' + (unit === 'si' ? '5,080 cm.' : '2,000 in.');
      r[k] = v;
    });
    if (bad) return { bad: bad };
    var si = unit === 'si';
    r.cu = si ? r.l * r.w * r.h / (IN * IN * IN) / 1728 : r.l * r.w * r.h / 1728;
    r.lb = si ? r.k / LB : r.k;
    r.d = r.lb / r.cu; r.s = step(r.d);
    return r;
  }
  function next(r) {
    var W = unit === 'si' ? 'kg' : 'lb', H = unit === 'si' ? 'cm' : 'in';
    if (r.s === SCALE.length - 1) return 'Class 50 is the lowest class on the scale. More weight or less height does not change it.';
    var bound = SCALE[r.s + 1][0], cls = SCALE[r.s + 1][1];
    var more = up((bound * r.cu - r.lb) * (unit === 'si' ? LB : 1), 1);
    if (more < 1) more = up((bound * r.cu - r.lb) * (unit === 'si' ? LB : 1), 100);
    var less = up(r.h - r.h * r.d / bound, 10);
    return fmt(more) + ' ' + W + ' more' + (less < r.h ? ', or ' + fmt(less, 1) + ' ' + H + ' less height,' : '') + ' would make it class ' + cls + '. Only real measurements count.';
  }
  var pl = function (n) { return fmt(n) + (n === 1 ? ' pallet' : ' pallets'); };
  function show() {
    var lis = list.children, many = lis.length > 1, rows = [], bad = '';
    [].forEach.call(lis, function (li, i) {
      var r = read(li), own = li.querySelector('.fr-own');
      li.querySelector('.fr-under').hidden = !many;
      own.textContent = r.bad ? 'Row ' + (i + 1) + ': check the red box.' : 'Class ' + SCALE[r.s][1] + ' at ' + dens(r.d) + ' lb per cu ft. ' + next(r);
      if (r.bad) bad = bad || (many ? 'Row ' + (i + 1) + '. ' : '') + r.bad; else rows.push(r);
    });
    $('frWho').textContent = many ? 'The whole shipment, by density' : (rows[0] && rows[0].q > 1 ? 'Each of these pallets, by density' : 'This pallet, by density');
    $('frAdd').disabled = lis.length >= 10;
    $('frAdd').textContent = lis.length >= 10 ? '10 rows is the most' : '+ Add another pallet size';
    $('frMsg').hidden = !bad; $('frMsg').textContent = bad; $('frCopy').disabled = !!bad;
    var marks = document.querySelectorAll('#frScale tbody tr');
    var mark = -1;
    if (bad) {
      ['frClass', 'frDens', 'frPcs', 'frWt', 'frCu'].forEach(function (id) { $(id).textContent = '...'; });
      $('frNext').textContent = ''; $('frLine').textContent = 'Fill in every box to get the line.';
    } else {
      var q = 0, lb = 0, cu = 0, wt = 0;
      rows.forEach(function (r) { q += r.q; lb += r.q * r.lb; cu += r.q * r.cu; wt += r.q * r.k; });
      var d = lb / cu, s = step(d), W = unit === 'si' ? 'kg' : 'lb', H = unit === 'si' ? 'cm' : 'in';
      mark = s;
      $('frClass').textContent = SCALE[s][1]; $('frDens').textContent = dens(d);
      $('frPcs').textContent = fmt(q); $('frWt').textContent = fmt(wt) + ' ' + W; $('frCu').textContent = fmt(cu);
      $('frNext').textContent = many ? 'Each row shows its own class above. Goods on different lines can need different classes.' : next(rows[0]);
      var parts = rows.map(function (r) {
        return pl(r.q) + ', ' + fmt(r.k) + ' ' + W + (r.q > 1 ? ' each (' + fmt(r.q * r.k) + ' ' + W + ')' : '') + ', ' + [r.l, r.w, r.h].map(function (x) { return fmt(x); }).join(' x ') + ' ' + H + ', density ' + dens(r.d) + ' lb/cu ft, class ' + SCALE[r.s][1] + ' (by density)';
      });
      $('frLine').textContent = parts.join('; ') + (many ? '; total ' + pl(q) + ', ' + fmt(wt) + ' ' + W + ', ' + fmt(cu) + ' cu ft, ' + dens(d) + ' lb/cu ft' : '');
    }
    [].forEach.call(marks, function (tr, i) { tr.className = i === mark ? 'on' : ''; });
  }
  var blank = list.children[0].cloneNode(true);
  $('frAdd').addEventListener('click', function () {
    if (list.children.length >= 10) return;
    var li = list.lastElementChild.cloneNode(true); list.appendChild(li); show(); li.querySelector('input').focus();
  });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('.fr-del'); if (!b || list.children.length < 2) return;
    b.closest('li').remove(); show(); $('frAdd').focus();
  });
  list.addEventListener('input', show);
  [].forEach.call(document.querySelectorAll('.fr-units button'), function (b) {
    b.addEventListener('click', function () {
      var to = b.getAttribute('data-unit'); if (to === unit) return;
      var si = to === 'si'; unit = to;
      [].forEach.call(list.querySelectorAll('input'), function (i) {
        var k = i.getAttribute('data-k'), v = get(i); if (k === 'q' || !(v > 0)) return;
        var f = k === 'k' ? LB : IN; var x = si ? v * f : v / f; i.value = String(Math.round(x * 100) / 100);
        i.setAttribute('data-exact', x); i.setAttribute('data-shown', i.value);
      });
      [].forEach.call(document.querySelectorAll('[data-u]'), function (x) { x.textContent = x.getAttribute('data-u') === 'w' ? (si ? 'kg' : 'lb') : (si ? 'cm' : 'in'); });
      [].forEach.call(document.querySelectorAll('.fr-units button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      show();
    });
  });
  $('frCopy').addEventListener('click', function () {
    var b = this, done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
    var pick = function () { var r = document.createRange(); r.selectNodeContents($('frLine')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); done('Marked, now copy'); };
    if (navigator.clipboard) navigator.clipboard.writeText($('frLine').textContent).then(function () { done('Copied'); }, pick); else pick();
  });
  $('frPrint').addEventListener('click', function () { window.print(); });
  window.frTest = { step: step, scale: SCALE };
  show();
})();
