/* Night sky behind every page. The still stars are painted once to an
   off-screen canvas, so each frame only redraws the few that move. */
(function () {
  'use strict';

  var canvas = document.createElement('canvas');
  canvas.id = 'sky';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.prepend(canvas);

  var still = document.createElement('canvas');
  var stillCtx = still.getContext('2d');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Rough star colours from hot (blue) to cool (orange). White is listed
     more than once so that most stars stay neutral. */
  var colours = ['155,185,255', '200,215,255', '255,255,255', '255,255,255', '255,244,225', '255,214,170'];
  var width = 0, height = 0, twinklers = [], meteor = null, nextMeteor = 0, frame = 0, last = 0;

  /* Seeded, so the sky looks the same on every page of the site. */
  var seed;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function dot(target, x, y, radius, colour, alpha) {
    target.beginPath();
    target.arc(x, y, radius, 0, Math.PI * 2);
    target.fillStyle = 'rgba(' + colour + ',' + alpha + ')';
    target.fill();
  }

  function paintStill() {
    var i, x, y, colour, area = width * height;
    seed = 1987;
    twinklers = [];
    stillCtx.clearRect(0, 0, width, height);

    /* Milky Way: many very faint stars scattered around a diagonal. */
    for (i = 0; i < area / 900; i++) {
      var t = random();
      var spread = (random() + random() + random() - 1.5) * height * 0.22;
      dot(stillCtx, t * width, height * (0.9 - 0.8 * t) + spread, random() * 0.6 + 0.2, '200,210,255', random() * 0.28 + 0.05);
    }

    for (i = 0; i < area / 3200; i++) {
      x = random() * width;
      y = random() * height;
      colour = colours[Math.floor(random() * colours.length)];
      var size = Math.pow(random(), 4) * 1.4 + 0.35;
      if (random() < 0.12) {
        twinklers.push({ x: x, y: y, r: size + 0.2, c: colour, phase: random() * 6.28, speed: 0.6 + random() * 1.4 });
      } else {
        dot(stillCtx, x, y, size, colour, 0.25 + random() * 0.55);
      }
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(still, 0, 0, width, height);
    twinklers.forEach(function (s) {
      var glow = 0.55 + 0.4 * Math.sin(s.phase + time / 1000 * s.speed);
      dot(ctx, s.x, s.y, s.r, s.c, glow);
      if (s.r > 1.3) dot(ctx, s.x, s.y, s.r * 3, s.c, glow * 0.1);
    });
    if (meteor) drawMeteor(time);
    else if (!reduceMotion.matches && time > nextMeteor) {
      meteor = { x: Math.random() * width * 0.7, y: Math.random() * height * 0.4, start: time };
    }
  }

  function drawMeteor(time) {
    var age = (time - meteor.start) / 900;
    if (age >= 1) {
      meteor = null;
      nextMeteor = time + 9000 + Math.random() * 12000;
      return;
    }
    var x = meteor.x + age * 260, y = meteor.y + age * 120;
    var tail = ctx.createLinearGradient(x, y, x - 90, y - 42);
    tail.addColorStop(0, 'rgba(255,255,255,' + 0.8 * Math.sin(age * Math.PI) + ')');
    tail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 90, y - 42);
    ctx.stroke();
  }

  function tick(time) {
    /* About 30 frames a second is plenty for twinkling. */
    if (time - last > 32) {
      last = time;
      draw(time);
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    cancelAnimationFrame(frame);
    meteor = null;
    nextMeteor = performance.now() + 4000;
    if (reduceMotion.matches) draw(0);
    else frame = requestAnimationFrame(tick);
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    /* Phone browsers resize as the address bar hides; keep the sky then. */
    if (w === width && h <= height) return;
    width = w;
    height = h;
    [canvas, still].forEach(function (c) {
      c.width = w * ratio;
      c.height = h * ratio;
    });
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    stillCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintStill();
    start();
  }

  window.addEventListener('resize', resize);
  reduceMotion.addEventListener('change', start);
  resize();
})();
