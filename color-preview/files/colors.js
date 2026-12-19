/* Color switcher for the preview pages only. Nothing in the real site uses this file. */
(function () {
  'use strict';
  var LIST = [
 {
  "id": "current",
  "name": "Espresso and gold",
  "note": "What the site uses now",
  "dots": [
   "rgb(29,14,6)",
   "rgb(107,58,26)",
   "rgb(217,185,140)",
   "rgb(244,236,225)"
  ]
 },
 {
  "id": "navy",
  "name": "Navy and gold",
  "note": "Established, private bank",
  "dots": [
   "rgb(8,18,38)",
   "rgb(30,63,122)",
   "rgb(221,187,122)",
   "rgb(234,238,242)"
  ]
 },
 {
  "id": "emerald",
  "name": "Emerald and brass",
  "note": "Growth and patience",
  "dots": [
   "rgb(4,23,15)",
   "rgb(20,87,63)",
   "rgb(214,188,120)",
   "rgb(236,238,232)"
  ]
 },
 {
  "id": "ruby",
  "name": "Ruby and champagne",
  "note": "Warm, from the three jewels",
  "dots": [
   "rgb(31,6,13)",
   "rgb(133,31,56)",
   "rgb(232,195,160)",
   "rgb(244,235,232)"
  ]
 },
 {
  "id": "teal",
  "name": "Deep teal and apricot",
  "note": "Calm, a little younger",
  "dots": [
   "rgb(3,25,29)",
   "rgb(14,90,102)",
   "rgb(242,181,131)",
   "rgb(232,239,239)"
  ]
 },
 {
  "id": "indigo",
  "name": "Indigo and saffron",
  "note": "Boldest, most Indian",
  "dots": [
   "rgb(18,11,43)",
   "rgb(70,51,143)",
   "rgb(243,187,92)",
   "rgb(238,236,241)"
  ]
 },
 {
  "id": "graphite",
  "name": "Graphite and copper",
  "note": "Modern and quiet",
  "dots": [
   "rgb(15,16,17)",
   "rgb(59,63,68)",
   "rgb(229,162,124)",
   "rgb(236,237,238)"
  ]
 },
 {
  "id": "steel",
  "name": "Steel blue and silver",
  "note": "Closest to a fintech app",
  "dots": [
   "rgb(10,20,31)",
   "rgb(31,92,148)",
   "rgb(175,203,230)",
   "rgb(232,238,242)"
  ]
 }
];
  var root = document.documentElement, q = new URLSearchParams(location.search), timer = 0, bar;
  var at = Math.max(0, LIST.findIndex(function (s) { return s.id === q.get('color'); }));
  var brown = q.get('logo') === 'brown';

  function paint() {
    root.dataset.scheme = LIST[at].id;
    root.dataset.logo = brown ? 'brown' : 'match';
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = LIST[at].dots[0];
    dispatchEvent(new Event('schemechange'));
    if (!bar) return;
    bar.querySelector('b').textContent = LIST[at].name;
    bar.querySelector('.tryon__name span').textContent = (at + 1) + ' of ' + LIST.length + '. ' + LIST[at].note;
    bar.querySelectorAll('.tryon__chip').forEach(function (c, i) { c.setAttribute('aria-pressed', i === at); });
    bar.querySelector('[data-logo-switch]').textContent = brown ? 'Logo: original brown' : 'Logo: matched';
  }
  function address(url) {
    url.searchParams.set('color', LIST[at].id);
    if (brown) url.searchParams.set('logo', 'brown'); else url.searchParams.delete('logo');
    return url;
  }
  function change(fn) {
    fn();
    paint(); // no fade: it would swallow quick taps
    try { history.replaceState(history.state, '', address(new URL(location.href))); } catch (e) { /* opened as a file: the links still carry the color */ }
  }
  function go(n) { change(function () { at = (n + LIST.length) % LIST.length; }); }
  function stop() { if (timer) { clearInterval(timer); timer = 0; bar.querySelector('[data-play]').textContent = 'Play all'; } }
  paint();

  // Every link inside the preview keeps the color that is showing
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || /^(#|mailto:|tel:)/.test(a.getAttribute('href'))) return;
    var u = new URL(a.href);
    if (u.protocol === location.protocol && u.host === location.host && /(\/|\.html)$/.test(u.pathname)) a.href = address(u).href;
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    var arrow = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="logo-tint" color-interpolation-filters="sRGB"><feFlood style="flood-color:rgb(var(--k-613f17))"/><feComposite in2="SourceAlpha" operator="in"/></filter></svg>');
    bar = document.createElement('div');
    bar.className = 'tryon'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Try color schemes');
    bar.innerHTML = '<button class="tryon__step" data-go="-1" aria-label="Previous colors">' + arrow('M15 5l-7 7 7 7') + '</button><button class="tryon__name" data-more aria-expanded="false"><b></b><span></span></button><button class="tryon__step" data-go="1" aria-label="Next colors">' + arrow('M9 5l7 7-7 7') + '</button>'
      + '<div class="tryon__set">' + LIST.map(function (s, i) { return '<button class="tryon__chip" data-pick="' + i + '" aria-label="' + s.name + '" title="' + s.name + '">' + s.dots.map(function (d) { return '<i style="background:' + d + '"></i>'; }).join('') + '</button>'; }).join('') + '</div>'
      + '<div class="tryon__tools"><button class="tryon__text" data-play>Play all</button><button class="tryon__text" data-logo-switch></button></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if ('play' in b.dataset) { if (timer) return stop(); b.textContent = 'Stop'; timer = setInterval(function () { go(at + 1); }, 3500); return go(at + 1); }
      if ('more' in b.dataset) return b.setAttribute('aria-expanded', bar.classList.toggle('is-open'));
      stop();
      if (b.dataset.go) go(at + +b.dataset.go);
      else if (b.dataset.pick) go(+b.dataset.pick);
      else change(function () { brown = !brown; });
    });
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.altKey || e.metaKey || !/^Arrow(Left|Right)$/.test(e.key) || e.target.closest('input,select,textarea,[role=tab],dialog')) return;
      stop(); go(at + (e.key === 'ArrowRight' ? 1 : -1));
    });
    paint();
  });
})();
