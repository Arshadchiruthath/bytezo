/* The hero mark without WebGL.
   Same glyph, same turn, drawn with CSS 3D transforms so a device that
   cannot create a WebGL context still gets the mark instead of the photo. No
   library: the shape is the cropped mark path out of the inline logo, stacked
   in depth to give it the extruded body, and the stack is turned with the same
   scroll maths the WebGL version uses. Under reduced motion it is drawn once
   and left still. */
var CROP = [531.5, 215, 64, 165];
var FACE = "#F1F1F4";
var EDGE = [232, 66, 66];
var BASE_Y = -0.28;
var DWELL = 0.68;
var TURN_TAU = 0.09;
var MARK_H = 0.675;
var DEPTH = 0.12;
var LAYERS = 12;

function logoPath() {
  var img = document.querySelector(".hero-logo");
  if (!img || img.src.indexOf(",") < 0) return null;
  var svg;
  try {
    svg = atob(img.src.slice(img.src.indexOf(",") + 1));
  } catch (e) {
    return null;
  }
  var m = /\sd="([^"]+)"/.exec(svg);
  return m ? m[1] : null;
}

function edgeColor(t) {
  var k = 0.4 + 0.6 * t;
  return "rgb(" + Math.round(EDGE[0] * k) + "," + Math.round(EDGE[1] * k) + "," + Math.round(EDGE[2] * k) + ")";
}

