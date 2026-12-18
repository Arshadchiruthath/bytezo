/* Clients: the ten marks on a CSS 3D ring.
   Turns on its own, pauses on hover so a drag or the wheel can take over, resumes after.
   Arrows and the keyboard turn it a step. Reduce motion stops the turn. */
(function () {
  var wrap = document.getElementById('cring');
  var stage = document.getElementById('cringstage');
  if (!wrap || !stage) return;
  var items = [].slice.call(stage.children);
  if (!items.length) return;
  var btns = document.querySelectorAll('.cbtn[data-cdir]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  var angle = -14;     /* start off-square so the ring reads as a ring */
  var vel = 0;         /* extra degrees per second from a flick or an arrow */
  var SPEED = 4.5;     /* degrees per second of the slow turn */
  var dragging = false, hovering = false, resumeAt = 0, lastT = 0;
  var startX = 0, startAngle = 0, lastX = 0, lastMove = 0;

  function paint() {
    stage.style.transform = 'rotateY(' + angle + 'deg)';
    for (var i = 0; i < items.length; i++) {
      var a = (i * 36 + angle) * Math.PI / 180;
      var face = Math.max(0, Math.cos(a));
      items[i].style.opacity = (0.34 + 0.66 * Math.pow(face, 1.15)).toFixed(3);
      items[i].style.filter = face < 0.35 ? 'blur(' + ((0.35 - face) * 2).toFixed(2) + 'px)' : 'none';
    }
  }

  function tick(t) {
    if (!lastT) lastT = t;
    var dt = Math.min(64, t - lastT) / 1000;
    lastT = t;
    if (!dragging) {
      if (Math.abs(vel) > 0.4) {
        angle += vel * dt;
        vel *= Math.pow(0.93, dt * 60);
      } else if (!hovering && !reduce.matches && t > resumeAt) {
        angle -= SPEED * dt;
      }
    }
    paint();
    requestAnimationFrame(tick);
  }

  wrap.addEventListener('pointerenter', function () { hovering = true; });
  wrap.addEventListener('pointerleave', function () { hovering = false; });
  wrap.addEventListener('focusin', function () { hovering = true; });
  wrap.addEventListener('focusout', function () { hovering = false; });

  wrap.addEventListener('wheel', function (e) {
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!d) return;
    if (e.deltaMode === 1) d *= 16;
    e.preventDefault();
    angle += d * 0.25;
    vel = 0;
    resumeAt = performance.now() + 1400;
    paint();
  }, { passive: false });

  wrap.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    startX = lastX = e.clientX;
    startAngle = angle;
    lastMove = performance.now();
    vel = 0;
    wrap.classList.add('dragging');
    if (wrap.setPointerCapture) wrap.setPointerCapture(e.pointerId);
  });

  wrap.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var now = performance.now();
    var dt = Math.max(8, now - lastMove) / 1000;
    vel = -(e.clientX - lastX) / dt * 0.22;
    lastX = e.clientX;
    lastMove = now;
    angle = startAngle + (e.clientX - startX) * 0.22;
    paint();
  });

  function stop(e) {
    if (!dragging) return;
    dragging = false;
    wrap.classList.remove('dragging');
    resumeAt = performance.now() + 1500;
    if (performance.now() - lastMove > 90) vel = 0;
    if (e && e.pointerId !== undefined && wrap.releasePointerCapture) {
      try { wrap.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }
  wrap.addEventListener('pointerup', stop);
  wrap.addEventListener('pointercancel', stop);
  wrap.addEventListener('lostpointercapture', stop);
  wrap.addEventListener('dragstart', function (e) { e.preventDefault(); });

  function nudge(dir) {
    vel = dir * 40;
    resumeAt = performance.now() + 900;
  }
  for (var b = 0; b < btns.length; b++) {
    btns[b].addEventListener('click', function () {
      nudge(Number(this.getAttribute('data-cdir')));
    });
  }
  wrap.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    nudge(e.key === 'ArrowRight' ? 1 : -1);
  });

  paint();
  requestAnimationFrame(tick);
})();
