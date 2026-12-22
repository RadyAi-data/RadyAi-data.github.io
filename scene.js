// Title screen artwork: an overgrown Cairo seen through a broken window.
// Everything is drawn here in code; there are no image files to replace.
(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  let rnd, win, sun;
  const seed = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = (a, b) => a + rnd() * (b - a);
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
  const HAZE = [201, 196, 158], DEEP = [44, 56, 41];

  function foliage(c, x, y, r, col, n = 26) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28), d = Math.sqrt(rnd()) * r, s = R(.12, .3) * r;
      c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, s, s * .7, R(0, 3), 0, 7); c.fill();
    }
  }

  function building(c, x, base, w, h, col, hole, green, unit) {
    const top = base - h, broken = rnd() < .55, lean = rnd() < .16 ? R(-.09, .09) : 0;
    c.save(); c.translate(x, base); c.transform(1, 0, -lean, 1, 0, 0); c.translate(-x, -base);
    c.fillStyle = col; c.beginPath(); c.moveTo(x, base + 40);
    c.lineTo(x, top + (broken ? R(0, h * .2) : 0));
    if (broken) for (let i = 1; i < 7; i++) c.lineTo(x + w * i / 7, top + R(0, h * .16));
    c.lineTo(x + w, top + (broken ? R(0, h * .1) : 0)); c.lineTo(x + w, base + 40); c.fill();
    // windows
    const cw = unit * R(.85, 1.2), ch = unit * 1.45, cols = Math.max(2, Math.floor(w / cw / 1.5));
    const gap = w / cols;
    c.fillStyle = hole;
    for (let yy = top + h * .2; yy < base; yy += ch * 1.55) for (let i = 0; i < cols; i++)
      if (rnd() < .82) c.fillRect(x + gap * i + gap * .24, yy, gap * .52, ch * R(.75, 1));
    // rooftop clutter: water tanks and dishes
    if (!broken) {
      c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(1, unit * .12);
      c.fillRect(x + w * .15, top - unit * 1.1, unit * 1.3, unit * 1.2);
      c.beginPath(); c.arc(x + w * .62, top - unit * .8, unit * .65, .5, 3.6); c.fill();
    }
    // growth spilling over the roof and down the wall
    for (let i = 0, n = 2 + rnd() * 3; i < n; i++) {
      const gx = x + R(0, w);
      foliage(c, gx, top + h * .1, unit * R(1, 1.9), green, 18);
      if (rnd() < .7) for (let k = 0, l = R(2, 9); k < l; k++) foliage(c, gx + R(-.5, .5) * unit, top + h * .1 + k * unit * .9, unit * (.95 - k * .07), green, 7);
    }
    c.restore();
  }

  function cairoTower(c, x, base, h, col) {
    const w = h * .055;
    c.fillStyle = col; c.strokeStyle = col;
    c.beginPath(); c.moveTo(x - w * .8, base); c.lineTo(x - w * .5, base - h * .72); c.lineTo(x + w * .5, base - h * .72); c.lineTo(x + w * .8, base); c.fill();
    c.beginPath(); c.moveTo(x - w * .5, base - h * .71); c.lineTo(x - w * 1.15, base - h * .8); c.lineTo(x - w * .95, base - h * .84); c.lineTo(x + w * .95, base - h * .835); c.lineTo(x + w * 1.15, base - h * .8); c.lineTo(x + w * .5, base - h * .71); c.fill();
    c.fillRect(x - w * .4, base - h * .89, w * .8, h * .06);
    c.lineWidth = Math.max(1.2, w * .16); c.beginPath(); c.moveTo(x, base - h * .88); c.lineTo(x + w * .1, base - h); c.stroke();
    c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(214,208,168,.35)'; c.lineWidth = Math.max(.7, w * .07);
    for (const f of [-.55, -.2, .2, .55]) { c.beginPath(); c.moveTo(x + w * .8 * f, base); c.lineTo(x + w * .5 * f, base - h * .72); c.stroke(); }
    c.restore();
  }

  function mosque(c, x, base, s, col) {
    c.fillStyle = col;
    c.fillRect(x - s * .5, base - s * .5, s, s * .6);
    c.beginPath(); c.moveTo(x - s * .34, base - s * .48); c.bezierCurveTo(x - s * .4, base - s * .85, x - s * .1, base - s * .95, x, base - s * 1.08); c.bezierCurveTo(x + s * .1, base - s * .95, x + s * .4, base - s * .85, x + s * .34, base - s * .48); c.fill();
    for (const [mx, k] of [[-.62, 1], [.62, .74]]) {
      const X = x + mx * s, H = s * 1.75 * k;
      c.fillRect(X - s * .06, base - H * .7, s * .12, H * .75);
      c.fillRect(X - s * .075, base - H * .5, s * .15, s * .05);
      c.fillRect(X - s * .075, base - H * .72, s * .15, s * .05);
      if (k === 1) { c.fillRect(X - s * .04, base - H * .88, s * .08, H * .2); c.beginPath(); c.ellipse(X, base - H * .9, s * .065, s * .11, 0, 0, 7); c.fill(); c.fillRect(X - 1, base - H * 1.02, 2, H * .1); }
    }
  }

  function leaf(c, x, y, s, a, col) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.moveTo(0, -.15); c.bezierCurveTo(-.3, -.5, -.85, -.3, -.7, .1); c.bezierCurveTo(-.6, .45, -.2, .6, 0, 1.1); c.bezierCurveTo(.2, .6, .6, .45, .7, .1); c.bezierCurveTo(.85, -.3, .3, -.5, 0, -.15); c.fill();
    c.strokeStyle = 'rgba(210,214,160,.2)'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, -.1); c.lineTo(0, .9); c.stroke(); c.restore();
  }

  function ivy(c, x, y, ang, len, s, wind) {
    const cols = ['#2a3a23', '#35482a', '#425634', '#54683d', '#1f2c1c'];
    c.strokeStyle = '#20281a'; c.lineWidth = s * .16; c.beginPath(); c.moveTo(x, y);
    const pts = [];
    for (let i = 0; i < len; i++) { ang += R(-.3, .3) + (Math.PI / 2 - ang) * wind; x += Math.cos(ang) * s * .62; y += Math.sin(ang) * s * .62; c.lineTo(x, y); pts.push([x, y]); }
    c.stroke();
    pts.forEach(([px, py], i) => { const k = 1 - .5 * i / len; for (let j = 0; j < 2; j++) leaf(c, px + R(-.6, .6) * s, py + R(-.4, .4) * s, s * R(.45, .8) * k, R(-1, 1), cols[rnd() * 5 | 0]); });
  }

  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 1.75);
    if (!W || !H) return;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rnd = seed(41);
    const small = W <= 720;
    win = small ? { x: W * .07, y: H * .035, w: W * .86, h: H * .33 } : { x: W * .455, y: H * .085, w: W * .485, h: H * .74 };

    // room wall
    ctx.fillStyle = '#1b201a'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) { ctx.fillStyle = rnd() < .5 ? 'rgba(70,82,62,.045)' : 'rgba(8,10,7,.09)'; ctx.beginPath(); ctx.ellipse(R(0, W), R(0, H), R(10, 90), R(5, 50), R(0, 3), 0, 7); ctx.fill(); }

    // view outside
    ctx.save(); ctx.beginPath(); ctx.rect(win.x, win.y, win.w, win.h); ctx.clip();
    const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
    sky.addColorStop(0, '#77867a'); sky.addColorStop(.4, '#b3b394'); sky.addColorStop(.68, '#dccf9c'); sky.addColorStop(1, '#a9a77f');
    ctx.fillStyle = sky; ctx.fillRect(win.x, win.y, win.w, win.h);
    const sx = win.x + win.w * .46, sy = win.y + win.h * .36; sun = { x: sx, y: sy };
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, win.w * .75);
    glow.addColorStop(0, 'rgba(255,252,232,1)'); glow.addColorStop(.055, 'rgba(255,246,208,1)'); glow.addColorStop(.1, 'rgba(255,232,165,.8)'); glow.addColorStop(.4, 'rgba(250,214,135,.42)'); glow.addColorStop(1, 'rgba(240,205,130,0)');
    ctx.fillStyle = glow; ctx.fillRect(win.x, win.y, win.w, win.h);

    // the city goes on its own layer so tower lattice can clip to it
    const u = win.h / 74, bot = win.y + win.h;
    const layer = (depth, paint) => {
      const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height;
      const c = o.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(c, mix(HAZE, DEEP, depth), mix(HAZE, DEEP, Math.min(1, depth + .2)), mix(HAZE, [52, 72, 38], Math.min(1, depth + .12)));
      ctx.drawImage(o, 0, 0, W, H);
      const f = ctx.createLinearGradient(0, bot - win.h * .55, 0, bot);
      f.addColorStop(0, 'rgba(214,205,160,0)'); f.addColorStop(1, `rgba(214,205,160,${.62 * (1 - depth)})`);
      ctx.fillStyle = f; ctx.fillRect(win.x, win.y, win.w, win.h);
    };
    const row = (c, base, hMin, hMax, wMin, wMax, unit, col, hole, green, skip) => {
      for (let x = win.x - 20; x < win.x + win.w;) { const w = R(wMin, wMax) * win.w; if (!skip || !skip((x + w / 2 - win.x) / win.w)) building(c, x, base, w, R(hMin, hMax) * win.h, col, hole, green, unit); x += w * R(.95, 1.3); }
    };
    layer(.13, c => { c.fillStyle = mix(HAZE, DEEP, .16); for (const [px, s] of [[.74, .27], [.93, .2]]) { const X = win.x + px * win.w; c.beginPath(); c.moveTo(X - s * win.h, bot - win.h * .26); c.lineTo(X, bot - win.h * (.26 + s * .72)); c.lineTo(X + s * win.h, bot - win.h * .26); c.lineTo(X + s * win.h, bot); c.lineTo(X - s * win.h, bot); c.fill(); } });
    layer(.27, (c, a, b, g) => row(c, bot - win.h * .1, .16, .36, .05, .1, u * .8, a, b, g));
    layer(.47, (c, a, b, g) => { cairoTower(c, win.x + win.w * .56, bot, win.h * .8, a); row(c, bot, .17, .36, .07, .13, u * 1.05, a, b, g, p => p > .5 && p < .62); });
    layer(.66, (c, a, b, g) => { mosque(c, win.x + win.w * .27, bot - win.h * .05, win.h * .27, a); row(c, bot, .12, .3, .1, .17, u * 1.5, a, b, g, p => p > .1 && p < .46); });
    layer(.86, (c, a, b, g) => {
      building(c, win.x + win.w * .8, bot, win.w * .26, win.h * .6, a, b, g, u * 2.1);
      building(c, win.x - win.w * .06, bot, win.w * .16, win.h * .43, a, b, g, u * 2);
      for (let i = 0; i < 34; i++) foliage(c, win.x + win.w * i / 33, bot - R(0, .07) * win.h, R(3, 6) * u, i % 3 ? g : a, 34);
    });

    // birds
    ctx.strokeStyle = 'rgba(48,56,44,.7)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) { const x = win.x + win.w * R(.12, .5), y = win.y + win.h * R(.14, .32), s = R(3, 6.5) * (small ? .6 : 1); ctx.beginPath(); ctx.moveTo(x - s, y - s * .5); ctx.quadraticCurveTo(x - s * .3, y - s * .6, x, y); ctx.quadraticCurveTo(x + s * .3, y - s * .6, x + s, y - s * .4); ctx.stroke(); }

    // what is left of the glass
    const pw = win.w / 3, ph = win.h * .64;
    const shard = pts => { ctx.fillStyle = 'rgba(226,230,205,.17)'; ctx.strokeStyle = 'rgba(244,244,222,.55)'; ctx.lineWidth = 1; ctx.beginPath(); pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](win.x + a * pw, win.y + b * ph)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    shard([[0, 0], [.62, 0], [.3, .22], [.38, .4], [.12, .5], [.16, .78], [0, 1]]);
    shard([[2.55, 0], [3, 0], [3, .5], [2.86, .3], [2.76, .34]]);
    shard([[.35, 1.5625], [.5, 1.36], [.62, 1.42], [.8, 1.2], [1.02, 1.44], [1.2, 1.5625]]);
    ctx.restore();

    // light falling into the room
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const spill = ctx.createRadialGradient(win.x + win.w * .4, win.y + win.h * .55, win.h * .2, win.x + win.w * .4, win.y + win.h * .55, win.w * 1.05);
    spill.addColorStop(0, 'rgba(232,204,128,.42)'); spill.addColorStop(.6, 'rgba(150,136,82,.14)'); spill.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spill; ctx.fillRect(0, 0, W, H); ctx.restore();

    // frame
    const t = small ? 7 : Math.max(11, W * .0105);
    const bar = (x, y, w, h, vert) => {
      const g = vert ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, '#4a4c3a'); g.addColorStop(.3, '#2f3227'); g.addColorStop(1, '#14170f');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 26; i++) { ctx.fillStyle = rnd() < .5 ? 'rgba(150,146,112,.3)' : 'rgba(10,12,8,.4)'; const L = R(4, 34), T = R(1, 3); ctx.fillRect(x + R(0, Math.max(0, w - (vert ? T : L))), y + R(0, Math.max(0, h - (vert ? L : T))), vert ? T : L, vert ? L : T); }
    };
    // the inner bars have snapped, leaving splintered stubs
    const stub = (x, y, w, h, vert, teeth) => {
      ctx.save(); ctx.beginPath(); teeth.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * w, y + b * h)); ctx.closePath(); ctx.clip(); bar(x, y, w, h, vert); ctx.restore();
    };
    stub(win.x + pw - t * .4, win.y, t * .8, win.h * .2, true, [[0, 0], [1, 0], [1, .82], [.7, .74], [.55, 1], [.3, .8], [0, .9]]);
    stub(win.x + pw * 2 - t * .4, win.y + win.h * .8, t * .8, win.h * .2, true, [[0, 1], [0, .2], [.3, .3], [.5, 0], [.75, .24], [1, .12], [1, 1]]);
    stub(win.x, win.y + ph, pw * .3, t * .8, false, [[0, 0], [.86, 0], [.78, .3], [1, .5], [.8, .75], [.88, 1], [0, 1]]);
    bar(win.x - t * 1.5, win.y - t * 1.5, t * 1.7, win.h + t * 2, true);
    bar(win.x + win.w - t * .2, win.y - t * 1.5, t * 1.7, win.h + t * 2, true);
    bar(win.x - t * 1.5, win.y - t * 1.5, win.w + t * 3, t * 1.7, false);
    bar(win.x - t * 3, bot - t * .2, win.w + t * 6, t * 2.2, false);

    // ivy coming in
    const s = small ? 9 : Math.max(13, W * .0125);
    for (let i = 0; i < 9; i++) ivy(ctx, win.x + win.w * (.5 + i * .062), win.y - t, R(.9, 2), R(8, 14) + i * 2.6, s, .06);
    for (let i = 0; i < 4; i++) ivy(ctx, win.x + win.w * (.02 + i * .05), win.y - t, R(1.2, 2.1), R(6, 15), s * .9, .06);
    for (let i = 0; i < 8; i++) ivy(ctx, win.x + win.w * R(.55, 1.04), bot + t, R(-2.6, -.6), R(6, 12), s, .035);
    if (!small) for (let i = 0; i < 7; i++) ivy(ctx, W - R(0, W * .05), R(-20, H * .1), 1.6, R(22, 46), s * 1.25, .05);

    // keep the text side calm and dark
    const v = small ? ctx.createLinearGradient(0, H * .3, 0, H * .45) : ctx.createLinearGradient(0, 0, W * .47, 0);
    if (small) { v.addColorStop(0, 'rgba(23,27,22,0)'); v.addColorStop(1, 'rgba(23,27,22,.93)'); }
    else { v.addColorStop(0, 'rgba(21,25,20,.9)'); v.addColorStop(.65, 'rgba(21,25,20,.6)'); v.addColorStop(1, 'rgba(21,25,20,0)'); }
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    const fl = ctx.createLinearGradient(0, H * .9, 0, H); fl.addColorStop(0, 'rgba(27,32,26,0)'); fl.addColorStop(1, '#1b201a');
    ctx.fillStyle = fl; ctx.fillRect(0, 0, W, H);
  }

  // spores drifting in the light
  const sc = document.getElementById('spores'), sx = sc.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let spores = [], visible = true, raf = 0, last = 0;
  function sizeSpores() {
    const d = Math.min(devicePixelRatio || 1, 1.5); sc.width = sc.clientWidth * d; sc.height = sc.clientHeight * d; sx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(70, sc.clientWidth / 18 | 0);
    spores = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() ** 3 * 2.6, p: Math.random() * 6.28, v: .004 + Math.random() * .009 }));
  }
  // Sunbeams: wide shafts fanning out from the sun, slowly brightening and fading
  const SHAFTS = [[1.62, .07, 1], [1.88, .1, .8], [2.16, .08, 1], [2.42, .11, .75], [2.7, .07, .6], [1.3, .08, .7], [.98, .1, .55], [3.02, .05, .35]];
  function sunlight(W, H, time) {
    if (!win) return;
    const reach = Math.hypot(W, H) * (W <= 720 ? .55 : .72);
    sx.save(); sx.globalCompositeOperation = 'screen';
    SHAFTS.forEach(([angle, wide, power], i) => {
      const a = angle + Math.sin(time * .11 + i * 1.7) * .025, glow = power * (.2 + .09 * Math.sin(time * .5 + i * 2.1));
      for (const [f, m] of [[1.25, .17], [1, .2], [.78, .22], [.56, .24], [.34, .24]]) { // stacked for soft edges
        const g = sx.createRadialGradient(sun.x, sun.y, win.h * .06, sun.x, sun.y, reach);
        g.addColorStop(0, `rgba(255,232,165,${glow * m})`); g.addColorStop(.45, `rgba(250,216,140,${glow * m * .55})`); g.addColorStop(1, 'rgba(245,205,125,0)');
        sx.fillStyle = g; sx.beginPath(); sx.moveTo(sun.x, sun.y);
        sx.lineTo(sun.x + Math.cos(a - wide * f) * reach, sun.y + Math.sin(a - wide * f) * reach);
        sx.lineTo(sun.x + Math.cos(a + wide * f) * reach, sun.y + Math.sin(a + wide * f) * reach); sx.fill();
      }
    });
    const r = win.h * (.3 + .012 * Math.sin(time * .6)), b = sx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r);
    b.addColorStop(0, 'rgba(255,246,210,.6)'); b.addColorStop(.3, 'rgba(255,226,150,.24)'); b.addColorStop(1, 'rgba(255,215,130,0)');
    sx.fillStyle = b; sx.fillRect(sun.x - r, sun.y - r, r * 2, r * 2); sx.restore();
  }
  function frame(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now;
    const W = sc.clientWidth, H = sc.clientHeight; sx.clearRect(0, 0, W, H); sunlight(W, H, now / 1000);
    for (const p of spores) {
      p.p += dt * .7; p.y -= p.v * dt * 1.6; p.x += Math.sin(p.p) * dt * .004 - dt * .003;
      if (p.y < -.02) p.y = 1.02; if (p.x < -.02) p.x = 1.02;
      sx.globalAlpha = .28 + .3 * Math.sin(p.p * 1.7); sx.fillStyle = '#f1e8bd';
      sx.beginPath(); sx.arc(p.x * W, p.y * H, p.r, 0, 7); sx.fill();
    }
    sx.globalAlpha = 1;
    run();
  }
  function run() { if (!raf && visible && !document.hidden && !still.matches) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(sc);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', () => { rest(); run(); });

  function rest() { sx.clearRect(0, 0, sc.clientWidth, sc.clientHeight); sunlight(sc.clientWidth, sc.clientHeight, 0); }

  let lw = 0, lh = 0, timer;
  function resize() {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (W === lw && Math.abs(H - lh) < 90) return; // ignore mobile address bar changes
    lw = W; lh = H; draw(); sizeSpores(); rest(); run();
  }
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 150); });
  resize();
})();
