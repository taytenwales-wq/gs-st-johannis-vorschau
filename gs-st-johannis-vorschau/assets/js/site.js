/* Grundschule St. Johannis – Navigation, Menü, Bildergalerie */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-loaded'); }); });

  /* Jahreszeit per #fruehling, #sommer, #herbst, #winter oder #auto umschalten */
  window.addEventListener('hashchange', function () {
    var S = ['fruehling', 'sommer', 'herbst', 'winter'], h = location.hash.slice(1);
    var m = new Date().getMonth(), auto = m < 2 || m > 10 ? 'winter' : m < 5 ? 'fruehling' : m < 8 ? 'sommer' : 'herbst';
    try {
      if (S.indexOf(h) > -1) { localStorage.setItem('jahreszeit', h); root.setAttribute('data-season', h); }
      else if (h === 'auto') { localStorage.removeItem('jahreszeit'); root.setAttribute('data-season', auto); }
    } catch (e) { if (S.indexOf(h) > -1) root.setAttribute('data-season', h); }
  });

  /* Kopfzeile: Schatten beim Scrollen */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 4); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Abschnittsnavigation: aktive Seite sichtbar machen */
  var activeChip = document.querySelector('.subnav a[aria-current="page"]');
  if (activeChip) {
    var list = activeChip.closest('ul');
    list.scrollLeft = activeChip.offsetLeft - list.clientWidth / 2 + activeChip.clientWidth / 2;
  }

  /* Desktop-Navigation mit Untermenüs */
  var items = Array.prototype.slice.call(document.querySelectorAll('.nav-item[data-has-panel]'));
  var hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function closeAll(except) {
    items.forEach(function (it) {
      if (it !== except) {
        it.classList.remove('is-open');
        var b = it.querySelector('.nav-trigger');
        if (b) b.setAttribute('aria-expanded', 'false');
      }
    });
  }
  items.forEach(function (it) {
    var btn = it.querySelector('.nav-trigger');
    var timer;
    function open() { clearTimeout(timer); closeAll(it); it.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    function close() { it.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function () { it.classList.contains('is-open') ? close() : open(); });
    if (hoverCapable) {
      it.addEventListener('mouseenter', function () { timer = setTimeout(open, 60); });
      it.addEventListener('mouseleave', function () { clearTimeout(timer); timer = setTimeout(close, 140); });
    }
    it.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); btn.focus(); }
    });
    it.addEventListener('focusout', function (e) {
      if (!it.contains(e.relatedTarget)) close();
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-item')) closeAll();
  });

  /* Mobiles Menü */
  var menu = document.getElementById('mobile-menu');
  var openBtn = document.querySelector('[data-menu-open]');
  var closeBtn = document.querySelector('[data-menu-close]');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if ('inert' in menu) menu.inert = !open;
    document.body.classList.toggle('menu-open', open);
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { setTimeout(function () { closeBtn.focus(); }, 30); } else { openBtn.focus(); }
  }
  if (menu && openBtn && closeBtn) {
    if ('inert' in menu) menu.inert = true;
    openBtn.addEventListener('click', function () { setMenu(true); });
    closeBtn.addEventListener('click', function () { setMenu(false); });
    menu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
      if (e.key === 'Tab') {
        var f = menu.querySelectorAll('a, button');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    menu.querySelectorAll('.m-toggle').forEach(function (t) {
      t.addEventListener('click', function () {
        var sub = document.getElementById(t.getAttribute('aria-controls'));
        var isOpen = t.getAttribute('aria-expanded') === 'true';
        t.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        sub.classList.toggle('is-open', !isOpen);
      });
    });
    window.matchMedia('(min-width: 1060px)').addEventListener('change', function (m) { if (m.matches && menu.classList.contains('is-open')) setMenu(false); });
  }

  /* Bildergalerie mit Großansicht */
  var galleries = document.querySelectorAll('[data-gallery]');
  if (!galleries.length || typeof HTMLDialogElement !== 'function') return;

  var dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Bildansicht');
  dlg.innerHTML =
    '<div class="lightbox-bar"><span class="lightbox-count" aria-live="polite"></span>' +
    '<button class="icon-btn" type="button" data-lb-close aria-label="Bildansicht schließen">' + svg('x') + '</button></div>' +
    '<div class="lightbox-stage"><img alt=""></div>' +
    '<div class="lightbox-nav"><button class="icon-btn" type="button" data-lb-prev aria-label="Vorheriges Bild">' + svg('l') + '</button>' +
    '<button class="icon-btn" type="button" data-lb-next aria-label="Nächstes Bild">' + svg('r') + '</button></div>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('img');
  var count = dlg.querySelector('.lightbox-count');
  var list = [], index = 0, startX = null;

  function svg(k) {
    var p = k === 'x' ? 'M18 6 6 18M6 6l12 12' : k === 'l' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6';
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }
  function show(i, animate) {
    index = (i + list.length) % list.length;
    var item = list[index];
    var apply = function () {
      img.src = item.getAttribute('href');
      img.alt = (item.querySelector('img') || {}).alt || '';
      count.textContent = 'Bild ' + (index + 1) + ' von ' + list.length;
    };
    if (animate) {
      img.classList.add('is-swapping');
      setTimeout(function () { apply(); img.onload = function () { img.classList.remove('is-swapping'); }; }, 120);
    } else { apply(); }
    var multi = list.length > 1;
    dlg.querySelector('.lightbox-nav').style.visibility = multi ? 'visible' : 'hidden';
  }
  galleries.forEach(function (g) {
    var links = Array.prototype.slice.call(g.querySelectorAll('a.gallery-item'));
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        list = links; show(i, false);
        dlg.showModal();
      });
    });
  });
  dlg.querySelector('[data-lb-close]').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('[data-lb-prev]').addEventListener('click', function () { show(index - 1, true); });
  dlg.querySelector('[data-lb-next]').addEventListener('click', function () { show(index + 1, true); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lightbox-stage')) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(index - 1, true);
    if (e.key === 'ArrowRight') show(index + 1, true);
  });
  dlg.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) show(index + (dx < 0 ? 1 : -1), true);
    startX = null;
  });
})();

