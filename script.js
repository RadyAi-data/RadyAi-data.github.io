const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Title menu: up and down arrows move between entries */
const menu = $$('.menu a');
$('.menu').addEventListener('keydown', e => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  menu[(menu.indexOf(document.activeElement) + step + menu.length) % menu.length].focus();
});

/* Backpack: turns the project articles into tabs */
const items = $$('.item');
const slots = items.map((item, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'slot'; b.id = 'slot-' + i;
  b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', item.id);
  b.append(item.querySelector('.icon').cloneNode(true), item.dataset.name);
  item.setAttribute('role', 'tabpanel'); item.setAttribute('aria-labelledby', b.id);
  b.addEventListener('click', () => pick(i));
  return b;
});
function pick(n, focus) {
  slots.forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1; items[i].hidden = i !== n; });
  if (focus) slots[n].focus();
}
$('#slots').setAttribute('role', 'tablist');
$('#slots').setAttribute('aria-label', 'Projects');
$('#slots').append(...slots);
$('#slots').addEventListener('keydown', e => {
  const n = slots.indexOf(document.activeElement);
  const cols = getComputedStyle($('#slots')).gridTemplateColumns.split(' ').length;
  const to = { ArrowRight: n + 1, ArrowLeft: n - 1, ArrowDown: n + cols, ArrowUp: n - cols, Home: 0, End: slots.length - 1 }[e.key];
  if (to === undefined || n < 0) return;
  e.preventDefault();
  pick((to + slots.length) % slots.length, true);
});
pick(0);

/* Workbench
   Plant from the report: G(s) = 942.69 / (s^4 + 67s^3 + 4489s^2), controller Kd s + Kp, unity feedback.
   Simulated with fourth-order Runge-Kutta. */
