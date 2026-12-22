// A small 3D model of the GUC campus, drawn on canvas from real building outlines (campus-data.js).
(() => {
  const cv = document.getElementById('campus'), c = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = [...document.querySelectorAll('#campusViews button')];
  const turn = document.getElementById('campusTurn');
  const HEIGHT = { A: 19, B: 16, C: 19, D: 19, H: 7, other: 5 };
  // where each view looks, and an illustrative base station with users in that building's courtyard
  const SITES = {
    A: { at: [168, -121], mast: [181, -102], box: [186, -116, 222, -94] },
    B: { at: [-54, -132], mast: [-41.5, -152], box: [-37, -164, 0, -143] },
    C: { at: [-54, 21], mast: [-80, 9], box: [-87, -32, -67, 3] },
    D: { at: [170, 20], mast: [182.5, -8], box: [187, -16, 224, 4] },
  };
  let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const k in SITES) { const [a, b, x, y] = SITES[k].box; SITES[k].users = Array.from({ length: 7 }, () => [a + rnd() * (x - a), b + rnd() * (y - b)]); }

  const pairs = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  const hit = (x, y, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  const blocks = [];
  for (const k in CAMPUS) {
    const g = CAMPUS[k], sets = k === 'other' ? g.roofs.map(r => [r]) : [g.roofs];
    sets.forEach(roofs => {
      const rs = roofs.map(r => r.map(pairs)), all = rs.flatMap(r => r[0]);
      const walls = k === 'other' ? rs[0][0].map((p, i, a) => [...p, ...a[(i + 1) % a.length]]) : g.walls;
      const b = { k, h: HEIGHT[k], rs, walls, mid: [0, 1].map(i => all.reduce((t, p) => t + p[i], 0) / all.length), kit: [] };
      if (SITES[k]) for (const r of rs) { // rooftop plant, as in the satellite view
        const xs = r[0].map(p => p[0]), ys = r[0].map(p => p[1]);
        for (let i = 0, n = Math.min(60, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) / 95); i < n; i++) {
          const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys)), w = 1.6 + rnd() * 3.2;
          if ([[-1, -1], [w + 1, -1], [w + 1, w + 1], [-1, w + 1]].every(([a, e]) => hit(x + a, y + e, r[0])) && !(r[1] && hit(x, y, r[1]))) b.kit.push([x, y, w, 1.2 + rnd() * 1.8]);
        }
      }
      blocks.push(b);
    });
  }
  const outlines = blocks.flatMap(b => b.rs.map(r => r[0]));
  const trees = [];
  while (trees.length < 330) { const x = -170 + rnd() * 425, y = -240 + rnd() * 360, r = 2.4 + rnd() * 2.6; if (!outlines.some(p => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => hit(x + a, y + b, p)))) trees.push([x, y, r, rnd()]); }

  const ALL = { x: 52, y: -50, span: 420, tall: 312 };
  let cam = { ...ALL, a: -.5 }, from, to, t0 = 0, view = 'all', pulse = 0, raf = 0, shown = false, W = 0, H = 0;
  const TILT = .62, UP = .79;
  let ca, sa, k;
  const P = (x, y, z = 0) => { const dx = x - cam.x, dy = y - cam.y; return [W / 2 + (dx * ca - dy * sa) * k, H / 2 - ((dx * sa + dy * ca) * TILT + z * UP) * k]; };
  const depth = (x, y) => (x - cam.x) * sa + (y - cam.y) * ca;
  const path = (pts, z) => pts.forEach((p, i) => { const q = P(p[0], p[1], z); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
  const shade = (rgb, f, dim) => { const m = document.body.classList.contains('listen'); let q = rgb.map(v => v * f * dim); if (m) { const g = (q[0] + q[1] + q[2]) / 3 * .75; q = [g, g, g]; } return `rgb(${q.map(Math.round)})`; };

  function wallFace(b, w, dim) {
    const [x1, y1, x2, y2] = w, L = Math.hypot(x2 - x1, y2 - y1), nx = (y2 - y1) / L, ny = -(x2 - x1) / L;
    if (nx * sa + ny * ca > -.02) return; // facing away
    const light = .5 + .32 * Math.max(0, -nx * .75 - ny * .2 + .35);
    const q = [P(x1, y1), P(x2, y2), P(x2, y2, b.h), P(x1, y1, b.h)];
    c.fillStyle = shade([206, 186, 144], light, dim); c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fill();
    if (!SITES[b.k] || L < 5) return;
    const n = Math.floor(L / 3.4), floors = b.k === 'B' ? 3 : 4, fh = b.h / floors;
    c.fillStyle = shade([58, 66, 62], light + .35, dim); c.beginPath();
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const u = (i + .22) / n, v = (i + .78) / n, z = f * fh + fh * .28, zz = f * fh + fh * .76, X = t => x1 + (x2 - x1) * t, Y = t => y1 + (y2 - y1) * t;
      [P(X(u), Y(u), z), P(X(v), Y(v), z), P(X(v), Y(v), zz), P(X(u), Y(u), zz)].forEach((p, j) => c[j ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath();
    }
    c.fill();
  }
  function tree([x, y, r, q], dim) {
    const p = P(x, y, r * 1.3), R = r * k;
    c.fillStyle = shade([30, 42, 27], 1, dim); c.beginPath(); const g = P(x + 1.5, y - 1); c.ellipse(g[0], g[1], R, R * .55, 0, 0, 7); c.fill();
    c.fillStyle = shade([74 + q * 30, 98 + q * 24, 52], .85, dim); c.beginPath(); c.arc(p[0], p[1], R, 0, 7); c.fill();
    c.fillStyle = shade([112 + q * 30, 134 + q * 22, 74], .9, dim); c.beginPath(); c.arc(p[0] - R * .25, p[1] - R * .28, R * .58, 0, 7); c.fill();
  }
  function radio(id, dim) {
    const { mast: [x, y], users } = SITES[id], h = HEIGHT[id], top = P(x, y, h + 9), foot = P(x, y, h - 4), one = view === id;
    if (one) {
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(224,184,76,.6)'; c.setLineDash([6, 5]); c.lineDashOffset = -pulse * 22;
      for (const u of users) { const q = P(u[0], u[1], 1.5); c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      c.setLineDash([]);
      for (const u of users) { const q = P(u[0], u[1], 1.5); c.fillStyle = '#f4efd9'; c.strokeStyle = '#1b201a'; c.beginPath(); c.arc(q[0], q[1], 5, 0, 7); c.fill(); c.stroke(); }
    }
    for (let i = 0; i < 3; i++) { const f = (pulse * .45 + i / 3) % 1; c.strokeStyle = `rgba(224,184,76,${(1 - f) * .85 * dim})`; c.lineWidth = 2; c.beginPath(); c.arc(top[0], top[1], 4 + f * (one ? 60 : 24), 0, 7); c.stroke(); }
    c.strokeStyle = '#f4efd9'; c.lineWidth = Math.max(2, k * .7); c.beginPath(); c.moveTo(foot[0], foot[1]); c.lineTo(top[0], top[1]); c.stroke();
    c.fillStyle = '#e0b84c'; c.beginPath(); c.arc(top[0], top[1], one ? 7 : 4.5, 0, 7); c.fill();
  }
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    c.setTransform(d, 0, 0, d, 0, 0); ca = Math.cos(cam.a); sa = Math.sin(cam.a); k = Math.min(W / cam.span, H / cam.tall);
    c.fillStyle = shade([62, 70, 54], 1, 1); c.fillRect(0, 0, W, H);
    // paved ground around each building
    c.fillStyle = shade([112, 108, 86], .82, 1);
    for (const id in SITES) { const [x, y] = SITES[id].at; c.beginPath(); path([[x - 72, y - 68], [x + 72, y - 68], [x + 72, y + 68], [x - 72, y + 68]], 0); c.fill(); }
    // one far-to-near list of trees and buildings
    const list = [...trees.map(t => [depth(t[0], t[1]), 0, t]), ...blocks.map(b => [depth(...b.mid), 1, b])].sort((a, b) => b[0] - a[0]);
    const quiet = b => view === 'all' || b.k === view ? 1 : .55;
    // trees in a courtyard belong on the ground, so paint them all before the buildings
    for (const [, t, o] of list) if (!t) tree(o, view === 'all' ? 1 : .75);
    for (const [, t, b] of list) if (t) {
      const dim = quiet(b);
      b.walls.map(w => [depth((w[0] + w[2]) / 2, (w[1] + w[3]) / 2), w]).sort((a, e) => e[0] - a[0]).forEach(([, w]) => wallFace(b, w, dim));
      c.fillStyle = c.strokeStyle = shade(SITES[b.k] ? [214, 197, 158] : [168, 156, 126], .92, dim); c.lineWidth = .8;
      for (const r of b.rs) { c.beginPath(); path(r[0], b.h); c.closePath(); if (r[1]) { path(r[1], b.h); c.closePath(); } c.fill('evenodd'); c.stroke(); }
      if (k > .7) for (const [x, y, w, h] of b.kit) {
        const q = [[x, y], [x + w, y], [x + w, y + w], [x, y + w]];
        c.fillStyle = shade([132, 130, 118], .8, dim); c.beginPath(); path(q, b.h); c.closePath(); c.fill();
        c.fillStyle = shade([226, 224, 212], .92, dim); c.beginPath(); path(q, b.h + h); c.closePath(); c.fill();
      }
    }
    for (const id in SITES) if (view === 'all' || view === id) radio(id, 1);
    if (view === 'all') { c.font = '900 26px Doto, monospace'; c.textAlign = 'center'; for (const id in SITES) { const q = P(...SITES[id].at, HEIGHT[id]); c.lineWidth = 6; c.strokeStyle = '#1b201a'; c.strokeText(id, q[0], q[1] + 8); c.fillStyle = '#fff'; c.fillText(id, q[0], q[1] + 8); } }
  }
  let last = 0;
  function frame(now) {
    raf = 0; pulse += Math.min(.05, (now - last) / 1000); last = now;
    if (to) { const f = Math.min(1, (now - t0) / 750), e = 1 - (1 - f) ** 3; for (const i of ['x', 'y', 'span', 'tall']) cam[i] = from[i] + (to[i] - from[i]) * e; if (f === 1) to = null; }
    draw(); wake();
  }
  const wake = () => { if (!raf && shown && !document.hidden && !calm.matches) raf = requestAnimationFrame(frame); };
  function show(v) {
    view = v; buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    const goal = v === 'all' ? ALL : { x: SITES[v].at[0], y: SITES[v].at[1], span: 170, tall: 138 };
    if (calm.matches || !shown) { Object.assign(cam, goal); draw(); } else { from = { ...cam }; to = goal; t0 = performance.now(); wake(); }
  }
  buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
  const spin = a => { cam.a = a; turn.value = Math.round(a * 180 / Math.PI); draw(); };
  turn.addEventListener('input', () => { cam.a = turn.value * Math.PI / 180; draw(); });

  // drag sideways to turn, click a building to inspect it
  let grab = null;
  cv.addEventListener('pointerdown', e => { grab = { x: e.clientX, a: cam.a, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x; if (Math.abs(dx) > 5) grab.moved = true; if (grab.moved) { let a = grab.a + dx * .007; a = Math.atan2(Math.sin(a), Math.cos(a)); spin(a); } });
  cv.addEventListener('pointercancel', () => { grab = null; });
  cv.addEventListener('pointerup', e => {
    const g = grab; grab = null; if (!g || g.moved) return;
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const id = Object.keys(SITES).find(n => { const h = HEIGHT[n] * UP * k, sx = (px - W / 2) / k, sy = (H / 2 - py + -h) / k / TILT; const x = cam.x + sx * ca + sy * sa, y = cam.y - sx * sa + sy * ca; return blocks.find(b => b.k === n).rs.some(q => hit(x, y, q[0])); });
    show(id ? (id === view ? 'all' : id) : 'all');
  });
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; last = performance.now(); if (shown) draw(); wake(); }).observe(cv);
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', draw);
  document.getElementById('listen').addEventListener('click', () => setTimeout(draw));
  document.fonts.ready.then(draw);
  show('all');
})();
