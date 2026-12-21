/* CYBEROMEGA ADMIN - UI ENHANCEMENTS (presentation only; does not touch admin logic) */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Show / hide password */
  const pw = $('#loginPassword');
  if (pw) {
    const wrap = document.createElement('div');
    wrap.className = 'pw-wrap';
    pw.parentNode.insertBefore(wrap, pw);
    wrap.appendChild(pw);
    const eye = document.createElement('button');
    eye.type = 'button';
    eye.className = 'pw-toggle';
    eye.setAttribute('aria-label', 'Show password');
    eye.innerHTML = '<i class="bi bi-eye"></i>';
    wrap.appendChild(eye);
    eye.addEventListener('click', () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      eye.innerHTML = '<i class="bi bi-eye' + (show ? '-slash' : '') + '"></i>';
    });
  }

  /* Mobile sidebar toggle */
  const sidebar = $('.sidebar');
  const topbar = $('.topbar');
  if (sidebar && topbar) {
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-btn';
    btn.setAttribute('aria-label', 'Open menu');
    btn.innerHTML = '<i class="bi bi-list"></i>';

    const first = topbar.firstElementChild;
    const left = document.createElement('div');
    left.className = 'topbar-left';
    topbar.insertBefore(left, first);
    left.append(btn, first);

    const setOpen = open => {
      sidebar.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
    };
    btn.addEventListener('click', () => setOpen(!sidebar.classList.contains('open')));
    overlay.addEventListener('click', () => setOpen(false));
    sidebar.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    window.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 991) setOpen(false); });
  }

  /* Active sidebar link while scrolling */
  const links = $$('.sidebar a[href^="#"]').filter(a => a.getAttribute('href').length > 1);
  const setActive = id => links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
  setActive('dashboard');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: '-30% 0px -60% 0px' });
    links.forEach(a => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });
  }

  /* Table labels (for mobile cards) + status badges */
  const statusClass = t => /inactive|sold|rejected|expired/i.test(t) ? 'is-inactive' : /pending/i.test(t) ? 'is-pending' : 'is-active';
  function enhance(tbody) {
    const heads = $$('th', tbody.closest('table')).map(h => h.textContent.trim());
    $$('tr', tbody).forEach(tr => {
      [...tr.children].forEach((td, i) => {
        if (td.hasAttribute('colspan')) return;
        if (!td.dataset.label && heads[i]) td.dataset.label = heads[i];
        const isStatus = td.classList.contains('status-active') || td.classList.contains('text-danger');
        if (isStatus && !td.querySelector('.badge-status')) {
          const text = td.textContent.trim();
          const badge = document.createElement('span');
          badge.className = 'badge-status ' + statusClass(text);
          badge.textContent = text;
          td.textContent = '';
          td.appendChild(badge);
        }
      });
    });
  }
  ['propertiesTable', 'areasTable'].forEach(id => {
    const tbody = document.getElementById(id);
    if (!tbody) return;
    new MutationObserver(() => enhance(tbody)).observe(tbody, { childList: true });
    enhance(tbody);
  });
})();