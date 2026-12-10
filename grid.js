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
    a.appendChild(media);
    // The name, then the headline, then the feature tags.
    var head = document.createElement('span');
    head.className = 'work-card-head';
    var nm = document.createElement('span');
    nm.className = 'work-card-name';
    nm.textContent = name;
    head.appendChild(nm);
    // The project's year (its Timeline) at the right, level with the name.
    var year = '';
    if (panel) Array.prototype.forEach.call(panel.querySelectorAll('.meta-label'), function (l) {
      if (/timeline/i.test(l.textContent) && l.nextElementSibling) year = l.nextElementSibling.textContent.trim();
    });
    if (year) {
      var yr = document.createElement('span');
      yr.className = 'work-card-date';
      yr.textContent = year;
      head.appendChild(yr);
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
    if (tags.length) {
      var t = document.createElement('span');
      t.className = 'work-card-tags';
      tags.forEach(function (tag) {
        var s = document.createElement('span');
        s.textContent = tag.text;
        if (tag.type) { s.className = 'work-card-type'; s.setAttribute('data-type', tag.type); }
        t.appendChild(s);
      });
      a.appendChild(t);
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
        vc.querySelector('.view-label').textContent = a.classList.contains('is-soon') ? 'Coming Soon' : 'View';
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

  // The header isn't sticky: the profile and nav scroll away with the
  // projects, and the wheel scrolls the grid wherever the pointer is.
  function setScroll(y) { page.style.setProperty('--grid-scroll', y); }
  grid.addEventListener('scroll', function () { setScroll(grid.scrollTop); }, { passive: true });
  window.addEventListener('wheel', function (e) {
    if (!root.classList.contains('is-grid') || grid.contains(e.target)) return;
    grid.scrollTop += e.deltaY;
  }, { passive: true });
})();
