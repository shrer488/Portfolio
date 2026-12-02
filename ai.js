// AI page (ai.html).

// Live previews: each .ai-preview[data-src] gets an iframe of the real
// site, loaded only once its row nears the screen so the page isn't
// opening five sites at once. The iframe is laid out at 1440×900 (a
// desktop window) and scaled to fit the preview, so sites show their
// desktop layout instead of squeezing into a small frame.
(function () {
  var frames = Array.prototype.slice.call(document.querySelectorAll('.ai-preview[data-src]'));
  if (!frames.length) return;

  function fit(box) {
    var f = box.querySelector('iframe');
    if (f) box.style.setProperty('--s', box.clientWidth / 1440);
  }

  function load(box) {
    if (box.querySelector('iframe')) return;
    var f = document.createElement('iframe');
    f.title = (box.getAttribute('aria-label') || 'Live preview') + ' (preview)';
    f.setAttribute('tabindex', '-1');
    f.setAttribute('aria-hidden', 'true');
    // Scripts run (it's a live preview) but the site can't open popups,
    // navigate this page, or ask for the camera from inside the preview.
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.setAttribute('allow', 'camera \'none\'; microphone \'none\'; autoplay \'none\'');
    f.addEventListener('load', function () { box.classList.add('is-loaded'); });
    f.src = box.getAttribute('data-src');
    box.appendChild(f);
    fit(box);
  }

  if (typeof IntersectionObserver === 'undefined') {
    frames.forEach(load);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { load(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '300px 0px' });
    frames.forEach(function (box) { io.observe(box); });
  }

  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (e) { fit(e.target); });
    });
    frames.forEach(function (box) { ro.observe(box); });
  } else {
    window.addEventListener('resize', function () { frames.forEach(fit); });
  }
})();

// Over a preview, the cursor becomes a pill with its call to action
// (data-cta), like Play's linked tiles. Mouse only.
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.ai-preview'));
  if (!boxes.length) return;
  var pill = document.createElement('div');
  // .view-cursor makes transition.js's dot cursor step aside while visible.
  pill.className = 'view-cursor ai-cursor';
  pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = '<span class="ai-cursor-label">View</span><svg viewBox="0 0 14 14" width="13" height="13"><path d="M3 11L11 3M11 3H4.5M11 3V9.5" /></svg>';
  document.body.appendChild(pill);
  var label = pill.querySelector('.ai-cursor-label');
  function move(e) {
    pill.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0) translate(-50%, -50%)';
  }
  boxes.forEach(function (box) {
    box.addEventListener('mouseenter', function (e) {
      // A picture at the side of the reel (below) is a way to bring it to
      // the middle, not a link.
      label.textContent = box.dataset.pos && box.dataset.pos !== 'active' ? 'View' : (box.getAttribute('data-cta') || 'View');
      move(e);
      pill.classList.add('visible');
    });
    box.addEventListener('mousemove', move);
    box.addEventListener('mouseleave', function () { pill.classList.remove('visible'); });
  });
})();

// Videos play only while on screen.
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll('.ai-preview video[data-autoplay]'));
  if (!vids.length) return;
  function run(v) {
    // In the desktop reel only the preview in focus plays (the reel, below).
    var box = v.closest('.ai-preview');
    if (box && box.dataset.pos && box.dataset.pos !== 'active') return;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  if (typeof IntersectionObserver === 'undefined') { vids.forEach(run); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) run(e.target); else e.target.pause(); });
  }, { rootMargin: '200px 0px' });
  vids.forEach(function (v) { io.observe(v); });
})();

