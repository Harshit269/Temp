/* Ratnatrayi redesign layer: the three strands, smooth scrolling and reveals.
   Uses GSAP, ScrollTrigger, SplitText and Lenis. If any fail to load, the page still shows in full. */
(function () {
  'use strict';
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- How hard the page is being scrolled: 0 at rest, 1 at a fast flick, fading out after ---------- */
  var rush = { at: 0, y: scrollY, v: 0 };
  function hurry(now) { return rush.v * Math.exp(-(now - rush.at) / 260); }
  if (!still) addEventListener('scroll', function () {
    var now = performance.now(), dt = Math.max(now - rush.at, 8), dy = Math.abs(scrollY - rush.y);
    if (dt < 200) rush.v = Math.max(hurry(now), Math.min(1, dy / dt / 3.2));
    rush.at = now; rush.y = scrollY;
  }, { passive: true });

  /* ---------- Opening: nothing moves until the page is fully prepared, so the first frames are never cut short ---------- */
  var opened = still, opening = [];
  var hold = function (e) { if (e.cancelable) e.preventDefault(); }; // a scroll made while the browser is busy would land as one big jump
  if (!still) ['wheel', 'touchmove'].forEach(function (n) { addEventListener(n, hold, { passive: false }); });
  function open() {
    opened = true;
    ['wheel', 'touchmove'].forEach(function (n) { removeEventListener(n, hold, { passive: false }); });
    root.classList.add('is-live');
    opening.forEach(function (t) { t.play(); });
  }
  function frames(n, then) { if (n) requestAnimationFrame(function () { frames(n - 1, then); }); else then(); }

  /* ---------- The three strands ---------- */
  var TONES = ['217,165,96', '243,222,188', '176,108,56'];
  var MODES = {
    hero:  { y0: .66, y1: .2,  spread: .17, amp: .1,  thick: .2,  lines: 26, alpha: .5, silk: .2 },
    page:  { y0: .95, y1: .24, spread: .2,  amp: .13, thick: .26, lines: 20, alpha: .36, silk: .12 },
    paths: { y0: .6,  y1: .42, spread: .3,  amp: .09, thick: .2,  lines: 30, alpha: .62, silk: .16 },
    close: { y0: .3,  y1: .62, spread: .3,  amp: .16, thick: .34, lines: 20, alpha: .32, silk: .11 },
    mini:  { y0: .5,  y1: .5,  spread: .26, amp: .2,  thick: .34, lines: 7,  alpha: .75, silk: .55 }
  };

  function strands(host, mode) {
    var c = MODES[mode], cv = document.createElement('canvas'), g = cv.getContext('2d');
    if (!g) return null;
    cv.className = 'ribbons';
    cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    var w = 0, h = 0, grads = [], seen = false, raf = 0, last = 0, clock = 8, drawn = still ? 1 : 0, born = 0, pace = 0;
    var ptr = { x: .7, y: .5, tx: .7, ty: .5, on: 0, ton: 0 };
    var solo = mode === 'paths' && !still;
    var api = { weight: solo ? [1, 0, 0] : [1, 1, 1], target: solo ? [1, 0, 0] : [1, 1, 1] };

    function size() {
      var r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), flat = mode === 'paths' || mode === 'mini';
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

    // Height of line q (-.5 to .5) of strand k at u, left (0) to right (1)
    function level(u, k, q, wt, t) {
      var s = u * u * (3 - 2 * u);
      // three separate paths on the left, drawing together as they travel right
      var y = c.y0 + (c.y1 - c.y0) * s + (k - 1) * c.spread * (1 - .72 * s)
        + c.amp * Math.sin(u * 4.1 + k * 1.9 + t * .23) * (1 - .35 * s)
        + c.thick * (.72 + .4 * wt) * q * (.3 + Math.sin(u * 4.8 + k * 1.35 - t * .19))
        + c.amp * .16 * Math.sin(u * 8.5 + q * 3.2 + t * .31 + k);
      var dx = (u - ptr.x) / .16;
      return (y + (ptr.y - y) * .2 * Math.exp(-dx * dx) * ptr.on) * h;
    }

    function draw() {
      g.clearRect(0, 0, w, h);
      g.lineWidth = 1;
      g.globalCompositeOperation = 'lighter';
      var small = w < 700 && mode !== 'mini', steps = small ? 32 : 72, lines = small ? Math.ceil(c.lines * .6) : c.lines, end = drawn * 1.3, t = clock;
      // on phones the strands run behind small text, so keep them fainter there
      var soft = w < 700 && mode !== 'paths' && mode !== 'mini' ? .5 : 1;
      for (var k = 0; k < 3; k++) {
        var wt = api.weight[k];
        // the silk itself, then the fine threads on top
        var last = Math.min(steps, Math.ceil(end * steps));
        g.fillStyle = grads[k];
        g.globalAlpha = soft * c.silk * (.2 + .8 * wt);
        g.beginPath();
        for (var a = 0; a <= last; a++) g.lineTo(a / steps * w, level(a / steps, k, -.5, wt, t));
        for (a = last; a >= 0; a--) g.lineTo(a / steps * w, level(a / steps, k, .5, wt, t));
        g.fill();
        g.strokeStyle = grads[k];
        for (var j = 0; j < lines; j++) {
          var q = j / (lines - 1) - .5;
          g.globalAlpha = Math.min(1, (small ? 1.25 : 1) * soft * c.alpha * (.35 + 1.3 * Math.abs(q)) * (.16 + .84 * wt));
          g.beginPath();
          for (var i = 0; i <= steps; i++) {
            var u = i / steps;
            if (u > end) break;
            g.lineTo(u * w, level(u, k, q, wt, t));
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
      last = now;
      if (!opened) { raf = requestAnimationFrame(frame); return; }
      pace += (hurry(now) - pace) * (1 - Math.exp(-dt * 6));
      clock += dt * (1 + pace * 9); // the strands stream faster while scrolling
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

  /* ---------- Small drawn pieces (decorative, so built here rather than in the page) ---------- */
  $$('.dots').forEach(function (el) { el.innerHTML = new Array(31).join('<i></i>'); });
  // Market-cap picture: the sizes the strategy leans towards are solid gold, the rest are outlines
  $$('.caps').forEach(function (el) {
    var large = el.dataset.caps === 'large';
    var big = [[128, 128, 92], [300, 96, 70], [262, 250, 78]];
    var rest = [[404, 190, 40], [128, 278, 36], [398, 62, 26], [372, 290, 30], [196, 322, 18], [440, 264, 18], [36, 250, 22], [452, 118, 15], [60, 320, 15], [316, 338, 13], [210, 24, 14]];
    var dot = function (c, on) {
      return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" ' + (on ? 'fill="#D9B98C"' : 'fill="none" stroke="#D9B98C" stroke-opacity=".55" stroke-width="1.5"') + '/>';
    };
    el.innerHTML = '<svg viewBox="0 0 476 352">' + big.map(function (c) { return dot(c, large); }).concat(rest.map(function (c) { return dot(c, !large); })).join('') + '</svg>';
  });

  /* ---------- Who decides: tabs ---------- */
  $$('[data-decide]').forEach(function (box) {
    var WHO = [[0, 0, 0], [0, 1, 0], [0, 1, 1]]; // research, decision, execution: 0 Ratnatrayi, 1 you
    var tabs = $$('[role=tab]', box), panels = $$('[role=tabpanel]', box), rows = $$('.balance__row', box), bar = box.querySelector('.decide__tabs'), now = 0;
    function place() { bar.style.setProperty('--pw', tabs[now].offsetWidth + 'px'); bar.style.setProperty('--px', tabs[now].offsetLeft + 'px'); }
    function pick(n, focus) {
      now = n;
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === n ? 'true' : 'false'); t.tabIndex = i === n ? 0 : -1; });
      panels.forEach(function (p, i) { p.classList.toggle('is-off', i !== n); });
      rows.forEach(function (row, i) { row.style.setProperty('--n', i); row.classList.toggle('is-you', !!WHO[n][i]); });
      place();
      if (focus) tabs[n].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) { e.preventDefault(); pick((i + step + tabs.length) % tabs.length, true); }
      });
    });
    new ResizeObserver(place).observe(bar);
    pick(0);
  });

  /* ---------- Sub-sector panels: drift by themselves, hurry while scrolling ---------- */
  $$('.sectors__lane').forEach(function (lane) {
    if (still) return;
    var first = lane.querySelector('ul'), button = lane.parentNode.querySelector('.sectors__pause');
    for (var i = 0; i < 2; i++) { var copy = first.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); lane.append(copy); }
    var lists = $$('ul', lane), DRIFT = 55, RUSH = 1500; // pixels per second
    var x = 0, speed = 0, last = 0, raf = 0, seen = false, held = false, paused = false, span = first.offsetWidth + 14;
    new ResizeObserver(function () { span = first.offsetWidth + 14; }).observe(first); // reading it every frame is slow
    function frame(now) {
      raf = 0;
      if (!seen) return;
      var dt = Math.min((now - last) / 1000, .05); last = now;
      var want = paused || held ? 0 : DRIFT + RUSH * hurry(now);
      speed += (want - speed) * (1 - Math.exp(-dt * 7));
      x = (x + speed * dt) % span;
      lists.forEach(function (ul) { ul.style.transform = 'translate3d(' + -x + 'px,0,0)'; });
      raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (e) {
      seen = e[e.length - 1].isIntersecting;
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(lane);
    lane.addEventListener('pointerenter', function (e) { held = e.pointerType === 'mouse'; });
    lane.addEventListener('pointerleave', function () { held = false; });
    button.hidden = false;
    button.addEventListener('click', function () { paused = !paused; button.textContent = paused ? 'Play' : 'Pause'; });
  });

  // Answers only animate after the page has settled, so they do not fold shut on arrival
  window.addEventListener('load', function () {
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('faq-ready'); }); });
  });

  if (still || !(window.gsap && window.ScrollTrigger && window.SplitText)) {
    if (pathStage) pathStage.target = [1, 1, 1];
    open();
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  // Everything is measured once before the opening; measure again after loading only if the page changed height
  ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,resize' });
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
      onSplit: function (s) {
        var t = gsap.from(s.lines, Object.assign({ yPercent: 125, duration: 1.35, stagger: .09 }, vars));
        return vars.scrollTrigger ? t : intro(t);
      }
    });
  }

  // Entrances fade with opacity only (never autoAlpha), so buttons can be clicked while they arrive
  function intro(tween) { opening.push(tween); return opened ? tween : tween.pause(); }
  function start() {
    /* Opening: the headline rises line by line while the strands draw across */
    var big = document.querySelector('.hero__title, .page-hero__title, .article-hero__title');
    if (big) lines(big, { delay: .12 });
    var rest = $$('.hero__foot > *').concat($$('.page-hero > .wrap > *, .page-hero__text > *, .page-hero__subscribe').filter(function (el) { return !el.contains(big); }));
    if (rest.length) intro(gsap.from(rest, { opacity: 0, y: 22, stagger: .08, delay: .5, clearProps: 'all' }));

    /* Section headings: the same line-by-line rise */
    $$('main .title').forEach(function (el) {
      if (el.closest('.login, dialog')) return;
      lines(el, { scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
    });

    /* The statement fills with colour as it is read */
    $$('[data-fill]').forEach(function (el) {
      var s = SplitText.create(el, { type: 'words,chars', ignore: '.weave' });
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
        gsap.from(step.children, { opacity: 0, y: 46, stagger: .09, scrollTrigger: { trigger: step, start: 'top ' + line, once: true } });
      });
      ScrollTrigger.create({
        trigger: '.paths', start: 'bottom 110%',
        onEnter: function () { pathStage.target = [1, 1, 1]; }, onLeaveBack: function () { pathStage.target = [0, 0, 1]; }
      });
    }

    /* Hero cards: rise in, then lean gently towards the pointer */
    var cards = $$('.fcard'), holder = document.querySelector('.hero__cards');
    if (cards.length) {
      intro(gsap.from(cards, { opacity: 0, y: 130, rotationX: 16, duration: 1.7, stagger: .16, delay: .45 }));
      if (matchMedia('(min-width: 761px)').matches) {
        intro(gsap.from('.fcard .mix b', { scaleY: 0, duration: 1, stagger: .045, delay: 1.1, clearProps: 'transform' }));
        intro(gsap.from('.dots i', { scale: 0, duration: .8, stagger: .035, delay: 1.25, ease: 'back.out(2)' }));
      }
      if (matchMedia('(hover: hover) and (min-width: 1101px)').matches) {
        cards.forEach(function (card, i) {
          var depth = i ? 1.7 : 1, go = function (p) { return gsap.quickTo(card, p, { duration: 1.1, ease: 'power3.out' }); };
          var x = go('x'), tilt = go('rotationY'), tip = go('rotationZ');
          holder.closest('.hero').addEventListener('pointermove', function (e) {
            var px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
            x(px * 20 * depth); tilt(px * 9); tip(py * -2 * depth);
          });
        });
      }
    }

    /* Hero cards leave at different speeds, so the page feels deep */
    if (cards.length && matchMedia('(min-width: 1101px)').matches) {
      gsap.to(holder, { y: -70, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 } });
      gsap.to('.fcard .dots, .fcard .fcard__big', { x: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .5 } });
    }

    /* The strategy circles keep turning slowly with the scroll */
    $$('.caps svg').forEach(function (art, i) {
      gsap.fromTo(art, { rotation: i ? 16 : -16 }, { rotation: i ? -16 : 16, transformOrigin: '50% 50%', ease: 'none', scrollTrigger: { trigger: art.closest('.slab'), start: 'top bottom', end: '+=1500', scrub: .8 } });
    });

    /* Figures */
    var figs = $$('.figures__panel > div');
    if (figs.length) gsap.from(figs, { opacity: 0, y: 40, stagger: .1, scrollTrigger: { trigger: '.figures__panel', start: 'top 84%', once: true } });

    /* Strategy slabs: each settles back as the next slides over it, and its picture assembles */
    var slabs = $$('.slab');
    slabs.forEach(function (slab, i) {
      if (slabs[i + 1] && matchMedia('(min-width: 761px)').matches) {
        gsap.to(slab, { scale: .93 + i * .02, ease: 'none', scrollTrigger: { trigger: slabs[i + 1], start: 'top 95%', end: 'top 130px', scrub: true } });
      }
      var bits = $$('circle, .assets li', slab);
      gsap.from(bits, { scale: 0, transformOrigin: '50% 50%', duration: 1.2, stagger: .05, ease: 'back.out(1.5)', scrollTrigger: { trigger: slab, start: 'top 62%', once: true } });
    });

    /* The hero eases back as the page moves on */
    if (document.querySelector('.hero')) gsap.to('.hero', { scale: .93, borderRadius: 64, transformOrigin: '50% 100%', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'bottom 88%', end: 'bottom top', scrub: true } });

    /* A deck of cards that fans out into its row as you scroll (wide screens) */
    function fan(list, cards, names) {
      if (!list || !matchMedia('(min-width: 1101px)').matches) return false;
      var away = function (i, el) { return list.clientWidth / 2 - el.offsetWidth / 2 - (el.offsetLeft - list.offsetLeft) + (i - (cards.length - 1) / 2) * 30; };
      gsap.set(cards, { position: 'relative', zIndex: function (i) { return cards.length - i; }, transition: 'none' });
      var tl = gsap.timeline({ scrollTrigger: { trigger: list, start: 'top 88%', end: 'top 34%', scrub: .7, invalidateOnRefresh: true } });
      tl.from(cards, { x: away, rotation: function (i) { return (i - (cards.length - 1) / 2) * 2.6; }, ease: 'power2.inOut', duration: 1 });
      if (names.length) tl.from(names, { opacity: 0, y: 14, duration: .3, stagger: .04, ease: 'none' }, .72);
      return true;
    }
    var folk = document.querySelector('.folk__grid'), folkFanned = fan(folk, $$('.folk__grid > li'), $$('.folk__name, .folk__grid p'));
    var offer = document.querySelector('.page--offering .grid'), offerFanned = fan(offer, $$('.page--offering .strategy-card'), []);

    /* Portraits unveil from below. The clip goes on the image so the trigger box stays measurable. */
    var pics = $$(folkFanned ? '.team-card__media' : '.folk__pic, .team-card__media');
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
    if (letters.length) gsap.from(letters, { y: 60, opacity: 0, stagger: .12, duration: 1.4, scrollTrigger: { trigger: '.regard', start: 'top 82%', once: true } });

    /* Groups of items arrive together, once */
    var items = $$('.doc, .read, .numbered-card, .jewel-card, .service-card, .strategy-card, .investor-card, .detail-rows__row, .post-card, .faq__item');
    if (offerFanned) items = items.filter(function (el) { return !el.matches('.strategy-card'); });
    if (items.length) {
      // CSS hover transitions would fight the entrance, so pause them until it ends
      gsap.set(items, { opacity: 0, y: 34, transition: 'none' });
      ScrollTrigger.batch(items, {
        start: 'top 96%', once: true,
        onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, stagger: .08, clearProps: 'all' }); }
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
        gsap.fromTo($$('.post-card').filter(function (p) { return !p.hidden; }), { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: .06, duration: .8, overwrite: true, clearProps: 'all' });
        ScrollTrigger.refresh();
      });
    });
    $$('.faq__panel').forEach(function (p) {
      p.addEventListener('transitionend', function (e) { if (e.propertyName === 'grid-template-rows') ScrollTrigger.refresh(); });
    });
  }

  /* ---------- Warm-up ----------
     The first time a browser meets an effect (a tilted card, a faded edge, a shrinking panel) its graphics card
     stops for up to a tenth of a second to prepare it. Left alone, all of those stops land in the first second of
     scrolling. So a tiny, practically invisible sample of each effect is drawn here while the page is still loading. */
  function warmUp() {
    var box = document.createElement('div');
    box.className = 'warm';
    box.setAttribute('aria-hidden', 'true');
    var art = '<p>R</p><b>R</b><canvas width="300" height="300"></canvas>';
    var photo = '<img alt="" src="data:image/webp;base64,UklGRi4BAABXRUJQVlA4ICIBAADQCQCdASpAAFAAPzmYwVs0s78/pNVaW/AnCWwBPAJrkg886LupuOPtgKQm9QCctE/RfuaLqUzLsDM8Nu1O/6FdnAU+GKbtaHDUwU4TCHpA9bEX5pBkpAAA/u7kIIGLBGOSM33/IJeWj7H65wIuOxYyEaK1+E0AWImkVKoEpMJcIc68rsmn6Bp+vDRbyPglYVfT9yuylGxJWI/WowixBpgMjv5xpGyrpuS2XhdZn4Au6IcF+KlV/v/wOrFYO8NC914duNf/4xcN1YvRiidMp/bhKj0cEFSGJu0yzrQs3bue6wXK9pEq0luhuc/iWrF6PpLDthwula7v3ZBy7/nTmi8rKK1S9RHhX4+oIWX3zq1ZOojwr8m8OZqMJDPi00MwHVAAAA==">', logo = '<img class="warm__logo" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAVElEQVR4nO2W0QmAMBTE4tEpHMVp/HcpR3UBEQThwCYLNLzcR5djW2mS6usogAkYD/s4P97b7gjvCGWiACYoEwUwQZkogAlmTzDe/uF+d4EowOwJLjR3AmPPqZaiAAAAAElFTkSuQmCC">';
    box.innerHTML = '<div class="warm__flat"></div><div class="warm__panel">R' + art + '<i>R</i><i class="warm__wide">R</i></div><div class="warm__fade"><b>R</b></div><div class="warm__ghost">' + art + '</div><div class="warm__cut"><b>R</b></div><div class="warm__one">R</div><div class="warm__one warm__one--large">R</div><div class="warm__one warm__one--shift">R</div><div class="warm__bar"></div><div class="warm__card"></div><div class="warm__card warm__card--dark"></div>'
      + '<div class="warm__pic">' + photo + '</div><div class="warm__pic warm__pic--tilt">' + photo + '</div><div class="warm__pic warm__pic--clip">' + photo + '</div><div class="warm__shot">' + photo + '</div><div class="warm__shot warm__shot--part">' + photo + '</div>' + logo
      + '<div class="warm__round"><div class="warm__fade warm__fade--down">' + art + '</div></div>';
    $$('canvas', box).forEach(function (cv) {
      var g = cv.getContext('2d');
      if (!g) return;
      var q = g.createLinearGradient(0, 0, 300, 0);
      [0, .3, .72, 1].forEach(function (at, i) { q.addColorStop(at, 'rgba(217,165,96,' + (.5 + i * .1) + ')'); });
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.fillStyle = g.strokeStyle = q;
      g.beginPath(); g.moveTo(10, 10); g.lineTo(290, 30); g.lineTo(280, 200); g.lineTo(20, 180); g.fill();
      // the real strands twist over themselves and have a soft leading edge
      g.beginPath();
      for (var i = 0; i <= 72; i++) g.lineTo(i * 4, 150 + 60 * Math.sin(i / 9));
      for (i = 72; i >= 0; i--) g.lineTo(i * 4, 150 - 60 * Math.sin(i / 9));
      g.fill();
      g.beginPath(); g.moveTo(10, 220); g.lineTo(150, 260); g.lineTo(290, 230); g.stroke();
      var edge = g.createLinearGradient(60, 0, 300, 0);
      edge.addColorStop(0, '#000'); edge.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = edge; g.fillRect(0, 0, 300, 300);
    });
    document.body.append(box);
    return new Promise(function (done) {
      var n = 0;
      (function next() { if (++n > 4) { box.remove(); done(); } else requestAnimationFrame(next); })();
    });
  }

  // Split lines only once the real fonts are in, but never wait long
  Promise.race([Promise.all([document.fonts.ready, warmUp()]), new Promise(function (r) { setTimeout(r, 1200); })]).then(function () {
    try { start(); ScrollTrigger.refresh(); } catch (e) { open(); throw e; } // never leave the page waiting
    var tall = root.scrollHeight, check = function () { if (root.scrollHeight !== tall) ScrollTrigger.refresh(); };
    if (document.readyState !== 'complete') addEventListener('load', check);
    frames(3, open);
  });
})();