/* =========================================================
   Jahreszeiten-Szene: Schnee, Blüten, Pollen & Schmetterlinge, Laub
   ========================================================= */
(function () {
  var canvases = Array.prototype.slice.call(document.querySelectorAll('canvas.scene'));
  if (!canvases.length || !window.requestAnimationFrame) return;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var toggle = document.querySelector('.scene-toggle');
  var paused = false;
  try { paused = localStorage.getItem('szene-pause') === '1'; } catch (e) {}
  if (toggle) toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');

  var LEAF = [
    new Path2D('M12 1.5l1.7 3.9 2.8-1.3-.6 3.6 3.6-.6-1.7 3.2 3.7 1.3-3.4 1.9 1.3 2.6-3.6-.4.2 3.2-3.2-1.9-.5 2.8h-1.6l-.5-2.8-3.2 1.9.2-3.2-3.6.4 1.3-2.6L2.4 11.6l3.7-1.3-1.7-3.2 3.6.6-.6-3.6 2.8 1.3Z'),
    new Path2D('M20.5 3.5C12 3 4.5 6.8 4 14.2c-.1 1.6.3 3.1 1 4.3L3 20.6l1.1 1.1 2-2c1.3.9 2.9 1.3 4.6 1.1C18 20 21.4 12.6 20.5 3.5Z'),
    new Path2D('M12 2c1.6 1.2 1 2.7 2.4 3.3 1.5.6 2.6-.6 3.4.6.8 1.3-.9 2.2-.4 3.5.5 1.4 2.4 1.2 2.4 2.7s-1.9 1.4-2.4 2.8c-.4 1.3 1 2.4.1 3.4-1 1-2.2-.2-3.5.5-1.1.6-.7 2.2-2 2.7v2.5h-1.2v-2.5c-1.3-.5-.9-2.1-2-2.7-1.3-.7-2.5.5-3.5-.5-.9-1 .5-2.1.1-3.4-.5-1.4-2.4-1.3-2.4-2.8s1.9-1.3 2.4-2.7c.5-1.3-1.2-2.2-.4-3.5.8-1.2 1.9 0 3.4-.6C11 4.7 10.4 3.2 12 2Z')
  ];
  var CFG = {
    winter:    { n: 150, colors: ['#ffffff'] },
    fruehling: { n: 36, colors: ['#f6b7c8', '#f0a0b6', '#fbd3de', '#ffffff', '#e98aa5'] },
    sommer:    { n: 34, colors: ['#ffd76a', '#ffc94a', '#fff1b0', '#ffb347'] },
    herbst:    { n: 22, colors: ['#a64a22', '#d9822b', '#e0a23a', '#9c3b33', '#8a8f3c', '#c0632a'] }
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  function Scene(cv) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.parts = []; this.flies = [];
    this.head = cv.getAttribute('data-scene') === 'head';
    this.visible = true; this.t = 0;
  }
  Scene.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  Scene.prototype.init = function () {
    this.season = root.getAttribute('data-season') || 'herbst';
    var c = CFG[this.season], area = Math.max(0.35, Math.min(1.2, (this.w * this.h) / (1440 * 760)));
    var n = Math.round(c.n * area * (this.head ? 0.55 : 1));
    this.parts = []; this.flies = [];
    for (var i = 0; i < n; i++) this.parts.push(this.make(true));
    if (this.season === 'sommer' && !this.head) {
      for (var k = 0; k < (this.w < 700 ? 1 : 2); k++) this.flies.push({ x: rnd(0.1, 0.9) * this.w, y: rnd(0.15, 0.6) * this.h, a: rnd(0, 6.28), s: rnd(0.8, 1.1), col: k ? '#e4553f' : '#f28c28', ph: rnd(0, 6) });
    }
  };
  Scene.prototype.make = function (anywhere) {
    var s = this.season, c = CFG[s], p = { col: pick(c.colors), ph: rnd(0, 6.28) };
    p.x = rnd(-20, this.w + 20);
    if (s === 'winter') {
      p.z = rnd(0.25, 1); p.r = 1 + p.z * 3.4; p.vy = 12 + p.z * 34; p.sw = rnd(8, 22);
      p.crystal = p.z > 0.86 && Math.random() < 0.6;
    } else if (s === 'fruehling') {
      p.r = rnd(5, 10); p.vy = rnd(14, 30); p.sw = rnd(20, 45); p.rot = rnd(0, 6.28); p.vr = rnd(-1.2, 1.2);
    } else if (s === 'sommer') {
      p.r = rnd(1.2, 3.2); p.vy = -rnd(6, 16); p.sw = rnd(10, 26); p.glow = Math.random() < 0.35;
      if (Math.random() < 0.18) { p.seed = true; p.r = rnd(5, 8); p.col = '#ffffff'; }
    } else {
      p.r = rnd(13, 22); p.vy = rnd(18, 36); p.sw = rnd(25, 60); p.rot = rnd(0, 6.28); p.vr = rnd(-1.6, 1.6); p.shape = (Math.random() * 3) | 0; p.flip = rnd(0, 6.28);
    }
    if (anywhere) p.y = rnd(0, this.h);
    else p.y = s === 'sommer' ? this.h + 10 : -20;
    return p;
  };
  Scene.prototype.step = function (dt) {
    var s = this.season;
    this.t += dt;
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      p.y += p.vy * dt;
      p.x += Math.sin(this.t * 0.8 + p.ph) * p.sw * dt;
      if (p.vr) p.rot += p.vr * dt;
      if ((p.vy > 0 && p.y > this.h + 24) || (p.vy < 0 && p.y < -24) || p.x < -40 || p.x > this.w + 40) this.parts[i] = this.make(false);
    }
    for (var k = 0; k < this.flies.length; k++) {
      var f = this.flies[k];
      f.a += (Math.sin(this.t * 0.7 + f.ph) * 0.9) * dt;
      f.x += Math.cos(f.a) * 38 * dt; f.y += Math.sin(f.a) * 22 * dt + Math.sin(this.t * 3 + f.ph) * 8 * dt;
      if (f.x < 20 || f.x > this.w - 20) f.a = Math.PI - f.a;
      if (f.y < 30 || f.y > this.h * 0.7) f.a = -f.a;
      f.x = Math.max(10, Math.min(this.w - 10, f.x)); f.y = Math.max(20, Math.min(this.h * 0.75, f.y));
    }
  };
  Scene.prototype.draw = function () {
    var c = this.ctx, s = this.season;
    c.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i];
      c.save(); c.translate(p.x, p.y);
      if (s === 'winter') {
        c.globalAlpha = 0.55 + p.z * 0.45;
        c.shadowColor = 'rgba(50,90,140,0.55)'; c.shadowBlur = 4;
        if (p.crystal) {
          c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.rotate(this.t * 0.3 + p.ph);
          for (var a = 0; a < 3; a++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-p.r * 1.8, 0); c.lineTo(p.r * 1.8, 0); c.stroke(); }
        } else { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, p.r, 0, 6.283); c.fill(); }
      } else if (s === 'fruehling') {
        c.rotate(p.rot); c.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(this.t * 2 + p.ph)));
        c.fillStyle = p.col; c.globalAlpha = 0.9;
        c.beginPath(); c.moveTo(0, -p.r); c.quadraticCurveTo(p.r * 0.9, -p.r * 0.2, 0, p.r); c.quadraticCurveTo(-p.r * 0.9, -p.r * 0.2, 0, -p.r); c.fill();
      } else if (s === 'sommer') {
        if (p.seed) {
          c.globalAlpha = 0.8; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 0.8; c.rotate(Math.sin(this.t + p.ph) * 0.3);
          for (var j = 0; j < 8; j++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -p.r); c.stroke(); }
          c.fillStyle = '#c9a46a'; c.beginPath(); c.arc(0, 0, 1.2, 0, 6.283); c.fill();
        } else {
          c.globalAlpha = 0.55 + 0.4 * Math.abs(Math.sin(this.t * 1.5 + p.ph));
          if (p.glow) { c.shadowColor = 'rgba(255,200,80,0.9)'; c.shadowBlur = 10; }
          c.fillStyle = p.col; c.beginPath(); c.arc(0, 0, p.r, 0, 6.283); c.fill();
        }
      } else {
        c.rotate(p.rot); c.scale(Math.cos(this.t * 1.6 + p.flip), 1);
        var sc = p.r / 24; c.scale(sc, sc); c.translate(-12, -12);
        c.fillStyle = p.col; c.globalAlpha = 0.92; c.fill(LEAF[p.shape]);
      }
      c.restore();
    }
    for (var k = 0; k < this.flies.length; k++) {
      var f = this.flies[k], flap = Math.abs(Math.sin(this.t * 12 + f.ph));
      c.save(); c.translate(f.x, f.y); c.rotate(Math.cos(f.a) * 0.3); c.scale(f.s, f.s);
      c.fillStyle = f.col;
      c.save(); c.scale(0.25 + 0.75 * flap, 1);
      c.beginPath(); c.ellipse(-6, -4, 7, 5.5, -0.4, 0, 6.283); c.ellipse(6, -4, 7, 5.5, 0.4, 0, 6.283); c.fill();
      c.globalAlpha = 0.85; c.beginPath(); c.ellipse(-4.5, 4, 4.5, 3.5, 0.5, 0, 6.283); c.ellipse(4.5, 4, 4.5, 3.5, -0.5, 0, 6.283); c.fill();
      c.restore();
      c.fillStyle = '#3b2a1f'; c.beginPath(); c.ellipse(0, 0, 1.3, 6, 0, 0, 6.283); c.fill();
      c.restore();
    }
  };

  var scenes = canvases.map(function (cv) { return new Scene(cv); });
  function setup() { scenes.forEach(function (s) { s.resize(); s.init(); s.draw(); }); }
  setup();

  var last = 0, raf = 0;
  function frame(ts) {
    raf = 0;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    var any = false;
    scenes.forEach(function (s) { if (s.visible) { s.step(dt); s.draw(); any = true; } });
    if (any) loop();
  }
  function running() { return !paused && !reduce.matches && !document.hidden; }
  function loop() { if (!raf && running()) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { scenes.forEach(function (s) { if (s.cv === e.target) s.visible = e.isIntersecting; }); });
      loop();
    });
    canvases.forEach(function (c) { io.observe(c); });
  }
  loop();

  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : loop(); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(setup, 150); });
  new MutationObserver(setup).observe(root, { attributes: true, attributeFilter: ['data-season'] });
  if (reduce.addEventListener) reduce.addEventListener('change', function () { reduce.matches ? stop() : loop(); });
  if (toggle) toggle.addEventListener('click', function () {
    paused = !paused;
    toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
    toggle.setAttribute('aria-label', paused ? 'Animation fortsetzen' : 'Animation anhalten');
    try { localStorage.setItem('szene-pause', paused ? '1' : '0'); } catch (e) {}
    paused ? stop() : loop();
  });
})();
