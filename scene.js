// Title screen light: slow sunbeams falling from the window in the picture (assets/window.webp and window-tall.webp).
(() => {
  const cv = document.getElementById('scene'), c = cv.getContext('2d'), img = document.querySelector('.room img');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // Where the opening sits in each picture, as fractions of its size
  const WIDE = { w: 2560, h: 1440, l: .57, r: .885, t: .16, b: .84, px: .72, py: .5 }, TALL = { w: 1080, h: 2340, l: .21, r: .8, t: .115, b: .43, px: .5, py: 0 };
  // start along the opening, width, strength, own rhythm
  const BEAMS = [[.04, .15, 1, 0], [.24, .1, .7, 1.9], [.42, .2, .95, 3.1], [.66, .12, .6, 4.4], [.86, .17, .75, 5.6]];
  let W = 0, H = 0, seen = true, raf = 0, last = 0;
  function draw(t) {
    const p = W <= 720 ? TALL : WIDE, k = Math.max(W / p.w, H / p.h), ox = (W - p.w * k) * (p === WIDE && W <= H ? .6 : p.px), oy = (H - p.h * k) * p.py;
    const X = f => ox + f * p.w * k, Y = f => oy + f * p.h * k, wide = X(p.r) - X(p.l), tall = Y(p.b) - Y(p.t), long = tall * 1.35;
    c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    for (const [at, size, power, beat] of BEAMS) {
      const sway = Math.sin(t * .13 + beat) * .035, a = .78 + sway * .5, dx = -Math.sin(a) * long, dy = Math.cos(a) * long;
      const x = X(p.l) + (at + sway) * wide, y = Y(p.t) + tall * (.12 + at * .22), glow = power * (.13 + .06 * Math.sin(t * .42 + beat * 1.7));
      for (const f of [1, .62, .3]) {
        const h = size * wide * f, g = c.createLinearGradient(x, y, x + dx, y + dy);
        g.addColorStop(0, 'rgba(255,226,160,0)'); g.addColorStop(.22, `rgba(255,226,160,${glow * .5})`); g.addColorStop(1, 'rgba(255,210,135,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(x - h / 2, y); c.lineTo(x + h / 2, y); c.lineTo(x + dx + h * .95, y + dy); c.lineTo(x + dx - h * .95, y + dy); c.fill();
      }
    }
  }
  // The beams are blurred by CSS, so a small canvas is enough
  function size() { if (W === cv.clientWidth && H === cv.clientHeight) return; W = cv.clientWidth; H = cv.clientHeight; cv.width = W / 2; cv.height = H / 2; c.setTransform(.5, 0, 0, .5, 0, 0); draw(0); }
  function frame(now) { raf = 0; if (now - last > 40) { last = now; draw(now / 1000); } run(); }
  function run() { if (!raf && seen && !document.hidden && !still.matches) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv);
  document.addEventListener('visibilitychange', run); still.addEventListener('change', () => { draw(0); run(); });
  addEventListener('resize', size); size(); run();
})();
