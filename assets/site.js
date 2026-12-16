/* BYTEZO — shared interactions. Vanilla, no dependencies.
   Everything here is progressive: without JS the page is fully readable,
   and with prefers-reduced-motion the page is static and nothing is hidden. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var motion = !reduce.matches && 'IntersectionObserver' in window;
  var hdr = document.getElementById('hdr');
  var burger = document.querySelector('.burger');
  var mnav = document.getElementById('mnav');
  var dock = document.querySelector('.dock');

  /* ---------- sticky header ---------- */
  var ticking = false;
  function frame() {
    ticking = false;
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 24);
    if (dock) dock.classList.toggle('in', window.scrollY > 180);
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  function setNav(open) {
    if (!hdr || !burger) return;
    hdr.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('nav-locked', open);
    if (open && mnav) {
      var first = mnav.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    }
  }
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      setNav(!hdr.classList.contains('nav-open'));
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hdr.classList.contains('nav-open')) {
        setNav(false);
        burger.focus({ preventScroll: true });
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && hdr.classList.contains('nav-open')) setNav(false);
    });
  }

  if (!motion) return;

  /* ---------- split headings into words ---------- */
  function splitWords(el) {
    var words = [];
    (function walk(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (n) {
        if (n.nodeType === 3) {
          if (!/\S/.test(n.textContent)) return;
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              return;
            }
            var w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            frag.appendChild(w);
            words.push(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
    el.classList.add('words');
    words.forEach(function (w, i) {
      w.style.setProperty('--wi', String(Math.min(i, 12)));
    });
    return el;
  }

  var headings = Array.prototype.slice.call(document.querySelectorAll('h1, h2'));
  headings.forEach(splitWords);

  /* ---------- scroll reveal ---------- */
  var groups = [
    '.hero-content > *',
    '.hero-visual',
    '.split > *',
    '.about > div',
    '.two > div',
    '.svc .row',
    '.steps li',
    '.why div',
    '.serve div',
    '.vals li',
    '.fut',
    '.contact h2, .contact .lead, .contact .info, .contact .btns',
    '.pagehero .lead, .pagehero .btns, .pagehero .crumb',
    '.prose > *',
    '.cards > div',
    '.faq details',
    '.hub a',
    '.related'
  ];

  var targets = headings.slice();
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--i', String(Math.min(i, 6)));
      targets.push(el);
    });
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      el.classList.add('in');
      io.unobserve(el);
      if (!el.classList.contains('words')) {
        window.setTimeout(function () { el.classList.remove('rv', 'in'); }, 1200);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(function (el) { io.observe(el); });

  /* ---------- numbers that count up ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function countTo(el, target) {
    var start = null;
    var dur = 780;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = pad(Math.round(e * target));
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = pad(target);
    }
    window.requestAnimationFrame(step);
  }

  var steps = Array.prototype.slice.call(document.querySelectorAll('.steps li'));
  if (steps.length) {
    steps.forEach(function (li, i) {
      var n = document.createElement('i');
      n.className = 'n';
      n.setAttribute('aria-hidden', 'true');
      n.textContent = '00';
      li.insertBefore(n, li.firstChild);
      var seen = false;
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || seen) return;
          seen = true;
          obs.disconnect();
          countTo(n, i + 1);
        });
      }, { threshold: 0.4 });
      obs.observe(li);
    });
  }

  /* ---------- hero: pointer light + image parallax ---------- */
  var hero = document.querySelector('.hero, .pagehero');
  if (hero && fine) {
    var hx = 0, hy = 0, lightQueued = false;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hx = e.clientX - r.left;
      hy = e.clientY - r.top;
      if (lightQueued) return;
      lightQueued = true;
      window.requestAnimationFrame(function () {
        lightQueued = false;
        hero.style.setProperty('--hx', hx + 'px');
        hero.style.setProperty('--hy', hy + 'px');
      });
    }, { passive: true });
  }

  var heroImg = document.querySelector('.hero-img');
  var heroBox = document.querySelector('.hero');
  if (heroImg && heroBox) {
    var pQueued = false;
    function parallax() {
      pQueued = false;
      var r = heroBox.getBoundingClientRect();
      if (r.bottom < -80 || r.top > window.innerHeight + 80) return;
      var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      var shift = (p - 0.5) * 26;
      heroImg.style.transform = 'translate3d(0,' + shift.toFixed(2) + 'px,0) scale(1.07)';
    }
    window.addEventListener('scroll', function () {
      if (pQueued) return;
      pQueued = true;
      window.requestAnimationFrame(parallax);
    }, { passive: true });
    parallax();
  }

  /* ---------- card tilt + pointer spotlight ---------- */
  var cards = document.querySelectorAll('.row, .cards > div, .hub a, .why div, .serve div, .hero-card, .fut');
  cards.forEach(function (el) {
    var tilts = el.classList.contains('row') || el.parentNode.classList.contains('cards') || el.parentNode.classList.contains('hub');
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var px = e.clientX - r.left;
      var py = e.clientY - r.top;
      el.style.setProperty('--mx', px + 'px');
      el.style.setProperty('--my', py + 'px');
      if (!tilts || !fine) return;
      if (el.classList.contains('rv')) el.classList.remove('rv', 'in');
      el.style.setProperty('--ry', ((px / r.width - 0.5) * 5).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - py / r.height) * 4).toFixed(2) + 'deg');
      el.classList.add('tilting');
    }, { passive: true });
    el.addEventListener('pointerleave', function () {
      if (!tilts) return;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.classList.remove('tilting');
    });
  });

  /* ---------- magnetic buttons ---------- */
  if (fine) {
    document.querySelectorAll('.btn').forEach(function (el) {
      el.classList.add('mag');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.26;
        el.style.setProperty('--bx', Math.max(-8, Math.min(8, dx)).toFixed(1) + 'px');
        el.style.setProperty('--by', Math.max(-7, Math.min(7, dy)).toFixed(1) + 'px');
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--bx', '0px');
        el.style.setProperty('--by', '0px');
      });
    });
  }
})();

