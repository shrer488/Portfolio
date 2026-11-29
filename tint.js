/* Homepage: the background's glow takes the colour of the active project's
   image (styles.css, --tint). Each image is sampled once, small, on a
   canvas: colourful pixels count for more than greys, and the result is
   evened out to a gentle mid-tone so every project gives a similar
   strength of glow. An image with no real colour keeps the turquoise, and
   so does grid view. */
(function () {
  var root = document.documentElement;
  var carousel = document.querySelector('.carousel');
  if (!carousel) return;
  root.classList.add('has-tint');
  var DEFAULT = 'rgb(64, 224, 208)';
  var cache = new Map();

  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [h * 360, s, l];
  }

  function sample(img) {
    try {
      var c = document.createElement('canvas');
      c.width = c.height = 32;
      var x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 32, 32);
      var px = x.getImageData(0, 0, 32, 32).data;
      var R = 0, G = 0, B = 0, W = 0;
      for (var i = 0; i < px.length; i += 4) {
        var hsl = toHsl(px[i], px[i + 1], px[i + 2]);
        // Weight by how colourful the pixel is, ignoring near-white/black.
        var w = hsl[1] * (1 - Math.abs(hsl[2] - 0.5) * 2) + 0.001;
        R += px[i] * w; G += px[i + 1] * w; B += px[i + 2] * w; W += w;
      }
      if (W / (px.length / 4) < 0.012) return DEFAULT;
      var h = toHsl(R / W, G / W, B / W)[0];
      return 'hsl(' + Math.round(h) + ' 65% 55%)';
    } catch (e) {
      return DEFAULT;
    }
  }

  function tintFor(slide, done) {
    if (cache.has(slide)) return done(cache.get(slide));
    var img = slide.querySelector('.slide-img');
    if (!img) { cache.set(slide, DEFAULT); return done(DEFAULT); }
    function go() { var t = sample(img); cache.set(slide, t); done(t); }
    if (img.complete && img.naturalWidth) go();
    else img.addEventListener('load', go, { once: true });
  }

  var current = null;
  function check() {
    // Grid view shows every project at once: back to the plain turquoise.
    if (root.classList.contains('is-grid')) {
      if (current !== 'grid') { current = 'grid'; root.style.setProperty('--tint', DEFAULT); }
      return;
    }
    var active = carousel.querySelector('.slide.is-active');
    if (active && active !== current) {
      current = active;
      tintFor(active, function (t) {
        if (current === active) root.style.setProperty('--tint', t);
      });
    }
  }
  check();
  new MutationObserver(check).observe(carousel, { subtree: true, attributes: true, attributeFilter: ['class'] });
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
