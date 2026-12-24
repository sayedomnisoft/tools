/* 24 Dec 2026: "six customers write at once" demo. One phone against a shared inbox. Plain arithmetic: wait = ceil(n / people) x minutes. Not a picture of WATI. */
(function () {
  'use strict';
  var box = document.getElementById('wdemo'); if (!box) return;
  var PEOPLE = [['Aisha', 'Is this still in stock?'], ['Mr Tan', 'How much for 20 pieces?'], ['Priya', 'Can you deliver tomorrow?'], ['Daniel', 'Can I change to size M?'], ['Mdm Lim', 'My order is not here yet'], ['Faizal', 'Are you open on Sunday?'], ['Grace', 'Do you have it in blue?'], ['Kumar', 'Can I pay by PayNow?']];
  var STAFF = ['Mei', 'Ben', 'Raj', 'Siti', 'Jun', 'Anna'], page = location.pathname.replace(/^\/+|\.html$|\/+$/g, '');
  var V = { n: 6, m: 10, p: 3 }, mode = 'phone', raf = 0, touched = false, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, MS = 115;
  var q = function (s) { return box.querySelector(s); }, list = q('.wd-rows'), end = q('.wd-end'), clock = q('.wd-clock');
  var ev = function (n, p) { try { p.page = page; gtag('event', n, p); } catch (e) {} };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  var last = function () { return Math.ceil(V.n / (mode === 'phone' ? 1 : V.p)) * V.m; };
  function rows() {
    list.textContent = '';
    for (var i = 0; i < V.n; i++) {
      var li = el('li'), t = el('span', 'wd-t'); t.appendChild(el('b', '', PEOPLE[i][0])); t.appendChild(el('span', '', PEOPLE[i][1]));
      li.appendChild(el('i', 'wd-a a' + (i % 4), PEOPLE[i][0].replace(/^(Mr|Mdm) /, '')[0])); li.appendChild(t); li.appendChild(el('span', 'wd-s')); list.appendChild(li);
    }
  }
  function paint(min) {
    var staff = mode === 'phone' ? 1 : V.p, h = Math.floor(min);
    clock.textContent = (11 + Math.floor(h / 60)) + ':' + ('0' + h % 60).slice(-2);
    Array.prototype.forEach.call(list.children, function (li, i) {
      var turn = Math.floor(i / staff), a = turn * V.m, z = a + V.m, who = mode === 'phone' ? 'Ben' : STAFF[i % staff], s = li.lastChild, c, x;
      if (min >= z) { c = 'done' + (z > 40 ? ' late' : z > 20 ? ' slow' : ''); x = (innerWidth < 560 ? 'After ' : 'Answered after ') + z + ' min'; } else if (min >= a) { c = 'now'; x = who + ' is replying'; } else { c = 'wait' + (h >= 40 ? ' w3' : h >= 20 ? ' w2' : ''); x = 'Waiting ' + h + ' min'; }
      if (li.className !== c) li.className = c; if (s.textContent !== x) s.textContent = x;
    });
  }
  function finish() {
    paint(1e6); clock.textContent = (11 + Math.floor(last() / 60)) + ':' + ('0' + last() % 60).slice(-2); end.textContent = '';
    end.appendChild(el('b', '', mode === 'phone' ? 'One phone: the last customer waits ' + last() + ' minutes.' : V.p === 1 ? 'Only one person replying: still ' + last() + ' minutes.' : 'Shared inbox, ' + V.p + ' people: the last one waits ' + last() + ' minutes.'));
    if (mode === 'phone') { var b = el('button', 'wd-next', 'Now try a shared inbox'); b.type = 'button'; b.onclick = function () { touch('next'); set('team'); }; end.appendChild(b); }
    else {
      end.appendChild(el('span', '', V.p === 1 ? 'A shared inbox only helps when two or more people reply.' : 'And you can see who answered whom.'));
      var href = document.body.getAttribute('data-aff');
      if (V.p > 1 && href) { var a = el('a', 'wd-next', 'Try it free for 7 days'); a.href = href; a.target = '_blank'; a.rel = 'sponsored noopener'; a.setAttribute('data-cta', 'demo-end'); end.appendChild(a); }
    }
    ev('wati_demo_end', { mode: mode, last: last() });
  }
  function play() {
    cancelAnimationFrame(raf); rows(); end.textContent = ''; end.appendChild(el('span', '', 'Saturday, 11:00. ' + V.n + ' customers write at the same time.'));
    if (calm) return finish();
    var t0 = 0, L = last(); paint(0);
    raf = requestAnimationFrame(function step(t) { t0 = t0 || t; var m = (t - t0) / MS; if (m >= L) return finish(); paint(m); raf = requestAnimationFrame(step); });
  }
  function set(m) { mode = m; Array.prototype.forEach.call(box.querySelectorAll('[data-m]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === m); }); play(); }
  function touch(how) { if (!touched) { touched = true; ev('wati_demo_play', { how: how }); } }
  Array.prototype.forEach.call(box.querySelectorAll('[data-m]'), function (b) { b.onclick = function () { touch('switch'); set(b.getAttribute('data-m')); }; });
  Array.prototype.forEach.call(box.querySelectorAll('[data-k]'), function (b) {
    b.onclick = function () { var k = b.getAttribute('data-k'), d = +b.getAttribute('data-d'), lim = { n: [2, 8], m: [2, 20], p: [1, 6] }[k], v = Math.max(lim[0], Math.min(lim[1], V[k] + d)); if (v === V[k]) return; V[k] = v; q('[data-v="' + k + '"]').textContent = v; touch('numbers'); if (k === 'p' && mode === 'phone') return set('team'); play(); };
  });
  rows(); paint(0);
  if (!('IntersectionObserver' in window)) play(); else { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .45 }); io.observe(list); }
})();