const GAIN = 942.69, A3 = 67, A2 = 4489, SPAN = 8, DT = 0.002, EVERY = 5;
function simulate(kp, kd) {
  const a0 = GAIN * kp, a1 = GAIN * kd;
  const f = x => [x[1], x[2], x[3], 1 - a0 * x[0] - a1 * x[1] - A2 * x[2] - A3 * x[3]];
  const add = (x, k, h) => x.map((v, i) => v + k[i] * h);
  let x = [0, 0, 0, 0], peak = 0, settled = 0;
  const y = [], acc = [], N = Math.round(SPAN / DT);
  for (let n = 0; n <= N; n++) {
    const out = GAIN * (kp * x[0] + kd * x[1]);
    peak = Math.max(peak, out);
    if (Math.abs(out - 1) > .05) settled = n * DT;
    if (n % EVERY === 0) { y.push(out); acc.push(GAIN * (kp * x[2] + kd * x[3])); }
    const k1 = f(x), k2 = f(add(x, k1, DT / 2)), k3 = f(add(x, k2, DT / 2)), k4 = f(add(x, k3, DT));
    x = x.map((v, i) => v + DT / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  // Routh-Hurwitz conditions for the closed loop
  const stable = a1 > 0 && A3 * A2 > a1 && a1 * (A3 * A2 - a1) > A3 * A3 * a0;
  return { y, acc, stable, overshoot: Math.max(0, (peak - 1) * 100), settle: settled >= SPAN - DT ? null : settled };
}

const kp = $('#kp'), kd = $('#kd'), plot = $('#plot'), beam = $('#beam');
let run = simulate(+kp.value, +kd.value), anim = 0;

let start = 0; // where the ball is released from; the target is always 1
// The system is linear, so a release from any point is the step response scaled to that distance.
const at = i => start + (1 - start) * run.y[i];
const clip = v => Math.max(-.3, Math.min(2.4, v));

function drawPlot() {
  const W = plot.clientWidth, H = 270, L = 48, B = 40, T = 14, r = 18;
  plot.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const X = t => L + t / SPAN * (W - L - r), Y = v => T + (2.4 - v) / 2.7 * (H - T - B);
  const path = run.y.map((v, i) => `${i ? 'L' : 'M'}${X(i * DT * EVERY).toFixed(1)} ${Y(clip(at(i))).toFixed(1)}`).join('');
  const limit = 1 + .2 * (1 - start), near = Math.abs(1 - start) < .15;
  let s = `<rect x="${L}" y="${Y(1.05)}" width="${W - L - r}" height="${Y(.95) - Y(1.05)}" fill="var(--good)" opacity=".22"/>`;
  for (const v of [0, 1, 2]) s += `<path d="M${L} ${Y(v)}H${W - r}" stroke="var(--line)"/><text x="${L - 10}" y="${Y(v) + 5}" text-anchor="end">${v}</text>`;
  if (!near) s += `<path d="M${L} ${Y(limit)}H${W - r}" stroke="var(--rust)" stroke-dasharray="5 5"/><text x="${W - r}" y="${Y(limit) + (start < 1 ? -8 : 20)}" text-anchor="end">20% overshoot limit</text>`;
  for (const t of [0, 2, 4, 6, 8]) s += `<text x="${X(t)}" y="${H - 14}" text-anchor="middle">${t} s</text>`;
  s += `<path d="${path}" fill="none" stroke="var(--amber)" stroke-width="3" stroke-linejoin="round"/><circle id="dot" r="6" fill="var(--bone)"/>`;
  plot.innerHTML = s;
  plot._at = i => $('#dot').setAttribute('transform', `translate(${X(i * DT * EVERY)} ${Y(clip(at(i)))})`);
}

beam.innerHTML = `
  <path d="M320 104 296 150h48z" fill="var(--panel-2)" stroke="var(--line)" stroke-width="2"/><path d="M230 151h180" stroke="var(--line)" stroke-width="3"/>
  <g id="tilt"><rect x="60" y="94" width="520" height="10" fill="var(--lichen)"/><path d="M60 78v26M580 78v26" stroke="var(--lichen)" stroke-width="5"/>
  <path d="M320 94v10" stroke="var(--ground)" stroke-width="4"/><path d="m320 34-9-14h18z" fill="var(--good)"/>
  <g id="ball" role="slider" tabindex="0" aria-label="Ball position, target 1" aria-valuemin="-0.1" aria-valuemax="2.1"><circle class="halo" cy="74" r="28"/><circle class="reach" cy="74" r="46"/><circle class="body" cy="74" r="20"/><path class="spin" d="M-12 74h24"/></g></g>`;
const ball = $('#ball'), tilt = $('#tilt');
const LOW = -.1, HIGH = 2.1, pos = v => 120 + Math.max(LOW, Math.min(HIGH, v)) * 200;
function place(v, lean) {
  const x = pos(v);
  ball.setAttribute('transform', `translate(${x})`);
  ball.querySelector('.spin').setAttribute('transform', `rotate(${x * 180 / Math.PI / 20} 0 74)`);
  tilt.setAttribute('transform', `rotate(${Math.max(-9, Math.min(9, lean)).toFixed(2)} 320 104)`);
  ball.setAttribute('aria-valuenow', Math.max(LOW, Math.min(HIGH, v)).toFixed(2));
}
let index = 0;
function pose(i) { index = i; place(at(i), run.acc[i] * (1 - start) * .9); plot._at(i); }
function play() {
  cancelAnimationFrame(anim);
  const last = run.y.length - 1;
  if (calm.matches) return pose(last);
  const t0 = performance.now();
  const step = now => { const i = Math.min(last, Math.max(0, Math.floor((now - t0) / 1000 / (DT * EVERY)))); pose(i); if (i < last) anim = requestAnimationFrame(step); };
  pose(0); anim = requestAnimationFrame(step);
}

/* Catch the ball at any moment, drag it, let go */
let held = null;
const along = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(beam.getScreenCTM().inverse()); return (p.x - 120) / 200; };
function hold(v) {
  start = Math.max(LOW, Math.min(HIGH, v));
  place(start, (1 - start) * 5); // the beam leans, trying to bring the ball back
  drawPlot(); plot._at(0);
}
ball.addEventListener('pointerdown', e => {
  e.preventDefault(); ball.focus({ preventScroll: true }); cancelAnimationFrame(anim); ball.setPointerCapture(e.pointerId);
  const v = Math.max(LOW, Math.min(HIGH, at(index)));
  held = along(e) - v; ball.classList.add('held'); hold(v);
});
ball.addEventListener('pointermove', e => { if (held !== null) hold(along(e) - held); });
const release = () => { if (held === null) return; held = null; ball.classList.remove('held'); play(); };
ball.addEventListener('pointerup', release);
ball.addEventListener('pointercancel', release);
let settle = 0;
ball.addEventListener('keydown', e => {
  const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!dir) return;
  e.preventDefault(); cancelAnimationFrame(anim);
  hold((settle ? start : at(index)) + dir * .1);
  clearTimeout(settle); settle = setTimeout(() => { settle = 0; play(); }, 600);
});
function mark(id, ok, text) { const el = $(id); el.className = ok ? 'pass' : 'miss'; el.querySelector('dd').textContent = text; }
function tune(go = true) {
  const p = +kp.value, d = +kd.value;
  $('#kpOut').textContent = p.toFixed(2); $('#kdOut').textContent = d.toFixed(2);
  run = simulate(p, d);
  const okO = run.stable && run.overshoot <= 20, okS = run.stable && run.settle !== null && run.settle <= 2.5;
  mark('#rOver', okO, run.overshoot.toFixed(1) + '%');
  mark('#rSettle', okS, run.settle === null ? 'Over 8 s' : run.settle.toFixed(2) + ' s');
  const v = !run.stable ? 'Unstable. The ball never comes to rest. Add derivative gain.'
    : okO && okS ? 'Both targets met. The ball settles and stays put.'
    : !okO ? 'Stable, but it overshoots too far. Try more Kd or less Kp.'
    : 'Stable, but too slow to settle. Try more Kp or more Kd.';
  if ($('#verdict').textContent !== v) $('#verdict').textContent = v;
  $$('.presets [data-kp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.kp === p && +b.dataset.kd === d));
  drawPlot(); go ? play() : pose(0);
}
for (const s of [kp, kd]) {
  s.addEventListener('input', () => tune());
  s.addEventListener('keydown', e => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (dir) { e.preventDefault(); s.value = +s.value + dir * .5; tune(); }
  });
}
$$('.presets [data-kp]').forEach(b => b.addEventListener('click', () => { kp.value = b.dataset.kp; kd.value = b.dataset.kd; tune(); }));
$('#replay').addEventListener('click', () => { start = 0; drawPlot(); play(); });
tune(false);
// drop the ball the first time the bench comes into view
const once = new IntersectionObserver(([e]) => { if (e.isIntersecting) { once.disconnect(); play(); } }, { threshold: .4 });
once.observe($('.bench-view'));
let plotWidth = plot.clientWidth;
addEventListener('resize', () => { if (plot.clientWidth !== plotWidth) { plotWidth = plot.clientWidth; tune(false); } });

