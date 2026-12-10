/* Homepage carousel as a wheel: every image's size and place follow how
   far round the wheel it is, frame by frame, so the turn is one smooth
   motion with the same 24px gap between neighbours the whole way.

   The loop (script.js) spaces its slots evenly and widely (styles.css:
   350px + 48px), which keeps its wrap seam (where an image jumps from one
   end to the other) well off screen. From each slot's distance from the
   middle (u, in slots, taken the short way round the five) this:
   - sizes its image: full size (490 x 323) at the middle, easing down to
     the small size (240 x 158) one slot away, small beyond;
   - stacks the images outwards from the one nearest the middle, each 24px
     past the last, using their actual sizes, so they never overlap or
     drift apart while turning. The nearest one sits at u x (its height +
     24px), which gives the same answer whichever of two images is called
     nearest halfway through a turn, so nothing jumps;
   - lets the outer images drift outward on their way to the seam, so they
     are off screen when they swap ends.
   The move goes on each slide's image (.slide-inner, as the CSS
   `translate` property); GSAP, which turns the wheel, folds a `translate`
   on the slide itself into its own transform, so the two would fight.
   Desktop only. */
(function () {
  var carousel = document.querySelector('.carousel');
  if (!carousel) return;
  var slides = Array.prototype.slice.call(carousel.querySelectorAll('.slide'));
  if (!slides.length || !window.matchMedia) return;
  var inners = slides.map(function (s) { return s.querySelector('.slide-inner'); });
  var desktop = window.matchMedia('(min-width: 781px)');
  var BIG_W = 490, BIG_H = 323, SMALL_H = 190, GAP = 24, MARGIN = 48;
  var DRIFT = 300;   // px per slot that the outer images drift out by
  var BIAS = 0.2;    // share of the loop moved from below the big image to above
  var REST_UP = 3, REST_DOWN = 1;   // farthest resting slots above / below
  var ARC = 55;      // px the images swing left by, times (slots away)^2, so the
                     // wheel's rim curves off the left edge like a circle
  var LEAD = 100;    // px the big image sits further right than the rest
  var PUSH = 60;     // px every small image sits further out to the left
  var state = slides.map(function () { return { off: null, h: null }; });

  function heightAt(u) { return BIG_H - (BIG_H - SMALL_H) * Math.min(1, Math.abs(u)); }

  function reset() {
    inners.forEach(function (n, i) {
      if (state[i].off === null) return;
      n.style.translate = ''; n.style.width = ''; n.style.height = ''; n.style.transition = '';
      state[i] = { off: null, h: null };
    });
  }

  // Run every frame, and also by carousel-goo.js just before it reads the
  // images' places to paint them, so the painting never shows last frame's
  // places against this frame's turn of the wheel (that made the images
  // wobble as they moved).
  function layout() {
    if (!desktop.matches) { reset(); return; }
    var cr = carousel.getBoundingClientRect();
    var k = cr.height / (carousel.offsetHeight || 1) || 1;   // the page may be scaled to fit
    var mid = cr.top + cr.height / 2;
    var pitch = slides[0].offsetHeight + MARGIN;
    var loop = pitch * slides.length;

    // Each slot's distance from the middle, the short way round.
    var items = slides.map(function (s, i) {
      var r = s.getBoundingClientRect();
      var d = (r.top + r.height / 2 - mid) / k;      // the slot itself, not shifted
      // Taken unevenly round the loop (BIAS): the big image sits low, so
      // more of the wheel shows above it (three) than below (one).
      var w = d - loop * Math.round(d / loop + BIAS);
      var u = w / pitch;
      return { i: i, d: d, u: u, h: heightAt(u) };
    }).sort(function (a, b) { return a.u - b.u; });

    // Stack outwards from the one nearest the middle.
    var c = 0;
    items.forEach(function (it, j) { if (Math.abs(it.u) < Math.abs(items[c].u)) c = j; });
    items[c].y = items[c].u * (items[c].h + GAP);
    for (var j = c + 1; j < items.length; j++) items[j].y = items[j - 1].y + items[j - 1].h / 2 + GAP + items[j].h / 2;
    for (j = c - 1; j >= 0; j--) items[j].y = items[j + 1].y - items[j + 1].h / 2 - GAP - items[j].h / 2;
    // Beyond the last resting place (3 slots above, 1 below), images drift
    // outward as they head for the seam, so they leave the screen before
    // they swap ends instead of popping in and out at the top or bottom.
    items.forEach(function (it) {
      var extra = it.u < 0 ? Math.max(0, -it.u - REST_UP) * DRIFT : Math.max(0, it.u - REST_DOWN) * DRIFT;
      it.y += it.u < 0 ? -extra : extra;
    });

    items.forEach(function (it) {
      var n = inners[it.i], st = state[it.i];
      var h = Math.round(it.h * 10) / 10;
      var off = Math.round((it.y - it.d) * 10) / 10;
      var ox = Math.round((LEAD * Math.max(0, 1 - Math.abs(it.u)) - PUSH * Math.min(1, Math.abs(it.u)) - ARC * it.u * it.u) * 10) / 10;
      if (st.off === null) n.style.transition = 'none';
      if (h !== st.h) {
        n.style.height = h + 'px';
        n.style.width = Math.round(h * BIG_W / BIG_H * 10) / 10 + 'px';
        st.h = h;
      }
      if (off !== st.off || ox !== st.ox) { n.style.translate = ox + 'px ' + off + 'px'; st.off = off; st.ox = ox; }
    });
  }
  window.__wheelLayout = layout;
  var root = document.documentElement;
  function tick() {
    requestAnimationFrame(tick);
    // The carousel is hidden behind the grid: nothing to place.
    if (root.classList.contains('is-grid') && !root.classList.contains('grid-anim')) return;
    layout();
  }
  requestAnimationFrame(tick);
})();
