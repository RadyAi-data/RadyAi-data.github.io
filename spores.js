// Fungus spores drifting over the whole page: small sharp motes, soft glowing ones, and a few large out-of-focus discs.
(() => {
  const cv = document.getElementById('spores'), c = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const TINTS = [[246, 232, 178], [224, 190, 104], [196, 214, 150]];
  // Each look is painted once, then stamped
  const stamp = (tint, stops, rim) => {
    const s = document.createElement('canvas'), g = s.getContext('2d'); s.width = s.height = 64;
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 31); stops.forEach(([o, a]) => f.addColorStop(o, `rgba(${tint},${a})`));
    g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    if (rim) { g.strokeStyle = `rgba(${tint},${rim})`; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.stroke(); }
    return s;
  };
  const looks = TINTS.map(t => ({
    mote: stamp(t, [[0, 1], [.32, .95], [.42, .3], [1, 0]]),
    disc: stamp(t, [[0, .34], [.8, .42], [.9, .5], [.94, 0], [1, 0]], .5),
  }));
  let W = 0, H = 0, all = [], raf = 0, last = 0, seenY = scrollY;
  const hand = { x: -999, y: -999, vx: 0, vy: 0 };
  const make = () => {
    const near = Math.random(), big = near > .88;
    return { x: Math.random() * W, y: Math.random() * H, big, look: looks[Math.random() * 3 | 0],
      r: big ? 8 + Math.random() * 14 : 3 + near * near * 8, a: big ? .16 + Math.random() * .16 : .5 + Math.random() * .5,
      deep: .06 + near * .3, rise: 4 + near * 11, sway: 5 + Math.random() * 12, p: Math.random() * 6.28, w: .25 + Math.random() * .5, vx: 0, vy: 0 };
  };
  function size() {
    const w = innerWidth, h = innerHeight; if (w === W && Math.abs(h - H) < 90) return;
    W = w; H = Math.max(h, cv.clientHeight);
    const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    all = Array.from({ length: Math.max(32, Math.min(120, W * H / 11500 | 0)) }, make); paint();
  }
  function paint() {
    c.clearRect(0, 0, W, H);
    for (const s of all) { c.globalAlpha = s.a * (.72 + .28 * Math.sin(s.p * 1.9)); c.drawImage(s.big ? s.look.disc : s.look.mote, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); }
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
    const slid = scrollY - seenY; seenY = scrollY;
    for (const s of all) {
      s.p += s.w * dt;
      const dx = s.x - hand.x, dy = s.y - hand.y, d2 = dx * dx + dy * dy;
      if (d2 < 14400) { const k = (1 - Math.sqrt(d2) / 120) * .12; s.vx += hand.vx * k; s.vy += hand.vy * k; } // stirred by the pointer
      s.vx *= 1 - 1.6 * dt; s.vy *= 1 - 1.6 * dt;
      s.x += (Math.cos(s.p) * s.sway - 3 + s.vx) * dt; s.y += (-s.rise + Math.sin(s.p * 1.3) * 5 + s.vy) * dt - slid * s.deep;
      const m = s.r + 4, w = W + 2 * m, h = H + 2 * m;
      s.x = ((s.x + m) % w + w) % w - m; s.y = ((s.y + m) % h + h) % h - m;
    }
    hand.vx *= .85; hand.vy *= .85; paint(); run();
  }
  function run() { if (!raf && !document.hidden && !still.matches) raf = requestAnimationFrame(frame); }
  addEventListener('pointermove', e => {
    const lim = v => Math.max(-60, Math.min(60, v));
    if (hand.x > -900) { hand.vx = lim(e.clientX - hand.x) * 1.5; hand.vy = lim(e.clientY - hand.y) * 1.5; }
    hand.x = e.clientX; hand.y = e.clientY;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { last = performance.now(); run(); });
  still.addEventListener('change', () => { paint(); run(); });
  addEventListener('resize', size);
  size(); last = performance.now(); run();
})();
