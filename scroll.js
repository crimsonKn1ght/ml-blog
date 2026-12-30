/* Scroll effects for the homepage and project pages: blocks ease into view
   as they are reached, and a constellation draws itself down the timeline.
   Nothing here runs for visitors who ask for reduced motion. */
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  /* ---- Blocks ease into view ---- */

  var selector = [
    '.section-heading', '.research-item', '.project-grid', '.timeline li', '.recognition',
    '.articles-callout > *', '.contact > *',
    '.site-shell main > section > *'
  ].join(',');

  var observer = new IntersectionObserver(function (entries) {
    var shown = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      /* Blocks that arrive together follow each other in. */
      entry.target.style.transitionDelay = shown * 70 + 'ms';
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
      shown++;
    });
  }, { threshold: 0.05 });

  /* Only blocks still below the screen are hidden, so nothing that is
     already in view flickers, whatever position the page opens at. */
  document.querySelectorAll(selector).forEach(function (block) {
    if (block.getBoundingClientRect().top < window.innerHeight) return;
    block.classList.add('reveal');
    observer.observe(block);
  });

  /* ---- Constellation down the timeline ---- */

  var timeline = document.querySelector('.timeline');
  if (!timeline) return;

  var SVG = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(SVG, 'svg');
  var line = document.createElementNS(SVG, 'polyline');
  svg.setAttribute('class', 'constellation');
  svg.setAttribute('aria-hidden', 'true');
  svg.appendChild(line);
  timeline.classList.add('has-constellation');
  timeline.appendChild(svg);

  /* Stars step left and right so the line reads as a constellation. */
  var offsets = [14, 6, 21, 9, 18];
  var items = timeline.querySelectorAll('li');
  var stars = [], points = [], lengths = [], waiting = false;

  items.forEach(function () {
    var star = document.createElementNS(SVG, 'circle');
    star.setAttribute('r', 2.4);
    svg.appendChild(star);
    stars.push(star);
  });

  function layout() {
    points = [];
    lengths = [0];
    items.forEach(function (item, i) {
      var heading = item.querySelector('h3') || item;
      var y = heading.getBoundingClientRect().top - timeline.getBoundingClientRect().top + 14;
      points.push({ x: offsets[i % offsets.length], y: y });
      stars[i].setAttribute('cx', points[i].x);
      stars[i].setAttribute('cy', y);
      if (i) {
        lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, y - points[i - 1].y));
      }
    });
    svg.setAttribute('height', timeline.offsetHeight);
    line.setAttribute('points', points.map(function (p) { return p.x + ',' + p.y; }).join(' '));
    line.style.strokeDasharray = lengths[lengths.length - 1];
    update();
  }

  /* The line is drawn as far as a point a little below mid-screen. */
  function update() {
    waiting = false;
    if (points.length < 2) return;
    var tip = window.innerHeight * 0.62 - timeline.getBoundingClientRect().top;
    var drawn = 0;
    points.forEach(function (point, i) {
      stars[i].classList.toggle('lit', tip >= point.y);
      var next = points[i + 1];
      if (!next || tip < point.y) return;
      var part = Math.min((tip - point.y) / (next.y - point.y), 1);
      drawn = lengths[i] + part * (lengths[i + 1] - lengths[i]);
    });
    line.style.strokeDashoffset = lengths[lengths.length - 1] - drawn;
  }

  function onScroll() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
})();