/* Listen mode, and the scroll progress ring around its button */
$('#listen').addEventListener('click', e => {
  const on = document.body.classList.toggle('listen');
  e.currentTarget.setAttribute('aria-pressed', on);
});
const ring = $('#ring'), links = $$('.bar nav a'), targets = links.map(a => $(a.hash));
function progress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  ring.style.strokeDasharray = `${Math.min(100, scrollY / max * 100)} 100`;
  let now = -1;
  targets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .4) now = i; });
  if (scrollY >= max - 4) now = targets.length - 1;
  links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', progress, { passive: true });
addEventListener('resize', progress);
progress();

/* Certificate viewer */
const dlg = $('#certDialog');
$('#openCert').addEventListener('click', () => dlg.showModal());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* Buttons light up from where the pointer is, and flash where they are pressed */
const pads = '.btn, .slot, .presets button';
document.addEventListener('pointermove', e => {
  const b = e.target.closest?.(pads); if (!b) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px');
}, { passive: true });
document.addEventListener('click', e => {
  const b = e.target.closest?.(pads); if (!b || calm.matches) return;
  const r = b.getBoundingClientRect(), s = document.createElement('i');
  s.className = 'flash';
  s.style.left = (e.detail ? e.clientX - r.left : r.width / 2) + 'px'; s.style.top = (e.detail ? e.clientY - r.top : r.height / 2) + 'px';
  s.addEventListener('animationend', () => s.remove()); b.append(s);
});

$('#copyMail').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('radyomar01@gmail.com'); b.firstChild.data = 'Email copied'; }
  catch { b.firstChild.data = 'Copy blocked, use the link above'; }
  setTimeout(() => { b.firstChild.data = 'Copy email'; }, 2200);
});
