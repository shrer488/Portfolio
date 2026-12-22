/* The end of a case study (case-study-end.css). */
(function () {
  var end = document.querySelector('.home-footer');
  if (!end) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Each card plays its video from the start while the mouse is over it,
  // as on the homepage.
  if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    [].forEach.call(document.querySelectorAll('.cs-end-card'), function (card) {
      var video = card.querySelector('video'), over = false;
      if (!video) return;
      video.addEventListener('playing', function () { if (over) card.classList.add('is-playing'); });
      card.addEventListener('mouseenter', function () {
        over = true;
        video.currentTime = 0;
        var p = video.play();
        if (p) p.catch(function () {});
      });
      card.addEventListener('mouseleave', function () {
        over = false;
        card.classList.remove('is-playing');
        video.pause();
      });
    });
  }

  // The homepage's stronger glow rises behind the page with the footer
  // (as grid.js does there).
  var glow = document.createElement('div');
  glow.className = 'footer-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(glow, document.body.firstChild);

  // The contents list is fixed until the case study's last block reaches
  // its foot, then parks there and scrolls away with the page.
  var toc = document.getElementById('csToc');
  var next = document.querySelector('.cs-end-work');
  var last = next && next.previousElementSibling;
  function park() {
    if (!toc || !last) return;
    var h = toc.offsetHeight, foot = last.getBoundingClientRect().bottom;
    var on = foot < (innerHeight + h) / 2;   // it's centred in the window
    toc.classList.toggle('is-parked', on);
    toc.style.top = on ? Math.round(foot + scrollY - h) + 'px' : '';
    // Each link fades as it nears the logo, rather than sliding under it.
    [].forEach.call(toc.children, function (link) {
      link.style.opacity = on ? Math.max(0, Math.min(1, (link.getBoundingClientRect().top - 64) / 40)).toFixed(2) : '';
    });
  }
  var queued = false;
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  function update() {
    queued = false;
    var r = end.getBoundingClientRect();
    glow.style.opacity = Math.max(0, Math.min(1, r.height ? (innerHeight - r.top) / r.height : 0)).toFixed(3);
    park();
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  if (last && window.ResizeObserver) new ResizeObserver(queue).observe(last.parentNode);   // pictures loading, accordions
  update();

  end.querySelector('.home-footer-top').addEventListener('click', function () {
    scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  });
})();
