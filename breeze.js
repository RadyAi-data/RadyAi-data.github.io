// Moving on from the title screen: a light breeze carries a few ivy leaves across while the page fades to the next section.
(() => {
  const FADE = 260, CLEAR = 420, FLIGHT = 1000; // milliseconds: fade out, fade in, how long leaves stay in the air
  const still = matchMedia('(prefers-reduced-motion: reduce)'), menu = document.querySelector('.menu');
  const veil = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d');
  veil.id = 'veil'; cv.id = 'breeze'; veil.setAttribute('aria-hidden', 'true'); cv.setAttribute('aria-hidden', 'true'); document.body.append(veil, cv);
  const GREENS = ['#6f8436', '#8a9c45', '#55692c', '#a39a4c'];
  const shape = new Path2D('M0 -1 C.16 -.72 .24 -.5 .3 -.36 C.52 -.46 .78 -.44 .98 -.3 C.84 -.12 .68 .06 .52 .16 C.6 .34 .6 .52 .52 .7 C.32 .62 .14 .56 0 .58 C-.14 .56 -.32 .62 -.52 .7 C-.6 .52 -.6 .34 -.52 .16 C-.68 .06 -.84 -.12 -.98 -.3 C-.78 -.44 -.52 -.46 -.3 -.36 C-.24 -.5 -.16 -.72 0 -1Z');
  const veins = new Path2D('M0 .95 L0 -.8 M0 .5 L.72 -.24 M0 .5 L-.72 -.24 M0 .52 L.42 .58 M0 .52 L-.42 .58');
  let busy = false;
  function leaves(W, H) {
    return Array.from({ length: W < 720 ? 9 : 16 }, () => { const near = Math.random(); return { y: H * (.08 + Math.random() * .8), wait: Math.random() * .3, near, r: 8 + near * 13, sway: 14 + Math.random() * 40, turn: Math.random() * 6.28, spin: 2 + Math.random() * 4, flip: Math.random() * 6.28, green: GREENS[Math.random() * GREENS.length | 0] }; });
  }
  function go(link) {
    busy = true; const root = document.documentElement, W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2), all = leaves(W, H); let t0 = 0, there = false;
    cv.width = W * d; cv.height = H * d; cv.style.display = veil.style.display = 'block'; veil.style.opacity = 0;
    window.spores?.wind(520); window.menuSound?.breeze();
    requestAnimationFrame(function frame(now) {
      t0 ||= now; const t = now - t0;
      if (t >= FADE && !there) {
        there = true; veil.style.opacity = 1; root.style.scrollBehavior = 'auto';
        if (location.hash !== link.hash) location.hash = link.hash; document.querySelector(link.hash).scrollIntoView();
        requestAnimationFrame(() => { root.style.scrollBehavior = ''; });
      } else { const u = there ? 1 - Math.min(1, (t - FADE) / CLEAR) : t / FADE; veil.style.opacity = u * u * (3 - 2 * u); }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
      for (const l of all) {
        const u = (t / FLIGHT - l.wait) / .7; if (u <= 0 || u >= 1) continue;
        const x = -40 + (W + 80) * (u * .75 + u * u * .25), y = l.y + Math.sin(u * 5 + l.turn) * l.sway + u * 50;
        c.save(); c.translate(x, y); c.rotate(l.turn + u * l.spin); c.scale(l.r * Math.cos(l.flip + u * 7), l.r);
        c.globalAlpha = Math.min(1, u * 8, (1 - u) * 8) * (.65 + l.near * .35); c.fillStyle = l.green; c.fill(shape); c.strokeStyle = 'rgb(224 226 160 / .4)'; c.lineWidth = .06; c.stroke(veins); c.restore();
      }
      if (t < FLIGHT) return requestAnimationFrame(frame);
      cv.style.display = veil.style.display = 'none'; busy = false;
    });
  }
  menu.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (busy) return e.preventDefault();
    if (still.matches) return; // plain jump
    e.preventDefault(); go(a);
  });
})();
