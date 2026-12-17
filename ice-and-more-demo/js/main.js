/* Ice & More – kleine Helfer. Kein Tracking, keine Cookies, keine externen Anfragen. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobiles Menü ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  /* ---------- Sanftes Einblenden beim Scrollen ---------- */
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Spendensumme hochzählen ---------- */
  var counter = document.querySelector('[data-count]');
  if (counter && 'IntersectionObserver' in window && !reduceMotion) {
    var target = parseInt(counter.getAttribute('data-count'), 10);
    var fmt = function (n) { return n.toLocaleString('de-DE') + '\u00a0€'; };
    var started = false;
    var co = new IntersectionObserver(function (entries) {
      if (started || !entries[0].isIntersecting) return;
      started = true; co.disconnect();
      var t0 = null, dur = 1800;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        counter.textContent = fmt(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step); else counter.textContent = fmt(target);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    co.observe(counter);
  }
})();
