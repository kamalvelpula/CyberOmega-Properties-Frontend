/* CYBEROMEGA - REDESIGN LAYER: live stats + areas marquee (script.js is NOT modified)
   Load order: script.js -> features.js -> redesign.js -> enhancements.js */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- count-up numbers ---- */
  function run(el) {
    const to = Number(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    if (reduce) { el.textContent = to + suffix; return; }
    const t0 = performance.now(), dur = 1400;
    (function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.dataset.vis = '1'; run(e.target); io.unobserve(e.target); }
      }), { threshold: 0.4 })
    : null;
  document.querySelectorAll('.stat-num').forEach(el => { if (io) io.observe(el); else run(el); });

  function setStat(id, n) {
    const el = document.getElementById(id);
    if (!el) return;
    el.dataset.count = n;
    if (el.dataset.vis || !io) run(el);
  }

  /* ---- areas marquee ---- */
  function buildMarquee(names) {
    const track = $('#areaTrack');
    if (!track || !names.length) return;
    let list = names.slice();
    while (list.length < 8) list = list.concat(names);
    track.textContent = '';
    for (let round = 0; round < 2; round++) {          // two identical halves = seamless loop
      list.forEach(n => {
        const s = document.createElement('span');
        s.textContent = n;
        track.appendChild(s);
      });
    }
  }

  /* ---- hook into the existing loaders without editing script.js ---- */
  if (typeof window.loadProperties === 'function') {
    const orig = window.loadProperties;
    window.loadProperties = async function () {
      const result = await orig.apply(this, arguments);
      try { if (Array.isArray(properties)) setStat('statListings', properties.length); } catch (e) {}
      return result;
    };
  }
  if (typeof window.loadAreas === 'function') {
    const orig = window.loadAreas;
    window.loadAreas = function () {
      const result = orig.apply(this, arguments);
      try {
        const live = areas.filter(a => a.active !== false);
        setStat('statAreas', live.length);
        buildMarquee([...new Set(live.map(a => a.areaName).filter(Boolean))]);
      } catch (e) {}
      return result;
    };
  }
})();