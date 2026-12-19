/* Ratnatrayi — site behaviour (vanilla JS, no dependencies). */
(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 1101px)');

  /* ---------- Header: mobile menu ---------- */
  function initMenu() {
    var toggle = document.querySelector('[data-menu-toggle]');
    if (!toggle) return;
    var panel = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!panel) return;
    var header = toggle.closest('.site-header');
    var backdrop = document.querySelector('[data-menu-backdrop]');

    function isOpen() { return panel.classList.contains('is-open'); }

    // The drawer sits just below the header, so the close button stays reachable.
    function positionPanel() {
      if (!header) return;
      var top = Math.max(header.getBoundingClientRect().bottom, 0);
      document.documentElement.style.setProperty('--menu-top', top + 'px');
    }

    function setOpen(open, returnFocus) {
      if (open) positionPanel();
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.classList.toggle('is-open', open);
      if (backdrop) backdrop.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      if (header && open) header.classList.remove('is-hidden');
      if (!open && returnFocus) toggle.focus();
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen(), false);
    });
    if (backdrop) backdrop.addEventListener('click', function () { setOpen(false, true); });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && isOpen()) {
        e.preventDefault();
        setOpen(false, true);
      }
    });

    function onBreakpoint(e) {
      if (e.matches && isOpen()) setOpen(false, false);
    }
    if (DESKTOP.addEventListener) DESKTOP.addEventListener('change', onBreakpoint);
    else if (DESKTOP.addListener) DESKTOP.addListener(onBreakpoint);
    window.addEventListener('resize', function () {
      if (DESKTOP.matches && isOpen()) setOpen(false, false);
      else if (isOpen()) positionPanel();
    });
  }

  /* ---------- Header: hide on scroll down, reveal on scroll up ---------- */
  function initStickyHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var THRESHOLD = 150; // px scrolled before the header may hide
    var DELTA = 6;       // ignore tiny scroll jitter
    var lastY = window.pageYOffset;
    var ticking = false;

    function hasKeyboardFocus() {
      var el = document.activeElement;
      if (!el || !header.contains(el)) return false;
      try { return el.matches(':focus-visible'); } catch (e) { return true; }
    }

    function update() {
      ticking = false;
      var y = Math.max(window.pageYOffset, 0);
      header.classList.toggle('is-scrolled', y > 0);
      if (Math.abs(y - lastY) < DELTA) return;
      // Keep the header visible while the mobile menu is open or focus is inside it (keyboard users).
      var pinned = header.querySelector('[data-menu-toggle][aria-expanded="true"]') || hasKeyboardFocus();
      header.classList.toggle('is-hidden', !pinned && y > lastY && y > THRESHOLD);
      lastY = y;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    header.addEventListener('focusin', function () { if (hasKeyboardFocus()) header.classList.remove('is-hidden'); });
    update();
  }

  /* ---------- Header: desktop dropdowns (hover/focus handled in CSS; this adds click + Escape) ---------- */
  function initDropdowns() {
    var groups = Array.prototype.slice.call(document.querySelectorAll('[data-dropdown]'));
    if (!groups.length) return;

    function set(group, open) {
      group.classList.toggle('is-open', open);
      var btn = group.querySelector('[data-dropdown-toggle]');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    groups.forEach(function (group) {
      var btn = group.querySelector('[data-dropdown-toggle]');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = !group.classList.contains('is-open');
        groups.forEach(function (g) { set(g, false); });
        set(group, willOpen);
      });
      group.addEventListener('focusout', function (e) {
        if (!group.contains(e.relatedTarget)) set(group, false);
      });
    });

    document.addEventListener('click', function () {
      groups.forEach(function (g) { set(g, false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      groups.forEach(function (g) {
        if (g.classList.contains('is-open') || g.contains(document.activeElement)) {
          set(g, false);
          var btn = g.querySelector('[data-dropdown-toggle]');
          if (btn && g.contains(document.activeElement)) btn.focus();
        }
      });
    });
  }

  /* ---------- Article: download as PDF (browser print dialog) ---------- */
  function initPrintButtons() {
    document.querySelectorAll('[data-print]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.print(); });
    });
  }

  /* ---------- Share: native share sheet where available, otherwise copy the link ---------- */
  function initShareButtons() {
    document.querySelectorAll('[data-share]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-share-url') || window.location.href;
        var title = btn.getAttribute('data-share-title') || document.title;
        if (navigator.share) {
          navigator.share({ title: title, url: url }).catch(function () {});
          return;
        }
        var label = btn.querySelector('[data-share-label]') || btn;
        var original = label.textContent;
        function done(text) {
          label.textContent = text;
          setTimeout(function () { label.textContent = original; }, 2000);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { done('Link copied'); }, function () { done('Copy failed'); });
        } else {
          window.prompt('Copy this link:', url);
        }
      });
    });
  }

  /* ---------- FAQ accordion (one open at a time, as in the design) ---------- */
  function initAccordions() {
    document.querySelectorAll('[data-accordion]').forEach(function (root) {
      var buttons = Array.prototype.slice.call(root.querySelectorAll('.faq__toggle'));

      function set(btn, open) {
        var panel = document.getElementById(btn.getAttribute('aria-controls'));
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        var sign = btn.querySelector('.faq__sign');
        if (sign) sign.textContent = open ? '−' : '+';
        if (panel) panel.hidden = !open;
      }

      buttons.forEach(function (btn) {
        set(btn, btn.getAttribute('aria-expanded') === 'true');
        btn.addEventListener('click', function () {
          var willOpen = btn.getAttribute('aria-expanded') !== 'true';
          buttons.forEach(function (other) { set(other, false); });
          set(btn, willOpen);
        });
      });
    });
  }

  /* ---------- Newsletter category filter ---------- */
  function initPostFilter() {
    var root = document.querySelector('[data-post-filter]');
    if (!root) return;
    var chips = Array.prototype.slice.call(root.querySelectorAll('[data-category].chip-btn'));
    var posts = Array.prototype.slice.call(root.querySelectorAll('article[data-category]'));
    var status = root.querySelector('[data-post-count]');

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var cat = chip.getAttribute('data-category');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        var shown = 0;
        posts.forEach(function (post) {
          var match = cat === 'All' || post.getAttribute('data-category') === cat;
          post.hidden = !match;
          if (match) shown++;
        });
        if (status) status.textContent = shown + (shown === 1 ? ' article' : ' articles') + ' shown';
      });
    });
  }

  /* ---------- Client login: portal not yet configured ---------- */
  function initPortalNotice() {
    var form = document.querySelector('form[data-portal-pending]');
    if (!form) return;
    var notice = form.querySelector('[data-portal-notice]');
    form.addEventListener('submit', function (e) {
      // Nothing is sent anywhere until CLIENT_PORTAL_URL is configured.
      e.preventDefault();
      var pw = form.querySelector('input[type="password"]');
      if (pw) pw.value = '';
      if (notice) {
        notice.hidden = false;
        notice.setAttribute('tabindex', '-1');
        notice.focus();
      }
    });
  }

  /* ---------- Auto-submitting selects (Complaint Status month) ---------- */
  function initAutoSubmit() {
    document.querySelectorAll('form[data-autosubmit] select').forEach(function (select) {
      select.addEventListener('change', function () { select.form.submit(); });
    });
  }

  /* ---------- Home slider: arrows, dots, autoplay (paused on hover/focus and for reduced motion) ---------- */
  function initSliders() {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-slider]').forEach(function (root) {
      var slides = root.querySelectorAll('.slider__slide');
      var dots = root.querySelectorAll('[data-slider-dot]');
      if (slides.length < 2) return;
      var current = 0;
      var timer = null;

      function show(i) {
        current = (i + slides.length) % slides.length;
        slides.forEach(function (s, j) {
          var active = j === current;
          s.classList.toggle('is-active', active);
          s.setAttribute('aria-hidden', active ? 'false' : 'true');
          if ('inert' in s) s.inert = !active;
        });
        dots.forEach(function (d, j) {
          if (j === current) d.setAttribute('aria-current', 'true');
          else d.removeAttribute('aria-current');
        });
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function start() { if (!reduceMotion && !timer) timer = setInterval(function () { show(current + 1); }, 6000); }

      root.querySelector('[data-slider-prev]').addEventListener('click', function () { show(current - 1); });
      root.querySelector('[data-slider-next]').addEventListener('click', function () { show(current + 1); });
      dots.forEach(function (d) {
        d.addEventListener('click', function () { show(parseInt(d.getAttribute('data-slider-dot'), 10)); });
      });
      root.addEventListener('mouseenter', stop);
      root.addEventListener('mouseleave', start);
      root.addEventListener('focusin', stop);
      root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) start(); });

      show(0);
      start();
    });
  }

  /* ---------- Team cards: clicking a portrait opens the profile pop-up ---------- */
  function initProfiles() {
    var dialog = document.getElementById('profile-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var opener = null;

    function copyText(sel, card, from) {
      var src = card.querySelector(from);
      dialog.querySelector(sel).textContent = src ? src.textContent : '';
    }

    function open(card) {
      var img = card.querySelector('.team-card__img');
      var photo = dialog.querySelector('[data-profile-photo]');
      photo.hidden = !img;
      if (img) { photo.src = img.currentSrc || img.src; photo.alt = img.alt; }
      copyText('[data-profile-name]', card, '.person__name');
      copyText('[data-profile-role]', card, '.person__role');
      copyText('[data-profile-creds]', card, '.person__creds');
      var text = dialog.querySelector('[data-profile-text]');
      text.textContent = '';
      card.querySelectorAll('[data-profile-bio] p').forEach(function (p) { text.appendChild(p.cloneNode(true)); });
      dialog.showModal();
      dialog.scrollTop = 0;
    }

    document.querySelectorAll('.team-card [data-profile-open]').forEach(function (trigger) {
      var card = trigger.closest('.team-card');
      function go() { opener = trigger; open(card); }
      trigger.addEventListener('click', go);
      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
    dialog.querySelector('[data-profile-close]').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { if (opener) opener.focus(); opener = null; });
  }

  /* ---------- Fraud-awareness notice: shown once per browser, on the first visit ---------- */
  function initFraudNotice() {
    var dialog = document.querySelector('[data-fraud-notice]');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var KEY = 'rimpl-fraud-notice-seen';
    try { if (localStorage.getItem(KEY)) return; } catch (e) { /* storage blocked: show it */ }
    dialog.querySelectorAll('[data-fraud-notice-close]').forEach(function (btn) {
      btn.addEventListener('click', function () { dialog.close(); });
    });
    // Esc also closes it; any way of closing counts as seen.
    dialog.addEventListener('close', function () {
      try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
    });
    dialog.showModal();
    // Focus the dialog itself so no link or button starts with a focus ring; Tab moves into it.
    dialog.focus();
  }

  function init() {
    initMenu();
    initFraudNotice();
    initProfiles();
    initSliders();
    initStickyHeader();
    initDropdowns();
    initPrintButtons();
    initShareButtons();
    initAccordions();
    initPostFilter();
    initPortalNotice();
    initAutoSubmit();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