/* DEMO 3 — the brand mark. The hero slot always paints the mark, never the
   photo: the stylesheet hides the photo, and the CSS mark (assets/mark2d.js) is
   drawn at once because it needs no library. On a browser that can create a
   WebGL context the 3D version is fetched once the hero is close, so it never
   competes with first paint, and it replaces the CSS mark in place when it is
   ready. If WebGL fails or drops out later, the CSS mark is already there or is
   rebuilt; the photo comes back only if neither can draw. Under reduced motion
   the mark is drawn once and left still. */
(function () {
  'use strict';
  var stage = document.querySelector('.hero-visual');
  if (!stage) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var started = false;
  var cssMod = null;
  var card = stage.querySelector('.hero-card');

  /* The photo is hidden by the stylesheet, so it can never flash in before the
     mark. This is the only way back to it, and it runs only when neither path
     could build the mark at all. */
  function showPhoto() {
    if (!card) return;
    card.style.transition = 'opacity .8s ease';
    card.style.opacity = '1';
  }

  function cssMark() {
    if (stage.dataset.b2d) return;
    if (cssMod) {
      if (!cssMod.mount(stage, { 'static': reduce })) showPhoto();
      return;
    }
    import('/assets/mark2d.js').then(function (m) {
      cssMod = m;
      if (!m.mount(stage, { 'static': reduce })) showPhoto();
    })['catch'](showPhoto);
  }

  function canWebGL() {
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2');
      if (!gl) return false;
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  }

  /* The mark is the first thing painted in the slot, on every path: the CSS
     mark needs no library, so it goes in now, and the WebGL version replaces it
     in place once the renderer is up. */
  cssMark();
  if (reduce) return;

  /* Asking for a WebGL context spins one up, which can stall the main thread
     for a moment on a software renderer. Let the CSS mark paint first. */
  if (window.requestAnimationFrame) requestAnimationFrame(boot);
  else boot();

  function boot() {
    if (!canWebGL()) return;

    function go() {
      if (started) return;
      started = true;
      import('/assets/mark.js').then(function (m) {
        if (m.mount(stage, { onFallback: cssMark }) === false) cssMark();
      })['catch'](cssMark);
    }
    /* never compete with first paint: wait for load, then for idle */
    function soon() {
      if (document.readyState === 'complete') {
        if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1200 });
        else setTimeout(go, 400);
      } else {
        window.addEventListener('load', soon, { once: true });
      }
    }
    if (!('IntersectionObserver' in window)) { soon(); return; }
    var io = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { io.disconnect(); soon(); }
    }, { rootMargin: '450px' });
    io.observe(stage);
  }
})();
