// Spores riding the air over the whole page: slow currents, passing gusts, pushed aside and swept along by the pointer,
// a puff wherever something is pressed, and drag when the page scrolls.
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
  const REACH = 190; // how far from the pointer spores feel it, in pixels
  let W = 0, H = 0, all = [], raf = 0, last = 0, seenY = scrollY, time = Math.random() * 100;
  const hand = { x: -999, y: -999, vx: 0, vy: 0, t: 0 }, gust = { t: 3, a: 0, x: 0, power: 0 };
  const make = () => {
    const near = Math.random(), big = near > .88;
    return { x: Math.random() * W, y: Math.random() * H, big, near, look: looks[Math.random() * 3 | 0],
      r: big ? 8 + Math.random() * 14 : 3 + near * near * 8, a: big ? .16 + Math.random() * .16 : .5 + Math.random() * .5,
      deep: .06 + near * .3, rise: 4 + near * 9, p: Math.random() * 6.28, w: .3 + Math.random() * .9, vx: 0, vy: 0, life: Infinity, born: 1, lit: 0 };
  };
  function size() {
    const w = innerWidth, h = innerHeight; if (w === W && Math.abs(h - H) < 90) return;
    W = w; H = Math.max(h, cv.clientHeight);
    const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    all = Array.from({ length: Math.max(34, Math.min(130, W * H / 10500 | 0)) }, make); paint();
  }
  function paint() {
    c.clearRect(0, 0, W, H);
    for (const s of all) {
      const fade = Math.min(1, s.life / .9) * s.born, r = s.r * (1 + .16 * Math.sin(s.p * 1.3)) * (.4 + .6 * s.born), speed = Math.hypot(s.vx, s.vy);
      c.globalAlpha = Math.min(1, Math.max(0, s.a * fade * (.66 + .34 * Math.sin(s.p * 2.1)) * (1 + s.lit * .9)));
      const img = s.big ? s.look.disc : s.look.mote;
      if (speed > 60 && !s.big) { // fast ones smear along their path
        const k = Math.min(3.2, 1 + speed / 130); c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.vy, s.vx)); c.drawImage(img, -r * k, -r, r * 2 * k, r * 2); c.restore();
      } else c.drawImage(img, s.x - r, s.y - r, r * 2, r * 2);
    }
  }
  // Smooth swirling air: the curl of a few drifting waves, so spores circle and stream instead of bobbing in place
  function air(x, y) {
    const a = x * .0042, b = y * .0046, t = time;
    return [Math.cos(b * 1.3 + t * .21 + Math.sin(a + t * .13)) * 15 + Math.cos(b * 3.1 - t * .34 + a) * 8, -Math.cos(a * 1.2 - t * .17 + Math.sin(b - t * .11)) * 13 - Math.cos(a * 2.9 + t * .29 + b) * 7];
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    const slid = scrollY - seenY; seenY = scrollY;
    gust.t -= dt;
    if (gust.t < 0) { gust.t = 6 + Math.random() * 7; gust.a = (Math.random() < .5 ? 0 : Math.PI) + (Math.random() - .5) * .9; gust.power = 70 + Math.random() * 70; gust.x = -.35; }
    if (gust.x < 1.4) gust.x += dt * .62;
    const gx = Math.cos(gust.a), gy = Math.sin(gust.a);
    for (const s of all) {
      s.p += s.w * dt; s.born = Math.min(1, s.born + dt * 5); s.life -= dt;
      const [ax, ay] = air(s.x, s.y), front = (gx > 0 ? s.x : W - s.x) / W - gust.x, blow = gust.power * Math.exp(-front * front * 26) * (.4 + s.near);
      let fx = ax * (.5 + s.near) + gx * blow, fy = ay * (.5 + s.near) - s.rise + gy * blow;
      const dx = s.x - hand.x, dy = s.y - hand.y, d = Math.hypot(dx, dy) + .01; s.lit += ((d < REACH ? 1 - d / REACH : 0) - s.lit) * Math.min(1, dt * 7);
      if (d < REACH) { // pushed aside by the pointer, swept along and curled round when it moves
        const k = 1 - d / REACH, m = Math.hypot(hand.vx, hand.vy), side = Math.sign(hand.vx * dy - hand.vy * dx) || 1;
        const push = 620 * k * k + m * 1.5 * k, weight = (s.big ? .6 : 1) * dt;
        s.vx += (dx / d * push + hand.vx * 3.4 * k - dy / d * m * 1.3 * k * side) * weight; s.vy += (dy / d * push + hand.vy * 3.4 * k + dx / d * m * 1.3 * k * side) * weight;
      }
      const ease = 1 - Math.exp(-dt * 1.5);
      s.vx += (fx - s.vx) * ease; s.vy += (fy - slid / Math.max(dt, .008) * s.deep * .35 - s.vy) * ease;
      s.x += s.vx * dt; s.y += s.vy * dt - slid * s.deep;
      if (s.life === Infinity) {
        const m = s.r + 4, w = W + 2 * m, h = H + 2 * m;
        s.x = ((s.x + m) % w + w) % w - m; s.y = ((s.y + m) % h + h) % h - m;
      }
    }
    if (all.some(s => s.life <= 0)) all = all.filter(s => s.life > 0);
    hand.vx *= Math.exp(-dt * 7); hand.vy *= Math.exp(-dt * 7); paint(); run();
  }
  function run() { if (!raf && !document.hidden && !still.matches) raf = requestAnimationFrame(frame); }
  function burst(x, y, n, speed) {
    if (still.matches || all.length > 320) return;
    for (let i = 0; i < n; i++) { const s = make(), a = Math.random() * 6.28, v = speed * (.15 + Math.random() ** 2); Object.assign(s, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .12, life: 1.4 + Math.random() * 2.2, born: 0, r: s.big ? s.r * .7 : s.r }); all.push(s); }
    for (const s of all) { const dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy); if (s.life === Infinity && d > 1 && d < speed) { const k = (1 - d / speed) * speed * .7; s.vx += dx / d * k; s.vy += dy / d * k; } }
    run();
  }
  const wind = v => { if (!still.matches) for (const s of all) { s.vx += v * (.4 + s.near); s.vy -= v * .12 * Math.random(); } };
  const away = () => { hand.x = hand.y = -999; hand.vx = hand.vy = 0; };
  window.spores = { burst, wind, get list() { return all; } };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    const lim = v => Math.max(-900, Math.min(900, v)), gap = Math.max(4, e.timeStamp - hand.t) / 1000; hand.t = e.timeStamp;
    if (hand.x > -900) { hand.vx = lim(hand.vx * .5 + (e.clientX - hand.x) / gap * .5); hand.vy = lim(hand.vy * .5 + (e.clientY - hand.y) / gap * .5); }
    hand.x = e.clientX; hand.y = e.clientY;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', away);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType === 'touch') away(); });
  document.addEventListener('click', e => { if (e.detail && !e.target.closest?.('.menu, input, #guidePanel')) burst(e.clientX, e.clientY, 9, 240); }); // a click anywhere scatters them
  document.addEventListener('visibilitychange', () => { last = performance.now(); run(); });
  still.addEventListener('change', () => { paint(); run(); });
  addEventListener('resize', size);
  size(); last = performance.now(); run();
})();
