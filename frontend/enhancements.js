/* CYBEROMEGA - UI ENHANCEMENTS (presentation only; does not touch script.js logic) */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Dark mode ---------- */
  const nav = $('.main-navbar');
  const cta = $('.post-nav-btn');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'theme-toggle';
  toggle.setAttribute('aria-label', 'Toggle dark mode');
  toggle.innerHTML = '<i class="bi bi-moon-stars-fill"></i>';
  if (cta) cta.before(toggle);

  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    root.setAttribute('data-bs-theme', t);
    const icon = $('i', toggle);
    if (icon) icon.className = t === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0b1411' : '#123f32';
  }
  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    store.set('co-theme', next);
  });

  /* ---------- Floating buttons + progress bar ---------- */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);

  const stack = document.createElement('div');
  stack.className = 'float-stack';
  stack.innerHTML =
    '<button type="button" class="float-btn float-top" aria-label="Back to top"><i class="bi bi-arrow-up"></i></button>' +
    '<a class="float-btn float-whatsapp" href="https://wa.me/919966378413?text=Hi%20CyberOmega%2C%20I%20am%20interested%20in%20a%20property." target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><i class="bi bi-whatsapp"></i></a>';
  document.body.appendChild(stack);
  const topBtn = $('.float-top', stack);
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const h = root.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle('scrolled', y > 30);
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    topBtn.classList.toggle('show', y > 600);
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Gentle reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;

  function reveal(el, i) {
    if (!io || !el || el.dataset.rv) return;
    el.dataset.rv = '1';
    el.classList.add('reveal');
    el.style.setProperty('--i', i % 6);
    io.observe(el);
  }

  const targets = '.section-heading,.properties-heading,.post-property-heading,.trust-item,.category-card,' +
    '.why-card,.testimonial-card,.property-form-card,.about-image-wrapper,.about-section .col-lg-6:last-child,' +
    '.contact-wrapper,.contact-detail-card,.map-frame';
  $$(targets).forEach(el => {
    const col = el.closest('[class*="col-"]');
    const t = col && !el.matches('.section-heading') ? col : el;
    reveal(t, [...t.parentElement.children].indexOf(t));
  });

  /* ---------- Skeleton loading + reveal for dynamic cards ---------- */
  const SK = '<div class="col-md-6 col-lg-4"><div class="skeleton-card"><div class="sk sk-img"></div>' +
    '<div class="sk sk-line"></div><div class="sk sk-line w60"></div><div class="sk sk-line w40"></div>' +
    '<div class="sk sk-btn"></div></div></div>';

  ['adsContainer', 'featuredAdsContainer'].forEach(id => {
    const box = document.getElementById(id);
    if (!box) return;
    const handle = () => {
      if (box.querySelector('.spinner-border') && !box.querySelector('.skeleton-card')) {
        box.innerHTML = SK.repeat(3);
        return;
      }
      [...box.children].forEach((col, i) => { if ($('.property-card', col)) reveal(col, i); });
    };
    new MutationObserver(handle).observe(box, { childList: true });
    handle();
  });

  /* ---------- Nav scroll-spy + close mobile menu on click ---------- */
  const links = $$('.main-navbar .nav-link');
  const map = new Map(links.map(a => [a.getAttribute('href'), a]));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
      const a = e.isIntersecting && map.get('#' + e.target.id);
      if (a) { links.forEach(l => l.classList.remove('active')); a.classList.add('active'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });
  }
  const collapse = $('#mainNavbar');
  $$('.main-navbar a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    if (collapse && collapse.classList.contains('show') && window.bootstrap) {
      bootstrap.Collapse.getOrCreateInstance(collapse).hide();
    }
  }));
})();

/* ANIMATED BACKGROUNDS - floating property icons + drifting glows in every section */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ICONS = ['house-door', 'buildings', 'key', 'geo-alt', 'building', 'house-heart', 'shop', 'map', 'door-open', 'signpost-2'];
  const count = window.matchMedia('(max-width: 767px)').matches ? 6 : 11;
  const sections = document.querySelectorAll(
    '.hero-section,.featured-properties-section,.properties-section,.categories-section,' +
    '.post-property-section,.about-section,.why-choose-section,.testimonials-section,.map-section,.contact-section');

  /* animate only the sections currently on screen */
  const watcher = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => {
        const fx = e.target.querySelector(':scope > .bg-fx');
        if (fx) fx.classList.toggle('paused', !e.isIntersecting);
      }))
    : null;

  sections.forEach(section => {
    section.classList.add('has-bgfx');
    const fx = document.createElement('div');
    fx.className = 'bg-fx' + (watcher ? ' paused' : '');
    fx.setAttribute('aria-hidden', 'true');
    let html = '<span class="blob b1"></span><span class="blob b2"></span>';
    for (let i = 0; i < count; i++) {
      const r = Math.random;
      html += '<i class="bi bi-' + ICONS[Math.floor(r() * ICONS.length)] + ' fx-icon' + (r() > 0.6 ? ' gold' : '') + '" style="' +
        'left:' + (r() * 94).toFixed(1) + '%;top:' + (r() * 85 + 5).toFixed(1) + '%;' +
        'font-size:' + Math.round(22 + r() * 34) + 'px;' +
        '--d:' + (16 + r() * 16).toFixed(1) + 's;--dl:-' + (r() * 20).toFixed(1) + 's;' +
        '--o:' + (0.10 + r() * 0.12).toFixed(2) + ';' +
        '--x:' + Math.round(r() * 80 - 40) + 'px;--r:' + Math.round(r() * 80 - 40) + 'deg"></i>';
    }
    fx.innerHTML = html;
    section.prepend(fx);
    if (watcher) watcher.observe(section);
  });
})();

