/* 24 Dec 2026: "pick a job" on make-templates/. One panel per job; the paper tag travels from app to app when the panel opens. */
(function () {
  'use strict';
  var box = document.getElementById('mjobs'); if (!box) return;
  var tabs = box.querySelectorAll('.mj-tabs button'), pans = box.querySelectorAll('.mj-p'), T = [], cur = -1, page = location.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '') || 'home';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ev = function (n, p) { try { p.page = page; p.tool_name = page; p.tool_category = 'automation'; gtag('event', n, p); } catch (e) {} };
  function later(f, ms) { T.push(setTimeout(f, ms)); }
  function play(p) {
    T.forEach(clearTimeout); T = [];
    var flow = p.querySelector('.mj-flow'), ns = flow.querySelectorAll('.mj-n'), tag = flow.querySelector('.mj-tag'), F = flow.getBoundingClientRect();
    if (!F.width) return;
    if (calm || !tag.animate) { Array.prototype.forEach.call(ns, function (n) { n.classList.remove('off'); }); return; }
    Array.prototype.forEach.call(ns, function (n) { n.classList.add('off'); });
    var w = tag.offsetWidth, X = Array.prototype.map.call(ns, function (n) { var r = n.getBoundingClientRect(); return Math.max(4, Math.min(F.width - w - 4, r.left - F.left + r.width / 2 - w / 2)); });
    var step = 1150, all = step * (X.length - 1) + 1000, k = [{ transform: 'translateX(' + X[0] + 'px) scale(.7)', opacity: 0, offset: 0 }, { transform: 'translateX(' + X[0] + 'px) scale(1)', opacity: 1, offset: 350 / all }];
    later(function () { ns[0].classList.remove('off'); }, 350);
    for (var i = 1; i < X.length; i++) (function (i) {
      var a = 550 + step * (i - 1), z = a + step - 250;
      k.push({ transform: 'translateX(' + X[i - 1] + 'px) scale(1)', opacity: 1, offset: a / all }, { transform: 'translateX(' + X[i] + 'px) scale(1)', opacity: 1, offset: z / all });
      later(function () { ns[i].classList.remove('off'); }, z);
    })(i);
    k.push({ transform: 'translateX(' + X[X.length - 1] + 'px) scale(.6)', opacity: 0, offset: 1 });
    tag.animate(k, { duration: all, easing: 'ease-in-out' });
  }
  function pick(i, by) {
    if (i === cur) return play(pans[i]); cur = i;
    Array.prototype.forEach.call(tabs, function (b, n) { b.setAttribute('aria-pressed', n === i); });
    Array.prototype.forEach.call(pans, function (p, n) { p.classList.toggle('sel', n === i); });
    play(pans[i]); if (by) ev('make_job_pick', { job: pans[i].getAttribute('data-job') });
  }
  box.classList.add('on');
  Array.prototype.forEach.call(tabs, function (b, i) { b.addEventListener('click', function () { pick(i, true); }); });
  box.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-go]'); if (a) ev('make_job_open', { job: pans[cur].getAttribute('data-job'), step: a.getAttribute('data-go') }); }, true);
  var h = (location.hash || '').replace('#job-', ''), first = 0; Array.prototype.forEach.call(pans, function (p, i) { if (p.getAttribute('data-job') === h) first = i; });
  Array.prototype.forEach.call(pans, function (p, n) { p.classList.toggle('sel', n === first); });
  if (!('IntersectionObserver' in window)) pick(first); else { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); pick(first); } }, { threshold: .3 }); io.observe(box); }
})();
