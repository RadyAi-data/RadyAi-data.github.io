// Menu clicks, made with the Web Audio API: a crisp tick, a soft low thump and a short room echo. No sound files.
(() => {
  const btn = document.getElementById('sound');
  let on = true; try { on = localStorage.getItem('sound') !== 'off'; } catch {}
  let ctx, out, hiss;
  function rig(ac) {
    const n = ac.sampleRate, noise = ac.createBuffer(1, n * 1.3, n), a = noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const room = ac.createBuffer(2, n * .55, n);
    for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); let low = 0; for (let i = 0; i < d.length; i++) { low += (Math.random() * 2 - 1 - low) * .22; d[i] = low * (1 - i / d.length) ** 3.2; } }
    const master = ac.createGain(), verb = ac.createConvolver(), wet = ac.createGain();
    master.gain.value = .55; verb.buffer = room; wet.gain.value = .3;
    master.connect(ac.destination); master.connect(verb).connect(wet).connect(ac.destination);
    return [master, noise];
  }
  function tick(ac, to, noise, t, freq, level, len) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.1;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(f).connect(g).connect(to); s.start(t, Math.random() * .04, len);
  }
  function tone(ac, to, t, type, from, end, level, len) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + len * .7);
    g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(level, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g).connect(to); o.start(t); o.stop(t + len + .02);
  }
  function press(ac, to, noise, t, kind) {
    const k = .97 + Math.random() * .06; // never quite the same twice
    if (kind === 'light') { // tabs, presets and toggles
      tick(ac, to, noise, t, 3000 * k, .55, .018); tone(ac, to, t, 'triangle', 540 * k, 380 * k, .2, .045); tone(ac, to, t, 'sine', 170 * k, 105 * k, .38, .07);
    } else { // menu entries and main buttons
      tick(ac, to, noise, t, 2600 * k, .75, .022); tone(ac, to, t, 'triangle', 430 * k, 290 * k, .26, .06);
      tone(ac, to, t, 'sine', 165 * k, 62 * k, .85, .17); tick(ac, to, noise, t + .062, 1900 * k, .28, .02); tone(ac, to, t + .062, 'sine', 230 * k, 150 * k, .22, .08);
    }
  }
  // A soft breath of wind for moving between sections
  function gust(ac, to, noise, t) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .6;
    f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(820, t + .35); f.frequency.linearRampToValueAtTime(240, t + .95);
    g.gain.setValueAtTime(.0008, t); g.gain.linearRampToValueAtTime(.09, t + .32); g.gain.linearRampToValueAtTime(.0008, t + .95); s.connect(f).connect(g).connect(to); s.start(t); s.stop(t + 1);
  }
  window.menuSound = { rig, press, gust, breeze: () => { if (on && ctx) gust(ctx, out, hiss, ctx.currentTime + .05); } };
  const ready = () => { if (!on) return; if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC({ latencyHint: 'interactive' }); [out, hiss] = rig(ctx); } if (ctx.state !== 'running') ctx.resume(); };
  addEventListener('pointerdown', ready, { capture: true, passive: true });
  document.addEventListener('click', e => {
    const el = e.target.closest?.('button, .btn, .menu a, .bar a, .campus canvas'); if (!el || el === btn || !on) return;
    ready(); if (ctx) press(ctx, out, hiss, ctx.currentTime + .004, el.matches('.btn, .menu a, .listen-btn, #guide') ? 'main' : 'light');
  }, true);
  const show = () => { btn.setAttribute('aria-pressed', on); btn.title = on ? 'Turn button sounds off' : 'Turn button sounds on'; };
  btn.addEventListener('click', () => {
    on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {}
    show(); if (on) { ready(); if (ctx) press(ctx, out, hiss, ctx.currentTime + .01, 'light'); }
  });
  show();
})();
