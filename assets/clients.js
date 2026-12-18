/* Clients row: arrows, drag and keyboard over native horizontal scrolling. */
(function () {
  var rail = document.getElementById('crail');
  if (!rail) return;
  var wrap = rail.parentNode;
  var track = rail.querySelector('.ctrack');
  var btns = document.querySelectorAll('.cbtn');
  if (!track || !btns.length) return;

  function step() {
    var fig = track.querySelector('figure');
    if (!fig) return 260;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 16;
    return fig.getBoundingClientRect().width + gap;
  }

  function update() {
    var max = rail.scrollWidth - rail.clientWidth;
    var atStart = rail.scrollLeft <= 2;
    var atEnd = rail.scrollLeft >= max - 2;
    for (var i = 0; i < btns.length; i++) {
      var dir = Number(btns[i].getAttribute('data-cdir'));
      btns[i].disabled = dir < 0 ? atStart : atEnd;
    }
    wrap.classList.toggle('at-end', atEnd);
  }

  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () {
      rail.scrollBy({ left: Number(this.getAttribute('data-cdir')) * step(), behavior: 'smooth' });
    });
  }

  rail.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();

  var down = false, startX = 0, startLeft = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    down = true; startX = e.clientX; startLeft = rail.scrollLeft;
    rail.classList.add('dragging');
    if (rail.setPointerCapture) rail.setPointerCapture(e.pointerId);
  });
  rail.addEventListener('pointermove', function (e) {
    if (!down) return;
    rail.scrollLeft = startLeft - (e.clientX - startX);
  });
  function stop(e) {
    if (!down) return;
    down = false;
    rail.classList.remove('dragging');
    if (e && e.pointerId !== undefined && rail.releasePointerCapture) {
      try { rail.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  rail.addEventListener('pointerup', stop);
  rail.addEventListener('pointercancel', stop);
  rail.addEventListener('lostpointercapture', stop);
  rail.addEventListener('dragstart', function (e) { e.preventDefault(); });

  rail.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    rail.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * step(), behavior: 'smooth' });
  });
})();
