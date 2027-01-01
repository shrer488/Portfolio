// Homepage projects: a two-column grid of the projects (each its image,
// title, year and feature tags, playing its video on hover), with the
// profile and nav in a header row above. It's the only view: the carousel
// stays in the page, hidden, only as the source of the projects' content
// (and for the intro to read from).
//
// The grid is built from the carousel's own slides and project panels, so
// it never drifts out of step with them. On phones it's the whole homepage:
// one column, no carousel (styles.css).
(function () {
  var root = document.documentElement;
  var page = document.querySelector('.page');
  var nav = document.querySelector('.nav');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.carousel .slide'));
  if (!page || !nav || !slides.length) return;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;   // no hover states on touch

  // ---- the grid ----------------------------------------------------------
  var grid = document.createElement('div');
  grid.className = 'work-grid';
  grid.setAttribute('aria-label', 'Projects');
  var notchCards = [];
  slides.forEach(function (slide) {
    var i = slide.getAttribute('data-index');
    var panel = document.querySelector('.project-panel[data-index="' + i + '"]');
    var img = slide.querySelector('.slide-img');
    var vid = slide.querySelector('.slide-video');
    // The card reads like the details panel: the project's name small,
    // then its headline larger (the name without its trailing colon).
    var nameEl = panel && panel.querySelector('.project-name');
    var headEl = panel && panel.querySelector('.project-headline');
    var name = nameEl ? nameEl.textContent.trim().replace(/:$/, '') : '';
    var headline = headEl ? headEl.textContent.trim() : (panel ? panel.querySelector('.project-title').textContent : '');
    // The tags are the Scope items (not the Stack). Each tag keeps its
    // data-type, so the project's type (the first
    // feature, .meta-type) is highlighted on the card too.
    var tags = panel ? Array.prototype.map.call(panel.querySelectorAll('.meta-list:not(.meta-stack) p'), function (p) { return { text: p.textContent, type: p.getAttribute('data-type') }; }) : [];

    var a = document.createElement('a');
    a.className = 'work-card';
    // Projects still to come (data-soon) stay as plain cards, not links.
    if (slide.hasAttribute('data-soon')) a.classList.add('is-soon');
    else a.href = slide.getAttribute('data-href') || '#';
    if (/^https?:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener'; }
    var media = document.createElement('span');
    media.className = 'work-card-media';
    var im = document.createElement('img');
    im.src = img.getAttribute('src');
    im.alt = img.alt || '';
    im.loading = 'lazy';
    if (img.style.objectFit === 'contain') im.classList.add('is-contain');
    media.appendChild(im);
    if (vid && canHover) {
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.src = vid.getAttribute('src');
      if (vid.classList.contains('is-contain')) v.classList.add('is-contain');
      v.setAttribute('aria-hidden', 'true');
      media.appendChild(v);
      // Hover: start from the top and fade in once it actually has frames;
      // leaving fades it back out to the still, then pauses.
      var hideT = 0;
      a.addEventListener('mouseenter', function () {
        clearTimeout(hideT);
        v.currentTime = 0;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
      v.addEventListener('playing', function () { if (a.matches(':hover')) a.classList.add('is-playing'); });
      a.addEventListener('mouseleave', function () {
        a.classList.remove('is-playing');
        hideT = setTimeout(function () { v.pause(); }, 600);
      });
    }
    // AI builds (the slide's data-badge) get a small black label in a
    // notch cut out of the picture's top-left corner. The picture sits in
    // its own frame so the cut stays put while the picture zooms on hover.
    var badgeText = slide.getAttribute('data-badge');
    if (badgeText) {
      var frame = document.createElement('span');
      frame.className = 'work-card-frame';
      while (media.firstChild) frame.appendChild(media.firstChild);
      media.appendChild(frame);
      media.classList.add('has-badge');
      var badge = document.createElement('span');
      badge.className = 'work-card-badge';
      badge.textContent = badgeText;
      media.appendChild(badge);
      notchCards.push({ media: media, frame: frame, badge: badge });
    }
    a.appendChild(media);
    // The card's text (Figma, Frame 15982): a row with the name, a thin
    // line and the year at the left and the card's two tags (the slide's
    // data-card-tags, split on "|") as soft chips at the right; then the
    // headline below.
    var head = document.createElement('span');
    head.className = 'work-card-head';
    var meta = document.createElement('span');
    meta.className = 'work-card-meta';
    var nm = document.createElement('span');
    nm.className = 'work-card-name';
    nm.textContent = name;
    meta.appendChild(nm);
    // The project's year (its Timeline), after the name.
    var year = '';
    if (panel) Array.prototype.forEach.call(panel.querySelectorAll('.meta-label'), function (l) {
      if (/timeline/i.test(l.textContent) && l.nextElementSibling) year = l.nextElementSibling.textContent.trim();
    });
    if (year) {
      var sep = document.createElement('span');
      sep.className = 'work-card-sep';
      sep.setAttribute('aria-hidden', 'true');
      meta.appendChild(sep);
      var yr = document.createElement('span');
      yr.className = 'work-card-date';
      yr.textContent = year;
      meta.appendChild(yr);
    }
    head.appendChild(meta);
    var chipList = (slide.getAttribute('data-card-tags') || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
    if (chipList.length) {
      var chips = document.createElement('span');
      chips.className = 'work-card-chips';
      chipList.forEach(function (c) {
        var ch = document.createElement('span');
        ch.className = 'work-card-chip';
        ch.textContent = c;
        chips.appendChild(ch);
      });
      head.appendChild(chips);
    }
    a.appendChild(head);
    var h = document.createElement('span');
    h.className = 'work-card-title';
    h.textContent = headline;
    a.appendChild(h);
    // The description shows only in the phone layout's single column.
    var descEl = panel && panel.querySelector('.project-desc');
    if (descEl) {
      var d = document.createElement('span');
      d.className = 'work-card-desc';
      d.textContent = descEl.textContent;
      a.appendChild(d);
    }
    // The same "View" pill as the carousel's images follows the pointer.
    var vc = document.getElementById('viewCursor');
    if (vc && canHover) {
      // (it lives inside the scaled page, so pointer coordinates are mapped into it)
      var follow = function (e) {
        var r = page.style.transform ? page.getBoundingClientRect() : { left: 0, top: 0, width: page.offsetWidth }, k = r.width / (page.offsetWidth || 1) || 1;
        vc.style.left = (e.clientX - r.left) / k + 'px'; vc.style.top = (e.clientY - r.top) / k + 'px';
      };
      media.addEventListener('mouseenter', function (e) {
        follow(e);
        vc.classList.toggle('is-external', a.target === '_blank');
        vc.querySelector('.view-label').textContent = a.classList.contains('is-soon') ? 'Coming Soon' : (slide.getAttribute('data-view-label') || 'View');
        vc.classList.add('visible');
        media.style.cursor = 'none';
        media.addEventListener('mousemove', follow);
      });
      media.addEventListener('mouseleave', function () {
        vc.classList.remove('visible');
        media.style.cursor = '';
        media.removeEventListener('mousemove', follow);
      });
    }
    a.addEventListener('click', function (e) {
      if (a.classList.contains('is-soon')) { e.preventDefault(); return; }
      if (a.target === '_blank') return;   // off-site: a new tab, no transition
      if (window.pageTransition) {
        e.preventDefault();
        window.pageTransition.navigate(a.getAttribute('href'), e.clientX, e.clientY);
      }
    });
    grid.appendChild(a);
  });
  page.appendChild(grid);

  // Cut each AI build's notch to fit its label: an L-shaped mask, the
  // label's box (plus room around it) taken out of the top-left corner,
  // every corner of the cut rounded. Measured once fonts are in, and again
  // if the label changes size.
  function cutNotch(c) {
    var b = c.badge;
    var W = Math.round(b.offsetLeft + b.offsetWidth + 9);
    var H = Math.round(b.offsetTop + b.offsetHeight + 8);
    if (!b.offsetWidth) return;
    var r = 10, BW = W + r, BH = H + r;
    var d = 'M' + W + ',' + r + 'A' + r + ',' + r + ' 0 0 1 ' + BW + ',0L' + BW + ',' + BH + 'L0,' + BH +
      'L0,' + (H + r) + 'A' + r + ',' + r + ' 0 0 1 ' + r + ',' + H + 'L' + (W - r) + ',' + H +
      'A' + r + ',' + r + ' 0 0 0 ' + W + ',' + (H - r) + 'Z';
    var svg = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='" + BW + "' height='" + BH + "'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E\")";
    var full = 'linear-gradient(#000,#000)';
    var img = svg + ',' + full + ',' + full;
    // The pieces overlap by 1px, so no seam shows on a dark picture.
    var pos = '0 0,' + (BW - 1) + 'px 0,0 ' + (BH - 1) + 'px';
    var size = BW + 'px ' + BH + 'px,100% 100%,100% 100%';
    // The image's thin border (as in the case studies), drawn along the
    // cut too: the whole outline, 1px inside the shape.
    var MW = c.media.offsetWidth, MH = c.media.offsetHeight, q = 4;
    if (MW && MH) {
      var o = 'M' + W + ',' + r + 'A' + r + ',' + r + ' 0 0 1 ' + (W + r) + ',0L' + (MW - q) + ',0A' + q + ',' + q + ' 0 0 1 ' + MW + ',' + q +
        'L' + MW + ',' + (MH - q) + 'A' + q + ',' + q + ' 0 0 1 ' + (MW - q) + ',' + MH + 'L' + q + ',' + MH + 'A' + q + ',' + q + ' 0 0 1 0,' + (MH - q) +
        'L0,' + (H + r) + 'A' + r + ',' + r + ' 0 0 1 ' + r + ',' + H + 'L' + (W - r) + ',' + H + 'A' + r + ',' + r + ' 0 0 0 ' + W + ',' + (H - r) + 'Z';
      if (!c.outline) {
        c.outline = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        c.outline.setAttribute('class', 'work-card-outline');
        c.outline.setAttribute('aria-hidden', 'true');
        c.media.appendChild(c.outline);
      }
      var cid = 'notch-' + notchCards.indexOf(c);
      c.outline.setAttribute('viewBox', '0 0 ' + MW + ' ' + MH);
      c.outline.innerHTML = '<defs><clipPath id="' + cid + '"><path d="' + o + '"/></clipPath></defs>' +
        '<path d="' + o + '" fill="none" stroke="rgba(0,0,0,0.1)" stroke-width="2" clip-path="url(#' + cid + ')"/>';
    }
    ['mask', 'webkitMask'].forEach(function (k) {
      c.frame.style[k + 'Image'] = img;
      c.frame.style[k + 'Position'] = pos;
      c.frame.style[k + 'Size'] = size;
      c.frame.style[k + 'Repeat'] = 'no-repeat';
    });
  }
  function cutAll() { notchCards.forEach(cutNotch); }
  cutAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(cutAll);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(cutAll);
    notchCards.forEach(function (c) { ro.observe(c.badge); ro.observe(c.media); });
  }

  // First view: the projects wait (html.cards-wait, set in index.html's
  // head) until the page's text is most of the way melted in, then come in
  // one after another (styles.css, .cards-in): each image swells out of a
  // small organic blob into the card, sharp throughout, the picture
  // settling from a slight zoom, and its text fades up just after.
  Array.prototype.forEach.call(grid.children, function (c, i) { c.style.setProperty('--i', i); });

  // The opening: each image is cut to a soft, irregular blob (a few slow
  // waves round a circle, different for every card, drifting as it moves)
  // that swells into a rounded rectangle whose corners slowly sharpen into
  // the card's, slowing right down as it reaches the edges. The blob's edge wears the page transition's lens
  // (transition.js): a soft turquoise glow just inside and a bright thin
  // line, drawn on a small SVG over the card, fading as it settles. Driven
  // from one loop; only the cards in view play it (the rest simply show).
  if (root.classList.contains('cards-wait')) {
    var DUR = 2.0, STAGGER = 0.3;   // seconds; keep in step with the text's --d in styles.css
    var NS = 'http://www.w3.org/2000/svg';
    // cubic-bezier(0.3, 0.3, 0.05, 1): gets going at once, then a long,
    // slow final stretch as it reaches the card's edges
    var ease = (function (x1, y1, x2, y2) {
      function at(a, b, t) { return ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t; }
      return function (x) {
        if (x <= 0) return 0; if (x >= 1) return 1;
        var lo = 0, hi = 1, t = x;
        for (var k = 0; k < 22; k++) { t = (lo + hi) / 2; if (at(x1, x2, t) < x) lo = t; else hi = t; }
        return at(y1, y2, t);
      };
    })(0.3, 0.3, 0.05, 1);

    var cardsIn = function () {
      if (!root.classList.contains('cards-wait')) return;
      var vh = window.innerHeight, plays = [];
      Array.prototype.forEach.call(grid.querySelectorAll('.work-card-media'), function (m, i) {
        var r = m.getBoundingClientRect();
        if (!(r.bottom > 0 && r.top < vh) || document.hidden) return;
        var w = m.offsetWidth, h = m.offsetHeight;
        var card = m.parentNode;
        card.style.position = 'relative';
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'work-card-lens');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('width', w); svg.setAttribute('height', h);
        var cid = 'card-lens-' + i;
        svg.innerHTML =
          '<defs><clipPath id="' + cid + '"><path/></clipPath></defs>' +
          '<g clip-path="url(#' + cid + ')">' +
          '<path fill="none" stroke="rgba(64, 224, 208, 0.32)" stroke-width="22"/>' +
          '<path fill="none" stroke="rgba(255, 140, 210, 0.12)" stroke-width="8"/>' +
          '</g>' +
          '<path fill="none" stroke="rgba(255, 255, 255, 0.9)" stroke-width="1.5"/>';
        card.insertBefore(svg, m.nextSibling);
        m.style.opacity = '0';
        plays.push({
          m: m, svg: svg, paths: svg.querySelectorAll('path'), w: w, h: h, delay: i * STAGGER,
          waves: [2, 3, 5].map(function (k, j) { return { k: k, a: [0.18, 0.1, 0.05][j], p: Math.random() * 6.283, sp: (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.6) }; }),
          done: false
        });
      });
      root.classList.add('cards-in');
      void grid.offsetHeight;   // (the waiting state applies first, so the text moves from it)
      root.classList.remove('cards-wait');
      setTimeout(function () { root.classList.remove('cards-in'); }, 5200);
      if (!plays.length) return;

      var N = 72;
      function shape(c, e, time) {
        var cx = c.w / 2, cy = c.h / 2, R = Math.min(c.w, c.h) * 0.2;
        var calm = 1 - e;   // the wobble dies down as it lands
        var pts = [];
        for (var j = 0; j < N; j++) {
          var a = j / N * 6.283, co = Math.cos(a), sn = Math.sin(a);
          var r = R;
          c.waves.forEach(function (v) { r += R * v.a * Math.sin(v.k * a + v.p + v.sp * time) * (0.5 + 0.5 * calm); });
          // Where this ray meets a rounded rectangle the card's size (a
          // superellipse, |x/cx|^n + |y/cy|^n = 1) whose corners sharpen as
          // it lands, n rising from 2 (an oval) to nearly square, so the
          // sides arrive softly and together rather than snapping flat.
          // It settles 14px past the card's sides, so the last of the
          // corners' rounding lies outside the card and nothing snaps when
          // the clip comes off.
          var n = 2 + 38 * Math.pow(e, 3), grow = 14 * e * e;
          var d = Math.pow(Math.pow(Math.abs(co) / (cx + grow), n) + Math.pow(Math.abs(sn) / (cy + grow), n), -1 / n);
          var rr = r + (d - r) * e;
          pts.push([cx + co * rr, cy + sn * rr]);
        }
        // Smooth closed curve through the points, as transition.js draws it.
        function mid(p, q) { return ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1); }
        var dd = 'M' + mid(pts[N - 1], pts[0]);
        for (var k = 0; k < N; k++) dd += 'Q' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1) + ' ' + mid(pts[k], pts[(k + 1) % N]);
        return dd + 'Z';
      }

      var t0 = 0;
      var frame = function (now) {
        if (!t0) t0 = now;
        var t = (now - t0) / 1000, busy = false;
        plays.forEach(function (c) {
          if (c.done) return;
          var q = (t - c.delay) / DUR;
          if (q <= 0) { busy = true; return; }
          if (q >= 1) {
            c.done = true;
            c.m.style.clipPath = ''; c.m.style.opacity = '';
            c.svg.remove();
            return;
          }
          busy = true;
          var e = ease(q), d = shape(c, e, t);
          c.m.style.clipPath = 'path("' + d + '")';
          c.m.style.opacity = Math.min(1, q * 5).toFixed(3);
          c.paths.forEach(function (p) { p.setAttribute('d', d); });
          // The lens fades in with the blob and away as it settles.
          c.svg.style.opacity = (Math.min(1, q * 5) * (1 - Math.max(0, (q - 0.55) / 0.45))).toFixed(3);
        });
        if (busy) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };
    window.addEventListener('textmelt:formed', cardsIn);
    window.addEventListener('textmelt:done', cardsIn);
    setTimeout(cardsIn, 8000);   // never leave them hidden
  }

  // The grid is the only view above the phone layout: a window opened
  // narrow (no is-grid from index.html's head) and then widened switches to
  // it too, rather than showing the hidden carousel.
  window.addEventListener('resize', function () {
    root.classList.toggle('is-grid', window.innerWidth > 780);
  });

  // The header isn't sticky: the profile and nav scroll away with the
  // projects, and the wheel scrolls the grid wherever the pointer is.
  // They're moved directly, once per frame at most: a CSS variable on the
  // page would have every element on it re-checked on each scroll event,
  // which is what made scrolling lag.
  var header = [document.querySelector('.home-name'), document.querySelector('.profile'), document.querySelector('.nav')].filter(Boolean);
  var queued = false;
  function place() {
    queued = false;
    var y = root.classList.contains('is-grid') ? grid.scrollTop : 0;
    var t = y ? '0 ' + (-y) + 'px' : '';
    header.forEach(function (el) { el.style.translate = t; });
  }
  grid.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(place); }
  }, { passive: true });
  window.addEventListener('resize', place);

  // Between the phone layout and 1440px the page is a fixed 1440 x 838
  // canvas scaled to the window's width (script.js), which on a taller
  // window ends partway down. Make it run on to the bottom of the window.
  function fill() {
    var scaled = window.innerWidth > 780 && window.innerWidth < 1440;
    page.style.height = scaled ? Math.max(838, window.innerHeight * 1440 / window.innerWidth) + 'px' : '';
  }
  window.addEventListener('resize', fill);
  fill();

  // The footer closes the grid and scrolls with it. As it comes into view
  // a stronger glow rises behind the page (styles.css, .footer-glow).
  var footer = document.querySelector('.home-footer');
  if (footer) {
    grid.appendChild(footer);
    var glow = document.createElement('div');
    glow.className = 'footer-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(glow, document.body.firstChild);
    var glowQueued = false;
    var lift = function () {
      glowQueued = false;
      var r = footer.getBoundingClientRect();
      var p = r.height ? (window.innerHeight - r.top) / r.height : 0;
      glow.style.opacity = Math.max(0, Math.min(1, p)).toFixed(3);
    };
    var queueLift = function () {
      if (!glowQueued) { glowQueued = true; requestAnimationFrame(lift); }
    };
    grid.addEventListener('scroll', queueLift, { passive: true });
    window.addEventListener('scroll', queueLift, { passive: true });   // phones scroll the page itself
    window.addEventListener('resize', queueLift);
    lift();
    var toTop = function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // still opens in a new tab
      e.preventDefault();
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      (root.classList.contains('is-grid') ? grid : window).scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    };
    footer.querySelector('.home-footer-top').addEventListener('click', toTop);
    footer.querySelector('.home-footer-work').addEventListener('click', toTop);   // already on the work page
  }

  window.addEventListener('wheel', function (e) {
    if (!root.classList.contains('is-grid') || grid.contains(e.target)) return;
    grid.scrollTop += e.deltaY;
  }, { passive: true });
})();
