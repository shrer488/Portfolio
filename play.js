// Gallery: every experiment from the page's sections (each section is a
// category) is gathered into three even columns (four on big screens, two on
// tablets, one on phones), each picture at its own height. Under each
// picture: its name, then a short line about it (split from data-caption
// at the dash).
// The filters above show one category at a time; the tiles fade out, are
// re-dealt, and fade back in.
(function () {
  var grid = document.querySelector('.play-grid');
  if (!grid) return;
  var cats = Array.prototype.slice.call(grid.querySelectorAll('.play-cat'));
  var items = [];
  cats.forEach(function (cat) {
    Array.prototype.forEach.call(cat.querySelectorAll('.play-item'), function (item) {
      item.dataset.cat = cat.id;
      // The picture (or its link) goes in a frame that clips its hover zoom.
      var media = item.querySelector(':scope > a') || item.querySelector('img, video');
      var frame = document.createElement('span');
      frame.className = 'play-media';
      if (item.dataset.ratio) frame.style.aspectRatio = item.dataset.ratio;
      item.insertBefore(frame, media);
      frame.appendChild(media);
      var cap = item.dataset.caption || '';
      var parts = cap.split(/\s+—\s+/);
      var fc = document.createElement('figcaption');
      fc.className = 'play-cap';
      var nm = document.createElement('span');
      nm.className = 'play-cap-name';
      nm.textContent = parts.length > 1 ? parts.shift() : '';
      var ds = document.createElement('span');
      ds.className = 'play-cap-desc';
      ds.textContent = parts.join(' — ').replace(/^./, function (c) { return c.toUpperCase(); });
      if (nm.textContent) fc.appendChild(nm);
      fc.appendChild(ds);
      item.appendChild(fc);
      items.push(item);
    });
  });
  grid.textContent = '';
  grid.classList.add('is-gallery');

  // A curated order (by data-num) rather than section by section: the
  // first row mixes four kinds of work, tall and short pictures alternate
  // down each of the four columns so they end at similar heights, and
  // pieces from the same project (roam, Oryn, FOUND., the projection
  // mapping, Breathe) never sit side by side or one under the other.
  var ORDER = ['03', '15', '06', '21',
               '16', '24', '19', '08',
               '12', '05', '25', '28',
               '22', '13', '02', '18',
               '10', '27', '17', '14',
               '20', '07', '29', '09',
               '01', '23', '26', '04',
               '11'];
  items.sort(function (a, b) {
    var ia = ORDER.indexOf(a.dataset.num), ib = ORDER.indexOf(b.dataset.num);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  // A link can open the page on one category: lab.html#ai shows the AI
  // builds and code (ai.html forwards there), #products and #art likewise.
  var filter = 'all', dealt = 0;
  var start = (location.hash || '').slice(1);
  if (start && document.querySelector('.play-filter[data-filter="' + start + '"]')) filter = start;

  // Pictures keep their own heights; each column stacks its pictures with
  // the same gap.
  function count() {
    var w = window.innerWidth;
    return w <= 780 ? 1 : w <= 1000 ? 2 : w < 1600 ? 3 : 4;
  }
  function deal(force) {
    var n = count();
    if (n === dealt && !force) return;
    dealt = n;
    var cols = [];
    for (var i = 0; i < n; i++) {
      var c = document.createElement('div');
      c.className = 'play-col';
      cols.push(c);
    }
    // Each picture goes into whichever column is shortest so far, so the
    // columns end at about the same height. Heights come from each
    // picture's shape (data-ratio, width / height, in lab.html), known
    // before anything loads, so nothing moves as the pictures arrive; the
    // caption and gap under each add about the same to every one.
    var colW = Math.max(1, (grid.clientWidth - 48 - 24 * (n - 1)) / n);
    var heights = cols.map(function () { return 0; });
    items.filter(function (it) { return filter === 'all' || it.dataset.cat === filter; })
      .forEach(function (it) {
        var k = heights.indexOf(Math.min.apply(null, heights));
        cols[k].appendChild(it);
        heights[k] += colW / (parseFloat(it.dataset.ratio) || 1.5) + 120;
      });
    grid.textContent = '';
    cols.forEach(function (c) { grid.appendChild(c); });
    window.dispatchEvent(new Event('playdealt'));   // the videos re-check (below)
  }
  deal(true);
  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { deal(false); }, 120); });

  var buttons = Array.prototype.slice.call(document.querySelectorAll('.play-filter'));
  buttons.forEach(function (o) {
    var on = o.dataset.filter === filter;
    o.classList.toggle('is-on', on);
    o.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ft = 0;
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.filter === filter) return;
      filter = b.dataset.filter;
      buttons.forEach(function (o) {
        var on = o === b;
        o.classList.toggle('is-on', on);
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      clearTimeout(ft);
      if (reduce) { deal(true); return; }
      grid.classList.add('is-switching');
      ft = setTimeout(function () {
        deal(true);
        requestAnimationFrame(function () { grid.classList.remove('is-switching'); });
      }, 280);
    });
  });
})();

// Tiles that link out (.play-item--link): over one, the cursor becomes a
// pill with the tile's call to action ("Get Extension ↗", data-cta).
// Clicking opens the link in a new tab (it's a plain link). Mouse only.
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var links = Array.prototype.slice.call(document.querySelectorAll('.play-item--link'));
  if (!links.length) return;
  var pill = document.createElement('div');
  pill.className = 'view-cursor play-view-cursor';
  pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = '<span class="play-view-label">View</span><svg viewBox="0 0 14 14" width="13" height="13"><path d="M3 11L11 3M11 3H4.5M11 3V9.5" /></svg>';
  document.body.appendChild(pill);
  var label = pill.querySelector('.play-view-label');
  function move(e) {
    pill.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0) translate(-50%, -50%)';
  }
  links.forEach(function (tile) {
    tile.addEventListener('mouseenter', function (e) {
      label.textContent = tile.getAttribute('data-cta') || 'View';
      move(e);
      pill.classList.add('visible');
    });
    tile.addEventListener('mousemove', move);
    tile.addEventListener('mouseleave', function () { pill.classList.remove('visible'); });
  });
})();

// Videos play only while they're on screen (and pause once scrolled past),
// so the page isn't decoding every clip at once; each one only starts
// downloading as it comes near. Re-checked after the tiles are re-dealt,
// since moving a video pauses it.
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll('.play-item video[data-autoplay]'));
  if (!vids.length) return;
  var seen = new Set();
  function run(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (typeof IntersectionObserver === 'undefined') { vids.forEach(function (v) { v.autoplay = true; run(v); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { seen.add(e.target); run(e.target); }
      else { seen.delete(e.target); e.target.pause(); }
    });
  }, { rootMargin: '200px 0px' });
  vids.forEach(function (v) { io.observe(v); });
  window.addEventListener('playdealt', function () { seen.forEach(run); });
})();
