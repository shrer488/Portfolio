/* Homepage text loading, after the text morph in Viscose by Yousuf Soomro
   (https://github.com/Yousuf-developer/Viscose-carousel, MIT).

   Each text block melts in: it starts heavily blurred and sharpens, while
   running through an alpha threshold that forces everything above a cut
   fully solid and drops the rest. Overlapping soft letters cross that cut
   as one shape, so each line arrives as a gooey turquoise blob that pulls
   apart into words and tightens into letters in its own colour.

   The blur is animated on one SVG filter per block (a handful in all) from a
   single rAF loop, rather than per letter, which keeps it smooth while the
   intro fades out at the same moment.

   Starts once the fonts are in (or on load, whichever comes first), or when
   the intro (intro.js), if one plays, hands over. html.text-melt (set by an inline script in
   index.html's head) keeps the text hidden until this takes over. Skipped
   for reduced-motion users. Fires 'textmelt:done' once every block has
   settled (script.js holds the hover videos back until then).

   All the text melts in together; once it has formed, the profile photo
   fades up into place (html.photo-wait keeps it hidden until then). */
(function () {
  var root = document.documentElement;
  var SEL = '.home-logo, .nav-link, .nav-sep, .trail-toggle, .profile-name, .profile-role, .profile-bio, .profile-statement, .project-title, ' +
    '.project-desc, .meta-label, .meta-list, .meta-value, .meta-stat, .meta-caption, .cursor-label';
  var DUR = 1.0;          // each block's melt, seconds
  // When grid.js starts the project cards: halfway through the text's melt.
  var FORMED_FRAC = 0.5;
  var NS = 'http://www.w3.org/2000/svg';

  function finished() { window.dispatchEvent(new Event('textmelt:done')); }

  // Skipped for reduced motion, and on phones (where the text should just
  // be there; the melt-in made the page look stuck while it loaded).
  if (window.innerWidth < 780 || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    root.classList.remove('text-melt', 'photo-wait');
    setTimeout(finished, 0);
    return;
  }

  var blocks = Array.prototype.slice.call(document.querySelectorAll(SEL));
  var PHOTO_AT = DUR;     // the photo fades up once the text has formed

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  document.body.appendChild(svg);

  // One filter per block, in that block's own text colour, so grey text
  // stays grey (a plain threshold would push it to solid).
  function parseColor(c) {
    var m = c.match(/rgba?\(([^)]+)\)/);
    var v = m ? m[1].split(',').map(parseFloat) : [0, 0, 0, 1];
    return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 };
  }

  var plan = blocks.map(function (b, i) {
    var cs = getComputedStyle(b);
    var id = 'melt-' + i;
    svg.insertAdjacentHTML('beforeend',
      '<filter id="' + id + '" x="-10%" y="-60%" width="120%" height="220%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="0"/>' +
      '<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 20 -8" result="mask"/>' +
      '<feFlood flood-color="' + cs.color + '"/>' +
      '<feComposite in2="mask" operator="in"/>' +
      '</filter>');
    // Some blocks (the dimmed nav links) have their own resting opacity;
    // fade up to that rather than to full, so nothing jumps at the end.
    var base = parseFloat(cs.opacity);
    b.style.opacity = '0';
    return {
      block: b,
      base: isNaN(base) ? 1 : base,
      id: id,
      blur: svg.lastChild.firstChild,
      flood: svg.lastChild.querySelector('feFlood'),
      color: parseColor(cs.color),
      fs: parseFloat(cs.fontSize) || 16,
      delay: 0,
      done: false
    };
  });
  root.classList.remove('text-melt');

  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }

  var started = false, t0 = 0;
  var FORMED_AT = DUR * FORMED_FRAC, formed = false;
  function frame(now) {
    var t = (now - t0) / 1000;
    var busy = false;
    // The photo fades up into place (CSS, on removing html.photo-wait).
    if (t >= PHOTO_AT) root.classList.remove('photo-wait');
    // Halfway formed: tell the page (grid.js brings the projects in).
    if (t >= FORMED_AT && !formed) { formed = true; window.dispatchEvent(new Event('textmelt:formed')); }
    plan.forEach(function (p) {
      if (p.done) return;
      var q = Math.max(0, Math.min(1, (t - p.delay) / DUR));
      if (q <= 0) { busy = true; return; }
      if (q < 1) {
        busy = true;
        if (!p.block.style.filter) p.block.style.filter = 'url(#' + p.id + ')';
        var e = easeOut(q);
        p.blur.setAttribute('stdDeviation', (p.fs * 0.45 * (1 - e)).toFixed(2));
        // Starts turquoise while it's a blob, settling into its own colour
        // as it tightens into letters.
        var k = 0.9 * Math.pow(1 - q, 0.8);
        p.flood.setAttribute('flood-color', 'rgb(' +
          Math.round(p.color.r + (64 - p.color.r) * k) + ', ' +
          Math.round(p.color.g + (224 - p.color.g) * k) + ', ' +
          Math.round(p.color.b + (208 - p.color.b) * k) + ')');
        p.flood.setAttribute('flood-opacity', p.color.a);
        p.block.style.opacity = (p.base * Math.min(1, q * 3)).toFixed(3);
      } else {
        // Settled: hand the block back with no filter, so its edges are
        // ordinary antialiased text again.
        p.done = true;
        p.block.style.filter = '';
        p.block.style.opacity = '';
      }
    });
    if (busy) requestAnimationFrame(frame);
    else {
      svg.remove(); root.classList.remove('photo-wait');
      if (!formed) { formed = true; window.dispatchEvent(new Event('textmelt:formed')); }
      finished();
    }
  }

  // Arriving through the page transition (html.pt-enter), wait until its
  // droplet has opened far enough to see the text forming.
  var delayed = root.classList.contains('pt-enter');
  function start() {
    if (started) return;
    if (delayed) { delayed = false; setTimeout(start, 1300); return; }
    started = true;
    requestAnimationFrame(function (now) { t0 = now; frame(now); });
  }

  // As soon as the fonts are in (not waiting for every image), or on load,
  // whichever comes first.
  if (document.querySelector('.intro')) window.addEventListener('intro:done', start);
  else {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  }
  // Safety net: never leave the text hidden.
  setTimeout(start, 4000);
})();
