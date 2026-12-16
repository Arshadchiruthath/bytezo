// ../build/mark.src.js
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Group,
  Mesh,
  ExtrudeGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
  AmbientLight,
  DirectionalLight,
  PointLight,
  Shape,
  Path,
  BufferGeometry,
  BufferAttribute,
  LineSegments,
  LineLoop,
  Points,
  LineBasicMaterial,
  PointsMaterial,
  AdditiveBlending,
  SRGBColorSpace
} from "./three.min.js";
var BRAND = 15221314;
var CROP = [531.5, 215, 64, 165];
var GRID = 300;
var WORLD = 6;
function logoPath() {
  const img = document.querySelector(".hero-logo");
  if (!img || img.src.indexOf(",") < 0) return null;
  let svg;
  try {
    svg = atob(img.src.slice(img.src.indexOf(",") + 1));
  } catch (e) {
    return null;
  }
  const d = /\sd="([^"]+)"/.exec(svg);
  return d ? d[1] : null;
}
function simplify(pts) {
  const tol = 0.4;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let far = -1, fd = tol;
    for (let i = a + 1; i < b; i++) {
      const dd = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (dd > fd) {
        fd = dd;
        far = i;
      }
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}
function trace(d) {
  const pad = 4;
  const s = (GRID - pad * 2) / CROP[2];
  const W = GRID;
  const H = Math.max(4, Math.round(CROP[3] * s + pad * 2));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.setTransform(s, 0, 0, s, pad - CROP[0] * s, pad - CROP[1] * s);
  cx.fillStyle = "#fff";
  cx.fill(new Path2D(d));
  const data = cx.getImageData(0, 0, W, H).data;
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : data[(y * W + x) * 4 + 3] / 255;
  const T = 0.5;
  const mid = (p, q) => (T - p) / (q - p);
  const segs = [];
  for (let j = -1; j < H; j++) {
    for (let i = -1; i < W; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), e = at(i, j + 1);
      let k = 0;
      if (a > T) k |= 1;
      if (b > T) k |= 2;
      if (c > T) k |= 4;
      if (e > T) k |= 8;
      if (k === 0 || k === 15) continue;
      const t = [i + mid(a, b), j];
      const r = [i + 1, j + mid(b, c)];
      const bo = [i + mid(e, c), j + 1];
      const l = [i, j + mid(a, e)];
      switch (k) {
        case 1:
          segs.push([l, t]);
          break;
        case 2:
          segs.push([t, r]);
          break;
        case 3:
          segs.push([l, r]);
          break;
        case 4:
          segs.push([r, bo]);
          break;
        case 5:
          segs.push([l, bo], [r, t]);
          break;
        case 6:
          segs.push([t, bo]);
          break;
        case 7:
          segs.push([l, bo]);
          break;
        case 8:
          segs.push([bo, l]);
          break;
        case 9:
          segs.push([bo, t]);
          break;
        case 10:
          segs.push([t, l], [bo, r]);
          break;
        case 11:
          segs.push([bo, r]);
          break;
        case 12:
          segs.push([r, l]);
          break;
        case 13:
          segs.push([r, t]);
          break;
        case 14:
          segs.push([t, l]);
          break;
      }
    }
  }
  const key = (p) => Math.round(p[0] * 8192) + ":" + Math.round(p[1] * 8192);
  const next = /* @__PURE__ */ new Map();
  for (let i = 0; i < segs.length; i++) next.set(key(segs[i][0]), segs[i][1]);
  const used = /* @__PURE__ */ new Set();
  const loops = [];
  for (let i = 0; i < segs.length; i++) {
    const k0 = key(segs[i][0]);
    if (used.has(k0)) continue;
    const loop = [];
    let p = segs[i][0], q = segs[i][1], closed = false;
    for (let guard = 0; guard < 4e5; guard++) {
      const k = key(p);
      if (used.has(k)) break;
      used.add(k);
      loop.push(p);
      const nq = next.get(key(q));
      if (!nq) break;
      p = q;
      q = nq;
      if (key(p) === k0) {
        closed = true;
        break;
      }
    }
    if (!closed || loop.length < 7) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let n = 0; n < loop.length; n++) {
      const q2 = loop[n];
      if (q2[0] < x0) x0 = q2[0];
      if (q2[0] > x1) x1 = q2[0];
      if (q2[1] < y0) y0 = q2[1];
      if (q2[1] > y1) y1 = q2[1];
    }
    if (x0 < pad + 2 || y0 < pad + 2 || x1 > W - pad - 2 || y1 > H - pad - 2) continue;
    loops.push(simplify(loop));
  }
  return { loops, H, s };
}
function area(p) {
  let a = 0;
  for (let i = 0, n = p.length; i < n; i++) {
    const q = p[(i + 1) % n];
    a += p[i][0] * q[1] - q[0] * p[i][1];
  }
  return a / 2;
}
function inside(pt, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
function shapesFrom(loops, H) {
  const info = [];
  for (let i = 0; i < loops.length; i++) {
    info.push({ p: loops[i], depth: 0, parent: -1, box: Math.abs(area(loops[i])) });
  }
  for (let i = 0; i < info.length; i++) {
    for (let j = 0; j < info.length; j++) {
      if (i === j || info[j].p.length < 4) continue;
      if (inside(info[i].p[0], info[j].p)) {
        info[i].depth++;
        if (info[i].parent < 0 || info[j].box < info[info[i].parent].box) info[i].parent = j;
      }
    }
  }
  const shapes = [];
  for (let i = 0; i < info.length; i++) {
    if (info[i].depth % 2 !== 0) continue;
    const shape = new Shape(info[i].p.map((p) => ({ x: p[0], y: H - p[1] })));
    for (let j = 0; j < info.length; j++) {
      if (info[j].parent === i && info[j].depth % 2 === 1) {
        shape.holes.push(new Path(info[j].p.map((p) => ({ x: p[0], y: H - p[1] }))));
      }
    }
    shapes.push(shape);
  }
  return shapes;
}
function buildGeometry() {
  const d = logoPath();
  if (!d) return null;
  const { loops, H } = trace(d);
  if (!loops.length) return null;
  const shapes = shapesFrom(loops, H);
  if (!shapes.length) return null;
  const geo = new ExtrudeGeometry(shapes, {
    depth: 78,
    bevelEnabled: true,
    bevelThickness: 6,
    bevelSize: 4.4,
    bevelSegments: 2,
    curveSegments: 1,
    steps: 1
  });
  geo.center();
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const k = WORLD / (bb.max.y - bb.min.y);
  geo.scale(k, k, k);
  geo.computeBoundingBox();
  geo.computeVertexNormals();
  return geo;
}
function floorGrid() {
  const n = 19, gap = 1.35, half = (n - 1) / 2 * gap;
  const pos = [], col = [];
  const push = (x1, z1, x2, z2) => {
    pos.push(x1, 0, z1, x2, 0, z2);
    const a = 1 - Math.min(1, Math.hypot(x1, z1) / (half * 1.15));
    const b = 1 - Math.min(1, Math.hypot(x2, z2) / (half * 1.15));
    col.push(0.65 * a * a, 0.16 * a * a, 0.16 * a * a, 0.65 * b * b, 0.16 * b * b, 0.16 * b * b);
  };
  for (let i = 0; i < n; i++) {
    const v = -half + i * gap;
    push(v, -half, v, half);
    push(-half, v, half, v);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return new LineSegments(g, new LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9
  }));
}
function ring(radius, segs, color, opacity) {
  const pos = [];
  for (let i = 0; i < segs; i++) {
    const a = i / segs * Math.PI * 2;
    pos.push(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  return new LineLoop(g, new LineBasicMaterial({ color, transparent: true, opacity }));
}
function particles(count, spread) {
  const pos = [], col = [];
  let seed = 20260101;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    pos.push((rnd() - 0.5) * spread, (rnd() - 0.5) * spread * 0.62, (rnd() - 0.5) * spread * 0.5);
    const red = rnd() > 0.62;
    const k = 0.35 + rnd() * 0.5;
    col.push(red ? k : k * 0.85, red ? k * 0.18 : k * 0.85, red ? k * 0.18 : k * 0.9);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  return new Points(g, new PointsMaterial({
    size: 0.055,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: AdditiveBlending
  }));
}
function mount(stage, opts) {
  /* The caller owns what happens when WebGL cannot draw the mark: it passes
     onFallback, which runs once if the renderer never starts or if it drops
     out later, so the CSS mark can take over instead of the photo. */
  const fallback = (opts && opts.onFallback) || function () {};
  if (!stage || stage.dataset.b3d) return false;
  const geo = buildGeometry();
  if (!geo) return false;
  const card = stage.querySelector(".hero-card");
  const canvas = document.createElement("canvas");
  canvas.className = "b3d";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:-6% -3%;width:106%;height:112%;z-index:3;display:block;opacity:0;transition:opacity 1s ease;pointer-events:none";
  stage.appendChild(canvas);
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    stage.removeChild(canvas);
    return false;
  }
  stage.dataset.b3d = "1";
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(0, 2.1, 15.2);
  camera.lookAt(0, 0, 0);
  const world = new Group();
  const mark = new Group();
  scene.add(world);
  world.add(mark);
  const faceMat = new MeshStandardMaterial({ color: 15856116, metalness: 0.2, roughness: 0.24 });
  const sideMat = new MeshStandardMaterial({ color: BRAND, metalness: 0.12, roughness: 0.38, emissive: 3343621 });
  mark.add(new Mesh(geo, [faceMat, sideMat]));
  scene.add(new AmbientLight(16777215, 0.3));
  const key = new DirectionalLight(16777215, 2.1);
  key.position.set(5, 7, 9);
  scene.add(key);
  const fill = new DirectionalLight(10465535, 0.55);
  fill.position.set(-7, -2, 6);
  scene.add(fill);
  const rim = new PointLight(BRAND, 55, 30, 2);
  rim.position.set(-5.2, 1.2, 3.4);
  scene.add(rim);
  const rim2 = new PointLight(BRAND, 34, 26, 2);
  rim2.position.set(5.4, -2.2, 2.2);
  scene.add(rim2);
  const through = new PointLight(BRAND, 30, 24, 2);
  through.position.set(2.9, 0, -4);
  scene.add(through);
  const grid = floorGrid();
  grid.position.set(0, -3.35, -1);
  world.add(grid);
  const r1 = ring(3.55, 128, BRAND, 0.55);
  const r2 = ring(4.35, 128, 16777215, 0.16);
  const r3 = ring(4.85, 128, BRAND, 0.22);
  r1.rotation.x = r2.rotation.x = 1.36;
  r3.rotation.x = 1.36;
  r1.position.y = r2.position.y = r3.position.y = 0.2;
  world.add(r1, r2, r3);
  const dust = particles(150, 13);
  world.add(dust);
  let W = 1, H = 1;
  function size() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * 1.06));
    H = Math.max(1, Math.round(r.height * 1.12));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W < 560 ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wrap = stage.closest(".hero-stick");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let px = 0, py = 0, tx = 0, ty = 0;
  if (fine) {
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
    }, { passive: true });
    stage.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
    });
  }
  let raf = 0, t0 = 0, frames = 0, spent = 0, warm = 0, tier = 0;
  /* The mark turns with the scroll the whole way through the pinned hero, so
     it is never still while the page moves. The angle runs through a dwell
     curve: it slows as it crosses the front face and quickens round the back,
     which keeps the 01 legible for most of the travel without a hold. The
     angle still eases towards its target instead of snapping onto the scroll
     position, so a jump in scroll (an anchor, a restored position) cannot whip
     the mark round. */
  const TURNS = 2;
  const DWELL = 0.68;
  const TURN_TAU = 0.09;
  const BASE_Y = -0.28;
  let turnAngle = 0, turnReady = 0, lastNow = 0;
  /* The CSS mark is what the slot painted first, so the handover happens in one
     paint: the canvas goes opaque and the CSS layers leave together, and the
     slot never shows a gap or two marks at once. */
  function reveal() {
    const b2d = stage.querySelector(".b2d");
    if (b2d) {
      canvas.style.transition = "none";
      canvas.style.opacity = "1";
      b2d.parentNode.removeChild(b2d);
      delete stage.dataset.b2d;
    } else {
      canvas.style.opacity = "1";
    }
    if (card) {
      card.style.transition = "opacity 1s ease";
      card.style.opacity = "0";
    }
    const hud2 = stage.querySelector(".b3d-hud");
    if (hud2) hud2.style.opacity = "1";
  }
  function frame(now) {
    raf = 0;
    if (reduce.matches) return;
    if (!t0) t0 = now;
    if (!lastNow) lastNow = now;
    const dt = Math.min(0.1, (now - lastNow) / 1e3);
    lastNow = now;
    const t = (now - t0) / 1e3;
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
    let q = 0;
    if (wrap) {
      const travel = Math.max(1, wrap.offsetHeight - vh);
      q = Math.max(0, Math.min(1, -wrap.getBoundingClientRect().top / travel));
    }
    const e = q * q * (3 - 2 * q);
    px += (tx - px) * 0.06;
    py += (ty - py) * 0.06;
    const u = q * TURNS;
    const target = u * Math.PI * 2 - DWELL * Math.sin(u * Math.PI * 2);
    if (!turnReady) {
      turnAngle = target;
      turnReady = 1;
    } else {
      turnAngle += (target - turnAngle) * (1 - Math.exp(-dt / TURN_TAU));
    }
    mark.rotation.y = BASE_Y + turnAngle + px * 0.42;
    mark.rotation.x = -py * 0.3 + Math.sin(e * Math.PI) * 0.1;
    world.rotation.y = px * 0.16;
    world.rotation.x = -py * 0.08;
    r1.rotation.z = t * 0.07;
    r2.rotation.z = -t * 0.045;
    r3.rotation.z = t * 0.028;
    dust.rotation.y = t * 0.014;
    renderer.render(scene, camera);
    if (canvas.style.opacity !== "1") reveal();
    if (frames > 12) {
      const gap = now - (frame.last || now);
      /* a tab switch, a scroll hitch or the first shader compile starves a few
         frames; that is not a slow device, so keep those out of the sample */
      if (gap < 200) {
        spent += gap;
        warm++;
      }
    }
    frame.last = now;
    frames++;
    if (warm >= 60) {
      const fps = 1e3 / (spent / warm);
      spent = 0;
      warm = 0;
      if (fps < 22 && tier === 0) {
        tier = 1;
        renderer.setPixelRatio(1);
      } else if (fps < 18 && tier === 1) {
        teardown();
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (!raf) {
      frame.last = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  function stop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }
  function teardown() {
    stop();
    renderer.dispose();
    geo.dispose();
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (card) card.style.opacity = "";
    const hud2 = stage.querySelector(".b3d-hud");
    if (hud2 && hud2.parentNode) hud2.parentNode.removeChild(hud2);
    delete stage.dataset.b3d;
    fallback();
  }
  const hud = document.createElement("div");
  hud.className = "b3d-hud";
  hud.setAttribute("aria-hidden", "true");
  hud.innerHTML = "<i>01</i><i>0xE84242</i><i>EXT 12.0</i>";
  hud.style.opacity = "0";
  stage.appendChild(hud);
  size();
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(stage);
  else window.addEventListener("resize", size);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => en.isIntersecting ? start() : stop());
  }, { rootMargin: "140px" });
  io.observe(stage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  mark.rotation.x = -0.05;
  mark.rotation.y = -0.28;
  renderer.render(scene, camera);
  reveal();
  start();
  return true;
}
export {
  mount
};
