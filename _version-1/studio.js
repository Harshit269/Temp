/* Ratnatrayi redesign layer: the three strands, smooth scrolling and reveals.
   Uses GSAP, ScrollTrigger, SplitText and Lenis. If any fail to load, the page still shows in full. */
(function () {
  'use strict';
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- The three strands ---------- */
  var TONES = ['217,165,96', '243,222,188', '176,108,56'];
  var MODES = {
    hero:  { y0: .66, y1: .2,  spread: .17, amp: .1,  thick: .2,  lines: 26, alpha: .5 },
    page:  { y0: .95, y1: .24, spread: .2,  amp: .13, thick: .26, lines: 20, alpha: .36 },
    paths: { y0: .6,  y1: .42, spread: .3,  amp: .09, thick: .2,  lines: 30, alpha: .62 },
    close: { y0: .3,  y1: .62, spread: .3,  amp: .16, thick: .34, lines: 20, alpha: .32 }
  };

  function strands(host, mode) {
    var c = MODES[mode], cv = document.createElement('canvas'), g = cv.getContext('2d');
    if (!g) return null;
    cv.className = 'ribbons';
    cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    var w = 0, h = 0, grads = [], seen = false, raf = 0, last = 0, clock = 8, drawn = still ? 1 : 0, born = 0;
    var ptr = { x: .7, y: .5, tx: .7, ty: .5, on: 0, ton: 0 };
    var solo = mode === 'paths' && !still;
    var api = { weight: solo ? [1, 0, 0] : [1, 1, 1], target: solo ? [1, 0, 0] : [1, 1, 1] };

    function size() {
      var r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), flat = mode === 'paths';
      if (!r.width || !r.height) return;
      w = r.width; h = r.height;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      grads = TONES.map(function (t) {
        var q = g.createLinearGradient(0, 0, w, 0);
        q.addColorStop(0, 'rgba(' + t + ',' + (flat ? .5 : 0) + ')');
        q.addColorStop(.3, 'rgba(' + t + ',' + (flat ? .9 : .3) + ')');
        q.addColorStop(.72, 'rgba(' + t + ',1)');
        q.addColorStop(1, 'rgba(' + t + ',' + (flat ? 0 : .7) + ')');
        return q;
      });
      draw();
    }

    function draw() {
      g.clearRect(0, 0, w, h);
      g.lineWidth = 1;
      g.globalCompositeOperation = 'lighter';
      var steps = w < 700 ? 44 : 72, end = drawn * 1.3, t = clock;
      for (var k = 0; k < 3; k++) {
        var wt = api.weight[k];
        g.strokeStyle = grads[k];
        for (var j = 0; j < c.lines; j++) {
          var q = j / (c.lines - 1) - .5;
          g.globalAlpha = Math.min(1, c.alpha * (.35 + 1.3 * Math.abs(q)) * (.16 + .84 * wt));
          g.beginPath();
          for (var i = 0; i <= steps; i++) {
            var u = i / steps;
            if (u > end) break;
            var s = u * u * (3 - 2 * u);
            // three separate paths on the left, drawing together as they travel right
            var y = c.y0 + (c.y1 - c.y0) * s + (k - 1) * c.spread * (1 - .72 * s)
              + c.amp * Math.sin(u * 4.1 + k * 1.9 + t * .23) * (1 - .35 * s)
              + c.thick * (.72 + .4 * wt) * q * (.3 + Math.sin(u * 4.8 + k * 1.35 - t * .19))
              + c.amp * .16 * Math.sin(u * 8.5 + q * 3.2 + t * .31 + k);
            var dx = (u - ptr.x) / .16;
            y += (ptr.y - y) * .2 * Math.exp(-dx * dx) * ptr.on;
            if (i) g.lineTo(u * w, y * h); else g.moveTo(0, y * h);
          }
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      if (drawn < 1) {
        // soft leading edge while the strands are being drawn
        var m = g.createLinearGradient((end - .3) * w, 0, end * w, 0);
        m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = m; g.fillRect(0, 0, w, h);
      }
    }

    function frame(now) {
      raf = 0;
      if (!seen) return;
      var dt = Math.min((now - last) / 1000, .05);
      last = now; clock += dt;
      var e = 1 - Math.exp(-dt * 3.2);
      ptr.x += (ptr.tx - ptr.x) * e; ptr.y += (ptr.ty - ptr.y) * e; ptr.on += (ptr.ton - ptr.on) * e;
      for (var k = 0; k < 3; k++) api.weight[k] += (api.target[k] - api.weight[k]) * e;
      if (drawn < 1) {
        if (!born) born = now;
        var p = Math.min(1, (now - born) / 3200);
        drawn = 1 - Math.pow(1 - p, 3);
      }
      draw();
      raf = requestAnimationFrame(frame);
    }

    new ResizeObserver(size).observe(host);
    size();
    if (still) return api;
    // Only animate while on screen
    new IntersectionObserver(function (en) {
      seen = en[en.length - 1].isIntersecting;
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(host);
    if (matchMedia('(hover: hover)').matches) {
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        ptr.tx = (e.clientX - r.left) / r.width; ptr.ty = (e.clientY - r.top) / r.height; ptr.ton = 1;
      });
      host.addEventListener('pointerleave', function () { ptr.ton = 0; });
    }
    return api;
  }

  $$('.page-hero').forEach(function (el) { el.dataset.ribbons = 'page'; });
  $$('.cta-band').forEach(function (el) { el.dataset.ribbons = 'close'; });
  var pathStage = null;
  $$('[data-ribbons]').forEach(function (el) {
    var a = strands(el, el.dataset.ribbons);
    if (el.dataset.ribbons === 'paths') pathStage = a;
  });
  $$('.mobile-nav__inner > *').forEach(function (el, i) { el.style.setProperty('--i', i); });

  // Answers only animate after the page has settled, so they do not fold shut on arrival
  window.addEventListener('load', function () {
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('faq-ready'); }); });
  });

  if (still || !(window.gsap && window.ScrollTrigger && window.SplitText)) {
    if (pathStage) pathStage.target = [1, 1, 1];
    root.classList.add('is-live');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  /* ---------- Smooth scrolling ---------- */
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: .1, anchors: { offset: -90 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    // Hold the page still behind pop-ups and the phone menu
    var lock = function () {
      if (document.querySelector('dialog[open]') || document.body.classList.contains('menu-open')) lenis.stop(); else lenis.start();
    };
    var mo = new MutationObserver(lock);
    $$('dialog').forEach(function (d) { d.setAttribute('data-lenis-prevent', ''); mo.observe(d, { attributes: true, attributeFilter: ['open'] }); });
    $$('.mobile-nav').forEach(function (d) { d.setAttribute('data-lenis-prevent', ''); });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    lock();
  }

  function lines(el, vars) {
    return SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
      onSplit: function (s) { return gsap.from(s.lines, Object.assign({ yPercent: 125, duration: 1.35, stagger: .09 }, vars)); }
    });
  }

  function start() {
    /* Opening: the headline rises line by line while the strands draw across */
    var big = document.querySelector('.hero__title, .page-hero__title, .article-hero__title');
    if (big) lines(big, { delay: .12 });
    var rest = $$('.hero__foot > *').concat($$('.page-hero > .wrap > *, .page-hero__text > *, .page-hero__subscribe').filter(function (el) { return !el.contains(big); }));
    if (rest.length) gsap.from(rest, { autoAlpha: 0, y: 22, stagger: .08, delay: .5, clearProps: 'all' });
    root.classList.add('is-live');

    /* Section headings: the same line-by-line rise */
    $$('main .title').forEach(function (el) {
      if (el.closest('.login, dialog')) return;
      lines(el, { scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
    });

    /* The statement fills with colour as it is read */
    $$('[data-fill]').forEach(function (el) {
      var s = SplitText.create(el, { type: 'words,chars' });
      gsap.fromTo(s.chars, { opacity: .13 }, { opacity: 1, ease: 'none', stagger: .05, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: .6 } });
    });

    /* Three paths: the strand for the current step brightens; by the end all three run together */
    if (pathStage) {
      // On phones the artwork sits above the text, so each step begins lower on the screen
      var line = matchMedia('(max-width: 760px)').matches ? '82%' : '55%';
      $$('.paths__step').forEach(function (step, i) {
        ScrollTrigger.create({
          trigger: step, start: 'top ' + line, end: 'bottom ' + line,
          onToggle: function (st) { if (st.isActive) pathStage.target = [0, 1, 2].map(function (k) { return k === i ? 1 : 0; }); }
        });
        gsap.from(step.children, { autoAlpha: 0, y: 46, stagger: .09, scrollTrigger: { trigger: step, start: 'top ' + line, once: true } });
      });
      ScrollTrigger.create({
        trigger: '.paths', start: 'bottom 110%',
        onEnter: function () { pathStage.target = [1, 1, 1]; }, onLeaveBack: function () { pathStage.target = [0, 0, 1]; }
      });
    }

    /* Who decides: the marker glides from our side to its place */
    $$('.role__scale').forEach(function (el, i) {
      gsap.from(el.querySelector('i'), { left: 0, duration: 1.7, delay: .15 + i * .12, ease: 'expo.inOut', clearProps: 'left', scrollTrigger: { trigger: el, start: 'top 84%', once: true } });
    });

    /* Portraits unveil from below. The clip goes on the image so the trigger box stays measurable. */
    var pics = $$('.folk__pic, .team-card__media');
    if (pics.length) {
      var faces = function (b) { return b.map(function (p) { return p.querySelector('img'); }); };
      gsap.set(faces(pics), { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.22 });
      ScrollTrigger.batch(pics, {
        start: 'top 92%', once: true,
        onEnter: function (b) { gsap.to(faces(b), { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.7, stagger: .11, ease: 'expo.inOut', clearProps: 'clipPath,transform' }); }
      });
    }

    /* REGARD spells itself out */
    var letters = $$('.regard__cell');
    if (letters.length) gsap.from(letters, { y: 60, autoAlpha: 0, stagger: .12, duration: 1.4, scrollTrigger: { trigger: '.regard', start: 'top 82%', once: true } });

    /* Groups of items arrive together, once */
    var items = $$('.strat, .read, .numbered-card, .jewel-card, .service-card, .strategy-card, .investor-card, .detail-rows__row, .post-card, .faq__item');
    if (items.length) {
      // CSS hover transitions would fight the entrance, so pause them until it ends
      gsap.set(items, { autoAlpha: 0, y: 34, transition: 'none' });
      ScrollTrigger.batch(items, {
        start: 'top 96%', once: true,
        onEnter: function (b) { gsap.to(b, { autoAlpha: 1, y: 0, stagger: .08, clearProps: 'all' }); }
      });
    }

    /* Article reading progress */
    var art = document.querySelector('article.article');
    if (art) {
      var bar = document.createElement('div');
      bar.className = 'read-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.append(bar);
      gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: art, start: 'top 60%', end: 'bottom bottom', scrub: .3 } });
    }

    /* Filtering the insights re-deals the cards */
    $$('.chip-btn').forEach(function (chip) {
      chip.addEventListener('click', function () {
        gsap.fromTo($$('.post-card').filter(function (p) { return !p.hidden; }), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: .06, duration: .8, overwrite: true, clearProps: 'all' });
        ScrollTrigger.refresh();
      });
    });
    $$('.faq__panel').forEach(function (p) {
      p.addEventListener('transitionend', function (e) { if (e.propertyName === 'grid-template-rows') ScrollTrigger.refresh(); });
    });
  }

  // Split lines only once the real fonts are in, but never wait long
  Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(start);
})();