function mount(stage, opts) {
  if (!stage || stage.dataset.b2d) return false;
  var d = logoPath();
  if (!d) return false;
  var still = !!(opts && opts.static);

  var box = document.createElement("div");
  box.className = "b2d";
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:absolute;inset:-6% -3%;width:106%;height:112%;z-index:3;display:block;" +
    "opacity:1;pointer-events:none;overflow:visible";

  var persp = document.createElement("div");
  persp.className = "b2d-persp";
  persp.style.cssText = "position:absolute;inset:0;perspective-origin:50% 48%";

  var mark = document.createElement("div");
  mark.className = "b2d-mark";
  mark.style.cssText = "position:absolute;left:50%;top:50%;transform-style:preserve-3d;will-change:transform";

  var glow = document.createElement("div");
  glow.className = "b2d-glow";
  glow.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;" +
    /* same ramp and reach as before; only the last fifth eases out, so the glow
       thins away instead of ending on a corner */
    "background:radial-gradient(circle,rgba(232,66,66,.20) 0%,rgba(232,66,66,.1635) 12%," +
    "rgba(232,66,66,.127) 24%,rgba(232,66,66,.0904) 36%,rgba(232,66,66,.06) 46%," +
    "rgba(232,66,66,.0491) 50%,rgba(232,66,66,.0382) 54%,rgba(232,66,66,.03) 57%," +
    "rgba(232,66,66,.021) 60.3%,rgba(232,66,66,.012) 63.6%,rgba(232,66,66,.0068) 64.7%," +
    "rgba(232,66,66,.003) 65.8%,rgba(232,66,66,.0008) 66.9%,rgba(232,66,66,0) 68%)";
  var ringA = document.createElement("div");
  ringA.className = "b2d-ring";
  ringA.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;" +
    "border:1px solid rgba(232,66,66,.55)";
  var ringB = document.createElement("div");
  ringB.className = "b2d-ring";
  ringB.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;" +
    "border:1px solid rgba(255,255,255,.16)";
  var ringC = document.createElement("div");
  ringC.className = "b2d-ring";
  ringC.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;" +
    "border:1px solid rgba(232,66,66,.22)";
  persp.appendChild(glow);
  persp.appendChild(ringC);
  persp.appendChild(ringB);
  persp.appendChild(ringA);

  var ns = "http://www.w3.org/2000/svg";
  var layers = [];
  for (var i = 0; i < LAYERS; i++) {
    var el = document.createElement("div");
    el.className = "b2d-l";
    el.style.cssText = "position:absolute;inset:0;backface-visibility:visible";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", CROP.join(" "));
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.style.cssText = "display:block;width:100%;height:100%";
    var front = i === LAYERS - 1;
    if (front) {
      /* the face catches a little more light at the top, like the lit one */
      var defs = document.createElementNS(ns, "defs");
      var grad = document.createElementNS(ns, "linearGradient");
      grad.setAttribute("id", "b2d-face");
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", "0.35");
      grad.setAttribute("y2", "1");
      var s1 = document.createElementNS(ns, "stop");
      s1.setAttribute("offset", "0");
      s1.setAttribute("stop-color", "#FBFBFD");
      var s2 = document.createElementNS(ns, "stop");
      s2.setAttribute("offset", "1");
      s2.setAttribute("stop-color", "#E6E6EB");
      grad.appendChild(s1);
      grad.appendChild(s2);
      defs.appendChild(grad);
      svg.appendChild(defs);
    }
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill-rule", "nonzero");
    p.setAttribute("fill", front ? "url(#b2d-face)" : (i === 0 ? FACE : edgeColor(i / (LAYERS - 1))));
    svg.appendChild(p);
    el.appendChild(svg);
    mark.appendChild(el);
    layers.push(el);
  }
  persp.appendChild(mark);
  box.appendChild(persp);

  var card = stage.querySelector(".hero-card");
  var hud = document.createElement("div");
  hud.className = "b3d-hud";
  hud.setAttribute("aria-hidden", "true");
  hud.innerHTML = "<i>01</i><i>0xE84242</i><i>EXT 12.0</i>";
  hud.style.opacity = "0";

  var depth = 0;
  function size() {
    var r = box.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var h = Math.max(1, Math.round(r.height));
    var mh = h * MARK_H;
    var mw = mh * CROP[2] / CROP[3];
    mark.style.width = mw.toFixed(2) + "px";
    mark.style.height = mh.toFixed(2) + "px";
    depth = mh * DEPTH;
    for (var n = 0; n < layers.length; n++) {
      var t = n / (layers.length - 1) - 0.5;
      layers[n].style.transform = "translateZ(" + (t * depth).toFixed(2) + "px)";
    }
    persp.style.perspective = Math.round(h * 1.75) + "px";
    glow.style.width = glow.style.height = (mh * 1.9).toFixed(1) + "px";
    var rings = [[ringA, 1.183, 0.208], [ringB, 1.45, 0.208], [ringC, 1.617, 0.208]];
    for (var k = 0; k < rings.length; k++) {
      var rw = mh * rings[k][1];
      rings[k][0].style.width = rw.toFixed(1) + "px";
      rings[k][0].style.height = (rw * rings[k][2]).toFixed(1) + "px";
    }
  }

  function pose(rx, ry) {
    mark.style.transform = "translate(-50%,-50%) rotateX(" + rx.toFixed(4) + "rad) rotateY(" + ry.toFixed(4) + "rad)";
  }

  var wrap = stage.closest(".hero-stick");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var px = 0, py = 0, tx = 0, ty = 0;
  /* two whole turns across the pinned range, the same on every screen */
  var TURNS = 2;
  var raf = 0, lastNow = 0, turnAngle = 0, turnReady = 0;

  if (fine && !still) {
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
    }, { passive: true });
    stage.addEventListener("pointerleave", function () {
      tx = 0;
      ty = 0;
    });
  }

  /* Same turn as the WebGL mark: the angle runs through the same dwell curve
     and eases towards its target, so the mark is always turning while the page
     scrolls and slows as it crosses the front face. */
  function frame(now) {
    raf = 0;
    /* the WebGL mark can replace this one in place; stop turning a node that
       is no longer on the page */
    if (!mark.isConnected) return;
    if (!lastNow) lastNow = now;
    var dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    var vh = window.innerHeight || 1;
    var q = 0;
    if (wrap) {
      var travel = Math.max(1, wrap.offsetHeight - vh);
      q = Math.max(0, Math.min(1, -wrap.getBoundingClientRect().top / travel));
    }
    var e = q * q * (3 - 2 * q);
    px += (tx - px) * 0.06;
    py += (ty - py) * 0.06;
    var u = q * TURNS;
    var target = u * Math.PI * 2 - DWELL * Math.sin(u * Math.PI * 2);
    if (!turnReady) {
      turnAngle = target;
      turnReady = 1;
    } else {
      turnAngle += (target - turnAngle) * (1 - Math.exp(-dt / TURN_TAU));
    }
    pose(-py * 0.3 + Math.sin(e * Math.PI) * 0.1, BASE_Y + turnAngle + px * 0.42);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (!raf && !still) {
      lastNow = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  function stop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  stage.dataset.b2d = "1";
  stage.appendChild(box);
  stage.appendChild(hud);
  size();
  pose(0, BASE_Y);
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(stage);
  else window.addEventListener("resize", size);

  if (!still) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) start();
          else stop();
        });
      }, { rootMargin: "140px" }).observe(stage);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop();
        else start();
      });
    } else {
      start();
    }
  }

  hud.style.opacity = "1";
  if (card) {
    card.style.transition = "opacity 1s ease";
    card.style.opacity = "0";
  }
  return true;
}

export { mount };
