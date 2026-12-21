/* CYBEROMEGA - FEATURES (presentation layer; script.js is NOT modified)
   1. WhatsApp / Call / EMI / Share bar in the property details modal
   2. Extra filters + sorting for the properties list
   3. EMI calculator section
   Load order: script.js -> features.js -> enhancements.js */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PHONE = '9966378413';
  const WA = '919966378413';
  const inr = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');

  function parsePrice(text) {                      // "₹45.00 L" -> 4500000
    const m = String(text).replace(/,/g, '').match(/([\d.]+)\s*(Cr|L)?/i);
    if (!m) return 0;
    let v = parseFloat(m[1]);
    if (/^cr$/i.test(m[2] || '')) v *= 1e7;
    else if (/^l$/i.test(m[2] || '')) v *= 1e5;
    return v;
  }

  /* =====================================================
     2. FILTERS + SORTING (wraps displayProperties, so script.js stays untouched)
  ===================================================== */
  const state = { listing: '', min: 0, max: 0, beds: 0, sort: '' };

  function applyExtra(list) {
    let out = list.filter(p => {
      const price = Number(p.price) || 0;
      if (state.listing && (p.listingType || 'For Sale') !== state.listing) return false;
      if (state.min && price < state.min) return false;
      if (state.max && price > state.max) return false;
      if (state.beds) {
        const b = Number(p.bedrooms) || 0;
        if (state.beds === 4 ? b < 4 : b !== state.beds) return false;
      }
      return true;
    });
    const sorters = {
      new: (a, b) => (b.id || 0) - (a.id || 0),
      pasc: (a, b) => (a.price || 0) - (b.price || 0),
      pdesc: (a, b) => (b.price || 0) - (a.price || 0),
      area: (a, b) => (b.areaSqft || 0) - (a.areaSqft || 0)
    };
    if (sorters[state.sort]) out = out.slice().sort(sorters[state.sort]);
    return out;
  }

  const counter = () => $('#resultCount');
  if (typeof window.displayProperties === 'function') {
    const original = window.displayProperties;
    window.displayProperties = function (list) {
      const out = applyExtra(list || []);
      if (counter()) counter().textContent = 'Showing ' + out.length + (out.length === 1 ? ' property' : ' properties');
      return original.call(this, out);
    };
  }

  function rerender() {
    try {
      if (typeof filterProperties === 'function' && typeof properties !== 'undefined' && properties.length) filterProperties();
    } catch (e) { console.error(e); }
  }

  const adsBox = $('#adsContainer');
  if (adsBox) {
    const label = n => n >= 1e7 ? '₹' + n / 1e7 + ' Cr' : n >= 1e5 ? '₹' + n / 1e5 + ' L' : '₹' + n / 1e3 + 'K';
    const steps = [10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000, 20000000, 50000000];
    const opts = any => '<option value="0">' + any + '</option>' + steps.map(n => '<option value="' + n + '">' + label(n) + '</option>').join('');
    const bar = document.createElement('div');
    bar.className = 'filter-bar';
    bar.innerHTML =
      '<div class="filter-group"><span class="filter-title">LISTING</span><div class="seg" id="fListing">' +
        '<button type="button" class="active" data-v="">All</button><button type="button" data-v="For Sale">For Sale</button><button type="button" data-v="For Rent">For Rent</button></div></div>' +
      '<div class="filter-group"><label for="fMin">MIN PRICE</label><select id="fMin" class="form-select form-select-sm">' + opts('Any') + '</select></div>' +
      '<div class="filter-group"><label for="fMax">MAX PRICE</label><select id="fMax" class="form-select form-select-sm">' + opts('Any') + '</select></div>' +
      '<div class="filter-group"><label for="fBeds">BEDROOMS</label><select id="fBeds" class="form-select form-select-sm">' +
        '<option value="0">Any</option><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK</option><option value="4">4+ BHK</option></select></div>' +
      '<div class="filter-group"><label for="fSort">SORT BY</label><select id="fSort" class="form-select form-select-sm">' +
        '<option value="">Default</option><option value="new">Newest first</option><option value="pasc">Price: Low to High</option><option value="pdesc">Price: High to Low</option><option value="area">Largest area</option></select></div>' +
      '<div class="filter-meta"><span class="result-count" id="resultCount" aria-live="polite"></span>' +
        '<button type="button" class="filter-reset" id="fReset"><i class="bi bi-arrow-counterclockwise"></i> Reset</button></div>';
    adsBox.before(bar);

    $('#fListing').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('#fListing button').forEach(x => x.classList.toggle('active', x === b));
      state.listing = b.dataset.v;
      rerender();
    });
    $('#fMin').addEventListener('change', e => { state.min = Number(e.target.value); rerender(); });
    $('#fMax').addEventListener('change', e => { state.max = Number(e.target.value); rerender(); });
    $('#fBeds').addEventListener('change', e => { state.beds = Number(e.target.value); rerender(); });
    $('#fSort').addEventListener('change', e => { state.sort = e.target.value; rerender(); });
    $('#fReset').addEventListener('click', () => {
      Object.assign(state, { listing: '', min: 0, max: 0, beds: 0, sort: '' });
      $$('#fListing button').forEach((x, i) => x.classList.toggle('active', i === 0));
      ['fMin', 'fMax', 'fBeds'].forEach(id => { $('#' + id).value = '0'; });
      $('#fSort').value = '';
      ['searchInput', 'propertyType', 'areaFilter'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      rerender();
    });
  }

  /* =====================================================
     3. EMI CALCULATOR SECTION
  ===================================================== */
  const anchor = $('#post-property');
  if (anchor) {
    const field = (label, id, min, max, step, val, unit) => {
      const pre = unit === '₹' ? '<span class="emi-unit">₹</span>' : '';
      const post = unit === '₹' ? '' : '<span class="emi-unit">' + unit + '</span>';
      return '<div class="emi-field"><div class="emi-field-head"><label class="form-label" for="emi-' + id + '-n">' + label + '</label>' +
        '<div class="emi-input-wrap">' + pre + '<input type="number" class="form-control emi-num" id="emi-' + id + '-n" min="' + min + '" max="' + max +
        '" step="' + step + '" value="' + val + '" inputmode="decimal">' + post + '</div></div>' +
        '<input type="range" class="emi-range" id="emi-' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '" aria-label="' + label + '"></div>';
    };
    const sec = document.createElement('section');
    /* "why-choose-section" is reused only to inherit the section background + animated background layer */
    sec.className = 'emi-section why-choose-section section-padding';
    sec.id = 'emi';
    sec.innerHTML =
      '<div class="container"><div class="section-heading text-center mb-5">' +
        '<span class="section-tag">PLAN YOUR PURCHASE</span><h2>EMI <span>CALCULATOR.</span></h2>' +
        '<p>Estimate your monthly home loan instalment in seconds.</p></div>' +
      '<div class="emi-grid"><div class="property-form-card emi-card">' +
        field('Property Price', 'price', 500000, 100000000, 100000, 5000000, '₹') +
        field('Down Payment', 'down', 0, 90, 1, 20, '%') +
        field('Interest Rate (per year)', 'rate', 5, 18, 0.1, 8.5, '%') +
        field('Loan Tenure', 'years', 1, 30, 1, 20, 'years') +
      '</div><div class="emi-result" id="emiResult">' +
        '<span class="emi-label">YOUR MONTHLY EMI</span>' +
        '<div class="emi-monthly"><span id="emiMonthly">₹0</span><small>/ month</small></div>' +
        '<div class="emi-donut"><div class="emi-hole"><strong id="emiIntPct">0%</strong><small>interest</small></div></div>' +
        '<ul class="emi-legend">' +
          '<li><span class="dot dot-gold"></span>Loan amount<b id="emiLoan"></b></li>' +
          '<li><span class="dot dot-light"></span>Total interest<b id="emiInterest"></b></li>' +
          '<li>Down payment<b id="emiDown"></b></li>' +
          '<li class="emi-total">Total payable<b id="emiTotal"></b></li></ul>' +
        '<a class="btn contact-btn emi-cta" id="emiCta" href="https://wa.me/' + WA + '" target="_blank" rel="noopener noreferrer"><i class="bi bi-whatsapp me-2"></i>Get loan assistance</a>' +
        '<p class="emi-note">Indicative figures only. Actual EMI depends on your bank or lender.</p>' +
      '</div></div></div>';
    anchor.before(sec);

    const ids = ['price', 'down', 'rate', 'years'];
    const num = id => $('#emi-' + id + '-n');
    const rng = id => $('#emi-' + id);
    const val = id => parseFloat(num(id).value) || 0;
    const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };

    function calc() {
      const price = Math.max(val('price'), 0);
      const downPct = Math.min(Math.max(val('down'), 0), 90);
      const rate = Math.min(Math.max(val('rate'), 0), 30);
      const years = Math.min(Math.max(val('years'), 1), 40);
      const down = price * downPct / 100;
      const loan = price - down;
      const n = Math.round(years * 12);
      const r = rate / 1200;
      const emi = loan <= 0 ? 0 : (r === 0 ? loan / n : loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1));
      const total = emi * n;
      const interest = Math.max(total - loan, 0);
      const share = total > 0 ? loan / total * 100 : 100;

      setText('emiMonthly', inr(emi));
      setText('emiLoan', inr(loan));
      setText('emiInterest', inr(interest));
      setText('emiDown', inr(down));
      setText('emiTotal', inr(total));
      setText('emiIntPct', Math.round(100 - share) + '%');
      $('#emiResult').style.setProperty('--pp', share.toFixed(1) + '%');
      ids.forEach(id => {
        const r2 = rng(id);
        r2.style.setProperty('--p', ((r2.value - r2.min) / (r2.max - r2.min) * 100).toFixed(1) + '%');
      });
      const msg = "Hi CyberOmega, I'd like help with a home loan. Property value: " + inr(price) +
        ', loan needed: ' + inr(loan) + ' for ' + years + ' years. Estimated EMI: ' + inr(emi) + '/month.';
      $('#emiCta').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    }

    ids.forEach(id => {
      rng(id).addEventListener('input', () => { num(id).value = rng(id).value; calc(); });
      num(id).addEventListener('input', () => { rng(id).value = num(id).value; calc(); });
    });
    calc();

    window.coSetEmiPrice = function (price) {
      if (!price) return;
      num('price').value = Math.round(price);
      rng('price').value = Math.round(price);
      calc();
    };

    /* shortcut links to the calculator */
    const quick = $('.recent-searches');
    if (quick) quick.insertAdjacentHTML('beforeend', '<a href="#emi">EMI Calculator</a>');
    const footerLinks = $('.main-footer .footer-links');
    if (footerLinks) footerLinks.insertAdjacentHTML('beforeend', '<li><a href="#emi">EMI Calculator</a></li>');
  }

  /* =====================================================
     1. PROPERTY DETAILS: WhatsApp / Call / EMI / Share
  ===================================================== */
  const content = $('#propertyDetailsContent');
  function addActions() {
    const box = $('.property-detail-container', content);
    if (!box || $('.pd-actions', box)) return;
    const title = (($('.property-detail-title', box) || {}).textContent || 'this property').trim();
    const priceTxt = (($('.property-detail-price', box) || {}).textContent || '').trim();
    const place = (($('p.text-muted', box) || {}).textContent || '').replace(/\s+/g, ' ').trim();
    const isRent = /rent/i.test(($('.badge.bg-success', box) || {}).textContent || '');
    const msg = "Hi CyberOmega, I'm interested in this property:\n\n*" + title + '*\nPrice: ' + priceTxt +
      '\nLocation: ' + place + '\n\nPlease share more details.';

    const bar = document.createElement('div');
    bar.className = 'pd-actions';
    bar.innerHTML =
      '<a class="pd-btn pd-wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener noreferrer"><i class="bi bi-whatsapp"></i> WhatsApp</a>' +
      '<a class="pd-btn pd-call" href="tel:' + PHONE + '"><i class="bi bi-telephone-fill"></i> Call Now</a>' +
      (isRent || !$('#emi') ? '' : '<button type="button" class="pd-btn pd-emi"><i class="bi bi-calculator"></i> Calculate EMI</button>') +
      '<button type="button" class="pd-btn pd-share"><i class="bi bi-share"></i> Share</button>';
    box.appendChild(bar);

    const emiBtn = $('.pd-emi', bar);
    if (emiBtn) emiBtn.addEventListener('click', () => {
      if (window.coSetEmiPrice) window.coSetEmiPrice(parsePrice(priceTxt));
      const modalEl = $('#propertyDetailsModal');
      const go = () => $('#emi').scrollIntoView({ behavior: 'smooth' });
      const inst = window.bootstrap && bootstrap.Modal.getInstance(modalEl);
      if (inst) { modalEl.addEventListener('hidden.bs.modal', go, { once: true }); inst.hide(); } else go();
    });

    const shareBtn = $('.pd-share', bar);
    shareBtn.addEventListener('click', async () => {
      const text = title + ' - ' + priceTxt + ' (' + place + ')';
      try {
        if (navigator.share) { await navigator.share({ title, text, url: location.href }); return; }
        await navigator.clipboard.writeText(text + ' ' + location.href);
        shareBtn.innerHTML = '<i class="bi bi-check2"></i> Copied';
        setTimeout(() => { shareBtn.innerHTML = '<i class="bi bi-share"></i> Share'; }, 1800);
      } catch (e) { /* user cancelled sharing */ }
    });
  }
  if (content) new MutationObserver(addActions).observe(content, { childList: true });
})();