// Desktop: laid out like the homepage. "AI BUILDS" big at the top, the
// build in focus big at the bottom left with its details beside it, and
// the others in a row to its left, smaller, in black and white, the
// further ones rising and blurring as they go off the edge; the next one
// waits just off the right. Clicking a waiting picture, the arrow keys,
// or a scroll turns the row (it loops). Phones keep the list.
(function () {
  // Off for now: the builds are stacked down the page instead (ai.css).
  var USE_REEL = false;
  if (!USE_REEL) return;
  if (!window.matchMedia || !window.matchMedia('(min-width: 781px)').matches) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll('.ai-row'));
  if (rows.length < 2) return;
  var previews = rows.map(function (r) { return r.querySelector('.ai-preview'); });
  var texts = rows.map(function (r) { return r.querySelector('.ai-text'); });

  var stage = document.createElement('div');
  stage.className = 'ai-stage';
  var card = document.createElement('div');
  card.className = 'ai-card';
  previews.forEach(function (p) { stage.appendChild(p); });
  texts.forEach(function (t) { card.appendChild(t); });
  document.body.appendChild(stage);
  document.body.appendChild(card);
  document.documentElement.classList.add('ai-reel');

  // Each picture keeps a place along the row (0 = in focus; -1, -2 the
  // ones before it, waiting to the left, smaller; 1 the next one, just
  // off the right edge; -3 and 2 further off), stepping by one as it
  // turns, so every picture slides to its neighbouring place. One that
  // has to come round from the far end is moved there first, unseen.
  var n = rows.length, cur = 0;
  var place = previews.map(function (p, i) { var d = i % n; return d > 1 ? d - n : d; });
  var NAMES = { '-3': 'gone-left', '-2': 'far', '-1': 'near', '0': 'active', '1': 'next', '2': 'gone-right' };

  function show(i, instant) {
    var p = previews[i], pos = NAMES[String(place[i])];
    if (instant) p.style.transition = 'none';
    p.dataset.pos = pos;
    if (instant) { void p.offsetWidth; p.style.transition = ''; }
    p.setAttribute('tabindex', pos === 'active' ? '0' : '-1');
    var v = p.querySelector('video');
    // Only the picture in focus plays; the rest hold their still.
    if (v) {
      if (pos === 'active') { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else v.pause();
    }
  }
  function render() {
    previews.forEach(function (p, i) { show(i, false); });
    texts.forEach(function (t, i) { t.classList.toggle('is-on', i === cur); });
  }
  function go(step) {
    cur = (cur + step + n) % n;
    previews.forEach(function (p, i) {
      var np = place[i] - step;
      // The places in use are -2..1; one stepping past either end comes
      // round to the other, starting just beyond it (-3 or 2), unseen.
      if (np < -2) { np += n; place[i] = np + 1; show(i, true); }
      else if (np > 1) { np -= n; place[i] = np - 1; show(i, true); }
      place[i] = np;
    });
    render();
  }
  render();

  previews.forEach(function (p) {
    p.addEventListener('click', function (e) {
      if (p.dataset.pos === 'active') return;   // the big one opens its link
      e.preventDefault();
      // a picture waiting on the left comes forward; one on the right goes on
      go(p.dataset.pos === 'near' || p.dataset.pos === 'far' || p.dataset.pos === 'gone-left' ? -1 : 1);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });

  // One step per scroll gesture, then a rest so a trackpad fling doesn't
  // race through them all.
  var lock = 0;
  window.addEventListener('wheel', function (e) {
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 8) return;
    e.preventDefault();
    var now = Date.now();
    if (now < lock) return;
    lock = now + 1000;
    go(d > 0 ? 1 : -1);
  }, { passive: false });
})();

// The reel is built once, for the width the page opened at. Crossing
// between the desktop and phone widths afterwards (resizing the window,
// turning a tablet) reloads the page, so a narrowed window gets the
// phone's list back and a widened one gets the reel.
(function () {
  if (!window.matchMedia) return;
  var mq = window.matchMedia('(min-width: 781px)');
  function changed() { location.reload(); }
  if (mq.addEventListener) mq.addEventListener('change', changed);
  else if (mq.addListener) mq.addListener(changed);
})();

// Each build's shape (width / height of its video, read from its still)
// goes on its row as --ar, so the desktop list can size the row to the
// video and line the details up under its left edge (ai.css).
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.ai-row'), function (row) {
    var v = row.querySelector('.ai-preview video'), src = v && v.getAttribute('poster');
    if (!src) return;
    var im = new Image();
    im.onload = function () { if (im.naturalHeight) row.style.setProperty('--ar', im.naturalWidth / im.naturalHeight); };
    im.src = src;
  });
})();