/* CINEMATIC 3D INTRO - rings + flipping logo letters, then two doors swing open */
(function () {
  'use strict';
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.add('intro-done'); return; }

  const letters = 'CYBEROMEGA'.split('')
    .map((c, i) => '<span style="--i:' + i + '">' + c + '</span>').join('') + '<span style="--i:10">.</span>';

  let dots = '';
  for (let i = 0; i < 26; i++) {
    const r = Math.random;
    dots += '<i class="intro-dot" style="left:' + (r() * 100).toFixed(1) + '%;--s:' + Math.round(2 + r() * 4) +
      'px;--d:' + (4 + r() * 4).toFixed(1) + 's;--dl:-' + (r() * 6).toFixed(1) + 's"></i>';
  }

  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<div class="intro-door intro-door-l"></div><div class="intro-door intro-door-r"></div>' +
    '<div class="intro-stage"><div class="intro-floor"></div>' + dots +
    '<div class="intro-orbit"><span class="ring r1"></span><span class="ring r2"></span><span class="ring r3"></span><i class="bi bi-buildings-fill"></i></div>' +
    '<div class="intro-title">' + letters + '</div>' +
    '<p class="intro-sub">YOUR PROPERTY, YOUR FUTURE</p>' +
    '<div class="intro-bar"><span></span></div></div>' +
    '<button type="button" class="intro-skip">Skip intro</button>';

  document.body.appendChild(el);
  root.classList.add('intro-lock');

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    el.remove();
    root.classList.remove('intro-lock');
    root.classList.add('intro-done');
    window.dispatchEvent(new Event('scroll'));
  }
  const timer = setTimeout(finish, 4700);
  el.querySelector('.intro-skip').addEventListener('click', () => {
    clearTimeout(timer);
    el.classList.add('skipping');
    setTimeout(finish, 450);
  });
})();

/* ============ FULL-SITE 3D ============ */
(function () {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- 1. 3D extruded CYBEROMEGA name in the hero ---- */
  const visual = document.querySelector('.hero-visual');
  if (visual) {
    const word = 'CYBEROMEGA', LAYERS = 14;
    let letters = '';
    [...word].forEach((ch, li) => {
      let layers = '<span class="n3d-size">' + ch + '</span>';
      for (let k = LAYERS; k >= 0; k--) {
        layers += '<span class="n3d-layer' + (k === 0 ? ' front' : '') + '" style="--k:' + k + '" aria-hidden="true">' + ch + '</span>';
      }
      letters += '<span class="n3d-letter" style="--li:' + li + '">' + layers + '</span>';
    });
    const wrap = document.createElement('div');
    wrap.className = 'name3d';
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', 'CyberOmega Properties');
    wrap.innerHTML = '<div class="name3d-inner"><div class="n3d-word">' + letters + '</div><div class="n3d-sub">P R O P E R T I E S</div></div>';
    visual.prepend(wrap);
    root.classList.add('has-name3d');

    if (fine && !reduce) {
      const hero = document.querySelector('.hero-section') || visual;
      const inner = wrap.firstElementChild;
      let raf = 0;
      hero.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          inner.style.setProperty('--nry', (-10 + nx * 26).toFixed(1) + 'deg');
          inner.style.setProperty('--nrx', (8 - ny * 16).toFixed(1) + 'deg');
        });
      });
      hero.addEventListener('pointerleave', () => {
        inner.style.setProperty('--nry', '-10deg');
        inner.style.setProperty('--nrx', '8deg');
      });
    }
  }

  if (reduce) return;

  /* ---- 2. hero depth parallax on scroll ---- */
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      root.style.setProperty('--sy', Math.min(window.scrollY, 900));
      ticking = false;
    });
  }, { passive: true });

  /* ---- 3. mouse-driven 3D tilt on all cards (works for cards added later too) ---- */
  if (!fine) return;
  const SEL = '.property-card,.category-card,.why-card,.testimonial-card,.trust-item,.contact-detail-card';
  let current = null, raf = 0, last = null;

  function clear(el) {
    if (!el) return;
    el.style.transform = '';
    el.style.transition = '';
  }
  function apply() {
    raf = 0;
    if (!current || !last) return;
    const r = current.getBoundingClientRect();
    const px = (last.clientX - r.left) / r.width - 0.5;
    const py = (last.clientY - r.top) / r.height - 0.5;
    current.style.transform =
      'perspective(900px) rotateX(' + (-py * 9).toFixed(2) + 'deg) rotateY(' + (px * 11).toFixed(2) +
      'deg) translateY(-8px) scale(1.015)';
  }
  document.addEventListener('pointermove', e => {
    const card = e.target.closest ? e.target.closest(SEL) : null;
    if (card !== current) {
      clear(current);
      current = card;
      if (current) current.style.transition = 'transform .12s ease-out, box-shadow .45s ease, border-color .3s ease';
    }
    last = e;
    if (current && !raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { clear(current); current = null; }, true);
  window.addEventListener('blur', () => { clear(current); current = null; });
})();